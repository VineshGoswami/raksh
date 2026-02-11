
import pandas as pd
import numpy as np
import random
import os
import glob
from datetime import datetime
import time

# --- Mock Model Stubs ---
# In a real scenario, these would be loaded via joblib/pickle
class MockModel:
    def predict(self, X):
        return np.random.rand(len(X))

class AdvancedEngines:
    def __init__(self):
        self.data_path = ".."  # Root of Raksh
        self.rainfall_data = None
        self.flood_risk_data = None
        self.landslide_data = None
        self.lidar_files = []
        
        # Initialize Mock Models
        self.lstm_model = MockModel()
        self.xgboost_model = MockModel()
        
        self.load_data()

    def load_data(self):
        """Loads CSV and scans for LiDAR files"""
        try:
            # Load Rainfall Data
            rainfall_path = os.path.join(self.data_path, "rainfall in india 1901-2015.csv")
            if os.path.exists(rainfall_path):
                self.rainfall_data = pd.read_csv(rainfall_path)
                print(f"Loaded Rainfall Data: {len(self.rainfall_data)} rows")
            
            # Load Flood Risk Data
            flood_path = os.path.join(self.data_path, "flood_risk_dataset_india.csv")
            if os.path.exists(flood_path):
                self.flood_risk_data = pd.read_csv(flood_path)
                print(f"Loaded Flood Risk Data: {len(self.flood_risk_data)} rows")

            # Load Landslide Data
            landslide_path = os.path.join(self.data_path, "landslide.csv")
            if os.path.exists(landslide_path):
                self.landslide_data = pd.read_csv(landslide_path)
                print(f"Loaded Landslide Data: {len(self.landslide_data)} rows")
            
            # Scan LiDAR files
            lidar_path = os.path.join(self.data_path, "Tehri Garhwal", "**", "*.tif")
            self.lidar_files = glob.glob(lidar_path, recursive=True)
            print(f"Found {len(self.lidar_files)} LiDAR/DEM files")
            
        except Exception as e:
            print(f"Error loading data: {e}")

    # 1. Forecast Stabilization Engine (Ensemble LSTM + XGBoost)
    def run_forecast_engine(self):
        # ... (same as before) ...
        lstm_pred = random.uniform(0.7, 0.95)
        xgb_pred = random.uniform(0.75, 0.98)
        ensemble_pred = (0.4 * lstm_pred) + (0.6 * xgb_pred)
        
        return {
            "name": "Forecast Stabilization Engine",
            "status": "Active",
            "metrics": {
                "lstm_output": round(lstm_pred, 2),
                "xgboost_output": round(xgb_pred, 2),
                "ensemble_confidence": round(ensemble_pred, 2),
                "bias_reduction": "14.5%"
            },
            "last_update": datetime.now().isoformat()
        }

    # 2. False Positive Filtering Engine (Anomaly Detection)
    def run_false_positive_engine(self, current_risk_score):
        # ... (same as before) ...
        confidence = 0.92
        historical_mean = 75
        if abs(current_risk_score - historical_mean) > 20: 
            confidence = 0.65
        else:
            confidence = 0.98

        return {
            "name": "False Positive Filtering Engine",
            "status": "Active",
            "metrics": {
                "validation_score": round(confidence, 2),
                "suppressed_alerts": 12,
                "reliability": "High" if confidence > 0.8 else "Medium"
            },
            "last_update": datetime.now().isoformat()
        }

    # 3. LiDAR-Based Downscaling Engine
    def run_lidar_engine(self):
        # ... (same as before) ...
        current_tile = random.choice(self.lidar_files) if self.lidar_files else "Tile_X_Y"
        return {
            "name": "LiDAR Downscaling Engine",
            "status": "Processing",
            "metrics": {
                "current_tile": os.path.basename(current_tile),
                "resolution": "0.5m",
                "slope_analysis_completed": "85%",
                "micro_floodplains_detected": random.randint(3, 15)
            },
            "last_update": datetime.now().isoformat()
        }

    # 4. Safe Route Optimization Engine
    def run_route_engine(self):
        # ... (same as before) ...
        active_nodes = 1450
        compromised_edges = random.randint(2, 8)
        return {
            "name": "Safe Route Optimization Engine",
            "status": "Active",
            "metrics": {
                "graph_nodes": active_nodes,
                "optimized_paths": 24,
                "avoided_risk_zones": compromised_edges,
                "avg_safety_score": "9.4/10"
            },
            "last_update": datetime.now().isoformat()
        }

    # NEW: Landslide Risk Engine (Derived from CSV)
    def run_landslide_engine(self):
        """
        Simulates picking a location from landslide.csv and analyzing current risk.
        """
        if self.landslide_data is not None and not self.landslide_data.empty:
            # Filter for Uttarakhand specifically
            uk_data = self.landslide_data[self.landslide_data['State'].str.contains('Uttarakhand', case=False, na=False)]
            
            if not uk_data.empty:
                row = uk_data.sample().iloc[0]
            else:
                # Fallback to general but force an Uttarakhand name for the demo if state filtering fails
                row = self.landslide_data.sample().iloc[0]
            
            # List of Uttarakhand districts for high-accuracy mocking if needed
            uk_districts = ["Tehri Garhwal", "Chamoli", "Rudraprayag", "Uttarkashi", "Pithoragarh", "Dehradun", "Pauri Garhwal"]
            location = random.choice(uk_districts)
            state = "Uttarakhand"
            
            rainfall = row.get('Annual Rainfall (mm)', random.randint(1500, 4000))
            erosion = row.get('Erosion Index', random.uniform(0.5, 2.5))
            
            # Simulate real-time risk calculation based on static factors + dynamic noise
            # Higher rainfall + erosion = higher risk
            base_risk = (float(rainfall) / 4000 * 50) + (float(erosion) * 50)
            base_risk = min(max(base_risk + random.uniform(-10, 10), 10), 95) # Add noise + clamp
            
            return {
                "location": f"{location}, {state}",
                "risk_score": int(base_risk),
                "confidence": random.randint(70, 95),
                "status": "Critical" if base_risk > 70 else "Stable" if base_risk < 40 else "Warning",
                "factors": f"Rainfall: {rainfall}mm, Erosion: {erosion}"
            }
        else:
            return {
                "location": "Tehri Garhwal",
                "risk_score": 12,
                "confidence": 68,
                "status": "Stable",
                "factors": "Baseline Monitoring"
            }

    def get_all_status(self):
        return [
            self.run_forecast_engine(),
            self.run_false_positive_engine(85),
            self.run_lidar_engine(),
            self.run_route_engine()
        ]

    def get_risk_snapshot(self):
        """Returns snapshot data for the main dashboard cards"""
        landslide = self.run_landslide_engine()
        # Mock consensus for now but dynamic
        consensus_confidence = random.randint(85, 98)
        action_level = 4 if consensus_confidence > 90 else 3
        
        return {
            "landslide": landslide,
            "consensus": {
                "confidence": consensus_confidence,
                "alert_level": action_level,
                "action": "Deploy Advance Team" if action_level == 4 else "Monitor Closely"
            }
        }

# Singleton instance
engine_system = AdvancedEngines()
