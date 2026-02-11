import os
import psycopg2
from dotenv import load_dotenv

load_dotenv()

# Use parameters specific to this environment if .env is missing/incorrect
DB_CONFIG = {
    "dbname": "postgres",
    "user": "postgres",
    "password": "Vinesh", # as seen in flood_grid_engine.py
    "host": "localhost",
    "port": "5433"
}

def setup_database():
    try:
        conn = psycopg2.connect(**DB_CONFIG)
        conn.autocommit = True
        cursor = conn.cursor()

        print("🔌 Connected to Database.")

        # 1. Enable PostGIS
        print("🌍 Enabling PostGIS extension...")
        try:
            cursor.execute("CREATE EXTENSION IF NOT EXISTS postgis;")
            print("✅ PostGIS enabled.")
        except Exception as e:
            print(f"⚠️ Could not enable PostGIS: {e}")

        # 2. Re-Create Flood Grid Table
        print("🏗️ Re-creating flood_grid_cells table...")
        cursor.execute("DROP TABLE IF EXISTS flood_grid_cells;")
        cursor.execute("""
            CREATE TABLE flood_grid_cells (
                id SERIAL PRIMARY KEY,
                geom GEOMETRY(Polygon, 4326),
                elevation FLOAT,
                slope FLOAT,
                aspect FLOAT,
                flow_dir INTEGER,
                accumulation FLOAT,
                runoff_coeff FLOAT,
                is_river BOOLEAN DEFAULT FALSE,
                distance_to_river FLOAT
            );
        """)
        
        # 3. Create Spatial Index
        print("Box Creating Spatial Index...")
        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_flood_grid_geom ON flood_grid_cells USING GIST (geom);
        """)

        print("✅ Database setup complete.")
        
        cursor.close()
        conn.close()

    except Exception as e:
        print(f"❌ Database setup failed: {e}")

if __name__ == "__main__":
    setup_database()
