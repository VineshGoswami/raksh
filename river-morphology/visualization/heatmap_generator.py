"""
Heatmap Generation for Erosion Risk Visualization
Generates raster heatmaps from erosion hotspot data

Methods:
1. Kernel Density Estimation (KDE)
2. Interpolation to raster grid
3. Risk zone classification
4. Export as GeoTIFF or PNG
"""

import numpy as np
from typing import List, Tuple
import logging
from scipy.stats import gaussian_kde
from scipy.interpolate import griddata

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class HeatmapGenerator:
    """
    Generate erosion risk heatmaps
    """
    
    def __init__(self, config: dict = None):
        self.config = config or {}
        
    def generate_heatmap(
        self,
        hotspots: List,  # List of ErosionHotspot objects
        bounds: Tuple[float, float, float, float],
        resolution: int = 500  # Grid resolution
    ) -> Tuple[np.ndarray, dict]:
        """
        Generate heatmap from erosion hotspots
        
        Args:
            hotspots: List of ErosionHotspot objects
            bounds: (min_lon, min_lat, max_lon, max_lat)
            resolution: Grid resolution (pixels)
            
        Returns:
            (heatmap_array, metadata)
        """
        logger.info(f"Generating heatmap from {len(hotspots)} hotspots")
        
        if not hotspots:
            logger.warning("No hotspots provided, returning empty heatmap")
            return np.zeros((resolution, resolution)), {}
        
        # Extract coordinates and risk scores
        coords = np.array([(h.location.x, h.location.y) for h in hotspots])
        risk_scores = np.array([h.risk_score for h in hotspots])
        
        # Create grid
        min_lon, min_lat, max_lon, max_lat = bounds
        
        x_grid = np.linspace(min_lon, max_lon, resolution)
        y_grid = np.linspace(min_lat, max_lat, resolution)
        X, Y = np.meshgrid(x_grid, y_grid)
        
        # Interpolate using KDE
        heatmap = self._kde_interpolation(coords, risk_scores, X, Y)
        
        # Classify into risk zones
        heatmap_classified = self._classify_risk_zones(heatmap)
        
        metadata = {
            'bounds': bounds,
            'resolution': resolution,
            'num_hotspots': len(hotspots),
            'min_risk': float(heatmap.min()),
            'max_risk': float(heatmap.max()),
            'risk_zones': {
                'very_low': int(np.sum(heatmap_classified == 1)),
                'low': int(np.sum(heatmap_classified == 2)),
                'moderate': int(np.sum(heatmap_classified == 3)),
                'high': int(np.sum(heatmap_classified == 4)),
                'critical': int(np.sum(heatmap_classified == 5))
            }
        }
        
        logger.info(f"Heatmap generated: {resolution}x{resolution}")
        
        return heatmap_classified, metadata
    
    def _kde_interpolation(
        self,
        coords: np.ndarray,
        values: np.ndarray,
        X: np.ndarray,
        Y: np.ndarray
    ) -> np.ndarray:
        """
        Interpolate using Kernel Density Estimation
        
        Args:
            coords: (N, 2) array of coordinates
            values: (N,) array of risk scores
            X, Y: Grid meshgrid
            
        Returns:
            Interpolated heatmap
        """
        # Weighted KDE
        # For each grid point, calculate weighted average of nearby points
        
        grid_points = np.column_stack([X.ravel(), Y.ravel()])
        
        # Calculate distances from each grid point to all hotspots
        heatmap_flat = np.zeros(len(grid_points))
        
        for i, grid_point in enumerate(grid_points):
            # Calculate distances to all hotspots
            distances = np.sqrt(np.sum((coords - grid_point) ** 2, axis=1))
            
            # Gaussian kernel with bandwidth
            bandwidth = 0.05  # ~5km at equator
            weights = np.exp(-(distances ** 2) / (2 * bandwidth ** 2))
            
            # Weighted average
            if np.sum(weights) > 0:
                heatmap_flat[i] = np.sum(weights * values) / np.sum(weights)
        
        # Reshape to grid
        heatmap = heatmap_flat.reshape(X.shape)
        
        # Normalize to [0, 1]
        if heatmap.max() > 0:
            heatmap = heatmap / heatmap.max()
        
        return heatmap
    
    def _classify_risk_zones(self, heatmap: np.ndarray) -> np.ndarray:
        """
        Classify continuous heatmap into discrete risk zones
        
        Zones:
        1 = Very Low (0-0.2)
        2 = Low (0.2-0.4)
        3 = Moderate (0.4-0.6)
        4 = High (0.6-0.8)
        5 = Critical (0.8-1.0)
        """
        classified = np.zeros_like(heatmap, dtype=int)
        
        classified[heatmap < 0.2] = 1
        classified[(heatmap >= 0.2) & (heatmap < 0.4)] = 2
        classified[(heatmap >= 0.4) & (heatmap < 0.6)] = 3
        classified[(heatmap >= 0.6) & (heatmap < 0.8)] = 4
        classified[heatmap >= 0.8] = 5
        
        return classified
    
    def export_geotiff(
        self,
        heatmap: np.ndarray,
        bounds: Tuple[float, float, float, float],
        output_path: str
    ):
        """
        Export heatmap as GeoTIFF
        
        Requires rasterio library
        """
        try:
            import rasterio
            from rasterio.transform import from_bounds
            
            height, width = heatmap.shape
            min_lon, min_lat, max_lon, max_lat = bounds
            
            transform = from_bounds(min_lon, min_lat, max_lon, max_lat, width, height)
            
            with rasterio.open(
                output_path,
                'w',
                driver='GTiff',
                height=height,
                width=width,
                count=1,
                dtype=heatmap.dtype,
                crs='EPSG:4326',
                transform=transform
            ) as dst:
                dst.write(heatmap, 1)
            
            logger.info(f"Heatmap exported to {output_path}")
            
        except ImportError:
            logger.error("rasterio not available, cannot export GeoTIFF")
    
    def export_png(
        self,
        heatmap: np.ndarray,
        output_path: str,
        colormap: str = 'hot'
    ):
        """
        Export heatmap as PNG image
        
        Args:
            heatmap: Heatmap array
            output_path: Output file path
            colormap: Matplotlib colormap name
        """
        try:
            import matplotlib.pyplot as plt
            
            plt.figure(figsize=(10, 8))
            plt.imshow(heatmap, cmap=colormap, origin='lower')
            plt.colorbar(label='Risk Score')
            plt.title('Erosion Risk Heatmap')
            plt.xlabel('Longitude')
            plt.ylabel('Latitude')
            plt.savefig(output_path, dpi=150, bbox_inches='tight')
            plt.close()
            
            logger.info(f"Heatmap exported to {output_path}")
            
        except ImportError:
            logger.error("matplotlib not available, cannot export PNG")


# Example usage
if __name__ == '__main__':
    from shapely.geometry import Point
    from river_morphology.analysis.hotspot_analyzer import ErosionHotspot
    
    # Mock hotspots
    hotspots = [
        ErosionHotspot(
            location=Point(78.40 + i*0.01, 30.40 + i*0.01),
            risk_score=0.8 - i*0.1,
            erosion_rate_m_per_year=50,
            cluster_significance=2.5
        )
        for i in range(10)
    ]
    
    generator = HeatmapGenerator()
    
    bounds = (78.3, 30.3, 78.5, 30.5)
    heatmap, metadata = generator.generate_heatmap(hotspots, bounds)
    
    print(f"Heatmap shape: {heatmap.shape}")
    print(f"Risk zones: {metadata['risk_zones']}")
