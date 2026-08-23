"""
Tests for tracking components.
"""

import unittest
import numpy as np
import cv2
from pathlib import Path
import sys
import tempfile

# Add project root to path
sys.path.append(str(Path(__file__).parent.parent))

from src.tracking.classes import TrackedObject, TrackingResult
from src.tracking.tracker import MultiObjectTracker
from src.detection.classes import Detection, ObjectCategory


class TestTrackedObject(unittest.TestCase):
    """Test cases for TrackedObject."""
    
    def test_tracked_object_creation(self):
        """Test creating a TrackedObject."""
        track = TrackedObject(
            track_id=1,
            class_id=0,
            class_name="person",
            confidence=0.9,
            bbox=[100, 150, 200, 300],
            first_seen_frame=0,
            last_seen_frame=0
        )
        
        self.assertEqual(track.track_id, 1)
        self.assertEqual(track.class_name, "person")
        self.assertEqual(track.confidence, 0.9)
        self.assertEqual(track.bbox, [100, 150, 200, 300])
        self.assertEqual(track.category, ObjectCategory.PERSON)
    
    def test_tracked_object_update(self):
        """Test updating a TrackedObject."""
        track = TrackedObject(
            track_id=1,
            class_id=0,
            class_name="person",
            confidence=0.9,
            bbox=[100, 150, 200, 300],
            first_seen_frame=0,
            last_seen_frame=0
        )
        
        # Update with new position
        track.update([110, 160, 210, 310], 0.85, 1)
        
        self.assertEqual(track.bbox, [110, 160, 210, 310])
        self.assertEqual(track.confidence, 0.85)
        self.assertEqual(track.last_seen_frame, 1)
        self.assertEqual(len(track.position_history), 2)
    
    def test_movement_distance(self):
        """Test movement distance calculation."""
        track = TrackedObject(
            track_id=1,
            class_id=0,
            class_name="person",
            confidence=0.9,
            bbox=[100, 100, 150, 200],
            first_seen_frame=0,
            last_seen_frame=0
        )
        
        # Update with known positions
        track.update([110, 100, 160, 200], 0.9, 1)  # Move 10px right
        track.update([110, 110, 160, 210], 0.9, 2)  # Move 10px down
        track.update([100, 110, 150, 210], 0.9, 3)  # Move 10px left
        
        # Total movement: 10 + 10 + 10 = 30 pixels
        self.assertAlmostEqual(track.get_movement_distance(), 30.0, places=1)
    
    def test_average_velocity(self):
        """Test average velocity calculation."""
        track = TrackedObject(
            track_id=1,
            class_id=0,
            class_name="person",
            confidence=0.9,
            bbox=[100, 100, 150, 200],
            first_seen_frame=0,
            last_seen_frame=0
        )
        
        # 3 updates, each moving 10 pixels
        track.update([110, 100, 160, 200], 0.9, 1)
        track.update([110, 110, 160, 210], 0.9, 2)
        track.update([100, 110, 150, 210], 0.9, 3)
        
        # Average velocity = total distance / number of intervals
        # = 30 / 3 = 10 pixels/frame
        self.assertAlmostEqual(track.get_average_velocity(), 10.0, places=1)
    
    def test_track_duration(self):
        """Test track duration calculation."""
        track = TrackedObject(
            track_id=1,
            class_id=0,
            class_name="person",
            confidence=0.9,
            bbox=[100, 150, 200, 300],
            first_seen_frame=10,
            last_seen_frame=10
        )
        
        track.update([100, 150, 200, 300], 0.9, 20)
        
        self.assertEqual(track.track_duration, 11)  # Frames 10 to 20 inclusive


class TestTrackingResult(unittest.TestCase):
    """Test cases for TrackingResult."""
    
    def test_tracking_result_creation(self):
        """Test creating a TrackingResult."""
        tracks = [
            TrackedObject(1, 0, "person", 0.9, [10, 10, 50, 100], 0, 0),
            TrackedObject(2, 2, "car", 0.8, [200, 150, 300, 250], 0, 0)
        ]
        
        result = TrackingResult(
            frame_index=10,
            timestamp=0.33,
            tracked_objects=tracks,
            image_shape=(480, 640, 3)
        )
        
        self.assertEqual(result.count, 2)
        self.assertEqual(result.person_count, 1)
        self.assertEqual(result.vehicle_count, 1)
        self.assertEqual(result.frame_index, 10)
    
    def test_get_track_by_id(self):
        """Test getting track by ID."""
        tracks = [
            TrackedObject(1, 0, "person", 0.9, [10, 10, 50, 100], 0, 0),
            TrackedObject(2, 2, "car", 0.8, [200, 150, 300, 250], 0, 0)
        ]
        
        result = TrackingResult(0, 0.0, tracks)
        
        track = result.get_track_by_id(1)
        self.assertIsNotNone(track)
        self.assertEqual(track.class_name, "person")
        
        track = result.get_track_by_id(99)
        self.assertIsNone(track)
    
    def test_get_tracks_by_class(self):
        """Test getting tracks by class."""
        tracks = [
            TrackedObject(1, 0, "person", 0.9, [10, 10, 50, 100], 0, 0),
            TrackedObject(2, 0, "person", 0.8, [60, 20, 100, 120], 0, 0),
            TrackedObject(3, 2, "car", 0.7, [200, 150, 300, 250], 0, 0)
        ]
        
        result = TrackingResult(0, 0.0, tracks)
        
        persons = result.get_tracks_by_class("person")
        cars = result.get_tracks_by_class("car")
        
        self.assertEqual(len(persons), 2)
        self.assertEqual(len(cars), 1)


class TestMultiObjectTracker(unittest.TestCase):
    """Test cases for MultiObjectTracker."""
    
    def setUp(self):
        """Set up test tracker."""
        self.tracker = MultiObjectTracker(
            algorithm="bytetrack",
            track_buffer=5,
            match_thresh=0.5,
            new_track_thresh=0.5,
            min_track_length=1
        )
    
    def test_tracker_initialization(self):
        """Test tracker initialization."""
        self.assertIsNotNone(self.tracker)
        self.assertEqual(self.tracker.algorithm, "bytetrack")
    
    def test_tracker_update_empty(self):
        """Test tracker update with no detections."""
        result = self.tracker.update([], 0, 0.0)
        
        self.assertIsNotNone(result)
        self.assertEqual(result.count, 0)
    
    def test_tracker_create_track(self):
        """Test creating a track from detection."""
        detections = [
            Detection(0, "person", 0.9, [100, 150, 200, 300])
        ]
        
        result = self.tracker.update(detections, 0, 0.0)
        
        self.assertEqual(result.count, 1)
        self.assertEqual(result.person_count, 1)
        
        track = result.tracked_objects[0]
        self.assertEqual(track.track_id, 0)
        self.assertEqual(track.class_name, "person")
    
    def test_tracker_maintains_track(self):
        """Test that tracker maintains track across frames."""
        # Frame 0
        detections = [Detection(0, "person", 0.9, [100, 150, 200, 300])]
        result1 = self.tracker.update(detections, 0, 0.0)
        track_id_1 = result1.tracked_objects[0].track_id
        
        # Frame 1 - similar position
        detections = [Detection(0, "person", 0.85, [105, 155, 205, 305])]
        result2 = self.tracker.update(detections, 1, 0.033)
        
        self.assertEqual(result2.count, 1)
        self.assertEqual(result2.tracked_objects[0].track_id, track_id_1)
    
    def test_tracker_multiple_objects(self):
        """Test tracking multiple objects."""
        # Frame 0 - two persons
        detections = [
            Detection(0, "person", 0.9, [100, 150, 200, 300]),
            Detection(0, "person", 0.85, [400, 150, 500, 300])
        ]
        result = self.tracker.update(detections, 0, 0.0)
        
        self.assertEqual(result.count, 2)
        self.assertEqual(result.person_count, 2)
        
        # Should have two different track IDs
        track_ids = [t.track_id for t in result.tracked_objects]
        self.assertEqual(len(set(track_ids)), 2)
    
    def test_tracker_statistics(self):
        """Test tracker statistics."""
        # Add some tracks
        detections = [Detection(0, "person", 0.9, [100, 150, 200, 300])]
        self.tracker.update(detections, 0, 0.0)
        
        stats = self.tracker.get_track_statistics()
        
        self.assertIn("algorithm", stats)
        self.assertIn("total_tracks_created", stats)
        self.assertIn("active_tracks", stats)
        self.assertEqual(stats["total_tracks_created"], 1)


if __name__ == "__main__":
    unittest.main()