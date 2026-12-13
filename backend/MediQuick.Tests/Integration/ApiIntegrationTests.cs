using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using MediQuick.Core.DTOs;
using Xunit;

namespace MediQuick.Tests.Integration;

/// <summary>Module 8 - integration tests against the real HTTP pipeline (auth, authorization, validation, business flow).</summary>
public class ApiIntegrationTests : IClassFixture<ApiFactory>
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };
    private readonly ApiFactory _factory;

    public ApiIntegrationTests(ApiFactory factory) => _factory = factory;

    private async Task<HttpClient> LoginAsync(string email, string password)
    {
        var client = _factory.CreateClient();
        var response = await client.PostAsJsonAsync("/api/auth/login", new { email, password });
        response.EnsureSuccessStatusCode();
        var auth = await response.Content.ReadFromJsonAsync<AuthResponse>(Json);
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth!.Token);
        return client;
    }

    [Fact]
    public async Task Medicines_ArePublic_AndExpiredItemsAreHidden()
    {
        var client = _factory.CreateClient();
        var result = await client.GetFromJsonAsync<PagedResult<MedicineDto>>("/api/medicines?pageSize=50", Json);
        Assert.NotNull(result);
        Assert.True(result!.TotalCount > 5);
        Assert.DoesNotContain(result.Items, m => m.Name.StartsWith("Expired"));
    }

    [Fact]
    public async Task Cart_RequiresAuthentication() =>
        Assert.Equal(HttpStatusCode.Unauthorized, (await _factory.CreateClient().GetAsync("/api/cart")).StatusCode);

    [Fact]
    public async Task Login_WithWrongPassword_Returns401()
    {
        var response = await _factory.CreateClient().PostAsJsonAsync("/api/auth/login",
            new { email = "customer@mediquick.local", password = "wrong-password" });
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Register_WithInvalidData_Returns400()
    {
        var response = await _factory.CreateClient().PostAsJsonAsync("/api/auth/register",
            new { fullName = "A", email = "not-an-email", password = "short" });
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Customer_CannotUseAdminEndpoints()
    {
        var client = await LoginAsync("customer@mediquick.local", "Customer@12345");
        Assert.Equal(HttpStatusCode.Forbidden, (await client.GetAsync("/api/dashboard/admin")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await client.GetAsync("/api/users/customers")).StatusCode);
    }

    [Fact]
    public async Task Admin_CanReadDashboard()
    {
        var client = await LoginAsync("admin@mediquick.local", "Admin@12345");
        var dashboard = await client.GetFromJsonAsync<DashboardDto>("/api/dashboard/admin", Json);
        Assert.NotNull(dashboard);
        Assert.True(dashboard!.TotalMedicines > 0);
        Assert.Equal(7, dashboard.SalesLast7Days.Count);
    }

    [Fact]
    public async Task Pharmacist_CanApprovePrescription_ButAdminCannot()
    {
        var pharmacist = await LoginAsync("pharmacist@mediquick.local", "Pharma@12345");
        var admin = await LoginAsync("admin@mediquick.local", "Admin@12345");
        var pending = (await pharmacist.GetFromJsonAsync<List<PrescriptionDto>>("/api/prescriptions?status=Pending", Json))!;
        Assert.NotEmpty(pending);

        var adminAttempt = await admin.PutAsJsonAsync($"/api/prescriptions/{pending[0].Id}/review", new { approve = true });
        Assert.Equal(HttpStatusCode.Forbidden, adminAttempt.StatusCode);

        var approved = await pharmacist.PutAsJsonAsync($"/api/prescriptions/{pending[0].Id}/review", new { approve = true, note = "ok" });
        Assert.Equal(HttpStatusCode.OK, approved.StatusCode);
    }

    [Fact]
    public async Task Customer_CompleteOrderWorkflow_AddToCart_Order_Track_Cancel()
    {
        var client = await LoginAsync("customer@mediquick.local", "Customer@12345");
        var medicines = (await client.GetFromJsonAsync<PagedResult<MedicineDto>>("/api/medicines?pageSize=50", Json))!;
        var otc = medicines.Items.First(m => !m.RequiresPrescription && m.StockQuantity > 5);

        var add = await client.PostAsJsonAsync("/api/cart", new { medicineId = otc.Id, quantity = 2 });
        Assert.Equal(HttpStatusCode.OK, add.StatusCode);

        var place = await client.PostAsJsonAsync("/api/orders", new { shippingAddress = "12 Sample Street, Demo City", paymentMethod = "CashOnDelivery" });
        Assert.Equal(HttpStatusCode.OK, place.StatusCode);
        var order = (await place.Content.ReadFromJsonAsync<OrderDto>(Json))!;
        Assert.Equal(otc.Price * 2, order.Total);

        var afterOrder = (await client.GetFromJsonAsync<MedicineDto>($"/api/medicines/{otc.Id}", Json))!;
        Assert.Equal(otc.StockQuantity - 2, afterOrder.StockQuantity);

        var tracked = await client.GetFromJsonAsync<OrderDto>($"/api/orders/{order.Id}", Json);
        Assert.Equal(order.OrderNumber, tracked!.OrderNumber);

        var cancel = await client.PostAsync($"/api/orders/{order.Id}/cancel", null);
        Assert.Equal(HttpStatusCode.OK, cancel.StatusCode);
        var restored = (await client.GetFromJsonAsync<MedicineDto>($"/api/medicines/{otc.Id}", Json))!;
        Assert.Equal(otc.StockQuantity, restored.StockQuantity);
    }

    [Fact]
    public async Task Customer_CannotSeeAnotherCustomersOrder()
    {
        var admin = await LoginAsync("admin@mediquick.local", "Admin@12345");
        var all = (await admin.GetFromJsonAsync<List<OrderDto>>("/api/orders", Json))!;
        var demoCustomer = await LoginAsync("customer@mediquick.local", "Customer@12345");
        var foreign = all.First(o => o.CustomerName == "Asha Verma");

        Assert.Equal(HttpStatusCode.NotFound, (await demoCustomer.GetAsync($"/api/orders/{foreign.Id}")).StatusCode);
    }

    [Fact]
    public async Task Cart_RejectsQuantityAboveStock()
    {
        var client = await LoginAsync("customer@mediquick.local", "Customer@12345");
        var medicines = (await client.GetFromJsonAsync<PagedResult<MedicineDto>>("/api/medicines?pageSize=50", Json))!;
        var m = medicines.Items.First(x => x.StockQuantity < 50 && !x.RequiresPrescription);
        var response = await client.PostAsJsonAsync("/api/cart", new { medicineId = m.Id, quantity = 50 });
        Assert.True(response.StatusCode is HttpStatusCode.BadRequest);
    }
}
