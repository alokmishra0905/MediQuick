using System.Text.RegularExpressions;
using MediQuick.Core.Entities;
using MediQuick.Core.Enums;
using MediQuick.Core.Interfaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace MediQuick.Infrastructure.Data;

/// <summary>Creates/updates the database, applies stored procedures and inserts seed data.</summary>
public static class DbInitializer
{
    public static async Task InitializeAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var sp = scope.ServiceProvider;
        var db = sp.GetRequiredService<AppDbContext>();
        var config = sp.GetRequiredService<IConfiguration>();
        var logger = sp.GetRequiredService<ILoggerFactory>().CreateLogger("DbInitializer");

        // SQL Server in Docker needs a few seconds to start, so retry.
        for (var attempt = 1; ; attempt++)
        {
            try
            {
                if (db.Database.IsRelational() && db.Database.GetMigrations().Any())
                    await db.Database.MigrateAsync();
                else
                    await db.Database.EnsureCreatedAsync();
                break;
            }
            catch (Exception ex) when (attempt < 10)
            {
                logger.LogWarning(ex, "Database not ready (attempt {Attempt}/10). Retrying in 5 seconds...", attempt);
                await Task.Delay(TimeSpan.FromSeconds(5));
            }
        }

        if (db.Database.IsSqlServer()) await ApplyStoredProceduresAsync(db, logger);

        await SeedRolesAsync(db);
        if (config.GetValue<bool>("Seed:DemoData"))
        {
            var hasher = sp.GetRequiredService<IPasswordHasher>();
            var storage = sp.GetRequiredService<IFileStorage>();
            await DemoDataSeeder.SeedAsync(db, hasher, storage, logger);
        }
    }

    private static async Task SeedRolesAsync(AppDbContext db)
    {
        foreach (var name in new[] { RoleNames.Admin, RoleNames.Pharmacist, RoleNames.Customer })
        {
            if (!await db.Roles.AnyAsync(r => r.Name == name)) db.Roles.Add(new Role { Name = name });
        }
        await db.SaveChangesAsync();
    }

    private static async Task ApplyStoredProceduresAsync(AppDbContext db, ILogger logger)
    {
        var path = Path.Combine(AppContext.BaseDirectory, "Sql", "StoredProcedures.sql");
        if (!File.Exists(path))
        {
            logger.LogWarning("Stored procedure script not found at {Path}", path);
            return;
        }
        var script = await File.ReadAllTextAsync(path);
        foreach (var batch in Regex.Split(script, @"^\s*GO\s*$", RegexOptions.Multiline | RegexOptions.IgnoreCase))
        {
            if (string.IsNullOrWhiteSpace(batch)) continue;
            await db.Database.ExecuteSqlRawAsync(batch);
        }
        logger.LogInformation("Stored procedures applied.");
    }
}
