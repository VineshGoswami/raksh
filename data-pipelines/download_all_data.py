"""
Master Data Download Script
Downloads all datasets (CWC, IMD) automatically
"""

import sys
import logging
from pathlib import Path

# Add parent directory to path
sys.path.append(str(Path(__file__).parent.parent))

from scripts.download_cwc_data import CWCDataDownloader
from scripts.download_imd_data import IMDDataDownloader

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)

logger = logging.getLogger(__name__)


def main():
    """Download all datasets"""
    
    logger.info("=" * 80)
    logger.info("RAKSHDHARA DATA DOWNLOAD - STARTING")
    logger.info("=" * 80)
    
    # Download CWC data
    logger.info("\n📊 Downloading CWC River Gauge Data...")
    try:
        cwc_downloader = CWCDataDownloader(output_dir='./data/cwc')
        cwc_downloader.download_all(days=30)
    except Exception as e:
        logger.error(f"CWC download failed: {e}")
    
    # Download IMD data
    logger.info("\n🌧️  Downloading IMD Rainfall Data...")
    try:
        imd_downloader = IMDDataDownloader(output_dir='./data/imd')
        imd_downloader.download_all(days=30)
    except Exception as e:
        logger.error(f"IMD download failed: {e}")
    
    logger.info("\n" + "=" * 80)
    logger.info("DATA DOWNLOAD COMPLETED")
    logger.info("=" * 80)
    logger.info("\nNext steps:")
    logger.info("1. Review downloaded data in ./data/ directory")
    logger.info("2. Run ETL pipelines to load data into database:")
    logger.info("   python pipelines/cwc_pipeline.py")
    logger.info("   python pipelines/imd_pipeline.py")
    logger.info("=" * 80)


if __name__ == '__main__':
    main()
