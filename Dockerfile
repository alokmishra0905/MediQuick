FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

COPY backend/MediQuick.API/MediQuick.API.csproj backend/MediQuick.API/
COPY backend/MediQuick.Core/MediQuick.Core.csproj backend/MediQuick.Core/
COPY backend/MediQuick.Infrastructure/MediQuick.Infrastructure.csproj backend/MediQuick.Infrastructure/

RUN dotnet restore backend/MediQuick.API/MediQuick.API.csproj

COPY . .

RUN dotnet publish backend/MediQuick.API/MediQuick.API.csproj -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app

COPY --from=build /app/publish .

ENV ASPNETCORE_URLS=http://+:10000
EXPOSE 10000

ENTRYPOINT ["dotnet", "MediQuick.API.dll", "--urls", "http://+:10000"]
