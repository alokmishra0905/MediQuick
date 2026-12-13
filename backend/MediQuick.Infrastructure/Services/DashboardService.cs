using MediQuick.Core.DTOs;
using MediQuick.Core.Enums;
using MediQuick.Core.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace MediQuick.Infrastructure.Services;

public class DashboardService : IDashboardService
{
    private readonly IUnitOfWork _uow;

    public DashboardService(IUnitOfWork uow) => _uow = uow;

    public async Task<DashboardDto> GetAdminDashboardAsync()
    {
        var today = DateTime.UtcNow.Date;
        var customers = await _uow.Users.QueryNoTracking().CountAsync(u => u.Role!.Name == RoleNames.Customer);
        var medicines = await _uow.Medicines.QueryNoTracking().CountAsync(m => m.IsActive);
        var orders = await _uow.Orders.QueryNoTracking().CountAsync();
        var pending = await _uow.Orders.QueryNoTracking().CountAsync(o => o.Status == OrderStatus.Pending);
        var sales = await _uow.Orders.QueryNoTracking().Where(o => o.Status != OrderStatus.Cancelled)
            .SumAsync(o => (decimal?)o.Total) ?? 0m;
        var expiring = await _uow.Medicines.QueryNoTracking()
            .CountAsync(m => m.IsActive && m.ExpiryDate > today && m.ExpiryDate <= today.AddDays(90));

        var lowStock = await _uow.Medicines.QueryNoTracking().Include(m => m.Category)
            .Where(m => m.IsActive && m.StockQuantity <= m.LowStockThreshold).OrderBy(m => m.StockQuantity).Take(8).ToListAsync();
        var lowStockCount = await _uow.Medicines.QueryNoTracking().CountAsync(m => m.IsActive && m.StockQuantity <= m.LowStockThreshold);

        var recent = await _uow.Orders.QueryNoTracking().Include(o => o.User).Include(o => o.Payment)
            .Include(o => o.Items).ThenInclude(i => i.Medicine)
            .OrderByDescending(o => o.CreatedAt).Take(5).ToListAsync();

        var week = await GetSalesReportAsync(today.AddDays(-6), today);
        return new DashboardDto(customers, medicines, orders, pending, lowStockCount, expiring, sales,
            recent.Select(o => o.ToDto()).ToList(), lowStock.Select(m => m.ToDto()).ToList(), week);
    }

    public async Task<PharmacistDashboardDto> GetPharmacistDashboardAsync()
    {
        var pendingRx = await _uow.Prescriptions.QueryNoTracking().CountAsync(p => p.Status == PrescriptionStatus.Pending);
        var toProcess = await _uow.Orders.QueryNoTracking().CountAsync(o => o.Status == OrderStatus.Pending);
        var rxOrders = await _uow.Orders.QueryNoTracking().CountAsync(o => o.PrescriptionId != null && o.Status != OrderStatus.Cancelled);
        var lowStock = await _uow.Medicines.QueryNoTracking().CountAsync(m => m.IsActive && m.StockQuantity <= m.LowStockThreshold);
        var latest = await _uow.Prescriptions.QueryNoTracking().Include(p => p.User).Include(p => p.ReviewedBy)
            .Where(p => p.Status == PrescriptionStatus.Pending).OrderBy(p => p.UploadedAt).Take(5).ToListAsync();
        return new PharmacistDashboardDto(pendingRx, toProcess, rxOrders, lowStock, latest.Select(p => p.ToDto()).ToList());
    }

    public async Task<IReadOnlyList<SalesPointDto>> GetSalesReportAsync(DateTime from, DateTime to)
    {
        var start = from.Date;
        var end = to.Date.AddDays(1);
        var orders = await _uow.Orders.QueryNoTracking()
            .Where(o => o.Status != OrderStatus.Cancelled && o.CreatedAt >= start && o.CreatedAt < end)
            .Select(o => new { o.CreatedAt, o.Total }).ToListAsync();

        // Group in memory so every day in the range appears, even with zero sales.
        var points = new List<SalesPointDto>();
        for (var day = start; day < end; day = day.AddDays(1))
        {
            var dayOrders = orders.Where(o => o.CreatedAt.Date == day).ToList();
            points.Add(new SalesPointDto(day.ToString("yyyy-MM-dd"), dayOrders.Count, dayOrders.Sum(o => o.Total)));
        }
        return points;
    }
}
