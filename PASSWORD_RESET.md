# PostgreSQL Password Reset Guide

## The Issue
Password "Vinesh" is not working for the postgres user. This could mean:
1. The password is different than expected
2. PostgreSQL is using a different authentication method
3. The password needs to be reset

## Solution: Reset PostgreSQL Password

### Method 1: Using pgAdmin (Easiest)

1. **Open pgAdmin 4**
   - Start Menu → PostgreSQL 18 → pgAdmin 4
   
2. **If it asks for a password:**
   - Try: `Vinesh`
   - Try: `postgres`
   - Try: `admin`
   - Try: Leave blank and press Enter

3. **Once connected:**
   - Right-click "Login/Group Roles" → postgres
   - Go to "Definition" tab
   - Set new password: `Vinesh`
   - Click Save

### Method 2: Edit pg_hba.conf (Temporary Trust)

1. **Open this file in Notepad (as Administrator):**
   ```
   C:\Program Files\PostgreSQL\18\data\pg_hba.conf
   ```

2. **Find this line:**
   ```
   host    all             all             127.0.0.1/32            scram-sha-256
   ```

3. **Change to:**
   ```
   host    all             all             127.0.0.1/32            trust
   ```

4. **Restart PostgreSQL:**
   - Services → postgresql-x64-18 → Restart

5. **Now you can connect without password and reset it:**
   ```powershell
   & "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres
   ```
   
   Then run:
   ```sql
   ALTER USER postgres PASSWORD 'Vinesh';
   ```

6. **Change pg_hba.conf back to `scram-sha-256`** and restart again

### Method 3: Use Windows Authentication

If you have Windows authentication enabled, try:
```powershell
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -W
```

Then enter the password when prompted.

## After Password is Fixed

Run the database setup:
```bash
cd C:\Users\vines\Raksh
.\setup-database.bat
```

Or manually:
```powershell
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -f database\schema.sql
cd database
node import_data.js
```

## Quick Test

To test if password works:
```powershell
$env:PGPASSWORD="Vinesh"
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -c "SELECT 1;"
```

If you see "1" in the output, the password works!
