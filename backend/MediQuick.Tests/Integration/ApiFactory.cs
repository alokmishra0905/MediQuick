using MediQuick.Infrastructure.Data;
using MediQuick.Core.Interfaces;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.DependencyInjection;
using Moq;

namespace MediQuick.Tests.Integration;

/// <summary>Starts the real API in memory, with an InMemory database and a fake notification client.</summary>
public class ApiFactory : WebApplicationFactory<Program>
{
    public ApiFactory()
    {
        // Test-only values (not real secrets). Environment variables are read by the app at startup.
        Environment.SetEnvironmentVariable("Jwt__Key", "integration-test-key-which-is-long-enough-1234567890");
        Environment.SetEnvironmentVariable("Seed__DemoData", "true");
        Environment.SetEnvironmentVariable("PrescriptionStorage__Path", Path.Combine(Path.GetTempPath(), "mediquick-tests", Guid.NewGuid().ToString("N")));
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.ConfigureServices(services =>
        {
            var descriptor = services.SingleOrDefault(d => d.ServiceType == typeof(DbContextOptions<AppDbContext>));
            if (descriptor != null) services.Remove(descriptor);

            var dbName = "IntegrationTests-" + Guid.NewGuid();
            services.AddDbContext<AppDbContext>(o => o
                .UseInMemoryDatabase(dbName)
                .ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning)));

            var client = services.SingleOrDefault(d => d.ServiceType == typeof(INotificationClient));
            if (client != null) services.Remove(client);
            services.AddSingleton(new Mock<INotificationClient>().Object);
        });
    }
}
