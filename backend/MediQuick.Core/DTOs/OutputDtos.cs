using MediQuick.Core.Enums;

namespace MediQuick.Core.DTOs;

public record UserDto(int Id, string FullName, string Email, string Role, string? Phone, string? Address,
    int LoyaltyPoints, bool IsActive, DateTime CreatedAt);

public record AuthResponse(string Token, DateTime ExpiresAt, UserDto User);

public record PagedResult<T>(IReadOnlyList<T> Items, int TotalCount, int Page, int PageSize)
{
    public int TotalPages => PageSize == 0 ? 0 : (int)Math.Ceiling(TotalCount / (double)PageSize);
}

public record CategoryDto(int Id, string Name, string? Description, int MedicineCount);

public record MedicineDto(int Id, string Name, string Description, string Manufacturer, string Dosage, decimal Price,
    int StockQuantity, int LowStockThreshold, bool RequiresPrescription, DateTime ExpiryDate, string? ImageUrl,
    int CategoryId, string CategoryName, bool IsActive, bool IsLowStock, bool IsExpired);

public record CartItemDto(int MedicineId, string Name, string? ImageUrl, decimal UnitPrice, int Quantity,
    int StockQuantity, bool RequiresPrescription, decimal LineTotal);

public record CartDto(IReadOnlyList<CartItemDto> Items, decimal SubTotal, int ItemCount, bool RequiresPrescription);

public record OrderItemDto(int MedicineId, string MedicineName, string? ImageUrl, int Quantity, decimal UnitPrice, decimal LineTotal);

public record OrderDto(int Id, string OrderNumber, OrderStatus Status, decimal SubTotal, decimal Discount, decimal Total,
    string ShippingAddress, DateTime CreatedAt, DateTime? UpdatedAt, int CustomerId, string CustomerName,
    PaymentMethod PaymentMethod, PaymentStatus PaymentStatus, int? PrescriptionId, bool RequiresPrescription,
    bool CanCancel, int LoyaltyPointsUsed, int LoyaltyPointsEarned, IReadOnlyList<OrderItemDto> Items);

public record ReorderResultDto(int AddedCount, IReadOnlyList<string> Skipped);

public record PrescriptionDto(int Id, int UserId, string CustomerName, string PatientName, string DoctorName,
    string OriginalFileName, string ContentType, PrescriptionStatus Status, string? ReviewNote, DateTime UploadedAt,
    DateTime? ReviewedAt, string? ReviewedBy);

public record CouponDto(int Id, string Code, string? Description, decimal DiscountPercent, DateTime ExpiryDate, bool IsActive);

public record CouponValidationDto(string Code, decimal DiscountPercent, decimal DiscountAmount, string Message);

public record NotificationDto(int Id, string Type, string Subject, string Message, bool IsRead, DateTime CreatedAt);

public record SalesPointDto(string Label, int Orders, decimal Revenue);

public record DashboardDto(int TotalCustomers, int TotalMedicines, int TotalOrders, int PendingOrders, int LowStockCount,
    int ExpiringSoonCount, decimal TotalSales, IReadOnlyList<OrderDto> RecentOrders,
    IReadOnlyList<MedicineDto> LowStockMedicines, IReadOnlyList<SalesPointDto> SalesLast7Days);

public record PharmacistDashboardDto(int PendingPrescriptions, int OrdersToProcess, int PrescriptionOrders, int LowStockCount,
    IReadOnlyList<PrescriptionDto> LatestPrescriptions);
