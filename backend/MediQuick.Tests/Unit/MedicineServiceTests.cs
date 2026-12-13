using MediQuick.Core.DTOs;
using MediQuick.Core.Entities;
using MediQuick.Infrastructure.Services;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace MediQuick.Tests.Unit;

/// <summary>Tests for the LINQ search / filter logic (Module 2).</summary>
public class MedicineServiceTests
{
    private static MedicineService CreateService(out MediQuick.Infrastructure.Data.AppDbContext db)
    {
        db = TestHelpers.CreateDb();
        TestHelpers.Seed(db);
        var category = db.Categories.First();
        db.Medicines.AddRange(
            new Medicine { Name = "Ibuprofen", Description = "d", Manufacturer = "Acme", Dosage = "400mg", Price = 5m, StockQuantity = 5, ExpiryDate = DateTime.UtcNow.AddYears(1), CategoryId = category.Id },
            new Medicine { Name = "Old Syrup", Description = "d", Manufacturer = "Acme", Dosage = "1", Price = 2m, StockQuantity = 5, ExpiryDate = DateTime.UtcNow.AddDays(-5), CategoryId = category.Id },
            new Medicine { Name = "Hidden Pill", Description = "d", Manufacturer = "Acme", Dosage = "1", Price = 3m, StockQuantity = 5, ExpiryDate = DateTime.UtcNow.AddYears(1), CategoryId = category.Id, IsActive = false });
        db.SaveChanges();
        return new MedicineService(TestHelpers.CreateUow(db), NullLogger<MedicineService>.Instance);
    }

    [Fact]
    public async Task Search_HidesExpiredAndInactive_ForCustomers()
    {
        var service = CreateService(out _);
        var result = await service.SearchAsync(new MedicineQuery(), includeInactive: false);
        Assert.DoesNotContain(result.Items, m => m.Name == "Old Syrup" || m.Name == "Hidden Pill");
        Assert.Equal(3, result.TotalCount); // Paracetamol, Amoxicillin, Ibuprofen
    }

    [Fact]
    public async Task Search_ShowsEverything_ForStaff()
    {
        var service = CreateService(out _);
        var result = await service.SearchAsync(new MedicineQuery(), includeInactive: true);
        Assert.Equal(5, result.TotalCount);
    }

    [Fact]
    public async Task Search_FiltersByNameAndPriceRange()
    {
        var service = CreateService(out _);
        var byName = await service.SearchAsync(new MedicineQuery { Search = "Ibu" }, false);
        Assert.Single(byName.Items);

        var byPrice = await service.SearchAsync(new MedicineQuery { MinPrice = 8, MaxPrice = 15 }, false);
        Assert.All(byPrice.Items, m => Assert.InRange(m.Price, 8m, 15m));
        Assert.Single(byPrice.Items); // Paracetamol (10)
    }

    [Fact]
    public async Task Search_SortsByPriceDescending_AndPages()
    {
        var service = CreateService(out _);
        var page = await service.SearchAsync(new MedicineQuery { Sort = "price_desc", PageSize = 2, Page = 1 }, false);
        Assert.Equal(2, page.Items.Count);
        Assert.True(page.Items[0].Price >= page.Items[1].Price);
        Assert.Equal(2, page.TotalPages);
    }
}
