
import rasterio

dem_path = "Tehri Garhwal/53J8SW/ORTHO/NMCG_01_01/NMCG_2463330.tif"

try:
    with rasterio.open(dem_path) as src:
        print(f"CRS: {src.crs}")
        print(f"Bounds: {src.bounds}")
        print(f"Transform: {src.transform}")
except Exception as e:
    print(f"Error: {e}")
