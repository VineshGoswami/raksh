import requests
import json

url = "http://localhost:5000/api/dashboard/broadcast-alert"
payload = {
    "level": "CRITICAL",
    "message": "Test Alert from Python Script"
}
headers = {
    "Content-Type": "application/json"
}

try:
    response = requests.post(url, json=payload, headers=headers)
    print(f"Status Code: {response.status_code}")
    print("Response JSON:")
    print(json.dumps(response.json(), indent=2))
except Exception as e:
    print(f"Error: {e}")
