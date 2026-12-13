using MediQuick.Core.Interfaces;
using MediQuick.Infrastructure.Data;
using MediQuick.Infrastructure.Notifications;
using MediQuick.Infrastructure.Repositories;
using MediQuick.Infrastructure.Security;
using MediQuick.Infrastructure.Services;
using MediQuick.Infrastructure.Storage;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace MediQuick.Infrastructure;

public static class DependencyInjection
{
    /// <summary>Module 6/10 - registers all infrastructure and application services in the DI container.</summary>
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration config)
    {
        services.AddDbContext<AppDbContext>(options =>
            options.UseSqlServer(config.GetConnectionString("DefaultConnection")));

        services.Configure<JwtSettings>(config.GetSection(JwtSettings.SectionName));

        services.AddScoped<IUnitOfWork, UnitOfWork>();
        services.AddSingleton<IPasswordHasher, PasswordHasher>();
        services.AddSingleton<ITokenService, JwtTokenService>();
        services.AddSingleton<IFileStorage, LocalFileStorage>();

        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IUserService, UserService>();
        services.AddScoped<ICategoryService, CategoryService>();
        services.AddScoped<IMedicineService, MedicineService>();
        services.AddScoped<ICartService, CartService>();
        services.AddScoped<ICouponService, CouponService>();
        services.AddScoped<IPrescriptionService, PrescriptionService>();
        services.AddScoped<IOrderService, OrderService>();
        services.AddScoped<IDashboardService, DashboardService>();
        services.AddScoped<INotificationService, NotificationService>();

        services.AddHttpClient<INotificationClient, NotificationClient>(client =>
        {
            client.BaseAddress = new Uri(config["NotificationService:BaseUrl"] ?? "http://localhost:5100/");
            client.DefaultRequestHeaders.TryAddWithoutValidation("X-Api-Key", config["NotificationService:ApiKey"] ?? string.Empty);
            client.Timeout = TimeSpan.FromSeconds(5);
        });

        return services;
    }
}
