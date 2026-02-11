import os
import json
import numpy as np
import rasterio
from rasterio.features import shapes
from rasterio.warp import transform_geom, calculate_default_transform, reproject, Resampling
from shapely.geometry import shape, Polygon, MultiPolygon, box
from shapely.ops import nearest_points
import geopandas as gpd
import psycopg2
from psycopg2.extras import execute_values
from dotenv import load_dotenv
from pysheds.grid import Grid
import fiona

load_dotenv()

# Fix for PROJ/GDAL if needed
# os.environ['PROJ_LIB'] = ... 

class FloodGridGenerator:
    def __init__(self, db_config=None):
        self.db_config = db_config or {
            "dbname": "postgres",
            "user": "postgres",
            "password": "Vinesh",
            "host": "localhost",
            "port": "5433"
        }
        self.target_resolution = 30 # meters

    def get_db_connection(self):
        return psycopg2.connect(**self.db_config)

    def load_vector_layers(self, gdb_path, boundary_layer, river_layer):
        """
        Loads boundary and river layers from GDB, ensuring they are in EPSG:4326.
        """
        print(f"Loading vectors from {gdb_path}...")
        try:
            # List layers (debug)
            # print(fiona.listlayers(gdb_path))

            gdf_boundary = gpd.read_file(gdb_path, layer=boundary_layer)
            gdf_river = gpd.read_file(gdb_path, layer=river_layer)

            # Reproject to 4326 if needed
            if gdf_boundary.crs != "EPSG:4326":
                gdf_boundary = gdf_boundary.to_crs("EPSG:4326")
            if gdf_river.crs != "EPSG:4326":
                gdf_river = gdf_river.to_crs("EPSG:4326")

            print(f"Loaded {len(gdf_boundary)} boundary features and {len(gdf_river)} river features.")
            return gdf_boundary, gdf_river
        except Exception as e:
            print(f"Error loading vectors: {e}")
            return None, None

    def process_dem(self, dem_path, gdb_path=None):
        print(f"Processing DEM: {dem_path}")
        
        # Load GDB Data
        gdf_boundary, gdf_river = None, None
        if gdb_path:
             # Assuming layer names based on previous findings, adjust if needed
            gdf_boundary, gdf_river = self.load_vector_layers(
                gdb_path, 
                boundary_layer="PLANNING_BOUNDARY", 
                river_layer="RIVER_POLYGON"
            )

        with rasterio.open(dem_path) as src:
            # 1. Downsample/Resample DEM
            scale_factor = src.res[0] / self.target_resolution
            new_height = int(src.height * scale_factor)
            new_width = int(src.width * scale_factor)
            
            print(f"Resampling to {new_width}x{new_height} ({self.target_resolution}m resolution)")
            
            elevation = src.read(
                1,
                out_shape=(new_height, new_width),
                resampling=Resampling.bilinear
            )
            
            transform = src.transform * src.transform.scale(
                (src.width / new_width),
                (src.height / new_height)
            )
            
            # Save resampled DEM temporarily for PySheds
            temp_dem = "temp_dem.tif"
            with rasterio.open(
                temp_dem, 'w',
                driver='GTiff',
                height=new_height,
                width=new_width,
                count=1,
                dtype=elevation.dtype,
                crs=src.crs,
                transform=transform,
            ) as dst:
                dst.write(elevation, 1)

            # 2. Hydrological Analysis with PySheds
            print("Running hydrological analysis...")
            grid = Grid.from_raster(temp_dem)
            dem = grid.read_raster(temp_dem)
            
            # Fill pits
            pit_filled_dem = grid.fill_pits(dem)
            
            # Flow Direction (D8)
            # PySheds d8: N(64), NE(128), E(1), SE(2), S(4), SW(8), W(16), NW(32)
            fdir = grid.flowdir(pit_filled_dem)
            
            # Flow Accumulation
            acc = grid.accumulation(fdir)
            
            # Slope and Aspect (Simple gradient)
            dy, dx = np.gradient(elevation, self.target_resolution)
            slope_rad = np.arctan(np.sqrt(dx**2 + dy**2))
            slope_deg = np.degrees(slope_rad)
            
            aspect_rad = np.arctan2(-dx, dy) # Standard aspect calc
            aspect_deg = np.degrees(aspect_rad)
            aspect_deg = (aspect_deg + 360) % 360

            # 3. Vectorize and Calculate Attributes
            rows = []
            nodata = src.nodata
            
            # Prepare River Index for Distance Calculation (if rivers exist)
            river_geom_union = gdf_river.geometry.unary_union if gdf_river is not None else None
            
            print("Generating grid cells...")
            cnt = 0
            
            # Iterate using window or blocks for memory efficiency in prod
            # Here simple loop for prototype
            for r in range(0, new_height, 1): # Step 1 to take every cell
                for c in range(0, new_width, 1):
                    elev_val = float(elevation[r, c])
                    if elev_val == nodata or elev_val < -9999:
                        continue
                    
                    slope_val = float(slope_deg[r, c])
                    aspect_val = float(aspect_deg[r, c])

                    
                    # Geometry
                    x1, y1 = rasterio.transform.xy(transform, r, c, offset='ul')
                    x2, y2 = rasterio.transform.xy(transform, r+1, c+1, offset='ul')
                    
                    poly = Polygon([
                        (x1, y1), (x2, y1), (x2, y2), (x1, y2), (x1, y1)
                    ])
                    
                    # WKT for DB
                    # Need to reproject to 4326 for DB storage?
                    # Ideally, store in 4326.
                    
                    # Quick Reproject of the single polygon
                    if src.crs != 'EPSG:4326':
                        gdf_cell = gpd.GeoDataFrame({'geometry': [poly]}, crs=src.crs)
                        gdf_cell = gdf_cell.to_crs('EPSG:4326')
                        wkt = gdf_cell.geometry[0].wkt
                        centroid_wgs = gdf_cell.geometry[0].centroid
                    else:
                        wkt = poly.wkt
                        centroid_wgs = poly.centroid

                    # Attributes
                    acc_val = float(acc[r, c])
                    fdir_val = int(fdir[r, c])
                    
                    # Distance to River
                    dist_val = 0.0
                    is_river_val = False
                    
                    if river_geom_union:
                        # Reproject centroid to river CRS if needed, but we reprojected rivers to 4326
                        # so centroid_wgs is fine
                        dist_val = centroid_wgs.distance(river_geom_union) * 111000 # Deg -> Meters approx
                        if dist_val < self.target_resolution:
                            is_river_val = True
                            dist_val = 0

                    
                    # Runoff Coefficient (Proxy based on slope/accumulation)
                    # Simplified: Higher accumulation + low slope = High potential
                    runoff = min(1.0, acc_val / 1000.0)

                    rows.append((wkt, elev_val, slope_val, aspect_val, fdir_val, acc_val, runoff, is_river_val, dist_val))
                    
                    if len(rows) >= 5000:
                        self.batch_insert(rows)
                        rows = []
                        print(f"Processed {cnt} cells...")
                    
                    cnt += 1

            if rows:
                self.batch_insert(rows)
            
            # Cleanup
            if os.path.exists(temp_dem):
                os.remove(temp_dem)
                
            print("Processing Complete.")

    def process_directory(self, root_dir, gdb_path=None):
        print(f"Scanning directory: {root_dir}")
        dem_files = []
        for root, dirs, files in os.walk(root_dir):
            for file in files:
                if file.lower().endswith('.tif') and 'dem' in root.lower():
                    dem_files.append(os.path.join(root, file))
        
        print(f"Found {len(dem_files)} DEM files to process.")
        
        for i, dem_path in enumerate(dem_files):
            print(f"--- Processing File {i+1}/{len(dem_files)}: {dem_path} ---")
            self.process_dem(dem_path, gdb_path)

    def batch_insert(self, rows):
        conn = self.get_db_connection()
        cursor = conn.cursor()
        try:
            execute_values(
                cursor, 
                """
                INSERT INTO flood_grid_cells 
                (geom, elevation, slope, aspect, flow_dir, accumulation, runoff_coeff, is_river, distance_to_river)
                VALUES %s
                """, 
                rows,
                template="(ST_GeomFromText(%s, 4326), %s, %s, %s, %s, %s, %s, %s, %s)"
            )
            conn.commit()
        except Exception as e:
            print(f"Error inserting batch: {e}")
            conn.rollback()
        finally:
            cursor.close()
            conn.close()

    def get_cells_in_bounds(self, min_lon, min_lat, max_lon, max_lat, limit=5000):
        try:
            conn = self.get_db_connection()
            cursor = conn.cursor()
            
            # Query with spatial intersect
            # print(f"Querying bounds: {min_lon}, {min_lat}, {max_lon}, {max_lat}")
            query = """
                SELECT 
                    id, 
                    ST_AsGeoJSON(geom)::json, 
                    elevation, 
                    slope, 
                    flow_dir,
                    accumulation,
                    runoff_coeff,
                    is_river,
                    distance_to_river
                FROM flood_grid_cells
                WHERE geom && ST_MakeEnvelope(%s, %s, %s, %s, 4326)
                LIMIT %s
            """
            
            cursor.execute(query, (min_lon, min_lat, max_lon, max_lat, limit))
            results = []
            
            for row in cursor.fetchall():
                # row structure: 0:id, 1:geom, 2:elev, 3:slope, 4:fdir, 5:acc, 6:runoff, 7:is_river, 8:dist
                feature = {
                    "type": "Feature",
                    "geometry": row[1],
                    "properties": {
                        "id": row[0],
                        "elevation": row[2],
                        "slope": row[3],
                        "flow_dir": row[4],
                        "accumulation": row[5],
                        "runoff_coeff": row[6],
                        "is_river": row[7],
                        "distance_to_river": row[8]
                    }
                }
                results.append(feature)
                
            cursor.close()
            conn.close()
            
            return {
                "type": "FeatureCollection",
                "features": results
            }
            
        except Exception as e:
            print(f"Error fetching grid: {e}")
            return {"type": "FeatureCollection", "features": [], "error": str(e)}

if __name__ == "__main__":
    generator = FloodGridGenerator()
    
    # Root Directory for Tehri Garhwal
    project_root = os.path.join(os.getcwd(), "..") 
    tehri_root = os.path.join(project_root, "Tehri Garhwal")
    gdb_file = os.path.join(tehri_root, "53J8SW", "53J8SW.gdb") # Using one GDB for now? 
    # Note: Vector data might be split across GDBs too. 
    # For now, let's try to load the main GDB we found.

    # Fix gdb path if it doesn't exist
    if not os.path.exists(gdb_file):
        # limit search to just finding *a* gdb?
        pass

    if os.path.exists(tehri_root):
        generator.process_directory(tehri_root, gdb_file if os.path.exists(gdb_file) else None)
    else:
        print(f"District root directory not found at {tehri_root}")

