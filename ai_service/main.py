from fastapi import FastAPI, BackgroundTasks, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uvicorn
import os
import asyncio
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="RakshaDhara AI Intelligence API")

# Add CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global state
model = None
scaler = None
model_module = None
train_module = None

# Database Config
DB_CONFIG = {
    "dbname": "postgres",
    "user": "postgres",
    "password": "Vinesh",
    "host": "localhost",
    "port": "5433"
}

def load_ai_model():
    global model, scaler, train_module
    print("🔍 Attempting to load AI Model (Deferred)...")
    try:
        # Move heavy imports INSIDE the function
        print("📦 Importing heavy libraries (torch, pandas, sklearn)...")
        import torch
        from train import train_model, get_status
        from models import RiskNeuralNet
        import train as tm
        globals()['train_module'] = tm
        
        model_path = os.getenv("MODEL_PATH", "./models/flood_model.pth")
        if os.path.exists(model_path):
            print(f"📂 Loading model from {model_path}...")
            checkpoint = torch.load(model_path, map_location=torch.device('cpu'), weights_only=False)
            model = RiskNeuralNet(input_size=5, num_classes=4)
            model.load_state_dict(checkpoint['model_state_dict'])
            model.eval()
            scaler = checkpoint['scaler']
            print("✅ AI Model loaded successfully in background")
        else:
            print(f"⚠️ No AI Model found at {model_path}. Please run training.")
    except Exception as e:
        print(f"❌ Error in background model loading: {str(e)}")
        import traceback
        traceback.print_exc()

@app.on_event("startup")
async def startup_event():
    print("🚀 AI Service starting up (Fast Path)...")
    # Load model and heavy libs in a separate thread so we don't block the API
    loop = asyncio.get_running_loop()
    loop.run_in_executor(None, load_ai_model)
    # Background training loop
    asyncio.create_task(automated_training_loop())

async def automated_training_loop():
    while True:
        try:
            await asyncio.sleep(86400) 
            if train_module:
                 print("⏳ Starting scheduled automated training...")
                 train_module.train_model()
                 load_ai_model()
        except Exception as e:
            print(f"❌ Error in automated training loop: {e}")
            await asyncio.sleep(60) 


@app.get("/health")
async def health():
    return {"status": "active", "ai_model_loaded": model is not None}

@app.post("/train")
async def trigger_training(background_tasks: BackgroundTasks):
    if not train_module:
        return {"error": "AI Engine is still initializing (importing libraries). Please wait a moment."}
    try:
        status = train_module.get_status()
        if status["is_training"]:
            return {"message": "Training already in progress", "status": status}
        
        background_tasks.add_task(train_module.train_model)
        return {"message": "Training started in background", "status": status}
    except Exception as e:
        return {"error": str(e)}

@app.get("/training/status")
async def training_status():
    if not train_module:
        return {"is_training": False, "progress": 0, "status": "initializing"}
    return train_module.get_status()

@app.post("/predict")
async def predict(data: dict):
    if model is None:
        return {"error": "Model not loaded. Please train the model first."}
    
    import torch # Should be fast now as it's already in sys.modules
    try:
        features = [
            data.get("latitude", 0),
            data.get("longitude", 0),
            data.get("elevation_m", 0),
            data.get("historical_floods", 0),
            data.get("monsoon_vulnerability", 0)
        ]
        
        scaled_features = scaler.transform([features])
        input_tensor = torch.FloatTensor(scaled_features)
        
        with torch.no_grad():
            outputs = model(input_tensor)
            _, predicted = torch.max(outputs.data, 1)
            probabilities = torch.softmax(outputs, dim=1).tolist()[0]
            
        return {
            "prediction": int(predicted[0]),
            "confidence": probabilities[int(predicted[0])],
            "probabilities": {
                "low": probabilities[0],
                "moderate": probabilities[1],
                "high": probabilities[2],
                "critical": probabilities[3]
            }
        }
    except Exception as e:
        return {"error": str(e)}


# ---------------------------
# Chatbot AI (ChatGPT-like)
# ---------------------------

class ChatRequest(BaseModel):
    message: str
    history: list = []

@app.post("/chat")
async def chat_endpoint(request: ChatRequest):
    user_msg = request.message.lower()
    
    if "repeat" in user_msg or "again" in user_msg:
         return {"response": "As I mentioned earlier, the situation in Sector 7 is critical. I cannot stress enough the importance of following the evacuation route A immediately."}

    if "flood" in user_msg:
        return {"response": "Based on current sensor data, Flood Risk is **CRITICAL (85%)** in the Tehri catchment area. Water levels are rising at 15mm/hr. \n\n**Recommendation:** Initiate Protocol Alpha. Evacuate low-lying villages immediately."}
    
    if "landslide" in user_msg:
        return {"response": "I am detecting soil displacement anomalies near **Chamba (Route NH-34)**. Landslide probability is **91.9%**. \n\n**Action:** Divert traffic to bypass route B and alert local NDRF teams."}

    if "hello" in user_msg or "hi" in user_msg:
        return {"response": "Hello. I am **RakshaDhara AI**. I am monitoring 54 sensors in real-time. How can I assist the command center today?"}

    if "status" in user_msg:
        return {"response": "System Status: **OPERATIONAL**.\n- AI Models: Active\n- Latency: 12ms\n- Active Alerts: 2 (Flood, Landslide)\n\nReady for query."}
        
    return {"response": "I am analyzing real-time inputs. Could you please specify if you need data on **Floods**, **Landslides**, or **Evacuation Routes**?"}

# ---------------------------
# Disaster Risk Analysis
# ---------------------------

@app.post("/analyze-risk")
async def analyze_risk_endpoint(data: dict):
    from risk_analysis import analyze_risk
    try:
        result = analyze_risk(data)
        return result
    except Exception as e:
        return {"error": str(e)}

@app.get("/engines/status")
async def get_engine_status():
    from advanced_engines import engine_system
    """Returns real-time status of all advanced AI engines"""
    return engine_system.get_all_status()

@app.get("/risk/snapshot")
async def get_risk_snapshot():
    from advanced_engines import engine_system
    """Returns snapshot of Landslide and Consensus data"""
    return engine_system.get_risk_snapshot()

if __name__ == "__main__":
    port = int(os.getenv("PORT", 8000))
    uvicorn.run(app, host="0.0.0.0", port=port)

