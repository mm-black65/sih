"""
Tests for video pipeline components.
"""

import unittest
import cv2
import numpy as np
from pathlib import Path
import tempfile
import sys

# Add project root to path
sys.path.append(str(Path(__file__).parent.parent))

from src.video.reader import VideoReader
from src.video.writer import VideoWriter


class TestVideoReader(unittest.TestCase):
    """Test cases for VideoReader."""
    
    @classmethod
    def setUpClass(cls):
        """Create a sample video for testing."""
        cls.temp_dir = tempfile.mkdtemp()
        cls.test_video_path = Path(cls.temp_dir) / "test_video.mp4"
        
        # Create a simple test video
        fps = 30
        width, height = 640, 480
        num_frames = 30
        
        fourcc = cv2.VideoWriter_fourcc(*"mp4v")
        writer = cv2.VideoWriter(
            str(cls.test_video_path),
            fourcc,
            fps,
            (width, height)
        )
        
        for i in range(num_frames):
            # Create a simple frame with a moving rectangle
            frame = np.zeros((height, width, 3), dtype=np.uint8)
            x = (i * 10) % (width - 100)
            cv2.rectangle(frame, (x, 200), (x + 100, 300), (255, 255, 255), -1)
            writer.write(frame)
        
        writer.release()
    
    def test_open_video(self):
        """Test that video opens correctly."""
        reader = VideoReader(str(self.test_video_path))
        self.assertIsNotNone(reader)
        reader.close()
    
    def test_metadata(self):
        """Test metadata extraction."""
        reader = VideoReader(str(self.test_video_path))
        metadata = reader.get_metadata()
        
        self.assertEqual(metadata["width"], 640)
        self.assertEqual(metadata["height"], 480)
        self.assertGreater(metadata["fps"], 0)
        self.assertEqual(metadata["frame_count"], 30)
        reader.close()
    
    def test_read_frames(self):
        """Test that frames can be read."""
        reader = VideoReader(str(self.test_video_path))
        frame_data = reader.read_frame()
        
        self.assertIsNotNone(frame_data)
        frame_index, timestamp, frame = frame_data
        
        self.assertEqual(frame_index, 0)
        self.assertGreaterEqual(timestamp, 0)
        self.assertEqual(frame.shape, (480, 640, 3))
        reader.close()
    
    def test_iterate_frames(self):
        """Test frame iteration."""
        reader = VideoReader(str(self.test_video_path))
        frame_count = 0
        
        for frame_index, timestamp, frame in reader:
            frame_count += 1
            self.assertEqual(frame.shape, (480, 640, 3))
        
        self.assertEqual(frame_count, 30)
        reader.close()
    
    def test_missing_file(self):
        """Test error handling for missing file."""
        with self.assertRaises(FileNotFoundError):
            VideoReader("nonexistent_video.mp4")


class TestVideoWriter(unittest.TestCase):
    """Test cases for VideoWriter."""
    
    @classmethod
    def setUpClass(cls):
        """Set up test directories."""
        cls.temp_dir = tempfile.mkdtemp()
        cls.output_path = Path(cls.temp_dir) / "output" / "test_output.mp4"
    
    def test_create_writer(self):
        """Test writer creation."""
        writer = VideoWriter(
            str(self.output_path),
            fps=30,
            width=640,
            height=480
        )
        self.assertIsNotNone(writer)
        writer.close()
    
    def test_write_frame(self):
        """Test writing a frame."""
        writer = VideoWriter(
            str(self.output_path),
            fps=30,
            width=640,
            height=480
        )
        
        # Create a test frame
        frame = np.zeros((480, 640, 3), dtype=np.uint8)
        frame[:] = (0, 255, 0)  # Green frame
        
        writer.write_frame(frame)
        writer.close()
        
        # Verify output file exists
        self.assertTrue(self.output_path.exists())
        self.assertGreater(self.output_path.stat().st_size, 0)
    
    def test_output_directory_creation(self):
        """Test that output directory is created."""
        nested_path = Path(self.temp_dir) / "nested" / "dirs" / "test.mp4"
        
        writer = VideoWriter(
            str(nested_path),
            fps=30,
            width=640,
            height=480
        )
        
        frame = np.zeros((480, 640, 3), dtype=np.uint8)
        writer.write_frame(frame)
        writer.close()
        
        self.assertTrue(nested_path.parent.exists())


if __name__ == "__main__":
    unittest.main()