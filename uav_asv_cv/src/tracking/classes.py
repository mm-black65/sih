"""
Tracking Data Structures
Defines structured objects for tracking results.
"""

from dataclasses import dataclass, field
from typing import List, Tuple, Optional, Dict
import numpy as np
from collections import deque

from src.detection.classes import Detection, ObjectCategory


@dataclass
class TrackedObject:
    """
    Represents a tracked object with persistent ID and history.
    
    Attributes:
        track_id: Unique tracking ID
        class_id: Integer class ID
        class_name: String class name
        category: Object category
        bbox: Current bounding box [x1, y1, x2, y2]
        confidence: Current detection confidence
        first_seen_frame: Frame index when object was first detected
        last_seen_frame: Frame index when object was last detected
        position_history: List of center positions over time
        bbox_history: List of bounding boxes over time
        is_active: Whether track is currently active
    """
    track_id: int
    class_id: int
    class_name: str
    confidence: float
    bbox: List[int]
    first_seen_frame: int
    last_seen_frame: int
    category: ObjectCategory = ObjectCategory.UNKNOWN
    position_history: List[Tuple[float, float]] = field(default_factory=list)
    bbox_history: List[List[int]] = field(default_factory=list)
    is_active: bool = True
    max_history_length: int = 100
    
    def __post_init__(self):
        """Initialize category and history."""
        if self.category == ObjectCategory.UNKNOWN:
            self.category = self._categorize_class(self.class_name)
        
        # Add current position to history
        self.position_history.append(tuple(self.center))
        self.bbox_history.append(self.bbox.copy())
    
    @staticmethod
    def _categorize_class(class_name: str) -> ObjectCategory:
        """Determine object category from class name."""
        class_name = class_name.lower()
        
        if class_name == "person":
            return ObjectCategory.PERSON
        elif class_name in ["car", "truck", "bus", "motorcycle"]:
            return ObjectCategory.VEHICLE
        elif class_name in ["boat", "ship"]:
            return ObjectCategory.WATERCRAFT
        else:
            return ObjectCategory.UNKNOWN
    
    @property
    def center(self) -> List[float]:
        """Calculate current center point."""
        x1, y1, x2, y2 = self.bbox
        return [(x1 + x2) / 2, (y1 + y2) / 2]
    
    @property
    def width(self) -> int:
        """Calculate current bounding box width."""
        return self.bbox[2] - self.bbox[0]
    
    @property
    def height(self) -> int:
        """Calculate current bounding box height."""
        return self.bbox[3] - self.bbox[1]
    
    @property
    def area(self) -> int:
        """Calculate current bounding box area."""
        return self.width * self.height
    
    @property
    def track_duration(self) -> int:
        """Calculate how many frames this track has existed."""
        return self.last_seen_frame - self.first_seen_frame + 1
    
    @property
    def frames_since_last_seen(self) -> int:
        """Calculate frames since object was last seen."""
        return max(0, self.last_seen_frame - self.first_seen_frame)
    
    def update(self, bbox: List[int], confidence: float, frame_index: int):
        """
        Update tracked object with new detection.
        
        Args:
            bbox: New bounding box
            confidence: New confidence score
            frame_index: Current frame index
        """
        self.bbox = bbox.copy()
        self.confidence = confidence
        self.last_seen_frame = frame_index
        self.is_active = True
        
        # Update history
        self.position_history.append(tuple(self.center))
        self.bbox_history.append(bbox.copy())
        
        # Limit history length
        if len(self.position_history) > self.max_history_length:
            self.position_history = self.position_history[-self.max_history_length:]
            self.bbox_history = self.bbox_history[-self.max_history_length:]
    
    def get_movement_distance(self) -> float:
        """
        Calculate total movement distance from position history.
        
        Returns:
            Total Euclidean distance traveled in pixels
        """
        if len(self.position_history) < 2:
            return 0.0
        
        total_distance = 0.0
        for i in range(1, len(self.position_history)):
            x1, y1 = self.position_history[i-1]
            x2, y2 = self.position_history[i]
            distance = np.sqrt((x2 - x1)**2 + (y2 - y1)**2)
            total_distance += distance
        
        return total_distance
    
    def get_average_velocity(self) -> float:
        """
        Calculate average velocity in pixels per frame.
        
        Returns:
            Average velocity (pixels/frame)
        """
        if len(self.position_history) < 2:
            return 0.0
        
        total_distance = self.get_movement_distance()
        return total_distance / (len(self.position_history) - 1)
    
    def to_dict(self) -> dict:
        """Convert to dictionary representation."""
        return {
            "track_id": self.track_id,
            "class_id": self.class_id,
            "class_name": self.class_name,
            "category": self.category.value,
            "confidence": round(self.confidence, 3),
            "bbox": self.bbox,
            "center": [round(c, 1) for c in self.center],
            "width": self.width,
            "height": self.height,
            "area": self.area,
            "first_seen_frame": self.first_seen_frame,
            "last_seen_frame": self.last_seen_frame,
            "track_duration": self.track_duration,
            "is_active": self.is_active,
            "movement_distance": round(self.get_movement_distance(), 1),
            "average_velocity": round(self.get_average_velocity(), 2),
            "history_length": len(self.position_history)
        }
    
    def __repr__(self) -> str:
        return (f"TrackedObject(id={self.track_id}, "
                f"class={self.class_name}, "
                f"conf={self.confidence:.2f}, "
                f"frames={self.first_seen_frame}-{self.last_seen_frame})")


@dataclass
class TrackingResult:
    """
    Container for all tracked objects in a single frame.
    
    Attributes:
        frame_index: Frame number
        timestamp: Timestamp in seconds
        tracked_objects: List of TrackedObject instances
        image_shape: Original image shape
    """
    frame_index: int
    timestamp: float
    tracked_objects: List[TrackedObject] = field(default_factory=list)
    image_shape: Optional[Tuple[int, int, int]] = None
    
    @property
    def count(self) -> int:
        """Total number of tracked objects."""
        return len(self.tracked_objects)
    
    @property
    def person_count(self) -> int:
        """Number of tracked persons."""
        return sum(1 for t in self.tracked_objects if t.category == ObjectCategory.PERSON)
    
    @property
    def vehicle_count(self) -> int:
        """Number of tracked vehicles."""
        return sum(1 for t in self.tracked_objects if t.category == ObjectCategory.VEHICLE)
    
    @property
    def watercraft_count(self) -> int:
        """Number of tracked watercraft."""
        return sum(1 for t in self.tracked_objects if t.category == ObjectCategory.WATERCRAFT)
    
    def get_track_by_id(self, track_id: int) -> Optional[TrackedObject]:
        """Get tracked object by ID."""
        for obj in self.tracked_objects:
            if obj.track_id == track_id:
                return obj
        return None
    
    def get_tracks_by_class(self, class_name: str) -> List[TrackedObject]:
        """Get all tracked objects of a specific class."""
        return [t for t in self.tracked_objects if t.class_name == class_name]
    
    def get_tracks_by_category(self, category: ObjectCategory) -> List[TrackedObject]:
        """Get all tracked objects of a specific category."""
        return [t for t in self.tracked_objects if t.category == category]
    
    def get_active_tracks(self) -> List[TrackedObject]:
        """Get all active tracks."""
        return [t for t in self.tracked_objects if t.is_active]
    
    def to_dict(self) -> dict:
        """Convert to dictionary representation."""
        return {
            "frame_index": self.frame_index,
            "timestamp": round(self.timestamp, 3),
            "track_count": self.count,
            "person_count": self.person_count,
            "vehicle_count": self.vehicle_count,
            "watercraft_count": self.watercraft_count,
            "tracks": [t.to_dict() for t in self.tracked_objects]
        }
    
    def __repr__(self) -> str:
        return (f"TrackingResult(frame={self.frame_index}, "
                f"time={self.timestamp:.2f}s, "
                f"tracks={self.count}, "
                f"persons={self.person_count}, "
                f"vehicles={self.vehicle_count}, "
                f"watercraft={self.watercraft_count})")