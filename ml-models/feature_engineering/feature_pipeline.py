"""
Feature Engineering Pipeline for Disaster Prediction
Transforms raw CWC/IMD data into ML-ready features

Design Philosophy:
- Modular: Separate feature groups for maintainability
- Scalable: Vectorized operations with pandas/numpy
- Temporal: Proper handling of time-series dependencies
- Domain-driven: Features based on hydrological/geological principles
"""

import pandas as pd
import numpy as np
from typing import Dict, List, Tuple
from datetime import datetime, timedelta
import logging

logger = logging.getLogger(__name__)


class FeatureEngineer:
    """
    Main feature engineering pipeline
    
    Transforms raw time-series data into features for:
    - Flood prediction
    - Landslide prediction
    """
    
    def __init__(self, config: Dict = None):
        self.config = config or self._default_config()
        
    def _default_config(self) -> Dict:
        """Default configuration for feature engineering"""
        return {
            'lag_windows': [1, 3, 6, 12, 24],  # hours
            'rolling_windows': [6, 12, 24, 48, 72],  # hours
            'rainfall_cumulative_windows': [24, 48, 72, 168],  # hours (1d, 2d, 3d, 7d)
            'forecast_horizons': [24, 48, 72],  # hours
            'missing_value_strategy': 'forward_fill',
            'scaling_method': 'standard'  # or 'minmax'
        }
    
    def engineer_flood_features(
        self,
        gauge_data: pd.DataFrame,
        rainfall_data: pd.DataFrame,
        station_metadata: pd.DataFrame
    ) -> pd.DataFrame:
        """
        Engineer features for flood prediction
        
        Args:
            gauge_data: CWC gauge readings (time, station_id, water_level_m, discharge_cumecs, etc.)
            rainfall_data: IMD rainfall data (time, location, rainfall_mm)
            station_metadata: Station info (elevation, danger_level, basin, etc.)
            
        Returns:
            DataFrame with engineered features
        """
        logger.info("Engineering flood prediction features...")
        
        # Merge gauge data with metadata
        df = gauge_data.merge(station_metadata, on='station_id', how='left')
        
        # 1. Temporal features
        df = self._add_temporal_features(df)
        
        # 2. Hydrological features
        df = self._add_hydrological_features(df)
        
        # 3. Rainfall features
        df = self._add_rainfall_features(df, rainfall_data)
        
        # 4. Lag features (past values)
        df = self._add_lag_features(df, ['water_level_m', 'discharge_cumecs'])
        
        # 5. Rolling statistics
        df = self._add_rolling_features(df, ['water_level_m', 'discharge_cumecs', 'rainfall_mm'])
        
        # 6. Rate of change features
        df = self._add_rate_of_change_features(df, ['water_level_m', 'discharge_cumecs'])
        
        # 7. Derived features
        df = self._add_derived_flood_features(df)
        
        # 8. Handle missing values
        df = self._handle_missing_values(df)
        
        # 9. Create target variable
        df = self._create_flood_target(df)
        
        logger.info(f"Created {len(df.columns)} features for {len(df)} samples")
        
        return df
    
    def engineer_landslide_features(
        self,
        rainfall_data: pd.DataFrame,
        dem_data: pd.DataFrame,
        location_metadata: pd.DataFrame
    ) -> pd.DataFrame:
        """
        Engineer features for landslide prediction
        
        Args:
            rainfall_data: IMD rainfall data
            dem_data: Digital elevation model data (slope, aspect, curvature)
            location_metadata: Location info (district, lithology, etc.)
            
        Returns:
            DataFrame with engineered features
        """
        logger.info("Engineering landslide prediction features...")
        
        # Merge rainfall with location metadata
        df = rainfall_data.merge(location_metadata, on='location_id', how='left')
        
        # 1. Temporal features
        df = self._add_temporal_features(df)
        
        # 2. Topographic features (from DEM)
        df = self._add_topographic_features(df, dem_data)
        
        # 3. Rainfall intensity-duration features
        df = self._add_rainfall_intensity_duration(df)
        
        # 4. Cumulative rainfall features
        df = self._add_cumulative_rainfall(df, windows=[24, 48, 72, 168, 336])  # up to 14 days
        
        # 5. Antecedent precipitation index
        df = self._add_antecedent_precipitation_index(df)
        
        # 6. Soil saturation proxy
        df = self._add_soil_saturation_proxy(df)
        
        # 7. Derived landslide features
        df = self._add_derived_landslide_features(df)
        
        # 8. Handle missing values
        df = self._handle_missing_values(df)
        
        # 9. Create target variable
        df = self._create_landslide_target(df)
        
        logger.info(f"Created {len(df.columns)} features for {len(df)} samples")
        
        return df
    
    def _add_temporal_features(self, df: pd.DataFrame) -> pd.DataFrame:
        """Add time-based features"""
        df = df.copy()
        df['time'] = pd.to_datetime(df['time'])
        
        df['hour'] = df['time'].dt.hour
        df['day_of_week'] = df['time'].dt.dayofweek
        df['day_of_year'] = df['time'].dt.dayofyear
        df['month'] = df['time'].dt.month
        df['is_monsoon'] = df['month'].isin([6, 7, 8, 9]).astype(int)
        df['is_pre_monsoon'] = df['month'].isin([3, 4, 5]).astype(int)
        
        # Cyclical encoding for hour and month
        df['hour_sin'] = np.sin(2 * np.pi * df['hour'] / 24)
        df['hour_cos'] = np.cos(2 * np.pi * df['hour'] / 24)
        df['month_sin'] = np.sin(2 * np.pi * df['month'] / 12)
        df['month_cos'] = np.cos(2 * np.pi * df['month'] / 12)
        
        return df
    
    def _add_hydrological_features(self, df: pd.DataFrame) -> pd.DataFrame:
        """Add hydrological features for flood prediction"""
        df = df.copy()
        
        # Distance from danger level
        if 'danger_level_m' in df.columns and 'water_level_m' in df.columns:
            df['danger_margin_m'] = df['danger_level_m'] - df['water_level_m']
            df['danger_ratio'] = df['water_level_m'] / df['danger_level_m']
        
        # Distance from warning level
        if 'warning_level_m' in df.columns and 'water_level_m' in df.columns:
            df['warning_margin_m'] = df['warning_level_m'] - df['water_level_m']
            df['warning_ratio'] = df['water_level_m'] / df['warning_level_m']
        
        # Discharge per unit area (if basin area available)
        if 'discharge_cumecs' in df.columns and 'basin_area_sqkm' in df.columns:
            df['specific_discharge'] = df['discharge_cumecs'] / df['basin_area_sqkm']
        
        return df
    
    def _add_rainfall_features(
        self,
        df: pd.DataFrame,
        rainfall_data: pd.DataFrame
    ) -> pd.DataFrame:
        """Add rainfall features by joining with rainfall data"""
        # Spatial join: find nearest rainfall station for each gauge
        # For simplicity, assuming we have pre-matched rainfall data
        
        # Merge rainfall data
        rainfall_agg = rainfall_data.groupby(['time', 'station_id']).agg({
            'rainfall_mm': ['sum', 'max', 'mean']
        }).reset_index()
        rainfall_agg.columns = ['time', 'station_id', 'rainfall_sum', 'rainfall_max', 'rainfall_mean']
        
        df = df.merge(rainfall_agg, on=['time', 'station_id'], how='left')
        df['rainfall_sum'] = df['rainfall_sum'].fillna(0)
        df['rainfall_max'] = df['rainfall_max'].fillna(0)
        df['rainfall_mean'] = df['rainfall_mean'].fillna(0)
        
        return df
    
    def _add_lag_features(
        self,
        df: pd.DataFrame,
        columns: List[str]
    ) -> pd.DataFrame:
        """Add lagged features (past values)"""
        df = df.copy()
        df = df.sort_values(['station_id', 'time'])
        
        for col in columns:
            if col not in df.columns:
                continue
                
            for lag in self.config['lag_windows']:
                df[f'{col}_lag_{lag}h'] = df.groupby('station_id')[col].shift(lag)
        
        return df
    
    def _add_rolling_features(
        self,
        df: pd.DataFrame,
        columns: List[str]
    ) -> pd.DataFrame:
        """Add rolling window statistics"""
        df = df.copy()
        df = df.sort_values(['station_id', 'time'])
        
        for col in columns:
            if col not in df.columns:
                continue
                
            for window in self.config['rolling_windows']:
                # Rolling mean
                df[f'{col}_rolling_mean_{window}h'] = (
                    df.groupby('station_id')[col]
                    .rolling(window=window, min_periods=1)
                    .mean()
                    .reset_index(level=0, drop=True)
                )
                
                # Rolling max
                df[f'{col}_rolling_max_{window}h'] = (
                    df.groupby('station_id')[col]
                    .rolling(window=window, min_periods=1)
                    .max()
                    .reset_index(level=0, drop=True)
                )
                
                # Rolling std
                df[f'{col}_rolling_std_{window}h'] = (
                    df.groupby('station_id')[col]
                    .rolling(window=window, min_periods=1)
                    .std()
                    .reset_index(level=0, drop=True)
                )
        
        return df
    
    def _add_rate_of_change_features(
        self,
        df: pd.DataFrame,
        columns: List[str]
    ) -> pd.DataFrame:
        """Add rate of change (derivative) features"""
        df = df.copy()
        df = df.sort_values(['station_id', 'time'])
        
        for col in columns:
            if col not in df.columns:
                continue
            
            # 1-hour rate of change
            df[f'{col}_rate_1h'] = df.groupby('station_id')[col].diff(1)
            
            # 3-hour rate of change
            df[f'{col}_rate_3h'] = df.groupby('station_id')[col].diff(3)
            
            # Acceleration (second derivative)
            df[f'{col}_acceleration'] = df.groupby('station_id')[f'{col}_rate_1h'].diff(1)
        
        return df
    
    def _add_derived_flood_features(self, df: pd.DataFrame) -> pd.DataFrame:
        """Add domain-specific derived features for floods"""
        df = df.copy()
        
        # Flood risk score (simple heuristic)
        if 'danger_ratio' in df.columns and 'rainfall_sum' in df.columns:
            df['flood_risk_score'] = (
                0.6 * df['danger_ratio'] +
                0.4 * (df['rainfall_sum'] / 100)  # Normalize rainfall
            )
        
        # Rising water indicator
        if 'water_level_m_rate_1h' in df.columns:
            df['is_rising'] = (df['water_level_m_rate_1h'] > 0).astype(int)
            df['rapid_rise'] = (df['water_level_m_rate_1h'] > 0.5).astype(int)  # >0.5m/hr
        
        return df
    
    def _add_topographic_features(
        self,
        df: pd.DataFrame,
        dem_data: pd.DataFrame
    ) -> pd.DataFrame:
        """Add topographic features from DEM"""
        # Merge DEM data
        df = df.merge(dem_data, on='location_id', how='left')
        
        # Slope categories
        if 'slope_degrees' in df.columns:
            df['slope_category'] = pd.cut(
                df['slope_degrees'],
                bins=[0, 15, 25, 35, 90],
                labels=['gentle', 'moderate', 'steep', 'very_steep']
            )
        
        return df
    
    def _add_rainfall_intensity_duration(self, df: pd.DataFrame) -> pd.DataFrame:
        """Add rainfall intensity-duration features"""
        df = df.copy()
        
        # Intensity = rainfall / duration
        for window in [1, 3, 6, 12, 24]:
            if f'rainfall_mm_rolling_sum_{window}h' in df.columns:
                df[f'rainfall_intensity_{window}h'] = (
                    df[f'rainfall_mm_rolling_sum_{window}h'] / window
                )
        
        return df
    
    def _add_cumulative_rainfall(
        self,
        df: pd.DataFrame,
        windows: List[int]
    ) -> pd.DataFrame:
        """Add cumulative rainfall over various windows"""
        df = df.copy()
        df = df.sort_values(['location_id', 'time'])
        
        for window in windows:
            df[f'rainfall_cumulative_{window}h'] = (
                df.groupby('location_id')['rainfall_mm']
                .rolling(window=window, min_periods=1)
                .sum()
                .reset_index(level=0, drop=True)
            )
        
        return df
    
    def _add_antecedent_precipitation_index(self, df: pd.DataFrame) -> pd.DataFrame:
        """
        Add Antecedent Precipitation Index (API)
        API = sum of weighted past rainfall (exponential decay)
        """
        df = df.copy()
        df = df.sort_values(['location_id', 'time'])
        
        # API with decay factor k=0.85 (typical value)
        k = 0.85
        df['api'] = 0.0
        
        for location in df['location_id'].unique():
            mask = df['location_id'] == location
            rainfall = df.loc[mask, 'rainfall_mm'].values
            
            api = np.zeros(len(rainfall))
            api[0] = rainfall[0]
            
            for i in range(1, len(rainfall)):
                api[i] = k * api[i-1] + rainfall[i]
            
            df.loc[mask, 'api'] = api
        
        return df
    
    def _add_soil_saturation_proxy(self, df: pd.DataFrame) -> pd.DataFrame:
        """
        Add soil saturation proxy
        Based on cumulative rainfall and drainage rate
        """
        df = df.copy()
        
        # Simple model: saturation = cumulative rainfall - drainage
        # Drainage rate depends on slope and soil type
        if 'rainfall_cumulative_168h' in df.columns and 'slope_degrees' in df.columns:
            # Higher slope = faster drainage
            drainage_factor = 1 - (df['slope_degrees'] / 90)
            df['soil_saturation_proxy'] = df['rainfall_cumulative_168h'] * drainage_factor
        
        return df
    
    def _add_derived_landslide_features(self, df: pd.DataFrame) -> pd.DataFrame:
        """Add domain-specific derived features for landslides"""
        df = df.copy()
        
        # Landslide susceptibility index (simple heuristic)
        if all(col in df.columns for col in ['slope_degrees', 'rainfall_cumulative_72h', 'soil_saturation_proxy']):
            df['landslide_susceptibility'] = (
                0.4 * (df['slope_degrees'] / 90) +
                0.3 * (df['rainfall_cumulative_72h'] / 200) +
                0.3 * (df['soil_saturation_proxy'] / 500)
            )
        
        return df
    
    def _handle_missing_values(self, df: pd.DataFrame) -> pd.DataFrame:
        """Handle missing values"""
        df = df.copy()
        
        if self.config['missing_value_strategy'] == 'forward_fill':
            df = df.fillna(method='ffill')
            df = df.fillna(method='bfill')  # Backfill remaining
        elif self.config['missing_value_strategy'] == 'mean':
            df = df.fillna(df.mean())
        
        # Fill any remaining NaNs with 0
        df = df.fillna(0)
        
        return df
    
    def _create_flood_target(self, df: pd.DataFrame) -> pd.DataFrame:
        """
        Create target variable for flood prediction
        Target = 1 if flood occurs within forecast horizon, 0 otherwise
        """
        df = df.copy()
        df = df.sort_values(['station_id', 'time'])
        
        # Define flood as water level exceeding danger level
        if 'water_level_m' in df.columns and 'danger_level_m' in df.columns:
            df['is_flood'] = (df['water_level_m'] >= df['danger_level_m']).astype(int)
            
            # Create future target (flood within next 48 hours)
            df['flood_target_48h'] = (
                df.groupby('station_id')['is_flood']
                .rolling(window=48, min_periods=1)
                .max()
                .shift(-48)
                .reset_index(level=0, drop=True)
            )
        
        return df
    
    def _create_landslide_target(self, df: pd.DataFrame) -> pd.DataFrame:
        """
        Create target variable for landslide prediction
        Requires historical landslide occurrence data
        """
        # Placeholder: In production, join with historical landslide database
        df['landslide_target_48h'] = 0  # Will be populated from historical records
        
        return df
    
    def get_feature_names(self, feature_type: str = 'flood') -> List[str]:
        """Get list of feature names for model training"""
        # Return list of feature column names (excluding target and metadata)
        exclude_cols = ['time', 'station_id', 'location_id', 'is_flood', 'flood_target_48h', 'landslide_target_48h']
        # Implementation depends on actual feature set
        return []


# Example usage
if __name__ == '__main__':
    logging.basicConfig(level=logging.INFO)
    
    engineer = FeatureEngineer()
    
    # Load data (placeholder)
    # gauge_data = load_cwc_data()
    # rainfall_data = load_imd_data()
    # station_metadata = load_station_metadata()
    
    # features = engineer.engineer_flood_features(gauge_data, rainfall_data, station_metadata)
    # print(f"Created {len(features.columns)} features")
