# RakshaDhara Data Ingestion Pipelines

Production-grade ETL pipelines for integrating real disaster datasets into RakshaDhara.

## Data Sources

1. **CWC (Central Water Commission)** - River gauge data
2. **IMD (India Meteorological Department)** - Rainfall data
3. **NASA SRTM / ISRO CartoDEM** - Digital Elevation Models
4. **NDMA** - Hazard susceptibility maps

## Quick Start

### 1. Install Dependencies

```bash
pip install -r requirements.txt
```

### 2. Configure Database

Edit `config/config.py` and set your PostgreSQL credentials:

```python
DATABASE = {
    'host': 'localhost',
    'port': 5432,
    'database': 'rakshdhara',
    'user': 'postgres',
    'password': 'your_password'
}
```

### 3. Initialize Database Schema

```bash
psql -U postgres -d rakshdhara -f ../database/real-datasets/schemas/01_real_datasets_schema.sql
```

### 4. Download Data

**CWC Data:**
- Visit: https://indiawris.gov.in/wris/
- Download station list and gauge readings as CSV
- Save to: `./data/cwc/`

**IMD Data:**
- Visit: https://www.imdpune.gov.in/
- Download rainfall data (CSV or NetCDF)
- Save to: `./data/imd/`

**DEM Data:**
- SRTM: https://earthexplorer.usgs.gov/
- CartoDEM: https://bhuvan.nrsc.gov.in/
- Save GeoTIFF files to: `./data/srtm/` or `./data/cartodem/`

### 5. Run ETL Pipeline

```bash
# CWC river gauge data
python pipelines/cwc_pipeline.py

# IMD rainfall data
python pipelines/imd_pipeline.py

# DEM data (requires GDAL)
python pipelines/dem_pipeline.py
```

## Project Structure

```
data-pipelines/
├── config/
│   └── config.py              # Configuration settings
├── connectors/
│   ├── cwc_connector.py       # CWC data fetcher
│   ├── imd_connector.py       # IMD data fetcher
│   ├── srtm_connector.py      # SRTM downloader
│   └── ndma_connector.py      # NDMA shapefile parser
├── parsers/
│   ├── csv_parser.py          # Generic CSV parser
│   ├── netcdf_parser.py       # NetCDF/GRIB parser
│   ├── geotiff_parser.py      # GeoTIFF parser
│   └── shapefile_parser.py    # Shapefile parser
├── transformers/
│   ├── coordinate_transformer.py
│   ├── unit_converter.py
│   └── data_validator.py
├── loaders/
│   ├── postgres_loader.py     # PostgreSQL bulk loader
│   ├── timescale_loader.py    # TimescaleDB loader
│   └── raster_loader.py       # PostGIS raster loader
├── pipelines/
│   ├── cwc_pipeline.py        # CWC ETL pipeline
│   ├── imd_pipeline.py        # IMD ETL pipeline
│   ├── dem_pipeline.py        # DEM ETL pipeline
│   └── ndma_pipeline.py       # NDMA ETL pipeline
└── main.py                    # Orchestrator
```

## Usage Examples

### CWC Pipeline

```python
from pipelines.cwc_pipeline import CWCPipeline
from datetime import datetime, timedelta

pipeline = CWCPipeline()
pipeline.run(
    start_date=datetime(2024, 1, 1),
    end_date=datetime(2024, 12, 31)
)
```

### IMD Pipeline

```python
from pipelines.imd_pipeline import IMDPipeline

pipeline = IMDPipeline()
pipeline.run(
    start_date=datetime(2024, 6, 1),
    end_date=datetime(2024, 8, 31),
    data_type='gridded'  # or 'station'
)
```

## Data Quality

All pipelines include:
- ✅ Input validation
- ✅ Range checks
- ✅ Duplicate detection
- ✅ Quality flags (1=good, 2=questionable, 3=bad)
- ✅ Error logging

## Performance

- **Batch Size**: 1000 records per insert
- **Parallel Workers**: 4 (configurable)
- **Retry Logic**: 3 attempts with exponential backoff
- **Expected Throughput**: ~10,000 records/minute

## Monitoring

Logs are written to `./logs/`:
- `cwc_pipeline.log`
- `imd_pipeline.log`
- `dem_pipeline.log`

## Troubleshooting

**Database Connection Failed:**
```
Check DATABASE config in config/config.py
Ensure PostgreSQL is running
Verify credentials
```

**No Data Files Found:**
```
Download data manually from source portals
Place files in correct ./data/ subdirectory
Check file naming conventions
```

**Import Errors:**
```
Install missing dependencies:
pip install pandas numpy xarray netCDF4 rasterio psycopg2-binary
```

## License

MIT License - See LICENSE file for details
