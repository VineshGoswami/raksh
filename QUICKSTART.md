# RakshaDhara Dashboard - Quick Start Guide

## 🚀 Quick Start (3 Steps)

### Step 1: Setup Database (One-time only)

Double-click `setup-database.bat` or run:
```bash
setup-database.bat
```

This will:
- Enable PostGIS extension
- Create database schema
- Import all 7 datasets

**Note:** If you get an error about PostgreSQL location, edit `setup-database.bat` and update the path to your PostgreSQL installation.

### Step 2: Start Servers

Double-click `start.bat` or run:
```bash
start.bat
```

This will open two terminal windows:
- Backend server (http://localhost:5000)
- Frontend server (http://localhost:3000)

### Step 3: Open Dashboard

The browser will automatically open to:
```
http://localhost:3000/dashboard
```

Or manually navigate to it after servers start.

---

## ✅ What You'll See

The dashboard includes:
- **System Health** - AI monitoring status with latency
- **Critical Villages** - 12 high-risk locations
- **Rainfall Intensity** - Live 72mm/hr with trend chart
- **Interactive Map** - Tehri Garhwal with risk layers
- **Live Alerts** - Real-time critical/warning/info alerts
- **Resource Deployment** - NDRF teams, medical units, equipment
- **Risk Indices** - Flood and landslide risk scores

---

## 🔧 Troubleshooting

### PostgreSQL Path Error
If `setup-database.bat` fails with "psql not found":
1. Find your PostgreSQL installation (usually `C:\Program Files\PostgreSQL\15` or `16`)
2. Edit `setup-database.bat`
3. Update the path on lines 9, 20, and 27

### Backend Won't Start
- Check that PostgreSQL is running
- Verify password in `backend\.env` is correct
- Make sure port 5000 is not in use

### Frontend Won't Start
- Make sure port 3000 is not in use
- Try deleting `frontend\.next` folder and restart

### No Data on Dashboard
- Run `setup-database.bat` again
- Check backend terminal for database connection errors
- Verify all CSV files are in the Raksh directory

---

## 📁 Project Structure

```
Raksh/
├── backend/          # Node.js/Express API server
├── frontend/         # Next.js React application
├── database/         # SQL schema and import scripts
├── config/           # Region configurations
├── setup-database.bat  # One-time database setup
└── start.bat         # Launch both servers
```

---

## 🌐 API Endpoints

Once backend is running, you can test:
- http://localhost:5000/health
- http://localhost:5000/api/dashboard/system-health
- http://localhost:5000/api/dashboard/flood-risk
- http://localhost:5000/api/dashboard/alerts

---

## 🎯 Features

✅ Real-time WebSocket updates  
✅ PostgreSQL + PostGIS spatial queries  
✅ 7 integrated disaster datasets  
✅ Interactive Leaflet maps  
✅ Redux state management  
✅ Dark theme UI  
✅ Region-agnostic architecture  

---

## 📞 Need Help?

Check the detailed guides:
- `DATABASE_SETUP.md` - Detailed database instructions
- `README.md` - Full documentation
- `walkthrough.md` - Complete implementation details
