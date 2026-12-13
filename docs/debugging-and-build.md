# Build tools and debugging (Module 4)

## Requirements and selected versions
| Tool | Version used |
|------|--------------|
| .NET SDK / ASP.NET Core / EF Core | 8.0 (LTS) / 8.0 / 8.0.10 |
| SQL Server | 2019+ or LocalDB / `mssql/server:2022-latest` in Docker |
| Node.js / npm | 20 LTS (22 also works) / 10 |
| Angular / TypeScript / RxJS | 17.3 / 5.4 / 7.8 |
| Bootstrap | 5.3 |
| Serilog.AspNetCore, Swashbuckle, JwtBearer | 8.0.3, 6.8.1, 8.0.10 |
| xUnit, Moq, coverlet | 2.9.2, 4.20.72, 6.0.2 |
| Jasmine / Karma | 5.1 / 6.4 |

## .NET CLI cheat sheet
```bash
dotnet --info                          # installed SDKs
dotnet restore MediQuick.sln           # download NuGet packages
dotnet build MediQuick.sln             # compile everything
dotnet run --project backend/MediQuick.API
dotnet watch --project backend/MediQuick.API run   # hot reload
dotnet test                            # run xUnit tests
dotnet add backend/MediQuick.API package Serilog.Sinks.Seq   # add a NuGet package
dotnet list package --outdated         # check updates
dotnet publish backend/MediQuick.API -c Release -o ./publish
dotnet ef migrations add InitialCreate -p backend/MediQuick.Infrastructure -s backend/MediQuick.API
dotnet ef database update -p backend/MediQuick.Infrastructure -s backend/MediQuick.API
```
Tools: `dotnet tool install --global dotnet-ef`.

## Visual Studio
Open `MediQuick.sln`, set `MediQuick.API` as startup project (F5). Set multiple startup projects (API + NotificationService) via *Solution -> Properties -> Startup Project*. NuGet packages: *Tools -> NuGet Package Manager*.

## Debugging exercises
1. **Breakpoint:** open `OrderService.PlaceAsync`, click the left margin next to `var subTotal = ...`, run the API (F5), place an order from the UI. Inspect `cart`, `subTotal`, `discount` in *Locals*; step with F10/F11.
2. **Conditional breakpoint:** right-click the breakpoint -> *Conditions* -> `line.Quantity > 3`.
3. **Exception debugging:** *Debug -> Windows -> Exception Settings*, tick *Common Language Runtime Exceptions*. Try adding more than the available stock: a `BusinessRuleException` is thrown and handled by `ExceptionHandlingMiddleware` (HTTP 400).
4. **Logs:** open `backend/MediQuick.API/logs/mediquick-YYYYMMDD.log` and search for the order number to follow one request.
5. **Angular:** Chrome DevTools -> *Sources* -> `webpack://` / `src/app/...`; use the *Network* tab to see `/api/...` calls, status codes and the `Authorization` header.
6. **VS Code:** `.vscode/launch.json` is not required; `dotnet watch run` + Chrome DevTools is enough.

## Build and publish
```bash
# Backend
dotnet publish backend/MediQuick.API -c Release -o publish/api
# Frontend
cd frontend && npm ci && npx ng build --configuration production   # output: dist/frontend/browser
```
