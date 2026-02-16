"""
PostgreSQL/PostGIS Data Loader
Handles bulk insertion of disaster datasets into PostgreSQL
"""

import logging
from typing import List, Dict, Optional
import psycopg2
from psycopg2.extras import execute_values
from psycopg2.extensions import register_adapter, AsIs
import json

logger = logging.getLogger(__name__)


class PostgreSQLLoader:
    """
    Loader for PostgreSQL/PostGIS database
    Handles bulk inserts with spatial data support
    """
    
    def __init__(self, db_config: Dict):
        self.db_config = db_config
        self.conn = None
        self.cursor = None
        
    def connect(self):
        """Establish database connection"""
        try:
            self.conn = psycopg2.connect(**self.db_config)
            self.cursor = self.conn.cursor()
            logger.info("Connected to PostgreSQL database")
        except Exception as e:
            logger.error(f"Database connection failed: {e}")
            raise
    
    def disconnect(self):
        """Close database connection"""
        if self.cursor:
            self.cursor.close()
        if self.conn:
            self.conn.close()
        logger.info("Disconnected from database")
    
    def load_cwc_stations(self, stations: List[Dict]) -> int:
        """
        Load CWC gauge stations
        
        Args:
            stations: List of station dictionaries
            
        Returns:
            Number of stations inserted
        """
        if not stations:
            return 0
        
        query = """
            INSERT INTO cwc_gauge_stations (
                station_id, station_name, river_name, basin_name,
                state, district, location, latitude, longitude,
                elevation_m, danger_level_m, warning_level_m,
                installed_date, status, metadata
            ) VALUES %s
            ON CONFLICT (station_id) DO UPDATE SET
                station_name = EXCLUDED.station_name,
                river_name = EXCLUDED.river_name,
                updated_at = NOW()
        """
        
        values = []
        for station in stations:
            values.append((
                station.get('station_id'),
                station.get('station_name'),
                station.get('river_name'),
                station.get('basin_name'),
                station.get('state'),
                station.get('district'),
                f"SRID=4326;POINT({station.get('longitude')} {station.get('latitude')})",
                station.get('latitude'),
                station.get('longitude'),
                station.get('elevation_m'),
                station.get('danger_level_m'),
                station.get('warning_level_m'),
                station.get('installed_date'),
                station.get('status', 'active'),
                json.dumps(station.get('metadata', {}))
            ))
        
        try:
            execute_values(self.cursor, query, values)
            self.conn.commit()
            logger.info(f"Inserted {len(values)} CWC stations")
            return len(values)
        except Exception as e:
            self.conn.rollback()
            logger.error(f"Error inserting CWC stations: {e}")
            raise
    
    def load_cwc_readings(self, readings: List[Dict], batch_size: int = 1000) -> int:
        """
        Load CWC gauge readings (time-series data)
        
        Args:
            readings: List of reading dictionaries
            batch_size: Number of records per batch
            
        Returns:
            Number of readings inserted
        """
        if not readings:
            return 0
        
        query = """
            INSERT INTO cwc_gauge_readings (
                time, station_id, water_level_m, discharge_cumecs,
                velocity_mps, temperature_c, quality_flag,
                is_flood_warning, metadata
            ) VALUES %s
            ON CONFLICT DO NOTHING
        """
        
        total_inserted = 0
        
        # Process in batches
        for i in range(0, len(readings), batch_size):
            batch = readings[i:i + batch_size]
            
            values = []
            for reading in batch:
                # Check if water level exceeds danger level
                is_flood_warning = False
                # TODO: Query danger level from cwc_gauge_stations
                
                values.append((
                    reading.get('time'),
                    reading.get('station_id'),
                    reading.get('water_level_m'),
                    reading.get('discharge_cumecs'),
                    reading.get('velocity_mps'),
                    reading.get('temperature_c'),
                    reading.get('quality_flag', 1),
                    is_flood_warning,
                    json.dumps(reading.get('metadata', {}))
                ))
            
            try:
                execute_values(self.cursor, query, values)
                self.conn.commit()
                total_inserted += len(values)
                logger.info(f"Inserted batch {i//batch_size + 1}: {len(values)} readings")
            except Exception as e:
                self.conn.rollback()
                logger.error(f"Error inserting batch: {e}")
                # Continue with next batch
                continue
        
        logger.info(f"Total inserted: {total_inserted} CWC readings")
        return total_inserted
    
    def load_imd_stations(self, stations: List[Dict]) -> int:
        """Load IMD rainfall stations"""
        if not stations:
            return 0
        
        query = """
            INSERT INTO imd_rainfall_stations (
                station_id, station_name, state, district,
                location, latitude, longitude, elevation_m,
                station_type, operational_since, status, metadata
            ) VALUES %s
            ON CONFLICT (station_id) DO UPDATE SET
                station_name = EXCLUDED.station_name,
                state = EXCLUDED.state,
                district = EXCLUDED.district
        """
        
        values = []
        for station in stations:
            values.append((
                station.get('station_id'),
                station.get('station_name'),
                station.get('state'),
                station.get('district'),
                f"SRID=4326;POINT({station.get('longitude')} {station.get('latitude')})",
                station.get('latitude'),
                station.get('longitude'),
                station.get('elevation_m'),
                station.get('station_type'),
                station.get('operational_since'),
                station.get('status', 'active'),
                json.dumps(station.get('metadata', {}))
            ))
        
        try:
            execute_values(self.cursor, query, values)
            self.conn.commit()
            logger.info(f"Inserted {len(values)} IMD stations")
            return len(values)
        except Exception as e:
            self.conn.rollback()
            logger.error(f"Error inserting IMD stations: {e}")
            raise
    
    def load_imd_rainfall(self, records: List[Dict], batch_size: int = 1000) -> int:
        """Load IMD rainfall data (time-series)"""
        if not records:
            return 0
        
        query = """
            INSERT INTO imd_rainfall_data (
                time, station_id, grid_lat, grid_lon, location,
                rainfall_mm, data_type, quality_flag, metadata
            ) VALUES %s
            ON CONFLICT DO NOTHING
        """
        
        total_inserted = 0
        
        for i in range(0, len(records), batch_size):
            batch = records[i:i + batch_size]
            
            values = []
            for record in batch:
                # Create location point
                if record.get('grid_lat') and record.get('grid_lon'):
                    location = f"SRID=4326;POINT({record['grid_lon']} {record['grid_lat']})"
                elif record.get('latitude') and record.get('longitude'):
                    location = f"SRID=4326;POINT({record['longitude']} {record['latitude']})"
                else:
                    location = None
                
                values.append((
                    record.get('time'),
                    record.get('station_id'),
                    record.get('grid_lat'),
                    record.get('grid_lon'),
                    location,
                    record.get('rainfall_mm'),
                    record.get('data_type', 'station'),
                    record.get('quality_flag', 1),
                    json.dumps(record.get('metadata', {}))
                ))
            
            try:
                execute_values(self.cursor, query, values)
                self.conn.commit()
                total_inserted += len(values)
                logger.info(f"Inserted batch {i//batch_size + 1}: {len(values)} rainfall records")
            except Exception as e:
                self.conn.rollback()
                logger.error(f"Error inserting batch: {e}")
                continue
        
        logger.info(f"Total inserted: {total_inserted} rainfall records")
        return total_inserted
    
    def load_admin_boundaries(self, boundaries: List[Dict]) -> int:
        """Load administrative boundaries"""
        if not boundaries:
            return 0
        
        query = """
            INSERT INTO admin_boundaries (
                level, name, parent_id, state, district, block,
                boundary, centroid, area_sqkm, population, metadata
            ) VALUES %s
            ON CONFLICT DO NOTHING
        """
        
        values = []
        for boundary in boundaries:
            # Boundary should be WKT format
            boundary_wkt = boundary.get('boundary_wkt')
            centroid_wkt = boundary.get('centroid_wkt')
            
            values.append((
                boundary.get('level'),
                boundary.get('name'),
                boundary.get('parent_id'),
                boundary.get('state'),
                boundary.get('district'),
                boundary.get('block'),
                boundary_wkt,
                centroid_wkt,
                boundary.get('area_sqkm'),
                boundary.get('population'),
                json.dumps(boundary.get('metadata', {}))
            ))
        
        try:
            execute_values(self.cursor, query, values)
            self.conn.commit()
            logger.info(f"Inserted {len(values)} administrative boundaries")
            return len(values)
        except Exception as e:
            self.conn.rollback()
            logger.error(f"Error inserting boundaries: {e}")
            raise
    
    def execute_query(self, query: str, params: Optional[tuple] = None) -> List[Dict]:
        """
        Execute a SELECT query and return results
        
        Args:
            query: SQL query
            params: Query parameters
            
        Returns:
            List of result dictionaries
        """
        try:
            self.cursor.execute(query, params)
            columns = [desc[0] for desc in self.cursor.description]
            results = []
            for row in self.cursor.fetchall():
                results.append(dict(zip(columns, row)))
            return results
        except Exception as e:
            logger.error(f"Query execution failed: {e}")
            raise


# Example usage
if __name__ == '__main__':
    logging.basicConfig(level=logging.INFO)
    
    db_config = {
        'host': 'localhost',
        'port': 5432,
        'database': 'rakshdhara',
        'user': 'postgres',
        'password': 'your_password'
    }
    
    loader = PostgreSQLLoader(db_config)
    loader.connect()
    
    # Example: Load sample station
    sample_stations = [{
        'station_id': 'TEST_001',
        'station_name': 'Test Station',
        'river_name': 'Test River',
        'state': 'Uttarakhand',
        'district': 'Tehri Garhwal',
        'latitude': 30.3753,
        'longitude': 78.4804,
        'danger_level_m': 850.0
    }]
    
    loader.load_cwc_stations(sample_stations)
    loader.disconnect()
