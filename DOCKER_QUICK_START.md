# Quick Docker Deployment Guide

## ⚠️ Docker Desktop Not Running

**Error**: `error during connect: Head "http://%2F%2F.%2Fpipe%2F..."`

**This means**: Docker Desktop is not running

---

## 🚀 Quick Start Steps

### Step 1: Start Docker Desktop
1. Press `Windows Key`
2. Type "Docker Desktop"
3. Click on Docker Desktop application
4. Wait for Docker to start (~30-60 seconds)
5. You'll see a whale icon in your system tray when ready

### Step 2: Verify Docker is Running
Open PowerShell and run:
```powershell
docker info
```

You should see output with "Server Version" and other details.

### Step 3: Deploy with One Command
```powershell
cd C:\Users\vines\Raksh
.\deploy-docker.bat
```

**OR** manually:
```powershell
cd C:\Users\vines\Raksh
docker-compose build
docker-compose up -d
```

---

## 📊 What Will Happen

### Build Phase (~5-10 minutes)
- Building frontend image (Next.js)
- Building backend image (Node.js)
- Building AI service image (Python)
- Pulling PostgreSQL image

### Start Phase (~30 seconds)
- Starting PostgreSQL database
- Starting AI service
- Starting backend API
- Starting frontend

### Verification
```powershell
docker-compose ps
```

All services should show "Up" status.

---

## 🌐 Access After Deployment

- **Frontend**: http://localhost:3000
- **Backend**: http://localhost:5000
- **AI Service**: http://localhost:5001
- **Database**: localhost:5432

---

## 🛠️ Troubleshooting

### Docker Desktop Won't Start
- Restart your computer
- Check if WSL 2 is installed
- Update Docker Desktop to latest version

### Port Already in Use
Stop existing services:
```powershell
# Stop dev servers
Get-Process node | Stop-Process -Force

# Or change ports in docker-compose.yml
```

### Build Fails
```powershell
# Clean Docker cache
docker system prune -a

# Rebuild
docker-compose build --no-cache
```

---

## ✅ Ready to Deploy?

1. ✅ Docker Desktop running
2. ✅ All Dockerfiles created
3. ✅ docker-compose.yml configured
4. ✅ .env file exists

**Run**: `.\deploy-docker.bat`
