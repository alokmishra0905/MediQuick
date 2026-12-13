# Testing and code quality (Modules 8 and 15)

## Backend (xUnit + Moq)
```bash
dotnet test backend/MediQuick.Tests/MediQuick.Tests.csproj
dotnet test --collect:"XPlat Code Coverage"          # coverage (coverlet), file: TestResults/**/coverage.cobertura.xml
```
| Test class | What it shows |
|------------|---------------|
| `DiscountTests` | polymorphic discount strategies, caps, loyalty points |
| `PasswordHasherTests` | hashing, salting, verification |
| `OrderServiceTests` | stock reduction, overselling prevention, prescription rule, coupons, failed mock payment, cancel + stock restore, role rules, loyalty points (EF InMemory + **Moq** for `INotificationService`) |
| `CartAndPrescriptionTests` | stock validation in the cart, upload validation (type, size, fake content) |
| `MedicineServiceTests` | LINQ search/filter/sort/paging, hidden/expired medicines |
| `MedicinesControllerTests` | controller with a **mocked** `IMedicineService` |
| `ApiIntegrationTests` | real HTTP pipeline via `WebApplicationFactory<Program>`: public catalogue, 401/403, login, role rules, prescription review, complete customer order workflow, data isolation between customers |

Note: integration/unit tests use the EF Core **InMemory** provider, which ignores transactions, SQL constraints and string case-insensitivity. Verify these behaviours against real SQL Server too (Docker Compose, then manual test or a Testcontainers-based suite).

## Frontend (Jasmine + Karma)
```bash
cd frontend
npx ng test                                   # watch mode, opens Chrome
npx ng test --watch=false --browsers=ChromeHeadlessCI --code-coverage
```
Specs: `auth.service.spec.ts` (HttpTestingController), `cart.service.spec.ts`, `guards.spec.ts`, `utils.spec.ts` (generics), `auth.components.spec.ts` (reactive form validation, DOM check), `shared.components.spec.ts` (inputs/outputs, TestBed).
Set `CHROME_BIN` if Chrome is not found.

## SonarQube analysis (instructions)
```bash
docker run -d --name sonarqube -p 9000:9000 sonarqube:community      # http://localhost:9000 (admin/admin, change it)
dotnet tool install --global dotnet-sonarscanner
dotnet sonarscanner begin /k:"mediquick" /d:sonar.host.url="http://localhost:9000" /d:sonar.token="<token>" \
   /d:sonar.cs.opencover.reportsPaths="**/coverage.opencover.xml"
dotnet build MediQuick.sln
dotnet test --collect:"XPlat Code Coverage" -- DataCollectionRunSettings.DataCollectors.DataCollector.Configuration.Format=opencover
dotnet sonarscanner end /d:sonar.token="<token>"
```
Frontend: run `npx sonar-scanner` in the repo root (uses `sonar-project.properties`). Quality gate suggestions: coverage on new code >= 70 %, no new bugs/vulnerabilities, duplication < 3 %. Never commit the token.

## Manual test script (end-to-end)
1. Log in as `customer@mediquick.local`, search "para", add 2 Paracetamol, open the cart, change quantity.
2. Add *Amoxicillin* (Rx): checkout asks for a prescription -> use the seeded approved one -> place order (try coupon `WELCOME10`).
3. Open *My orders* -> track -> cancel (only possible while Pending) -> check the stock is restored in the catalogue.
4. Log in as `pharmacist@mediquick.local` -> approve the pending prescription (try rejecting without a note: blocked) -> move an order to Processing.
5. Log in as `admin@mediquick.local` -> dashboard, inventory low-stock, move an order to Shipped -> Delivered, create a coupon, view reports.
