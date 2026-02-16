"""
River Boundary Detection from Satellite Imagery
Extracts river boundaries as vector polygons

Methods:
1. Water mask thresholding
2. Edge detection
3. Contour extraction
4. Polygon simplification
"""

import numpy as np
from typing import List, Tuple
import logging
from skimage import measure, morphology
from shapely.geometry import Polygon, MultiPolygon
from shapely.ops import unary_union
from shapely import simplify

from river_morphology.adapters.satellite_adapter import SatelliteImage
from river_morphology.preprocessing.image_processor import ImageProcessor

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class RiverBoundary:
    """
    River boundary polygon with metadata
    """
    def __init__(
        self,
        polygon: Polygon,
        image_id: str,
        capture_date,
        bounds: Tuple[float, float, float, float],
        area_sqm: float,
        metadata: dict = None
    ):
        self.polygon = polygon
        self.image_id = image_id
        self.capture_date = capture_date
        self.bounds = bounds
        self.area_sqm = area_sqm
        self.metadata = metadata or {}


class BoundaryDetector:
    """
    Detect river boundaries from satellite imagery
    """
    
    def __init__(self, config: dict = None):
        self.config = config or {}
        self.processor = ImageProcessor()
        
    def detect_boundary(
        self,
        image: SatelliteImage,
        water_threshold: float = 0.0,
        min_area_sqm: float = 10000  # 1 hectare minimum
    ) -> List[RiverBoundary]:
        """
        Detect river boundaries from satellite image
        
        Args:
            image: SatelliteImage
            water_threshold: NDWI threshold for water detection
            min_area_sqm: Minimum area to consider as river (sq meters)
            
        Returns:
            List of RiverBoundary objects
        """
        logger.info(f"Detecting river boundary in image {image.image_id}")
        
        # Create water mask
        water_mask = self.processor.create_water_mask(
            image,
            method='ndwi',
            threshold=water_threshold
        )
        
        # Extract contours
        contours = self._extract_contours(water_mask)
        
        # Convert to geographic coordinates
        boundaries = self._contours_to_boundaries(
            contours,
            image,
            min_area_sqm
        )
        
        logger.info(f"Detected {len(boundaries)} river boundaries")
        
        return boundaries
    
    def _extract_contours(self, mask: np.ndarray) -> List[np.ndarray]:
        """
        Extract contours from binary mask
        
        Uses marching squares algorithm
        """
        logger.info("Extracting contours from water mask")
        
        # Find contours
        contours = measure.find_contours(mask.astype(float), level=0.5)
        
        logger.info(f"Found {len(contours)} contours")
        
        return contours
    
    def _contours_to_boundaries(
        self,
        contours: List[np.ndarray],
        image: SatelliteImage,
        min_area_sqm: float
    ) -> List[RiverBoundary]:
        """
        Convert pixel contours to geographic boundaries
        
        Args:
            contours: List of contour arrays (pixel coordinates)
            image: SatelliteImage with bounds
            min_area_sqm: Minimum area threshold
            
        Returns:
            List of RiverBoundary objects
        """
        boundaries = []
        
        min_lon, min_lat, max_lon, max_lat = image.bounds
        
        # Get image dimensions
        height, width = list(image.bands.values())[0].shape
        
        for contour in contours:
            # Convert pixel coordinates to geographic coordinates
            # contour is (N, 2) array with (row, col) coordinates
            
            # Normalize to [0, 1]
            normalized_coords = contour.copy()
            normalized_coords[:, 0] = contour[:, 0] / height  # row -> lat
            normalized_coords[:, 1] = contour[:, 1] / width   # col -> lon
            
            # Scale to geographic bounds
            geo_coords = []
            for row_norm, col_norm in normalized_coords:
                lon = min_lon + col_norm * (max_lon - min_lon)
                lat = max_lat - row_norm * (max_lat - min_lat)  # Flip Y axis
                geo_coords.append((lon, lat))
            
            # Create polygon
            if len(geo_coords) < 3:
                continue  # Need at least 3 points for polygon
            
            try:
                polygon = Polygon(geo_coords)
                
                # Simplify polygon (Douglas-Peucker)
                tolerance = 0.0001  # ~11 meters at equator
                polygon = simplify(polygon, tolerance)
                
                # Calculate area
                # Approximate area in square meters
                # (rough approximation, use proper projection for accuracy)
                area_deg_sq = polygon.area
                meters_per_degree = 111320  # at equator
                area_sqm = area_deg_sq * (meters_per_degree ** 2)
                
                # Filter by minimum area
                if area_sqm < min_area_sqm:
                    continue
                
                boundary = RiverBoundary(
                    polygon=polygon,
                    image_id=image.image_id,
                    capture_date=image.capture_date,
                    bounds=image.bounds,
                    area_sqm=area_sqm,
                    metadata={
                        'source': image.source,
                        'water_threshold': 0.0,
                        'simplified': True
                    }
                )
                
                boundaries.append(boundary)
                
            except Exception as e:
                logger.warning(f"Failed to create polygon from contour: {e}")
                continue
        
        return boundaries
    
    def merge_boundaries(self, boundaries: List[RiverBoundary]) -> RiverBoundary:
        """
        Merge multiple boundaries into single polygon
        
        Useful when river is detected as multiple segments
        """
        if not boundaries:
            return None
        
        if len(boundaries) == 1:
            return boundaries[0]
        
        logger.info(f"Merging {len(boundaries)} boundaries")
        
        # Merge polygons
        polygons = [b.polygon for b in boundaries]
        merged_polygon = unary_union(polygons)
        
        # Calculate total area
        total_area = sum(b.area_sqm for b in boundaries)
        
        # Use metadata from first boundary
        first = boundaries[0]
        
        return RiverBoundary(
            polygon=merged_polygon,
            image_id=first.image_id,
            capture_date=first.capture_date,
            bounds=first.bounds,
            area_sqm=total_area,
            metadata={**first.metadata, 'merged': True, 'num_segments': len(boundaries)}
        )


# Example usage
if __name__ == '__main__':
    from river_morphology.adapters.satellite_adapter import SatelliteAdapterFactory
    from datetime import datetime
    
    # Create mock adapter
    adapter = SatelliteAdapterFactory.create_adapter('mock')
    
    # Get image
    bounds = (78.3, 30.3, 78.5, 30.5)
    images = adapter.get_images(
        bounds,
        datetime(2024, 1, 1),
        datetime(2024, 2, 1)
    )
    
    if images:
        detector = BoundaryDetector()
        
        # Detect boundaries
        boundaries = detector.detect_boundary(images[0])
        
        print(f"Detected {len(boundaries)} river boundaries")
        for i, boundary in enumerate(boundaries):
            print(f"  Boundary {i+1}: {boundary.area_sqm/1e6:.2f} sq km")
