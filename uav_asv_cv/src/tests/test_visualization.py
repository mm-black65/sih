"""
Tests for visualization components.
"""

import unittest
import numpy as np
import cv2
import sys
from pathlib import Path

# Add project root to path
sys.path.append(str(Path(__file__).parent.parent))

from src.visualization.overlay import DetectionOverlay
from src.visualization.heatmap import HeatmapGenerator, HeatmapResult
from src.tracking.classes import TrackedObject, TrackingResult
from src.analysis.risk import PersonPriority, PriorityLevel


class TestHeatmapGenerator(unittest.TestCase):
    """Test HeatmapGenerator."""
    
    def setUp(self):
        self.generator = HeatmapGenerator(alpha=0.3, kernel_size=30)
        self.frame = np.zeros((480, 640, 3), dtype=np.uint8)
    
    def test_generator_initialization(self):
        self.assertIsNotNone(self.generator)
        self.assertEqual(self.generator.alpha, 0.3)
    
    def test_person_density_heatmap(self):
        positions = [(100, 200), (200, 300), (300, 250)]
        
        result = self.generator.generate_person_density_heatmap(
            self.frame,
            positions,
            frame_index=0,
            timestamp=0.0
        )
        
        self.assertIsNotNone(result)
        self.assertEqual(result.heatmap.shape, self.frame.shape)
        self.assertEqual(result.overlay_frame.shape, self.frame.shape)
    
    def test_empty_heatmap(self):
        result = self.generator.generate_person_density_heatmap(
            self.frame,
            [],
            frame_index=0,
            timestamp=0.0
        )
        
        self.assertIsNotNone(result)
        self.assertEqual(np.max(result.heatmap), 0)
    
    def test_risk_heatmap(self):
        flood_mask = np.zeros((480, 640), dtype=np.uint8)
        flood_mask[200:300, 200:400] = 255
        
        result = self.generator.generate_risk_heatmap(
            self.frame,
            flood_mask,
            frame_index=0,
            timestamp=0.0
        )
        
        self.assertIsNotNone(result)
        self.assertEqual(result.overlay_frame.shape, self.frame.shape)


class TestOverlayExtensions(unittest.TestCase):
    """Test extended overlay methods."""
    
    def setUp(self):
        self.overlay = DetectionOverlay()
        self.frame = np.zeros((480, 640, 3), dtype=np.uint8)
    
    def test_draw_zone_grid(self):
        result = self.overlay.draw_zone_grid(
            self.frame,
            rows=3,
            columns=3
        )
        
        self.assertEqual(result.shape, self.frame.shape)
        # Should be different from original (grid lines added)
        self.assertFalse(np.array_equal(result, self.frame))
    
    def test_draw_risk_banner(self):
        result = self.overlay.draw_risk_banner(
            self.frame,
            risk_level="HIGH",
            risk_score=0.85
        )
        
        self.assertEqual(result.shape, self.frame.shape)
        # Top area should be colored
        self.assertFalse(np.array_equal(result[0:40, :], self.frame[0:40, :]))
    
    def test_draw_priority_labels(self):
        person = TrackedObject(1, 0, "person", 0.9, [100, 200, 150, 300], 0, 0)
        tracking_result = TrackingResult(0, 0.0, [person])
        
        priority = PersonPriority(1, PriorityLevel.HIGH, 0.9, ["near_flood"])
        
        result = self.overlay.draw_priority_labels(
            self.frame,
            tracking_result,
            [priority]
        )
        
        self.assertEqual(result.shape, self.frame.shape)
    
    def test_draw_route_recommendation(self):
        from src.analysis.route import RouteRecommendation
        
        recommendation = RouteRecommendation(
            recommended_zone="A1",
            reason="nearest_safe_zone",
            confidence=0.9
        )
        
        result = self.overlay.draw_route_recommendation(
            self.frame,
            recommendation
        )
        
        self.assertEqual(result.shape, self.frame.shape)


if __name__ == "__main__":
    unittest.main()