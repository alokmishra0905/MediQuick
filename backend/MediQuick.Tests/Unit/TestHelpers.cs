using MediQuick.Core.Entities;
using MediQuick.Core.Enums;
using MediQuick.Infrastructure.Data;
using MediQuick.Infrastructure.Repositories;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace MediQuick.Tests.Unit;

public static class TestHelpers
{
    /// <summary>Fresh in-memory database for each test (transactions are ignored by the InMemory provider).</summary>
    public static AppDbContext CreateDb()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning))
            .Options;
        return new AppDbContext(options);
    }

    public static UnitOfWork CreateUow(AppDbContext db) => new(db);

    public static (User customer, Medicine otc, Medicine rx) Seed(AppDbContext db, int otcStock = 10)
    {
        var role = new Role { Name = RoleNames.Customer };
        var category = new Category { Name = "Test" };
        var customer = new User { FullName = "Test Customer", Email = "t@test.local", PasswordHash = "x", Role = role, LoyaltyPoints = 100 };
        var otc = new Medicine
        {
            Name = "Paracetamol", Description = "d", Manufacturer = "m", Dosage = "500mg", Price = 10m, StockQuantity = otcStock,
            ExpiryDate = DateTime.UtcNow.AddYears(1), Category = category
        };
        var rx = new Medicine
        {
            Name = "Amoxicillin", Description = "d", Manufacturer = "m", Dosage = "500mg", Price = 20m, StockQuantity = 10,
            RequiresPrescription = true, ExpiryDate = DateTime.UtcNow.AddYears(1), Category = category
        };
        db.AddRange(role, category, customer, otc, rx);
        db.SaveChanges();
        return (customer, otc, rx);
    }
}
