using MediQuick.Core.DTOs;
using MediQuick.Core.Entities;
using MediQuick.Core.Exceptions;
using MediQuick.Core.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace MediQuick.Infrastructure.Services;

public class CartService : ICartService
{
    private readonly IUnitOfWork _uow;

    public CartService(IUnitOfWork uow) => _uow = uow;

    public async Task<CartDto> GetAsync(int userId)
    {
        var items = await _uow.CartItems.QueryNoTracking().Include(c => c.Medicine)
            .Where(c => c.UserId == userId).OrderBy(c => c.Id).ToListAsync();
        var dtos = items.Select(c => new CartItemDto(c.MedicineId, c.Medicine!.Name, c.Medicine.ImageUrl, c.Medicine.Price,
            c.Quantity, c.Medicine.StockQuantity, c.Medicine.RequiresPrescription, c.Quantity * c.Medicine.Price)).ToList();
        return new CartDto(dtos, dtos.Sum(i => i.LineTotal), dtos.Sum(i => i.Quantity), dtos.Any(i => i.RequiresPrescription));
    }

    public async Task<CartDto> AddAsync(int userId, AddToCartDto dto)
    {
        var medicine = await _uow.Medicines.GetByIdAsync(dto.MedicineId);
        if (medicine is null || !medicine.IsActive) throw new NotFoundException("Medicine not found.");
        if (medicine.IsExpired) throw new BusinessRuleException($"{medicine.Name} has expired and cannot be ordered.");

        var existing = await _uow.CartItems.Query().FirstOrDefaultAsync(c => c.UserId == userId && c.MedicineId == dto.MedicineId);
        var newQuantity = (existing?.Quantity ?? 0) + dto.Quantity;
        if (newQuantity > medicine.StockQuantity)
            throw new BusinessRuleException($"Only {medicine.StockQuantity} unit(s) of {medicine.Name} are in stock.");

        if (existing is null)
            await _uow.CartItems.AddAsync(new CartItem { UserId = userId, MedicineId = dto.MedicineId, Quantity = newQuantity });
        else
            existing.Quantity = newQuantity;

        await _uow.SaveChangesAsync();
        return await GetAsync(userId);
    }

    public async Task<CartDto> UpdateQuantityAsync(int userId, int medicineId, int quantity)
    {
        var item = await _uow.CartItems.Query().Include(c => c.Medicine)
                       .FirstOrDefaultAsync(c => c.UserId == userId && c.MedicineId == medicineId)
                   ?? throw new NotFoundException("Item not found in your cart.");
        if (quantity > item.Medicine!.StockQuantity)
            throw new BusinessRuleException($"Only {item.Medicine.StockQuantity} unit(s) of {item.Medicine.Name} are in stock.");
        item.Quantity = quantity;
        await _uow.SaveChangesAsync();
        return await GetAsync(userId);
    }

    public async Task<CartDto> RemoveAsync(int userId, int medicineId)
    {
        var item = await _uow.CartItems.Query().FirstOrDefaultAsync(c => c.UserId == userId && c.MedicineId == medicineId);
        if (item is not null)
        {
            _uow.CartItems.Remove(item);
            await _uow.SaveChangesAsync();
        }
        return await GetAsync(userId);
    }
}

public class CouponService : ICouponService
{
    private readonly IUnitOfWork _uow;

    public CouponService(IUnitOfWork uow) => _uow = uow;

    public async Task<IReadOnlyList<CouponDto>> GetAllAsync()
    {
        var coupons = await _uow.Coupons.QueryNoTracking().OrderByDescending(c => c.Id).ToListAsync();
        return coupons.Select(c => c.ToDto()).ToList();
    }

    public async Task<CouponDto> CreateAsync(CouponUpsertDto dto)
    {
        var code = dto.Code.Trim().ToUpperInvariant();
        if (await _uow.Coupons.QueryNoTracking().AnyAsync(c => c.Code == code))
            throw new ConflictException("A coupon with this code already exists.");
        var coupon = new Coupon();
        Apply(coupon, dto, code);
        await _uow.Coupons.AddAsync(coupon);
        await _uow.SaveChangesAsync();
        return coupon.ToDto();
    }

    public async Task<CouponDto> UpdateAsync(int id, CouponUpsertDto dto)
    {
        var coupon = await _uow.Coupons.GetByIdAsync(id) ?? throw new NotFoundException("Coupon not found.");
        var code = dto.Code.Trim().ToUpperInvariant();
        if (await _uow.Coupons.QueryNoTracking().AnyAsync(c => c.Code == code && c.Id != id))
            throw new ConflictException("A coupon with this code already exists.");
        Apply(coupon, dto, code);
        await _uow.SaveChangesAsync();
        return coupon.ToDto();
    }

    public async Task DeleteAsync(int id)
    {
        var coupon = await _uow.Coupons.GetByIdAsync(id) ?? throw new NotFoundException("Coupon not found.");
        if (await _uow.Orders.QueryNoTracking().AnyAsync(o => o.CouponId == id))
        {
            coupon.IsActive = false; // used coupons are kept for order history
        }
        else
        {
            _uow.Coupons.Remove(coupon);
        }
        await _uow.SaveChangesAsync();
    }

    public async Task<CouponValidationDto> ValidateAsync(ValidateCouponDto dto)
    {
        var code = dto.Code.Trim().ToUpperInvariant();
        var coupon = await _uow.Coupons.QueryNoTracking().FirstOrDefaultAsync(c => c.Code == code);
        if (coupon is null || !coupon.IsActive || coupon.ExpiryDate.Date < DateTime.UtcNow.Date)
            throw new BusinessRuleException("This coupon code is invalid or has expired.");
        var amount = Math.Round(dto.SubTotal * coupon.DiscountPercent / 100m, 2);
        return new CouponValidationDto(coupon.Code, coupon.DiscountPercent, amount, $"{coupon.DiscountPercent:0.##}% discount applied.");
    }

    private static void Apply(Coupon c, CouponUpsertDto d, string code)
    {
        c.Code = code;
        c.Description = d.Description;
        c.DiscountPercent = d.DiscountPercent;
        c.ExpiryDate = d.ExpiryDate.Date;
        c.IsActive = d.IsActive;
    }
}
