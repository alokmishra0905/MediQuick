/* =====================================================================
   MediQuick - 01_Schema.sql   (Module 5: SQL and Database)
   Creates the database tables manually with T-SQL.
   The structure is identical to what EF Core creates, so you can use EITHER:
     A) let the API create the schema automatically (EF Core), OR
     B) run this script first (then the API will just use the existing tables).
   ===================================================================== */
IF DB_ID(N'MediQuickDb') IS NULL CREATE DATABASE MediQuickDb;
GO
USE MediQuickDb;
GO

CREATE TABLE dbo.Roles (
    Id    INT IDENTITY(1,1) CONSTRAINT PK_Roles PRIMARY KEY,
    Name  NVARCHAR(50) NOT NULL
);
CREATE UNIQUE INDEX IX_Roles_Name ON dbo.Roles(Name);

CREATE TABLE dbo.Users (
    Id            INT IDENTITY(1,1) CONSTRAINT PK_Users PRIMARY KEY,
    FullName      NVARCHAR(100) NOT NULL,
    Email         NVARCHAR(256) NOT NULL,
    PasswordHash  NVARCHAR(500) NOT NULL,
    Phone         NVARCHAR(20) NULL,
    Address       NVARCHAR(500) NULL,
    LoyaltyPoints INT NOT NULL CONSTRAINT DF_Users_Points DEFAULT 0,
    IsActive      BIT NOT NULL CONSTRAINT DF_Users_Active DEFAULT 1,
    CreatedAt     DATETIME2 NOT NULL CONSTRAINT DF_Users_Created DEFAULT SYSUTCDATETIME(),
    RoleId        INT NOT NULL,
    CONSTRAINT FK_Users_Roles FOREIGN KEY (RoleId) REFERENCES dbo.Roles(Id)
);
CREATE UNIQUE INDEX IX_Users_Email ON dbo.Users(Email);
CREATE INDEX IX_Users_RoleId ON dbo.Users(RoleId);

CREATE TABLE dbo.Categories (
    Id          INT IDENTITY(1,1) CONSTRAINT PK_Categories PRIMARY KEY,
    Name        NVARCHAR(100) NOT NULL,
    Description NVARCHAR(500) NULL
);
CREATE UNIQUE INDEX IX_Categories_Name ON dbo.Categories(Name);

CREATE TABLE dbo.Medicines (
    Id                   INT IDENTITY(1,1) CONSTRAINT PK_Medicines PRIMARY KEY,
    Name                 NVARCHAR(150) NOT NULL,
    Description          NVARCHAR(2000) NOT NULL,
    Manufacturer         NVARCHAR(150) NOT NULL,
    Dosage               NVARCHAR(100) NOT NULL,
    Price                DECIMAL(18,2) NOT NULL,
    StockQuantity        INT NOT NULL,
    LowStockThreshold    INT NOT NULL,
    RequiresPrescription BIT NOT NULL,
    ExpiryDate           DATETIME2 NOT NULL,
    ImageUrl             NVARCHAR(300) NULL,
    IsActive             BIT NOT NULL CONSTRAINT DF_Medicines_Active DEFAULT 1,
    CategoryId           INT NOT NULL,
    CONSTRAINT FK_Medicines_Categories FOREIGN KEY (CategoryId) REFERENCES dbo.Categories(Id),
    CONSTRAINT CK_Medicines_Price CHECK ([Price] > 0),
    CONSTRAINT CK_Medicines_Stock CHECK ([StockQuantity] >= 0)
);
CREATE INDEX IX_Medicines_Name ON dbo.Medicines(Name);
CREATE INDEX IX_Medicines_CategoryId ON dbo.Medicines(CategoryId);

CREATE TABLE dbo.CartItems (
    Id         INT IDENTITY(1,1) CONSTRAINT PK_CartItems PRIMARY KEY,
    UserId     INT NOT NULL,
    MedicineId INT NOT NULL,
    Quantity   INT NOT NULL,
    CONSTRAINT FK_CartItems_Users FOREIGN KEY (UserId) REFERENCES dbo.Users(Id) ON DELETE CASCADE,
    CONSTRAINT FK_CartItems_Medicines FOREIGN KEY (MedicineId) REFERENCES dbo.Medicines(Id) ON DELETE CASCADE,
    CONSTRAINT CK_CartItems_Quantity CHECK ([Quantity] > 0)
);
CREATE UNIQUE INDEX IX_CartItems_User_Medicine ON dbo.CartItems(UserId, MedicineId);
CREATE INDEX IX_CartItems_MedicineId ON dbo.CartItems(MedicineId);

CREATE TABLE dbo.Prescriptions (
    Id               INT IDENTITY(1,1) CONSTRAINT PK_Prescriptions PRIMARY KEY,
    UserId           INT NOT NULL,
    PatientName      NVARCHAR(100) NOT NULL,
    DoctorName       NVARCHAR(100) NOT NULL,
    OriginalFileName NVARCHAR(260) NOT NULL,
    StoredFileName   NVARCHAR(100) NOT NULL,
    ContentType      NVARCHAR(100) NOT NULL,
    Status           NVARCHAR(20) NOT NULL,
    ReviewNote       NVARCHAR(500) NULL,
    UploadedAt       DATETIME2 NOT NULL,
    ReviewedAt       DATETIME2 NULL,
    ReviewedById     INT NULL,
    CONSTRAINT FK_Prescriptions_Users FOREIGN KEY (UserId) REFERENCES dbo.Users(Id),
    CONSTRAINT FK_Prescriptions_Reviewer FOREIGN KEY (ReviewedById) REFERENCES dbo.Users(Id),
    CONSTRAINT CK_Prescriptions_Status CHECK (Status IN (N'Pending', N'Approved', N'Rejected'))
);
CREATE INDEX IX_Prescriptions_Status ON dbo.Prescriptions(Status);
CREATE INDEX IX_Prescriptions_UserId ON dbo.Prescriptions(UserId);
CREATE INDEX IX_Prescriptions_ReviewedById ON dbo.Prescriptions(ReviewedById);

CREATE TABLE dbo.Coupons (
    Id              INT IDENTITY(1,1) CONSTRAINT PK_Coupons PRIMARY KEY,
    Code            NVARCHAR(30) NOT NULL,
    Description     NVARCHAR(200) NULL,
    DiscountPercent DECIMAL(5,2) NOT NULL,
    ExpiryDate      DATETIME2 NOT NULL,
    IsActive        BIT NOT NULL
);
CREATE UNIQUE INDEX IX_Coupons_Code ON dbo.Coupons(Code);

CREATE TABLE dbo.Orders (
    Id                 INT IDENTITY(1,1) CONSTRAINT PK_Orders PRIMARY KEY,
    OrderNumber        NVARCHAR(30) NOT NULL,
    Status             NVARCHAR(20) NOT NULL,
    SubTotal           DECIMAL(18,2) NOT NULL,
    Discount           DECIMAL(18,2) NOT NULL,
    Total              DECIMAL(18,2) NOT NULL,
    LoyaltyPointsUsed  INT NOT NULL,
    LoyaltyPointsEarned INT NOT NULL,
    ShippingAddress    NVARCHAR(500) NOT NULL,
    CreatedAt          DATETIME2 NOT NULL,
    UpdatedAt          DATETIME2 NULL,
    UserId             INT NOT NULL,
    CouponId           INT NULL,
    PrescriptionId     INT NULL,
    CONSTRAINT FK_Orders_Users FOREIGN KEY (UserId) REFERENCES dbo.Users(Id),
    CONSTRAINT FK_Orders_Coupons FOREIGN KEY (CouponId) REFERENCES dbo.Coupons(Id),
    CONSTRAINT FK_Orders_Prescriptions FOREIGN KEY (PrescriptionId) REFERENCES dbo.Prescriptions(Id),
    CONSTRAINT CK_Orders_Status CHECK (Status IN (N'Pending', N'Processing', N'Shipped', N'OutForDelivery', N'Delivered', N'Cancelled'))
);
CREATE UNIQUE INDEX IX_Orders_OrderNumber ON dbo.Orders(OrderNumber);
CREATE INDEX IX_Orders_User_Created ON dbo.Orders(UserId, CreatedAt);
CREATE INDEX IX_Orders_Status ON dbo.Orders(Status);
CREATE INDEX IX_Orders_CouponId ON dbo.Orders(CouponId);
CREATE INDEX IX_Orders_PrescriptionId ON dbo.Orders(PrescriptionId);

CREATE TABLE dbo.OrderItems (
    Id         INT IDENTITY(1,1) CONSTRAINT PK_OrderItems PRIMARY KEY,
    OrderId    INT NOT NULL,
    MedicineId INT NOT NULL,
    Quantity   INT NOT NULL,
    UnitPrice  DECIMAL(18,2) NOT NULL,
    CONSTRAINT FK_OrderItems_Orders FOREIGN KEY (OrderId) REFERENCES dbo.Orders(Id) ON DELETE CASCADE,
    CONSTRAINT FK_OrderItems_Medicines FOREIGN KEY (MedicineId) REFERENCES dbo.Medicines(Id),
    CONSTRAINT CK_OrderItems_Quantity CHECK ([Quantity] > 0)
);
CREATE INDEX IX_OrderItems_OrderId ON dbo.OrderItems(OrderId);
CREATE INDEX IX_OrderItems_MedicineId ON dbo.OrderItems(MedicineId);

CREATE TABLE dbo.Payments (
    Id             INT IDENTITY(1,1) CONSTRAINT PK_Payments PRIMARY KEY,
    OrderId        INT NOT NULL,
    Method         NVARCHAR(20) NOT NULL,
    Status         NVARCHAR(20) NOT NULL,
    Amount         DECIMAL(18,2) NOT NULL,
    TransactionRef NVARCHAR(60) NULL,
    PaidAt         DATETIME2 NULL,
    CONSTRAINT FK_Payments_Orders FOREIGN KEY (OrderId) REFERENCES dbo.Orders(Id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX IX_Payments_OrderId ON dbo.Payments(OrderId);

CREATE TABLE dbo.Notifications (
    Id        INT IDENTITY(1,1) CONSTRAINT PK_Notifications PRIMARY KEY,
    UserId    INT NULL,
    Type      NVARCHAR(40) NOT NULL,
    Subject   NVARCHAR(200) NOT NULL,
    Message   NVARCHAR(2000) NOT NULL,
    IsRead    BIT NOT NULL,
    CreatedAt DATETIME2 NOT NULL,
    CONSTRAINT FK_Notifications_Users FOREIGN KEY (UserId) REFERENCES dbo.Users(Id)
);
CREATE INDEX IX_Notifications_User_Read ON dbo.Notifications(UserId, IsRead);
GO
