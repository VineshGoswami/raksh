@echo off
echo ========================================
echo  RakshaDhara Docker Deployment
echo ========================================
echo.

REM Check if Docker is running
docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Docker is not running!
    echo Please start Docker Desktop and try again.
    pause
    exit /b 1
)

echo [1/5] Checking environment file...
if not exist .env (
    echo Creating .env from .env.example...
    copy .env.example .env
    echo.
    echo IMPORTANT: Please edit .env file with your actual credentials!
    echo Press any key to continue after editing .env...
    pause
)

echo.
echo [2/5] Building Docker images...
docker-compose build

if %errorlevel% neq 0 (
    echo ERROR: Build failed!
    pause
    exit /b 1
)

echo.
echo [3/5] Starting services...
docker-compose up -d

if %errorlevel% neq 0 (
    echo ERROR: Failed to start services!
    pause
    exit /b 1
)

echo.
echo [4/5] Waiting for services to be healthy...
timeout /t 10 /nobreak

echo.
echo [5/5] Checking service status...
docker-compose ps

echo.
echo ========================================
echo  Deployment Complete!
echo ========================================
echo.
echo Services are running at:
echo   Frontend:    http://localhost:3000
echo   Backend API: http://localhost:5000
echo   AI Service:  http://localhost:5001
echo.
echo To view logs:    docker-compose logs -f
echo To stop:         docker-compose down
echo To restart:      docker-compose restart
echo.
pause
