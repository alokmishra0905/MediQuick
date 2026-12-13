using MediQuick.Core.DTOs;
using MediQuick.Core.Enums;

namespace MediQuick.Core.Interfaces;

public interface IAuthService
{
    Task<AuthResponse> RegisterAsync(RegisterDto dto);
    Task<AuthResponse> LoginAsync(LoginDto dto);
}

public interface IUserService
{
    Task<UserDto> GetAsync(int userId);
    Task<UserDto> UpdateProfileAsync(int userId, UpdateProfileDto dto);
    Task<IReadOnlyList<UserDto>> ListCustomersAsync(string? search);
    Task<UserDto> SetActiveAsync(int userId, bool isActive);
}

public interface ICategoryService
{
    Task<IReadOnlyList<CategoryDto>> GetAllAsync();
    Task<CategoryDto> CreateAsync(CategoryUpsertDto dto);
    Task<CategoryDto> UpdateAsync(int id, CategoryUpsertDto dto);
    Task DeleteAsync(int id);
}

public interface IMedicineService
{
    Task<PagedResult<MedicineDto>> SearchAsync(MedicineQuery query, bool includeInactive);
    Task<MedicineDto> GetAsync(int id, bool includeInactive);
    Task<MedicineDto> CreateAsync(MedicineUpsertDto dto);
    Task<MedicineDto> UpdateAsync(int id, MedicineUpsertDto dto);
    Task DeleteAsync(int id);
    Task<MedicineDto> UpdateStockAsync(int id, int quantity);
    Task<MedicineDto> SetAvailabilityAsync(int id, bool isActive);
    Task<IReadOnlyList<MedicineDto>> GetLowStockAsync();
}

public interface ICartService
{
    Task<CartDto> GetAsync(int userId);
    Task<CartDto> AddAsync(int userId, AddToCartDto dto);
    Task<CartDto> UpdateQuantityAsync(int userId, int medicineId, int quantity);
    Task<CartDto> RemoveAsync(int userId, int medicineId);
}

public interface ICouponService
{
    Task<IReadOnlyList<CouponDto>> GetAllAsync();
    Task<CouponDto> CreateAsync(CouponUpsertDto dto);
    Task<CouponDto> UpdateAsync(int id, CouponUpsertDto dto);
    Task DeleteAsync(int id);
    Task<CouponValidationDto> ValidateAsync(ValidateCouponDto dto);
}

public interface IPrescriptionService
{
    Task<PrescriptionDto> UploadAsync(int userId, UploadPrescriptionDto dto, FileUpload file);
    Task<IReadOnlyList<PrescriptionDto>> GetMineAsync(int userId);
    Task<IReadOnlyList<PrescriptionDto>> GetAllAsync(PrescriptionStatus? status);
    Task<PrescriptionDto> GetAsync(int id, int userId, bool isStaff);
    Task<(Stream Content, string ContentType, string FileName)> OpenFileAsync(int id, int userId, bool isStaff);
    Task<PrescriptionDto> ReviewAsync(int id, int pharmacistId, ReviewPrescriptionDto dto);
}

public interface IOrderService
{
    Task<OrderDto> PlaceAsync(int userId, PlaceOrderDto dto);
    Task<IReadOnlyList<OrderDto>> GetMineAsync(int userId);
    Task<IReadOnlyList<OrderDto>> GetAllAsync(OrderStatus? status, bool prescriptionOnly);
    Task<OrderDto> GetAsync(int orderId, int userId, bool isStaff);
    Task<OrderDto> CancelAsync(int orderId, int userId, bool isStaff);
    Task<OrderDto> UpdateStatusAsync(int orderId, OrderStatus newStatus, bool isAdmin);
    Task<ReorderResultDto> ReorderAsync(int orderId, int userId);
}

public interface IDashboardService
{
    Task<DashboardDto> GetAdminDashboardAsync();
    Task<PharmacistDashboardDto> GetPharmacistDashboardAsync();
    Task<IReadOnlyList<SalesPointDto>> GetSalesReportAsync(DateTime from, DateTime to);
}

public interface INotificationService
{
    Task NotifyUserAsync(int userId, string type, string subject, string message);
    Task NotifyAdminsAsync(string type, string subject, string message);
    Task<IReadOnlyList<NotificationDto>> GetForUserAsync(int userId);
    Task MarkAllReadAsync(int userId);
}
