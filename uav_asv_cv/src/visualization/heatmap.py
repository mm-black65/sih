"""
Heatmap Generation Module
Creates density heatmaps for visualization.
"""

import cv2
import logging
import numpy as np
from dataclasses import dataclass
from typing import List, Tuple, Optional


@dataclass
class HeatmapResult:
    """Container for heatmap results."""
    frame_index: int
    timestamp: float
    heatmap: np.ndarray
    overlay_frame: np.ndarray
    
    def __repr__(self) -> str:
        return f"HeatmapResult(frame={self.frame_index})"


class HeatmapGenerator:
    """
    Generates heatmaps for person density and risk zones.
    """
    
    def __init__(
        self,
        colormap: str = "hot",
        alpha: float = 0.3,
        kernel_size: int = 50
    ):
        """
        Initialize heatmap generator.
        
        Args:
            colormap: Colormap for heatmap
            alpha: Blend alpha for overlay
            kernel_size: Gaussian kernel size
        """
        self.logger = logging.getLogger(__name__)
        self.alpha = alpha
        self.kernel_size = kernel_size
        
        # Set colormap
        colormap_map = {
            "hot": cv2.COLORMAP_HOT,
            "jet": cv2.COLORMAP_JET,
            "inferno": cv2.COLORMAP_INFERNO,
            "magma": cv2.COLORMAP_MAGMA
        }
        self.colormap = colormap_map.get(colormap.lower(), cv2.COLORMAP_HOT)
        
        self.logger.info(f"Heatmap generator initialized")
        self.logger.info(f"Alpha: {alpha}, Kernel: {kernel_size}")
    
    def generate_person_density_heatmap(
        self,
        frame: np.ndarray,
        person_positions: List[Tuple[float, float]],
        frame_index: int = 0,
        timestamp: float = 0.0
    ) -> HeatmapResult:
        """
        Generate person density heatmap.
        
        Args:
            frame: Input frame
            person_positions: List of person center positions
            frame_index: Frame number
            timestamp: Timestamp
            
        Returns:
            HeatmapResult object
        """
        if frame is None:
            return None
        
        height, width = frame.shape[:2]
        
        # Create empty heatmap
        heatmap = np.zeros((height, width), dtype=np.float32)
        
        # Add gaussian blobs at person positions
        for x, y in person_positions:
            if 0 <= int(x) < width and 0 <= int(y) < height:
                # Create gaussian blob
                x_int, y_int = int(x), int(y)
                
                # Calculate bounds for gaussian
                x1 = max(0, x_int - self.kernel_size)
                x2 = min(width, x_int + self.kernel_size)
                y1 = max(0, y_int - self.kernel_size)
                y2 = min(height, y_int + self.kernel_size)
                
                for i in range(y1, y2):
                    for j in range(x1, x2):
                        distance = np.sqrt((j - x)**2 + (i - y)**2)
                        heatmap[i, j] += np.exp(-(distance**2) / (2 * (self.kernel_size/3)**2))
        
        # Normalize heatmap
        if np.max(heatmap) > 0:
            heatmap = heatmap / np.max(heatmap)
        
        # Convert to uint8
        heatmap_uint8 = (heatmap * 255).astype(np.uint8)
        
        # Apply colormap
        heatmap_colored = cv2.applyColorMap(heatmap_uint8, self.colormap)
        
        # Create overlay
        overlay = cv2.addWeighted(
            heatmap_colored,
            self.alpha,
            frame,
            1 - self.alpha,
            0
        )
        
        result = HeatmapResult(
            frame_index=frame_index,
            timestamp=timestamp,
            heatmap=heatmap_colored,
            overlay_frame=overlay
        )
        
        return result
    
    def generate_risk_heatmap(
        self,
        frame: np.ndarray,
        flood_mask: Optional[np.ndarray],
        frame_index: int = 0,
        timestamp: float = 0.0
    ) -> HeatmapResult:
        """
        Generate risk heatmap based on flood regions.
        
        Args:
            frame: Input frame
            flood_mask: Flood mask
            frame_index: Frame number
            timestamp: Timestamp
            
        Returns:
            HeatmapResult object
        """
        if frame is None:
            return None
        
        if flood_mask is None or np.sum(flood_mask > 0) == 0:
            # No flood - return empty heatmap
            empty = np.zeros_like(frame)
            return HeatmapResult(
                frame_index=frame_index,
                timestamp=timestamp,
                heatmap=empty,
                overlay_frame=frame.copy()
            )
        
        # Create risk heatmap
        height, width = frame.shape[:2]
        risk_map = np.zeros((height, width), dtype=np.float32)
        
        # High risk near flood edges
        flood_uint8 = (flood_mask > 0).astype(np.uint8) * 255
        
        # Dilate flood mask to create risk zones
        kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25))
        flood_dilated = cv2.dilate(flood_uint8, kernel)
        flood_eroded = cv2.erode(flood_uint8, kernel)
        
        # Risk zone = dilated - original (near flood edges)
        risk_zone = cv2.subtract(flood_dilated, flood_eroded)
        risk_map[risk_zone > 0] = 1.0
        
        # Normalize
        if np.max(risk_map) > 0:
            risk_map = risk_map / np.max(risk_map)
        
        # Convert and apply colormap
        risk_uint8 = (risk_map * 255).astype(np.uint8)
        risk_colored = cv2.applyColorMap(risk_uint8, cv2.COLORMAP_JET)
        
        # Create overlay
        overlay = cv2.addWeighted(risk_colored, self.alpha, frame, 1 - self.alpha, 0)
        
        return HeatmapResult(
            frame_index=frame_index,
            timestamp=timestamp,
            heatmap=risk_colored,
            overlay_frame=overlay
        )