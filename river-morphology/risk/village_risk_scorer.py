"""
Village Risk Scoring for River Erosion
Calculates village-level risk scores based on:
1. Erosion probability
2. Proximity to erosion zone
3. Population density
4. Infrastructure value
"""

import numpy as np
from typing import List, Dict, Tuple
import logging
from shapely.geometry import Point, Polygon

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class VillageRisk:
    """
    Village erosion risk assessment
    """
    def __init__(
        self,
        village_id: int,
        village_name: str,
        location: Point,
        risk_score: float,
        risk_category: str,
        distance_to_erosion_m: float,
        affected_population: int,
        metadata: dict = None
    ):
        self.village_id = village_id
        self.village_name = village_name
        self.location = location
        self.risk_score = risk_score
        self.risk_category = risk_category
        self.distance_to_erosion_m = distance_to_erosion_m
        self.affected_population = affected_population
        self.metadata = metadata or {}


class VillageRiskScorer:
    """
    Calculate village-level erosion risk scores
    """
    
    def __init__(self, config: dict = None):
        self.config = config or {}
        
    def calculate_risk(
        self,
        village_id: int,
        village_name: str,
        village_location: Point,
        village_population: int,
        erosion_polygon: Polygon,
        erosion_probability: float,
        infrastructure_value: float = 0.5  # Normalized 0-1
    ) -> VillageRisk:
        """
        Calculate risk score for a village
        
        Risk Formula:
        Risk = (Erosion_Probability × 0.4) + 
               (Proximity_Score × 0.3) + 
               (Population_Density × 0.2) + 
               (Infrastructure_Value × 0.1)
        
        Args:
            village_id: Village ID
            village_name: Village name
            village_location: Village centroid (Point)
            village_population: Population count
            erosion_polygon: Predicted erosion zone
            erosion_probability: Probability of erosion (0-1)
            infrastructure_value: Normalized infrastructure value (0-1)
            
        Returns:
            VillageRisk object
        """
        # Calculate distance to erosion zone
        distance_m = village_location.distance(erosion_polygon) * 111320  # Approx degrees to meters
        
        # Proximity score (inverse distance, normalized)
        # 0m = 1.0, 2000m = 0.0
        max_distance = 2000  # meters
        proximity_score = max(0, 1 - (distance_m / max_distance))
        
        # Population density score (normalized)
        # Assume max population 10,000
        max_population = 10000
        population_score = min(1.0, village_population / max_population)
        
        # Calculate weighted risk score
        risk_score = (
            erosion_probability * 0.4 +
            proximity_score * 0.3 +
            population_score * 0.2 +
            infrastructure_value * 0.1
        )
        
        # Categorize risk
        risk_category = self._categorize_risk(risk_score, distance_m)
        
        # Estimate affected population
        # If within 500m, assume 100% affected
        # Linear decay to 0% at 2000m
        if distance_m < 500:
            affected_fraction = 1.0
        elif distance_m < 2000:
            affected_fraction = 1 - ((distance_m - 500) / 1500)
        else:
            affected_fraction = 0.0
        
        affected_population = int(village_population * affected_fraction)
        
        logger.info(f"Village {village_name}: Risk={risk_score:.2f} ({risk_category}), Distance={distance_m:.0f}m")
        
        return VillageRisk(
            village_id=village_id,
            village_name=village_name,
            location=village_location,
            risk_score=risk_score,
            risk_category=risk_category,
            distance_to_erosion_m=distance_m,
            affected_population=affected_population,
            metadata={
                'erosion_probability': erosion_probability,
                'proximity_score': proximity_score,
                'population_score': population_score,
                'infrastructure_value': infrastructure_value
            }
        )
    
    def _categorize_risk(self, risk_score: float, distance_m: float) -> str:
        """
        Categorize risk level
        
        Categories:
        - CRITICAL: High score and very close
        - HIGH: High score or close
        - MODERATE: Medium score
        - LOW: Low score
        """
        if risk_score > 0.8 and distance_m < 500:
            return 'CRITICAL'
        elif risk_score > 0.6:
            return 'HIGH'
        elif risk_score > 0.4:
            return 'MODERATE'
        else:
            return 'LOW'
    
    def calculate_batch_risk(
        self,
        villages: List[Dict],
        erosion_polygon: Polygon,
        erosion_probability: float
    ) -> List[VillageRisk]:
        """
        Calculate risk for multiple villages
        
        Args:
            villages: List of village dicts with keys:
                - id, name, location (Point), population, infrastructure_value
            erosion_polygon: Predicted erosion zone
            erosion_probability: Erosion probability
            
        Returns:
            List of VillageRisk objects
        """
        logger.info(f"Calculating risk for {len(villages)} villages")
        
        risks = []
        
        for village in villages:
            risk = self.calculate_risk(
                village_id=village['id'],
                village_name=village['name'],
                village_location=village['location'],
                village_population=village['population'],
                erosion_polygon=erosion_polygon,
                erosion_probability=erosion_probability,
                infrastructure_value=village.get('infrastructure_value', 0.5)
            )
            risks.append(risk)
        
        # Sort by risk score (highest first)
        risks = sorted(risks, key=lambda r: r.risk_score, reverse=True)
        
        return risks


# Example usage
if __name__ == '__main__':
    from shapely.geometry import Point, Polygon
    
    # Mock erosion zone
    erosion_polygon = Polygon([
        (78.40, 30.40),
        (78.42, 30.40),
        (78.42, 30.42),
        (78.40, 30.42)
    ])
    
    # Mock villages
    villages = [
        {
            'id': 1,
            'name': 'Village A',
            'location': Point(78.41, 30.41),  # Inside erosion zone
            'population': 5000,
            'infrastructure_value': 0.7
        },
        {
            'id': 2,
            'name': 'Village B',
            'location': Point(78.43, 30.43),  # 1km away
            'population': 3000,
            'infrastructure_value': 0.5
        },
        {
            'id': 3,
            'name': 'Village C',
            'location': Point(78.45, 30.45),  # 3km away
            'population': 2000,
            'infrastructure_value': 0.3
        }
    ]
    
    scorer = VillageRiskScorer()
    risks = scorer.calculate_batch_risk(
        villages,
        erosion_polygon,
        erosion_probability=0.75
    )
    
    print("\nVillage Risk Assessment:")
    for risk in risks:
        print(f"  {risk.village_name}: {risk.risk_category} (score={risk.risk_score:.2f}, distance={risk.distance_to_erosion_m:.0f}m)")
