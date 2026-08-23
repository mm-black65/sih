"""
Event Generation Module
Generates events for meaningful state changes.
"""

import logging
from dataclasses import dataclass, field
from typing import List, Dict, Optional, Set
from pathlib import Path
import json
from enum import Enum


class EventType(Enum):
    """Event types."""
    PERSON_DETECTED = "PERSON_DETECTED"
    HIGH_PRIORITY_PERSON = "HIGH_PRIORITY_PERSON"
    FLOOD_REGION_DETECTED = "FLOOD_REGION_DETECTED"
    OBSTACLE_DETECTED = "OBSTACLE_DETECTED"
    BOAT_DETECTED = "BOAT_DETECTED"
    RISK_CHANGED = "RISK_CHANGED"
    PERSON_LOST = "PERSON_LOST"
    COMMUNICATION_DATA_READY = "COMMUNICATION_DATA_READY"
    ZONE_STATE_CHANGED = "ZONE_STATE_CHANGED"


@dataclass
class Event:
    """
    Represents a generated event.
    
    Attributes:
        event_type: Type of event
        timestamp: Event timestamp
        track_id: Associated track ID (if applicable)
        zone: Associated zone (if applicable)
        details: Additional event details
    """
    event_type: EventType
    timestamp: float
    track_id: Optional[int] = None
    zone: Optional[str] = None
    details: dict = field(default_factory=dict)
    
    def to_dict(self) -> dict:
        """Convert to dictionary."""
        return {
            "event": self.event_type.value,
            "timestamp": round(self.timestamp, 3),
            "track_id": self.track_id,
            "zone": self.zone,
            "details": self.details
        }
    
    def __repr__(self) -> str:
        return f"Event({self.event_type.value}, t={self.timestamp:.2f}s)"


class EventGenerator:
    """
    Generates events with debouncing to avoid duplicates.
    """
    
    def __init__(self, debounce_frames: int = 30):
        """
        Initialize event generator.
        
        Args:
            debounce_frames: Minimum frames between same event type
        """
        self.logger = logging.getLogger(__name__)
        self.debounce_frames = debounce_frames
        self.events: List[Event] = []
        self.last_event_frame: Dict[EventType, int] = {}
        self.active_track_ids: Set[int] = set()
        self.last_risk_level: str = "UNKNOWN"
        
        self.logger.info(f"Event generator initialized")
        self.logger.info(f"Debounce frames: {debounce_frames}")
    
    def generate_events(
        self,
        frame_index: int,
        timestamp: float,
        tracking_result=None,
        flood_result=None,
        risk_assessment=None,
        person_priorities=None,
        zone_result=None
    ) -> List[Event]:
        """
        Generate events based on current state.
        
        Args:
            frame_index: Current frame index
            timestamp: Current timestamp
            tracking_result: Tracking results
            flood_result: Flood segmentation results
            risk_assessment: Risk assessment
            person_priorities: Person priorities
            zone_result: Zone analysis results
            
        Returns:
            List of new events
        """
        new_events = []
        
        # Check for person detection
        if tracking_result:
            current_track_ids = set()
            
            for track in tracking_result.tracked_objects:
                if track.class_name == "person":
                    current_track_ids.add(track.track_id)
                    
                    # New person detected
                    if track.track_id not in self.active_track_ids:
                        if self._should_generate(EventType.PERSON_DETECTED, frame_index):
                            event = Event(
                                event_type=EventType.PERSON_DETECTED,
                                timestamp=timestamp,
                                track_id=track.track_id,
                                details={"position": track.center}
                            )
                            new_events.append(event)
                            self.last_event_frame[EventType.PERSON_DETECTED] = frame_index
            
            # Person lost
            lost_tracks = self.active_track_ids - current_track_ids
            for lost_id in lost_tracks:
                if self._should_generate(EventType.PERSON_LOST, frame_index):
                    event = Event(
                        event_type=EventType.PERSON_LOST,
                        timestamp=timestamp,
                        track_id=lost_id
                    )
                    new_events.append(event)
                    self.last_event_frame[EventType.PERSON_LOST] = frame_index
            
            self.active_track_ids = current_track_ids
        
        # Check for high priority persons
        if person_priorities:
            high_priority_ids = [
                p.track_id for p in person_priorities 
                if p.priority.value == "HIGH"
            ]
            
            if high_priority_ids:
                if self._should_generate(EventType.HIGH_PRIORITY_PERSON, frame_index):
                    for pid in high_priority_ids:
                        event = Event(
                            event_type=EventType.HIGH_PRIORITY_PERSON,
                            timestamp=timestamp,
                            track_id=pid
                        )
                        new_events.append(event)
                    self.last_event_frame[EventType.HIGH_PRIORITY_PERSON] = frame_index
        
        # Check for flood detection
        if flood_result and flood_result.flood_detected:
            if self._should_generate(EventType.FLOOD_REGION_DETECTED, frame_index):
                event = Event(
                    event_type=EventType.FLOOD_REGION_DETECTED,
                    timestamp=timestamp,
                    details={
                        "flood_percent": flood_result.flood_area_percent,
                        "region_count": len(flood_result.flood_regions)
                    }
                )
                new_events.append(event)
                self.last_event_frame[EventType.FLOOD_REGION_DETECTED] = frame_index
        
        # Check for risk changes
        if risk_assessment:
            if risk_assessment.risk_level.value != self.last_risk_level:
                if self._should_generate(EventType.RISK_CHANGED, frame_index):
                    event = Event(
                        event_type=EventType.RISK_CHANGED,
                        timestamp=timestamp,
                        details={
                            "previous_level": self.last_risk_level,
                            "new_level": risk_assessment.risk_level.value,
                            "score": risk_assessment.score
                        }
                    )
                    new_events.append(event)
                    self.last_event_frame[EventType.RISK_CHANGED] = frame_index
                self.last_risk_level = risk_assessment.risk_level.value
        
        # Add events to list
        self.events.extend(new_events)
        
        return new_events
    
    def _should_generate(self, event_type: EventType, current_frame: int) -> bool:
        """Check if event should be generated (debouncing)."""
        last_frame = self.last_event_frame.get(event_type, -self.debounce_frames - 1)
        return (current_frame - last_frame) >= self.debounce_frames
    
    def get_all_events(self) -> List[Event]:
        """Get all generated events."""
        return self.events
    
    def get_events_by_type(self, event_type: EventType) -> List[Event]:
        """Get events by type."""
        return [e for e in self.events if e.event_type == event_type]
    
    def save_events(self, filepath: Path):
        """Save events to JSON file."""
        filepath.parent.mkdir(parents=True, exist_ok=True)
        
        events_data = [e.to_dict() for e in self.events]
        
        with open(filepath, 'w') as f:
            json.dump({
                "total_events": len(events_data),
                "events": events_data
            }, f, indent=2)
    
    def clear(self):
        """Clear all events."""
        self.events.clear()
        self.last_event_frame.clear()
        self.active_track_ids.clear()
        self.last_risk_level = "UNKNOWN"