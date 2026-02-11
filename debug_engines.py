import requests
import json

def debug_endpoint(url, name):
    print(f"--- Checking {name} ---")
    try:
        response = requests.get(url, timeout=5)
        print(f"Status: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            print(f"Item Count: {len(data)}")
            print(json.dumps(data, indent=2))
        else:
            print("Request failed")
    except Exception as e:
        print(f"Error: {e}")

debug_endpoint("http://localhost:8000/engines/status", "AI Service (Direct)")
debug_endpoint("http://localhost:5000/api/dashboard/engines/status", "Node Backend (Proxy)")
