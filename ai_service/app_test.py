from fastapi import FastAPI
import uvicorn
import os

app = FastAPI()

@app.get("/")
async def root():
    return {"message": "Bypass success"}

if __name__ == "__main__":
    port = int(os.getenv("PORT", 8000))
    print(f"Starting test app on port {port}...")
    uvicorn.run(app, host="0.0.0.0", port=port)
