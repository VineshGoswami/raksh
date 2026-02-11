@echo off
SET PGPASSWORD=Vinesh
echo Checking for pgrouting extension...
"C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -d postgres -p 5433 -P pager=off -c "SELECT * FROM pg_extension WHERE extname = 'pgrouting';"

echo.
echo Checking for existing tables...
"C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -d postgres -p 5433 -P pager=off -c "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';"
