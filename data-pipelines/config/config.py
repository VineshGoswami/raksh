"""
RakshaDhara Data Ingestion Pipeline - Configuration
"""

# Database Configuration
DATABASE = {
    'host': '127.0.0.1',
    'port': 5433,
    'database': 'postgres',
    'user': 'postgres',
    'password': 'Vinesh'
}

# TimescaleDB Configuration (for time-series data)
TIMESCALE_DATABASE = {
    'host': 'localhost',
    'port': 5433,
    'database': 'rakshdhara_timeseries',
    'user': 'postgres',
    'password': 'your_password_here'
}

# Data Sources Configuration
DATA_SOURCES = {
    'cwc': {
        'name': 'Central Water Commission',
        'url': 'https://indiawris.gov.in/wris/',
        'data_dir': './data/cwc',
        'format': 'csv',
        'update_frequency': 'daily',
        'enabled': True
    },
    'imd': {
        'name': 'India Meteorological Department',
        'url': 'https://www.imdpune.gov.in/',
        'data_dir': './data/imd',
        'format': ['csv', 'netcdf', 'grib2'],
        'update_frequency': 'daily',
        'enabled': True
    },
    'srtm': {
        'name': 'NASA SRTM',
        'url': 'https://earthexplorer.usgs.gov/',
        'data_dir': './data/srtm',
        'format': 'geotiff',
        'resolution_m': 30,
        'enabled': True
    },
    'cartodem': {
        'name': 'ISRO CartoDEM',
        'url': 'https://bhuvan.nrsc.gov.in/',
        'data_dir': './data/cartodem',
        'format': 'geotiff',
        'resolution_m': 10,
        'enabled': False  # Requires manual download
    },
    'ndma': {
        'name': 'NDMA Hazard Maps',
        'url': 'https://ndma.gov.in/',
        'data_dir': './data/ndma',
        'format': ['shapefile', 'kml'],
        'enabled': True
    }
}

# ETL Pipeline Configuration
ETL_CONFIG = {
    'batch_size': 1000,  # Number of records to insert at once
    'max_workers': 4,  # Parallel processing workers
    'retry_attempts': 3,
    'retry_delay_seconds': 5,
    'log_level': 'INFO',
    'log_file': './logs/etl_pipeline.log'
}

# Data Quality Configuration
QUALITY_CHECKS = {
    'cwc': {
        'water_level_range': (-50, 2000),  # meters
        'discharge_range': (0, 100000),  # cumecs
        'required_fields': ['station_id', 'time', 'water_level_m']
    },
    'imd': {
        'rainfall_range': (0, 1000),  # mm per day
        'required_fields': ['time', 'rainfall_mm']
    },
    'dem': {
        'elevation_range': (-500, 9000),  # meters (Dead Sea to Everest)
        'slope_range': (0, 90)  # degrees
    }
}

# Spatial Configuration
SPATIAL_CONFIG = {
    'default_srid': 4326,  # WGS84
    'india_bounds': {
        'min_lat': 6.0,
        'max_lat': 37.0,
        'min_lon': 68.0,
        'max_lon': 98.0
    },
    'dem_tile_size_degrees': 1.0,  # 1° × 1° tiles
    'dem_tile_overlap_percent': 10
}

# Notification Configuration (for pipeline failures)
NOTIFICATIONS = {
    'enabled': False,
    'email': {
        'smtp_server': 'smtp.gmail.com',
        'smtp_port': 587,
        'from_email': 'alerts@rakshdhara.gov.in',
        'to_emails': ['admin@rakshdhara.gov.in']
    }
}
