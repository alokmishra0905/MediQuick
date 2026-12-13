using MediQuick.API.Extensions;
using MediQuick.Core.DTOs;
using MediQuick.Core.Enums;
using MediQuick.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MediQuick.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = RoleNames.Customer)]
public class CartController : ControllerBase
{
    private readonly ICartService _cart;

    public CartController(ICartService cart) => _cart = cart;

    [HttpGet]
    public async Task<ActionResult<CartDto>> Get() => Ok(await _cart.GetAsync(User.GetUserId()));

    [HttpPost]
    public async Task<ActionResult<CartDto>> Add(AddToCartDto dto) => Ok(await _cart.AddAsync(User.GetUserId(), dto));

    [HttpPut("{medicineId:int}")]
    public async Task<ActionResult<CartDto>> UpdateQuantity(int medicineId, UpdateCartDto dto) =>
        Ok(await _cart.UpdateQuantityAsync(User.GetUserId(), medicineId, dto.Quantity));

    [HttpDelete("{medicineId:int}")]
    public async Task<ActionResult<CartDto>> Remove(int medicineId) => Ok(await _cart.RemoveAsync(User.GetUserId(), medicineId));
}

[ApiController]
[Route("api/[controller]")]
public class CouponsController : ControllerBase
{
    private readonly ICouponService _coupons;

    public CouponsController(ICouponService coupons) => _coupons = coupons;

    [HttpPost("validate"), Authorize(Roles = RoleNames.Customer)]
    public async Task<ActionResult<CouponValidationDto>> Validate(ValidateCouponDto dto) => Ok(await _coupons.ValidateAsync(dto));

    [HttpGet, Authorize(Roles = RoleNames.Admin)]
    public async Task<ActionResult<IReadOnlyList<CouponDto>>> GetAll() => Ok(await _coupons.GetAllAsync());

    [HttpPost, Authorize(Roles = RoleNames.Admin)]
    public async Task<ActionResult<CouponDto>> Create(CouponUpsertDto dto) => Ok(await _coupons.CreateAsync(dto));

    [HttpPut("{id:int}"), Authorize(Roles = RoleNames.Admin)]
    public async Task<ActionResult<CouponDto>> Update(int id, CouponUpsertDto dto) => Ok(await _coupons.UpdateAsync(id, dto));

    [HttpDelete("{id:int}"), Authorize(Roles = RoleNames.Admin)]
    public async Task<IActionResult> Delete(int id)
    {
        await _coupons.DeleteAsync(id);
        return NoContent();
    }
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class OrdersController : ControllerBase
{
    private readonly IOrderService _orders;

    public OrdersController(IOrderService orders) => _orders = orders;

    /// <summary>Place an order from the current cart (customers only, runs in one DB transaction).</summary>
    [HttpPost, Authorize(Roles = RoleNames.Customer)]
    public async Task<ActionResult<OrderDto>> Place(PlaceOrderDto dto) => Ok(await _orders.PlaceAsync(User.GetUserId(), dto));

    [HttpGet("mine"), Authorize(Roles = RoleNames.Customer)]
    public async Task<ActionResult<IReadOnlyList<OrderDto>>> Mine() => Ok(await _orders.GetMineAsync(User.GetUserId()));

    /// <summary>All orders (admin/pharmacist). Optional filters: status, prescriptionOnly.</summary>
    [HttpGet, Authorize(Roles = RoleNames.Staff)]
    public async Task<ActionResult<IReadOnlyList<OrderDto>>> GetAll([FromQuery] OrderStatus? status, [FromQuery] bool prescriptionOnly = false) =>
        Ok(await _orders.GetAllAsync(status, prescriptionOnly));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<OrderDto>> Get(int id) => Ok(await _orders.GetAsync(id, User.GetUserId(), User.IsStaff()));

    [HttpPost("{id:int}/cancel")]
    public async Task<ActionResult<OrderDto>> Cancel(int id) => Ok(await _orders.CancelAsync(id, User.GetUserId(), User.IsStaff()));

    [HttpPost("{id:int}/reorder"), Authorize(Roles = RoleNames.Customer)]
    public async Task<ActionResult<ReorderResultDto>> Reorder(int id) => Ok(await _orders.ReorderAsync(id, User.GetUserId()));

    /// <summary>Move an order to its next status. Pharmacists may only set Processing.</summary>
    [HttpPut("{id:int}/status"), Authorize(Roles = RoleNames.Staff)]
    public async Task<ActionResult<OrderDto>> UpdateStatus(int id, UpdateOrderStatusDto dto) =>
        Ok(await _orders.UpdateStatusAsync(id, dto.Status, User.IsInRole(RoleNames.Admin)));
}
