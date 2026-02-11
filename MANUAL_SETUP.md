# Manual Database Setup - Step by Step

Since automated password authentication isn't working, let's set up the database manually using pgAdmin. This is actually easier and more reliable!

## Step 1: Open pgAdmin 4

1. Press **Windows Key**
2. Type: `pgAdmin`
3. Click **pgAdmin 4**
4. Wait for it to open in your browser

## Step 2: Connect to PostgreSQL 18

1. In the left sidebar, expand **Servers**
2. Click on **PostgreSQL 18**
3. Enter password: `Vinesh`
4. Click **OK**

> If password doesn't work, try: `postgres`, `admin`, or leave blank

## Step 3: Enable PostGIS Extension

1. Right-click **postgres** database → **Query Tool**
2. Copy and paste this command:
   ```sql
   CREATE EXTENSION IF NOT EXISTS postgis;
   ```
3. Click the **Execute** button (⚡ or F5)
4. You should see: "CREATE EXTENSION" in the output

## Step 4: Run Database Schema

1. In the Query Tool, click **File** → **Open**
2. Navigate to: `C:\Users\vines\Raksh\database\schema.sql`
3. Click **Open**
4. Click **Execute** button (⚡ or F5)
5. Wait for it to complete (should take 5-10 seconds)
6. You should see multiple "CREATE TABLE" messages

## Step 5: Import Data

1. Open **Command Prompt** or **PowerShell**
2. Run these commands:
   ```bash
   cd C:\Users\vines\Raksh\database
   node import_data.js
   ```
3. Wait for data import to complete (may take 1-2 minutes)
4. You should see:
   ```
   ✓ Imported X rainfall historical records
   ✓ Imported X district rainfall records
   ✓ Imported X flood risk records
   ... etc
   ✅ All data imported successfully!
   ```

## Step 6: Verify Data

Back in pgAdmin Query Tool, run:
```sql
SELECT 'alerts' as table_name, COUNT(*) as count FROM alerts
UNION ALL
SELECT 'flood_risk', COUNT(*) FROM flood_risk
UNION ALL
SELECT 'landslide_susceptibility', COUNT(*) FROM landslide_susceptibility;
```

You should see row counts for each table.

## Step 7: Start the Dashboard

1. Open Command Prompt
2. Run:
   ```bash
   cd C:\Users\vines\Raksh
   start.bat
   ```
3. Two terminal windows will open (backend and frontend)
4. Browser will automatically open to: http://localhost:3000/dashboard

## Troubleshooting

### pgAdmin won't connect
- Make sure PostgreSQL 18 service is running (check Services)
- Try resetting password in Services → postgresql-x64-18 → Properties

### Import script fails
- Make sure you ran the schema.sql first in pgAdmin
- Check that all CSV files are in the Raksh folder
- Verify backend/.env has correct database URL

### Dashboard shows no data
- Verify Step 6 shows data in tables
- Check backend terminal for errors
- Make sure backend is running on port 5000

## Success!

Once you see the dashboard with:
- ✅ System Health: "AI Monitoring Active"
- ✅ Critical Villages: 12 High Risk
- ✅ Rainfall Intensity: 72 mm/hr
- ✅ Live Alerts panel with alerts
- ✅ Interactive map

You're all set! 🎉
