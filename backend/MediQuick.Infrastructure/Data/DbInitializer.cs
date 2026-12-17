
using System.Text.RegularExpressions;
using MediQuick.Core.Entities;
using MediQuick.Core.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace MediQuick.Infrastructure.Data;

/// <summary>
/// Creates or updates the database, applies stored procedures,
/// inserts required roles, and optionally seeds catalogue data.
/// </summary>
public static class DbInitializer
{
    public static async Task InitializeAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();

        var sp = scope.ServiceProvider;
        var db = sp.GetRequiredService<AppDbContext>();
        var config = sp.GetRequiredService<IConfiguration>();

        var logger = sp.GetRequiredService<ILoggerFactory>()
            .CreateLogger("DbInitializer");

        // Wait for the database to become available.
        for (var attempt = 1; ; attempt++)
        {
            try
            {
                if (db.Database.IsRelational() &&
                    db.Database.GetMigrations().Any())
                {
                    await db.Database.MigrateAsync();
                }
                else
                {
                    await db.Database.EnsureCreatedAsync();
                }

                break;
            }
            catch (Exception ex) when (attempt < 10)
            {
                logger.LogWarning(
                    ex,
                    "Database not ready (attempt {Attempt}/10). Retrying in 5 seconds...",
                    attempt
                );

                await Task.Delay(TimeSpan.FromSeconds(5));
            }
        }

        // Apply SQL Server stored procedures.
        if (db.Database.IsSqlServer())
        {
            await ApplyStoredProceduresAsync(db, logger);
        }

        // Insert required roles only.
        // This does NOT create an Admin account.
        await SeedRolesAsync(db);

        // Optionally insert catalogue categories and medicines.
        // DemoDataSeeder now seeds catalogue data only.
        if (config.GetValue<bool>("Seed:DemoData"))
        {
            await DemoDataSeeder.SeedAsync(db, logger);
        }

        logger.LogInformation("Database initialization completed.");
    }

    private static async Task SeedRolesAsync(AppDbContext db)
    {
        var roleNames = new[]
        {
            RoleNames.Admin,
            RoleNames.Pharmacist,
            RoleNames.Customer
        };

        foreach (var name in roleNames)
        {
            if (!await db.Roles.AnyAsync(r => r.Name == name))
            {
                db.Roles.Add(new Role
                {
                    Name = name
                });
            }
        }

        await db.SaveChangesAsync();
    }

    private static async Task ApplyStoredProceduresAsync(
        AppDbContext db,
        ILogger logger)
    {
        var path = Path.Combine(
            AppContext.BaseDirectory,
            "Sql",
            "StoredProcedures.sql"
        );

        if (!File.Exists(path))
        {
            logger.LogWarning(
                "Stored procedure script not found at {Path}",
                path
            );

            return;
        }

        var script = await File.ReadAllTextAsync(path);

        var batches = Regex.Split(
            script,
            @"^\s*GO\s*$",
            RegexOptions.Multiline | RegexOptions.IgnoreCase
        );

        foreach (var batch in batches)
        {
            if (string.IsNullOrWhiteSpace(batch))
            {
                continue;
            }

            await db.Database.ExecuteSqlRawAsync(batch);
        }

        logger.LogInformation("Stored procedures applied.");
    }
}
