# MediQuick - Online Pharmacy Ordering System

Full Stack .NET training project: **Angular 17 + ASP.NET Core 8 Web API + EF Core + SQL Server**, with a small Notification microservice, an MVC/Razor reporting demo, tests, Docker, CI and documentation covering all 23 curriculum modules.

> Training project with **simulated** data and **simulated** payments. It gives no medical advice.

## Features
Customer: register/login, catalogue (search, category/price filters, details), cart with stock checks, prescription upload, checkout (COD or mock online payment, coupons, loyalty points), order history, tracking, cancel, reorder, profile, notifications.
Pharmacist: dashboard, prescription queue and review (approve/reject with note), order processing, medicine availability/stock.
Admin: dashboard (statistics + chart), medicines, categories, inventory (low stock/expiry), orders and delivery status, prescriptions (read-only), customers, coupons, sales reports.

## Technology and versions
.NET 8 (LTS), ASP.NET Core 8, EF Core 8.0.10, SQL Server (LocalDB / 2019+ / 2022 in Docker), JWT Bearer 8.0.10, Serilog.AspNetCore 8.0.3, Swashbuckle 6.8.1 - Angular 17.3, TypeScript 5.4, RxJS 7.8, Bootstrap 5.3 - xUnit 2.9.2, Moq 4.20.72, Jasmine/Karma - Docker, Docker Compose, GitHub Actions. Node 20 LTS recommended.

## Folder structure
```
MediQuick/
├─ frontend/               Angular application (+ Jasmine/Karma specs, JS demos in src/assets/js-demos)
├─ backend/
│  ├─ MediQuick.API/            controllers, middleware, Program.cs
│  ├─ MediQuick.Core/           entities, DTOs, interfaces, exceptions, pricing strategies
│  ├─ MediQuick.Infrastructure/ EF Core, repositories, services, security, storage, seeding
│  └─ MediQuick.Tests/          xUnit + Moq unit tests, integration tests
├─ notification-service/   independent ASP.NET Core microservice (emails)
├─ mvc-demo/               ASP.NET Core MVC + Razor admin report
├─ database/               01_Schema.sql, 02_SeedData.sql, 03_StoredProcedures.sql, 04_ExampleQueries.sql
├─ docker/                 Dockerfiles, nginx.conf, docker-compose.yml
├─ docs/                   requirements, architecture, ER diagram, API, modules, agile, Azure, security, testing, AI docs...
├─ .github/                CI workflow, PR/issue templates
├─ MediQuick.sln  README.md  .env.example  .gitignore  sonar-project.properties
```

## Demo accounts - DEVELOPMENT ONLY
Created only when `Seed:DemoData=true` (default in Development, and via `SEED_DEMO_DATA=true` in Docker). **Never enable in production.**

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@mediquick.local` | `Admin@12345` |
| Pharmacist | `pharmacist@mediquick.local` | `Pharma@12345` |
| Customer | `customer@mediquick.local` | `Customer@12345` |
| Customer 2 | `asha@mediquick.local` | `Customer@12345` |

Demo coupons: `WELCOME10` (10 %), `HEALTH5` (5 %). The demo data includes one approved and one pending *simulated* prescription.

## Run locally (without Docker)
Prerequisites: .NET 8 SDK, Node 20+, SQL Server LocalDB (Windows, installed with Visual Studio) or SQL Server in Docker.

```bash
# 1) Backend - set secrets (not stored in the repo)
cd backend/MediQuick.API
dotnet user-secrets set "Jwt:Key" "$(openssl rand -base64 48)"      # Windows PowerShell: any random string of 32+ characters
# optional - use SQL Server instead of LocalDB:
# dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=localhost,1433;Database=MediQuickDb;User Id=sa;Password=<pwd>;TrustServerCertificate=True"
dotnet run                      # http://localhost:5000  (Swagger: /swagger)

# 2) Notification service (optional; orders work without it, emails are then only logged as warnings)
cd ../../notification-service && dotnet run          # http://localhost:5100

# 3) Frontend
cd ../frontend && npm install && npm start           # http://localhost:4200  (proxies /api to :5000)

# 4) MVC reporting demo (optional)
cd ../mvc-demo && dotnet run                         # http://localhost:5200, log in as admin
```
The database `MediQuickDb` is created automatically on first start (tables, stored procedures, demo data).

### Database setup options
* **A (default):** let the API create everything (EF Core `EnsureCreated`).
* **B (SQL scripts):** run `database/01_Schema.sql`, then `02_SeedData.sql` in SSMS/Azure Data Studio/`sqlcmd`; start the API afterwards (it applies the stored procedures).
* **C (EF migrations, recommended for real projects):** `dotnet tool install --global dotnet-ef`, then
  `dotnet ef migrations add InitialCreate -p backend/MediQuick.Infrastructure -s backend/MediQuick.API`. When a migration exists the API calls `Migrate()` automatically.
  (No migration files are included because they must be generated against the EF packages on your machine.)

## Run with Docker Compose
```bash
cp .env.example .env            # edit: strong SA password, random JWT key, random notification key
docker compose -f docker/docker-compose.yml --env-file .env up --build
```
| Service | URL |
|---------|-----|
| Angular app (nginx) | http://localhost:4200 |
| API + Swagger | http://localhost:5000/swagger |
| Notification service | http://localhost:5100/swagger |
| MVC demo | http://localhost:5200 |
| SQL Server | localhost,1433 (user `sa`) |

Stop: `docker compose -f docker/docker-compose.yml down` (add `-v` to delete the database and uploaded files).

## Testing
```bash
dotnet test                                                    # backend unit + integration tests
cd frontend && npx ng test --watch=false --browsers=ChromeHeadlessCI --code-coverage
```
Details, coverage and SonarQube instructions: [docs/testing.md](docs/testing.md).

## Git commands
```bash
git init && git add . && git commit -m "chore: initial MediQuick solution"
git checkout -b feature/my-change     # work, commit, push, open a pull request
```
Full workflow: [docs/git-workflow.md](docs/git-workflow.md).

## Documentation index
[Requirements](docs/requirements.md) - [Architecture](docs/architecture.md) - [ER diagram](docs/er-diagram.md) - [API](docs/api-documentation.md) - [23-module mapping](docs/module-mapping.md) - [Agile/Scrum](docs/agile-scrum.md) - [Azure](docs/azure-deployment.md) - [Security](docs/security.md) - [Testing](docs/testing.md) - [Build & debugging](docs/debugging-and-build.md) - [AI-augmented development](docs/ai-augmented-development/README.md) - [Troubleshooting](docs/troubleshooting.md) - [**Verification report**](docs/verification-report.md)

