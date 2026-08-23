"""
Thermal Simulation Module
Creates thermal-like visualizations from RGB video frames.
"""

import cv2
import logging
import numpy as np
from dataclasses import dataclass, field
from typing import List, Tuple, Optional


@dataclass
class ThermalResult:
    """
    Container for thermal simulation results.
    
    Attributes:
        frame_index: Frame number
        timestamp: Timestamp
        thermal_frame: Thermal-like visualization frame
        grayscale_frame: Grayscale frame
        colormap_name: Name of colormap used
        contrast_enhancement: Contrast enhancement applied
    """
    frame_index: int
    timestamp: float
    thermal_frame: np.ndarray
    grayscale_frame: np.ndarray
    colormap_name: str
    contrast_enhancement: float
    
    def __repr__(self) -> str:
        return (f"ThermalResult(frame={self.frame_index}, "
                f"colormap={self.colormap_name}, "
                f"contrast={self.contrast_enhancement:.2f})")


class ThermalSimulator:
    """
    Simulates thermal visualization from RGB frames.
    
    Converts RGB to grayscale, enhances contrast, and applies pseudo-color mapping.
    This is NOT actual thermal imaging - it's a visualization technique.
    """
    
    # Available colormaps
    COLORMAPS = {
        "inferno": cv2.COLORMAP_INFERNO,
        "jet": cv2.COLORMAP_JET,
        "hot": cv2.COLORMAP_HOT,
        "magma": cv2.COLORMAP_MAGMA,
        "plasma": cv2.COLORMAP_PLASMA,
        "viridis": cv2.COLORMAP_VIRIDIS,
        "cool": cv2.COLORMAP_COOL,
        "spring": cv2.COLORMAP_SPRING,
        "summer": cv2.COLORMAP_SUMMER,
        "autumn": cv2.COLORMAP_AUTUMN,
        "winter": cv2.COLORMAP_WINTER,
        "bone": cv2.COLORMAP_BONE
    }
    
    def __init__(
        self,
        colormap: str = "inferno",
        contrast_enhancement: float = 1.5,
        brightness_adjustment: int = 0
    ):
        """
        Initialize thermal simulator.
        
        Args:
            colormap: Name of colormap to use
            contrast_enhancement: Contrast multiplier (>1 increases contrast)
            brightness_adjustment: Brightness adjustment (-100 to 100)
        """
        self.logger = logging.getLogger(__name__)
        self.colormap_name = colormap.lower()
        self.contrast_enhancement = contrast_enhancement
        self.brightness_adjustment = brightness_adjustment
        
        # Validate colormap
        if self.colormap_name not in self.COLORMAPS:
            self.logger.warning(f"Invalid colormap: {colormap}. Using 'inferno'.")
            self.colormap_name = "inferno"
        
        self.colormap = self.COLORMAPS[self.colormap_name]
        
        self.logger.info(f"Thermal simulator initialized")
        self.logger.info(f"Colormap: {self.colormap_name}")
        self.logger.info(f"Contrast enhancement: {contrast_enhancement}")
        self.logger.info(f"Brightness adjustment: {brightness_adjustment}")
    
    def simulate(
        self,
        frame: np.ndarray,
        frame_index: int = 0,
        timestamp: float = 0.0
    ) -> ThermalResult:
        """
        Convert RGB frame to thermal-like visualization.
        
        Args:
            frame: Input RGB frame (BGR format)
            frame_index: Frame number
            timestamp: Timestamp
            
        Returns:
            ThermalResult object
        """
        if frame is None:
            self.logger.warning("Received None frame")
            return None
        
        # Convert to grayscale
        grayscale = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        
        # Enhance contrast
        enhanced = self._enhance_contrast(grayscale)
        
        # Apply brightness adjustment
        if self.brightness_adjustment != 0:
            enhanced = cv2.add(
                enhanced,
                np.full_like(enhanced, self.brightness_adjustment)
            )
        
        # Apply colormap
        thermal = cv2.applyColorMap(enhanced, self.colormap)
        
        result = ThermalResult(
            frame_index=frame_index,
            timestamp=timestamp,
            thermal_frame=thermal,
            grayscale_frame=enhanced,
            colormap_name=self.colormap_name,
            contrast_enhancement=self.contrast_enhancement
        )
        
        return result
    
    def _enhance_contrast(self, grayscale: np.ndarray) -> np.ndarray:
        """
        Enhance contrast of grayscale image.
        
        Args:
            grayscale: Grayscale image
            
        Returns:
            Contrast-enhanced image
        """
        if self.contrast_enhancement == 1.0:
            return grayscale
        
        # Apply contrast enhancement
        # Center around 128 (middle gray)
        result = cv2.convertScaleAbs(
            grayscale,
            alpha=self.contrast_enhancement,
            beta=0
        )
        
        return result
    
    def blend_with_original(
        self,
        original: np.ndarray,
        thermal: np.ndarray,
        alpha: float = 0.5
    ) -> np.ndarray:
        """
        Blend thermal visualization with original frame.
        
        Args:
            original: Original frame
            thermal: Thermal visualization frame
            alpha: Blend ratio (0.0 to 1.0, higher = more thermal)
            
        Returns:
            Blended frame
        """
        blended = cv2.addWeighted(thermal, alpha, original, 1 - alpha, 0)
        return blended
    
    def get_model_info(self) -> dict:
        """Get information about the simulator."""
        return {
            "colormap": self.colormap_name,
            "contrast_enhancement": self.contrast_enhancement,
            "brightness_adjustment": self.brightness_adjustment,
            "available_colormaps": list(self.COLORMAPS.keys())
        }