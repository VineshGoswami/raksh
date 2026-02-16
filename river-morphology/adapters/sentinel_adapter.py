"""
Sentinel-2 Satellite Adapter (Ready for Integration)
Placeholder for real Sentinel-2 API integration

Design:
- Follows ISatelliteAdapter interface
- Ready to integrate with Sentinel Hub API or Google Earth Engine
- Currently returns empty (not hallucinating unavailable API)
"""

from typing import List, Tuple
from datetime import datetime
import logging

from .satellite_adapter import ISatelliteAdapter, SatelliteImage, SatelliteAdapterFactory

logger = logging.getLogger(__name__)


class SentinelAdapter(ISatelliteAdapter):
    """
    Sentinel-2 adapter (ready for API integration)
    
    Integration options:
    - Sentinel Hub API (commercial)
    - Google Earth Engine
    - AWS Open Data Registry
    - Copernicus Open Access Hub
    """
    
    def __init__(self, api_key: str = None, config: dict = None):
        self.api_key = api_key
        self.config = config or {}
        self.resolution_m = 10.0  # Sentinel-2 10m bands
        self.bands = ['B02', 'B03', 'B04', 'B08', 'B11', 'B12']  # Blue, Green, Red, NIR, SWIR1, SWIR2
        
        if not api_key:
            logger.warning("Sentinel adapter initialized without API key. Will not fetch real data.")
    
    def get_images(
        self,
        bounds: Tuple[float, float, float, float],
        start_date: datetime,
        end_date: datetime,
        max_cloud_cover: float = 20.0
    ) -> List[SatelliteImage]:
        """
        Retrieve Sentinel-2 images
        
        TODO: Integrate with actual Sentinel-2 API when available
        """
        if not self.api_key:
            logger.error("Cannot fetch Sentinel-2 data: No API key provided")
            return []
        
        logger.info(f"Fetching Sentinel-2 images for {bounds} from {start_date} to {end_date}")
        
        # TODO: Implement actual API call
        # Example with Sentinel Hub:
        # from sentinelhub import SHConfig, BBox, CRS, DataCollection, SentinelHubRequest
        # 
        # config = SHConfig()
        # config.sh_client_id = self.api_key
        # 
        # bbox = BBox(bbox=bounds, crs=CRS.WGS84)
        # request = SentinelHubRequest(
        #     data_collection=DataCollection.SENTINEL2_L2A,
        #     bbox=bbox,
        #     time_interval=(start_date, end_date),
        #     maxcc=max_cloud_cover / 100
        # )
        # 
        # images = request.get_data()
        
        logger.warning("Sentinel-2 API integration not yet implemented")
        return []
    
    def get_available_bands(self) -> List[str]:
        """Return Sentinel-2 band names"""
        return self.bands
    
    def get_resolution(self) -> float:
        """Return Sentinel-2 resolution"""
        return self.resolution_m
    
    def validate_bounds(self, bounds: Tuple[float, float, float, float]) -> bool:
        """Validate bounds"""
        min_lon, min_lat, max_lon, max_lat = bounds
        return (-180 <= min_lon < max_lon <= 180) and (-90 <= min_lat < max_lat <= 90)


# Register Sentinel adapter
SatelliteAdapterFactory.register_adapter('sentinel', SentinelAdapter)
