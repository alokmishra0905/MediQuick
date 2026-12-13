using MediQuick.Core.DTOs;
using MediQuick.Core.Entities;
using MediQuick.Core.Enums;
using MediQuick.Core.Exceptions;
using MediQuick.Core.Interfaces;
using MediQuick.Core.Pricing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace MediQuick.Infrastructure.Services;

public class OrderService : IOrderService
{
    private readonly IUnitOfWork _uow;
    private readonly INotificationService _notifications;
    private readonly ILogger<OrderService> _logger;

    public OrderService(IUnitOfWork uow, INotificationService notifications, ILogger<OrderService> logger)
    {
        _uow = uow;
        _notifications = notifications;
        _logger = logger;
    }

    public async Task<OrderDto> PlaceAsync(int userId, PlaceOrderDto dto)
    {
        Order order;
        var lowStock = new List<string>();

        // Everything below is ONE database transaction: either the whole order is stored
        // and the stock is reduced, or nothing changes.
        await using (var tx = await _uow.BeginTransactionAsync())
        {
            try
            {
                var user = await _uow.Users.Query().FirstOrDefaultAsync(u => u.Id == userId)
                           ?? throw new NotFoundException("User not found.");
                var cart = await _uow.CartItems.Query().Include(c => c.Medicine).Where(c => c.UserId == userId).ToListAsync();
                if (cart.Count == 0) throw new BusinessRuleException("Your cart is empty.");

                foreach (var line in cart)
                {
                    var m = line.Medicine!;
                    if (!m.IsActive || m.IsExpired)
                        throw new BusinessRuleException($"{m.Name} is no longer available. Please remove it from your cart.");
                    if (line.Quantity > m.StockQuantity)
                        throw new BusinessRuleException($"Insufficient stock for {m.Name}. Available: {m.StockQuantity}.");
                }

                var needsRx = cart.Any(c => c.Medicine!.RequiresPrescription);
                if (needsRx)
                {
                    if (dto.PrescriptionId is null)
                        throw new BusinessRuleException("Your cart contains prescription medicines. Please select an approved prescription.");
                    var rx = await _uow.Prescriptions.QueryNoTracking()
                        .FirstOrDefaultAsync(p => p.Id == dto.PrescriptionId && p.UserId == userId);
                    if (rx is null) throw new BusinessRuleException("Prescription not found.");
                    if (rx.Status != PrescriptionStatus.Approved)
                        throw new BusinessRuleException($"Your prescription is {rx.Status}. It must be approved before ordering.");
                }

                var subTotal = cart.Sum(c => c.Quantity * c.Medicine!.Price);

                // Discounts (Module 1: polymorphism through IDiscountStrategy)
                var strategies = new List<IDiscountStrategy>();
                Coupon? coupon = null;
                if (!string.IsNullOrWhiteSpace(dto.CouponCode))
                {
                    var code = dto.CouponCode.Trim().ToUpperInvariant();
                    coupon = await _uow.Coupons.Query().FirstOrDefaultAsync(c => c.Code == code);
                    if (coupon is null || !coupon.IsActive || coupon.ExpiryDate.Date < DateTime.UtcNow.Date)
                        throw new BusinessRuleException("This coupon code is invalid or has expired.");
                    strategies.Add(new PercentageDiscount($"Coupon {coupon.Code}", coupon.DiscountPercent));
                }
                var loyalty = new LoyaltyPointsDiscount(dto.UseLoyaltyPoints ? user.LoyaltyPoints : 0);
                if (dto.UseLoyaltyPoints) strategies.Add(loyalty);

                var discount = DiscountCalculator.TotalDiscount(subTotal, strategies);
                var pointsUsed = dto.UseLoyaltyPoints ? loyalty.PointsUsed : 0;
                var total = subTotal - discount;

                // Simulated payment: no real gateway is used.
                if (dto.PaymentMethod == PaymentMethod.Online && dto.SimulatePaymentFailure)
                    throw new PaymentFailedException("The (simulated) online payment failed. Your cart is unchanged - please try again.");

                order = new Order
                {
                    OrderNumber = $"MQ-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString("N").Substring(0, 6).ToUpperInvariant()}",
                    UserId = userId,
                    SubTotal = subTotal,
                    Discount = discount,
                    Total = total,
                    ShippingAddress = dto.ShippingAddress.Trim(),
                    PrescriptionId = needsRx ? dto.PrescriptionId : null,
                    CouponId = coupon?.Id,
                    LoyaltyPointsUsed = pointsUsed,
                    Status = OrderStatus.Pending
                };
                foreach (var line in cart)
                {
                    order.Items.Add(new OrderItem { MedicineId = line.MedicineId, Quantity = line.Quantity, UnitPrice = line.Medicine!.Price });
                    line.Medicine.StockQuantity -= line.Quantity; // never below zero: checked above + CHECK constraint
                    if (line.Medicine.IsLowStock) lowStock.Add($"{line.Medicine.Name} ({line.Medicine.StockQuantity} left)");
                    _uow.CartItems.Remove(line);
                }
                user.LoyaltyPoints -= pointsUsed;

                var online = dto.PaymentMethod == PaymentMethod.Online;
                order.Payment = new Payment
                {
                    Method = dto.PaymentMethod,
                    Amount = total,
                    Status = online ? PaymentStatus.Paid : PaymentStatus.Pending,
                    PaidAt = online ? DateTime.UtcNow : null,
                    TransactionRef = online ? $"MOCK-{Guid.NewGuid().ToString("N").Substring(0, 12).ToUpperInvariant()}" : null
                };

                await _uow.Orders.AddAsync(order);
                await _uow.SaveChangesAsync();
                await tx.CommitAsync();
            }
            catch
            {
                await tx.RollbackAsync();
                throw;
            }
        }

        _logger.LogInformation("Order {OrderNumber} placed by user {UserId}, total {Total}", order.OrderNumber, userId, order.Total);

        await _notifications.NotifyUserAsync(userId, "OrderConfirmation", $"Order {order.OrderNumber} confirmed",
            $"Thank you for your order! Total: {order.Total:0.00}. We will notify you when the status changes.");
        if (lowStock.Count > 0)
            await _notifications.NotifyAdminsAsync("LowStock", "Low stock alert", "Running low: " + string.Join(", ", lowStock));

        return await GetAsync(order.Id, userId, true);
    }

    public async Task<IReadOnlyList<OrderDto>> GetMineAsync(int userId)
    {
        var orders = await Base().Where(o => o.UserId == userId).OrderByDescending(o => o.CreatedAt).ToListAsync();
        return orders.Select(o => o.ToDto()).ToList();
    }

    public async Task<IReadOnlyList<OrderDto>> GetAllAsync(OrderStatus? status, bool prescriptionOnly)
    {
        var query = Base();
        if (status.HasValue) query = query.Where(o => o.Status == status.Value);
        if (prescriptionOnly) query = query.Where(o => o.PrescriptionId != null);
        var orders = await query.OrderByDescending(o => o.CreatedAt).ToListAsync();
        return orders.Select(o => o.ToDto()).ToList();
    }

    public async Task<OrderDto> GetAsync(int orderId, int userId, bool isStaff)
    {
        var order = await Base().FirstOrDefaultAsync(o => o.Id == orderId) ?? throw new NotFoundException("Order not found.");
        // Customers may only open their own orders; other ids look like "not found".
        if (!isStaff && order.UserId != userId) throw new NotFoundException("Order not found.");
        return order.ToDto();
    }

    public async Task<OrderDto> CancelAsync(int orderId, int userId, bool isStaff)
    {
        Order order;
        await using (var tx = await _uow.BeginTransactionAsync())
        {
            try
            {
                order = await _uow.Orders.Query().Include(o => o.Items).ThenInclude(i => i.Medicine)
                            .Include(o => o.Payment).Include(o => o.User)
                            .FirstOrDefaultAsync(o => o.Id == orderId) ?? throw new NotFoundException("Order not found.");
                if (!isStaff && order.UserId != userId) throw new NotFoundException("Order not found.");
                if (order.Status != OrderStatus.Pending)
                    throw new BusinessRuleException("This order is already being processed and can no longer be cancelled.");

                foreach (var item in order.Items) item.Medicine!.StockQuantity += item.Quantity; // restore stock
                order.User!.LoyaltyPoints += order.LoyaltyPointsUsed;                          // refund points
                if (order.Payment is { Status: PaymentStatus.Paid }) order.Payment.Status = PaymentStatus.Refunded;
                order.Status = OrderStatus.Cancelled;
                order.UpdatedAt = DateTime.UtcNow;
                await _uow.SaveChangesAsync();
                await tx.CommitAsync();
            }
            catch
            {
                await tx.RollbackAsync();
                throw;
            }
        }

        _logger.LogInformation("Order {OrderNumber} cancelled", order.OrderNumber);
        await _notifications.NotifyUserAsync(order.UserId, "OrderStatus", $"Order {order.OrderNumber} cancelled",
            "Your order was cancelled and the reserved stock has been released.");
        return await GetAsync(orderId, order.UserId, true);
    }

    public async Task<OrderDto> UpdateStatusAsync(int orderId, OrderStatus newStatus, bool isAdmin)
    {
        var order = await _uow.Orders.Query().Include(o => o.Payment).Include(o => o.User)
                        .FirstOrDefaultAsync(o => o.Id == orderId) ?? throw new NotFoundException("Order not found.");

        if (newStatus == OrderStatus.Cancelled)
            throw new BusinessRuleException("Use the cancel action to cancel an order.");
        if (order.Status == OrderStatus.Cancelled || order.Status == OrderStatus.Delivered)
            throw new BusinessRuleException($"A {order.Status} order cannot be changed.");
        if ((int)newStatus != (int)order.Status + 1)
            throw new BusinessRuleException($"Invalid status change: {order.Status} -> {newStatus}. Orders move one step at a time.");
        if (!isAdmin && newStatus != OrderStatus.Processing)
            throw new ForbiddenException("Pharmacists can only move an order to Processing.");

        order.Status = newStatus;
        order.UpdatedAt = DateTime.UtcNow;

        if (newStatus == OrderStatus.Delivered)
        {
            if (order.Payment is { Status: PaymentStatus.Pending })
            {
                order.Payment.Status = PaymentStatus.Paid; // cash collected on delivery
                order.Payment.PaidAt = DateTime.UtcNow;
            }
            order.LoyaltyPointsEarned = DiscountCalculator.PointsEarned(order.Total);
            order.User!.LoyaltyPoints += order.LoyaltyPointsEarned;
        }
        await _uow.SaveChangesAsync();
        _logger.LogInformation("Order {OrderNumber} moved to {Status}", order.OrderNumber, newStatus);

        await _notifications.NotifyUserAsync(order.UserId, "OrderStatus", $"Order {order.OrderNumber}: {newStatus}",
            $"Your order status is now {newStatus}.");
        return await GetAsync(orderId, order.UserId, true);
    }

    public async Task<ReorderResultDto> ReorderAsync(int orderId, int userId)
    {
        var order = await _uow.Orders.QueryNoTracking().Include(o => o.Items).ThenInclude(i => i.Medicine)
                        .FirstOrDefaultAsync(o => o.Id == orderId && o.UserId == userId)
                    ?? throw new NotFoundException("Order not found.");

        var skipped = new List<string>();
        var added = 0;
        foreach (var item in order.Items)
        {
            var m = await _uow.Medicines.GetByIdAsync(item.MedicineId);
            if (m is null || !m.IsActive || m.IsExpired || m.StockQuantity == 0)
            {
                skipped.Add(item.Medicine?.Name ?? "Unknown medicine");
                continue;
            }
            var existing = await _uow.CartItems.Query().FirstOrDefaultAsync(c => c.UserId == userId && c.MedicineId == m.Id);
            var wanted = (existing?.Quantity ?? 0) + item.Quantity;
            var finalQty = Math.Min(wanted, Math.Min(m.StockQuantity, 50));
            if (existing is null)
                await _uow.CartItems.AddAsync(new CartItem { UserId = userId, MedicineId = m.Id, Quantity = finalQty });
            else
                existing.Quantity = finalQty;
            added++;
            if (finalQty < wanted) skipped.Add($"{m.Name} (only {finalQty} available)");
        }
        await _uow.SaveChangesAsync();
        return new ReorderResultDto(added, skipped);
    }

    private IQueryable<Order> Base() =>
        _uow.Orders.QueryNoTracking().Include(o => o.User).Include(o => o.Payment)
            .Include(o => o.Items).ThenInclude(i => i.Medicine);
}
