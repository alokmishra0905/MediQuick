# Requirements

## Project overview
MediQuick is a training-level online pharmacy. Customers browse medicines, upload prescriptions, order and track deliveries. Pharmacists verify prescriptions and start order processing. Admins manage the catalogue, stock, orders, customers, coupons and reports. All patient and prescription data in this repository is **simulated**. The system gives no medical advice or diagnosis. Payments are simulated (Cash on Delivery and a mock online payment).

## Functional requirements
| ID | Requirement | Where |
|----|-------------|-------|
| FR-1 | Customer registration, login/logout, JWT sessions, hashed passwords | `AuthController`, `AuthService`, `auth.components.ts` |
| FR-2 | Catalogue with images, category, manufacturer, dosage, Rx flag, search, category/price filter, details page | `MedicineService.SearchAsync`, `catalog.component.ts` |
| FR-3 | Cart: add, update quantity, remove, subtotal, stock check | `CartService`, `cart.component.ts` |
| FR-4 | Prescription upload (PDF/JPG/PNG, <= 5 MB), private storage, Pending/Approved/Rejected, pharmacist review | `PrescriptionService`, `LocalFileStorage` |
| FR-5 | Orders: unique order number, history, tracking, cancel before processing, stock update, no negative stock, reorder | `OrderService` |
| FR-6 | Admin dashboard: customers, medicines, orders, pending orders, low stock, sales, recent orders | `DashboardService`, `admin-dashboard.component.ts` |
| FR-7 | Notifications: order confirmation, prescription decision, status updates, low-stock alert (in-app + email via Notification service) | `NotificationService`, `notification-service/` |
| FR-8 | Expiry dates, low-stock warnings, coupons, loyalty points, reorder | `Medicine`, `CouponService`, `DiscountCalculator` |
| FR-9 | Role-based access (Customer, Admin, Pharmacist) | `[Authorize(Roles=...)]`, Angular `roleGuard` |
| FR-10 | Simulated payments (COD, mock online success/failure) | `OrderService.PlaceAsync` |

## Non-functional requirements
| ID | Requirement |
|----|-------------|
| NFR-1 Security | OWASP-aligned: hashed passwords, JWT, authorization checks on every endpoint, input validation, parameterised queries (EF Core), file validation, CORS allow-list, rate limiting on auth, secrets outside source. See `security.md`. |
| NFR-2 Reliability | Order placement and cancellation run in database transactions; CHECK constraints prevent negative stock. |
| NFR-3 Usability | Responsive Bootstrap 5 layout, loading + error states, field-level validation messages, keyboard-accessible controls with labels. |
| NFR-4 Maintainability | Layered solution (Core / Infrastructure / API), repository + service layer, DTOs, DI, unit + integration tests. |
| NFR-5 Observability | Serilog structured logs (console + rolling file), request logging, business-event logging. |
| NFR-6 Portability | Runs locally (LocalDB/SQL Server) or with Docker Compose. |
| NFR-7 Performance | Server-side paging, indexes on search/foreign-key columns, `AsNoTracking` for read queries. |

## Business rules (enforced on the server)
1. Only authenticated **customers** can place orders.
2. Prescription medicines need an **Approved** prescription that belongs to the same customer.
3. Only **pharmacists** can approve/reject prescriptions (admins can only view).
4. Stock is reduced when the order is placed (inside a transaction) and restored when it is cancelled; it can never be negative.
5. Customers can only read their own orders, prescriptions and cart (other ids return 404).
6. Orders move one step at a time: Pending -> Processing -> Shipped -> OutForDelivery -> Delivered. Pharmacists may only set *Processing*. Cancellation is possible only while *Pending*.
7. Loyalty: 1 point per 10 spent, credited on delivery; redeem 1 point = 1 currency unit, up to 20 % of the subtotal.
8. Expired or hidden medicines cannot be added to a cart or ordered.
