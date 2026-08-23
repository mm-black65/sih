"""
Video Writer Module
Responsible for creating and writing processed video files.
"""

import cv2
import logging
from pathlib import Path
from typing import Tuple, Optional
import numpy as np


class VideoWriter:
    """
    Handles video file writing operations.
    Creates output videos with proper codec and FPS settings.
    """
    
    def __init__(
        self,
        output_path: str,
        fps: float,
        width: int,
        height: int,
        codec: str = "mp4v"
    ):
        """
        Initialize video writer.
        
        Args:
            output_path: Path where output video will be saved
            fps: Frames per second
            width: Frame width
            height: Frame height
            codec: OpenCV codec string
        """
        self.output_path = Path(output_path)
        self.fps = fps
        self.width = width
        self.height = height
        self.codec = codec
        self.logger = logging.getLogger(__name__)
        
        # Create parent directory if it doesn't exist
        self.output_path.parent.mkdir(parents=True, exist_ok=True)
        
        # Initialize video writer
        fourcc = cv2.VideoWriter_fourcc(*codec)
        self.writer = cv2.VideoWriter(
            str(self.output_path),
            fourcc,
            fps,
            (width, height)
        )
        
        if not self.writer.isOpened():
            raise ValueError(f"Could not create video writer: {self.output_path}")
        
        self.logger.info(f"Created video writer: {self.output_path}")
        self.logger.info(f"Resolution: {width}x{height}, FPS: {fps}, Codec: {codec}")
    
    def write_frame(self, frame: np.ndarray):
        """
        Write a single frame to output video.
        
        Args:
            frame: Frame array to write
        """
        if frame is None:
            self.logger.warning("Attempted to write None frame")
            return
        
        # Ensure frame is in correct format
        if frame.dtype != np.uint8:
            frame = frame.astype(np.uint8)
        
        # Check if frame dimensions match
        if frame.shape[1] != self.width or frame.shape[0] != self.height:
            # Resize if dimensions don't match
            frame = cv2.resize(frame, (self.width, self.height))
            self.logger.warning(f"Frame resized to {self.width}x{self.height}")
        
        self.writer.write(frame)
    
    def close(self):
        """Release video writer resources."""
        if hasattr(self, 'writer') and self.writer is not None:
            self.writer.release()
            self.logger.info(f"Closed video writer: {self.output_path}")
            self.writer = None
    
    def __enter__(self):
        return self
    
    def __exit__(self, exc_type, exc_val, exc_tb):
        self.close()
    
    def __del__(self):
        try:
            self.close()
        except:
            pass