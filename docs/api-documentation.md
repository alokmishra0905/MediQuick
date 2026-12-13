# API documentation

Interactive documentation: **Swagger UI** at `http://localhost:5000/swagger` (use *Authorize* and paste the token from `/api/auth/login`).
All bodies are JSON (camelCase); enums are strings. Errors use RFC 7807 `ProblemDetails` (`title` holds a user-friendly message).

| Method | Endpoint | Roles | Description |
|--------|----------|-------|-------------|
| POST | `/api/auth/register` | public | Register a customer, returns JWT |
| POST | `/api/auth/login` | public | Log in, returns JWT |
| GET | `/api/auth/me` | any user | Current user |
| GET | `/api/medicines?search&categoryId&minPrice&maxPrice&sort&page&pageSize` | public | Search/filter (staff may add `includeInactive=true`) |
| GET | `/api/medicines/{id}` | public | Details |
| GET | `/api/medicines/low-stock` | Admin, Pharmacist | Low-stock list |
| POST / PUT / DELETE | `/api/medicines[/{id}]` | Admin | Create / update / delete (sold medicines are only hidden) |
| PATCH | `/api/medicines/{id}/stock` | Admin, Pharmacist | `{ "quantity": 25 }` |
| PATCH | `/api/medicines/{id}/availability?isActive=` | Admin, Pharmacist | Show / hide |
| GET | `/api/categories` | public | List with medicine counts |
| POST / PUT / DELETE | `/api/categories[/{id}]` | Admin | Manage categories |
| GET / POST | `/api/cart` | Customer | Get cart / `{ medicineId, quantity }` add |
| PUT / DELETE | `/api/cart/{medicineId}` | Customer | `{ quantity }` update / remove |
| POST | `/api/coupons/validate` | Customer | `{ code, subTotal }` |
| GET / POST / PUT / DELETE | `/api/coupons[/{id}]` | Admin | Manage coupons |
| POST | `/api/orders` | Customer | Place order (transaction) |
| GET | `/api/orders/mine` | Customer | Order history |
| GET | `/api/orders?status&prescriptionOnly` | Admin, Pharmacist | All orders |
| GET | `/api/orders/{id}` | owner or staff | Order details / tracking |
| POST | `/api/orders/{id}/cancel` | owner or staff | Only while `Pending`; restores stock |
| POST | `/api/orders/{id}/reorder` | Customer | Copies items into the cart |
| PUT | `/api/orders/{id}/status` | Admin, Pharmacist | `{ "status": "Processing" }` (pharmacist: Processing only) |
| POST | `/api/prescriptions` | Customer | multipart: `patientName`, `doctorName`, `file` |
| GET | `/api/prescriptions/mine` | Customer | My prescriptions |
| GET | `/api/prescriptions?status=` | Admin, Pharmacist | Queue / list |
| GET | `/api/prescriptions/{id}` , `/{id}/file` | owner or staff | Details / protected file download |
| PUT | `/api/prescriptions/{id}/review` | **Pharmacist** | `{ approve, note }` |
| GET / PUT | `/api/users/me` | any user | Profile |
| GET | `/api/users/customers?search=` | Admin | Customer list |
| PATCH | `/api/users/{id}/active?isActive=` | Admin | Activate / deactivate |
| GET | `/api/dashboard/admin`, `/sales-report?from&to` | Admin | Statistics |
| GET | `/api/dashboard/pharmacist` | Pharmacist | Pharmacist stats |
| GET | `/api/notifications`, POST `/read-all` | any user | In-app notifications |
| GET | `/health` | public | Health check |

Typical status codes: 200/201/204 success - 400 validation or business rule - 401 not logged in - 402 simulated payment failed - 403 wrong role - 404 not found (also for other people's data) - 409 duplicate - 429 too many login attempts.

### Notification service (`http://localhost:5100`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/emails` | `{ to, subject, body }`, header `X-Api-Key` (when configured) |
| GET | `/api/emails/log` | Last 100 emails (simulated or sent) |
| GET | `/health` | Health check |
