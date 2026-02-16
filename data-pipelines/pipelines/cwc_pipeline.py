"""
Complete ETL Pipeline for CWC River Gauge Data
Demonstrates end-to-end data ingestion from CSV to PostgreSQL
"""

import logging
import sys
from datetime import datetime, timedelta
from pathlib import Path

# Add parent directory to path
sys.path.append(str(Path(__file__).parent.parent))

from config.config import DATABASE, ETL_CONFIG
from connectors.cwc_connector import CWCConnector
from loaders.postgres_loader import PostgreSQLLoader

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('logs/cwc_pipeline.log'),
        logging.StreamHandler()
    ]
)

logger = logging.getLogger(__name__)


class CWCPipeline:
    """
    ETL Pipeline for CWC River Gauge Data
    
    Steps:
    1. Extract: Fetch data from CWC connector (CSV files)
    2. Transform: Validate and normalize data
    3. Load: Insert into PostgreSQL database
    """
    
    def __init__(self):
        self.connector = CWCConnector()
        self.loader = PostgreSQLLoader(DATABASE)
        self.stats = {
            'stations_processed': 0,
            'stations_inserted': 0,
            'readings_processed': 0,
            'readings_inserted': 0,
            'errors': 0
        }
    
    def run(self, start_date: datetime, end_date: datetime):
        """
        Run the complete ETL pipeline
        
        Args:
            start_date: Start date for data extraction
            end_date: End date for data extraction
        """
        logger.info("=" * 80)
        logger.info("CWC ETL Pipeline Started")
        logger.info(f"Date Range: {start_date.date()} to {end_date.date()}")
        logger.info("=" * 80)
        
        try:
            # Connect to database
            self.loader.connect()
            
            # Step 1: Extract and load station metadata
            logger.info("Step 1: Processing station metadata...")
            self._process_stations()
            
            # Step 2: Extract and load gauge readings
            logger.info("Step 2: Processing gauge readings...")
            self._process_readings(start_date, end_date)
            
            # Print statistics
            self._print_stats()
            
        except Exception as e:
            logger.error(f"Pipeline failed: {e}", exc_info=True)
            self.stats['errors'] += 1
        finally:
            self.loader.disconnect()
        
        logger.info("=" * 80)
        logger.info("CWC ETL Pipeline Completed")
        logger.info("=" * 80)
    
    def _process_stations(self):
        """Extract and load station metadata"""
        try:
            # Extract
            logger.info("Fetching station list...")
            stations = self.connector.fetch_station_list()
            self.stats['stations_processed'] = len(stations)
            
            if not stations:
                logger.warning("No stations found")
                return
            
            logger.info(f"Found {len(stations)} stations")
            
            # Transform (validation is done in connector)
            # No additional transformation needed for stations
            
            # Load
            logger.info("Loading stations into database...")
            inserted = self.loader.load_cwc_stations(stations)
            self.stats['stations_inserted'] = inserted
            
            logger.info(f"Successfully loaded {inserted} stations")
            
        except Exception as e:
            logger.error(f"Error processing stations: {e}")
            self.stats['errors'] += 1
            raise
    
    def _process_readings(self, start_date: datetime, end_date: datetime):
        """Extract and load gauge readings"""
        try:
            # Get list of stations
            stations = self.connector.fetch_station_list()
            
            if not stations:
                logger.warning("No stations available for readings")
                return
            
            all_readings = []
            
            # Extract readings for each station
            for station in stations:
                station_id = station['station_id']
                logger.info(f"Fetching readings for {station_id}...")
                
                try:
                    readings = self.connector.fetch_gauge_readings(
                        station_id=station_id,
                        start_date=start_date,
                        end_date=end_date
                    )
                    
                    if readings:
                        logger.info(f"Found {len(readings)} readings for {station_id}")
                        
                        # Transform: Validate data
                        validated = self.connector.validate_data(readings)
                        all_readings.extend(validated)
                    
                except Exception as e:
                    logger.error(f"Error fetching readings for {station_id}: {e}")
                    self.stats['errors'] += 1
                    continue
            
            self.stats['readings_processed'] = len(all_readings)
            
            if not all_readings:
                logger.warning("No readings to load")
                return
            
            # Load
            logger.info(f"Loading {len(all_readings)} readings into database...")
            inserted = self.loader.load_cwc_readings(
                all_readings,
                batch_size=ETL_CONFIG['batch_size']
            )
            self.stats['readings_inserted'] = inserted
            
            logger.info(f"Successfully loaded {inserted} readings")
            
        except Exception as e:
            logger.error(f"Error processing readings: {e}")
            self.stats['errors'] += 1
            raise
    
    def _print_stats(self):
        """Print pipeline statistics"""
        logger.info("")
        logger.info("Pipeline Statistics:")
        logger.info("-" * 40)
        logger.info(f"Stations Processed: {self.stats['stations_processed']}")
        logger.info(f"Stations Inserted:  {self.stats['stations_inserted']}")
        logger.info(f"Readings Processed: {self.stats['readings_processed']}")
        logger.info(f"Readings Inserted:  {self.stats['readings_inserted']}")
        logger.info(f"Errors:             {self.stats['errors']}")
        logger.info("-" * 40)


def main():
    """Main entry point"""
    # Define date range for data extraction
    end_date = datetime.now()
    start_date = end_date - timedelta(days=30)  # Last 30 days
    
    # Run pipeline
    pipeline = CWCPipeline()
    pipeline.run(start_date, end_date)


if __name__ == '__main__':
    main()
