from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
import time

from config.settings import settings
from config.database import init_db, close_db
from routers import predictions, health
from services.inference import load_models
from utils.logger import logger

# Lifespan context manager for startup/shutdown events
@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Lifespan events for FastAPI application
    Handles model loading on startup and cleanup on shutdown
    """
    # Startup
    logger.info("🚀 Starting Prediction Service")
    logger.info(f"📊 Environment: {settings.ENVIRONMENT}")
    logger.info(f"🔢 Model Version: {settings.MODEL_VERSION}")
    
    # Initialize database connection
    await init_db()
    
    # Load ML models into memory
    load_models()
    
    logger.info("✅ Prediction Service ready")
    
    yield
    
    # Shutdown
    logger.info("🛑 Shutting down Prediction Service")
    await close_db()
    logger.info("✅ Cleanup complete")

# Create FastAPI application
app = FastAPI(
    title="RakshaDhara Prediction Service",
    description="AI/ML inference service for disaster predictions",
    version="1.0.0",
    lifespan=lifespan
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, restrict to specific origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Request timing middleware
@app.middleware("http")
async def add_process_time_header(request: Request, call_next):
    """Add response time header to all responses"""
    start_time = time.time()
    response = await call_next(request)
    process_time = time.time() - start_time
    response.headers["X-Process-Time"] = str(process_time)
    return response

# Correlation ID middleware
@app.middleware("http")
async def correlation_id_middleware(request: Request, call_next):
    """Extract correlation ID from headers and add to request state"""
    correlation_id = request.headers.get("x-correlation-id", "N/A")
    request.state.correlation_id = correlation_id
    
    response = await call_next(request)
    response.headers["X-Correlation-ID"] = correlation_id
    return response

# Global exception handler
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Handle all unhandled exceptions"""
    logger.error(f"Unhandled exception: {exc}", exc_info=True, extra={
        "correlation_id": getattr(request.state, "correlation_id", "N/A"),
        "path": request.url.path
    })
    
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "success": False,
            "error": "InternalServerError",
            "message": "An unexpected error occurred",
            "correlation_id": getattr(request.state, "correlation_id", "N/A")
        }
    )

# Include routers
app.include_router(health.router, prefix="/health", tags=["Health"])
app.include_router(predictions.router, prefix="/api/predictions", tags=["Predictions"])

# Root endpoint
@app.get("/")
async def root():
    """Root endpoint with service information"""
    return {
        "service": "RakshaDhara Prediction Service",
        "version": "1.0.0",
        "status": "running",
        "model_version": settings.MODEL_VERSION
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=settings.PORT,
        reload=settings.ENVIRONMENT == "development"
    )
