"""
Telemetry Packet Builder Module
Converts CV state into telemetry packets.
"""

import logging
from typing import List, Dict, Optional, Any
from pathlib import Path
import json

from src.telemetry.schema import TelemetrySchema, SceneData, RiskData, ZoneData
from src.tracking.classes import TrackingResult
from src.segmentation.flood import FloodResult
from src.analysis.risk import RiskAssessment, PersonPriority
from src.analysis.zones import ZoneAnalysisResult
from src.analysis.route import RouteRecommendation


class TelemetryPacketBuilder:
    """
    Builds telemetry packets from CV analysis results.
    """
    
    def __init__(
        self,
        mission_id: str = "UAV-001",
        include_detections: bool = True,
        include_tracks: bool = True,
        include_flood: bool = True,
        include_zones: bool = True,
        include_risk: bool = True,
        include_priorities: bool = True
    ):
        """
        Initialize packet builder.
        
        Args:
            mission_id: Mission identifier
            include_detections: Include detection details
            include_tracks: Include tracking details
            include_flood: Include flood data
            include_zones: Include zone data
            include_risk: Include risk data
            include_priorities: Include priority details
        """
        self.logger = logging.getLogger(__name__)
        self.mission_id = mission_id
        self.include_detections = include_detections
        self.include_tracks = include_tracks
        self.include_flood = include_flood
        self.include_zones = include_zones
        self.include_risk = include_risk
        self.include_priorities = include_priorities
        
        self.logger.info(f"Telemetry packet builder initialized")
        self.logger.info(f"Mission ID: {mission_id}")
    
    def build_packet(
        self,
        frame_index: int,
        timestamp: float,
        tracking_result: Optional[TrackingResult] = None,
        flood_result: Optional[FloodResult] = None,
        risk_assessment: Optional[RiskAssessment] = None,
        person_priorities: Optional[List[PersonPriority]] = None,
        zone_result: Optional[ZoneAnalysisResult] = None,
        route_recommendation: Optional[RouteRecommendation] = None
    ) -> dict:
        """
        Build telemetry packet from analysis results.
        
        Args:
            frame_index: Frame number
            timestamp: Timestamp in seconds
            tracking_result: Tracking results
            flood_result: Flood segmentation results
            risk_assessment: Risk assessment
            person_priorities: Person priorities
            zone_result: Zone analysis results
            route_recommendation: Route recommendation
            
        Returns:
            Telemetry packet dictionary
        """
        packet = {
            "mission_id": self.mission_id,
            "timestamp": round(timestamp, 3),
            "frame": frame_index,
            "schema_version": TelemetrySchema.VERSION
        }
        
        # Build scene data
        scene = self._build_scene_data(
            tracking_result,
            flood_result,
            person_priorities
        )
        packet["scene"] = scene
        
        # Add risk data
        if self.include_risk and risk_assessment:
            packet["risk"] = risk_assessment.to_dict()
        
        # Add zone data
        if self.include_zones and zone_result:
            packet["zones"] = zone_result.to_dict()
        
        # Add route recommendation
        if route_recommendation:
            packet["recommendation"] = route_recommendation.to_dict()
        
        # Add tracking details
        if self.include_tracks and tracking_result:
            packet["tracks"] = [
                t.to_dict() for t in tracking_result.tracked_objects
            ]
        
        # Add flood data
        if self.include_flood and flood_result:
            packet["flood"] = flood_result.to_dict()
        
        # Add priority details
        if self.include_priorities and person_priorities:
            packet["priorities"] = [p.to_dict() for p in person_priorities]
        
        return packet
    
    def _build_scene_data(
        self,
        tracking_result: Optional[TrackingResult],
        flood_result: Optional[FloodResult],
        person_priorities: Optional[List[PersonPriority]]
    ) -> dict:
        """Build scene summary data."""
        scene = SceneData()
        
        if tracking_result:
            scene.people = tracking_result.person_count
            scene.vehicles = tracking_result.vehicle_count
            scene.boats = tracking_result.watercraft_count
        
        if person_priorities:
            scene.high_priority = sum(
                1 for p in person_priorities 
                if p.priority.value == "HIGH"
            )
        
        if flood_result:
            scene.flood_percent = flood_result.flood_area_percent
        
        return scene.to_dict()
    
    def save_packet_jsonl(self, packet: dict, filepath: Path):
        """
        Save packet as JSON Lines format.
        
        Args:
            packet: Telemetry packet
            filepath: Path to output file
        """
        filepath.parent.mkdir(parents=True, exist_ok=True)
        
        with open(filepath, 'a') as f:
            f.write(json.dumps(packet) + '\n')
    
    def save_packet_json(self, packets: List[dict], filepath: Path):
        """
        Save packets as JSON array.
        
        Args:
            packets: List of telemetry packets
            filepath: Path to output file
        """
        filepath.parent.mkdir(parents=True, exist_ok=True)
        
        with open(filepath, 'w') as f:
            json.dump(packets, f, indent=2)