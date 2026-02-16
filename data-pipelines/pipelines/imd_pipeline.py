"""
Complete ETL Pipeline for IMD Rainfall Data
Demonstrates end-to-end data ingestion from CSV to PostgreSQL
"""

import logging
import sys
from datetime import datetime, timedelta
from pathlib import Path

# Add parent directory to path
sys.path.append(str(Path(__file__).parent.parent))

from config.config import DATABASE, ETL_CONFIG
from connectors.imd_connector import IMDConnector
from loaders.postgres_loader import PostgreSQLLoader

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('logs/imd_pipeline.log'),
        logging.StreamHandler()
    ]
)

logger = logging.getLogger(__name__)


class IMDPipeline:
    """
    ETL Pipeline for IMD Rainfall Data
    
    Steps:
    1. Extract: Fetch data from IMD connector (CSV files)
    2. Transform: Validate and normalize data
    3. Load: Insert into PostgreSQL database
    """
    
    def __init__(self):
        self.connector = IMDConnector()
        self.loader = PostgreSQLLoader(DATABASE)
        self.stats = {
            'stations_processed': 0,
            'stations_inserted': 0,
            'records_processed': 0,
            'records_inserted': 0,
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
        logger.info("IMD ETL Pipeline Started")
        logger.info(f"Date Range: {start_date.date()} to {end_date.date()}")
        logger.info("=" * 80)
        
        try:
            # Connect to database
            self.loader.connect()
            
            # Step 1: Extract and load station metadata
            logger.info("Step 1: Processing station metadata...")
            self._process_stations()
            
            # Step 2: Extract and load rainfall data
            logger.info("Step 2: Processing rainfall data...")
            self._process_rainfall(start_date, end_date)
            
            # Print statistics
            self._print_stats()
            
        except Exception as e:
            logger.error(f"Pipeline failed: {e}", exc_info=True)
            self.stats['errors'] += 1
        finally:
            self.loader.disconnect()
        
        logger.info("=" * 80)
        logger.info("IMD ETL Pipeline Completed")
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
            
            # Load
            logger.info("Loading stations into database...")
            inserted = self.loader.load_imd_stations(stations)
            self.stats['stations_inserted'] = inserted
            
            logger.info(f"Successfully loaded {inserted} stations")
            
        except Exception as e:
            logger.error(f"Error processing stations: {e}")
            self.stats['errors'] += 1
            raise
    
    def _process_rainfall(self, start_date: datetime, end_date: datetime):
        """Extract and load rainfall data"""
        try:
            # Get list of stations
            stations = self.connector.fetch_station_list()
            
            if not stations:
                logger.warning("No stations available for rainfall data")
                return
            
            all_records = []
            
            # Extract station rainfall data
            for station in stations:
                station_id = station['station_id']
                logger.info(f"Fetching rainfall for {station_id}...")
                
                try:
                    records = self.connector.generate_station_rainfall(
                        station_id=station_id,
                        days=30
                    )
                    
                    if records:
                        logger.info(f"Found {len(records)} records for {station_id}")
                        
                        # Transform: Validate data
                        validated = self.connector.validate_data(records)
                        all_records.extend(validated)
                    
                except Exception as e:
                    logger.error(f"Error fetching rainfall for {station_id}: {e}")
                    self.stats['errors'] += 1
                    continue
            
            self.stats['records_processed'] = len(all_records)
            
            if not all_records:
                logger.warning("No rainfall records to load")
                return
            
            # Load
            logger.info(f"Loading {len(all_records)} rainfall records into database...")
            inserted = self.loader.load_imd_rainfall(
                all_records,
                batch_size=ETL_CONFIG['batch_size']
            )
            self.stats['records_inserted'] = inserted
            
            logger.info(f"Successfully loaded {inserted} rainfall records")
            
        except Exception as e:
            logger.error(f"Error processing rainfall data: {e}")
            self.stats['errors'] += 1
            raise
    
    def _print_stats(self):
        """Print pipeline statistics"""
        logger.info("")
        logger.info("Pipeline Statistics:")
        logger.info("-" * 40)
        logger.info(f"Stations Processed: {self.stats['stations_processed']}")
        logger.info(f"Stations Inserted:  {self.stats['stations_inserted']}")
        logger.info(f"Records Processed:  {self.stats['records_processed']}")
        logger.info(f"Records Inserted:   {self.stats['records_inserted']}")
        logger.info(f"Errors:             {self.stats['errors']}")
        logger.info("-" * 40)


def main():
    """Main entry point"""
    # Define date range for data extraction
    end_date = datetime.now()
    start_date = end_date - timedelta(days=30)  # Last 30 days
    
    # Run pipeline
    pipeline = IMDPipeline()
    pipeline.run(start_date, end_date)


if __name__ == '__main__':
    main()
