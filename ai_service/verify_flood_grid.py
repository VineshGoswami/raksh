import psycopg2
from dotenv import load_dotenv
import os

load_dotenv()

DB_CONFIG = {
    "dbname": "postgres",
    "user": "postgres",
    "password": "Vinesh",
    "host": "localhost",
    "port": "5433"
}

def verify_grid():
    try:
        conn = psycopg2.connect(**DB_CONFIG)
        cursor = conn.cursor()
        
        cursor.execute("SELECT COUNT(*) FROM flood_grid_cells;")
        count = cursor.fetchone()[0]
        print(f"Total Grid Cells: {count}")
        
        if count > 0:
            cursor.execute("SELECT elevation, slope, flow_dir, accumulation FROM flood_grid_cells LIMIT 5;")
            print("\nSample Data:")
            for row in cursor.fetchall():
                print(f"Elev: {row[0]}, Slope: {row[1]}, FlowDir: {row[2]}, Acc: {row[3]}")
                
            cursor.execute("SELECT COUNT(*) FROM flood_grid_cells WHERE is_river = TRUE;")
            river_count = cursor.fetchone()[0]
            print(f"\nCells marked as River: {river_count}")
            
        cursor.close()
        conn.close()
    except Exception as e:
        print(f"Verification failed: {e}")

if __name__ == "__main__":
    verify_grid()
