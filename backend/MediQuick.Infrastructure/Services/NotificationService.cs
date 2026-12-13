using MediQuick.Core.DTOs;
using MediQuick.Core.Entities;
using MediQuick.Core.Enums;
using MediQuick.Core.Interfaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace MediQuick.Infrastructure.Services;

/// <summary>Stores an in-app notification and asks the Notification microservice to send the email.</summary>
public class NotificationService : INotificationService
{
    private readonly IUnitOfWork _uow;
    private readonly INotificationClient _client;
    private readonly ILogger<NotificationService> _logger;

    public NotificationService(IUnitOfWork uow, INotificationClient client, ILogger<NotificationService> logger)
    {
        _uow = uow;
        _client = client;
        _logger = logger;
    }

    public async Task NotifyUserAsync(int userId, string type, string subject, string message)
    {
        var user = await _uow.Users.QueryNoTracking().FirstOrDefaultAsync(u => u.Id == userId);
        if (user is null) return;
        await _uow.Notifications.AddAsync(new Notification { UserId = userId, Type = type, Subject = subject, Message = message });
        await _uow.SaveChangesAsync();
        _logger.LogInformation("Notification {Type} created for user {UserId}", type, userId);
        await _client.SendEmailAsync(user.Email, subject, message);
    }

    public async Task NotifyAdminsAsync(string type, string subject, string message)
    {
        var admins = await _uow.Users.QueryNoTracking().Include(u => u.Role)
            .Where(u => u.Role!.Name == RoleNames.Admin && u.IsActive).ToListAsync();
        foreach (var admin in admins)
            await _uow.Notifications.AddAsync(new Notification { UserId = admin.Id, Type = type, Subject = subject, Message = message });
        await _uow.SaveChangesAsync();
        foreach (var admin in admins)
            await _client.SendEmailAsync(admin.Email, subject, message);
    }

    public async Task<IReadOnlyList<NotificationDto>> GetForUserAsync(int userId)
    {
        var list = await _uow.Notifications.QueryNoTracking().Where(n => n.UserId == userId)
            .OrderByDescending(n => n.CreatedAt).Take(50).ToListAsync();
        return list.Select(n => n.ToDto()).ToList();
    }

    public async Task MarkAllReadAsync(int userId)
    {
        var unread = await _uow.Notifications.Query().Where(n => n.UserId == userId && !n.IsRead).ToListAsync();
        foreach (var n in unread) n.IsRead = true;
        await _uow.SaveChangesAsync();
    }
}
