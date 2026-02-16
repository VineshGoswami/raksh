"""
Database Schema Initializer
Runs the SQL schema file to create all tables, indexes, and hypertables
"""

import psycopg2
import logging
from pathlib import Path

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def initialize_schema(db_config: dict, schema_file: str):
    """
    Initialize database schema from SQL file
    
    Args:
        db_config: Database connection configuration
        schema_file: Path to SQL schema file
    """
    schema_path = Path(schema_file)
    
    if not schema_path.exists():
        logger.error(f"Schema file not found: {schema_file}")
        return False
    
    logger.info(f"Reading schema file: {schema_file}")
    
    with open(schema_path, 'r', encoding='utf-8') as f:
        sql_content = f.read()
    
    try:
        # Connect to database
        logger.info(f"Connecting to database: {db_config['database']}")
        conn = psycopg2.connect(**db_config)
        conn.autocommit = True
        cursor = conn.cursor()
        
        # Execute SQL
        logger.info("Executing schema SQL...")
        cursor.execute(sql_content)
        
        logger.info("✅ Schema initialized successfully!")
        
        # Verify tables created
        cursor.execute("""
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name LIKE 'cwc_%' OR table_name LIKE 'imd_%' OR table_name LIKE 'dem_%'
            ORDER BY table_name
        """)
        
        tables = cursor.fetchall()
        logger.info(f"\nCreated {len(tables)} tables:")
        for table in tables:
            logger.info(f"  - {table[0]}")
        
        cursor.close()
        conn.close()
        
        return True
        
    except Exception as e:
        logger.error(f"❌ Schema initialization failed: {e}")
        return False


if __name__ == '__main__':
    # Database configuration
    db_config = {
        'host': '127.0.0.1',
        'port': 5433,
        'database': 'postgres',
        'user': 'postgres',
        'password': 'Vinesh'
    }
    
    schema_file = '../database/real-datasets/schemas/02_simplified_schema.sql'
    
    success = initialize_schema(db_config, schema_file)
    
    if success:
        logger.info("\n" + "=" * 60)
        logger.info("Next step: Run ETL pipelines to load data")
        logger.info("  py pipelines/cwc_pipeline.py")
        logger.info("  py pipelines/imd_pipeline.py")
        logger.info("=" * 60)
