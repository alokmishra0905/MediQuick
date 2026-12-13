using MediQuick.API.Controllers;
using MediQuick.Core.DTOs;
using MediQuick.Core.Exceptions;
using MediQuick.Core.Interfaces;
using Microsoft.AspNetCore.Mvc;
using Moq;
using Xunit;

namespace MediQuick.Tests.Unit;

public class MedicinesControllerTests
{
    [Fact]
    public async Task Get_ReturnsOkWithMedicine_FromMockedService()
    {
        var dto = new MedicineDto(1, "Test", "d", "m", "1mg", 1m, 5, 2, false, DateTime.UtcNow.AddYears(1), null, 1, "Cat", true, false, false);
        var service = new Mock<IMedicineService>();
        service.Setup(s => s.GetAsync(1, false)).ReturnsAsync(dto);
        var controller = new MedicinesController(service.Object)
        {
            ControllerContext = new ControllerContext { HttpContext = new Microsoft.AspNetCore.Http.DefaultHttpContext() }
        };

        var result = await controller.Get(1);

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        Assert.Equal(dto, ok.Value);
    }

    [Fact]
    public async Task Get_PropagatesNotFound_WhenServiceThrows()
    {
        var service = new Mock<IMedicineService>();
        service.Setup(s => s.GetAsync(99, false)).ThrowsAsync(new NotFoundException("Medicine not found."));
        var controller = new MedicinesController(service.Object)
        {
            ControllerContext = new ControllerContext { HttpContext = new Microsoft.AspNetCore.Http.DefaultHttpContext() }
        };

        await Assert.ThrowsAsync<NotFoundException>(() => controller.Get(99));
    }
}
