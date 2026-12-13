using System.ComponentModel.DataAnnotations;
using MediQuick.Core.Enums;

namespace MediQuick.Core.DTOs;

public class RegisterDto
{
    [Required, StringLength(100, MinimumLength = 2)] public string FullName { get; set; } = string.Empty;
    [Required, EmailAddress, StringLength(256)] public string Email { get; set; } = string.Empty;
    [Required, StringLength(100, MinimumLength = 8)] public string Password { get; set; } = string.Empty;
    [Phone, StringLength(20)] public string? Phone { get; set; }
}

public class LoginDto
{
    [Required, EmailAddress] public string Email { get; set; } = string.Empty;
    [Required] public string Password { get; set; } = string.Empty;
}

public class UpdateProfileDto
{
    [Required, StringLength(100, MinimumLength = 2)] public string FullName { get; set; } = string.Empty;
    [Phone, StringLength(20)] public string? Phone { get; set; }
    [StringLength(500)] public string? Address { get; set; }
}

public class MedicineQuery
{
    public string? Search { get; set; }
    public int? CategoryId { get; set; }
    public decimal? MinPrice { get; set; }
    public decimal? MaxPrice { get; set; }
    public string? Sort { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 12;
}

public class MedicineUpsertDto
{
    [Required, StringLength(150)] public string Name { get; set; } = string.Empty;
    [Required, StringLength(2000)] public string Description { get; set; } = string.Empty;
    [Required, StringLength(150)] public string Manufacturer { get; set; } = string.Empty;
    [Required, StringLength(100)] public string Dosage { get; set; } = string.Empty;
    [Range(0.01, 100000)] public decimal Price { get; set; }
    [Range(0, 1000000)] public int StockQuantity { get; set; }
    [Range(0, 100000)] public int LowStockThreshold { get; set; } = 10;
    public bool RequiresPrescription { get; set; }
    [Required] public DateTime ExpiryDate { get; set; }
    [StringLength(300)] public string? ImageUrl { get; set; }
    [Range(1, int.MaxValue)] public int CategoryId { get; set; }
    public bool IsActive { get; set; } = true;
}

public class StockUpdateDto
{
    [Range(0, 1000000)] public int Quantity { get; set; }
}

public class CategoryUpsertDto
{
    [Required, StringLength(100)] public string Name { get; set; } = string.Empty;
    [StringLength(500)] public string? Description { get; set; }
}

public class AddToCartDto
{
    [Range(1, int.MaxValue)] public int MedicineId { get; set; }
    [Range(1, 50)] public int Quantity { get; set; } = 1;
}

public class UpdateCartDto
{
    [Range(1, 50)] public int Quantity { get; set; }
}

public class PlaceOrderDto
{
    [Required, StringLength(500, MinimumLength = 5)] public string ShippingAddress { get; set; } = string.Empty;
    public PaymentMethod PaymentMethod { get; set; } = PaymentMethod.CashOnDelivery;
    public int? PrescriptionId { get; set; }
    [StringLength(30)] public string? CouponCode { get; set; }
    public bool UseLoyaltyPoints { get; set; }
    /// <summary>Demo switch for the mock online payment: true makes the payment fail.</summary>
    public bool SimulatePaymentFailure { get; set; }
}

public class UpdateOrderStatusDto
{
    [Required] public OrderStatus Status { get; set; }
}

public class UploadPrescriptionDto
{
    [Required, StringLength(100)] public string PatientName { get; set; } = string.Empty;
    [Required, StringLength(100)] public string DoctorName { get; set; } = string.Empty;
}

public class ReviewPrescriptionDto
{
    public bool Approve { get; set; }
    [StringLength(500)] public string? Note { get; set; }
}

public class CouponUpsertDto
{
    [Required, StringLength(30, MinimumLength = 3)] public string Code { get; set; } = string.Empty;
    [StringLength(200)] public string? Description { get; set; }
    [Range(1, 90)] public decimal DiscountPercent { get; set; }
    [Required] public DateTime ExpiryDate { get; set; }
    public bool IsActive { get; set; } = true;
}

public class ValidateCouponDto
{
    [Required] public string Code { get; set; } = string.Empty;
    [Range(0, 10000000)] public decimal SubTotal { get; set; }
}

/// <summary>Framework-independent description of an uploaded file (keeps Core free of ASP.NET types).</summary>
public sealed record FileUpload(Stream Content, string FileName, string ContentType, long Length);
