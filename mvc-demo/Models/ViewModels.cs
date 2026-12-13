using System.ComponentModel.DataAnnotations;

namespace MediQuick.MvcDemo.Models;

public class LoginViewModel
{
    [Required, EmailAddress] public string Email { get; set; } = string.Empty;
    [Required, DataType(DataType.Password)] public string Password { get; set; } = string.Empty;
}

public record TopMedicineRow(string Name, int UnitsSold, decimal Revenue);
public record StatusRow(string Status, int Count);
public record RecentOrderRow(string OrderNumber, string Customer, string Status, decimal Total, DateTime CreatedAt);

public class SalesReportViewModel
{
    public decimal TotalRevenue { get; set; }
    public int TotalOrders { get; set; }
    public decimal AverageOrderValue { get; set; }
    public List<StatusRow> OrdersByStatus { get; set; } = new();
    public List<TopMedicineRow> TopMedicines { get; set; } = new();
    public List<RecentOrderRow> RecentOrders { get; set; } = new();
}
