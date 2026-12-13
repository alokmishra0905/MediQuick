# Security practices (Modules 7 and 20) - OWASP Top 10 mapping

| OWASP risk | What MediQuick does | Where |
|------------|---------------------|-------|
| A01 Broken access control | Role attributes on every controller/action; service checks ownership (customers get 404 for other users' orders/prescriptions); only pharmacists approve prescriptions; Angular guards (UX only - the server enforces) | `Controllers/*`, `OrderService.GetAsync`, `PrescriptionService.FindAuthorised` |
| A02 Cryptographic failures | PBKDF2-SHA256, 100k iterations, random 16-byte salt, constant-time compare; JWT signed with HMAC-SHA256 key from configuration; HTTPS expected in deployment | `Security.cs` |
| A03 Injection | EF Core/LINQ parameterises all queries; stored procedures use parameters; Angular escapes output (no `innerHTML`); JS demo uses `textContent` | `Services/*`, SQL scripts |
| A04 Insecure design | Business rules enforced server-side in transactions; CHECK constraints; stock re-validated at order time | `OrderService`, `AppDbContext` |
| A05 Security misconfiguration | No secrets in source (`Jwt:Key` empty by default - app refuses to start); security headers; Swagger only in Development unless enabled; restrictive CORS (no `*`); non-root Docker user | `Program.cs`, `Dockerfile.api` |
| A06 Vulnerable components | Pinned stable versions; `dotnet list package --vulnerable`, `npm audit`; Dependabot recommended | `docs/debugging-and-build.md` |
| A07 Identification and authentication failures | Generic login error, rate limiting on `/api/auth/*`, password rules, token expiry (120 min), deactivated users cannot log in | `AuthService`, `Program.cs` |
| A08 Software and data integrity | CI pipeline, lock files (`package-lock.json`), code review | `.github/workflows/ci.yml` |
| A09 Logging and monitoring failures | Serilog structured logs for logins (failed/success), orders, prescription decisions, unexpected exceptions; no passwords/tokens logged | `Program.cs`, services |
| A10 SSRF | The API only calls the configured notification URL; no user-supplied URLs are fetched | `NotificationClient` |

## Protecting uploaded prescriptions
* Allowed: `.pdf`, `.jpg`, `.jpeg`, `.png`; max 5 MB (also `RequestSizeLimit`).
* Content is checked against the file's **magic bytes**, not just the extension/MIME type.
* Files are stored with random GUID names under `PrescriptionStorage:Path` (default `App_Data/prescriptions`), **outside `wwwroot`**; `LocalFileStorage` rejects path traversal.
* Downloads go through `GET /api/prescriptions/{id}/file`, which requires a JWT and ownership or staff role. The Angular app fetches the file as a blob with the Authorization header.
* In production use encrypted storage (Azure Blob with private access) and malware scanning.

## Known limitations of this teaching project (be honest in a review)
* The JWT is kept in `localStorage` (simple, but readable by XSS). A production system could use `HttpOnly` cookies + CSRF protection or a short-lived token with refresh.
* No email verification, password reset, account lockout or MFA.
* Demo accounts (`Seed:DemoData`) are for development only.
* No antivirus scan of uploads, no audit trail table.
* The MVC demo uses cookie auth and its own login page; protect it with HTTPS in any shared environment.
