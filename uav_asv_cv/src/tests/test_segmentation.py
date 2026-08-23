"""
Tests for flood segmentation components.
"""

import unittest
import numpy as np
import cv2
from pathlib import Path
import sys
import tempfile

# Add project root to path
sys.path.append(str(Path(__file__).parent.parent))

from src.segmentation.flood import FloodSegmenter, FloodResult, FloodRegion


class TestFloodSegmenter(unittest.TestCase):
    """Test cases for FloodSegmenter."""
    
    def setUp(self):
        """Set up test segmenter."""
        self.segmenter = FloodSegmenter(
            method="color_threshold",
            hsv_lower=[90, 50, 50],
            hsv_upper=[140, 255, 255],
            min_area_percent=1.0,
            use_morphology=True
        )
    
    def test_segmenter_initialization(self):
        """Test segmenter initialization."""
        self.assertIsNotNone(self.segmenter)
        self.assertEqual(self.segmenter.method, "color_threshold")
    
    def test_segment_blue_frame(self):
        """Test segmentation on blue (water-like) frame."""
        # Create a frame with blue region
        frame = np.zeros((480, 640, 3), dtype=np.uint8)
        # Add blue region (BGR format - blue is [255, 0, 0])
        frame[200:400, 100:500] = [200, 100, 50]  # Water-like color
        
        result = self.segmenter.segment(frame, frame_index=0, timestamp=0.0)
        
        self.assertIsNotNone(result)
        self.assertTrue(result.flood_detected)
        self.assertGreater(result.flood_area_percent, 0)
        self.assertIsNotNone(result.flood_mask)
    
    def test_segment_black_frame(self):
        """Test segmentation on black frame."""
        frame = np.zeros((480, 640, 3), dtype=np.uint8)
        
        result = self.segmenter.segment(frame, frame_index=0, timestamp=0.0)
        
        self.assertIsNotNone(result)
        self.assertFalse(result.flood_detected)
        self.assertEqual(result.flood_area_percent, 0)
    
    def test_flood_result_to_dict(self):
        """Test FloodResult conversion to dictionary."""
        result = FloodResult(
            frame_index=0,
            timestamp=0.0,
            flood_detected=True,
            flood_mask=np.zeros((10, 10), dtype=np.uint8),
            flood_area_pixels=100,
            flood_area_percent=25.5,
            flood_regions=[],
            image_shape=(10, 10, 3)
        )
        
        result_dict = result.to_dict()
        
        self.assertEqual(result_dict["flood_detected"], True)
        self.assertEqual(result_dict["flood_area_percent"], 25.5)
        self.assertEqual(result_dict["flood_region_count"], 0)
    
    def test_flood_region(self):
        """Test FloodRegion creation."""
        region = FloodRegion(
            region_id=0,
            area_pixels=5000,
            area_percent=10.0,
            bbox=[100, 200, 300, 400],
            contour=np.array([[100, 200], [300, 200], [300, 400], [100, 400]]),
            centroid=(200, 300)
        )
        
        self.assertEqual(region.region_id, 0)
        self.assertEqual(region.area_pixels, 5000)
        self.assertEqual(region.centroid, (200, 300))
    
    def test_get_model_info(self):
        """Test getting model information."""
        info = self.segmenter.get_model_info()
        
        self.assertIn("method", info)
        self.assertIn("hsv_lower", info)
        self.assertIn("hsv_upper", info)
        self.assertIn("min_area_percent", info)
    
    def test_segment_with_regions(self):
        """Test segmentation with multiple water regions."""
        frame = np.zeros((480, 640, 3), dtype=np.uint8)
        # Add two separate blue regions
        frame[100:200, 100:200] = [200, 100, 50]
        frame[300:400, 400:500] = [180, 80, 40]
        
        result = self.segmenter.segment(frame, frame_index=0, timestamp=0.0)
        
        self.assertTrue(result.flood_detected)
        self.assertGreater(len(result.flood_regions), 0)


class TestFloodIntegration(unittest.TestCase):
    """Test integration with other components."""
    
    def test_flood_with_overlay(self):
        """Test flood overlay on frame."""
        from src.visualization.overlay import DetectionOverlay
        
        segmenter = FloodSegmenter(min_area_percent=1.0)
        overlay = DetectionOverlay()
        
        # Create test frame
        frame = np.zeros((480, 640, 3), dtype=np.uint8)
        frame[200:400, 100:500] = [200, 100, 50]  # Water-like
        
        # Segment
        result = segmenter.segment(frame, 0, 0.0)
        
        # Draw overlay
        frame_with_flood = overlay.draw_flood_overlay(frame, result)
        
        self.assertEqual(frame_with_flood.shape, frame.shape)


if __name__ == "__main__":
    unittest.main()