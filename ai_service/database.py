import os
import psycopg2
from psycopg2.extras import RealDictCursor
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/raksha")

def get_db_connection():
    return psycopg2.connect(DATABASE_URL)

def fetch_training_data():
    conn = get_db_connection()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            # Fetch flood risk features
            cur.execute("""
                SELECT 
                    latitude, longitude, flood_probability, elevation_m, 
                    population_affected, historical_floods, monsoon_vulnerability,
                    CASE WHEN risk_level = 'CRITICAL' THEN 3
                         WHEN risk_level = 'HIGH' THEN 2
                         WHEN risk_level = 'MODERATE' THEN 1
                         ELSE 0 END as target
                FROM flood_risk
            """)
            flood_data = cur.fetchall()
            
            # Fetch landslide features
            cur.execute("""
                SELECT 
                    latitude, longitude, slope_angle, risk_score,
                    CASE WHEN susceptibility_level = 'VERY HIGH' THEN 3
                         WHEN susceptibility_level = 'HIGH' THEN 2
                         WHEN susceptibility_level = 'MODERATE' THEN 1
                         ELSE 0 END as target
                FROM landslide_susceptibility
            """)
            landslide_data = cur.fetchall()
            
            return flood_data, landslide_data
    finally:
        conn.close()
