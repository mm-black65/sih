"""
Person Analysis Module
Analyzes tracked people for movement, flood proximity, and isolation.
"""

import logging
import numpy as np
from dataclasses import dataclass, field
from typing import List, Tuple, Optional, Dict
from enum import Enum

from src.tracking.classes import TrackedObject, TrackingResult
from src.segmentation.flood import FloodResult, FloodRegion


class MovementState(Enum):
    """Movement states for tracked persons."""
    STATIONARY = "STATIONARY"
    MOVING = "MOVING"
    UNKNOWN = "UNKNOWN"


@dataclass
class PersonAnalysis:
    """
    Analysis result for a single tracked person.
    
    Attributes:
        track_id: Tracking ID of person
        movement_state: Current movement state
        movement_distance: Total movement distance
        average_velocity: Average velocity
        time_visible: Frames person has been visible
        position: Current position [x, y]
        zone: Assigned zone
        near_flood: Whether person is near flood region
        distance_to_flood: Distance to nearest flood region
        isolated: Whether person is isolated
        nearest_person_distance: Distance to nearest other person
        group_size: Number of persons in same group
        flood_proximity_level: LOW, MEDIUM, HIGH proximity to flood
    """
    track_id: int
    movement_state: MovementState = MovementState.UNKNOWN
    movement_distance: float = 0.0
    average_velocity: float = 0.0
    time_visible: int = 0
    position: List[float] = field(default_factory=lambda: [0.0, 0.0])
    zone: str = "UNKNOWN"
    near_flood: bool = False
    distance_to_flood: float = float('inf')
    isolated: bool = False
    nearest_person_distance: float = float('inf')
    group_size: int = 1
    flood_proximity_level: str = "N/A"
    
    def to_dict(self) -> dict:
        """Convert to dictionary representation."""
        return {
            "track_id": self.track_id,
            "movement_state": self.movement_state.value,
            "movement_distance": round(self.movement_distance, 1),
            "average_velocity": round(self.average_velocity, 2),
            "time_visible": self.time_visible,
            "position": [round(p, 1) for p in self.position],
            "zone": self.zone,
            "near_flood": self.near_flood,
            "distance_to_flood": round(self.distance_to_flood, 1) if self.distance_to_flood != float('inf') else "N/A",
            "isolated": self.isolated,
            "nearest_person_distance": round(self.nearest_person_distance, 1) if self.nearest_person_distance != float('inf') else "N/A",
            "group_size": self.group_size,
            "flood_proximity_level": self.flood_proximity_level
        }
    
    def __repr__(self) -> str:
        return (f"PersonAnalysis(track={self.track_id}, "
                f"state={self.movement_state.value}, "
                f"zone={self.zone}, "
                f"flood_proximity={self.flood_proximity_level})")


class PersonAnalyzer:
    """
    Analyzes tracked persons for movement, flood proximity, and isolation.
    """
    
    def __init__(
        self,
        movement_threshold: float = 5.0,
        stationary_frames: int = 10,
        proximity_threshold: float = 50.0,
        isolation_threshold: float = 100.0,
        group_distance: float = 80.0,
        min_visible_frames: int = 5,
        flood_proximity_high: float = 30.0,
        flood_proximity_medium: float = 80.0
    ):
        """
        Initialize person analyzer.
        
        Args:
            movement_threshold: Pixels per frame to consider as moving
            stationary_frames: Frames with low movement to classify as STATIONARY
            proximity_threshold: Pixels to flood region to consider "near_flood"
            isolation_threshold: Pixels to nearest person to consider "isolated"
            group_distance: Pixels to consider persons as group
            min_visible_frames: Minimum frames to analyze movement
            flood_proximity_high: Very close to flood (high risk)
            flood_proximity_medium: Moderately close to flood (medium risk)
        """
        self.logger = logging.getLogger(__name__)
        self.movement_threshold = movement_threshold
        self.stationary_frames = stationary_frames
        self.proximity_threshold = proximity_threshold
        self.isolation_threshold = isolation_threshold
        self.group_distance = group_distance
        self.min_visible_frames = min_visible_frames
        self.flood_proximity_high = flood_proximity_high
        self.flood_proximity_medium = flood_proximity_medium
        
        self.logger.info("Person analyzer initialized")
        self.logger.info(f"Movement threshold: {movement_threshold} px/frame")
        self.logger.info(f"Flood proximity: {flood_proximity_high}px (HIGH), {flood_proximity_medium}px (MEDIUM)")
        self.logger.info(f"Isolation threshold: {isolation_threshold}px")
    
    def analyze(
        self,
        tracking_result: TrackingResult,
        flood_result: Optional[FloodResult] = None,
        zones_config: Optional[dict] = None
    ) -> List[PersonAnalysis]:
        """
        Analyze all tracked persons in a frame.
        
        Args:
            tracking_result: Tracking results
            flood_result: Flood segmentation results (optional)
            zones_config: Zone configuration for zone assignment
            
        Returns:
            List of PersonAnalysis objects
        """
        persons = tracking_result.get_tracks_by_category_from_tracking() if hasattr(tracking_result, 'get_tracks_by_category_from_tracking') else []
        
        # If no specialized method, filter manually
        if not persons:
            from src.detection.classes import ObjectCategory
            persons = [t for t in tracking_result.tracked_objects if t.category == ObjectCategory.PERSON]
        
        if not persons:
            return []
        
        # Calculate distances between persons
        person_positions = [person.center for person in persons]
        
        analyses = []
        
        for person in persons:
            analysis = self._analyze_person(
                person,
                persons,
                person_positions,
                flood_result,
                zones_config
            )
            analyses.append(analysis)
        
        return analyses
    
    def _analyze_person(
        self,
        person: TrackedObject,
        all_persons: List[TrackedObject],
        all_positions: List[List[float]],
        flood_result: Optional[FloodResult],
        zones_config: Optional[dict]
    ) -> PersonAnalysis:
        """Analyze a single person."""
        # Calculate movement
        movement_state, movement_distance, avg_velocity = self._analyze_movement(person)
        
        # Calculate flood proximity
        near_flood, distance_to_flood, flood_proximity_level = self._analyze_flood_proximity(
            person, flood_result
        )
        
        # Calculate isolation
        isolated, nearest_person_distance, group_size = self._analyze_isolation(
            person, all_persons, all_positions
        )
        
        # Assign zone
        zone = self._assign_zone(person, zones_config)
        
        analysis = PersonAnalysis(
            track_id=person.track_id,
            movement_state=movement_state,
            movement_distance=movement_distance,
            average_velocity=avg_velocity,
            time_visible=person.track_duration,
            position=person.center,
            zone=zone,
            near_flood=near_flood,
            distance_to_flood=distance_to_flood,
            isolated=isolated,
            nearest_person_distance=nearest_person_distance,
            group_size=group_size,
            flood_proximity_level=flood_proximity_level
        )
        
        return analysis
    
    def _analyze_movement(self, person: TrackedObject) -> tuple:
        """Analyze movement state of a person."""
        if len(person.position_history) < 2:
            return MovementState.UNKNOWN, 0.0, 0.0
        
        # Calculate total movement distance
        movement_distance = person.get_movement_distance()
        average_velocity = person.get_average_velocity()
        
        # Determine movement state
        if len(person.position_history) < self.min_visible_frames:
            movement_state = MovementState.UNKNOWN
        elif average_velocity < self.movement_threshold:
            movement_state = MovementState.STATIONARY
        else:
            movement_state = MovementState.MOVING
        
        return movement_state, movement_distance, average_velocity
    
    def _analyze_flood_proximity(
        self,
        person: TrackedObject,
        flood_result: Optional[FloodResult]
    ) -> tuple:
        """Analyze person's proximity to flood regions."""
        if not flood_result or not flood_result.flood_detected or not flood_result.flood_mask is not None:
            return False, float('inf'), "N/A"
        
        person_center = person.center
        
        # Calculate distance to nearest flood pixel
        distance_to_flood = self._calculate_distance_to_mask(
            person_center,
            flood_result.flood_mask
        )
        
        # Determine proximity
        if distance_to_flood <= self.flood_proximity_high:
            proximity_level = "HIGH"
            near_flood = True
        elif distance_to_flood <= self.flood_proximity_medium:
            proximity_level = "MEDIUM"
            near_flood = distance_to_flood <= self.proximity_threshold
        else:
            proximity_level = "LOW"
            near_flood = False
        
        return near_flood, distance_to_flood, proximity_level
    
    def _analyze_isolation(
        self,
        person: TrackedObject,
        all_persons: List[TrackedObject],
        all_positions: List[List[float]]
    ) -> tuple:
        """Analyze person's isolation status."""
        if len(all_persons) <= 1:
            return True, float('inf'), 1
        
        person_center = person.center
        distances = []
        
        for other_person, other_pos in zip(all_persons, all_positions):
            if other_person.track_id == person.track_id:
                continue
            
            distance = np.sqrt(
                (person_center[0] - other_pos[0])**2 +
                (person_center[1] - other_pos[1])**2
            )
            distances.append(distance)
        
        if not distances:
            return True, float('inf'), 1
        
        nearest_distance = min(distances)
        isolated = nearest_distance > self.isolation_threshold
        
        # Calculate group size
        group_size = sum(1 for d in distances if d <= self.group_distance) + 1
        
        return isolated, nearest_distance, group_size
    
    def _calculate_distance_to_mask(
        self,
        point: List[float],
        mask: np.ndarray
    ) -> float:
        """Calculate minimum distance from point to mask pixels."""
        if mask is None or np.sum(mask > 0) == 0:
            return float('inf')
        
        # Get all mask pixel coordinates
        mask_pixels = np.column_stack(np.where(mask > 0))
        
        if len(mask_pixels) == 0:
            return float('inf')
        
        # Calculate distances to all mask pixels
        distances = np.sqrt(
            (mask_pixels[:, 1] - point[0])**2 +  # x coordinate
            (mask_pixels[:, 0] - point[1])**2    # y coordinate
        )
        
        return float(np.min(distances))
    
    def _assign_zone(self, person: TrackedObject, zones_config: Optional[dict]) -> str:
        """Assign zone based on person position."""
        if not zones_config:
            return "UNKNOWN"
        
        rows = zones_config.get("rows", 3)
        columns = zones_config.get("columns", 3)
        
        # Calculate zone based on position
        # This is a simplified version - actual zone assignment would need frame dimensions
        if hasattr(person, 'bbox'):
            x1, y1, x2, y2 = person.bbox
            center_x = (x1 + x2) / 2
            center_y = (y1 + y2) / 2
            
            # Assume frame dimensions (would need to be passed)
            frame_width = zones_config.get("frame_width", 1280)
            frame_height = zones_config.get("frame_height", 720)
            
            col = min(int(center_x / (frame_width / columns)), columns - 1)
            row = min(int(center_y / (frame_height / rows)), rows - 1)
            
            # Convert to zone label (A1, B2, etc.)
            zone_label = f"{chr(65 + row)}{col + 1}"
            return zone_label
        
        return "UNKNOWN"
    
    def get_analysis_summary(self, analyses: List[PersonAnalysis]) -> dict:
        """Get summary of person analyses."""
        if not analyses:
            return {
                "total_persons": 0,
                "stationary_count": 0,
                "moving_count": 0,
                "near_flood_count": 0,
                "isolated_count": 0,
                "high_flood_proximity_count": 0
            }
        
        return {
            "total_persons": len(analyses),
            "stationary_count": sum(1 for a in analyses if a.movement_state == MovementState.STATIONARY),
            "moving_count": sum(1 for a in analyses if a.movement_state == MovementState.MOVING),
            "near_flood_count": sum(1 for a in analyses if a.near_flood),
            "isolated_count": sum(1 for a in analyses if a.isolated),
            "high_flood_proximity_count": sum(1 for a in analyses if a.flood_proximity_level == "HIGH")
        }