"""
Generate Synthetic Test Video
Creates a video with moving objects to test the CV pipeline.
Simulates an aerial flood scenario with persons, vehicles, and boats.
"""

import cv2
import numpy as np
from pathlib import Path
import random
import sys

# Add project root to path
sys.path.append(str(Path(__file__).parent.parent))


class TestVideoGenerator:
    """Generates synthetic test videos for pipeline verification."""
    
    def __init__(self, width: int = 1280, height: int = 720, fps: int = 30):
        """
        Initialize video generator.
        
        Args:
            width: Video width
            height: Video height
            fps: Frames per second
        """
        self.width = width
        self.height = height
        self.fps = fps
        self.objects = []
    
    def _create_background(self, frame_index: int, total_frames: int) -> np.ndarray:
        """
        Create background frame with water and land areas.
        
        Args:
            frame_index: Current frame index
            total_frames: Total frames in video
            
        Returns:
            Background frame
        """
        # Create base frame
        frame = np.zeros((self.height, self.width, 3), dtype=np.uint8)
        
        # Add sky (top portion)
        cv2.rectangle(frame, (0, 0), (self.width, int(self.height * 0.3)), (200, 200, 200), -1)
        
        # Add water (middle portion) - blue color
        water_top = int(self.height * 0.3)
        water_bottom = int(self.height * 0.8)
        cv2.rectangle(frame, (0, water_top), (self.width, water_bottom), (150, 100, 50), -1)
        
        # Add water ripples
        for i in range(50):
            x = random.randint(0, self.width)
            y = random.randint(water_top, water_bottom)
            cv2.circle(frame, (x, y), random.randint(5, 20), (160, 110, 60), -1)
        
        # Add land/ground (bottom portion)
        land_top = int(self.height * 0.8)
        cv2.rectangle(frame, (0, land_top), (self.width, self.height), (80, 80, 80), -1)
        
        # Add some debris in water
        for i in range(20):
            x = random.randint(0, self.width)
            y = random.randint(water_top, water_bottom)
            size = random.randint(10, 30)
            color = (random.randint(50, 100), random.randint(50, 100), random.randint(50, 100))
            cv2.rectangle(frame, (x, y), (x + size, y + size), color, -1)
        
        return frame
    
    def _create_person(self, x: int, y: int, scale: float = 1.0) -> np.ndarray:
        """
        Create a simple person representation.
        
        Args:
            x: X position
            y: Y position
            scale: Size scale
            
        Returns:
            Person bounding box and color
        """
        # Person dimensions
        width = int(40 * scale)
        height = int(80 * scale)
        
        # Person color (green-ish for visibility)
        color = (0, 200, 0)
        
        return (x, y, width, height, color)
    
    def _create_vehicle(self, x: int, y: int, scale: float = 1.0) -> tuple:
        """
        Create a simple vehicle representation.
        
        Args:
            x: X position
            y: Y position
            scale: Size scale
            
        Returns:
            Vehicle bounding box and color
        """
        width = int(100 * scale)
        height = int(50 * scale)
        color = (0, 0, 200)  # Red-ish for vehicles
        return (x, y, width, height, color)
    
    def _create_boat(self, x: int, y: int, scale: float = 1.0) -> tuple:
        """
        Create a simple boat representation.
        
        Args:
            x: X position
            y: Y position
            scale: Size scale
            
        Returns:
            Boat bounding box and color
        """
        width = int(120 * scale)
        height = int(40 * scale)
        color = (200, 0, 200)  # Magenta for boats
        return (x, y, width, height, color)
    
    def _initialize_objects(self):
        """Initialize moving objects for the video."""
        # Person 1 - moves from left to right
        self.objects.append({
            'type': 'person',
            'x': self.width * 0.1,
            'y': self.height * 0.6,
            'dx': 2,
            'dy': 0,
            'scale': 1.0
        })
        
        # Person 2 - moves in circular pattern
        self.objects.append({
            'type': 'person',
            'x': self.width * 0.7,
            'y': self.height * 0.5,
            'dx': 1,
            'dy': 1,
            'scale': 0.8
        })
        
        # Vehicle - moves on road
        self.objects.append({
            'type': 'vehicle',
            'x': self.width * 0.3,
            'y': self.height * 0.85,
            'dx': 3,
            'dy': 0,
            'scale': 1.2
        })
        
        # Boat - moves on water
        self.objects.append({
            'type': 'boat',
            'x': self.width * 0.5,
            'y': self.height * 0.4,
            'dx': 2,
            'dy': 0.5,
            'scale': 1.5
        })
    
    def _update_objects(self, frame_index: int):
        """Update object positions."""
        for obj in self.objects:
            obj['x'] += obj['dx']
            obj['y'] += obj['dy']
            
            # Bounce off edges
            if obj['x'] < 0 or obj['x'] > self.width - 100:
                obj['dx'] = -obj['dx']
            if obj['y'] < self.height * 0.3 or obj['y'] > self.height - 100:
                obj['dy'] = -obj['dy']
    
    def _draw_objects(self, frame: np.ndarray) -> np.ndarray:
        """Draw objects on frame."""
        for obj in self.objects:
            x = int(obj['x'])
            y = int(obj['y'])
            
            if obj['type'] == 'person':
                x, y, w, h, color = self._create_person(x, y, obj['scale'])
                # Draw head
                cv2.circle(frame, (x + w//2, y + int(h*0.2)), int(w*0.3), color, -1)
                # Draw body
                cv2.rectangle(frame, (x + int(w*0.2), y + int(h*0.3)), 
                            (x + int(w*0.8), y + h), color, -1)
            elif obj['type'] == 'vehicle':
                x, y, w, h, color = self._create_vehicle(x, y, obj['scale'])
                # Draw vehicle body
                cv2.rectangle(frame, (x, y), (x + w, y + h), color, -1)
                # Draw windows
                cv2.rectangle(frame, (x + int(w*0.2), y + int(h*0.1)), 
                            (x + int(w*0.8), y + int(h*0.4)), (200, 200, 200), -1)
            elif obj['type'] == 'boat':
                x, y, w, h, color = self._create_boat(x, y, obj['scale'])
                # Draw boat hull
                pts = np.array([
                    [x, y + h],
                    [x + int(w*0.1), y],
                    [x + int(w*0.9), y],
                    [x + w, y + h]
                ], np.int32)
                cv2.fillPoly(frame, [pts], color)
                # Draw cabin
                cv2.rectangle(frame, (x + int(w*0.3), y - int(h*0.5)), 
                            (x + int(w*0.7), y), (150, 150, 150), -1)
        
        return frame
    
    def generate(self, output_path: str, duration_seconds: int = 10):
        """
        Generate test video.
        
        Args:
            output_path: Path to save video
            duration_seconds: Duration of video in seconds
        """
        output_path = Path(output_path)
        output_path.parent.mkdir(parents=True, exist_ok=True)
        
        total_frames = int(self.fps * duration_seconds)
        
        # Initialize video writer
        fourcc = cv2.VideoWriter_fourcc(*"mp4v")
        writer = cv2.VideoWriter(
            str(output_path),
            fourcc,
            self.fps,
            (self.width, self.height)
        )
        
        if not writer.isOpened():
            raise ValueError(f"Could not create video writer: {output_path}")
        
        # Initialize objects
        self._initialize_objects()
        
        print(f"Generating test video: {output_path}")
        print(f"Resolution: {self.width}x{self.height}")
        print(f"FPS: {self.fps}")
        print(f"Duration: {duration_seconds} seconds ({total_frames} frames)")
        
        for frame_index in range(total_frames):
            # Create background
            frame = self._create_background(frame_index, total_frames)
            
            # Update and draw objects
            self._update_objects(frame_index)
            frame = self._draw_objects(frame)
            
            # Add frame counter
            cv2.putText(
                frame,
                f"Test Frame: {frame_index:04d}",
                (20, 30),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.7,
                (255, 255, 255),
                2,
                cv2.LINE_AA
            )
            
            # Write frame
            writer.write(frame)
            
            if frame_index % 30 == 0:
                print(f"  Generated {frame_index}/{total_frames} frames")
        
        writer.release()
        print(f"Test video saved: {output_path}")
        return output_path


def main():
    """Generate test videos."""
    output_dir = Path("data/test_videos")
    output_dir.mkdir(parents=True, exist_ok=True)
    
    # Generate different test scenarios
    generator = TestVideoGenerator(width=1280, height=720, fps=30)
    
    # Scenario 1: Standard scenario with all object types
    generator.generate(
        output_path=output_dir / "test_scenario_1.mp4",
        duration_seconds=10
    )
    
    # Scenario 2: More persons, fewer vehicles
    generator = TestVideoGenerator(width=640, height=480, fps=30)
    generator.objects = []  # Reset objects
    generator.generate(
        output_path=output_dir / "test_scenario_2.mp4",
        duration_seconds=5
    )
    
    print("\nTest videos generated successfully!")
    print(f"Videos saved in: {output_dir}")


if __name__ == "__main__":
    main()