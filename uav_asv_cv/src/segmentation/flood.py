"""
Flood Segmentation Module
Identifies water/flood regions in video frames.
"""

import cv2
import logging
import numpy as np
from dataclasses import dataclass, field
from typing import List, Tuple, Optional
from pathlib import Path


@dataclass
class FloodRegion:
    """
    Represents a detected flood/water region.
    
    Attributes:
        region_id: Unique region identifier
        area_pixels: Area of region in pixels
        area_percent: Area as percentage of frame
        bbox: Bounding box of region [x1, y1, x2, y2]
        contour: Contour points of region
        centroid: Center point of region
    """
    region_id: int
    area_pixels: int
    area_percent: float
    bbox: List[int]
    contour: np.ndarray
    centroid: Tuple[float, float]
    
    def to_dict(self) -> dict:
        """Convert to dictionary representation."""
        return {
            "region_id": self.region_id,
            "area_pixels": self.area_pixels,
            "area_percent": round(self.area_percent, 2),
            "bbox": self.bbox,
            "centroid": [round(c, 1) for c in self.centroid]
        }


@dataclass
class FloodResult:
    """
    Container for flood segmentation results.
    
    Attributes:
        frame_index: Frame number
        timestamp: Timestamp in seconds
        flood_detected: Whether flood was detected
        flood_mask: Binary mask of flood regions
        flood_area_pixels: Total flood area in pixels
        flood_area_percent: Flood area as percentage of frame
        flood_regions: List of detected flood regions
        image_shape: Original image shape
    """
    frame_index: int
    timestamp: float
    flood_detected: bool
    flood_mask: Optional[np.ndarray]
    flood_area_pixels: int
    flood_area_percent: float
    flood_regions: List[FloodRegion] = field(default_factory=list)
    image_shape: Optional[Tuple[int, int, int]] = None
    
    def to_dict(self) -> dict:
        """Convert to dictionary representation."""
        return {
            "frame_index": self.frame_index,
            "timestamp": round(self.timestamp, 3),
            "flood_detected": self.flood_detected,
            "flood_area_pixels": self.flood_area_pixels,
            "flood_area_percent": round(self.flood_area_percent, 2),
            "flood_region_count": len(self.flood_regions),
            "flood_regions": [r.to_dict() for r in self.flood_regions]
        }
    
    def __repr__(self) -> str:
        return (f"FloodResult(frame={self.frame_index}, "
                f"detected={self.flood_detected}, "
                f"area={self.flood_area_percent:.1f}%, "
                f"regions={len(self.flood_regions)})")


class FloodSegmenter:
    """
    Flood/water region segmentation using image processing.
    
    Uses HSV color thresholding to identify water regions.
    Can be extended with ML-based segmentation later.
    """
    
    def __init__(
        self,
        method: str = "color_threshold",
        hsv_lower: List[int] = None,
        hsv_upper: List[int] = None,
        min_area_percent: float = 1.0,
        use_morphology: bool = True,
        morphology_kernel_size: int = 5,
        use_edge_detection: bool = False,
        edge_threshold1: int = 50,
        edge_threshold2: int = 150
    ):
        """
        Initialize flood segmenter.
        
        Args:
            method: Segmentation method ('color_threshold', 'edge_detection')
            hsv_lower: Lower HSV bounds for water color
            hsv_upper: Upper HSV bounds for water color
            min_area_percent: Minimum flood area to report
            use_morphology: Apply morphological operations
            morphology_kernel_size: Kernel size for morphology
            use_edge_detection: Combine with edge detection
            edge_threshold1: Canny edge threshold 1
            edge_threshold2: Canny edge threshold 2
        """
        self.logger = logging.getLogger(__name__)
        self.method = method
        self.hsv_lower = np.array(hsv_lower) if hsv_lower else np.array([90, 50, 50])
        self.hsv_upper = np.array(hsv_upper) if hsv_upper else np.array([140, 255, 255])
        self.min_area_percent = min_area_percent
        self.use_morphology = use_morphology
        self.morphology_kernel_size = morphology_kernel_size
        self.use_edge_detection = use_edge_detection
        self.edge_threshold1 = edge_threshold1
        self.edge_threshold2 = edge_threshold2
        
        self.logger.info(f"Initialized flood segmenter")
        self.logger.info(f"Method: {self.method}")
        self.logger.info(f"HSV range: {self.hsv_lower} to {self.hsv_upper}")
        self.logger.info(f"Min area percent: {self.min_area_percent}%")
    
    def segment(
        self,
        frame: np.ndarray,
        frame_index: int = 0,
        timestamp: float = 0.0
    ) -> FloodResult:
        """
        Segment flood/water regions in a frame.
        
        Args:
            frame: Input image frame (BGR format)
            frame_index: Frame number
            timestamp: Timestamp in seconds
            
        Returns:
            FloodResult containing flood mask and statistics
        """
        if frame is None:
            self.logger.warning("Received None frame")
            return FloodResult(
                frame_index=frame_index,
                timestamp=timestamp,
                flood_detected=False,
                flood_mask=None,
                flood_area_pixels=0,
                flood_area_percent=0.0,
                image_shape=None
            )
        
        # Convert to HSV
        hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
        
        # Create mask based on HSV range
        flood_mask = cv2.inRange(hsv, self.hsv_lower, self.hsv_upper)
        
        # Apply edge detection if enabled
        if self.use_edge_detection:
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            edges = cv2.Canny(gray, self.edge_threshold1, self.edge_threshold2)
            # Combine color mask with edges
            flood_mask = cv2.bitwise_or(flood_mask, edges)
        
        # Apply morphological operations
        if self.use_morphology:
            kernel = cv2.getStructuringElement(
                cv2.MORPH_ELLIPSE,
                (self.morphology_kernel_size, self.morphology_kernel_size)
            )
            # Close operation to fill gaps
            flood_mask = cv2.morphologyEx(flood_mask, cv2.MORPH_CLOSE, kernel)
            # Open operation to remove noise
            flood_mask = cv2.morphologyEx(flood_mask, cv2.MORPH_OPEN, kernel)
        
        # Find contours
        contours, _ = cv2.findContours(
            flood_mask,
            cv2.RETR_EXTERNAL,
            cv2.CHAIN_APPROX_SIMPLE
        )
        
        # Calculate flood statistics
        total_pixels = frame.shape[0] * frame.shape[1]
        flood_area_pixels = int(np.sum(flood_mask > 0))
        flood_area_percent = (flood_area_pixels / total_pixels) * 100 if total_pixels > 0 else 0
        
        # Check if flood detected
        flood_detected = flood_area_percent >= self.min_area_percent
        
        # Identify flood regions
        flood_regions = []
        if flood_detected:
            min_region_pixels = (self.min_area_percent / 100) * total_pixels
            
            for i, contour in enumerate(contours):
                area = cv2.contourArea(contour)
                
                if area < min_region_pixels:
                    continue
                
                # Get bounding box
                x, y, w, h = cv2.boundingRect(contour)
                bbox = [x, y, x + w, y + h]
                
                # Calculate centroid
                M = cv2.moments(contour)
                if M["m00"] != 0:
                    cx = M["m10"] / M["m00"]
                    cy = M["m01"] / M["m00"]
                else:
                    cx, cy = x + w/2, y + h/2
                
                region = FloodRegion(
                    region_id=i,
                    area_pixels=int(area),
                    area_percent=(area / total_pixels) * 100,
                    bbox=bbox,
                    contour=contour,
                    centroid=(cx, cy)
                )
                flood_regions.append(region)
        
        result = FloodResult(
            frame_index=frame_index,
            timestamp=timestamp,
            flood_detected=flood_detected,
            flood_mask=flood_mask,
            flood_area_pixels=flood_area_pixels,
            flood_area_percent=flood_area_percent,
            flood_regions=flood_regions,
            image_shape=frame.shape
        )
        
        return result
    
    def get_mask_overlay(
        self,
        frame: np.ndarray,
        flood_mask: np.ndarray,
        color: Tuple[int, int, int] = (255, 100, 0),
        alpha: float = 0.3
    ) -> np.ndarray:
        """
        Create a colored overlay for flood mask.
        
        Args:
            frame: Original frame
            flood_mask: Binary flood mask
            color: BGR color for overlay
            alpha: Transparency (0.0 to 1.0)
            
        Returns:
            Frame with flood overlay
        """
        overlay = frame.copy()
        
        # Create colored mask
        colored_mask = np.zeros_like(frame)
        colored_mask[flood_mask > 0] = color
        
        # Blend with original
        cv2.addWeighted(colored_mask, alpha, overlay, 1 - alpha, 0, overlay)
        
        return overlay
    
    def get_model_info(self) -> dict:
        """Get information about the segmenter."""
        return {
            "method": self.method,
            "hsv_lower": self.hsv_lower.tolist(),
            "hsv_upper": self.hsv_upper.tolist(),
            "min_area_percent": self.min_area_percent,
            "use_morphology": self.use_morphology,
            "morphology_kernel_size": self.morphology_kernel_size,
            "use_edge_detection": self.use_edge_detection
        }