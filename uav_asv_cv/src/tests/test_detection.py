"""
Tests for detection components.
"""

import unittest
import numpy as np
import cv2
from pathlib import Path
import sys
import tempfile

# Add project root to path
sys.path.append(str(Path(__file__).parent.parent))

from src.detection.classes import Detection, DetectionResult, ObjectCategory
from src.detection.detector import ObjectDetector


class TestDetectionClasses(unittest.TestCase):
    """Test cases for detection data structures."""
    
    def test_detection_creation(self):
        """Test creating a Detection object."""
        detection = Detection(
            class_id=0,
            class_name="person",
            confidence=0.85,
            bbox=[100, 150, 200, 300]
        )
        
        self.assertEqual(detection.class_name, "person")
        self.assertEqual(detection.confidence, 0.85)
        self.assertEqual(detection.bbox, [100, 150, 200, 300])
        self.assertEqual(detection.category, ObjectCategory.PERSON)
    
    def test_detection_categorization(self):
        """Test automatic object categorization."""
        # Person
        person = Detection(0, "person", 0.9, [0, 0, 10, 10])
        self.assertEqual(person.category, ObjectCategory.PERSON)
        
        # Vehicle
        car = Detection(2, "car", 0.9, [0, 0, 10, 10])
        self.assertEqual(car.category, ObjectCategory.VEHICLE)
        
        # Watercraft
        boat = Detection(8, "boat", 0.9, [0, 0, 10, 10])
        self.assertEqual(boat.category, ObjectCategory.WATERCRAFT)
    
    def test_detection_properties(self):
        """Test Detection property calculations."""
        detection = Detection(
            class_id=0,
            class_name="person",
            confidence=0.85,
            bbox=[100, 150, 200, 300]
        )
        
        # Test center calculation
        center = detection.center
        self.assertEqual(center, [150.0, 225.0])
        
        # Test width and height
        self.assertEqual(detection.width, 100)
        self.assertEqual(detection.height, 150)
        
        # Test area
        self.assertEqual(detection.area, 15000)
        
        # Test aspect ratio
        self.assertAlmostEqual(detection.aspect_ratio, 100/150)
    
    def test_detection_to_dict(self):
        """Test conversion to dictionary."""
        detection = Detection(
            class_id=0,
            class_name="person",
            confidence=0.85,
            bbox=[100, 150, 200, 300]
        )
        
        detection_dict = detection.to_dict()
        
        self.assertEqual(detection_dict["class_name"], "person")
        self.assertEqual(detection_dict["confidence"], 0.85)
        self.assertEqual(detection_dict["bbox"], [100, 150, 200, 300])
        self.assertEqual(detection_dict["category"], "person")
        self.assertIn("center", detection_dict)
        self.assertIn("width", detection_dict)
        self.assertIn("height", detection_dict)
    
    def test_detection_result(self):
        """Test DetectionResult container."""
        detections = [
            Detection(0, "person", 0.9, [10, 10, 50, 100]),
            Detection(0, "person", 0.7, [60, 20, 100, 120]),
            Detection(2, "car", 0.8, [200, 150, 300, 250]),
            Detection(8, "boat", 0.85, [400, 300, 500, 380])
        ]
        
        result = DetectionResult(
            frame_index=10,
            timestamp=0.33,
            detections=detections,
            image_shape=(480, 640, 3)
        )
        
        self.assertEqual(result.count, 4)
        self.assertEqual(result.person_count, 2)
        self.assertEqual(result.vehicle_count, 1)
        self.assertEqual(result.watercraft_count, 1)
        self.assertEqual(result.frame_index, 10)
    
    def test_get_detections_by_class(self):
        """Test filtering detections by class."""
        detections = [
            Detection(0, "person", 0.9, [10, 10, 50, 100]),
            Detection(2, "car", 0.8, [60, 20, 100, 120]),
            Detection(2, "car", 0.7, [200, 150, 300, 250])
        ]
        
        result = DetectionResult(
            frame_index=0,
            timestamp=0.0,
            detections=detections,
            image_shape=(480, 640, 3)
        )
        
        persons = result.get_detections_by_class("person")
        cars = result.get_detections_by_class("car")
        
        self.assertEqual(len(persons), 1)
        self.assertEqual(len(cars), 2)
    
    def test_get_detections_by_category(self):
        """Test filtering detections by category."""
        detections = [
            Detection(0, "person", 0.9, [10, 10, 50, 100]),
            Detection(2, "car", 0.8, [60, 20, 100, 120]),
            Detection(8, "boat", 0.7, [200, 150, 300, 250])
        ]
        
        result = DetectionResult(
            frame_index=0,
            timestamp=0.0,
            detections=detections,
            image_shape=(480, 640, 3)
        )
        
        persons = result.get_detections_by_category(ObjectCategory.PERSON)
        vehicles = result.get_detections_by_category(ObjectCategory.VEHICLE)
        watercraft = result.get_detections_by_category(ObjectCategory.WATERCRAFT)
        
        self.assertEqual(len(persons), 1)
        self.assertEqual(len(vehicles), 1)
        self.assertEqual(len(watercraft), 1)
    
    def test_class_summary(self):
        """Test class summary generation."""
        detections = [
            Detection(0, "person", 0.9, [10, 10, 50, 100]),
            Detection(0, "person", 0.8, [60, 20, 100, 120]),
            Detection(2, "car", 0.7, [200, 150, 300, 250])
        ]
        
        result = DetectionResult(
            frame_index=0,
            timestamp=0.0,
            detections=detections,
            image_shape=(480, 640, 3)
        )
        
        summary = result.get_class_summary()
        
        self.assertEqual(summary["person"], 2)
        self.assertEqual(summary["car"], 1)
    
    def test_category_summary(self):
        """Test category summary generation."""
        detections = [
            Detection(0, "person", 0.9, [10, 10, 50, 100]),
            Detection(2, "car", 0.8, [60, 20, 100, 120]),
            Detection(8, "boat", 0.7, [200, 150, 300, 250])
        ]
        
        result = DetectionResult(
            frame_index=0,
            timestamp=0.0,
            detections=detections,
            image_shape=(480, 640, 3)
        )
        
        summary = result.get_category_summary()
        
        self.assertEqual(summary["person"], 1)
        self.assertEqual(summary["vehicle"], 1)
        self.assertEqual(summary["watercraft"], 1)


class TestObjectDetector(unittest.TestCase):
    """Test cases for ObjectDetector."""
    
    @classmethod
    def setUpClass(cls):
        """Set up test detector."""
        try:
            cls.detector = ObjectDetector(
                model_path="yolov8n.pt",
                confidence_threshold=0.4,
                target_classes=["person", "car", "boat"],
                device="cpu"
            )
            cls.detector_available = True
        except Exception:
            cls.detector_available = False
    
    def setUp(self):
        """Check if detector is available."""
        if not self.detector_available:
            self.skipTest("YOLO model not available")
    
    def test_detector_initialization(self):
        """Test detector initialization."""
        self.assertIsNotNone(self.detector)
        self.assertIsNotNone(self.detector.model)
    
    def test_detect_empty_frame(self):
        """Test detection on empty frame."""
        # Create a black frame
        frame = np.zeros((480, 640, 3), dtype=np.uint8)
        
        result = self.detector.detect(frame, frame_index=0, timestamp=0.0)
        
        self.assertIsNotNone(result)
        self.assertEqual(result.frame_index, 0)
        self.assertEqual(result.timestamp, 0.0)
        self.assertIsInstance(result.detections, list)
    
    def test_model_info(self):
        """Test getting model information."""
        info = self.detector.get_model_info()
        
        self.assertIn("model_type", info)
        self.assertIn("target_classes", info)
        self.assertIn("confidence_threshold", info)
        self.assertIn("class_confidence_thresholds", info)
        self.assertIn("enabled_classes", info)
    
    def test_target_classes(self):
        """Test that target classes are set correctly."""
        self.assertIn("person", self.detector.target_classes)
        self.assertIn("car", self.detector.target_classes)
        self.assertIn("boat", self.detector.target_classes)
    
    def test_class_confidence_thresholds(self):
        """Test class-specific confidence thresholds."""
        detector = ObjectDetector(
            model_path="yolov8n.pt",
            confidence_threshold=0.4,
            class_confidence_thresholds={"person": 0.3, "car": 0.5},
            target_classes=["person", "car"],
            device="cpu"
        )
        
        self.assertEqual(detector._get_class_confidence_threshold("person"), 0.3)
        self.assertEqual(detector._get_class_confidence_threshold("car"), 0.5)
        self.assertEqual(detector._get_class_confidence_threshold("boat"), 0.4)
        
        detector.close() if hasattr(detector, 'close') else None


if __name__ == "__main__":
    unittest.main()