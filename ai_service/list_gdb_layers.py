import fiona
import os

gdb_path = r"C:\Users\vines\Raksh\Tehri Garhwal\53J8SW\53J8SW.gdb"

try:
    if not os.path.exists(gdb_path):
        print(f"GDB path not found: {gdb_path}")
    else:
        layers = fiona.listlayers(gdb_path)
        print("Layers in GDB:")
        for layer in layers:
            print(layer)
except Exception as e:
    print(f"Error listing layers: {e}")
