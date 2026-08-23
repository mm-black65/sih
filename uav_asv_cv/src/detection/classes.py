"""
Detection Data Structures
Defines structured objects for detection results.
"""

from dataclasses import dataclass, field
from typing import List, Tuple, Optional, Dict
import numpy as np
from enum import Enum


class ObjectCategory(Enum):
    """Categories for detected objects."""
    PERSON = "person"
    VEHICLE = "vehicle"
    WATERCRAFT = "watercraft"
    UNKNOWN = "unknown"


@dataclass
class Detection:
    """
    Represents a single object detection.
    
    Attributes:
        class_id: Integer class ID
        class_name: String class name
        confidence: Detection confidence score (0.0 to 1.0)
        bbox: Bounding box as [x1, y1, x2, y2]
        center: Center point as [center_x, center_y]
        width: Bounding box width
        height: Bounding box height
        category: Object category
    """
    class_id: int
    class_name: str
    confidence: float
    bbox: List[int]  # [x1, y1, x2, y2]
    category: ObjectCategory = ObjectCategory.UNKNOWN
    
    def __post_init__(self):
        """Auto-categorize object if category not provided."""
        if self.category == ObjectCategory.UNKNOWN:
            self.category = self._categorize_class(self.class_name)
    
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
        """Calculate center point of bounding box."""
        x1, y1, x2, y2 = self.bbox
        return [(x1 + x2) / 2, (y1 + y2) / 2]
    
    @property
    def width(self) -> int:
        """Calculate bounding box width."""
        return self.bbox[2] - self.bbox[0]
    
    @property
    def height(self) -> int:
        """Calculate bounding box height."""
        return self.bbox[3] - self.bbox[1]
    
    @property
    def area(self) -> int:
        """Calculate bounding box area."""
        return self.width * self.height
    
    @property
    def aspect_ratio(self) -> float:
        """Calculate bounding box aspect ratio."""
        return self.width / self.height if self.height > 0 else 0.0
    
    def to_dict(self) -> dict:
        """Convert to dictionary representation."""
        return {
            "class_id": self.class_id,
            "class_name": self.class_name,
            "category": self.category.value,
            "confidence": round(self.confidence, 3),
            "bbox": self.bbox,
            "center": [round(c, 1) for c in self.center],
            "width": self.width,
            "height": self.height,
            "area": self.area
        }
    
    def __repr__(self) -> str:
        return (f"Detection(class={self.class_name}, "
                f"category={self.category.value}, "
                f"conf={self.confidence:.2f}, "
                f"bbox={self.bbox})")


@dataclass
class DetectionResult:
    """
    Container for all detections in a single frame.
    
    Attributes:
        frame_index: Frame number
        timestamp: Timestamp in seconds
        detections: List of Detection objects
        image_shape: Original image shape (height, width, channels)
    """
    frame_index: int
    timestamp: float
    detections: List[Detection] = field(default_factory=list)
    image_shape: Optional[Tuple[int, int, int]] = None
    
    @property
    def count(self) -> int:
        """Total number of detections."""
        return len(self.detections)
    
    @property
    def person_count(self) -> int:
        """Number of person detections."""
        return sum(1 for d in self.detections if d.category == ObjectCategory.PERSON)
    
    @property
    def vehicle_count(self) -> int:
        """Number of vehicle detections."""
        return sum(1 for d in self.detections if d.category == ObjectCategory.VEHICLE)
    
    @property
    def watercraft_count(self) -> int:
        """Number of watercraft detections."""
        return sum(1 for d in self.detections if d.category == ObjectCategory.WATERCRAFT)
    
    def get_detections_by_class(self, class_name: str) -> List[Detection]:
        """Get all detections of a specific class."""
        return [d for d in self.detections if d.class_name == class_name]
    
    def get_detections_by_category(self, category: ObjectCategory) -> List[Detection]:
        """Get all detections of a specific category."""
        return [d for d in self.detections if d.category == category]
    
    def get_class_summary(self) -> Dict[str, int]:
        """Get summary of detections by class."""
        summary = {}
        for detection in self.detections:
            class_name = detection.class_name
            summary[class_name] = summary.get(class_name, 0) + 1
        return summary
    
    def get_category_summary(self) -> Dict[str, int]:
        """Get summary of detections by category."""
        summary = {}
        for detection in self.detections:
            category = detection.category.value
            summary[category] = summary.get(category, 0) + 1
        return summary
    
    def to_dict(self) -> dict:
        """Convert to dictionary representation."""
        return {
            "frame_index": self.frame_index,
            "timestamp": round(self.timestamp, 3),
            "detection_count": self.count,
            "person_count": self.person_count,
            "vehicle_count": self.vehicle_count,
            "watercraft_count": self.watercraft_count,
            "class_summary": self.get_class_summary(),
            "category_summary": self.get_category_summary(),
            "detections": [d.to_dict() for d in self.detections]
        }
    
    def __repr__(self) -> str:
        return (f"DetectionResult(frame={self.frame_index}, "
                f"time={self.timestamp:.2f}s, "
                f"detections={self.count}, "
                f"persons={self.person_count}, "
                f"vehicles={self.vehicle_count}, "
                f"watercraft={self.watercraft_count})")