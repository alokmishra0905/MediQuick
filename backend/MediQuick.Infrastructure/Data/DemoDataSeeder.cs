using System.Text;
using MediQuick.Core.Entities;
using MediQuick.Core.Enums;
using MediQuick.Core.Interfaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace MediQuick.Infrastructure.Data;

/// <summary>
/// DEVELOPMENT ONLY. Inserts simulated demo data (fake patients, fake prescriptions, demo accounts).
/// Never enable Seed:DemoData in a real deployment.
/// </summary>
public static class DemoDataSeeder
{
    public const string DemoAdminPassword = "Admin@12345";
    public const string DemoPharmacistPassword = "Pharma@12345";
    public const string DemoCustomerPassword = "Customer@12345";

    public static async Task SeedAsync(AppDbContext db, IPasswordHasher hasher, IFileStorage storage, ILogger logger)
    {
        if (await db.Users.AnyAsync()) return; // already seeded

        var roles = await db.Roles.ToDictionaryAsync(r => r.Name);
        var admin = new User { FullName = "Demo Admin", Email = "admin@mediquick.local", RoleId = roles[RoleNames.Admin].Id, PasswordHash = hasher.Hash(DemoAdminPassword) };
        var pharmacist = new User { FullName = "Demo Pharmacist", Email = "pharmacist@mediquick.local", RoleId = roles[RoleNames.Pharmacist].Id, PasswordHash = hasher.Hash(DemoPharmacistPassword) };
        var customer = new User
        {
            FullName = "Demo Customer", Email = "customer@mediquick.local", RoleId = roles[RoleNames.Customer].Id,
            PasswordHash = hasher.Hash(DemoCustomerPassword), Phone = "5550100", Address = "12 Sample Street, Demo City", LoyaltyPoints = 50
        };
        var customer2 = new User
        {
            FullName = "Asha Verma", Email = "asha@mediquick.local", RoleId = roles[RoleNames.Customer].Id,
            PasswordHash = hasher.Hash(DemoCustomerPassword), Phone = "5550101", Address = "7 Example Road, Demo City"
        };
        db.Users.AddRange(admin, pharmacist, customer, customer2);

        var cats = new[]
        {
            new Category { Name = "Pain Relief", Description = "Analgesics and anti-inflammatory medicines" },
            new Category { Name = "Cold & Allergy", Description = "Relief from cold, cough and allergy symptoms" },
            new Category { Name = "Vitamins & Supplements", Description = "Daily nutrition support" },
            new Category { Name = "Digestive Health", Description = "Stomach and digestion care" },
            new Category { Name = "First Aid", Description = "Wound care and basic supplies" },
            new Category { Name = "Prescription Medicines", Description = "Available only with an approved prescription" }
        };
        db.Categories.AddRange(cats);
        await db.SaveChangesAsync();

        var today = DateTime.UtcNow.Date;
        Medicine M(string name, string desc, string maker, string dose, decimal price, int stock, bool rx, int expiryDays, string img, Category cat, int low = 10) =>
            new() { Name = name, Description = desc, Manufacturer = maker, Dosage = dose, Price = price, StockQuantity = stock, RequiresPrescription = rx, ExpiryDate = today.AddDays(expiryDays), ImageUrl = $"assets/medicines/{img}.svg", CategoryId = cat.Id, LowStockThreshold = low };

        var meds = new List<Medicine>
        {
            M("Paracetamol 500mg", "Pain reliever and fever reducer for mild to moderate pain.", "HealthWell Labs", "500 mg tablet", 3.50m, 120, false, 540, "tablet-white", cats[0]),
            M("Ibuprofen 400mg", "Anti-inflammatory tablet for headache, muscle ache and joint pain.", "CareGen Pharma", "400 mg tablet", 5.25m, 80, false, 480, "tablet-blue", cats[0]),
            M("Diclofenac Gel", "Topical gel for localised muscle and joint pain.", "MediFlex", "1% gel, 30 g", 7.80m, 40, false, 400, "cream-green", cats[0]),
            M("Cetirizine 10mg", "Antihistamine for seasonal allergies.", "AllerFree Inc", "10 mg tablet", 4.10m, 60, false, 520, "tablet-white", cats[1]),
            M("Cough Syrup", "Soothing syrup for dry and irritating cough.", "HealthWell Labs", "100 ml bottle", 6.40m, 35, false, 300, "syrup-amber", cats[1]),
            M("Saline Nasal Drops", "Gentle drops to relieve a blocked nose.", "CareGen Pharma", "15 ml dropper", 3.90m, 8, false, 380, "drops-sky", cats[1], 10),
            M("Vitamin C 500mg", "Daily vitamin C supplement.", "VitaBloom", "500 mg chewable", 8.95m, 150, false, 600, "vitamin-orange", cats[2]),
            M("Multivitamin Daily", "Balanced multivitamin and mineral capsules.", "VitaBloom", "1 capsule daily", 12.50m, 90, false, 560, "capsule-teal", cats[2]),
            M("Vitamin D3 1000 IU", "Supports bone and immune health.", "SunPharm", "1000 IU softgel", 9.75m, 5, false, 450, "capsule-red", cats[2], 10),
            M("Antacid Tablets", "Fast relief from heartburn and acid indigestion.", "GastroCare", "chewable tablet", 4.60m, 70, false, 420, "tablet-blue", cats[3]),
            M("Oral Rehydration Salts", "Replaces fluids and electrolytes.", "HydraMed", "sachet 21 g", 1.80m, 200, false, 700, "syrup-pink", cats[3]),
            M("Adhesive Bandages (30)", "Sterile, flexible adhesive bandages.", "SafeAid", "pack of 30", 3.20m, 100, false, 900, "bandage-skin", cats[4]),
            M("Digital Thermometer", "Quick-read digital thermometer.", "SafeAid", "1 device", 11.00m, 25, false, 1500, "device-grey", cats[4]),
            M("Amoxicillin 500mg", "Antibiotic capsule. Use only as prescribed by a doctor.", "CareGen Pharma", "500 mg capsule", 14.90m, 45, true, 360, "capsule-red", cats[5]),
            M("Salbutamol Inhaler", "Reliever inhaler for breathing difficulty. Prescription required.", "RespiraCo", "100 mcg/dose", 18.50m, 30, true, 330, "inhaler-blue", cats[5]),
            M("Metformin 500mg", "Prescription tablet used in diabetes care.", "GlucoPharm", "500 mg tablet", 9.20m, 60, true, 410, "tablet-white", cats[5]),
            M("Expired Sample Syrup", "Demo item showing expiry handling (hidden from customers).", "Demo Labs", "100 ml", 2.00m, 10, false, -20, "syrup-amber", cats[1])
        };
        db.Medicines.AddRange(meds);

        db.Coupons.AddRange(
            new Coupon { Code = "WELCOME10", Description = "10% off for new customers", DiscountPercent = 10, ExpiryDate = today.AddYears(1) },
            new Coupon { Code = "HEALTH5", Description = "5% off any order", DiscountPercent = 5, ExpiryDate = today.AddMonths(6) },
            new Coupon { Code = "OLDCODE", Description = "Expired demo coupon", DiscountPercent = 20, ExpiryDate = today.AddDays(-30), IsActive = true });
        await db.SaveChangesAsync();

        // Simulated prescriptions (fake patient data, generated sample PDF).
        var pdf = Encoding.ASCII.GetBytes(SamplePdf);
        var approvedName = $"{Guid.NewGuid():N}.pdf";
        var pendingName = $"{Guid.NewGuid():N}.pdf";
        await storage.SaveAsync(new MemoryStream(pdf), approvedName);
        await storage.SaveAsync(new MemoryStream(pdf), pendingName);

        var approved = new Prescription
        {
            UserId = customer.Id, PatientName = "Demo Patient", DoctorName = "Dr. Sample Rao", OriginalFileName = "sample-prescription-approved.pdf",
            StoredFileName = approvedName, ContentType = "application/pdf", Status = PrescriptionStatus.Approved,
            ReviewedById = pharmacist.Id, ReviewedAt = DateTime.UtcNow.AddDays(-2), ReviewNote = "Verified (demo data).", UploadedAt = DateTime.UtcNow.AddDays(-3)
        };
        var pending = new Prescription
        {
            UserId = customer2.Id, PatientName = "Asha Verma", DoctorName = "Dr. Example Singh", OriginalFileName = "sample-prescription-pending.pdf",
            StoredFileName = pendingName, ContentType = "application/pdf", Status = PrescriptionStatus.Pending, UploadedAt = DateTime.UtcNow.AddHours(-5)
        };
        db.Prescriptions.AddRange(approved, pending);
        await db.SaveChangesAsync();

        // A few historical orders so the dashboard charts are not empty.
        var rng = new Random(42);
        for (var i = 0; i < 8; i++)
        {
            var owner = i % 2 == 0 ? customer : customer2;
            var picks = meds.Where(m => !m.RequiresPrescription && m.ExpiryDate > today).OrderBy(_ => rng.Next()).Take(2).ToList();
            var order = new Order
            {
                OrderNumber = $"MQ-SEED-{i + 1:000}", UserId = owner.Id, ShippingAddress = owner.Address ?? "Demo address",
                CreatedAt = DateTime.UtcNow.AddDays(-(i % 6)).AddHours(-i), Status = i < 5 ? OrderStatus.Delivered : OrderStatus.Pending
            };
            foreach (var m in picks) order.Items.Add(new OrderItem { MedicineId = m.Id, Quantity = 1 + i % 3, UnitPrice = m.Price });
            order.SubTotal = order.Items.Sum(x => x.Quantity * x.UnitPrice);
            order.Total = order.SubTotal;
            order.Payment = new Payment
            {
                Method = i % 2 == 0 ? PaymentMethod.CashOnDelivery : PaymentMethod.Online, Amount = order.Total,
                Status = order.Status == OrderStatus.Delivered || i % 2 == 1 ? PaymentStatus.Paid : PaymentStatus.Pending,
                PaidAt = DateTime.UtcNow, TransactionRef = i % 2 == 1 ? $"MOCK-SEED{i:00}" : null
            };
            db.Orders.Add(order);
        }
        await db.SaveChangesAsync();
        logger.LogWarning("Demo data seeded. DEVELOPMENT ONLY - do not enable Seed:DemoData in production.");
    }

    private const string SamplePdf =
        "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n" +
        "3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 420 200]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj\n" +
        "4 0 obj<</Length 78>>stream\nBT /F1 16 Tf 20 110 Td (SAMPLE PRESCRIPTION - SIMULATED DEMO DATA) Tj ET\nendstream\nendobj\n" +
        "5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R/Size 6>>\n%%EOF\n";
}
