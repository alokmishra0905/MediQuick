# Verification report (what was and was not checked)

This ZIP was generated in a sandbox **without access to NuGet (api.nuget.org), SQL Server or Docker**. The results below are reported honestly; nothing is claimed as passed unless it was run.

| Check | Result |
|-------|--------|
| Angular production build (`ng build --configuration production`) | **Passed** (Angular 17.3, only a Bootstrap CSS selector warning) |
| Angular unit tests (`ng test`, headless Chromium) | **Passed - 27 of 27 specs.** Statement coverage about 54 % |
| TypeScript type-check of spec files | Passed |
| `MediQuick.Core` project compiled with a .NET 11 preview SDK (retargeted to net11.0 in a temp copy, no NuGet needed) | **Passed - 0 errors, 0 warnings** |
| C# syntax check (tree-sitter parser) of all 49 `.cs` files | Passed (syntax only) |
| `MediQuick.Infrastructure`, `API`, `Tests`, `notification-service`, `mvc-demo` full compile | **NOT run** - NuGet packages (EF Core, JwtBearer, Serilog, Swashbuckle, xUnit, Moq) could not be restored |
| xUnit unit tests and integration tests | **NOT run** (written and reviewed by reading only) |
| SQL scripts executed against SQL Server | **NOT run** (written by hand; `01_Schema.sql` mirrors the EF model; password hashes in `02_SeedData.sql` were generated with the same PBKDF2 format as `PasswordHasher`) |
| Docker images / Compose / GitHub Actions workflow | **NOT run** |
| End-to-end browser test against a live API | **NOT run** |
| EF Core migrations | **Not generated** (needs `dotnet ef`); the app uses `EnsureCreated` until you add one |

## What to do first on your machine
1. `dotnet restore && dotnet build MediQuick.sln` - fix any compile error (most likely small: a missing `using`, a package version).
2. `dotnet test` - note that the EF InMemory provider is case-sensitive and ignores constraints/transactions.
3. Run the app and follow the manual script in `docs/testing.md`.
4. Report/fix issues using the GitHub issue templates - a normal part of the exercise.

## Design decisions to be aware of
* Admin can only **view** prescriptions; approval is pharmacist-only (business rule 3).
* Orders reduce stock when placed (reservation) and restore it on cancel; there is no separate "Confirmed" status.
* JWT stored in `localStorage` (documented limitation in `security.md`).
* Currency is shown with `$` (Angular `currency` pipe); change in the templates or add i18n if needed.
