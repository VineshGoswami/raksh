"""
DEM (Digital Elevation Model) Terrain Analysis
Extracts terrain features for erosion prediction

Features:
1. Slope calculation
2. Aspect (flow direction)
3. Curvature
4. Stream Power Index (SPI)
5. Flow accumulation
"""

import numpy as np
from typing import Tuple, Dict
import logging
from scipy import ndimage

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class DEMAnalyzer:
    """
    Analyze terrain from DEM data
    """
    
    def __init__(self, config: dict = None):
        self.config = config or {}
        
    def calculate_slope(
        self,
        dem: np.ndarray,
        cell_size: float = 10.0
    ) -> Tuple[np.ndarray, np.ndarray]:
        """
        Calculate slope from DEM
        
        Args:
            dem: DEM array (elevation in meters)
            cell_size: Cell size in meters
            
        Returns:
            (slope_degrees, slope_percent)
        """
        logger.info("Calculating slope from DEM")
        
        # Calculate gradients
        dy, dx = np.gradient(dem, cell_size)
        
        # Slope in radians
        slope_rad = np.arctan(np.sqrt(dx**2 + dy**2))
        
        # Convert to degrees
        slope_deg = np.degrees(slope_rad)
        
        # Convert to percent
        slope_pct = np.tan(slope_rad) * 100
        
        logger.info(f"Slope range: {slope_deg.min():.1f}° to {slope_deg.max():.1f}°")
        
        return slope_deg, slope_pct
    
    def calculate_aspect(
        self,
        dem: np.ndarray,
        cell_size: float = 10.0
    ) -> np.ndarray:
        """
        Calculate aspect (flow direction) from DEM
        
        Args:
            dem: DEM array
            cell_size: Cell size in meters
            
        Returns:
            Aspect in degrees (0-360, 0=North, 90=East)
        """
        logger.info("Calculating aspect from DEM")
        
        # Calculate gradients
        dy, dx = np.gradient(dem, cell_size)
        
        # Aspect in radians
        aspect_rad = np.arctan2(-dy, dx)
        
        # Convert to degrees (0-360)
        aspect_deg = np.degrees(aspect_rad)
        aspect_deg = (90 - aspect_deg) % 360
        
        return aspect_deg
    
    def calculate_curvature(
        self,
        dem: np.ndarray,
        cell_size: float = 10.0
    ) -> Dict[str, np.ndarray]:
        """
        Calculate curvature from DEM
        
        Types:
        - Profile curvature: Curvature in direction of slope
        - Plan curvature: Curvature perpendicular to slope
        - Total curvature: Overall curvature
        
        Args:
            dem: DEM array
            cell_size: Cell size in meters
            
        Returns:
            Dict with 'profile', 'plan', 'total' curvature arrays
        """
        logger.info("Calculating curvature from DEM")
        
        # First derivatives
        dy, dx = np.gradient(dem, cell_size)
        
        # Second derivatives
        dyy, dyx = np.gradient(dy, cell_size)
        dxy, dxx = np.gradient(dx, cell_size)
        
        # Profile curvature
        p = dx**2 + dy**2
        profile_curvature = np.where(
            p > 0,
            -(dxx * dx**2 + 2 * dxy * dx * dy + dyy * dy**2) / (p * np.sqrt(p)),
            0
        )
        
        # Plan curvature
        plan_curvature = np.where(
            p > 0,
            (dxx * dy**2 - 2 * dxy * dx * dy + dyy * dx**2) / (p ** 1.5),
            0
        )
        
        # Total curvature
        total_curvature = dxx + dyy
        
        return {
            'profile': profile_curvature,
            'plan': plan_curvature,
            'total': total_curvature
        }
    
    def calculate_stream_power_index(
        self,
        dem: np.ndarray,
        cell_size: float = 10.0
    ) -> np.ndarray:
        """
        Calculate Stream Power Index (SPI)
        
        SPI = Flow_Accumulation × tan(Slope)
        
        Higher SPI = higher erosion potential
        
        Args:
            dem: DEM array
            cell_size: Cell size in meters
            
        Returns:
            SPI array
        """
        logger.info("Calculating Stream Power Index")
        
        # Calculate slope
        slope_deg, _ = self.calculate_slope(dem, cell_size)
        slope_rad = np.radians(slope_deg)
        
        # Calculate flow accumulation (simplified D8 algorithm)
        flow_acc = self._calculate_flow_accumulation(dem)
        
        # Calculate SPI
        spi = flow_acc * np.tan(slope_rad)
        
        # Log transform for better visualization
        spi_log = np.log1p(spi)
        
        logger.info(f"SPI range: {spi.min():.2f} to {spi.max():.2f}")
        
        return spi_log
    
    def _calculate_flow_accumulation(self, dem: np.ndarray) -> np.ndarray:
        """
        Calculate flow accumulation using D8 algorithm
        
        Simplified implementation:
        - Each cell flows to lowest neighbor
        - Accumulation = number of upstream cells
        
        Args:
            dem: DEM array
            
        Returns:
            Flow accumulation array
        """
        height, width = dem.shape
        flow_acc = np.ones_like(dem, dtype=float)
        
        # Create sorted list of cells by elevation (high to low)
        coords = np.column_stack(np.where(~np.isnan(dem)))
        elevations = dem[coords[:, 0], coords[:, 1]]
        sorted_indices = np.argsort(elevations)[::-1]
        
        # D8 directions (8 neighbors)
        directions = [
            (-1, -1), (-1, 0), (-1, 1),
            (0, -1),           (0, 1),
            (1, -1),  (1, 0),  (1, 1)
        ]
        
        # Process cells from high to low elevation
        for idx in sorted_indices:
            row, col = coords[idx]
            
            # Find lowest neighbor
            min_elevation = dem[row, col]
            flow_to = None
            
            for dr, dc in directions:
                nr, nc = row + dr, col + dc
                
                if 0 <= nr < height and 0 <= nc < width:
                    if dem[nr, nc] < min_elevation:
                        min_elevation = dem[nr, nc]
                        flow_to = (nr, nc)
            
            # Add current cell's accumulation to downstream cell
            if flow_to is not None:
                flow_acc[flow_to] += flow_acc[row, col]
        
        return flow_acc
    
    def generate_mock_dem(
        self,
        bounds: Tuple[float, float, float, float],
        resolution_m: float = 30.0
    ) -> Tuple[np.ndarray, dict]:
        """
        Generate mock DEM for testing
        
        Simulates realistic terrain with river valley
        
        Args:
            bounds: (min_lon, min_lat, max_lon, max_lat)
            resolution_m: DEM resolution in meters
            
        Returns:
            (dem_array, metadata)
        """
        logger.info(f"Generating mock DEM for bounds {bounds}")
        
        min_lon, min_lat, max_lon, max_lat = bounds
        
        # Calculate dimensions
        lon_range_m = (max_lon - min_lon) * 111320
        lat_range_m = (max_lat - min_lat) * 110540
        
        width = int(lon_range_m / resolution_m)
        height = int(lat_range_m / resolution_m)
        
        # Create base elevation (gentle slope)
        x = np.linspace(0, 1, width)
        y = np.linspace(0, 1, height)
        X, Y = np.meshgrid(x, y)
        
        # Base elevation (500-1500m)
        base_elevation = 500 + 1000 * Y
        
        # Add river valley (depression)
        valley_center = 0.5
        valley_width = 0.1
        valley_depth = 200
        
        valley = valley_depth * np.exp(-((X - valley_center) ** 2) / (2 * valley_width ** 2))
        
        # Combine
        dem = base_elevation - valley
        
        # Add noise for realism
        noise = np.random.normal(0, 10, (height, width))
        dem += noise
        
        metadata = {
            'bounds': bounds,
            'resolution_m': resolution_m,
            'width': width,
            'height': height,
            'min_elevation': float(dem.min()),
            'max_elevation': float(dem.max()),
            'synthetic': True
        }
        
        logger.info(f"Generated DEM: {width}x{height}, elevation {dem.min():.1f}m to {dem.max():.1f}m")
        
        return dem, metadata


# Example usage
if __name__ == '__main__':
    analyzer = DEMAnalyzer()
    
    # Generate mock DEM
    bounds = (78.3, 30.3, 78.5, 30.5)
    dem, metadata = analyzer.generate_mock_dem(bounds)
    
    # Calculate terrain features
    slope_deg, slope_pct = analyzer.calculate_slope(dem)
    aspect = analyzer.calculate_aspect(dem)
    curvature = analyzer.calculate_curvature(dem)
    spi = analyzer.calculate_stream_power_index(dem)
    
    print(f"DEM shape: {dem.shape}")
    print(f"Slope: {slope_deg.min():.1f}° to {slope_deg.max():.1f}°")
    print(f"SPI: {spi.min():.2f} to {spi.max():.2f}")
