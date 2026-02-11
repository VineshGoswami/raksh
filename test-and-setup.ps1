# Test PostgreSQL 18 Connection
Write-Host "Testing PostgreSQL 18 connection..." -ForegroundColor Cyan

$env:PGPASSWORD = "Vinesh"
$psqlPath = "C:\Program Files\PostgreSQL\18\bin\psql.exe"

Write-Host "`nAttempting to connect to PostgreSQL 18..." -ForegroundColor Yellow

# Test connection
$result = & $psqlPath -U postgres -c "SELECT version();" 2>&1

if ($LASTEXITCODE -eq 0) {
    Write-Host "`n✓ Connection successful!" -ForegroundColor Green
    Write-Host $result
    
    Write-Host "`nProceeding with database setup..." -ForegroundColor Cyan
    
    # Enable PostGIS
    Write-Host "`n1. Enabling PostGIS extension..." -ForegroundColor Yellow
    & $psqlPath -U postgres -c "CREATE EXTENSION IF NOT EXISTS postgis;"
    
    # Run schema
    Write-Host "`n2. Creating database schema..." -ForegroundColor Yellow
    & $psqlPath -U postgres -d postgres -f "database\schema.sql"
    
    # Import data
    Write-Host "`n3. Importing datasets..." -ForegroundColor Yellow
    Set-Location database
    node import_data.js
    Set-Location ..
    
    Write-Host "`n✓ Database setup complete!" -ForegroundColor Green
    Write-Host "`nYou can now run: start.bat" -ForegroundColor Cyan
    
} else {
    Write-Host "`n✗ Connection failed!" -ForegroundColor Red
    Write-Host "Error: $result" -ForegroundColor Red
    
    Write-Host "`nPossible solutions:" -ForegroundColor Yellow
    Write-Host "1. Open pgAdmin 4 and verify you can connect"
    Write-Host "2. Try resetting the password in pgAdmin"
    Write-Host "3. Check PASSWORD_RESET.md for detailed instructions"
    Write-Host "`nPress Enter to open pgAdmin..." -ForegroundColor Cyan
    Read-Host
    Start-Process "C:\Program Files\PostgreSQL\18\bin\pgAdmin4.exe"
}

Write-Host "`nPress any key to exit..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
