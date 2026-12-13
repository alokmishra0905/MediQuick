using MediQuick.Core.DTOs;
using MediQuick.Core.Entities;
using MediQuick.Core.Enums;

namespace MediQuick.Infrastructure.Services;

/// <summary>Entity -> DTO mapping helpers (extension methods keep the services short).</summary>
public static class Mapping
{
    public static UserDto ToDto(this User u) =>
        new(u.Id, u.FullName, u.Email, u.Role?.Name ?? string.Empty, u.Phone, u.Address, u.LoyaltyPoints, u.IsActive, u.CreatedAt);

    public static MedicineDto ToDto(this Medicine m) =>
        new(m.Id, m.Name, m.Description, m.Manufacturer, m.Dosage, m.Price, m.StockQuantity, m.LowStockThreshold,
            m.RequiresPrescription, m.ExpiryDate, m.ImageUrl, m.CategoryId, m.Category?.Name ?? string.Empty,
            m.IsActive, m.IsLowStock, m.IsExpired);

    public static CouponDto ToDto(this Coupon c) =>
        new(c.Id, c.Code, c.Description, c.DiscountPercent, c.ExpiryDate, c.IsActive);

    public static NotificationDto ToDto(this Notification n) =>
        new(n.Id, n.Type, n.Subject, n.Message, n.IsRead, n.CreatedAt);

    public static PrescriptionDto ToDto(this Prescription p) =>
        new(p.Id, p.UserId, p.User?.FullName ?? string.Empty, p.PatientName, p.DoctorName, p.OriginalFileName,
            p.ContentType, p.Status, p.ReviewNote, p.UploadedAt, p.ReviewedAt, p.ReviewedBy?.FullName);

    public static OrderDto ToDto(this Order o)
    {
        var items = o.Items.Select(i => new OrderItemDto(i.MedicineId, i.Medicine?.Name ?? "Medicine", i.Medicine?.ImageUrl,
            i.Quantity, i.UnitPrice, i.Quantity * i.UnitPrice)).ToList();
        var requiresRx = o.Items.Any(i => i.Medicine?.RequiresPrescription == true);
        return new OrderDto(o.Id, o.OrderNumber, o.Status, o.SubTotal, o.Discount, o.Total, o.ShippingAddress, o.CreatedAt,
            o.UpdatedAt, o.UserId, o.User?.FullName ?? string.Empty,
            o.Payment?.Method ?? PaymentMethod.CashOnDelivery, o.Payment?.Status ?? PaymentStatus.Pending,
            o.PrescriptionId, requiresRx, o.Status == OrderStatus.Pending, o.LoyaltyPointsUsed, o.LoyaltyPointsEarned, items);
    }
}
