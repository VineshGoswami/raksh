import redis.asyncio as redis
import json
from typing import Optional, Any
from config.settings import settings
from utils.logger import logger

# Global Redis client
_redis_client = None

async def get_redis_client():
    """Get or create Redis client"""
    global _redis_client
    
    if _redis_client is None:
        try:
            _redis_client = redis.from_url(
                settings.REDIS_URL,
                encoding="utf-8",
                decode_responses=True
            )
            await _redis_client.ping()
            logger.info("✅ Redis client connected")
        except Exception as e:
            logger.error(f"❌ Failed to connect to Redis: {e}")
            _redis_client = None
    
    return _redis_client

async def get_cached_prediction(key: str) -> Optional[dict]:
    """
    Get cached prediction result from Redis
    """
    try:
        client = await get_redis_client()
        if not client:
            return None
        
        cached = await client.get(key)
        if cached:
            return json.loads(cached)
        return None
        
    except Exception as e:
        logger.error(f"Cache get error: {e}")
        return None

async def cache_prediction(key: str, value: Any, ttl: int = None):
    """
    Cache prediction result in Redis with TTL
    """
    try:
        client = await get_redis_client()
        if not client:
            return
        
        ttl = ttl or settings.CACHE_TTL
        
        # Convert Pydantic model to dict if necessary
        if hasattr(value, 'dict'):
            value = value.dict()
        
        await client.setex(
            key,
            ttl,
            json.dumps(value)
        )
        
    except Exception as e:
        logger.error(f"Cache set error: {e}")
