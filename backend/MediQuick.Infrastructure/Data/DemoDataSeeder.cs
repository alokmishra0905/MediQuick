
using MediQuick.Core.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace MediQuick.Infrastructure.Data;

/// <summary>
/// Seeds illustrative Indian medicine catalogue data only.
/// Does not create users, prescriptions, coupons or orders.
/// Prices, stock and expiry dates are simulated for academic demonstration.
/// </summary>
public static class DemoDataSeeder
{
    public static async Task SeedAsync(
        AppDbContext db,
        ILogger logger)
    {
        var categoryData = new[]
        {
            ("Pain Relief", "Illustrative pain relief and fever care products."),
            ("Cold & Allergy", "Illustrative cold and allergy care products."),
            ("Vitamins & Nutrition", "Illustrative vitamins and nutrition products."),
            ("Digestive Health", "Illustrative digestive care products."),
            ("First Aid & Healthcare", "Basic first aid and healthcare products.")
        };

        foreach (var item in categoryData)
        {
            if (!await db.Categories.AnyAsync(c => c.Name == item.Item1))
            {
                db.Categories.Add(new Category
                {
                    Name = item.Item1,
                    Description = item.Item2
                });
            }
        }

        await db.SaveChangesAsync();

        var categoryIds = await db.Categories
            .ToDictionaryAsync(c => c.Name, c => c.Id);

        var existingNames = await db.Medicines
            .Select(m => m.Name)
            .ToListAsync();

        var today = DateTime.UtcNow.Date;

        Medicine Create(
            string name,
            string description,
            string dosage,
            decimal price,
            string category,
            string image)
        {
            return new Medicine
            {
                Name = name,
                Description = description,
                Manufacturer = "Generic demo catalogue",
                Dosage = dosage,
                Price = price,
                StockQuantity = 25,
                LowStockThreshold = 5,
                RequiresPrescription = false,
                ExpiryDate = today.AddYears(2),
                ImageUrl = $"assets/medicines/{image}.svg",
                CategoryId = categoryIds[category],
                IsActive = true
            };
        }

        var medicines = new List<Medicine>
        {
            Create("Paracetamol 500mg",
                "Illustrative generic paracetamol listing.",
                "500 mg tablet", 15.00m, "Pain Relief", "tablet-white"),

            Create("Paracetamol 650mg",
                "Illustrative generic paracetamol listing.",
                "650 mg tablet", 20.00m, "Pain Relief", "tablet-blue"),

            Create("Ibuprofen 200mg",
                "Illustrative generic ibuprofen listing.",
                "200 mg tablet", 25.00m, "Pain Relief", "tablet-white"),

            Create("Cetirizine 10mg",
                "Illustrative generic cetirizine listing.",
                "10 mg tablet", 18.00m, "Cold & Allergy", "tablet-blue"),

            Create("Vitamin C 500mg",
                "Illustrative vitamin C supplement listing.",
                "500 mg tablet", 60.00m, "Vitamins & Nutrition", "vitamin-orange"),

            Create("Vitamin D3",
                "Illustrative vitamin D3 supplement listing.",
                "1000 IU softgel", 90.00m, "Vitamins & Nutrition", "capsule-red"),

            Create("Multivitamin Tablets",
                "Illustrative multivitamin supplement listing.",
                "Tablet", 120.00m, "Vitamins & Nutrition", "capsule-teal"),

            Create("ORS Sachet",
                "Illustrative oral rehydration salts listing.",
                "Standard sachet", 20.00m, "Digestive Health", "syrup-pink"),

            Create("Antacid Tablets",
                "Illustrative antacid product listing.",
                "Chewable tablet", 35.00m, "Digestive Health", "tablet-blue"),

            Create("Adhesive Bandages",
                "Illustrative adhesive bandage pack.",
                "Pack of 10", 30.00m, "First Aid & Healthcare", "bandage-skin"),

            Create("Digital Thermometer",
                "Illustrative digital thermometer listing.",
                "1 device", 150.00m, "First Aid & Healthcare", "device-grey"),

            Create("Saline Nasal Drops",
                "Illustrative saline nasal drops listing.",
                "15 ml bottle", 45.00m, "Cold & Allergy", "drops-sky")
        };

        var newMedicines = medicines
            .Where(m => !existingNames.Contains(
                m.Name, StringComparer.OrdinalIgnoreCase))
            .ToList();

        if (newMedicines.Count > 0)
        {
            await db.Medicines.AddRangeAsync(newMedicines);
            await db.SaveChangesAsync();
        }

        logger.LogInformation(
            "Catalogue seeding completed. Added {CategoryCount} categories and {MedicineCount} medicines.",
            categoryData.Length,
            newMedicines.Count);
    }
}
