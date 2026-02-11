@echo off
SET PGPASSWORD=Vinesh
"C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -d postgres -p 5433 -P pager=off -f database/schema_routing.sql
if errorlevel 1 (
    echo Failed to run schema update
    exit /b 1
)
echo Schema update successful
