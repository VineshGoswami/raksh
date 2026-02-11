import requests
import json
import sys
import time

def check_endpoint(url, name):
    print(f"Checking {name} at {url}...")
    try:
        response = requests.get(url, timeout=5)
        print(f"Status: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Success. Engines found: {len(data)}")
            # print(json.dumps(data[0], indent=2)) # Print first engine for debug
            return True
        else:
            print(f"❌ Failed with status {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Error: {e}")
        return False

# 1. Check AI Service directly
ai_ok = check_endpoint("http://localhost:8000/engines/status", "AI Service")

# 2. Check Backend Proxy
backend_ok = check_endpoint("http://localhost:5000/api/dashboard/engines/status", "Backend Proxy")

if ai_ok and backend_ok:
    print("\n✅ All Engine Endpoints Verified!")
    sys.exit(0)
else:
    print("\n❌ Verification Failed")
    sys.exit(1)
