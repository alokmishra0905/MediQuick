using System.Net.Http.Json;
using MediQuick.Core.Interfaces;
using Microsoft.Extensions.Logging;

namespace MediQuick.Infrastructure.Notifications;

/// <summary>Typed HttpClient that calls the Notification microservice (REST over HTTP).</summary>
public class NotificationClient : INotificationClient
{
    private readonly HttpClient _http;
    private readonly ILogger<NotificationClient> _logger;

    public NotificationClient(HttpClient http, ILogger<NotificationClient> logger)
    {
        _http = http;
        _logger = logger;
    }

    public async Task SendEmailAsync(string to, string subject, string body, CancellationToken ct = default)
    {
        try
        {
            var response = await _http.PostAsJsonAsync("api/emails", new { to, subject, body }, ct);
            if (!response.IsSuccessStatusCode)
                _logger.LogWarning("Notification service returned {StatusCode} for email to {To}", (int)response.StatusCode, to);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
        {
            // A notification failure must never break an order.
            _logger.LogWarning(ex, "Notification service unreachable. Email to {To} was not sent.", to);
        }
    }
}
