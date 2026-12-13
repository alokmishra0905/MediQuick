using MediQuick.Core.Enums;
using MediQuick.Infrastructure.Data;
using MediQuick.MvcDemo.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MediQuick.MvcDemo.Controllers;

[Authorize(Roles = "Admin")]
public class ReportsController : Controller
{
    private readonly AppDbContext _db;

    public ReportsController(AppDbContext db) => _db = db;

    // GET /Reports  -> Views/Reports/Index.cshtml
    public async Task<IActionResult> Index()
    {
        var valid = _db.Orders.AsNoTracking().Where(o => o.Status != OrderStatus.Cancelled);
        var totalOrders = await valid.CountAsync();
        var revenue = await valid.SumAsync(o => (decimal?)o.Total) ?? 0m;

        var byStatus = await _db.Orders.AsNoTracking().GroupBy(o => o.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() }).ToListAsync();

        // LINQ join + group: top selling medicines
        var top = await (from item in _db.OrderItems.AsNoTracking()
                         join order in _db.Orders.AsNoTracking() on item.OrderId equals order.Id
                         join medicine in _db.Medicines.AsNoTracking() on item.MedicineId equals medicine.Id
                         where order.Status != OrderStatus.Cancelled
                         group item by medicine.Name into g
                         orderby g.Sum(x => x.Quantity * x.UnitPrice) descending
                         select new { Name = g.Key, Units = g.Sum(x => x.Quantity), Revenue = g.Sum(x => x.Quantity * x.UnitPrice) })
            .Take(5).ToListAsync();

        var recent = await _db.Orders.AsNoTracking().Include(o => o.User)
            .OrderByDescending(o => o.CreatedAt).Take(8).ToListAsync();

        var model = new SalesReportViewModel
        {
            TotalOrders = totalOrders,
            TotalRevenue = revenue,
            AverageOrderValue = totalOrders == 0 ? 0 : Math.Round(revenue / totalOrders, 2),
            OrdersByStatus = byStatus.Select(s => new StatusRow(s.Status.ToString(), s.Count)).ToList(),
            TopMedicines = top.Select(t => new TopMedicineRow(t.Name, t.Units, t.Revenue)).ToList(),
            RecentOrders = recent.Select(o => new RecentOrderRow(o.OrderNumber, o.User?.FullName ?? "-", o.Status.ToString(), o.Total, o.CreatedAt)).ToList()
        };
        return View(model);
    }

    [AllowAnonymous]
    public IActionResult Error() => View();
}
