"""
Mock Satellite Adapter for Testing and Demonstration
Generates synthetic satellite imagery without external API dependencies

Design Rationale:
- No hallucinated APIs
- Realistic data structure
- Useful for testing and demo
- Easy to replace with real adapter
"""

import numpy as np
from typing import List, Tuple
from datetime import datetime, timedelta
import logging

from .satellite_adapter import ISatelliteAdapter, SatelliteImage, SatelliteAdapterFactory

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class MockSatelliteAdapter(ISatelliteAdapter):
    """
    Mock satellite adapter generating synthetic imagery
    
    Simulates:
    - Sentinel-2 like resolution (10m)
    - RGB + NIR + SWIR bands
    - Realistic river patterns
    - Temporal changes (erosion simulation)
    """
    
    def __init__(self, config: dict = None):
        self.config = config or {}
        self.resolution_m = 10.0  # Sentinel-2 like
        self.bands = ['red', 'green', 'blue', 'nir', 'swir1', 'swir2']
        
    def get_images(
        self,
        bounds: Tuple[float, float, float, float],
        start_date: datetime,
        end_date: datetime,
        max_cloud_cover: float = 20.0
    ) -> List[SatelliteImage]:
        """
        Generate synthetic satellite images
        
        Simulates monthly imagery with gradual river boundary changes
        """
        logger.info(f"Generating mock satellite images for bounds {bounds}")
        
        images = []
        current_date = start_date
        image_count = 0
        
        # Generate images at monthly intervals
        while current_date <= end_date:
            # Skip some dates to simulate cloud cover
            if np.random.random() > (max_cloud_cover / 100):
                image = self._generate_image(bounds, current_date, image_count)
                images.append(image)
                image_count += 1
            
            current_date += timedelta(days=30)  # Monthly
        
        logger.info(f"Generated {len(images)} mock satellite images")
        return images
    
    def _generate_image(
        self,
        bounds: Tuple[float, float, float, float],
        capture_date: datetime,
        sequence_num: int
    ) -> SatelliteImage:
        """Generate a single synthetic image"""
        
        # Calculate image dimensions based on bounds and resolution
        min_lon, min_lat, max_lon, max_lat = bounds
        
        # Approximate degrees to meters (at equator)
        lon_range_m = (max_lon - min_lon) * 111320
        lat_range_m = (max_lat - min_lat) * 110540
        
        width = int(lon_range_m / self.resolution_m)
        height = int(lat_range_m / self.resolution_m)
        
        # Generate synthetic bands
        bands = {}
        
        # Create base river pattern
        river_mask = self._generate_river_pattern(width, height, sequence_num)
        
        # Red band (low over water)
        bands['red'] = self._generate_band(width, height, river_mask, water_value=0.05, land_value=0.15)
        
        # Green band
        bands['green'] = self._generate_band(width, height, river_mask, water_value=0.08, land_value=0.20)
        
        # Blue band
        bands['blue'] = self._generate_band(width, height, river_mask, water_value=0.12, land_value=0.18)
        
        # NIR band (very low over water, high over vegetation)
        bands['nir'] = self._generate_band(width, height, river_mask, water_value=0.02, land_value=0.40)
        
        # SWIR bands (low over water)
        bands['swir1'] = self._generate_band(width, height, river_mask, water_value=0.01, land_value=0.25)
        bands['swir2'] = self._generate_band(width, height, river_mask, water_value=0.01, land_value=0.20)
        
        # Random cloud cover
        cloud_cover = np.random.uniform(0, max_cloud_cover)
        
        return SatelliteImage(
            image_id=f"MOCK_{capture_date.strftime('%Y%m%d')}_{sequence_num:03d}",
            capture_date=capture_date,
            bounds=bounds,
            bands=bands,
            resolution_m=self.resolution_m,
            cloud_cover_percent=cloud_cover,
            source='mock',
            metadata={
                'sequence_num': sequence_num,
                'synthetic': True,
                'generator': 'MockSatelliteAdapter'
            }
        )
    
    def _generate_river_pattern(self, width: int, height: int, sequence_num: int) -> np.ndarray:
        """
        Generate synthetic river pattern with temporal changes
        
        Simulates river migration over time
        """
        # Create meandering river pattern
        x = np.linspace(0, 4 * np.pi, width)
        
        # River centerline (sinusoidal)
        # Add temporal drift based on sequence_num
        drift = sequence_num * 2  # 2 pixels per time step
        centerline = height // 2 + int(height * 0.2 * np.sin(x / 2)) + drift
        
        # River width (varies along length)
        river_width = 20 + 10 * np.sin(x / 3)
        
        # Create river mask
        river_mask = np.zeros((height, width), dtype=bool)
        
        for i in range(width):
            center = min(max(centerline[i], 0), height - 1)
            half_width = int(river_width[i] / 2)
            
            start = max(0, center - half_width)
            end = min(height, center + half_width)
            
            river_mask[start:end, i] = True
        
        return river_mask
    
    def _generate_band(
        self,
        width: int,
        height: int,
        river_mask: np.ndarray,
        water_value: float,
        land_value: float
    ) -> np.ndarray:
        """Generate a single spectral band"""
        
        # Initialize with land values
        band = np.full((height, width), land_value, dtype=np.float32)
        
        # Set water values
        band[river_mask] = water_value
        
        # Add noise
        noise = np.random.normal(0, 0.02, (height, width))
        band += noise
        
        # Clip to valid range [0, 1]
        band = np.clip(band, 0, 1)
        
        return band
    
    def get_available_bands(self) -> List[str]:
        """Return available spectral bands"""
        return self.bands
    
    def get_resolution(self) -> float:
        """Return spatial resolution"""
        return self.resolution_m
    
    def validate_bounds(self, bounds: Tuple[float, float, float, float]) -> bool:
        """Validate bounds (mock adapter accepts any bounds)"""
        min_lon, min_lat, max_lon, max_lat = bounds
        
        # Basic validation
        if min_lon >= max_lon or min_lat >= max_lat:
            return False
        
        if not (-180 <= min_lon <= 180) or not (-180 <= max_lon <= 180):
            return False
        
        if not (-90 <= min_lat <= 90) or not (-90 <= max_lat <= 90):
            return False
        
        return True


# Register mock adapter
SatelliteAdapterFactory.register_adapter('mock', MockSatelliteAdapter)


# Example usage
if __name__ == '__main__':
    adapter = MockSatelliteAdapter()
    
    # Tehri region bounds
    bounds = (78.3, 30.3, 78.5, 30.5)
    start_date = datetime(2024, 1, 1)
    end_date = datetime(2025, 12, 31)
    
    images = adapter.get_images(bounds, start_date, end_date)
    
    print(f"Generated {len(images)} images")
    for img in images[:3]:
        print(f"  {img.image_id}: {img.capture_date}, bands: {list(img.bands.keys())}")
