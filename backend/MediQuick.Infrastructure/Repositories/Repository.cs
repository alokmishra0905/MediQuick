using MediQuick.Core.Entities;
using MediQuick.Core.Interfaces;
using MediQuick.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace MediQuick.Infrastructure.Repositories;

public class Repository<T> : IRepository<T> where T : BaseEntity
{
    private readonly DbSet<T> _set;

    public Repository(AppDbContext db) => _set = db.Set<T>();

    public IQueryable<T> Query() => _set;
    public IQueryable<T> QueryNoTracking() => _set.AsNoTracking();
    public async Task<T?> GetByIdAsync(int id) => await _set.FindAsync(id);
    public async Task AddAsync(T entity) => await _set.AddAsync(entity);
    public void Remove(T entity) => _set.Remove(entity);
}

public class UnitOfWork : IUnitOfWork
{
    private readonly AppDbContext _db;
    private IRepository<User>? _users;
    private IRepository<Role>? _roles;
    private IRepository<Category>? _categories;
    private IRepository<Medicine>? _medicines;
    private IRepository<CartItem>? _cartItems;
    private IRepository<Prescription>? _prescriptions;
    private IRepository<Order>? _orders;
    private IRepository<Coupon>? _coupons;
    private IRepository<Notification>? _notifications;

    public UnitOfWork(AppDbContext db) => _db = db;

    public IRepository<User> Users => _users ??= new Repository<User>(_db);
    public IRepository<Role> Roles => _roles ??= new Repository<Role>(_db);
    public IRepository<Category> Categories => _categories ??= new Repository<Category>(_db);
    public IRepository<Medicine> Medicines => _medicines ??= new Repository<Medicine>(_db);
    public IRepository<CartItem> CartItems => _cartItems ??= new Repository<CartItem>(_db);
    public IRepository<Prescription> Prescriptions => _prescriptions ??= new Repository<Prescription>(_db);
    public IRepository<Order> Orders => _orders ??= new Repository<Order>(_db);
    public IRepository<Coupon> Coupons => _coupons ??= new Repository<Coupon>(_db);
    public IRepository<Notification> Notifications => _notifications ??= new Repository<Notification>(_db);

    public Task<int> SaveChangesAsync(CancellationToken ct = default) => _db.SaveChangesAsync(ct);

    public async Task<ITransaction> BeginTransactionAsync(CancellationToken ct = default)
    {
        // Serializable isolation: two customers cannot both buy the last strip of a medicine.
        var tx = await _db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable, ct);
        return new EfTransaction(tx);
    }

    private sealed class EfTransaction : ITransaction
    {
        private readonly IDbContextTransaction _tx;
        public EfTransaction(IDbContextTransaction tx) => _tx = tx;
        public Task CommitAsync(CancellationToken ct = default) => _tx.CommitAsync(ct);
        public Task RollbackAsync(CancellationToken ct = default) => _tx.RollbackAsync(ct);
        public ValueTask DisposeAsync() => _tx.DisposeAsync();
    }
}
