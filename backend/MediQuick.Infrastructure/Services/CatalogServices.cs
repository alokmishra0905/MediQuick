using MediQuick.Core.DTOs;
using MediQuick.Core.Entities;
using MediQuick.Core.Exceptions;
using MediQuick.Core.Interfaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace MediQuick.Infrastructure.Services;

public class CategoryService : ICategoryService
{
    private readonly IUnitOfWork _uow;

    public CategoryService(IUnitOfWork uow) => _uow = uow;

    public async Task<IReadOnlyList<CategoryDto>> GetAllAsync()
    {
        var categories = await _uow.Categories.QueryNoTracking().OrderBy(c => c.Name)
            .Select(c => new CategoryDto(c.Id, c.Name, c.Description, c.Medicines.Count)).ToListAsync();
        return categories;
    }

    public async Task<CategoryDto> CreateAsync(CategoryUpsertDto dto)
    {
        var name = dto.Name.Trim();
        if (await _uow.Categories.QueryNoTracking().AnyAsync(c => c.Name == name))
            throw new ConflictException("A category with this name already exists.");
        var category = new Category { Name = name, Description = dto.Description };
        await _uow.Categories.AddAsync(category);
        await _uow.SaveChangesAsync();
        return new CategoryDto(category.Id, category.Name, category.Description, 0);
    }

    public async Task<CategoryDto> UpdateAsync(int id, CategoryUpsertDto dto)
    {
        var category = await _uow.Categories.GetByIdAsync(id) ?? throw new NotFoundException("Category not found.");
        var name = dto.Name.Trim();
        if (await _uow.Categories.QueryNoTracking().AnyAsync(c => c.Name == name && c.Id != id))
            throw new ConflictException("A category with this name already exists.");
        category.Name = name;
        category.Description = dto.Description;
        await _uow.SaveChangesAsync();
        var count = await _uow.Medicines.QueryNoTracking().CountAsync(m => m.CategoryId == id);
        return new CategoryDto(category.Id, category.Name, category.Description, count);
    }

    public async Task DeleteAsync(int id)
    {
        var category = await _uow.Categories.GetByIdAsync(id) ?? throw new NotFoundException("Category not found.");
        if (await _uow.Medicines.QueryNoTracking().AnyAsync(m => m.CategoryId == id))
            throw new BusinessRuleException("This category still contains medicines. Move or delete them first.");
        _uow.Categories.Remove(category);
        await _uow.SaveChangesAsync();
    }
}

public class MedicineService : IMedicineService
{
    private readonly IUnitOfWork _uow;
    private readonly ILogger<MedicineService> _logger;

    public MedicineService(IUnitOfWork uow, ILogger<MedicineService> logger)
    {
        _uow = uow;
        _logger = logger;
    }

    // Module 2 - LINQ: search + filter + sort + paging built as one composable query.
    public async Task<PagedResult<MedicineDto>> SearchAsync(MedicineQuery q, bool includeInactive)
    {
        var page = Math.Max(1, q.Page);
        var pageSize = Math.Clamp(q.PageSize, 1, 100);
        var today = DateTime.UtcNow.Date;

        var query = _uow.Medicines.QueryNoTracking().Include(m => m.Category).AsQueryable();
        if (!includeInactive)
            query = query.Where(m => m.IsActive && m.ExpiryDate > today);
        if (!string.IsNullOrWhiteSpace(q.Search))
        {
            var term = q.Search.Trim();
            query = query.Where(m => m.Name.Contains(term) || m.Manufacturer.Contains(term));
        }
        if (q.CategoryId.HasValue) query = query.Where(m => m.CategoryId == q.CategoryId.Value);
        if (q.MinPrice.HasValue) query = query.Where(m => m.Price >= q.MinPrice.Value);
        if (q.MaxPrice.HasValue) query = query.Where(m => m.Price <= q.MaxPrice.Value);

        query = q.Sort switch
        {
            "price_asc" => query.OrderBy(m => m.Price),
            "price_desc" => query.OrderByDescending(m => m.Price),
            "expiry" => query.OrderBy(m => m.ExpiryDate),
            "stock" => query.OrderBy(m => m.StockQuantity),
            _ => query.OrderBy(m => m.Name)
        };

        var total = await query.CountAsync();
        var items = await query.Skip((page - 1) * pageSize).Take(pageSize).ToListAsync();
        return new PagedResult<MedicineDto>(items.Select(m => m.ToDto()).ToList(), total, page, pageSize);
    }

    public async Task<MedicineDto> GetAsync(int id, bool includeInactive)
    {
        var medicine = await _uow.Medicines.QueryNoTracking().Include(m => m.Category).FirstOrDefaultAsync(m => m.Id == id);
        if (medicine is null || (!includeInactive && !medicine.IsActive))
            throw new NotFoundException("Medicine not found.");
        return medicine.ToDto();
    }

    public async Task<MedicineDto> CreateAsync(MedicineUpsertDto dto)
    {
        await EnsureCategoryExists(dto.CategoryId);
        var medicine = new Medicine();
        Apply(medicine, dto);
        await _uow.Medicines.AddAsync(medicine);
        await _uow.SaveChangesAsync();
        _logger.LogInformation("Medicine created: {MedicineId} {Name}", medicine.Id, medicine.Name);
        return await GetAsync(medicine.Id, true);
    }

    public async Task<MedicineDto> UpdateAsync(int id, MedicineUpsertDto dto)
    {
        var medicine = await _uow.Medicines.GetByIdAsync(id) ?? throw new NotFoundException("Medicine not found.");
        await EnsureCategoryExists(dto.CategoryId);
        Apply(medicine, dto);
        await _uow.SaveChangesAsync();
        _logger.LogInformation("Medicine updated: {MedicineId}", id);
        return await GetAsync(id, true);
    }

    public async Task DeleteAsync(int id)
    {
        var medicine = await _uow.Medicines.GetByIdAsync(id) ?? throw new NotFoundException("Medicine not found.");
        // Medicines that were already sold are only hidden, so order history stays intact.
        var sold = await _uow.Orders.QueryNoTracking().AnyAsync(o => o.Items.Any(i => i.MedicineId == id));
        if (sold)
        {
            medicine.IsActive = false;
            _logger.LogInformation("Medicine {MedicineId} has order history, deactivated instead of deleted", id);
        }
        else
        {
            var carts = await _uow.CartItems.Query().Where(c => c.MedicineId == id).ToListAsync();
            foreach (var c in carts) _uow.CartItems.Remove(c);
            _uow.Medicines.Remove(medicine);
        }
        await _uow.SaveChangesAsync();
    }

    public async Task<MedicineDto> UpdateStockAsync(int id, int quantity)
    {
        var medicine = await _uow.Medicines.GetByIdAsync(id) ?? throw new NotFoundException("Medicine not found.");
        medicine.StockQuantity = quantity;
        await _uow.SaveChangesAsync();
        _logger.LogInformation("Stock for medicine {MedicineId} set to {Quantity}", id, quantity);
        return await GetAsync(id, true);
    }

    public async Task<MedicineDto> SetAvailabilityAsync(int id, bool isActive)
    {
        var medicine = await _uow.Medicines.GetByIdAsync(id) ?? throw new NotFoundException("Medicine not found.");
        medicine.IsActive = isActive;
        await _uow.SaveChangesAsync();
        return await GetAsync(id, true);
    }

    public async Task<IReadOnlyList<MedicineDto>> GetLowStockAsync()
    {
        var list = await _uow.Medicines.QueryNoTracking().Include(m => m.Category)
            .Where(m => m.IsActive && m.StockQuantity <= m.LowStockThreshold)
            .OrderBy(m => m.StockQuantity).ToListAsync();
        return list.Select(m => m.ToDto()).ToList();
    }

    private async Task EnsureCategoryExists(int categoryId)
    {
        if (!await _uow.Categories.QueryNoTracking().AnyAsync(c => c.Id == categoryId))
            throw new BusinessRuleException("The selected category does not exist.");
    }

    private static void Apply(Medicine m, MedicineUpsertDto d)
    {
        m.Name = d.Name.Trim();
        m.Description = d.Description.Trim();
        m.Manufacturer = d.Manufacturer.Trim();
        m.Dosage = d.Dosage.Trim();
        m.Price = d.Price;
        m.StockQuantity = d.StockQuantity;
        m.LowStockThreshold = d.LowStockThreshold;
        m.RequiresPrescription = d.RequiresPrescription;
        m.ExpiryDate = d.ExpiryDate.Date;
        m.ImageUrl = string.IsNullOrWhiteSpace(d.ImageUrl) ? "assets/medicines/tablet-blue.svg" : d.ImageUrl;
        m.CategoryId = d.CategoryId;
        m.IsActive = d.IsActive;
    }
}
