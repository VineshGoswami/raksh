# Database Setup Instructions

## Prerequisites

1. **Install PostgreSQL**
   - Download from: https://www.postgresql.org/download/windows/
   - Version 15 or higher recommended
   - During installation, remember your postgres user password

2. **Install PostGIS Extension**
   - PostGIS is included with PostgreSQL installer
   - Make sure to select it during installation

## Setup Steps

### 1. Create Database

Open Command Prompt or PowerShell and run:

```bash
# Connect to PostgreSQL (you'll be prompted for password)
psql -U postgres

# Once connected, run these commands:
CREATE DATABASE postgres;
\c postgres
CREATE EXTENSION postgis;
\q
```

### 2. Run Database Schema

```bash
# From the Raksh directory
cd C:\Users\vines\Raksh
psql -U postgres -d postgres -f database\schema.sql
```

### 3. Import Data

```bash
# Navigate to database directory
cd database

# Run the import script
node import_data.js
```

This will import all 7 datasets:
- rainfall_in_india_1901-2015.csv
- district wise rainfall normal.csv
- flood_risk_dataset_india.csv
- landslide.csv
- LandslideIncidences.csv
- catchment_characteristics_indofloods.csv
- Sample real-time data

### 4. Verify Data Import

```bash
psql -U postgres -d postgres

# Check table counts
SELECT 'rainfall_historical' as table_name, COUNT(*) FROM rainfall_historical
UNION ALL
SELECT 'flood_risk', COUNT(*) FROM flood_risk
UNION ALL
SELECT 'landslide_susceptibility', COUNT(*) FROM landslide_susceptibility
UNION ALL
SELECT 'alerts', COUNT(*) FROM alerts;

\q
```

## Troubleshooting

### "psql is not recognized"
- Add PostgreSQL bin directory to PATH:
  - Usually: `C:\Program Files\PostgreSQL\15\bin`
  - Add to System Environment Variables

### "password authentication failed"
- Make sure you're using the correct postgres password
- Reset password if needed:
  ```bash
  ALTER USER postgres PASSWORD 'your_new_password';
  ```

### "extension postgis does not exist"
- Reinstall PostgreSQL with PostGIS bundle
- Or install PostGIS separately from: https://postgis.net/windows_downloads/

### Import script fails
- Check that all CSV files are in the Raksh directory
- Verify database connection in `backend/.env`
- Make sure PostgreSQL service is running

## Next Steps

After successful database setup:
1. Run `start.bat` to launch both servers
2. Open http://localhost:3000/dashboard
3. Verify all dashboard cards show data
