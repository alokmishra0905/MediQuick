/* MediQuick - 04_ExampleQueries.sql (Module 5): joins, aggregates, CRUD and a transaction. */
USE MediQuickDb;
GO

-- INNER JOIN: medicines with their category
SELECT m.Name, m.Price, c.Name AS Category
FROM dbo.Medicines m INNER JOIN dbo.Categories c ON c.Id = m.CategoryId
ORDER BY c.Name, m.Name;

-- LEFT JOIN: every customer and how many orders they placed (including zero)
SELECT u.FullName, COUNT(o.Id) AS Orders
FROM dbo.Users u
INNER JOIN dbo.Roles r ON r.Id = u.RoleId AND r.Name = N'Customer'
LEFT JOIN dbo.Orders o ON o.UserId = u.Id
GROUP BY u.FullName;

-- Multi-table JOIN + GROUP BY: top selling medicines
SELECT TOP 5 m.Name, SUM(oi.Quantity) AS UnitsSold, SUM(oi.Quantity * oi.UnitPrice) AS Revenue
FROM dbo.OrderItems oi
JOIN dbo.Orders o    ON o.Id = oi.OrderId AND o.Status <> N'Cancelled'
JOIN dbo.Medicines m ON m.Id = oi.MedicineId
GROUP BY m.Name
ORDER BY Revenue DESC;

-- HAVING: medicines that are expiring within 90 days
SELECT Name, ExpiryDate FROM dbo.Medicines
WHERE ExpiryDate BETWEEN SYSUTCDATETIME() AND DATEADD(DAY, 90, SYSUTCDATETIME());

-- CRUD
INSERT INTO dbo.Categories (Name, Description) VALUES (N'Skin Care', N'Creams and ointments');
UPDATE dbo.Categories SET Description = N'Creams, lotions and ointments' WHERE Name = N'Skin Care';
DELETE FROM dbo.Categories WHERE Name = N'Skin Care';

-- Transaction: move stock safely (rolls back on error)
BEGIN TRY
    BEGIN TRANSACTION;
        UPDATE dbo.Medicines SET StockQuantity = StockQuantity - 1 WHERE Name = N'Paracetamol 500mg';
        -- CK_Medicines_Stock prevents the stock from ever becoming negative
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    PRINT ERROR_MESSAGE();
END CATCH;

-- Stored procedures
EXEC dbo.sp_GetLowStockMedicines;
EXEC dbo.sp_GetSalesSummary @FromDate = '2020-01-01', @ToDate = '2099-12-31';
