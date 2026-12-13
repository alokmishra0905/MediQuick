/* =====================================================================
   MediQuick - 03_StoredProcedures.sql   (Module 5)
   Basic stored procedures. The API applies this file automatically on
   startup (CREATE OR ALTER makes it safe to run many times).
   ===================================================================== */
CREATE OR ALTER PROCEDURE dbo.sp_GetLowStockMedicines
AS
BEGIN
    SET NOCOUNT ON;
    SELECT m.Id, m.Name, c.Name AS Category, m.StockQuantity, m.LowStockThreshold
    FROM dbo.Medicines AS m
    INNER JOIN dbo.Categories AS c ON c.Id = m.CategoryId
    WHERE m.IsActive = 1 AND m.StockQuantity <= m.LowStockThreshold
    ORDER BY m.StockQuantity ASC;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_GetSalesSummary
    @FromDate DATETIME2,
    @ToDate   DATETIME2
AS
BEGIN
    SET NOCOUNT ON;
    SELECT CAST(o.CreatedAt AS DATE) AS SaleDate,
           COUNT(*)                  AS OrdersCount,
           SUM(o.Total)              AS Revenue
    FROM dbo.Orders AS o
    WHERE o.Status <> N'Cancelled'
      AND o.CreatedAt >= @FromDate AND o.CreatedAt < DATEADD(DAY, 1, @ToDate)
    GROUP BY CAST(o.CreatedAt AS DATE)
    ORDER BY SaleDate;
END
GO

/* Demonstrates a TRANSACTION inside a stored procedure: restock a medicine safely. */
CREATE OR ALTER PROCEDURE dbo.sp_RestockMedicine
    @MedicineId INT,
    @Quantity   INT
AS
BEGIN
    SET NOCOUNT ON;
    IF @Quantity <= 0
    BEGIN
        THROW 50001, 'Quantity must be greater than zero.', 1;
    END

    BEGIN TRY
        BEGIN TRANSACTION;
            UPDATE dbo.Medicines SET StockQuantity = StockQuantity + @Quantity WHERE Id = @MedicineId;
            IF @@ROWCOUNT = 0 THROW 50002, 'Medicine not found.', 1;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END
GO
