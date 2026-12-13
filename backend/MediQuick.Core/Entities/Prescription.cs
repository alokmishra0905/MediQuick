using MediQuick.Core.Enums;

namespace MediQuick.Core.Entities;

public class Prescription : BaseEntity
{
    public int UserId { get; set; }
    public User? User { get; set; }
    public string PatientName { get; set; } = string.Empty;
    public string DoctorName { get; set; } = string.Empty;
    public string OriginalFileName { get; set; } = string.Empty;
    /// <summary>Random file name on disk. The real folder is never exposed through the web server.</summary>
    public string StoredFileName { get; set; } = string.Empty;
    public string ContentType { get; set; } = string.Empty;
    public PrescriptionStatus Status { get; set; } = PrescriptionStatus.Pending;
    public string? ReviewNote { get; set; }
    public DateTime UploadedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ReviewedAt { get; set; }
    public int? ReviewedById { get; set; }
    public User? ReviewedBy { get; set; }
}

public class Notification : BaseEntity
{
    public int? UserId { get; set; }
    public User? User { get; set; }
    public string Type { get; set; } = string.Empty;
    public string Subject { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public bool IsRead { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
