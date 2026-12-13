# Microsoft Azure deployment guide (Module 19)

Actual deployment is optional - the project runs locally. This guide shows how it would be hosted.

## Services used
| Azure service | Used for |
|---------------|----------|
| **App Service** (Linux, .NET 8) | Hosts the Web API (`mediquick-api`) and optionally the Notification service and MVC demo. A *Web App* is a managed web server: you deploy code, Azure handles OS patches, scaling and TLS. |
| **Azure SQL Database** | Managed SQL Server (backups, patching, high availability). Replaces the Docker SQL container. Basic/S0 tier is enough for training. |
| **Static Web Apps** (or Storage static website) | Hosts the Angular build (`dist/frontend/browser`). A rewrite rule `/api/* -> API` avoids CORS. |
| **Key Vault** (optional) | Stores secrets; App Service reads them through Key Vault references. |
| **Application Insights** (optional) | Logs, metrics, traces. |
| **Azure Files / Blob** | Persistent prescription storage (App Service local disk is not durable across scale-out). |

## Application configuration
App Service *Settings -> Environment variables* override `appsettings.json` (`__` replaces `:`).
```text
ASPNETCORE_ENVIRONMENT=Production
ConnectionStrings__DefaultConnection=Server=tcp:<server>.database.windows.net,1433;Database=MediQuickDb;User ID=<sql-user>;Password=<from-key-vault>;Encrypt=True;
Jwt__Key=<random 48+ characters>
Jwt__Issuer=MediQuick
Jwt__Audience=MediQuickClients
Cors__AllowedOrigins__0=https://<your-static-web-app>.azurestaticapps.net
NotificationService__BaseUrl=https://mediquick-notify.azurewebsites.net/
NotificationService__ApiKey=<random>
PrescriptionStorage__Path=/home/prescriptions
Seed__DemoData=false
```
Never enable `Seed__DemoData` in a real environment.

## Deployment steps (Azure CLI)
```bash
az login
az group create -n rg-mediquick -l westeurope

# 1. Database
az sql server create -g rg-mediquick -n mediquick-sql-<unique> -u sqladmin -p '<strong-password>'
az sql db create -g rg-mediquick -s mediquick-sql-<unique> -n MediQuickDb --service-objective S0
az sql server firewall-rule create -g rg-mediquick -s mediquick-sql-<unique> -n AllowAzure --start-ip-address 0.0.0.0 --end-ip-address 0.0.0.0

# 2. API on App Service
az appservice plan create -g rg-mediquick -n plan-mediquick --is-linux --sku B1
az webapp create -g rg-mediquick -p plan-mediquick -n mediquick-api-<unique> --runtime "DOTNETCORE:8.0"
az webapp config appsettings set -g rg-mediquick -n mediquick-api-<unique> --settings Jwt__Key='...' ConnectionStrings__DefaultConnection='...'
dotnet publish backend/MediQuick.API -c Release -o publish/api && (cd publish/api && zip -r ../api.zip .)
az webapp deploy -g rg-mediquick -n mediquick-api-<unique> --src-path publish/api.zip --type zip

# 3. Notification service (repeat the webapp steps with notification-service)

# 4. Frontend
cd frontend && npx ng build --configuration production
npx @azure/static-web-apps-cli deploy dist/frontend/browser --deployment-token <token>
```
The API creates tables and the stored procedures on first start (`DbInitializer`). For production use EF migrations instead (`dotnet ef migrations add InitialCreate`, then `dotnet ef database update` or a migration bundle in the pipeline).

## CI/CD to Azure
Add a GitHub Actions job using `azure/login` and `azure/webapps-deploy` after the tests pass; store the publish profile or federated credentials in *GitHub -> Settings -> Secrets*.

## Checklist
HTTPS only - managed identity or Key Vault for secrets - firewall on SQL - CORS limited to the frontend URL - `Swagger__Enabled=false` - logs to Application Insights - backups enabled - budget alert set.
