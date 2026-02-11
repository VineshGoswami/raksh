# PostgreSQL Connection Troubleshooting

## Current Issue
Password authentication is failing for PostgreSQL user `postgres` with password `Vinesh`.

## Quick Solutions

### Option 1: Manual Database Setup (Recommended)

1. **Open pgAdmin 4** (should be installed with PostgreSQL)
   - Start Menu → PostgreSQL 18 → pgAdmin 4

2. **Connect to PostgreSQL**
   - Enter your postgres password when prompted

3. **Enable PostGIS**
   - Right-click on "postgres" database → Query Tool
   - Run: `CREATE EXTENSION IF NOT EXISTS postgis;`

4. **Run Schema**
   - File → Open → Browse to: `C:\Users\vines\Raksh\database\schema.sql`
   - Click Execute (F5)

5. **Import Data**
   - Open Command Prompt in `C:\Users\vines\Raksh\database`
   - Run: `node import_data.js`

### Option 2: Verify PostgreSQL Password

The password might not be "Vinesh". To check/reset:

1. Open **SQL Shell (psql)** from Start Menu
2. Press Enter for all prompts except password
3. Try different passwords or reset:
   ```sql
   ALTER USER postgres PASSWORD 'Vinesh';
   ```

### Option 3: Use pgAdmin to Import

1. Open pgAdmin
2. Right-click postgres database → Restore
3. Or use Query Tool to run schema.sql manually

## After Database Setup

Once the database is set up, run:
```bash
cd C:\Users\vines\Raksh
start.bat
```

This will launch both frontend and backend servers.

## Need Help?

Let me know:
- Did pgAdmin open successfully?
- What error do you see when connecting?
- Would you like to try a different password?
