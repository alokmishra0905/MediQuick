# Database ER diagram

```mermaid
erDiagram
  Roles ||--o{ Users : "has"
  Users ||--o{ CartItems : "owns"
  Users ||--o{ Orders : "places"
  Users ||--o{ Prescriptions : "uploads"
  Users ||--o{ Prescriptions : "reviews (ReviewedById)"
  Users ||--o{ Notifications : "receives"
  Categories ||--o{ Medicines : "groups"
  Medicines ||--o{ CartItems : "in"
  Medicines ||--o{ OrderItems : "sold as"
  Orders ||--|{ OrderItems : "contains"
  Orders ||--|| Payments : "paid by"
  Coupons ||--o{ Orders : "applied to"
  Prescriptions ||--o{ Orders : "authorises"

  Roles { int Id PK  nvarchar Name UK }
  Users { int Id PK  nvarchar Email UK  nvarchar PasswordHash  int RoleId FK  int LoyaltyPoints  bit IsActive }
  Categories { int Id PK  nvarchar Name UK }
  Medicines { int Id PK  nvarchar Name  decimal Price  int StockQuantity  bit RequiresPrescription  datetime2 ExpiryDate  int CategoryId FK }
  CartItems { int Id PK  int UserId FK  int MedicineId FK  int Quantity }
  Prescriptions { int Id PK  int UserId FK  nvarchar Status  nvarchar StoredFileName  int ReviewedById FK }
  Orders { int Id PK  nvarchar OrderNumber UK  nvarchar Status  decimal Total  int UserId FK  int CouponId FK  int PrescriptionId FK }
  OrderItems { int Id PK  int OrderId FK  int MedicineId FK  int Quantity  decimal UnitPrice }
  Payments { int Id PK  int OrderId FK  nvarchar Method  nvarchar Status  decimal Amount }
  Coupons { int Id PK  nvarchar Code UK  decimal DiscountPercent  datetime2 ExpiryDate }
  Notifications { int Id PK  int UserId FK  nvarchar Type  bit IsRead }
```

## Integrity rules
* **Unique:** `Users.Email`, `Roles.Name`, `Categories.Name`, `Coupons.Code`, `Orders.OrderNumber`, `(CartItems.UserId, MedicineId)`, `Payments.OrderId`.
* **CHECK:** `Medicines.Price > 0`, `Medicines.StockQuantity >= 0`, `CartItems.Quantity > 0`, `OrderItems.Quantity > 0` (`01_Schema.sql` also checks status values).
* **Foreign keys:** `RESTRICT` by default (history is never silently deleted); `CASCADE` only for cart rows, order items and payments.
* **Indexes:** medicine name and category, order status, `(UserId, CreatedAt)` on orders, prescription status, notifications `(UserId, IsRead)`.
* **Transactions:** order placement and cancellation (`OrderService`), restock stored procedure (`sp_RestockMedicine`).
* **Stored procedures** (`database/03_StoredProcedures.sql`): `sp_GetLowStockMedicines`, `sp_GetSalesSummary`, `sp_RestockMedicine`. The API applies the script on start-up (SQL Server only).
