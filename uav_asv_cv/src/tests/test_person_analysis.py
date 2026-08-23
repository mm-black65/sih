"""
Tests for person analysis components.
"""

import unittest
import numpy as np
import cv2
from pathlib import Path
import sys

# Add project root to path
sys.path.append(str(Path(__file__).parent.parent))

from src.analysis.people import PersonAnalyzer, PersonAnalysis, MovementState
from src.tracking.classes import TrackedObject, TrackingResult
from src.segmentation.flood import FloodSegmenter, FloodResult
from src.detection.classes import ObjectCategory


class TestMovementState(unittest.TestCase):
    """Test MovementState enum."""
    
    def test_movement_states(self):
        """Test movement state values."""
        self.assertEqual(MovementState.STATIONARY.value, "STATIONARY")
        self.assertEqual(MovementState.MOVING.value, "MOVING")
        self.assertEqual(MovementState.UNKNOWN.value, "UNKNOWN")


class TestPersonAnalysis(unittest.TestCase):
    """Test PersonAnalysis dataclass."""
    
    def test_person_analysis_creation(self):
        """Test creating PersonAnalysis."""
        analysis = PersonAnalysis(
            track_id=1,
            movement_state=MovementState.MOVING,
            position=[100, 200]
        )
        
        self.assertEqual(analysis.track_id, 1)
        self.assertEqual(analysis.movement_state, MovementState.MOVING)
        self.assertEqual(analysis.position, [100, 200])
    
    def test_person_analysis_to_dict(self):
        """Test conversion to dictionary."""
        analysis = PersonAnalysis(
            track_id=1,
            movement_state=MovementState.STATIONARY,
            position=[100, 200],
            near_flood=True,
            distance_to_flood=25.5
        )
        
        analysis_dict = analysis.to_dict()
        
        self.assertEqual(analysis_dict["track_id"], 1)
        self.assertEqual(analysis_dict["movement_state"], "STATIONARY")
        self.assertEqual(analysis_dict["near_flood"], True)
        self.assertEqual(analysis_dict["distance_to_flood"], 25.5)


class TestPersonAnalyzer(unittest.TestCase):
    """Test PersonAnalyzer."""
    
    def setUp(self):
        """Set up test analyzer."""
        self.analyzer = PersonAnalyzer(
            movement_threshold=5.0,
            proximity_threshold=50.0,
            isolation_threshold=100.0,
            group_distance=80.0
        )
    
    def test_analyzer_initialization(self):
        """Test analyzer initialization."""
        self.assertIsNotNone(self.analyzer)
        self.assertEqual(self.analyzer.movement_threshold, 5.0)
    
    def test_analyze_movement_stationary(self):
        """Test stationary movement detection."""
        # Create person with no movement
        person = TrackedObject(
            track_id=1,
            class_id=0,
            class_name="person",
            confidence=0.9,
            bbox=[100, 200, 150, 300],
            first_seen_frame=0,
            last_seen_frame=10
        )
        
        # Add history with same position
        for i in range(10):
            person.update([100, 200, 150, 300], 0.9, i)
        
        movement_state, distance, velocity = self.analyzer._analyze_movement(person)
        
        self.assertEqual(movement_state, MovementState.STATIONARY)
        self.assertEqual(distance, 0.0)
        self.assertEqual(velocity, 0.0)
    
    def test_analyze_movement_moving(self):
        """Test moving movement detection."""
        # Create person with movement
        person = TrackedObject(
            track_id=1,
            class_id=0,
            class_name="person",
            confidence=0.9,
            bbox=[100, 200, 150, 300],
            first_seen_frame=0,
            last_seen_frame=10
        )
        
        # Add history with movement
        for i in range(10):
            x = 100 + i * 10
            person.update([x, 200, x + 50, 300], 0.9, i)
        
        movement_state, distance, velocity = self.analyzer._analyze_movement(person)
        
        self.assertEqual(movement_state, MovementState.MOVING)
        self.assertGreater(distance, 0)
        self.assertGreater(velocity, 0)
    
    def test_analyze_isolation(self):
        """Test isolation analysis."""
        # Create two persons far apart
        person1 = TrackedObject(1, 0, "person", 0.9, [100, 200, 150, 300], 0, 0)
        person2 = TrackedObject(2, 0, "person", 0.9, [500, 200, 550, 300], 0, 0)
        
        all_persons = [person1, person2]
        all_positions = [p.center for p in all_persons]
        
        isolated, distance, group_size = self.analyzer._analyze_isolation(
            person1, all_persons, all_positions
        )
        
        self.assertTrue(isolated)
        self.assertGreater(distance, 100)
        self.assertEqual(group_size, 1)
    
    def test_analyze_group(self):
        """Test group detection."""
        # Create two persons close together
        person1 = TrackedObject(1, 0, "person", 0.9, [100, 200, 150, 300], 0, 0)
        person2 = TrackedObject(2, 0, "person", 0.9, [130, 210, 180, 310], 0, 0)
        
        all_persons = [person1, person2]
        all_positions = [p.center for p in all_persons]
        
        isolated, distance, group_size = self.analyzer._analyze_isolation(
            person1, all_persons, all_positions
        )
        
        self.assertFalse(isolated)
        self.assertLess(distance, 100)
        self.assertEqual(group_size, 2)
    
    def test_analyze_flood_proximity(self):
        """Test flood proximity analysis."""
        # Create flood mask
        flood_mask = np.zeros((480, 640), dtype=np.uint8)
        flood_mask[100:200, 100:200] = 255  # Flood region
        
        flood_result = FloodResult(
            frame_index=0,
            timestamp=0.0,
            flood_detected=True,
            flood_mask=flood_mask,
            flood_area_pixels=10000,
            flood_area_percent=5.0,
            flood_regions=[]
        )
        
        # Create person near flood
        person = TrackedObject(1, 0, "person", 0.9, [120, 220, 170, 320], 0, 0)
        
        near_flood, distance, proximity = self.analyzer._analyze_flood_proximity(
            person, flood_result
        )
        
        self.assertIsNotNone(near_flood)
        self.assertIsInstance(distance, float)
        self.assertIn(proximity, ["HIGH", "MEDIUM", "LOW", "N/A"])
    
    def test_analyze_without_flood(self):
        """Test analysis without flood data."""
        person = TrackedObject(1, 0, "person", 0.9, [100, 200, 150, 300], 0, 0)
        
        near_flood, distance, proximity = self.analyzer._analyze_flood_proximity(
            person, None
        )
        
        self.assertFalse(near_flood)
        self.assertEqual(distance, float('inf'))
        self.assertEqual(proximity, "N/A")


if __name__ == "__main__":
    unittest.main()