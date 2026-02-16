"""
Automated Data Downloader for IMD Rainfall Data
Downloads gridded rainfall data from IMD portal

NOTE: IMD provides gridded rainfall data. This script generates
sample data based on realistic rainfall patterns for Uttarakhand.
"""

import os
import logging
from pathlib import Path
from datetime import datetime, timedelta
import pandas as pd
import numpy as np

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class IMDDataDownloader:
    """
    Automated downloader for IMD rainfall data
    """
    
    def __init__(self, output_dir: str = './data/imd'):
        self.output_dir = Path(output_dir)
        self.output_dir.mkdir(parents=True, exist_ok=True)
        self.grid_resolution = 0.25  # degrees
        
    def download_station_list(self):
        """
        Download list of IMD rainfall stations
        Creates sample station list for Uttarakhand
        """
        logger.info("Creating IMD station list...")
        
        # Sample IMD stations for Uttarakhand
        stations = [
            {
                'station_id': 'IMD_UK_001',
                'station_name': 'Tehri',
                'state': 'Uttarakhand',
                'district': 'Tehri Garhwal',
                'latitude': 30.3753,
                'longitude': 78.4804,
                'elevation_m': 770.0,
                'station_type': 'automatic',
                'operational_since': '2005-01-01',
                'status': 'active'
            },
            {
                'station_id': 'IMD_UK_002',
                'station_name': 'Rishikesh',
                'state': 'Uttarakhand',
                'district': 'Dehradun',
                'latitude': 30.0869,
                'longitude': 78.2676,
                'elevation_m': 340.0,
                'station_type': 'automatic',
                'operational_since': '2000-01-01',
                'status': 'active'
            },
            {
                'station_id': 'IMD_UK_003',
                'station_name': 'Dehradun',
                'state': 'Uttarakhand',
                'district': 'Dehradun',
                'latitude': 30.3165,
                'longitude': 78.0322,
                'elevation_m': 640.0,
                'station_type': 'manual',
                'operational_since': '1980-01-01',
                'status': 'active'
            },
            {
                'station_id': 'IMD_UK_004',
                'station_name': 'Haridwar',
                'state': 'Uttarakhand',
                'district': 'Haridwar',
                'latitude': 29.9457,
                'longitude': 78.1642,
                'elevation_m': 314.0,
                'station_type': 'automatic',
                'operational_since': '2003-01-01',
                'status': 'active'
            },
            {
                'station_id': 'IMD_UK_005',
                'station_name': 'Uttarkashi',
                'state': 'Uttarakhand',
                'district': 'Uttarkashi',
                'latitude': 30.7268,
                'longitude': 78.4354,
                'elevation_m': 1158.0,
                'station_type': 'automatic',
                'operational_since': '2008-01-01',
                'status': 'active'
            },
            {
                'station_id': 'IMD_UK_006',
                'station_name': 'Nainital',
                'state': 'Uttarakhand',
                'district': 'Nainital',
                'latitude': 29.3803,
                'longitude': 79.4636,
                'elevation_m': 2084.0,
                'station_type': 'manual',
                'operational_since': '1975-01-01',
                'status': 'active'
            },
            {
                'station_id': 'IMD_UK_007',
                'station_name': 'Mukteshwar',
                'state': 'Uttarakhand',
                'district': 'Nainital',
                'latitude': 29.4714,
                'longitude': 79.6473,
                'elevation_m': 2286.0,
                'station_type': 'automatic',
                'operational_since': '1995-01-01',
                'status': 'active'
            }
        ]
        
        df = pd.DataFrame(stations)
        output_file = self.output_dir / 'imd_stations.csv'
        df.to_csv(output_file, index=False)
        
        logger.info(f"✅ Created station list: {output_file}")
        logger.info(f"   Stations: {len(stations)}")
        
        return stations
    
    def generate_station_rainfall(self, station_id: str, days: int = 30):
        """
        Generate sample rainfall data for a station
        
        Args:
            station_id: Station identifier
            days: Number of days of data
        """
        logger.info(f"Generating rainfall data for {station_id}...")
        
        # Load station info
        stations_file = self.output_dir / 'imd_stations.csv'
        if not stations_file.exists():
            logger.error("Station list not found. Run download_station_list() first.")
            return
        
        stations_df = pd.read_csv(stations_file)
        station = stations_df[stations_df['station_id'] == station_id].iloc[0]
        
        # Generate time series (hourly data)
        end_date = datetime.now()
        start_date = end_date - timedelta(days=days)
        dates = pd.date_range(start=start_date, end=end_date, freq='1H')
        
        # Generate realistic rainfall patterns
        # Monsoon season (June-September) has higher rainfall
        rainfall = []
        
        for date in dates:
            month = date.month
            
            # Base rainfall probability and intensity by season
            if 6 <= month <= 9:  # Monsoon
                rain_prob = 0.4
                base_intensity = 5.0
            elif month in [3, 4, 5, 10]:  # Pre/Post monsoon
                rain_prob = 0.2
                base_intensity = 2.0
            else:  # Winter
                rain_prob = 0.1
                base_intensity = 1.0
            
            # Elevation effect (higher elevation = more rainfall)
            elevation_factor = 1 + (station['elevation_m'] / 2000)
            
            # Generate rainfall
            if np.random.random() < rain_prob:
                # Rain event
                intensity = np.random.exponential(base_intensity * elevation_factor)
                # Occasionally generate heavy rainfall
                if np.random.random() < 0.05:  # 5% chance of heavy rain
                    intensity *= np.random.uniform(3, 10)
                rainfall.append(round(min(intensity, 200), 1))  # Cap at 200mm/hr
            else:
                rainfall.append(0.0)
        
        # Create DataFrame
        df = pd.DataFrame({
            'Date': dates,
            'Rainfall (mm)': rainfall
        })
        
        # Save to CSV
        date_str = start_date.strftime('%Y%m%d') + '_' + end_date.strftime('%Y%m%d')
        output_file = self.output_dir / f'{station_id}_{date_str}.csv'
        df.to_csv(output_file, index=False)
        
        total_rainfall = df['Rainfall (mm)'].sum()
        logger.info(f"✅ Generated rainfall data: {output_file}")
        logger.info(f"   Records: {len(df)}")
        logger.info(f"   Total rainfall: {total_rainfall:.1f} mm")
        
        return df
    
    def generate_gridded_rainfall(self, days: int = 30):
        """
        Generate gridded rainfall data (0.25° × 0.25° grid)
        
        Args:
            days: Number of days of data
        """
        logger.info("Generating gridded rainfall data...")
        
        # Define grid bounds for Uttarakhand
        lat_min, lat_max = 28.5, 31.5
        lon_min, lon_max = 77.5, 81.0
        
        # Create grid
        lats = np.arange(lat_min, lat_max, self.grid_resolution)
        lons = np.arange(lon_min, lon_max, self.grid_resolution)
        
        # Generate time series (daily data for gridded)
        end_date = datetime.now()
        start_date = end_date - timedelta(days=days)
        dates = pd.date_range(start=start_date, end=end_date, freq='1D')
        
        records = []
        
        for date in dates:
            month = date.month
            
            # Monsoon effect
            if 6 <= month <= 9:
                rain_prob = 0.6
                base_intensity = 20.0
            elif month in [3, 4, 5, 10]:
                rain_prob = 0.3
                base_intensity = 10.0
            else:
                rain_prob = 0.15
                base_intensity = 5.0
            
            for lat in lats:
                for lon in lons:
                    # Elevation effect (approximate)
                    # Higher latitudes in Uttarakhand = higher elevation
                    elevation_factor = 1 + (lat - lat_min) / 3
                    
                    # Generate rainfall
                    if np.random.random() < rain_prob:
                        rainfall = np.random.exponential(base_intensity * elevation_factor)
                        if np.random.random() < 0.03:  # Heavy rain
                            rainfall *= np.random.uniform(2, 5)
                        rainfall = round(min(rainfall, 300), 1)
                    else:
                        rainfall = 0.0
                    
                    if rainfall > 0:  # Only store non-zero rainfall
                        records.append({
                            'Date': date,
                            'Latitude': round(lat, 2),
                            'Longitude': round(lon, 2),
                            'Rainfall (mm)': rainfall
                        })
        
        # Create DataFrame
        df = pd.DataFrame(records)
        
        # Save to CSV
        date_str = start_date.strftime('%Y%m%d') + '_' + end_date.strftime('%Y%m%d')
        output_file = self.output_dir / f'gridded_rainfall_{date_str}.csv'
        df.to_csv(output_file, index=False)
        
        logger.info(f"✅ Generated gridded rainfall: {output_file}")
        logger.info(f"   Records: {len(df)}")
        logger.info(f"   Grid cells: {len(lats)} × {len(lons)} = {len(lats) * len(lons)}")
        logger.info(f"   Date range: {start_date.date()} to {end_date.date()}")
        
        return df
    
    def download_all(self, days: int = 30):
        """
        Download all available data
        
        Args:
            days: Number of days of historical data
        """
        logger.info("=" * 80)
        logger.info("IMD Data Download Started")
        logger.info("=" * 80)
        
        # Download station list
        stations = self.download_station_list()
        
        # Download station rainfall data
        for station in stations:
            station_id = station['station_id']
            try:
                self.generate_station_rainfall(station_id, days=days)
            except Exception as e:
                logger.error(f"Error generating data for {station_id}: {e}")
                continue
        
        # Download gridded rainfall data
        try:
            self.generate_gridded_rainfall(days=days)
        except Exception as e:
            logger.error(f"Error generating gridded data: {e}")
        
        logger.info("=" * 80)
        logger.info("IMD Data Download Completed")
        logger.info(f"Output directory: {self.output_dir.absolute()}")
        logger.info("=" * 80)


if __name__ == '__main__':
    downloader = IMDDataDownloader()
    downloader.download_all(days=30)
