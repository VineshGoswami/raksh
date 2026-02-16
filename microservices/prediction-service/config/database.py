import asyncpg
from config.settings import settings
from utils.logger import logger

# Global database pool
db_pool = None

async def init_db():
    """Initialize database connection pool"""
    global db_pool
    
    try:
        db_pool = await asyncpg.create_pool(
            settings.DATABASE_URL,
            min_size=5,
            max_size=20,
            command_timeout=60
        )
        logger.info("✅ Database connection pool created")
    except Exception as e:
        logger.error(f"❌ Failed to create database pool: {e}")
        raise

async def close_db():
    """Close database connection pool"""
    global db_pool
    
    if db_pool:
        await db_pool.close()
        logger.info("✅ Database connection pool closed")

async def get_db():
    """Get database connection from pool"""
    if not db_pool:
        raise Exception("Database pool not initialized")
    return db_pool
