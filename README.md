# RakshaDhara Dashboard - Setup Guide

## Prerequisites

1. **PostgreSQL with PostGIS**
   - Install PostgreSQL 15+
   - Enable PostGIS extension

2. **Node.js**
   - Version 18+ required

## Database Setup

### Step 1: Create Database

```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE raksha;

# Connect to the database
\c raksha

# Enable PostGIS extension
CREATE EXTENSION postgis;
```

### Step 2: Run Schema

```bash
# From the project root
psql -U postgres -d raksha -f database/schema.sql
```

### Step 3: Import Data

```bash
# Navigate to database directory
cd database

# Run import script
node import_data.js
```

## Running the Application

### Terminal 1: Backend Server

```bash
cd backend
npm run dev
```

The backend will start on `http://localhost:5000`

### Terminal 2: Frontend Server

```bash
cd frontend
npm run dev
```

The frontend will start on `http://localhost:3000`

## Accessing the Dashboard

Open your browser and navigate to:
```
http://localhost:3000/dashboard
```

## Features

- ✅ Real-time system health monitoring
- ✅ Flood risk aggregation
- ✅ Landslide risk assessment
- ✅ High-risk location tracking
- ✅ Live rainfall intensity monitoring
- ✅ Active alerts panel
- ✅ Interactive map with risk layers
- ✅ Resource deployment tracking
- ✅ WebSocket real-time updates

## API Endpoints

- `GET /api/dashboard/system-health` - System status
- `GET /api/dashboard/flood-risk` - Flood risk index
- `GET /api/dashboard/landslide-risk` - Landslide risk index
- `GET /api/dashboard/high-risk-locations` - Critical locations
- `GET /api/dashboard/rainfall-intensity` - Current rainfall
- `GET /api/dashboard/alerts` - Active alerts
- `GET /api/dashboard/resources` - Resource deployment
- `GET /api/regions` - Available regions

## WebSocket Events

- `connect` - Client connected
- `subscribe:region` - Subscribe to region updates
- `alert:new` - New alert broadcast
- `metric:update` - Real-time metric updates

## Troubleshooting

### Database Connection Issues
- Verify PostgreSQL is running
- Check credentials in `backend/.env`
- Ensure PostGIS extension is enabled

### Frontend Build Errors
- Run `npm install` in frontend directory
- Clear `.next` folder: `rm -rf .next`
- Restart dev server

### Map Not Loading
- Check Leaflet CSS is loaded
- Verify internet connection (for tile layers)
- Check browser console for errors
