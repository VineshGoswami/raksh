import psycopg2
from dotenv import load_dotenv

load_dotenv()

DB_CONFIG = {
    "dbname": "postgres",
    "user": "postgres",
    "password": "Vinesh",
    "host": "localhost",
    "port": "5433"
}

def check_bounds():
    try:
        conn = psycopg2.connect(**DB_CONFIG)
        cursor = conn.cursor()
        
        cursor.execute("""
            SELECT ST_XMin(ST_Extent(geom)), ST_YMin(ST_Extent(geom)), 
                   ST_XMax(ST_Extent(geom)), ST_YMax(ST_Extent(geom)) 
            FROM flood_grid_cells;
        """)
        
        result = cursor.fetchone()
        print(f"Data Bounds: {result}")
        # Expected: (min_lon, min_lat, max_lon, max_lat)
        
        cursor.close()
        conn.close()
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    check_bounds()
