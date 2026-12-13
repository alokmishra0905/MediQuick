/* =====================================================================
   MediQuick - 02_SeedData.sql      *** DEVELOPMENT ONLY ***
   Demo roles, users, categories, medicines and coupons.
   Demo passwords: see README.md. Never run this against a production database.
   Run AFTER 01_Schema.sql (or after the API has created the tables).
   ===================================================================== */
USE MediQuickDb;
GO
SET NOCOUNT ON;

IF NOT EXISTS (SELECT 1 FROM dbo.Roles)
    INSERT INTO dbo.Roles (Name) VALUES (N'Admin'), (N'Pharmacist'), (N'Customer');

IF NOT EXISTS (SELECT 1 FROM dbo.Users)
BEGIN
    DECLARE @Admin INT = (SELECT Id FROM dbo.Roles WHERE Name = N'Admin');
    DECLARE @Pharm INT = (SELECT Id FROM dbo.Roles WHERE Name = N'Pharmacist');
    DECLARE @Cust  INT = (SELECT Id FROM dbo.Roles WHERE Name = N'Customer');

    INSERT INTO dbo.Users (FullName, Email, PasswordHash, Phone, Address, LoyaltyPoints, IsActive, CreatedAt, RoleId) VALUES
    (N'Demo Admin',      N'admin@mediquick.local',      N'100000.9f7HnTRpks8oHsUxKFHN/Q==.MIfRRJwWYb6VtJwYgG2zAvFYl1xKEmyMZaDqTBT1MYo=', NULL, NULL, 0, 1, SYSUTCDATETIME(), @Admin),
    (N'Demo Pharmacist', N'pharmacist@mediquick.local', N'100000.RVo/kaRyQXIxuZGTH7obQg==.eLlA9QnLR1rbKdMFNO8QST78+5H4+Ck0kbCGqpaGzB8=', NULL, NULL, 0, 1, SYSUTCDATETIME(), @Pharm),
    (N'Demo Customer',   N'customer@mediquick.local',   N'100000.i5FfG3xc4sts+q/H5n/STA==.FU/Y8uXXVdHYZ/CJNRoCu+bHjY2W455yznSVcITua8w=', N'5550100', N'12 Sample Street, Demo City', 50, 1, SYSUTCDATETIME(), @Cust);
END

IF NOT EXISTS (SELECT 1 FROM dbo.Categories)
BEGIN
    INSERT INTO dbo.Categories (Name, Description) VALUES
    (N'Pain Relief', N'Analgesics and anti-inflammatory medicines'),
    (N'Cold & Allergy', N'Relief from cold, cough and allergy symptoms'),
    (N'Vitamins & Supplements', N'Daily nutrition support'),
    (N'Digestive Health', N'Stomach and digestion care'),
    (N'First Aid', N'Wound care and basic supplies'),
    (N'Prescription Medicines', N'Available only with an approved prescription');

    DECLARE @Pain INT = (SELECT Id FROM dbo.Categories WHERE Name = N'Pain Relief');
    DECLARE @Cold INT = (SELECT Id FROM dbo.Categories WHERE Name = N'Cold & Allergy');
    DECLARE @Vit  INT = (SELECT Id FROM dbo.Categories WHERE Name = N'Vitamins & Supplements');
    DECLARE @Dig  INT = (SELECT Id FROM dbo.Categories WHERE Name = N'Digestive Health');
    DECLARE @Aid  INT = (SELECT Id FROM dbo.Categories WHERE Name = N'First Aid');
    DECLARE @Rx   INT = (SELECT Id FROM dbo.Categories WHERE Name = N'Prescription Medicines');

    INSERT INTO dbo.Medicines (Name, Description, Manufacturer, Dosage, Price, StockQuantity, LowStockThreshold, RequiresPrescription, ExpiryDate, ImageUrl, IsActive, CategoryId) VALUES
    (N'Paracetamol 500mg', N'Pain reliever and fever reducer for mild to moderate pain.', N'HealthWell Labs', N'500 mg tablet', 3.50, 120, 10, 0, DATEADD(DAY, 540, SYSUTCDATETIME()), N'assets/medicines/tablet-white.svg', 1, @Pain),
    (N'Ibuprofen 400mg', N'Anti-inflammatory tablet for headache, muscle ache and joint pain.', N'CareGen Pharma', N'400 mg tablet', 5.25, 80, 10, 0, DATEADD(DAY, 480, SYSUTCDATETIME()), N'assets/medicines/tablet-blue.svg', 1, @Pain),
    (N'Diclofenac Gel', N'Topical gel for localised muscle and joint pain.', N'MediFlex', N'1% gel, 30 g', 7.80, 40, 10, 0, DATEADD(DAY, 400, SYSUTCDATETIME()), N'assets/medicines/cream-green.svg', 1, @Pain),
    (N'Cetirizine 10mg', N'Antihistamine for seasonal allergies.', N'AllerFree Inc', N'10 mg tablet', 4.10, 60, 10, 0, DATEADD(DAY, 520, SYSUTCDATETIME()), N'assets/medicines/tablet-white.svg', 1, @Cold),
    (N'Cough Syrup', N'Soothing syrup for dry and irritating cough.', N'HealthWell Labs', N'100 ml bottle', 6.40, 35, 10, 0, DATEADD(DAY, 300, SYSUTCDATETIME()), N'assets/medicines/syrup-amber.svg', 1, @Cold),
    (N'Saline Nasal Drops', N'Gentle drops to relieve a blocked nose.', N'CareGen Pharma', N'15 ml dropper', 3.90, 8, 10, 0, DATEADD(DAY, 380, SYSUTCDATETIME()), N'assets/medicines/drops-sky.svg', 1, @Cold),
    (N'Vitamin C 500mg', N'Daily vitamin C supplement.', N'VitaBloom', N'500 mg chewable', 8.95, 150, 10, 0, DATEADD(DAY, 600, SYSUTCDATETIME()), N'assets/medicines/vitamin-orange.svg', 1, @Vit),
    (N'Multivitamin Daily', N'Balanced multivitamin and mineral capsules.', N'VitaBloom', N'1 capsule daily', 12.50, 90, 10, 0, DATEADD(DAY, 560, SYSUTCDATETIME()), N'assets/medicines/capsule-teal.svg', 1, @Vit),
    (N'Antacid Tablets', N'Fast relief from heartburn and acid indigestion.', N'GastroCare', N'chewable tablet', 4.60, 70, 10, 0, DATEADD(DAY, 420, SYSUTCDATETIME()), N'assets/medicines/tablet-blue.svg', 1, @Dig),
    (N'Adhesive Bandages (30)', N'Sterile, flexible adhesive bandages.', N'SafeAid', N'pack of 30', 3.20, 100, 10, 0, DATEADD(DAY, 900, SYSUTCDATETIME()), N'assets/medicines/bandage-skin.svg', 1, @Aid),
    (N'Amoxicillin 500mg', N'Antibiotic capsule. Use only as prescribed by a doctor.', N'CareGen Pharma', N'500 mg capsule', 14.90, 45, 10, 1, DATEADD(DAY, 360, SYSUTCDATETIME()), N'assets/medicines/capsule-red.svg', 1, @Rx),
    (N'Salbutamol Inhaler', N'Reliever inhaler for breathing difficulty. Prescription required.', N'RespiraCo', N'100 mcg/dose', 18.50, 30, 10, 1, DATEADD(DAY, 330, SYSUTCDATETIME()), N'assets/medicines/inhaler-blue.svg', 1, @Rx);

    INSERT INTO dbo.Coupons (Code, Description, DiscountPercent, ExpiryDate, IsActive) VALUES
    (N'WELCOME10', N'10% off for new customers', 10, DATEADD(YEAR, 1, SYSUTCDATETIME()), 1),
    (N'HEALTH5', N'5% off any order', 5, DATEADD(MONTH, 6, SYSUTCDATETIME()), 1);
END
GO
PRINT 'Seed data inserted.';
