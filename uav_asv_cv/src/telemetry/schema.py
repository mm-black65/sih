"""
Telemetry Schema Module
Defines the official telemetry data structure.
"""

from dataclasses import dataclass, field
from typing import List, Dict, Optional, Any
from enum import Enum
import json


class TelemetrySchema:
    """
    Defines the telemetry data structure.
    
    This is the interface between CV system and external communication.
    """
    
    # Schema version
    VERSION = "1.0"
    
    # Required fields
    REQUIRED_FIELDS = [
        "mission_id",
        "timestamp",
        "frame",
        "scene"
    ]
    
    # Optional fields
    OPTIONAL_FIELDS = [
        "risk",
        "zone",
        "detections",
        "tracks",
        "priorities",
        "recommendations"
    ]
    
    @classmethod
    def validate(cls, packet: dict) -> bool:
        """
        Validate telemetry packet against schema.
        
        Args:
            packet: Telemetry packet
            
        Returns:
            True if valid, False otherwise
        """
        # Check required fields
        for field in cls.REQUIRED_FIELDS:
            if field not in packet:
                return False
        
        # Validate mission_id
        if not isinstance(packet["mission_id"], str):
            return False
        
        # Validate timestamp
        if not isinstance(packet["timestamp"], (int, float)):
            return False
        
        # Validate frame
        if not isinstance(packet["frame"], int):
            return False
        
        # Validate scene
        if not isinstance(packet["scene"], dict):
            return False
        
        return True
    
    @classmethod
    def get_schema_definition(cls) -> dict:
        """Get schema definition."""
        return {
            "version": cls.VERSION,
            "required_fields": cls.REQUIRED_FIELDS,
            "optional_fields": cls.OPTIONAL_FIELDS,
            "example": cls.get_example()
        }
    
    @classmethod
    def get_example(cls) -> dict:
        """Get example telemetry packet."""
        return {
            "mission_id": "UAV-001",
            "timestamp": 42.52,
            "frame": 1275,
            "scene": {
                "people": 8,
                "high_priority": 2,
                "boats": 1,
                "vehicles": 3,
                "obstacles": 2,
                "flood_percent": 64.2
            },
            "risk": {
                "level": "HIGH",
                "score": 0.82,
                "reasons": ["high_flood_coverage", "multiple_people"]
            },
            "zone": {
                "current": "B2",
                "safe_zones": ["A1", "A3"],
                "flooded_zones": ["B3", "C2", "C3"]
            }
        }


@dataclass
class SceneData:
    """Scene summary data."""
    people: int = 0
    high_priority: int = 0
    boats: int = 0
    vehicles: int = 0
    obstacles: int = 0
    flood_percent: float = 0.0
    
    def to_dict(self) -> dict:
        return {
            "people": self.people,
            "high_priority": self.high_priority,
            "boats": self.boats,
            "vehicles": self.vehicles,
            "obstacles": self.obstacles,
            "flood_percent": round(self.flood_percent, 1)
        }


@dataclass
class RiskData:
    """Risk assessment data."""
    level: str = "LOW"
    score: float = 0.0
    reasons: List[str] = field(default_factory=list)
    
    def to_dict(self) -> dict:
        return {
            "level": self.level,
            "score": round(self.score, 3),
            "reasons": self.reasons
        }


@dataclass
class ZoneData:
    """Zone analysis data."""
    current: str = "UNKNOWN"
    safe_zones: List[str] = field(default_factory=list)
    flooded_zones: List[str] = field(default_factory=list)
    high_priority_zones: List[str] = field(default_factory=list)
    recommended_zone: str = "N/A"
    
    def to_dict(self) -> dict:
        return {
            "current": self.current,
            "safe_zones": self.safe_zones,
            "flooded_zones": self.flooded_zones,
            "high_priority_zones": self.high_priority_zones,
            "recommended_zone": self.recommended_zone
        }