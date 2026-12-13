using MediQuick.API.Extensions;
using MediQuick.Core.DTOs;
using MediQuick.Core.Enums;
using MediQuick.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MediQuick.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class MedicinesController : ControllerBase
{
    private readonly IMedicineService _medicines;

    public MedicinesController(IMedicineService medicines) => _medicines = medicines;

    /// <summary>Search and filter medicines (public). Staff also see inactive/expired items.</summary>
    [HttpGet]
    public async Task<ActionResult<PagedResult<MedicineDto>>> Search([FromQuery] MedicineQuery query, [FromQuery] bool includeInactive = false)
    {
        var staffView = includeInactive && User.Identity?.IsAuthenticated == true && User.IsStaff();
        return Ok(await _medicines.SearchAsync(query, staffView));
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<MedicineDto>> Get(int id)
    {
        var staffView = User.Identity?.IsAuthenticated == true && User.IsStaff();
        return Ok(await _medicines.GetAsync(id, staffView));
    }

    [HttpGet("low-stock"), Authorize(Roles = RoleNames.Staff)]
    public async Task<ActionResult<IReadOnlyList<MedicineDto>>> LowStock() => Ok(await _medicines.GetLowStockAsync());

    [HttpPost, Authorize(Roles = RoleNames.Admin)]
    public async Task<ActionResult<MedicineDto>> Create(MedicineUpsertDto dto)
    {
        var created = await _medicines.CreateAsync(dto);
        return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
    }

    [HttpPut("{id:int}"), Authorize(Roles = RoleNames.Admin)]
    public async Task<ActionResult<MedicineDto>> Update(int id, MedicineUpsertDto dto) => Ok(await _medicines.UpdateAsync(id, dto));

    [HttpDelete("{id:int}"), Authorize(Roles = RoleNames.Admin)]
    public async Task<IActionResult> Delete(int id)
    {
        await _medicines.DeleteAsync(id);
        return NoContent();
    }

    /// <summary>Set the stock quantity (admin or pharmacist).</summary>
    [HttpPatch("{id:int}/stock"), Authorize(Roles = RoleNames.Staff)]
    public async Task<ActionResult<MedicineDto>> UpdateStock(int id, StockUpdateDto dto) => Ok(await _medicines.UpdateStockAsync(id, dto.Quantity));

    /// <summary>Show or hide a medicine (availability) - admin or pharmacist.</summary>
    [HttpPatch("{id:int}/availability"), Authorize(Roles = RoleNames.Staff)]
    public async Task<ActionResult<MedicineDto>> SetAvailability(int id, [FromQuery] bool isActive) => Ok(await _medicines.SetAvailabilityAsync(id, isActive));
}

[ApiController]
[Route("api/[controller]")]
public class CategoriesController : ControllerBase
{
    private readonly ICategoryService _categories;

    public CategoriesController(ICategoryService categories) => _categories = categories;

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<CategoryDto>>> GetAll() => Ok(await _categories.GetAllAsync());

    [HttpPost, Authorize(Roles = RoleNames.Admin)]
    public async Task<ActionResult<CategoryDto>> Create(CategoryUpsertDto dto) => Ok(await _categories.CreateAsync(dto));

    [HttpPut("{id:int}"), Authorize(Roles = RoleNames.Admin)]
    public async Task<ActionResult<CategoryDto>> Update(int id, CategoryUpsertDto dto) => Ok(await _categories.UpdateAsync(id, dto));

    [HttpDelete("{id:int}"), Authorize(Roles = RoleNames.Admin)]
    public async Task<IActionResult> Delete(int id)
    {
        await _categories.DeleteAsync(id);
        return NoContent();
    }
}
