"""
Integration Tests for the Complete Pipeline
Tests the interaction between all components.
"""

import unittest
import numpy as np
import cv2
from pathlib import Path
import sys
import tempfile

# Add project root to path
sys.path.append(str(Path(__file__).parent.parent))

from src.video.reader import VideoReader
from src.video.writer import VideoWriter
from src.detection.detector import ObjectDetector
from src.tracking.tracker import MultiObjectTracker
from src.visualization.overlay import DetectionOverlay


class TestPipelineIntegration(unittest.TestCase):
    """Test integration between different pipeline components."""
    
    @classmethod
    def setUpClass(cls):
        """Set up test components."""
        cls.temp_dir = tempfile.mkdtemp()
        
        # Initialize detector (may skip if model not available)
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
        
        # Initialize tracker
        cls.tracker = MultiObjectTracker(
            algorithm="bytetrack",
            track_buffer=5,
            match_thresh=0.5,
            new_track_thresh=0.5,
            min_track_length=1
        )
        
        # Initialize overlay
        cls.overlay = DetectionOverlay()
    
    def setUp(self):
        """Set up test fixtures."""
        # Create a test frame
        self.test_frame = np.zeros((480, 640, 3), dtype=np.uint8)
        # Add some shapes to make it more realistic
        cv2.rectangle(self.test_frame, (100, 200), (150, 300), (0, 255, 0), -1)  # Person-like
        cv2.rectangle(self.test_frame, (400, 300), (500, 350), (0, 0, 255), -1)  # Vehicle-like
    
    def test_detection_to_tracking_flow(self):
        """Test the flow from detection to tracking."""
        if not self.detector_available:
            self.skipTest("Detector not available")
        
        # Run detection
        detection_result = self.detector.detect(
            self.test_frame,
            frame_index=0,
            timestamp=0.0
        )
        
        self.assertIsNotNone(detection_result)
        
        # Run tracking
        tracking_result = self.tracker.update(
            detection_result.detections,
            frame_index=0,
            timestamp=0.0,
            image_shape=self.test_frame.shape
        )
        
        self.assertIsNotNone(tracking_result)
        self.assertIsInstance(tracking_result.tracked_objects, list)
    
    def test_tracking_to_visualization_flow(self):
        """Test the flow from tracking to visualization."""
        # Create some tracked objects
        from src.tracking.classes import TrackedObject
        
        tracks = [
            TrackedObject(1, 0, "person", 0.9, [100, 200, 150, 300], 0, 0),
            TrackedObject(2, 2, "car", 0.8, [400, 300, 500, 350], 0, 0)
        ]
        
        from src.tracking.classes import TrackingResult
        tracking_result = TrackingResult(
            frame_index=0,
            timestamp=0.0,
            tracked_objects=tracks,
            image_shape=self.test_frame.shape
        )
        
        # Draw tracked objects
        frame_with_tracks = self.overlay.draw_tracked_objects(
            self.test_frame,
            tracking_result
        )
        
        self.assertEqual(frame_with_tracks.shape, self.test_frame.shape)
    
    def test_video_reader_to_writer_flow(self):
        """Test video reading and writing integration."""
        # Create a small test video
        video_path = Path(self.temp_dir) / "test_integration.mp4"
        
        fps = 30
        width, height = 640, 480
        num_frames = 10
        
        fourcc = cv2.VideoWriter_fourcc(*"mp4v")
        writer = cv2.VideoWriter(str(video_path), fourcc, fps, (width, height))
        
        for i in range(num_frames):
            frame = np.zeros((height, width, 3), dtype=np.uint8)
            cv2.putText(frame, f"Frame {i}", (50, 50), 
                       cv2.FONT_HERSHEY_SIMPLEX, 1, (255, 255, 255), 2)
            writer.write(frame)
        writer.release()
        
        # Read the video back
        reader = VideoReader(str(video_path))
        self.assertEqual(reader.frame_count, num_frames)
        
        # Process and write to new video
        output_path = Path(self.temp_dir) / "test_output.mp4"
        
        with VideoWriter(str(output_path), reader.fps, reader.width, reader.height) as video_writer:
            for frame_index, timestamp, frame in reader:
                video_writer.write_frame(frame)
        
        # Verify output
        self.assertTrue(output_path.exists())
        self.assertGreater(output_path.stat().st_size, 0)
        
        reader.close()
    
    def test_complete_pipeline_simulation(self):
        """Simulate the complete pipeline on synthetic frames."""
        # Skip if detector not available
        if not self.detector_available:
            self.skipTest("Detector not available")
        
        # Simulate processing 5 frames
        for frame_index in range(5):
            # Create a frame
            frame = np.zeros((480, 640, 3), dtype=np.uint8)
            
            # Add moving object
            x = 100 + frame_index * 20
            cv2.rectangle(frame, (x, 200), (x + 50, 300), (0, 255, 0), -1)
            
            # Detection
            detection_result = self.detector.detect(
                frame,
                frame_index=frame_index,
                timestamp=frame_index / 30.0
            )
            
            # Tracking
            tracking_result = self.tracker.update(
                detection_result.detections,
                frame_index=frame_index,
                timestamp=frame_index / 30.0,
                image_shape=frame.shape
            )
            
            # Visualization
            processed_frame = self.overlay.draw_tracked_objects(
                frame,
                tracking_result
            )
            
            # Basic assertions
            self.assertEqual(processed_frame.shape, frame.shape)
            self.assertIsInstance(tracking_result.tracked_objects, list)


class TestSyntheticVideoProcessing(unittest.TestCase):
    """Test processing of synthetic videos."""
    
    def test_generate_and_process_video(self):
        """Generate a synthetic video and process it."""
        # Import the generator
        sys.path.append(str(Path(__file__).parent.parent / "scripts"))
        from generate_test_video import TestVideoGenerator
        
        # Generate a short test video
        temp_dir = tempfile.mkdtemp()
        output_path = Path(temp_dir) / "synthetic_test.mp4"
        
        generator = TestVideoGenerator(width=640, height=480, fps=30)
        generator.generate(output_path, duration_seconds=3)
        
        # Verify video was created
        self.assertTrue(output_path.exists())
        
        # Read and verify video properties
        reader = VideoReader(str(output_path))
        metadata = reader.get_metadata()
        
        self.assertEqual(metadata["width"], 640)
        self.assertEqual(metadata["height"], 480)
        self.assertGreater(metadata["frame_count"], 0)
        
        reader.close()


if __name__ == "__main__":
    unittest.main()