"""
Erosion Hotspot Analysis
Identifies high-risk erosion zones using spatial statistics

Methods:
1. Kernel Density Estimation (KDE)
2. Getis-Ord Gi* statistic (spatial clustering)
3. Risk scoring based on multiple factors
"""

import numpy as np
from typing import List, Tuple, Dict
import logging
from scipy.stats import gaussian_kde
from scipy.spatial.distance import cdist
from shapely.geometry import Point, Polygon

from river_morphology.analysis.change_detector import ChangeResult

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class ErosionHotspot:
    """
    Erosion hotspot with risk score
    """
    def __init__(
        self,
        location: Point,
        risk_score: float,
        erosion_rate_m_per_year: float,
        cluster_significance: float,
        metadata: dict = None
    ):
        self.location = location
        self.risk_score = risk_score
        self.erosion_rate_m_per_year = erosion_rate_m_per_year
        self.cluster_significance = cluster_significance
        self.metadata = metadata or {}


class HotspotAnalyzer:
    """
    Analyze erosion hotspots using spatial statistics
    """
    
    def __init__(self, config: dict = None):
        self.config = config or {}
        
    def identify_hotspots(
        self,
        changes: List[ChangeResult],
        num_hotspots: int = 10
    ) -> List[ErosionHotspot]:
        """
        Identify erosion hotspots from change detection results
        
        Args:
            changes: List of ChangeResult objects
            num_hotspots: Number of top hotspots to return
            
        Returns:
            List of ErosionHotspot objects
        """
        logger.info(f"Identifying top {num_hotspots} erosion hotspots")
        
        # Extract erosion points
        erosion_points = []
        erosion_rates = []
        
        for change in changes:
            if change.erosion_polygon.is_empty:
                continue
            
            # Sample points from erosion polygon
            points = self._sample_polygon_points(
                change.erosion_polygon,
                num_points=20
            )
            
            for point in points:
                erosion_points.append(point)
                erosion_rates.append(change.migration_rate_m_per_year)
        
        if not erosion_points:
            logger.warning("No erosion points found")
            return []
        
        # Convert to numpy array
        coords = np.array([(p.x, p.y) for p in erosion_points])
        rates = np.array(erosion_rates)
        
        # Calculate kernel density
        density = self._calculate_density(coords)
        
        # Calculate Getis-Ord Gi* statistic
        gi_star = self._calculate_gi_star(coords, rates)
        
        # Calculate risk scores
        risk_scores = self._calculate_risk_scores(density, gi_star, rates)
        
        # Create hotspot objects
        hotspots = []
        for i in range(len(erosion_points)):
            hotspot = ErosionHotspot(
                location=erosion_points[i],
                risk_score=risk_scores[i],
                erosion_rate_m_per_year=rates[i],
                cluster_significance=gi_star[i],
                metadata={'density': density[i]}
            )
            hotspots.append(hotspot)
        
        # Sort by risk score and return top N
        hotspots = sorted(hotspots, key=lambda h: h.risk_score, reverse=True)
        
        logger.info(f"Identified {len(hotspots)} hotspots, returning top {num_hotspots}")
        
        return hotspots[:num_hotspots]
    
    def _sample_polygon_points(
        self,
        polygon: Polygon,
        num_points: int = 20
    ) -> List[Point]:
        """
        Sample points from polygon
        
        Uses random sampling within polygon bounds
        """
        points = []
        bounds = polygon.bounds  # (minx, miny, maxx, maxy)
        
        attempts = 0
        max_attempts = num_points * 10
        
        while len(points) < num_points and attempts < max_attempts:
            # Random point within bounds
            x = np.random.uniform(bounds[0], bounds[2])
            y = np.random.uniform(bounds[1], bounds[3])
            point = Point(x, y)
            
            if polygon.contains(point):
                points.append(point)
            
            attempts += 1
        
        return points
    
    def _calculate_density(self, coords: np.ndarray) -> np.ndarray:
        """
        Calculate kernel density at each point
        
        Uses Gaussian KDE
        """
        if len(coords) < 2:
            return np.ones(len(coords))
        
        # Transpose for KDE
        kde = gaussian_kde(coords.T)
        
        # Evaluate density at each point
        density = kde(coords.T)
        
        # Normalize to [0, 1]
        density = (density - density.min()) / (density.max() - density.min() + 1e-10)
        
        return density
    
    def _calculate_gi_star(
        self,
        coords: np.ndarray,
        values: np.ndarray,
        distance_threshold: float = 0.01  # ~1km at equator
    ) -> np.ndarray:
        """
        Calculate Getis-Ord Gi* statistic for spatial clustering
        
        Gi* > 0: High value cluster (hotspot)
        Gi* < 0: Low value cluster (coldspot)
        
        Args:
            coords: (N, 2) array of coordinates
            values: (N,) array of values (erosion rates)
            distance_threshold: Distance threshold for neighbors
            
        Returns:
            (N,) array of Gi* values
        """
        n = len(coords)
        
        if n < 2:
            return np.zeros(n)
        
        # Calculate pairwise distances
        distances = cdist(coords, coords)
        
        # Create spatial weights matrix (binary: 1 if within threshold, 0 otherwise)
        weights = (distances <= distance_threshold).astype(float)
        np.fill_diagonal(weights, 0)  # Exclude self
        
        # Calculate Gi* for each point
        gi_star = np.zeros(n)
        
        mean_value = np.mean(values)
        std_value = np.std(values)
        
        for i in range(n):
            # Neighbors of point i
            neighbors = weights[i] > 0
            
            if not np.any(neighbors):
                gi_star[i] = 0
                continue
            
            # Sum of neighbor values
            neighbor_sum = np.sum(values[neighbors])
            num_neighbors = np.sum(neighbors)
            
            # Gi* statistic
            numerator = neighbor_sum - mean_value * num_neighbors
            denominator = std_value * np.sqrt((n * num_neighbors - num_neighbors ** 2) / (n - 1))
            
            if denominator > 0:
                gi_star[i] = numerator / denominator
            else:
                gi_star[i] = 0
        
        return gi_star
    
    def _calculate_risk_scores(
        self,
        density: np.ndarray,
        gi_star: np.ndarray,
        erosion_rates: np.ndarray
    ) -> np.ndarray:
        """
        Calculate risk scores combining multiple factors
        
        Risk = 0.4 * density + 0.3 * gi_star + 0.3 * erosion_rate
        """
        # Normalize inputs to [0, 1]
        density_norm = (density - density.min()) / (density.max() - density.min() + 1e-10)
        
        gi_star_norm = (gi_star - gi_star.min()) / (gi_star.max() - gi_star.min() + 1e-10)
        
        erosion_norm = (erosion_rates - erosion_rates.min()) / (erosion_rates.max() - erosion_rates.min() + 1e-10)
        
        # Weighted combination
        risk_scores = (
            0.4 * density_norm +
            0.3 * gi_star_norm +
            0.3 * erosion_norm
        )
        
        return risk_scores


# Example usage
if __name__ == '__main__':
    logger.info("Hotspot analyzer ready")
