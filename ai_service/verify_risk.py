import requests
import json

def test_analyze_risk():
    url = "http://localhost:8000/analyze-risk"
    data = {
        "elevation_m": 1500,
        "flood_prediction_class": 3, # Critical
        "flood_risk_score": 85,
        "model_confidence": 0.92
    }
    
    try:
        response = requests.post(url, json=data)
        if response.status_code == 200:
            print("✅ API Call Successful")
            print(json.dumps(response.json(), indent=2))
        else:
            print(f"❌ API Call Failed: {response.status_code}")
            print(response.text)
    except Exception as e:
        print(f"❌ Connection Failed: {e}")
        print("Ensure the AI Service is running on port 8000")

if __name__ == "__main__":
    test_analyze_risk()
