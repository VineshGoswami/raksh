"""
Image Preprocessing Pipeline for Satellite Imagery
Prepares images for river boundary detection

Processing Steps:
1. Radiometric normalization
2. Water index calculation (NDWI, MNDWI)
3. Image registration (align multi-temporal images)
4. Cloud masking
"""

import numpy as np
from typing import Dict, Tuple
import logging
from scipy import ndimage
from skimage import exposure

from river_morphology.adapters.satellite_adapter import SatelliteImage

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class ImageProcessor:
    """
    Satellite image preprocessing for river analysis
    """
    
    def __init__(self, config: dict = None):
        self.config = config or {}
        
    def calculate_ndwi(self, image: SatelliteImage) -> np.ndarray:
        """
        Calculate Normalized Difference Water Index
        
        NDWI = (Green - NIR) / (Green + NIR)
        
        Water has:
        - High reflectance in green
        - Low reflectance in NIR
        - NDWI > 0 typically indicates water
        
        Args:
            image: SatelliteImage with 'green' and 'nir' bands
            
        Returns:
            NDWI array (values from -1 to 1)
        """
        logger.info(f"Calculating NDWI for image {image.image_id}")
        
        green = image.bands.get('green', image.bands.get('B03'))
        nir = image.bands.get('nir', image.bands.get('B08'))
        
        if green is None or nir is None:
            raise ValueError("Image must have 'green' and 'nir' bands for NDWI calculation")
        
        # Calculate NDWI
        numerator = green - nir
        denominator = green + nir
        
        # Avoid division by zero
        denominator = np.where(denominator == 0, 1e-10, denominator)
        
        ndwi = numerator / denominator
        
        logger.info(f"NDWI range: [{ndwi.min():.3f}, {ndwi.max():.3f}]")
        
        return ndwi
    
    def calculate_mndwi(self, image: SatelliteImage) -> np.ndarray:
        """
        Calculate Modified Normalized Difference Water Index
        
        MNDWI = (Green - SWIR) / (Green + SWIR)
        
        Better for built-up areas and turbid water
        
        Args:
            image: SatelliteImage with 'green' and 'swir1' bands
            
        Returns:
            MNDWI array (values from -1 to 1)
        """
        logger.info(f"Calculating MNDWI for image {image.image_id}")
        
        green = image.bands.get('green', image.bands.get('B03'))
        swir = image.bands.get('swir1', image.bands.get('B11'))
        
        if green is None or swir is None:
            raise ValueError("Image must have 'green' and 'swir1' bands for MNDWI calculation")
        
        numerator = green - swir
        denominator = green + swir
        
        denominator = np.where(denominator == 0, 1e-10, denominator)
        
        mndwi = numerator / denominator
        
        logger.info(f"MNDWI range: [{mndwi.min():.3f}, {mndwi.max():.3f}]")
        
        return mndwi
    
    def create_water_mask(
        self,
        image: SatelliteImage,
        method: str = 'ndwi',
        threshold: float = 0.0
    ) -> np.ndarray:
        """
        Create binary water mask
        
        Args:
            image: SatelliteImage
            method: 'ndwi' or 'mndwi'
            threshold: Threshold value (default 0.0)
            
        Returns:
            Binary mask (True = water, False = land)
        """
        logger.info(f"Creating water mask using {method.upper()}")
        
        if method == 'ndwi':
            water_index = self.calculate_ndwi(image)
        elif method == 'mndwi':
            water_index = self.calculate_mndwi(image)
        else:
            raise ValueError(f"Unknown method: {method}")
        
        # Threshold
        water_mask = water_index > threshold
        
        # Morphological operations to clean up mask
        water_mask = self._clean_mask(water_mask)
        
        water_pixels = np.sum(water_mask)
        total_pixels = water_mask.size
        water_percent = (water_pixels / total_pixels) * 100
        
        logger.info(f"Water coverage: {water_percent:.2f}%")
        
        return water_mask
    
    def _clean_mask(self, mask: np.ndarray, min_size: int = 100) -> np.ndarray:
        """
        Clean water mask using morphological operations
        
        Steps:
        1. Remove small isolated pixels (noise)
        2. Fill small holes
        3. Smooth boundaries
        
        Args:
            mask: Binary mask
            min_size: Minimum object size to keep (pixels)
            
        Returns:
            Cleaned mask
        """
        # Morphological closing (fill small holes)
        structure = np.ones((3, 3))
        mask = ndimage.binary_closing(mask, structure=structure, iterations=2)
        
        # Morphological opening (remove small objects)
        mask = ndimage.binary_opening(mask, structure=structure, iterations=1)
        
        # Remove small connected components
        labeled, num_features = ndimage.label(mask)
        
        for i in range(1, num_features + 1):
            component = labeled == i
            if np.sum(component) < min_size:
                mask[component] = False
        
        return mask
    
    def normalize_image(self, image: SatelliteImage) -> SatelliteImage:
        """
        Normalize image bands to [0, 1] range
        
        Uses percentile-based normalization to handle outliers
        """
        logger.info(f"Normalizing image {image.image_id}")
        
        normalized_bands = {}
        
        for band_name, band_data in image.bands.items():
            # Percentile-based normalization (2nd to 98th percentile)
            p2, p98 = np.percentile(band_data, (2, 98))
            
            normalized = exposure.rescale_intensity(
                band_data,
                in_range=(p2, p98),
                out_range=(0, 1)
            )
            
            normalized_bands[band_name] = normalized.astype(np.float32)
        
        # Create new SatelliteImage with normalized bands
        return SatelliteImage(
            image_id=image.image_id,
            capture_date=image.capture_date,
            bounds=image.bounds,
            bands=normalized_bands,
            resolution_m=image.resolution_m,
            cloud_cover_percent=image.cloud_cover_percent,
            source=image.source,
            metadata={**image.metadata, 'normalized': True}
        )
    
    def register_images(
        self,
        reference_image: SatelliteImage,
        target_image: SatelliteImage
    ) -> SatelliteImage:
        """
        Register (align) target image to reference image
        
        Important for change detection to ensure pixel-to-pixel correspondence
        
        Args:
            reference_image: Reference image (fixed)
            target_image: Image to align
            
        Returns:
            Registered target image
        """
        logger.info(f"Registering {target_image.image_id} to {reference_image.image_id}")
        
        # For mock data with same bounds, no registration needed
        if reference_image.bounds == target_image.bounds:
            logger.info("Images have same bounds, skipping registration")
            return target_image
        
        # TODO: Implement actual image registration
        # Options:
        # - Feature-based (SIFT, ORB)
        # - Intensity-based (cross-correlation)
        # - Use rasterio.warp for georeferenced images
        
        logger.warning("Image registration not yet implemented, returning original")
        return target_image


# Example usage
if __name__ == '__main__':
    from river_morphology.adapters.satellite_adapter import SatelliteAdapterFactory
    from datetime import datetime
    
    # Create mock adapter
    adapter = SatelliteAdapterFactory.create_adapter('mock')
    
    # Get images
    bounds = (78.3, 30.3, 78.5, 30.5)
    images = adapter.get_images(
        bounds,
        datetime(2024, 1, 1),
        datetime(2024, 6, 1)
    )
    
    if images:
        processor = ImageProcessor()
        
        # Process first image
        image = images[0]
        
        # Calculate water indices
        ndwi = processor.calculate_ndwi(image)
        print(f"NDWI calculated: shape {ndwi.shape}")
        
        # Create water mask
        water_mask = processor.create_water_mask(image, method='ndwi')
        print(f"Water mask created: {np.sum(water_mask)} water pixels")
