"""
Abstract Satellite Imagery Adapter Interface
Defines contract for satellite data sources without hallucinating unavailable APIs

Design Philosophy:
- Abstract interface for multiple satellite sources
- No hardcoded API endpoints
- Modular: easy to swap implementations
- Production-ready: error handling, logging
"""

from abc import ABC, abstractmethod
from typing import List, Dict, Optional, Tuple
from datetime import datetime
import numpy as np
from dataclasses import dataclass

@dataclass
class SatelliteImage:
    """
    Satellite image data container
    """
    image_id: str
    capture_date: datetime
    bounds: Tuple[float, float, float, float]  # (min_lon, min_lat, max_lon, max_lat)
    bands: Dict[str, np.ndarray]  # {'red': array, 'green': array, 'nir': array, ...}
    resolution_m: float  # Spatial resolution in meters
    cloud_cover_percent: float
    source: str  # 'sentinel', 'landsat', 'mock'
    metadata: Dict


class ISatelliteAdapter(ABC):
    """
    Abstract interface for satellite imagery sources
    
    Implementations:
    - MockSatelliteAdapter: For testing/demo
    - SentinelAdapter: Sentinel-2 (when API available)
    - LandsatAdapter: Landsat (when API available)
    - BhuvanAdapter: ISRO Bhuvan (when API available)
    """
    
    @abstractmethod
    def get_images(
        self,
        bounds: Tuple[float, float, float, float],
        start_date: datetime,
        end_date: datetime,
        max_cloud_cover: float = 20.0
    ) -> List[SatelliteImage]:
        """
        Retrieve satellite images for given area and time range
        
        Args:
            bounds: (min_lon, min_lat, max_lon, max_lat)
            start_date: Start of time range
            end_date: End of time range
            max_cloud_cover: Maximum acceptable cloud cover percentage
            
        Returns:
            List of SatelliteImage objects
        """
        pass
    
    @abstractmethod
    def get_available_bands(self) -> List[str]:
        """
        Get list of available spectral bands
        
        Returns:
            List of band names (e.g., ['red', 'green', 'blue', 'nir', 'swir'])
        """
        pass
    
    @abstractmethod
    def get_resolution(self) -> float:
        """
        Get spatial resolution in meters
        
        Returns:
            Resolution in meters (e.g., 10.0 for Sentinel-2)
        """
        pass
    
    @abstractmethod
    def validate_bounds(self, bounds: Tuple[float, float, float, float]) -> bool:
        """
        Validate if bounds are within service coverage
        
        Args:
            bounds: (min_lon, min_lat, max_lon, max_lat)
            
        Returns:
            True if bounds are valid
        """
        pass


class SatelliteAdapterFactory:
    """
    Factory for creating satellite adapters
    """
    
    _adapters = {}
    
    @classmethod
    def register_adapter(cls, name: str, adapter_class):
        """Register a new adapter implementation"""
        cls._adapters[name] = adapter_class
    
    @classmethod
    def create_adapter(cls, name: str, **kwargs) -> ISatelliteAdapter:
        """
        Create satellite adapter instance
        
        Args:
            name: Adapter name ('mock', 'sentinel', 'landsat', 'bhuvan')
            **kwargs: Adapter-specific configuration
            
        Returns:
            ISatelliteAdapter instance
        """
        if name not in cls._adapters:
            raise ValueError(f"Unknown adapter: {name}. Available: {list(cls._adapters.keys())}")
        
        return cls._adapters[name](**kwargs)
    
    @classmethod
    def list_adapters(cls) -> List[str]:
        """List available adapter names"""
        return list(cls._adapters.keys())
