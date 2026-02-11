@echo off
echo ========================================
echo RakshaDhara - Database Setup
echo ========================================
echo.

SET PGPASSWORD=Vinesh

echo Step 1: Creating PostGIS extension...
"C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -c "CREATE EXTENSION IF NOT EXISTS postgis;"
if errorlevel 1 (
    echo.
    echo ERROR: Could not connect to PostgreSQL.
    echo Please make sure PostgreSQL is installed and running.
    echo.
    echo If PostgreSQL is installed in a different location, update this script.
    echo Common locations:
    echo   - C:\Program Files\PostgreSQL\15\bin\psql.exe
    echo   - C:\Program Files\PostgreSQL\16\bin\psql.exe
    echo.
    pause
    exit /b 1
)

echo.
echo Step 2: Running database schema...
"C:\Program Files\PostgreSQL\15\bin\psql.exe" -U postgres -d postgres -f database\schema.sql
if errorlevel 1 (
    echo ERROR: Failed to run schema.sql
    pause
    exit /b 1
)

echo.
echo Step 3: Importing datasets...
cd database
node import_data.js
if errorlevel 1 (
    echo ERROR: Failed to import data
    cd ..
    pause
    exit /b 1
)
cd ..

echo.
echo ========================================
echo Database setup completed successfully!
echo ========================================
echo.
echo You can now run start.bat to launch the dashboard.
echo.
pause
