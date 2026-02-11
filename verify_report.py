import requests
import json
import sys

# Use absolute path for python executable if needed, but here we run with the correct interpreter
url = "http://localhost:5000/api/dashboard/generate-report"
payload = {
    "type": "pdf"
}
headers = {
    "Content-Type": "application/json"
}

try:
    response = requests.post(url, json=payload, headers=headers)
    print(f"Status Code: {response.status_code}")
    print("Response JSON:")
    print(json.dumps(response.json(), indent=2))
    
    if response.status_code == 200 and response.json().get('success'):
        print("\n✅ Verification SUCCESS")
    else:
        print("\n❌ Verification FAILED")
        sys.exit(1)
        
except Exception as e:
    print(f"Error: {e}")
    sys.exit(1)
