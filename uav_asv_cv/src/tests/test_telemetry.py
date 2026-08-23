"""
Tests for telemetry components.
"""

import unittest
import numpy as np
import sys
from pathlib import Path
import json
import tempfile

# Add project root to path
sys.path.append(str(Path(__file__).parent.parent))

from src.telemetry.schema import TelemetrySchema, SceneData
from src.telemetry.packet import TelemetryPacketBuilder
from src.telemetry.events import EventGenerator, Event, EventType
from src.tracking.classes import TrackedObject, TrackingResult
from src.segmentation.flood import FloodResult
from src.analysis.risk import RiskAssessment, PersonPriority, RiskLevel, PriorityLevel


class TestTelemetrySchema(unittest.TestCase):
    """Test TelemetrySchema."""
    
    def test_schema_validation(self):
        """Test schema validation."""
        valid_packet = {
            "mission_id": "UAV-001",
            "timestamp": 42.52,
            "frame": 1275,
            "scene": {
                "people": 8,
                "flood_percent": 64.2
            }
        }
        
        self.assertTrue(TelemetrySchema.validate(valid_packet))
    
    def test_invalid_packet(self):
        """Test invalid packet."""
        invalid_packet = {
            "mission_id": "UAV-001",
            "timestamp": 42.52
            # Missing frame and scene
        }
        
        self.assertFalse(TelemetrySchema.validate(invalid_packet))
    
    def test_schema_definition(self):
        """Test schema definition."""
        definition = TelemetrySchema.get_schema_definition()
        
        self.assertIn("version", definition)
        self.assertIn("required_fields", definition)
        self.assertIn("example", definition)


class TestTelemetryPacketBuilder(unittest.TestCase):
    """Test TelemetryPacketBuilder."""
    
    def setUp(self):
        self.builder = TelemetryPacketBuilder(mission_id="TEST-001")
    
    def test_builder_initialization(self):
        self.assertIsNotNone(self.builder)
        self.assertEqual(self.builder.mission_id, "TEST-001")
    
    def test_build_packet_empty(self):
        packet = self.builder.build_packet(
            frame_index=0,
            timestamp=0.0
        )
        
        self.assertIn("mission_id", packet)
        self.assertIn("timestamp", packet)
        self.assertIn("frame", packet)
        self.assertIn("scene", packet)
        self.assertEqual(packet["mission_id"], "TEST-001")
        self.assertEqual(packet["frame"], 0)
    
    def test_build_packet_with_tracking(self):
        person = TrackedObject(1, 0, "person", 0.9, [100, 200, 150, 300], 0, 0)
        tracking_result = TrackingResult(
            frame_index=0,
            timestamp=0.0,
            tracked_objects=[person]
        )
        
        packet = self.builder.build_packet(
            frame_index=0,
            timestamp=0.0,
            tracking_result=tracking_result
        )
        
        self.assertIn("scene", packet)
        self.assertEqual(packet["scene"]["people"], 1)
        self.assertIn("tracks", packet)
        self.assertEqual(len(packet["tracks"]), 1)
    
    def test_build_packet_with_flood(self):
        flood_result = FloodResult(
            frame_index=0,
            timestamp=0.0,
            flood_detected=True,
            flood_mask=np.ones((100, 100), dtype=np.uint8),
            flood_area_pixels=5000,
            flood_area_percent=50.0
        )
        
        packet = self.builder.build_packet(
            frame_index=0,
            timestamp=0.0,
            flood_result=flood_result
        )
        
        self.assertIn("flood", packet)
        self.assertEqual(packet["flood"]["flood_detected"], True)
        self.assertEqual(packet["scene"]["flood_percent"], 50.0)
    
    def test_build_packet_with_risk(self):
        risk = RiskAssessment(
            risk_level=RiskLevel.HIGH,
            score=0.85,
            reasons=["high_flood_coverage"]
        )
        
        packet = self.builder.build_packet(
            frame_index=0,
            timestamp=0.0,
            risk_assessment=risk
        )
        
        self.assertIn("risk", packet)
        self.assertEqual(packet["risk"]["level"], "HIGH")
        self.assertEqual(packet["risk"]["score"], 0.85)


class TestEventGenerator(unittest.TestCase):
    """Test EventGenerator."""
    
    def setUp(self):
        self.generator = EventGenerator(debounce_frames=5)
    
    def test_generator_initialization(self):
        self.assertIsNotNone(self.generator)
        self.assertEqual(self.generator.debounce_frames, 5)
    
    def test_person_detected_event(self):
        person = TrackedObject(1, 0, "person", 0.9, [100, 200, 150, 300], 0, 0)
        tracking_result = TrackingResult(0, 0.0, [person])
        
        events = self.generator.generate_events(
            frame_index=0,
            timestamp=0.0,
            tracking_result=tracking_result
        )
        
        self.assertGreater(len(events), 0)
        self.assertEqual(events[0].event_type, EventType.PERSON_DETECTED)
        self.assertEqual(events[0].track_id, 1)
    
    def test_event_debouncing(self):
        person = TrackedObject(1, 0, "person", 0.9, [100, 200, 150, 300], 0, 0)
        tracking_result = TrackingResult(0, 0.0, [person])
        
        # First frame - event generated
        events1 = self.generator.generate_events(0, 0.0, tracking_result)
        
        # Second frame - should not generate same event
        events2 = self.generator.generate_events(1, 0.033, tracking_result)
        
        person_detected_events = [
            e for e in events2 
            if e.event_type == EventType.PERSON_DETECTED
        ]
        self.assertEqual(len(person_detected_events), 0)
    
    def test_high_priority_event(self):
        priority = PersonPriority(1, PriorityLevel.HIGH, 0.9, ["near_flood"])
        
        events = self.generator.generate_events(
            frame_index=0,
            timestamp=0.0,
            person_priorities=[priority]
        )
        
        high_priority_events = [
            e for e in events 
            if e.event_type == EventType.HIGH_PRIORITY_PERSON
        ]
        self.assertGreater(len(high_priority_events), 0)
    
    def test_save_events(self):
        # Generate some events
        person = TrackedObject(1, 0, "person", 0.9, [100, 200, 150, 300], 0, 0)
        tracking_result = TrackingResult(0, 0.0, [person])
        self.generator.generate_events(0, 0.0, tracking_result)
        
        # Save events
        temp_dir = tempfile.mkdtemp()
        output_path = Path(temp_dir) / "events.json"
        self.generator.save_events(output_path)
        
        self.assertTrue(output_path.exists())
        
        with open(output_path, 'r') as f:
            data = json.load(f)
        
        self.assertIn("total_events", data)
        self.assertGreater(data["total_events"], 0)


if __name__ == "__main__":
    unittest.main()