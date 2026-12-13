using MediQuick.API.Extensions;
using MediQuick.Core.DTOs;
using MediQuick.Core.Enums;
using MediQuick.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MediQuick.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class PrescriptionsController : ControllerBase
{
    private readonly IPrescriptionService _prescriptions;

    public PrescriptionsController(IPrescriptionService prescriptions) => _prescriptions = prescriptions;

    /// <summary>Upload a prescription (multipart/form-data: patientName, doctorName, file).</summary>
    [HttpPost, Authorize(Roles = RoleNames.Customer)]
    [RequestSizeLimit(6 * 1024 * 1024)]
    public async Task<ActionResult<PrescriptionDto>> Upload([FromForm] UploadPrescriptionDto dto, IFormFile? file)
    {
        if (file is null) return BadRequest(new ProblemDetails { Title = "Please choose a prescription file to upload.", Status = 400 });
        await using var stream = file.OpenReadStream();
        var upload = new FileUpload(stream, file.FileName, file.ContentType, file.Length);
        return Ok(await _prescriptions.UploadAsync(User.GetUserId(), dto, upload));
    }

    [HttpGet("mine"), Authorize(Roles = RoleNames.Customer)]
    public async Task<ActionResult<IReadOnlyList<PrescriptionDto>>> Mine() => Ok(await _prescriptions.GetMineAsync(User.GetUserId()));

    /// <summary>Prescription queue for admin (read-only) and pharmacists.</summary>
    [HttpGet, Authorize(Roles = RoleNames.Staff)]
    public async Task<ActionResult<IReadOnlyList<PrescriptionDto>>> GetAll([FromQuery] PrescriptionStatus? status) =>
        Ok(await _prescriptions.GetAllAsync(status));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<PrescriptionDto>> Get(int id) => Ok(await _prescriptions.GetAsync(id, User.GetUserId(), User.IsStaff()));

    /// <summary>Download the file. Only the owner and staff are allowed - files are not in a public folder.</summary>
    [HttpGet("{id:int}/file")]
    public async Task<IActionResult> GetFile(int id)
    {
        var (content, contentType, fileName) = await _prescriptions.OpenFileAsync(id, User.GetUserId(), User.IsStaff());
        Response.Headers["Content-Disposition"] = $"inline; filename=\"{Path.GetFileName(fileName).Replace("\"", "")}\"";
        return File(content, contentType);
    }

    /// <summary>Approve or reject. Only pharmacists may review prescriptions.</summary>
    [HttpPut("{id:int}/review"), Authorize(Roles = RoleNames.Pharmacist)]
    public async Task<ActionResult<PrescriptionDto>> Review(int id, ReviewPrescriptionDto dto) =>
        Ok(await _prescriptions.ReviewAsync(id, User.GetUserId(), dto));
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class UsersController : ControllerBase
{
    private readonly IUserService _users;

    public UsersController(IUserService users) => _users = users;

    [HttpGet("me")]
    public async Task<ActionResult<UserDto>> Me() => Ok(await _users.GetAsync(User.GetUserId()));

    [HttpPut("me")]
    public async Task<ActionResult<UserDto>> UpdateMe(UpdateProfileDto dto) => Ok(await _users.UpdateProfileAsync(User.GetUserId(), dto));

    [HttpGet("customers"), Authorize(Roles = RoleNames.Admin)]
    public async Task<ActionResult<IReadOnlyList<UserDto>>> Customers([FromQuery] string? search) => Ok(await _users.ListCustomersAsync(search));

    [HttpPatch("{id:int}/active"), Authorize(Roles = RoleNames.Admin)]
    public async Task<ActionResult<UserDto>> SetActive(int id, [FromQuery] bool isActive) => Ok(await _users.SetActiveAsync(id, isActive));
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DashboardController : ControllerBase
{
    private readonly IDashboardService _dashboard;

    public DashboardController(IDashboardService dashboard) => _dashboard = dashboard;

    [HttpGet("admin"), Authorize(Roles = RoleNames.Admin)]
    public async Task<ActionResult<DashboardDto>> Admin() => Ok(await _dashboard.GetAdminDashboardAsync());

    [HttpGet("pharmacist"), Authorize(Roles = RoleNames.Pharmacist)]
    public async Task<ActionResult<PharmacistDashboardDto>> Pharmacist() => Ok(await _dashboard.GetPharmacistDashboardAsync());

    [HttpGet("sales-report"), Authorize(Roles = RoleNames.Admin)]
    public async Task<ActionResult<IReadOnlyList<SalesPointDto>>> SalesReport([FromQuery] DateTime? from, [FromQuery] DateTime? to)
    {
        var end = (to ?? DateTime.UtcNow).Date;
        var start = (from ?? end.AddDays(-29)).Date;
        if (start > end) return BadRequest(new ProblemDetails { Title = "'from' must be before 'to'.", Status = 400 });
        if ((end - start).TotalDays > 366) return BadRequest(new ProblemDetails { Title = "The date range is limited to one year.", Status = 400 });
        return Ok(await _dashboard.GetSalesReportAsync(start, end));
    }
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class NotificationsController : ControllerBase
{
    private readonly INotificationService _notifications;

    public NotificationsController(INotificationService notifications) => _notifications = notifications;

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<NotificationDto>>> Mine() => Ok(await _notifications.GetForUserAsync(User.GetUserId()));

    [HttpPost("read-all")]
    public async Task<IActionResult> MarkAllRead()
    {
        await _notifications.MarkAllReadAsync(User.GetUserId());
        return NoContent();
    }
}
