# Architecture

## Software architecture diagram
```mermaid
flowchart LR
  subgraph Browser
    A[Angular 17 SPA<br/>Bootstrap 5, RxJS, Reactive Forms]
  end
  subgraph Docker / Azure
    N[nginx<br/>static files + /api proxy]
    API[ASP.NET Core 8 Web API<br/>JWT, Swagger, Serilog]
    NS[Notification Service<br/>ASP.NET Core minimal API]
    MVC[MVC / Razor<br/>reporting demo]
    DB[(SQL Server<br/>EF Core + stored procedures)]
    FS[(Prescription files<br/>private folder)]
  end
  A -->|HTTPS + JWT| N --> API
  API --> DB
  API --> FS
  API -->|HTTP REST<br/>X-Api-Key| NS
  NS -->|SMTP or log| Mail[(Email / log)]
  MVC --> DB
```

## Layers of the backend (Modules 6 and 10)
```
MediQuick.API              Controllers, middleware, Program.cs (HTTP concerns only)
MediQuick.Core             Entities, DTOs, interfaces, exceptions, pricing strategies (no framework dependencies)
MediQuick.Infrastructure   EF Core DbContext, repositories, services, JWT/password hashing, file storage, seeding
```
Dependency direction: `API -> Infrastructure -> Core`. Controllers call **service interfaces** (Core); services use **repositories / unit of work** (Core interfaces, implemented in Infrastructure). Everything is wired with ASP.NET Core dependency injection in `DependencyInjection.cs`.

SOLID examples: *S* - one service per business area; *O* - new discount types implement `IDiscountStrategy` without changing `DiscountCalculator`; *L/I* - small interfaces (`IFileStorage`, `ITokenService`); *D* - services depend on abstractions, so tests replace them with Moq.

## Request flow: placing an order
```mermaid
sequenceDiagram
  participant U as Customer (Angular)
  participant C as OrdersController
  participant S as OrderService
  participant DB as SQL Server
  participant N as Notification Service
  U->>C: POST /api/orders (JWT)
  C->>S: PlaceAsync(userId, dto)
  S->>DB: BEGIN TRANSACTION (Serializable)
  S->>DB: read cart + lock medicines, validate stock / Rx / coupon
  S->>DB: insert Order, OrderItems, Payment; reduce stock; clear cart
  S->>DB: COMMIT
  S->>N: POST /api/emails (confirmation, low-stock alert)
  C-->>U: 200 OrderDto
```

## Microservice (Module 17 - introductory)
The **Notification Service** (`notification-service/`) is an independent ASP.NET Core application with its own `Program.cs`, configuration, logs, Dockerfile and port (5100). It has one responsibility: accept `POST /api/emails` and either log the email (`Notification:Mode = Simulated`, default, no credentials needed) or send it through SMTP. The main API only knows its HTTP contract (`INotificationClient`), so the service can be deployed, scaled and replaced independently. If the service is down, orders still succeed (the failure is logged).

## Frontend structure
```
src/app/core        models.ts (TypeScript interfaces), auth/api services, interceptors, guards, utils (generics)
src/app/shared      reusable components (loading, alert, status badge, medicine card, bar chart)
src/app/layout      role-aware navbar
src/app/features    customer / admin / pharmacist / staff (shared by admin + pharmacist) pages, lazy loaded
```
