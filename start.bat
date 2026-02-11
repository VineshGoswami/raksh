@echo off
echo ========================================
echo RakshaDhara Dashboard - Quick Start
echo ========================================
echo.

echo Step 1: Starting Backend Server...
start cmd /k "cd backend && npm run dev"
timeout /t 3 /nobreak > nul

echo Step 2: Starting Frontend Server...
start cmd /k "cd frontend && npm run dev"

echo.
echo ========================================
echo Servers are starting...
echo.
echo Backend:  http://localhost:5000
echo Frontend: http://localhost:3000/dashboard
echo.
echo Press any key to open dashboard in browser...
pause > nul

start http://localhost:3000/dashboard

echo.
echo Dashboard opened in browser!
echo ========================================
