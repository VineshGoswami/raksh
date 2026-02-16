"""
IMD (India Meteorological Department) Data Connector
Fetches rainfall data from IMD open data portal

NOTE: IMD provides gridded rainfall data in NetCDF/GRIB format.
This connector handles both station data (CSV) and gridded data (NetCDF).
"""

import os
import logging
from typing import List, Dict, Optional
from datetime import datetime, timedelta
from pathlib import Path
import pandas as pd

logger = logging.getLogger(__name__)


class IMDConnector:
    """
    Connector for IMD rainfall data
    
    Data Source: https://www.imdpune.gov.in/
    Formats: CSV (station data), NetCDF/GRIB2 (gridded data)
    Update Frequency: Daily
    Grid Resolution: 0.25° × 0.25°
    """
    
    def __init__(self, data_dir: str = './data/imd'):
        self.data_dir = Path(data_dir)
        self.data_dir.mkdir(parents=True, exist_ok=True)
        self.base_url = 'https://www.imdpune.gov.in/'
        self.grid_resolution = 0.25  # degrees
        
    def fetch_station_list(self) -> List[Dict]:
        """
        Fetch list of IMD rainfall stations
        
        Returns:
            List of station dictionaries
        """
        station_file = self.data_dir / 'imd_stations.csv'
        
        if not station_file.exists():
            logger.warning(f"Station file not found: {station_file}")
            logger.info("Please download station list from IMD portal")
            return []
        
        try:
            df = pd.read_csv(station_file)
            
            # Standardize column names
            column_mapping = {
                'Station ID': 'station_id',
                'Station Name': 'station_name',
                'State': 'state',
                'District': 'district',
                'Latitude': 'latitude',
                'Longitude': 'longitude',
                'Elevation': 'elevation_m',
                'Type': 'station_type'
            }
            
            df = df.rename(columns=column_mapping)
            stations = df.to_dict('records')
            
            logger.info(f"Loaded {len(stations)} IMD stations")
            return stations
            
        except Exception as e:
            logger.error(f"Error reading station file: {e}")
            return []
    
    def fetch_station_rainfall(
        self,
        station_id: str,
        start_date: datetime,
        end_date: datetime
    ) -> List[Dict]:
        """
        Fetch rainfall data for a specific station
        
        Args:
            station_id: IMD station identifier
            start_date: Start date
            end_date: End date
            
        Returns:
            List of rainfall records
        """
        pattern = f"{station_id}_*.csv"
        files = list(self.data_dir.glob(pattern))
        
        if not files:
            logger.warning(f"No data files found for station {station_id}")
            return []
        
        all_records = []
        
        for file in files:
            try:
                df = pd.read_csv(file)
                
                # Standardize columns
                column_mapping = {
                    'Date': 'time',
                    'Rainfall (mm)': 'rainfall_mm',
                    'RF': 'rainfall_mm'  # Alternative column name
                }
                
                df = df.rename(columns=column_mapping)
                df['station_id'] = station_id
                df['data_type'] = 'station'
                
                # Convert time
                df['time'] = pd.to_datetime(df['time'])
                
                # Filter by date range
                mask = (df['time'] >= start_date) & (df['time'] <= end_date)
                df = df[mask]
                
                records = df.to_dict('records')
                all_records.extend(records)
                
                logger.info(f"Loaded {len(records)} records from {file.name}")
                
            except Exception as e:
                logger.error(f"Error reading file {file}: {e}")
                continue
        
        return all_records
    
    def fetch_gridded_rainfall(
        self,
        start_date: datetime,
        end_date: datetime,
        bounds: Optional[Dict] = None
    ) -> List[Dict]:
        """
        Fetch gridded rainfall data from NetCDF files
        
        Args:
            start_date: Start date
            end_date: End date
            bounds: Geographic bounds {'min_lat', 'max_lat', 'min_lon', 'max_lon'}
            
        Returns:
            List of gridded rainfall records
        """
        try:
            import xarray as xr
            import numpy as np
        except ImportError:
            logger.error("xarray not installed. Install with: pip install xarray netCDF4")
            return []
        
        # Look for NetCDF files
        nc_files = list(self.data_dir.glob('*.nc'))
        
        if not nc_files:
            logger.warning("No NetCDF files found")
            logger.info("Download gridded data from IMD portal")
            return []
        
        all_records = []
        
        for nc_file in nc_files:
            try:
                # Open NetCDF dataset
                ds = xr.open_dataset(nc_file)
                
                # Extract rainfall variable (name may vary)
                rainfall_var = None
                for var in ['RAINFALL', 'rf', 'precip', 'precipitation']:
                    if var in ds.variables:
                        rainfall_var = var
                        break
                
                if not rainfall_var:
                    logger.warning(f"No rainfall variable found in {nc_file}")
                    continue
                
                # Filter by date range
                ds = ds.sel(time=slice(start_date, end_date))
                
                # Filter by bounds if provided
                if bounds:
                    ds = ds.sel(
                        lat=slice(bounds['min_lat'], bounds['max_lat']),
                        lon=slice(bounds['min_lon'], bounds['max_lon'])
                    )
                
                # Convert to records
                df = ds[rainfall_var].to_dataframe().reset_index()
                df = df.rename(columns={
                    'lat': 'grid_lat',
                    'lon': 'grid_lon',
                    rainfall_var: 'rainfall_mm'
                })
                
                df['data_type'] = 'gridded'
                
                # Remove NaN values
                df = df.dropna(subset=['rainfall_mm'])
                
                records = df.to_dict('records')
                all_records.extend(records)
                
                logger.info(f"Loaded {len(records)} gridded records from {nc_file.name}")
                
            except Exception as e:
                logger.error(f"Error reading NetCDF file {nc_file}: {e}")
                continue
        
        return all_records
    
    def validate_data(self, records: List[Dict]) -> List[Dict]:
        """
        Validate rainfall data
        
        Args:
            records: List of rainfall records
            
        Returns:
            List of validated records with quality flags
        """
        validated = []
        
        for record in records:
            quality_flag = 1  # Default: good quality
            
            # Check required fields
            if not record.get('time'):
                logger.warning(f"Missing time in record: {record}")
                continue
            
            rainfall = record.get('rainfall_mm')
            if rainfall is None:
                continue
            
            # Validate rainfall range (0 to 1000 mm per day is reasonable)
            if rainfall < 0:
                logger.warning(f"Negative rainfall: {rainfall}mm")
                quality_flag = 3  # Bad quality
            elif rainfall > 1000:
                logger.warning(f"Extremely high rainfall: {rainfall}mm")
                quality_flag = 2  # Questionable
            
            # Check for suspicious patterns
            if rainfall == 0.0 and record.get('data_type') == 'station':
                # Zero rainfall is valid, but flag for review
                quality_flag = max(quality_flag, 1)
            
            record['quality_flag'] = quality_flag
            validated.append(record)
        
        logger.info(f"Validated {len(validated)}/{len(records)} records")
        return validated
    
    def aggregate_to_daily(self, records: List[Dict]) -> List[Dict]:
        """
        Aggregate sub-daily data to daily totals
        
        Args:
            records: List of rainfall records
            
        Returns:
            List of daily aggregated records
        """
        if not records:
            return []
        
        df = pd.DataFrame(records)
        df['time'] = pd.to_datetime(df['time'])
        df['date'] = df['time'].dt.date
        
        # Group by date and station/grid
        group_cols = ['date']
        if 'station_id' in df.columns:
            group_cols.append('station_id')
        if 'grid_lat' in df.columns:
            group_cols.extend(['grid_lat', 'grid_lon'])
        
        daily = df.groupby(group_cols).agg({
            'rainfall_mm': 'sum',
            'data_type': 'first',
            'quality_flag': 'min'  # Use best quality flag
        }).reset_index()
        
        daily['time'] = pd.to_datetime(daily['date'])
        daily = daily.drop('date', axis=1)
        
        return daily.to_dict('records')


# Example usage
if __name__ == '__main__':
    logging.basicConfig(level=logging.INFO)
    
    connector = IMDConnector()
    
    # Fetch station data
    stations = connector.fetch_station_list()
    print(f"Found {len(stations)} stations")
    
    # Fetch gridded rainfall
    gridded_data = connector.fetch_gridded_rainfall(
        start_date=datetime(2024, 6, 1),
        end_date=datetime(2024, 6, 30),
        bounds={
            'min_lat': 28.0,
            'max_lat': 32.0,
            'min_lon': 77.0,
            'max_lon': 80.0
        }
    )
    print(f"Found {len(gridded_data)} gridded records")
