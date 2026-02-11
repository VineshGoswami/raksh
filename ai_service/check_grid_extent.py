
import psycopg2
import os

# DB Config (matching engine)
db_config = {
    "dbname": "postgres",
    "user": "postgres",
    "password": "Vinesh",
    "host": "localhost",
    "port": "5433"
}

try:
    conn = psycopg2.connect(**db_config)
    cursor = conn.cursor()
    
    query = """
        SELECT 
            MIN(ST_XMin(geom)) as min_lon,
            MIN(ST_YMin(geom)) as min_lat,
            MAX(ST_XMax(geom)) as max_lon,
            MAX(ST_YMax(geom)) as max_lat,
            COUNT(*) as count
        FROM flood_grid_cells;
    """
    
    cursor.execute(query)
    row = cursor.fetchone()
    
    print(f"Total Cells: {row[4]}")
    print(f"Bounds (Lon/Lat):")
    print(f"Min: {row[0]}, {row[1]}")
    print(f"Max: {row[2]}, {row[3]}")
    
    cursor.close()
    conn.close()

except Exception as e:
    print(f"Error: {e}")
