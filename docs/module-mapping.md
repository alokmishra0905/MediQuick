# Mapping of the 23 curriculum modules

Status legend: **Implemented** = code in this repository; **Documented** = explained in docs because a full implementation would be out of scope (as the brief allows).

| # | Module | Status | Where to look |
|---|--------|--------|---------------|
| 1 | C# fundamentals | Implemented | `MediQuick.Core`: `BaseEntity` inheritance, `IDiscountStrategy` + `PercentageDiscount` / `LoyaltyPointsDiscount` (interfaces, polymorphism), encapsulation (`LoyaltyPointsDiscount.PointsUsed`), exception hierarchy `AppExceptions.cs`, collections/LINQ in services |
| 2 | Modern C# and .NET | Implemented | records for DTOs (`OutputDtos.cs`), pattern matching/switch expressions (`MedicineService`, `PrescriptionService`), LINQ search/filter/paging, `async/await` everywhere, `System.Text.Json` + `JsonStringEnumConverter`, nullable reference types, top-level statements |
| 3 | Git and version control | Documented | `docs/git-workflow.md`, `.gitignore`, README Git commands, PR template in `.github/` |
| 4 | Build tools and debugging | Documented + Implemented | `MediQuick.sln`, `.csproj` NuGet references, `docs/debugging-and-build.md` (CLI, breakpoints, publish) |
| 5 | SQL and database | Implemented | `database/01_Schema.sql`...`04_ExampleQueries.sql`, `AppDbContext` (keys, FKs, indexes, CHECKs), transactions in `OrderService`, stored procedures |
| 6 | ASP.NET Core and REST API | Implemented | `MediQuick.API/Controllers`, services, EF Core, DTO validation attributes, DI, Swagger; **MVC/Razor** in `mvc-demo/` (controllers, views, layout, tag helpers, model binding) |
| 7 | ASP.NET Core security | Implemented | JWT bearer in `Program.cs`, `[Authorize(Roles)]`, `PasswordHasher` (PBKDF2), CORS policy, exception middleware |
| 8 | Backend testing and quality | Implemented (see verification note) | `MediQuick.Tests/Unit` (xUnit + Moq), `Integration` (WebApplicationFactory), coverlet, `sonar-project.properties`, `docs/testing.md` |
| 9 | Logging | Implemented | Serilog in `Program.cs` + `appsettings.json`; business events logged in services |
| 10 | Design patterns and SOLID | Implemented | Repository + Unit of Work, service layer, strategy, DI - `docs/architecture.md` |
| 11 | HTML5 and CSS3 | Implemented | semantic markup (`main`, `nav`, `section`, `article`, `figure`, labels), Flexbox/Grid utilities, `styles.css`, Bootstrap 5 |
| 12 | JavaScript | Implemented | `frontend/src/assets/js-demos/` (served at `/assets/js-demos/index.html`): variables, functions, DOM, events, Promises, async/await, Fetch, JSON |
| 13 | TypeScript | Implemented | `core/models.ts` (interfaces, union types, `Omit`), `core/utils.ts` (generics `groupBy<T,K>`, `TypedCache<T>`), classes and modules throughout |
| 14 | Angular | Implemented | standalone components, services, lazy routing, guards, reactive forms, HttpClient + interceptors, RxJS (`BehaviorSubject`, `debounceTime`, `forkJoin`), `@Input/@Output` reusable components |
| 15 | Angular testing | Implemented | `*.spec.ts` with Jasmine/Karma + TestBed (service, component, guard and form-validation tests); `karma.conf.js` |
| 16 | Full-stack integration | Implemented | Angular services call the API through `/api`; JWT interceptor; error mapping (`getErrorMessage`); end-to-end customer workflow |
| 17 | Microservices (intro) | Implemented | `notification-service/`, `NotificationClient`, architecture diagram |
| 18 | Docker and CI/CD | Implemented | `docker/` Dockerfiles + Compose with SQL Server, `.github/workflows/ci.yml` |
| 19 | Cloud awareness | Documented | `docs/azure-deployment.md` |
| 20 | Security practices | Implemented + Documented | `docs/security.md` (OWASP mapping) |
| 21 | AI-augmented development | Documented | `docs/ai-augmented-development/` |
| 22 | Agile and project readiness | Documented | `docs/agile-scrum.md`, `.github/ISSUE_TEMPLATE`, `.github/pull_request_template.md` |
| 23 | Capstone | Implemented | The complete application + all documentation |
