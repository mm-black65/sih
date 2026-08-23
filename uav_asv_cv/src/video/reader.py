"""
Video Reader Module
Responsible for opening and reading video files with metadata.
"""

import cv2
import logging
from pathlib import Path
from typing import Optional, Tuple, Iterator
import numpy as np


class VideoReader:
    """
    Handles video file reading operations.
    Provides frame-by-frame access with metadata.
    """
    
    def __init__(self, video_path: str):
        """
        Initialize video reader.
        
        Args:
            video_path: Path to the video file
        """
        self.video_path = Path(video_path)
        self.logger = logging.getLogger(__name__)
        
        if not self.video_path.exists():
            raise FileNotFoundError(f"Video file not found: {self.video_path}")
        
        self.cap = cv2.VideoCapture(str(self.video_path))
        
        if not self.cap.isOpened():
            raise ValueError(f"Could not open video file: {self.video_path}")
        
        # Extract video metadata
        self.fps = self.cap.get(cv2.CAP_PROP_FPS)
        self.frame_count = int(self.cap.get(cv2.CAP_PROP_FRAME_COUNT))
        self.width = int(self.cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        self.height = int(self.cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        self.current_frame_index = 0
        
        self.logger.info(f"Opened video: {self.video_path}")
        self.logger.info(f"Resolution: {self.width}x{self.height}")
        self.logger.info(f"FPS: {self.fps:.2f}")
        self.logger.info(f"Total frames: {self.frame_count}")
    
    def get_metadata(self) -> dict:
        """
        Get video metadata.
        
        Returns:
            Dictionary containing video metadata
        """
        return {
            "path": str(self.video_path),
            "fps": self.fps,
            "frame_count": self.frame_count,
            "width": self.width,
            "height": self.height,
            "duration_seconds": self.frame_count / self.fps if self.fps > 0 else 0
        }
    
    def read_frame(self) -> Optional[Tuple[int, float, np.ndarray]]:
        """
        Read next frame from video.
        
        Returns:
            Tuple of (frame_index, timestamp_seconds, frame_array) or None if end of video
        """
        ret, frame = self.cap.read()
        
        if not ret:
            self.logger.info(f"End of video reached at frame {self.current_frame_index}")
            return None
        
        timestamp = self.current_frame_index / self.fps if self.fps > 0 else 0
        result = (self.current_frame_index, timestamp, frame)
        self.current_frame_index += 1
        
        return result
    
    def __iter__(self) -> Iterator[Tuple[int, float, np.ndarray]]:
        """
        Iterate over video frames.
        
        Yields:
            Tuple of (frame_index, timestamp_seconds, frame_array)
        """
        while True:
            frame_data = self.read_frame()
            if frame_data is None:
                break
            yield frame_data
    
    def reset(self):
        """Reset video to beginning."""
        self.cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
        self.current_frame_index = 0
        self.logger.info(f"Video reset to beginning: {self.video_path}")
    
    def close(self):
        """Release video capture resources."""
        if self.cap is not None:
            self.cap.release()
            self.logger.info(f"Closed video: {self.video_path}")
    
    def __enter__(self):
        return self
    
    def __exit__(self, exc_type, exc_val, exc_tb):
        self.close()
    
    def __del__(self):
        self.close()