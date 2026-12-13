using MediQuick.Core.DTOs;
using MediQuick.Core.Exceptions;
using MediQuick.Core.Interfaces;
using MediQuick.Infrastructure.Services;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Xunit;

namespace MediQuick.Tests.Unit;

public class CartAndPrescriptionTests
{
    [Fact]
    public async Task AddToCart_Throws_WhenQuantityExceedsStock()
    {
        var db = TestHelpers.CreateDb();
        var (customer, otc, _) = TestHelpers.Seed(db, otcStock: 3);
        var service = new CartService(TestHelpers.CreateUow(db));

        await service.AddAsync(customer.Id, new AddToCartDto { MedicineId = otc.Id, Quantity = 2 });
        var ex = await Assert.ThrowsAsync<BusinessRuleException>(() =>
            service.AddAsync(customer.Id, new AddToCartDto { MedicineId = otc.Id, Quantity = 2 }));

        Assert.Contains("in stock", ex.Message);
    }

    [Fact]
    public async Task AddToCart_MergesQuantities_AndCalculatesSubtotal()
    {
        var db = TestHelpers.CreateDb();
        var (customer, otc, _) = TestHelpers.Seed(db);
        var service = new CartService(TestHelpers.CreateUow(db));

        await service.AddAsync(customer.Id, new AddToCartDto { MedicineId = otc.Id, Quantity = 1 });
        var cart = await service.AddAsync(customer.Id, new AddToCartDto { MedicineId = otc.Id, Quantity = 2 });

        Assert.Single(cart.Items);
        Assert.Equal(3, cart.ItemCount);
        Assert.Equal(30m, cart.SubTotal);
    }

    [Theory]
    [InlineData("malware.exe", "application/octet-stream")]
    [InlineData("script.html", "text/html")]
    public async Task Upload_RejectsDisallowedFileTypes(string fileName, string contentType)
    {
        var db = TestHelpers.CreateDb();
        var service = new PrescriptionService(TestHelpers.CreateUow(db), new Mock<IFileStorage>().Object,
            new Mock<INotificationService>().Object, NullLogger<PrescriptionService>.Instance);
        var file = new FileUpload(new MemoryStream(new byte[] { 1, 2, 3, 4 }), fileName, contentType, 4);

        await Assert.ThrowsAsync<BusinessRuleException>(() =>
            service.UploadAsync(1, new UploadPrescriptionDto { PatientName = "P", DoctorName = "D" }, file));
    }

    [Fact]
    public async Task Upload_RejectsFileWhoseContentDoesNotMatchExtension()
    {
        var db = TestHelpers.CreateDb();
        var service = new PrescriptionService(TestHelpers.CreateUow(db), new Mock<IFileStorage>().Object,
            new Mock<INotificationService>().Object, NullLogger<PrescriptionService>.Instance);
        var fake = System.Text.Encoding.ASCII.GetBytes("this is not a pdf");
        var file = new FileUpload(new MemoryStream(fake), "fake.pdf", "application/pdf", fake.Length);

        var ex = await Assert.ThrowsAsync<BusinessRuleException>(() =>
            service.UploadAsync(1, new UploadPrescriptionDto { PatientName = "P", DoctorName = "D" }, file));
        Assert.Contains("does not match", ex.Message);
    }

    [Fact]
    public async Task Upload_RejectsFilesLargerThanFiveMb()
    {
        var db = TestHelpers.CreateDb();
        var service = new PrescriptionService(TestHelpers.CreateUow(db), new Mock<IFileStorage>().Object,
            new Mock<INotificationService>().Object, NullLogger<PrescriptionService>.Instance);
        var file = new FileUpload(new MemoryStream(new byte[10]), "big.pdf", "application/pdf", 6 * 1024 * 1024);

        await Assert.ThrowsAsync<BusinessRuleException>(() =>
            service.UploadAsync(1, new UploadPrescriptionDto { PatientName = "P", DoctorName = "D" }, file));
    }
}
