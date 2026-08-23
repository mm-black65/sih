"""
Tests for zone and route analysis.
"""

import unittest
import numpy as np
import sys
from pathlib import Path

# Add project root to path
sys.path.append(str(Path(__file__).parent.parent))

from src.analysis.zones import ZoneAnalyzer, Zone, ZoneAnalysisResult, ZoneState
from src.analysis.route import RouteAnalyzer, RouteRecommendation
from src.segmentation.flood import FloodResult, FloodSegmenter
from src.tracking.classes import TrackedObject, TrackingResult
from src.analysis.risk import PersonPriority, PriorityLevel
from src.detection.classes import ObjectCategory


class TestZoneState(unittest.TestCase):
    """Test ZoneState enum."""
    
    def test_zone_states(self):
        self.assertEqual(ZoneState.SAFE.value, "SAFE")
        self.assertEqual(ZoneState.FLOODED.value, "FLOODED")
        self.assertEqual(ZoneState.HIGH_PRIORITY.value, "HIGH_PRIORITY")
        self.assertEqual(ZoneState.UNKNOWN.value, "UNKNOWN")


class TestZone(unittest.TestCase):
    """Test Zone dataclass."""
    
    def test_zone_creation(self):
        zone = Zone(
            zone_id="A1",
            row=0,
            column=0,
            bbox=[0, 0, 100, 100]
        )
        
        self.assertEqual(zone.zone_id, "A1")
        self.assertEqual(zone.row, 0)
        self.assertEqual(zone.column, 0)
        self.assertEqual(zone.state, ZoneState.UNKNOWN)
    
    def test_zone_to_dict(self):
        zone = Zone(
            zone_id="B2",
            row=1,
            column=1,
            bbox=[100, 100, 200, 200],
            state=ZoneState.FLOODED,
            flood_percent=45.5
        )
        
        zone_dict = zone.to_dict()
        
        self.assertEqual(zone_dict["zone_id"], "B2")
        self.assertEqual(zone_dict["state"], "FLOODED")
        self.assertEqual(zone_dict["flood_percent"], 45.5)


class TestZoneAnalyzer(unittest.TestCase):
    """Test ZoneAnalyzer."""
    
    def setUp(self):
        self.analyzer = ZoneAnalyzer(rows=3, columns=3)
        self.frame = np.zeros((480, 640, 3), dtype=np.uint8)
    
    def test_analyzer_initialization(self):
        self.assertIsNotNone(self.analyzer)
        self.assertEqual(self.analyzer.rows, 3)
        self.assertEqual(self.analyzer.columns, 3)
    
    def test_analyze_empty_frame(self):
        result = self.analyzer.analyze(
            self.frame,
            flood_result=None,
            tracking_result=None,
            frame_index=0,
            timestamp=0.0
        )
        
        self.assertIsNotNone(result)
        self.assertEqual(len(result.zones), 9)  # 3x3 grid
    
    def test_analyze_with_flood(self):
        # Create flood mask
        flood_mask = np.zeros((480, 640), dtype=np.uint8)
        flood_mask[0:160, 0:213] = 255  # Flood in A1 zone
        
        flood_result = FloodResult(
            frame_index=0,
            timestamp=0.0,
            flood_detected=True,
            flood_mask=flood_mask,
            flood_area_pixels=10000,
            flood_area_percent=50.0
        )
        
        result = self.analyzer.analyze(
            self.frame,
            flood_result=flood_result,
            tracking_result=None,
            frame_index=0,
            timestamp=0.0
        )
        
        # Find A1 zone
        zone_a1 = result.get_zone_by_id("A1")
        self.assertIsNotNone(zone_a1)
        self.assertGreater(zone_a1.flood_percent, 50)
        self.assertEqual(zone_a1.state, ZoneState.FLOODED)
    
    def test_analyze_with_people(self):
        # Create tracked persons
        person1 = TrackedObject(1, 0, "person", 0.9, [100, 100, 150, 200], 0, 0)
        person2 = TrackedObject(2, 0, "person", 0.9, [400, 300, 450, 400], 0, 0)
        
        tracking_result = TrackingResult(
            frame_index=0,
            timestamp=0.0,
            tracked_objects=[person1, person2]
        )
        
        # Create priorities
        priorities = [
            PersonPriority(1, PriorityLevel.HIGH, 0.9, ["near_flood"]),
            PersonPriority(2, PriorityLevel.LOW, 0.1, ["safe"])
        ]
        
        result = self.analyzer.analyze(
            self.frame,
            flood_result=None,
            tracking_result=tracking_result,
            person_priorities=priorities,
            frame_index=0,
            timestamp=0.0
        )
        
        # Check zones with people
        zones_with_people = [z for z in result.zones if z.people_count > 0]
        self.assertEqual(len(zones_with_people), 2)
        
        # Check high priority zone
        high_priority_zones = result.get_high_priority_zones()
        self.assertGreater(len(high_priority_zones), 0)
    
    def test_get_safe_zones(self):
        result = self.analyzer.analyze(
            self.frame,
            flood_result=None,
            tracking_result=None,
            frame_index=0,
            timestamp=0.0
        )
        
        safe_zones = result.get_safe_zones()
        self.assertEqual(len(safe_zones), 9)  # All safe with no flood
    
    def test_zone_summary(self):
        result = self.analyzer.analyze(
            self.frame,
            flood_result=None,
            tracking_result=None,
            frame_index=0,
            timestamp=0.0
        )
        
        summary = self.analyzer.get_zone_summary(result)
        
        self.assertIn("total_zones", summary)
        self.assertIn("safe_zones", summary)
        self.assertEqual(summary["total_zones"], 9)


class TestRouteAnalyzer(unittest.TestCase):
    """Test RouteAnalyzer."""
    
    def setUp(self):
        self.analyzer = RouteAnalyzer()
        self.frame = np.zeros((480, 640, 3), dtype=np.uint8)
        self.zone_analyzer = ZoneAnalyzer(rows=3, columns=3)
    
    def test_analyzer_initialization(self):
        self.assertIsNotNone(self.analyzer)
        self.assertTrue(self.analyzer.recommend_safe_zone)
    
    def test_analyze_safe_scene(self):
        # All zones safe
        zone_result = self.zone_analyzer.analyze(
            self.frame,
            flood_result=None,
            tracking_result=None,
            frame_index=0,
            timestamp=0.0
        )
        
        recommendation = self.analyzer.analyze(zone_result)
        
        self.assertIsNotNone(recommendation)
        self.assertNotEqual(recommendation.recommended_zone, "N/A")
        self.assertGreater(len(recommendation.safe_zones), 0)
    
    def test_analyze_flooded_scene(self):
        # Create flood mask covering most of frame
        flood_mask = np.ones((480, 640), dtype=np.uint8) * 255
        flood_mask[400:480, 0:640] = 0  # Leave bottom row safe
        
        flood_result = FloodResult(
            frame_index=0,
            timestamp=0.0,
            flood_detected=True,
            flood_mask=flood_mask,
            flood_area_pixels=40000,
            flood_area_percent=80.0
        )
        
        zone_result = self.zone_analyzer.analyze(
            self.frame,
            flood_result=flood_result,
            tracking_result=None,
            frame_index=0,
            timestamp=0.0
        )
        
        recommendation = self.analyzer.analyze(zone_result)
        
        self.assertIsNotNone(recommendation)
        self.assertGreater(len(recommendation.avoid_zones), 0)
    
    def test_route_summary(self):
        zone_result = self.zone_analyzer.analyze(
            self.frame,
            flood_result=None,
            tracking_result=None,
            frame_index=0,
            timestamp=0.0
        )
        
        recommendation = self.analyzer.analyze(zone_result)
        summary = self.analyzer.get_route_summary(recommendation)
        
        self.assertIn("recommended_zone", summary)
        self.assertIn("reason", summary)
        self.assertIn("confidence", summary)


if __name__ == "__main__":
    unittest.main()