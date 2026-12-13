namespace MediQuick.Core.Entities;

public class Category : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public ICollection<Medicine> Medicines { get; set; } = new List<Medicine>();
}

public class Medicine : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Manufacturer { get; set; } = string.Empty;
    public string Dosage { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public int StockQuantity { get; set; }
    public int LowStockThreshold { get; set; } = 10;
    public bool RequiresPrescription { get; set; }
    public DateTime ExpiryDate { get; set; }
    public string? ImageUrl { get; set; }
    public bool IsActive { get; set; } = true;

    public int CategoryId { get; set; }
    public Category? Category { get; set; }

    public bool IsExpired => ExpiryDate.Date <= DateTime.UtcNow.Date;
    public bool IsLowStock => StockQuantity <= LowStockThreshold;
}
