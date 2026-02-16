"""
SDRF Resource Allocator
Calculates required resources for evacuation operations

Resources:
- Vehicles (trucks, ambulances, boats)
- Personnel (SDRF, medical, support)
- Equipment (life jackets, medical kits, food)
- Staging locations
"""

import numpy as np
from typing import Dict, List
import logging
from dataclasses import dataclass

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@dataclass
class ResourcePlan:
    """Resource allocation plan"""
    total_people: int
    required_vehicles: Dict[str, int]
    personnel_needed: int
    equipment: Dict[str, int]
    staging_location: Dict
    estimated_duration_hours: float
    timeline: List[Dict]


class ResourceAllocator:
    """
    Calculate SDRF resource requirements for evacuation
    """
    
    def __init__(self, config: dict = None):
        self.config = config or {}
        
        # Standard capacities
        self.vehicle_capacity = {
            'truck': 50,  # people per truck
            'ambulance': 4,  # patients per ambulance
            'boat': 20  # people per boat
        }
        
        # Personnel ratios
        self.personnel_ratio = 0.02  # 2% of evacuees (1 per 50 people)
        
    def calculate_resources(
        self,
        household_count: int,
        avg_household_size: float = 5.0,
        route_distance_km: float = 15.0,
        flood_severity: str = 'moderate',
        special_needs_percent: float = 0.1
    ) -> ResourcePlan:
        """
        Calculate required resources
        
        Args:
            household_count: Number of households to evacuate
            avg_household_size: Average people per household
            route_distance_km: Evacuation route distance
            flood_severity: 'low', 'moderate', 'high'
            special_needs_percent: % requiring medical assistance
            
        Returns:
            ResourcePlan object
        """
        logger.info(f"Calculating resources for {household_count} households")
        
        total_people = int(household_count * avg_household_size)
        special_needs = int(total_people * special_needs_percent)
        
        # Calculate vehicles
        vehicles = self._calculate_vehicles(
            total_people,
            special_needs,
            flood_severity
        )
        
        # Calculate personnel
        personnel = self._calculate_personnel(total_people, flood_severity)
        
        # Calculate equipment
        equipment = self._calculate_equipment(total_people, flood_severity)
        
        # Estimate duration
        duration = self._estimate_duration(
            total_people,
            route_distance_km,
            vehicles['truck']
        )
        
        # Generate timeline
        timeline = self._generate_timeline(duration)
        
        # Suggest staging location (midpoint of route)
        staging_location = {
            'type': 'staging_point',
            'description': 'Midpoint along evacuation route',
            'facilities': ['medical tent', 'water station', 'communication hub']
        }
        
        return ResourcePlan(
            total_people=total_people,
            required_vehicles=vehicles,
            personnel_needed=personnel,
            equipment=equipment,
            staging_location=staging_location,
            estimated_duration_hours=duration,
            timeline=timeline
        )
    
    def _calculate_vehicles(
        self,
        total_people: int,
        special_needs: int,
        flood_severity: str
    ) -> Dict[str, int]:
        """Calculate vehicle requirements"""
        
        # Ambulances for special needs
        ambulances = int(np.ceil(special_needs / self.vehicle_capacity['ambulance']))
        
        # Boats if high flood severity
        boats = 0
        if flood_severity == 'high':
            boats = int(np.ceil(total_people * 0.3 / self.vehicle_capacity['boat']))
        
        # Trucks for remaining people
        remaining = total_people - special_needs - (boats * self.vehicle_capacity['boat'])
        trucks = int(np.ceil(remaining / self.vehicle_capacity['truck']))
        
        return {
            'trucks': trucks,
            'ambulances': ambulances,
            'boats': boats
        }
    
    def _calculate_personnel(self, total_people: int, flood_severity: str) -> int:
        """Calculate personnel requirements"""
        
        base_personnel = int(total_people * self.personnel_ratio)
        
        # Increase for high severity
        if flood_severity == 'high':
            base_personnel = int(base_personnel * 1.5)
        
        return max(base_personnel, 10)  # Minimum 10 personnel
    
    def _calculate_equipment(
        self,
        total_people: int,
        flood_severity: str
    ) -> Dict[str, int]:
        """Calculate equipment requirements"""
        
        equipment = {
            'life_jackets': total_people,  # One per person
            'medical_kits': int(total_people / 50),  # One per 50 people
            'food_packets': int(total_people * 2),  # 2 meals per person
            'water_bottles': int(total_people * 3),  # 3 liters per person
            'blankets': total_people,
            'flashlights': int(total_people / 10),
            'radios': int(total_people / 100)
        }
        
        # Additional for high severity
        if flood_severity == 'high':
            equipment['rescue_ropes'] = 50
            equipment['inflatable_rafts'] = 10
        
        return equipment
    
    def _estimate_duration(
        self,
        total_people: int,
        route_distance_km: float,
        num_trucks: int
    ) -> float:
        """
        Estimate evacuation duration
        
        Factors:
        - Assembly time
        - Loading time
        - Travel time (round trips)
        - Unloading time
        """
        # Assembly time (1 hour)
        assembly_time = 1.0
        
        # Loading time (5 min per person)
        loading_time = (total_people * 5) / 60  # hours
        
        # Travel time (assume 30 km/h average)
        one_way_time = route_distance_km / 30
        
        # Number of trips needed
        people_per_trip = num_trucks * self.vehicle_capacity['truck']
        num_trips = int(np.ceil(total_people / people_per_trip))
        
        # Total travel time (round trips)
        travel_time = num_trips * (one_way_time * 2)
        
        # Unloading time (3 min per person)
        unloading_time = (total_people * 3) / 60
        
        total_duration = assembly_time + loading_time + travel_time + unloading_time
        
        return total_duration
    
    def _generate_timeline(self, total_duration: float) -> List[Dict]:
        """Generate evacuation timeline"""
        
        timeline = [
            {
                'phase': 'Preparation',
                'start_hour': 0,
                'duration_hours': 0.5,
                'activities': ['Alert villagers', 'Assemble at collection point', 'SDRF deployment']
            },
            {
                'phase': 'Loading',
                'start_hour': 0.5,
                'duration_hours': total_duration * 0.2,
                'activities': ['Board vehicles', 'Medical screening', 'Headcount']
            },
            {
                'phase': 'Transport',
                'start_hour': 0.5 + total_duration * 0.2,
                'duration_hours': total_duration * 0.6,
                'activities': ['Travel to safe zone', 'Monitor route conditions', 'Communication updates']
            },
            {
                'phase': 'Arrival',
                'start_hour': 0.5 + total_duration * 0.8,
                'duration_hours': total_duration * 0.2,
                'activities': ['Unload', 'Register evacuees', 'Provide relief supplies']
            }
        ]
        
        return timeline


# Example usage
if __name__ == '__main__':
    allocator = ResourceAllocator()
    
    plan = allocator.calculate_resources(
        household_count=500,
        avg_household_size=5.0,
        route_distance_km=15.0,
        flood_severity='moderate'
    )
    
    print(f"Total people: {plan.total_people}")
    print(f"Vehicles: {plan.required_vehicles}")
    print(f"Personnel: {plan.personnel_needed}")
    print(f"Duration: {plan.estimated_duration_hours:.1f} hours")
