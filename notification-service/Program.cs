using System.Collections.Concurrent;
using System.ComponentModel.DataAnnotations;
using System.Net;
using System.Net.Mail;
using Serilog;

// Module 17 - a small, independent microservice. It owns ONE job: sending emails.
// The main MediQuick API calls it over HTTP (REST). It has its own config, logs and deployment.

var builder = WebApplication.CreateBuilder(args);
builder.Host.UseSerilog((ctx, cfg) => cfg.ReadFrom.Configuration(ctx.Configuration));
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddSingleton<EmailLog>();
builder.Services.AddScoped<IEmailSender, EmailSender>();

var app = builder.Build();
app.UseSwagger();
app.UseSwaggerUI();

var apiKey = app.Configuration["Notification:ApiKey"];

// Simple shared-secret check between the two services (Module 20: do not expose internal APIs openly).
bool IsAuthorised(HttpRequest request) =>
    string.IsNullOrEmpty(apiKey) || (request.Headers.TryGetValue("X-Api-Key", out var v) && v == apiKey);

app.MapGet("/health", () => Results.Ok(new { status = "Healthy", service = "notification-service" }));

app.MapPost("/api/emails", async (EmailRequest request, HttpRequest http, IEmailSender sender, EmailLog log) =>
{
    if (!IsAuthorised(http)) return Results.Unauthorized();
    if (!Validator.TryValidateObject(request, new ValidationContext(request), new List<ValidationResult>(), true))
        return Results.BadRequest(new { error = "Invalid email request." });

    var entry = await sender.SendAsync(request);
    log.Add(entry);
    return Results.Accepted(value: entry);
});

app.MapGet("/api/emails/log", (HttpRequest http, EmailLog log) =>
    IsAuthorised(http) ? Results.Ok(log.Recent()) : Results.Unauthorized());

app.Run();

public record EmailRequest(
    [property: Required, EmailAddress] string To,
    [property: Required, StringLength(200)] string Subject,
    [property: Required, StringLength(4000)] string Body);

public record EmailLogEntry(DateTime SentAt, string To, string Subject, string Mode, bool Success, string? Error);

public class EmailLog
{
    private readonly ConcurrentQueue<EmailLogEntry> _entries = new();

    public void Add(EmailLogEntry entry)
    {
        _entries.Enqueue(entry);
        while (_entries.Count > 100) _entries.TryDequeue(out _);
    }

    public IReadOnlyList<EmailLogEntry> Recent() => _entries.Reverse().ToList();
}

public interface IEmailSender
{
    Task<EmailLogEntry> SendAsync(EmailRequest request);
}

/// <summary>Simulated mode (default) only writes the email to the log. Smtp mode sends a real email.</summary>
public class EmailSender : IEmailSender
{
    private readonly IConfiguration _config;
    private readonly ILogger<EmailSender> _logger;

    public EmailSender(IConfiguration config, ILogger<EmailSender> logger)
    {
        _config = config;
        _logger = logger;
    }

    public async Task<EmailLogEntry> SendAsync(EmailRequest request)
    {
        var mode = _config["Notification:Mode"] ?? "Simulated";
        if (!mode.Equals("Smtp", StringComparison.OrdinalIgnoreCase))
        {
            _logger.LogInformation("[SIMULATED EMAIL] To: {To} | Subject: {Subject} | Body: {Body}", request.To, request.Subject, request.Body);
            return new EmailLogEntry(DateTime.UtcNow, request.To, request.Subject, "Simulated", true, null);
        }

        try
        {
            using var client = new SmtpClient(_config["Smtp:Host"], _config.GetValue("Smtp:Port", 587))
            {
                EnableSsl = _config.GetValue("Smtp:EnableSsl", true),
                Credentials = new NetworkCredential(_config["Smtp:User"], _config["Smtp:Password"])
            };
            var from = _config["Notification:FromAddress"] ?? "no-reply@mediquick.local";
            using var message = new MailMessage(from, request.To, request.Subject, request.Body);
            await client.SendMailAsync(message);
            _logger.LogInformation("Email sent to {To}", request.To);
            return new EmailLogEntry(DateTime.UtcNow, request.To, request.Subject, "Smtp", true, null);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "SMTP send failed for {To}", request.To);
            return new EmailLogEntry(DateTime.UtcNow, request.To, request.Subject, "Smtp", false, "SMTP error - see service logs.");
        }
    }
}
