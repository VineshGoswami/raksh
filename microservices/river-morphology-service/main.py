"""
River Morphology FastAPI Service
Provides API endpoints for erosion analysis and drift prediction
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifespan events"""
    logger.info("🚀 Starting River Morphology Service")
    yield
    logger.info("🛑 Shutting down River Morphology Service")

app = FastAPI(
    title="RakshaDhara River Morphology Service",
    description="River erosion analysis and drift prediction",
    version="1.0.0",
    lifespan=lifespan
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Import routers
from routers import analysis, prediction, visualization

app.include_router(analysis.router, prefix="/api/river-morphology/analysis", tags=["Analysis"])
app.include_router(prediction.router, prefix="/api/river-morphology/predict", tags=["Prediction"])
app.include_router(visualization.router, prefix="/api/river-morphology/visualization", tags=["Visualization"])

@app.get("/")
async def root():
    return {
        "service": "River Morphology Service",
        "version": "1.0.0",
        "status": "running"
    }

@app.get("/health")
async def health():
    return {"status": "healthy"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8003, reload=True)
