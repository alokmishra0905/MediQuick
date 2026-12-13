# Troubleshooting

| Symptom | Likely cause and fix |
|---------|---------------------|
| API stops at start: *"Jwt:Key is missing or shorter than 32 characters"* | Set the secret: `cd backend/MediQuick.API && dotnet user-secrets set "Jwt:Key" "<random 32+ chars>"` (Docker: `JWT_KEY` in `.env`). |
| *Cannot open database / network-related error* | SQL Server/LocalDB not running or wrong connection string. LocalDB: `sqllocaldb start MSSQLLocalDB`. Docker: wait for the `sqlserver` health check; the API retries 10 times. Override with `dotnet user-secrets set "ConnectionStrings:DefaultConnection" "..."`. |
| LocalDB does not exist (macOS/Linux) | Use Docker SQL Server and a connection string like `Server=localhost,1433;Database=MediQuickDb;User Id=sa;Password=<pwd>;TrustServerCertificate=True`. |
| Login says *Invalid email or password* for demo users | The database was created without demo data. Set `Seed:DemoData=true` (Development does this) and recreate the DB (`dotnet ef database drop` or delete the Docker volume `docker compose down -v`). |
| Angular shows *Cannot reach the server* | API not running on port 5000, or you did not use `npm start` (the proxy in `proxy.conf.json` forwards `/api`). |
| CORS error in the browser console | Only when calling the API directly from another origin: add the origin to `Cors:AllowedOrigins` in `appsettings.json`. |
| 401 on every request after a while | Token expired (120 min). Log in again. |
| `ng test`: *No binary for ChromeHeadless* | Install Chrome/Chromium and set `CHROME_BIN`; CI uses `ChromeHeadlessCI`. |
| Docker: `sqlserver` unhealthy / exits | Password policy: 8+ chars with upper, lower, digit, symbol. Apple-silicon machines may need `platform: linux/amd64`. At least 2 GB RAM for the container. |
| Prescription upload fails with *does not match its type* | The file content is not really a PDF/JPG/PNG (the server checks magic bytes). |
| Ports already in use | Change the left side of the `ports:` mappings in `docker-compose.yml` or `launchSettings.json`. |
| `dotnet ef` not found | `dotnet tool install --global dotnet-ef`. |
| Emails not arriving | Default mode is *Simulated*: look at the Notification service console, or `GET http://localhost:5100/api/emails/log`. Real SMTP: `Notification__Mode=Smtp` + `Smtp__*` settings. |
