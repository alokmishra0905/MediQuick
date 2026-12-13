using MediQuick.Core.Entities;

namespace MediQuick.Core.Interfaces;

/// <summary>Module 10 - Repository pattern. Services depend on this abstraction, not on EF Core directly.</summary>
public interface IRepository<T> where T : BaseEntity
{
    IQueryable<T> Query();
    IQueryable<T> QueryNoTracking();
    Task<T?> GetByIdAsync(int id);
    Task AddAsync(T entity);
    void Remove(T entity);
}

public interface ITransaction : IAsyncDisposable
{
    Task CommitAsync(CancellationToken ct = default);
    Task RollbackAsync(CancellationToken ct = default);
}

/// <summary>Groups repositories under one SaveChanges / transaction boundary.</summary>
public interface IUnitOfWork
{
    IRepository<User> Users { get; }
    IRepository<Role> Roles { get; }
    IRepository<Category> Categories { get; }
    IRepository<Medicine> Medicines { get; }
    IRepository<CartItem> CartItems { get; }
    IRepository<Prescription> Prescriptions { get; }
    IRepository<Order> Orders { get; }
    IRepository<Coupon> Coupons { get; }
    IRepository<Notification> Notifications { get; }

    Task<int> SaveChangesAsync(CancellationToken ct = default);
    Task<ITransaction> BeginTransactionAsync(CancellationToken ct = default);
}

public interface IPasswordHasher
{
    string Hash(string password);
    bool Verify(string password, string hash);
}

public interface ITokenService
{
    (string Token, DateTime ExpiresAt) CreateToken(User user, string roleName);
}

public interface IFileStorage
{
    Task SaveAsync(Stream content, string storedFileName, CancellationToken ct = default);
    Stream Open(string storedFileName);
    bool Exists(string storedFileName);
}

/// <summary>Module 17 - talks to the independent Notification microservice over HTTP.</summary>
public interface INotificationClient
{
    Task SendEmailAsync(string to, string subject, string body, CancellationToken ct = default);
}
