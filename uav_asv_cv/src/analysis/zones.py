"""
Zone Analysis Module
Divides frame into grid zones and analyzes each zone.
"""

import logging
import numpy as np
from dataclasses import dataclass, field
from typing import List, Tuple, Optional, Dict
from enum import Enum

from src.segmentation.flood import FloodResult
from src.tracking.classes import TrackedObject, TrackingResult
from src.analysis.risk import PersonPriority, PriorityLevel


class ZoneState(Enum):
    """States for zones."""
    SAFE = "SAFE"
    FLOODED = "FLOODED"
    OBSTRUCTED = "OBSTRUCTED"
    HIGH_PRIORITY = "HIGH_PRIORITY"
    UNKNOWN = "UNKNOWN"


@dataclass
class Zone:
    """
    Represents a single grid zone.
    
    Attributes:
        zone_id: Zone label (e.g., "A1", "B2")
        row: Row index
        column: Column index
        bbox: Zone bounding box [x1, y1, x2, y2]
        state: Zone state
        flood_percent: Flood coverage in zone
        people_count: Number of people in zone
        high_priority_count: Number of high priority persons
        obstacle_count: Number of obstacles
        tracked_objects: Tracked objects in zone
    """
    zone_id: str
    row: int
    column: int
    bbox: List[int]
    state: ZoneState = ZoneState.UNKNOWN
    flood_percent: float = 0.0
    people_count: int = 0
    high_priority_count: int = 0
    obstacle_count: int = 0
    tracked_objects: List[int] = field(default_factory=list)
    
    def to_dict(self) -> dict:
        """Convert to dictionary representation."""
        return {
            "zone_id": self.zone_id,
            "row": self.row,
            "column": self.column,
            "bbox": self.bbox,
            "state": self.state.value,
            "flood_percent": round(self.flood_percent, 1),
            "people_count": self.people_count,
            "high_priority_count": self.high_priority_count,
            "obstacle_count": self.obstacle_count,
            "tracked_objects": self.tracked_objects
        }
    
    def __repr__(self) -> str:
        return (f"Zone({self.zone_id}, "
                f"state={self.state.value}, "
                f"flood={self.flood_percent:.1f}%, "
                f"people={self.people_count})")


@dataclass
class ZoneAnalysisResult:
    """
    Container for zone analysis results.
    
    Attributes:
        frame_index: Frame number
        timestamp: Timestamp
        zones: List of Zone objects
        image_shape: Image shape
    """
    frame_index: int
    timestamp: float
    zones: List[Zone] = field(default_factory=list)
    image_shape: Optional[Tuple[int, int, int]] = None
    
    def get_zone_by_id(self, zone_id: str) -> Optional[Zone]:
        """Get zone by ID."""
        for zone in self.zones:
            if zone.zone_id == zone_id:
                return zone
        return None
    
    def get_safe_zones(self) -> List[Zone]:
        """Get all safe zones."""
        return [z for z in self.zones if z.state == ZoneState.SAFE]
    
    def get_flooded_zones(self) -> List[Zone]:
        """Get all flooded zones."""
        return [z for z in self.zones if z.state == ZoneState.FLOODED]
    
    def get_high_priority_zones(self) -> List[Zone]:
        """Get all high priority zones."""
        return [z for z in self.zones if z.state == ZoneState.HIGH_PRIORITY]
    
    def to_dict(self) -> dict:
        """Convert to dictionary representation."""
        return {
            "frame_index": self.frame_index,
            "timestamp": round(self.timestamp, 3),
            "zones": [z.to_dict() for z in self.zones]
        }
    
    def __repr__(self) -> str:
        safe = len(self.get_safe_zones())
        flooded = len(self.get_flooded_zones())
        high_priority = len(self.get_high_priority_zones())
        return (f"ZoneAnalysis(frame={self.frame_index}, "
                f"zones={len(self.zones)}, "
                f"safe={safe}, flooded={flooded}, high_priority={high_priority})")


class ZoneAnalyzer:
    """
    Analyzes grid zones in video frames.
    """
    
    def __init__(
        self,
        rows: int = 3,
        columns: int = 3,
        safe_flood_threshold: float = 10.0,
        high_priority_person_threshold: int = 1
    ):
        """
        Initialize zone analyzer.
        
        Args:
            rows: Number of grid rows
            columns: Number of grid columns
            safe_flood_threshold: Max flood % for zone to be SAFE
            high_priority_person_threshold: Persons to mark zone HIGH_PRIORITY
        """
        self.logger = logging.getLogger(__name__)
        self.rows = rows
        self.columns = columns
        self.safe_flood_threshold = safe_flood_threshold
        self.high_priority_person_threshold = high_priority_person_threshold
        
        self.logger.info(f"Zone analyzer initialized: {rows}x{columns} grid")
    
    def analyze(
        self,
        frame: np.ndarray,
        flood_result: Optional[FloodResult],
        tracking_result: Optional[TrackingResult],
        person_priorities: Optional[List[PersonPriority]] = None,
        frame_index: int = 0,
        timestamp: float = 0.0
    ) -> ZoneAnalysisResult:
        """
        Analyze all zones in a frame.
        
        Args:
            frame: Input frame
            flood_result: Flood segmentation results
            tracking_result: Tracking results
            person_priorities: Person priority assessments
            frame_index: Frame number
            timestamp: Timestamp
            
        Returns:
            ZoneAnalysisResult object
        """
        height, width = frame.shape[:2]
        
        # Calculate zone dimensions
        zone_height = height // self.rows
        zone_width = width // self.columns
        
        zones = []
        
        for row in range(self.rows):
            for col in range(self.columns):
                zone_id = f"{chr(65 + row)}{col + 1}"
                
                # Calculate zone bbox
                x1 = col * zone_width
                y1 = row * zone_height
                x2 = (col + 1) * zone_width if col < self.columns - 1 else width
                y2 = (row + 1) * zone_height if row < self.rows - 1 else height
                
                zone = Zone(
                    zone_id=zone_id,
                    row=row,
                    column=col,
                    bbox=[x1, y1, x2, y2]
                )
                
                # Calculate flood percent in zone
                if flood_result and flood_result.flood_detected and flood_result.flood_mask is not None:
                    zone_flood = self._calculate_zone_flood(flood_result.flood_mask, zone.bbox)
                    zone.flood_percent = zone_flood
                
                # Count people in zone
                if tracking_result:
                    people_in_zone = self._get_people_in_zone(tracking_result, zone.bbox)
                    zone.people_count = len(people_in_zone)
                    zone.tracked_objects = [t.track_id for t in people_in_zone]
                
                # Count high priority persons
                if person_priorities:
                    high_priority_ids = [
                        p.track_id for p in person_priorities 
                        if p.priority == PriorityLevel.HIGH
                    ]
                    
                    if tracking_result:
                        for track in tracking_result.tracked_objects:
                            if track.track_id in high_priority_ids:
                                if self._is_in_zone(track.center, zone.bbox):
                                    zone.high_priority_count += 1
                
                # Determine zone state
                zone.state = self._determine_zone_state(zone)
                
                zones.append(zone)
        
        result = ZoneAnalysisResult(
            frame_index=frame_index,
            timestamp=timestamp,
            zones=zones,
            image_shape=frame.shape
        )
        
        return result
    
    def _calculate_zone_flood(self, flood_mask: np.ndarray, bbox: List[int]) -> float:
        """Calculate flood percentage in a zone."""
        x1, y1, x2, y2 = bbox
        zone_mask = flood_mask[y1:y2, x1:x2]
        
        if zone_mask.size == 0:
            return 0.0
        
        flood_pixels = np.sum(zone_mask > 0)
        total_pixels = zone_mask.size
        
        return (flood_pixels / total_pixels) * 100 if total_pixels > 0 else 0.0
    
    def _get_people_in_zone(self, tracking_result: TrackingResult, bbox: List[int]) -> List[TrackedObject]:
        """Get people in a zone."""
        from src.detection.classes import ObjectCategory
        
        people = []
        for track in tracking_result.tracked_objects:
            if track.category == ObjectCategory.PERSON:
                if self._is_in_zone(track.center, bbox):
                    people.append(track)
        
        return people
    
    def _is_in_zone(self, point: List[float], bbox: List[int]) -> bool:
        """Check if point is in zone."""
        x1, y1, x2, y2 = bbox
        x, y = point
        return x1 <= x < x2 and y1 <= y < y2
    
    def _determine_zone_state(self, zone: Zone) -> ZoneState:
        """Determine zone state based on analysis."""
        # High priority if there are high priority persons
        if zone.high_priority_count >= self.high_priority_person_threshold:
            return ZoneState.HIGH_PRIORITY
        
        # Flooded if flood percentage exceeds threshold
        if zone.flood_percent > self.safe_flood_threshold:
            return ZoneState.FLOODED
        
        # Safe if low flood and no high priority
        return ZoneState.SAFE
    
    def get_zone_summary(self, result: ZoneAnalysisResult) -> dict:
        """Get summary of zone analysis."""
        return {
            "total_zones": len(result.zones),
            "safe_zones": len(result.get_safe_zones()),
            "flooded_zones": len(result.get_flooded_zones()),
            "high_priority_zones": len(result.get_high_priority_zones()),
            "zone_details": [z.to_dict() for z in result.zones]
        }