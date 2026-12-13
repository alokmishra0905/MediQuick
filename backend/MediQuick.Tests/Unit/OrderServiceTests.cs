using MediQuick.Core.DTOs;
using MediQuick.Core.Entities;
using MediQuick.Core.Enums;
using MediQuick.Core.Exceptions;
using MediQuick.Core.Interfaces;
using MediQuick.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Xunit;

namespace MediQuick.Tests.Unit;

/// <summary>Module 8 - unit tests with xUnit + Moq (the notification service is mocked).</summary>
public class OrderServiceTests
{
    private static (OrderService service, Mock<INotificationService> notifications, MediQuick.Infrastructure.Data.AppDbContext db) Create()
    {
        var db = TestHelpers.CreateDb();
        var notifications = new Mock<INotificationService>();
        var service = new OrderService(TestHelpers.CreateUow(db), notifications.Object, NullLogger<OrderService>.Instance);
        return (service, notifications, db);
    }

    private static PlaceOrderDto Dto() => new() { ShippingAddress = "1 Test Street", PaymentMethod = PaymentMethod.CashOnDelivery };

    [Fact]
    public async Task PlaceAsync_ReducesStock_ClearsCart_AndSendsConfirmation()
    {
        var (service, notifications, db) = Create();
        var (customer, otc, _) = TestHelpers.Seed(db);
        db.CartItems.Add(new CartItem { UserId = customer.Id, MedicineId = otc.Id, Quantity = 3 });
        db.SaveChanges();

        var order = await service.PlaceAsync(customer.Id, Dto());

        Assert.Equal(30m, order.Total);
        Assert.Equal(OrderStatus.Pending, order.Status);
        Assert.StartsWith("MQ-", order.OrderNumber);
        Assert.Equal(7, db.Medicines.Single(m => m.Id == otc.Id).StockQuantity);
        Assert.Empty(db.CartItems);
        notifications.Verify(n => n.NotifyUserAsync(customer.Id, "OrderConfirmation", It.IsAny<string>(), It.IsAny<string>()), Times.Once);
    }

    [Fact]
    public async Task PlaceAsync_Throws_WhenQuantityExceedsStock_AndStockIsUnchanged()
    {
        var (service, _, db) = Create();
        var (customer, otc, _) = TestHelpers.Seed(db, otcStock: 2);
        db.CartItems.Add(new CartItem { UserId = customer.Id, MedicineId = otc.Id, Quantity = 5 });
        db.SaveChanges();

        var ex = await Assert.ThrowsAsync<BusinessRuleException>(() => service.PlaceAsync(customer.Id, Dto()));

        Assert.Contains("Insufficient stock", ex.Message);
        Assert.Equal(2, db.Medicines.Single(m => m.Id == otc.Id).StockQuantity);
        Assert.Empty(db.Orders);
    }

    [Fact]
    public async Task PlaceAsync_Throws_WhenCartIsEmpty()
    {
        var (service, _, db) = Create();
        var (customer, _, _) = TestHelpers.Seed(db);
        await Assert.ThrowsAsync<BusinessRuleException>(() => service.PlaceAsync(customer.Id, Dto()));
    }

    [Fact]
    public async Task PlaceAsync_RequiresApprovedPrescription_ForPrescriptionMedicine()
    {
        var (service, _, db) = Create();
        var (customer, _, rx) = TestHelpers.Seed(db);
        db.CartItems.Add(new CartItem { UserId = customer.Id, MedicineId = rx.Id, Quantity = 1 });
        var prescription = new Prescription
        {
            UserId = customer.Id, PatientName = "P", DoctorName = "D", OriginalFileName = "a.pdf", StoredFileName = "a.pdf",
            ContentType = "application/pdf", Status = PrescriptionStatus.Pending
        };
        db.Prescriptions.Add(prescription);
        db.SaveChanges();

        // 1) no prescription selected
        await Assert.ThrowsAsync<BusinessRuleException>(() => service.PlaceAsync(customer.Id, Dto()));

        // 2) prescription still pending
        var dto = Dto();
        dto.PrescriptionId = prescription.Id;
        await Assert.ThrowsAsync<BusinessRuleException>(() => service.PlaceAsync(customer.Id, dto));

        // 3) approved -> works
        prescription.Status = PrescriptionStatus.Approved;
        db.SaveChanges();
        var order = await service.PlaceAsync(customer.Id, dto);
        Assert.Equal(prescription.Id, order.PrescriptionId);
    }

    [Fact]
    public async Task PlaceAsync_AppliesCouponDiscount()
    {
        var (service, _, db) = Create();
        var (customer, otc, _) = TestHelpers.Seed(db);
        db.Coupons.Add(new Coupon { Code = "TEST10", DiscountPercent = 10, ExpiryDate = DateTime.UtcNow.AddDays(5) });
        db.CartItems.Add(new CartItem { UserId = customer.Id, MedicineId = otc.Id, Quantity = 2 });
        db.SaveChanges();
        var dto = Dto();
        dto.CouponCode = "test10";

        var order = await service.PlaceAsync(customer.Id, dto);

        Assert.Equal(20m, order.SubTotal);
        Assert.Equal(2m, order.Discount);
        Assert.Equal(18m, order.Total);
    }

    [Fact]
    public async Task PlaceAsync_FailedMockPayment_ThrowsAndKeepsCart()
    {
        var (service, _, db) = Create();
        var (customer, otc, _) = TestHelpers.Seed(db);
        db.CartItems.Add(new CartItem { UserId = customer.Id, MedicineId = otc.Id, Quantity = 1 });
        db.SaveChanges();
        var dto = Dto();
        dto.PaymentMethod = PaymentMethod.Online;
        dto.SimulatePaymentFailure = true;

        await Assert.ThrowsAsync<PaymentFailedException>(() => service.PlaceAsync(customer.Id, dto));

        Assert.Single(db.CartItems);
        Assert.Empty(db.Orders);
    }

    [Fact]
    public async Task CancelAsync_RestoresStock_AndOnlyWhilePending()
    {
        var (service, _, db) = Create();
        var (customer, otc, _) = TestHelpers.Seed(db);
        db.CartItems.Add(new CartItem { UserId = customer.Id, MedicineId = otc.Id, Quantity = 4 });
        db.SaveChanges();
        var order = await service.PlaceAsync(customer.Id, Dto());
        Assert.Equal(6, db.Medicines.Single(m => m.Id == otc.Id).StockQuantity);

        var cancelled = await service.CancelAsync(order.Id, customer.Id, isStaff: false);

        Assert.Equal(OrderStatus.Cancelled, cancelled.Status);
        Assert.Equal(10, db.Medicines.Single(m => m.Id == otc.Id).StockQuantity);
        await Assert.ThrowsAsync<BusinessRuleException>(() => service.CancelAsync(order.Id, customer.Id, false));
    }

    [Fact]
    public async Task CancelAsync_Throws_AfterProcessingStarted()
    {
        var (service, _, db) = Create();
        var (customer, otc, _) = TestHelpers.Seed(db);
        db.CartItems.Add(new CartItem { UserId = customer.Id, MedicineId = otc.Id, Quantity = 1 });
        db.SaveChanges();
        var order = await service.PlaceAsync(customer.Id, Dto());
        await service.UpdateStatusAsync(order.Id, OrderStatus.Processing, isAdmin: true);

        await Assert.ThrowsAsync<BusinessRuleException>(() => service.CancelAsync(order.Id, customer.Id, false));
    }

    [Fact]
    public async Task GetAsync_HidesOrdersOfOtherCustomers()
    {
        var (service, _, db) = Create();
        var (customer, otc, _) = TestHelpers.Seed(db);
        db.CartItems.Add(new CartItem { UserId = customer.Id, MedicineId = otc.Id, Quantity = 1 });
        db.SaveChanges();
        var order = await service.PlaceAsync(customer.Id, Dto());

        await Assert.ThrowsAsync<NotFoundException>(() => service.GetAsync(order.Id, userId: 9999, isStaff: false));
        var asStaff = await service.GetAsync(order.Id, userId: 9999, isStaff: true);
        Assert.Equal(order.Id, asStaff.Id);
    }

    [Fact]
    public async Task UpdateStatus_PharmacistCanOnlyMoveToProcessing_AndStepsMustBeSequential()
    {
        var (service, _, db) = Create();
        var (customer, otc, _) = TestHelpers.Seed(db);
        db.CartItems.Add(new CartItem { UserId = customer.Id, MedicineId = otc.Id, Quantity = 1 });
        db.SaveChanges();
        var order = await service.PlaceAsync(customer.Id, Dto());

        await Assert.ThrowsAsync<BusinessRuleException>(() => service.UpdateStatusAsync(order.Id, OrderStatus.Delivered, true)); // skipped steps
        await service.UpdateStatusAsync(order.Id, OrderStatus.Processing, isAdmin: false);                                     // pharmacist ok
        await Assert.ThrowsAsync<ForbiddenException>(() => service.UpdateStatusAsync(order.Id, OrderStatus.Shipped, false));   // pharmacist not ok
    }

    [Fact]
    public async Task Delivered_AwardsLoyaltyPoints_AndMarksCodAsPaid()
    {
        var (service, _, db) = Create();
        var (customer, otc, _) = TestHelpers.Seed(db);
        db.CartItems.Add(new CartItem { UserId = customer.Id, MedicineId = otc.Id, Quantity = 5 }); // total 50
        db.SaveChanges();
        var order = await service.PlaceAsync(customer.Id, Dto());
        foreach (var s in new[] { OrderStatus.Processing, OrderStatus.Shipped, OrderStatus.OutForDelivery, OrderStatus.Delivered })
            await service.UpdateStatusAsync(order.Id, s, true);

        var final = await service.GetAsync(order.Id, customer.Id, false);
        Assert.Equal(PaymentStatus.Paid, final.PaymentStatus);
        Assert.Equal(5, final.LoyaltyPointsEarned);
        Assert.Equal(105, db.Users.Single(u => u.Id == customer.Id).LoyaltyPoints);
    }
}
