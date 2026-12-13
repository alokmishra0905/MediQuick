using MediQuick.Core.DTOs;
using MediQuick.Core.Entities;
using MediQuick.Core.Enums;
using MediQuick.Core.Exceptions;
using MediQuick.Core.Interfaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace MediQuick.Infrastructure.Services;

public class PrescriptionService : IPrescriptionService
{
    public const long MaxFileSize = 5 * 1024 * 1024;

    private static readonly Dictionary<string, string> AllowedTypes = new()
    {
        [".pdf"] = "application/pdf",
        [".jpg"] = "image/jpeg",
        [".jpeg"] = "image/jpeg",
        [".png"] = "image/png"
    };

    private readonly IUnitOfWork _uow;
    private readonly IFileStorage _storage;
    private readonly INotificationService _notifications;
    private readonly ILogger<PrescriptionService> _logger;

    public PrescriptionService(IUnitOfWork uow, IFileStorage storage, INotificationService notifications,
        ILogger<PrescriptionService> logger)
    {
        _uow = uow;
        _storage = storage;
        _notifications = notifications;
        _logger = logger;
    }

    public async Task<PrescriptionDto> UploadAsync(int userId, UploadPrescriptionDto dto, FileUpload file)
    {
        if (file.Length == 0) throw new BusinessRuleException("The uploaded file is empty.");
        if (file.Length > MaxFileSize) throw new BusinessRuleException("The file is too large. Maximum size is 5 MB.");

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!AllowedTypes.TryGetValue(extension, out var contentType))
            throw new BusinessRuleException("Only PDF, JPG and PNG files are accepted.");

        // Do not trust the extension alone: check the first bytes (magic number) of the file.
        var header = new byte[8];
        var read = await file.Content.ReadAsync(header, 0, header.Length);
        file.Content.Seek(0, SeekOrigin.Begin);
        if (!MatchesSignature(extension, header, read))
            throw new BusinessRuleException("The file content does not match its type. Please upload a real PDF, JPG or PNG.");

        var storedName = $"{Guid.NewGuid():N}{extension}";
        await _storage.SaveAsync(file.Content, storedName);

        var prescription = new Prescription
        {
            UserId = userId,
            PatientName = dto.PatientName.Trim(),
            DoctorName = dto.DoctorName.Trim(),
            OriginalFileName = Path.GetFileName(file.FileName),
            StoredFileName = storedName,
            ContentType = contentType
        };
        await _uow.Prescriptions.AddAsync(prescription);
        await _uow.SaveChangesAsync();
        _logger.LogInformation("Prescription {PrescriptionId} uploaded by user {UserId}", prescription.Id, userId);
        return await GetAsync(prescription.Id, userId, true);
    }

    public async Task<IReadOnlyList<PrescriptionDto>> GetMineAsync(int userId)
    {
        var list = await Base().Where(p => p.UserId == userId).OrderByDescending(p => p.UploadedAt).ToListAsync();
        return list.Select(p => p.ToDto()).ToList();
    }

    public async Task<IReadOnlyList<PrescriptionDto>> GetAllAsync(PrescriptionStatus? status)
    {
        var query = Base();
        if (status.HasValue) query = query.Where(p => p.Status == status.Value);
        var list = await query.OrderBy(p => p.Status).ThenBy(p => p.UploadedAt).ToListAsync();
        return list.Select(p => p.ToDto()).ToList();
    }

    public async Task<PrescriptionDto> GetAsync(int id, int userId, bool isStaff)
    {
        var p = await FindAuthorised(id, userId, isStaff);
        return p.ToDto();
    }

    public async Task<(Stream Content, string ContentType, string FileName)> OpenFileAsync(int id, int userId, bool isStaff)
    {
        var p = await FindAuthorised(id, userId, isStaff);
        if (!_storage.Exists(p.StoredFileName)) throw new NotFoundException("The prescription file is missing.");
        return (_storage.Open(p.StoredFileName), p.ContentType, p.OriginalFileName);
    }

    public async Task<PrescriptionDto> ReviewAsync(int id, int pharmacistId, ReviewPrescriptionDto dto)
    {
        var p = await _uow.Prescriptions.Query().Include(x => x.User).Include(x => x.ReviewedBy)
                    .FirstOrDefaultAsync(x => x.Id == id) ?? throw new NotFoundException("Prescription not found.");
        if (p.Status != PrescriptionStatus.Pending)
            throw new BusinessRuleException("This prescription has already been reviewed.");
        if (!dto.Approve && string.IsNullOrWhiteSpace(dto.Note))
            throw new BusinessRuleException("Please enter a reason when rejecting a prescription.");

        p.Status = dto.Approve ? PrescriptionStatus.Approved : PrescriptionStatus.Rejected;
        p.ReviewNote = dto.Note;
        p.ReviewedAt = DateTime.UtcNow;
        p.ReviewedById = pharmacistId;
        await _uow.SaveChangesAsync();
        _logger.LogInformation("Prescription {PrescriptionId} {Status} by pharmacist {PharmacistId}", id, p.Status, pharmacistId);

        var verdict = dto.Approve ? "approved" : "rejected";
        var message = $"Your prescription for {p.PatientName} was {verdict}." +
                      (string.IsNullOrWhiteSpace(dto.Note) ? string.Empty : $" Note from pharmacist: {dto.Note}");
        await _notifications.NotifyUserAsync(p.UserId, "PrescriptionReview", $"Prescription {verdict}", message);
        return (await GetAsync(id, pharmacistId, true));
    }

    private IQueryable<Prescription> Base() =>
        _uow.Prescriptions.QueryNoTracking().Include(p => p.User).Include(p => p.ReviewedBy);

    // Customers can only see their own prescriptions; staff can see all.
    private async Task<Prescription> FindAuthorised(int id, int userId, bool isStaff)
    {
        var p = await Base().FirstOrDefaultAsync(x => x.Id == id) ?? throw new NotFoundException("Prescription not found.");
        if (!isStaff && p.UserId != userId) throw new NotFoundException("Prescription not found.");
        return p;
    }

    private static bool MatchesSignature(string extension, byte[] h, int length)
    {
        if (length < 4) return false;
        return extension switch
        {
            ".pdf" => h[0] == 0x25 && h[1] == 0x50 && h[2] == 0x44 && h[3] == 0x46,
            ".png" => h[0] == 0x89 && h[1] == 0x50 && h[2] == 0x4E && h[3] == 0x47,
            ".jpg" or ".jpeg" => h[0] == 0xFF && h[1] == 0xD8 && h[2] == 0xFF,
            _ => false
        };
    }
}
