"""
Village Evacuation Route Optimizer
Uses A* algorithm with flood depth and bridge safety penalties

Design:
- Graph-based road network
- Custom cost function with safety constraints
- Optimal route selection
- Resource allocation planning
"""

import numpy as np
import heapq
from typing import List, Tuple, Dict, Optional
import logging
from dataclasses import dataclass
from shapely.geometry import Point, LineString

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@dataclass
class RouteNode:
    """Node in road network"""
    id: int
    location: Point
    elevation_m: float
    node_type: str  # 'intersection', 'village', 'safe_zone'


@dataclass
class RouteEdge:
    """Edge (road segment) in network"""
    from_node: int
    to_node: int
    length_km: float
    road_type: str  # 'highway', 'rural', 'dirt'
    flood_depth_m: float
    bridge_safety_score: float  # 0-1
    elevation_change_m: float


@dataclass
class EvacuationRoute:
    """Optimized evacuation route"""
    path: List[Point]
    node_ids: List[int]
    total_distance_km: float
    estimated_time_hours: float
    safety_score: float
    waypoints: List[Dict]
    warnings: List[str]


class RouteOptimizer:
    """
    A* pathfinding with custom cost function for evacuation routing
    """
    
    def __init__(self, config: dict = None):
        self.config = config or {}
        self.nodes: Dict[int, RouteNode] = {}
        self.edges: List[RouteEdge] = []
        self.graph: Dict[int, List[RouteEdge]] = {}
        
    def build_graph(self, nodes: List[RouteNode], edges: List[RouteEdge]):
        """
        Build graph from nodes and edges
        
        Args:
            nodes: List of RouteNode objects
            edges: List of RouteEdge objects
        """
        logger.info(f"Building graph with {len(nodes)} nodes and {len(edges)} edges")
        
        # Store nodes
        for node in nodes:
            self.nodes[node.id] = node
        
        # Build adjacency list
        self.graph = {node.id: [] for node in nodes}
        
        for edge in edges:
            self.graph[edge.from_node].append(edge)
            # Add reverse edge for bidirectional roads
            reverse_edge = RouteEdge(
                from_node=edge.to_node,
                to_node=edge.from_node,
                length_km=edge.length_km,
                road_type=edge.road_type,
                flood_depth_m=edge.flood_depth_m,
                bridge_safety_score=edge.bridge_safety_score,
                elevation_change_m=-edge.elevation_change_m
            )
            self.graph[edge.to_node].append(reverse_edge)
        
        self.edges = edges
        
        logger.info("Graph built successfully")
    
    def find_optimal_route(
        self,
        start_node_id: int,
        end_node_id: int,
        constraints: Dict = None
    ) -> Optional[EvacuationRoute]:
        """
        Find optimal evacuation route using A* algorithm
        
        Args:
            start_node_id: Starting node (village)
            end_node_id: Destination node (safe zone)
            constraints: Optional constraints dict with:
                - max_flood_depth_m: Maximum acceptable flood depth
                - min_bridge_safety: Minimum bridge safety score
                - avoid_night_travel: Boolean
                
        Returns:
            EvacuationRoute object or None if no route found
        """
        logger.info(f"Finding route from node {start_node_id} to {end_node_id}")
        
        constraints = constraints or {}
        max_flood = constraints.get('max_flood_depth_m', 0.5)
        min_bridge = constraints.get('min_bridge_safety', 0.6)
        
        # A* algorithm
        # Priority queue: (f_score, node_id)
        open_set = [(0, start_node_id)]
        
        # Track best path
        came_from = {}
        g_score = {node_id: float('inf') for node_id in self.nodes}
        g_score[start_node_id] = 0
        
        f_score = {node_id: float('inf') for node_id in self.nodes}
        f_score[start_node_id] = self._heuristic(start_node_id, end_node_id)
        
        while open_set:
            current_f, current = heapq.heappop(open_set)
            
            if current == end_node_id:
                # Reconstruct path
                return self._reconstruct_path(came_from, current, g_score[current])
            
            # Explore neighbors
            for edge in self.graph.get(current, []):
                neighbor = edge.to_node
                
                # Check constraints
                if edge.flood_depth_m > max_flood:
                    continue  # Skip flooded roads
                
                if edge.bridge_safety_score < min_bridge:
                    continue  # Skip unsafe bridges
                
                # Calculate cost
                tentative_g = g_score[current] + self._edge_cost(edge)
                
                if tentative_g < g_score[neighbor]:
                    came_from[neighbor] = (current, edge)
                    g_score[neighbor] = tentative_g
                    f_score[neighbor] = tentative_g + self._heuristic(neighbor, end_node_id)
                    
                    heapq.heappush(open_set, (f_score[neighbor], neighbor))
        
        logger.warning("No route found")
        return None
    
    def _edge_cost(self, edge: RouteEdge) -> float:
        """
        Calculate edge cost with penalties
        
        Cost = base_time × flood_penalty × bridge_penalty × elevation_penalty
        """
        # Base time (hours) = distance / speed
        speed_kmh = {
            'highway': 60,
            'rural': 40,
            'dirt': 20
        }.get(edge.road_type, 30)
        
        base_time = edge.length_km / speed_kmh
        
        # Flood penalty (exponential)
        flood_penalty = 1 + (edge.flood_depth_m / 0.5) ** 2
        
        # Bridge penalty (inverse safety)
        bridge_penalty = 1 / (edge.bridge_safety_score + 0.1)
        
        # Elevation penalty
        elevation_gain = max(0, edge.elevation_change_m)
        elevation_penalty = 1 + (elevation_gain / 100)
        
        total_cost = base_time * flood_penalty * bridge_penalty * elevation_penalty
        
        return total_cost
    
    def _heuristic(self, node_id: int, goal_id: int) -> float:
        """
        A* heuristic: Euclidean distance / average speed
        
        Must be admissible (never overestimate)
        """
        node = self.nodes[node_id]
        goal = self.nodes[goal_id]
        
        # Euclidean distance (approximate km)
        distance = node.location.distance(goal.location) * 111  # degrees to km
        
        # Optimistic time (assuming highway speed)
        optimistic_time = distance / 60  # hours
        
        return optimistic_time
    
    def _reconstruct_path(
        self,
        came_from: Dict,
        current: int,
        total_cost: float
    ) -> EvacuationRoute:
        """Reconstruct path from A* result"""
        
        path_nodes = [current]
        path_edges = []
        
        while current in came_from:
            prev, edge = came_from[current]
            path_nodes.append(prev)
            path_edges.append(edge)
            current = prev
        
        path_nodes.reverse()
        path_edges.reverse()
        
        # Build route object
        path_points = [self.nodes[nid].location for nid in path_nodes]
        
        total_distance = sum(e.length_km for e in path_edges)
        estimated_time = total_cost  # Cost is in hours
        
        # Calculate safety score
        avg_flood = np.mean([e.flood_depth_m for e in path_edges]) if path_edges else 0
        avg_bridge = np.mean([e.bridge_safety_score for e in path_edges]) if path_edges else 1
        safety_score = (1 - avg_flood) * avg_bridge
        
        # Waypoints
        waypoints = []
        for i, (node_id, edge) in enumerate(zip(path_nodes[:-1], path_edges)):
            node = self.nodes[node_id]
            waypoints.append({
                'sequence': i + 1,
                'location': {'lon': node.location.x, 'lat': node.location.y},
                'road_type': edge.road_type,
                'flood_depth_m': edge.flood_depth_m,
                'bridge_safety': edge.bridge_safety_score
            })
        
        # Warnings
        warnings = []
        if avg_flood > 0.3:
            warnings.append(f"High flood levels on route (avg {avg_flood:.2f}m)")
        if avg_bridge < 0.7:
            warnings.append(f"Some bridges have low safety scores (avg {avg_bridge:.2f})")
        
        return EvacuationRoute(
            path=path_points,
            node_ids=path_nodes,
            total_distance_km=total_distance,
            estimated_time_hours=estimated_time,
            safety_score=safety_score,
            waypoints=waypoints,
            warnings=warnings
        )


# Example usage
if __name__ == '__main__':
    # Mock graph
    nodes = [
        RouteNode(1, Point(78.40, 30.40), 500, 'village'),
        RouteNode(2, Point(78.41, 30.41), 510, 'intersection'),
        RouteNode(3, Point(78.42, 30.42), 520, 'intersection'),
        RouteNode(4, Point(78.43, 30.43), 530, 'safe_zone')
    ]
    
    edges = [
        RouteEdge(1, 2, 1.5, 'rural', 0.2, 0.8, 10),
        RouteEdge(2, 3, 1.5, 'highway', 0.1, 0.9, 10),
        RouteEdge(3, 4, 1.5, 'rural', 0.3, 0.7, 10)
    ]
    
    optimizer = RouteOptimizer()
    optimizer.build_graph(nodes, edges)
    
    route = optimizer.find_optimal_route(1, 4)
    
    if route:
        print(f"Route found: {len(route.node_ids)} nodes")
        print(f"Distance: {route.total_distance_km:.1f} km")
        print(f"Time: {route.estimated_time_hours:.1f} hours")
        print(f"Safety: {route.safety_score:.2f}")
