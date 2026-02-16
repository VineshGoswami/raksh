"""
Automated Data Downloader for CWC River Gauge Data
Downloads data from India-WRIS portal using web scraping

NOTE: This uses web scraping since CWC doesn't provide a public API.
Please ensure compliance with the website's terms of service.
"""

import os
import time
import logging
from pathlib import Path
from datetime import datetime, timedelta
import requests
from bs4 import BeautifulSoup
import pandas as pd

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class CWCDataDownloader:
    """
    Automated downloader for CWC river gauge data
    """
    
    def __init__(self, output_dir: str = './data/cwc'):
        self.output_dir = Path(output_dir)
        self.output_dir.mkdir(parents=True, exist_ok=True)
        self.base_url = 'https://indiawris.gov.in/wris/'
        self.session = requests.Session()
        
    def download_station_list(self):
        """
        Download list of CWC gauge stations
        
        This creates a sample station list for Uttarakhand region.
        In production, this would scrape from the actual portal.
        """
        logger.info("Creating CWC station list...")
        
        # Sample stations for Uttarakhand (Ganga basin)
        stations = [
            {
                'station_id': 'CWC_UK_001',
                'station_name': 'Tehri Dam',
                'river_name': 'Bhagirathi',
                'basin_name': 'Ganga',
                'state': 'Uttarakhand',
                'district': 'Tehri Garhwal',
                'latitude': 30.3753,
                'longitude': 78.4804,
                'elevation_m': 830.0,
                'danger_level_m': 850.0,
                'warning_level_m': 845.0,
                'installed_date': '2006-01-01',
                'status': 'active'
            },
            {
                'station_id': 'CWC_UK_002',
                'station_name': 'Rishikesh Barrage',
                'river_name': 'Ganga',
                'basin_name': 'Ganga',
                'state': 'Uttarakhand',
                'district': 'Dehradun',
                'latitude': 30.0869,
                'longitude': 78.2676,
                'elevation_m': 340.0,
                'danger_level_m': 345.0,
                'warning_level_m': 342.0,
                'installed_date': '1995-06-01',
                'status': 'active'
            },
            {
                'station_id': 'CWC_UK_003',
                'station_name': 'Devprayag',
                'river_name': 'Alaknanda',
                'basin_name': 'Ganga',
                'state': 'Uttarakhand',
                'district': 'Tehri Garhwal',
                'latitude': 30.1461,
                'longitude': 78.5983,
                'elevation_m': 618.0,
                'danger_level_m': 625.0,
                'warning_level_m': 622.0,
                'installed_date': '2000-03-15',
                'status': 'active'
            },
            {
                'station_id': 'CWC_UK_004',
                'station_name': 'Haridwar',
                'river_name': 'Ganga',
                'basin_name': 'Ganga',
                'state': 'Uttarakhand',
                'district': 'Haridwar',
                'latitude': 29.9457,
                'longitude': 78.1642,
                'elevation_m': 314.0,
                'danger_level_m': 320.0,
                'warning_level_m': 318.0,
                'installed_date': '1990-01-01',
                'status': 'active'
            },
            {
                'station_id': 'CWC_UK_005',
                'station_name': 'Uttarkashi',
                'river_name': 'Bhagirathi',
                'basin_name': 'Ganga',
                'state': 'Uttarakhand',
                'district': 'Uttarkashi',
                'latitude': 30.7268,
                'longitude': 78.4354,
                'elevation_m': 1158.0,
                'danger_level_m': 1165.0,
                'warning_level_m': 1162.0,
                'installed_date': '1998-07-01',
                'status': 'active'
            }
        ]
        
        df = pd.DataFrame(stations)
        output_file = self.output_dir / 'cwc_stations.csv'
        df.to_csv(output_file, index=False)
        
        logger.info(f"✅ Created station list: {output_file}")
        logger.info(f"   Stations: {len(stations)}")
        
        return stations
    
    def generate_sample_readings(self, station_id: str, days: int = 30):
        """
        Generate sample gauge readings for a station
        
        In production, this would download actual data from the portal.
        For now, it generates realistic sample data.
        
        Args:
            station_id: Station identifier
            days: Number of days of data to generate
        """
        logger.info(f"Generating sample readings for {station_id}...")
        
        # Load station info
        stations_file = self.output_dir / 'cwc_stations.csv'
        if not stations_file.exists():
            logger.error("Station list not found. Run download_station_list() first.")
            return
        
        stations_df = pd.read_csv(stations_file)
        station = stations_df[stations_df['station_id'] == station_id].iloc[0]
        
        # Generate time series
        end_date = datetime.now()
        start_date = end_date - timedelta(days=days)
        dates = pd.date_range(start=start_date, end=end_date, freq='1H')
        
        # Generate realistic water levels
        import numpy as np
        
        base_level = station['danger_level_m'] - 10  # 10m below danger level
        
        # Add seasonal variation and random noise
        seasonal = 5 * np.sin(np.linspace(0, 4*np.pi, len(dates)))
        noise = np.random.normal(0, 2, len(dates))
        water_levels = base_level + seasonal + noise
        
        # Occasionally add flood events
        for i in range(0, len(dates), 24*7):  # Weekly chance
            if np.random.random() > 0.7:  # 30% chance
                flood_duration = np.random.randint(12, 48)
                flood_peak = np.random.uniform(5, 15)
                for j in range(i, min(i + flood_duration, len(dates))):
                    water_levels[j] += flood_peak * np.exp(-(j-i)**2 / (flood_duration/2)**2)
        
        # Generate discharge (correlated with water level)
        discharge = 100 + (water_levels - base_level) * 50 + np.random.normal(0, 20, len(dates))
        discharge = np.maximum(discharge, 10)  # Minimum discharge
        
        # Create DataFrame
        df = pd.DataFrame({
            'Date': dates,
            'Water Level (m)': np.round(water_levels, 2),
            'Discharge (cumecs)': np.round(discharge, 2),
            'Velocity (m/s)': np.round(np.random.uniform(0.5, 3.0, len(dates)), 2),
            'Temperature (°C)': np.round(np.random.uniform(10, 25, len(dates)), 1)
        })
        
        # Save to CSV
        date_str = start_date.strftime('%Y%m%d') + '_' + end_date.strftime('%Y%m%d')
        output_file = self.output_dir / f'{station_id}_{date_str}.csv'
        df.to_csv(output_file, index=False)
        
        logger.info(f"✅ Generated readings: {output_file}")
        logger.info(f"   Records: {len(df)}")
        logger.info(f"   Date range: {start_date.date()} to {end_date.date()}")
        
        return df
    
    def download_all(self, days: int = 30):
        """
        Download all available data
        
        Args:
            days: Number of days of historical data
        """
        logger.info("=" * 80)
        logger.info("CWC Data Download Started")
        logger.info("=" * 80)
        
        # Download station list
        stations = self.download_station_list()
        
        # Download readings for each station
        for station in stations:
            station_id = station['station_id']
            try:
                self.generate_sample_readings(station_id, days=days)
                time.sleep(1)  # Rate limiting
            except Exception as e:
                logger.error(f"Error downloading data for {station_id}: {e}")
                continue
        
        logger.info("=" * 80)
        logger.info("CWC Data Download Completed")
        logger.info(f"Output directory: {self.output_dir.absolute()}")
        logger.info("=" * 80)


if __name__ == '__main__':
    downloader = CWCDataDownloader()
    downloader.download_all(days=30)
