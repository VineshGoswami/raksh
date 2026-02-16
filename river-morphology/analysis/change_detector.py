"""
Change Detection for River Morphology
Detects erosion and accretion zones by comparing boundaries over time

Methods:
1. Polygon overlay analysis
2. Erosion zone calculation (area lost)
3. Accretion zone calculation (area gained)
4. Migration distance and rate
"""

import numpy as np
from typing import List, Tuple, Dict
from datetime import datetime, timedelta
import logging
from shapely.geometry import Polygon
from shapely.ops import unary_union

from river_morphology.detection.boundary_detector import RiverBoundary

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class ChangeResult:
    """
    Result of change detection between two time periods
    """
    def __init__(
        self,
        date1: datetime,
        date2: datetime,
        erosion_polygon: Polygon,
        accretion_polygon: Polygon,
        erosion_area_sqm: float,
        accretion_area_sqm: float,
        net_change_sqm: float,
        migration_rate_m_per_year: float,
        metadata: dict = None
    ):
        self.date1 = date1
        self.date2 = date2
        self.erosion_polygon = erosion_polygon
        self.accretion_polygon = accretion_polygon
        self.erosion_area_sqm = erosion_area_sqm
        self.accretion_area_sqm = accretion_area_sqm
        self.net_change_sqm = net_change_sqm
        self.migration_rate_m_per_year = migration_rate_m_per_year
        self.metadata = metadata or {}


class ChangeDetector:
    """
    Detect changes in river boundaries over time
    """
    
    def __init__(self, config: dict = None):
        self.config = config or {}
        
    def detect_changes(
        self,
        boundary1: RiverBoundary,
        boundary2: RiverBoundary
    ) -> ChangeResult:
        """
        Detect changes between two river boundaries
        
        Args:
            boundary1: Earlier boundary
            boundary2: Later boundary
            
        Returns:
            ChangeResult with erosion and accretion zones
        """
        logger.info(f"Detecting changes from {boundary1.capture_date} to {boundary2.capture_date}")
        
        # Ensure boundary1 is earlier
        if boundary1.capture_date > boundary2.capture_date:
            boundary1, boundary2 = boundary2, boundary1
        
        # Calculate erosion (area in boundary1 but not in boundary2)
        erosion_polygon = boundary1.polygon.difference(boundary2.polygon)
        
        # Calculate accretion (area in boundary2 but not in boundary1)
        accretion_polygon = boundary2.polygon.difference(boundary1.polygon)
        
        # Calculate areas (approximate, in square meters)
        meters_per_degree = 111320  # at equator
        
        erosion_area_sqm = erosion_polygon.area * (meters_per_degree ** 2)
        accretion_area_sqm = accretion_polygon.area * (meters_per_degree ** 2)
        net_change_sqm = accretion_area_sqm - erosion_area_sqm
        
        # Calculate migration rate
        time_diff = boundary2.capture_date - boundary1.capture_date
        years = time_diff.total_seconds() / (365.25 * 24 * 3600)
        
        if years > 0:
            # Approximate migration distance as average of erosion and accretion
            avg_change_area = (erosion_area_sqm + accretion_area_sqm) / 2
            # Assume linear migration, estimate distance
            migration_distance_m = np.sqrt(avg_change_area)
            migration_rate_m_per_year = migration_distance_m / years
        else:
            migration_rate_m_per_year = 0.0
        
        logger.info(f"Erosion: {erosion_area_sqm/1e6:.3f} sq km")
        logger.info(f"Accretion: {accretion_area_sqm/1e6:.3f} sq km")
        logger.info(f"Net change: {net_change_sqm/1e6:.3f} sq km")
        logger.info(f"Migration rate: {migration_rate_m_per_year:.2f} m/year")
        
        return ChangeResult(
            date1=boundary1.capture_date,
            date2=boundary2.capture_date,
            erosion_polygon=erosion_polygon,
            accretion_polygon=accretion_polygon,
            erosion_area_sqm=erosion_area_sqm,
            accretion_area_sqm=accretion_area_sqm,
            net_change_sqm=net_change_sqm,
            migration_rate_m_per_year=migration_rate_m_per_year,
            metadata={
                'time_diff_days': time_diff.days,
                'image1_id': boundary1.image_id,
                'image2_id': boundary2.image_id
            }
        )
    
    def detect_time_series_changes(
        self,
        boundaries: List[RiverBoundary]
    ) -> List[ChangeResult]:
        """
        Detect changes across time series of boundaries
        
        Args:
            boundaries: List of RiverBoundary objects (will be sorted by date)
            
        Returns:
            List of ChangeResult objects
        """
        # Sort by date
        boundaries = sorted(boundaries, key=lambda b: b.capture_date)
        
        logger.info(f"Detecting changes across {len(boundaries)} time steps")
        
        changes = []
        
        for i in range(len(boundaries) - 1):
            change = self.detect_changes(boundaries[i], boundaries[i+1])
            changes.append(change)
        
        return changes
    
    def calculate_cumulative_erosion(
        self,
        changes: List[ChangeResult]
    ) -> Polygon:
        """
        Calculate cumulative erosion zone across all time periods
        
        Args:
            changes: List of ChangeResult objects
            
        Returns:
            Polygon representing all eroded areas
        """
        erosion_polygons = [c.erosion_polygon for c in changes if not c.erosion_polygon.is_empty]
        
        if not erosion_polygons:
            return Polygon()
        
        cumulative_erosion = unary_union(erosion_polygons)
        
        return cumulative_erosion
    
    def get_erosion_statistics(
        self,
        changes: List[ChangeResult]
    ) -> Dict:
        """
        Calculate statistics from change detection results
        
        Returns:
            Dict with erosion statistics
        """
        total_erosion = sum(c.erosion_area_sqm for c in changes)
        total_accretion = sum(c.accretion_area_sqm for c in changes)
        avg_migration_rate = np.mean([c.migration_rate_m_per_year for c in changes])
        max_migration_rate = max([c.migration_rate_m_per_year for c in changes])
        
        return {
            'total_erosion_sqm': total_erosion,
            'total_accretion_sqm': total_accretion,
            'net_change_sqm': total_accretion - total_erosion,
            'avg_migration_rate_m_per_year': avg_migration_rate,
            'max_migration_rate_m_per_year': max_migration_rate,
            'num_time_periods': len(changes)
        }


# Example usage
if __name__ == '__main__':
    from river_morphology.adapters.satellite_adapter import SatelliteAdapterFactory
    from river_morphology.detection.boundary_detector import BoundaryDetector
    from datetime import datetime
    
    # Create mock adapter
    adapter = SatelliteAdapterFactory.create_adapter('mock')
    
    # Get images
    bounds = (78.3, 30.3, 78.5, 30.5)
    images = adapter.get_images(
        bounds,
        datetime(2024, 1, 1),
        datetime(2024, 12, 31)
    )
    
    # Detect boundaries
    detector = BoundaryDetector()
    boundaries = []
    
    for image in images:
        boundary_list = detector.detect_boundary(image)
        if boundary_list:
            boundaries.append(detector.merge_boundaries(boundary_list))
    
    # Detect changes
    if len(boundaries) >= 2:
        change_detector = ChangeDetector()
        changes = change_detector.detect_time_series_changes(boundaries)
        
        print(f"\nDetected {len(changes)} change periods")
        
        stats = change_detector.get_erosion_statistics(changes)
        print(f"\nErosion Statistics:")
        print(f"  Total erosion: {stats['total_erosion_sqm']/1e6:.3f} sq km")
        print(f"  Total accretion: {stats['total_accretion_sqm']/1e6:.3f} sq km")
        print(f"  Avg migration rate: {stats['avg_migration_rate_m_per_year']:.2f} m/year")
