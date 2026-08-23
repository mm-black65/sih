"""
Route Analysis Module
Provides CV-derived route recommendations based on zone analysis.
"""

import logging
import numpy as np
from dataclasses import dataclass, field
from typing import List, Tuple, Optional, Dict

from src.analysis.zones import Zone, ZoneAnalysisResult, ZoneState


@dataclass
class RouteRecommendation:
    """
    Route recommendation based on zone analysis.
    
    Attributes:
        recommended_zone: Recommended zone ID
        reason: Reason for recommendation
        safe_zones: List of safe zones
        avoid_zones: List of zones to avoid
        confidence: Confidence in recommendation
    """
    recommended_zone: str
    reason: str
    safe_zones: List[str] = field(default_factory=list)
    avoid_zones: List[str] = field(default_factory=list)
    confidence: float = 0.0
    
    def to_dict(self) -> dict:
        """Convert to dictionary representation."""
        return {
            "recommended_zone": self.recommended_zone,
            "reason": self.reason,
            "safe_zones": self.safe_zones,
            "avoid_zones": self.avoid_zones,
            "confidence": round(self.confidence, 2)
        }
    
    def __repr__(self) -> str:
        return (f"RouteRecommendation(zone={self.recommended_zone}, "
                f"reason={self.reason}, confidence={self.confidence:.2f})")


class RouteAnalyzer:
    """
    Analyzes zones and provides route recommendations.
    """
    
    def __init__(
        self,
        analyze_zones: bool = True,
        recommend_safe_zone: bool = True,
        avoid_flooded: bool = True,
        avoid_obstructed: bool = True
    ):
        """
        Initialize route analyzer.
        
        Args:
            analyze_zones: Analyze zones for routing
            recommend_safe_zone: Recommend safe zones
            avoid_flooded: Avoid flooded zones
            avoid_obstructed: Avoid obstructed zones
        """
        self.logger = logging.getLogger(__name__)
        self.analyze_zones = analyze_zones
        self.recommend_safe_zone = recommend_safe_zone
        self.avoid_flooded = avoid_flooded
        self.avoid_obstructed = avoid_obstructed
        
        self.logger.info("Route analyzer initialized")
    
    def analyze(
        self,
        zone_result: ZoneAnalysisResult
    ) -> RouteRecommendation:
        """
        Analyze zones and provide route recommendation.
        
        Args:
            zone_result: Zone analysis result
            
        Returns:
            RouteRecommendation object
        """
        safe_zones = zone_result.get_safe_zones()
        flooded_zones = zone_result.get_flooded_zones()
        high_priority_zones = zone_result.get_high_priority_zones()
        
        # Collect avoid zones
        avoid_zones = []
        if self.avoid_flooded:
            avoid_zones.extend([z.zone_id for z in flooded_zones])
        if self.avoid_obstructed:
            avoid_zones.extend([z.zone_id for z in zone_result.zones if z.state == ZoneState.OBSTRUCTED])
        
        # Find recommended zone
        recommended_zone = None
        reason = ""
        confidence = 0.0
        
        if self.recommend_safe_zone and safe_zones:
            # Prefer safe zones with no people (less crowded)
            empty_safe_zones = [z for z in safe_zones if z.people_count == 0]
            
            if empty_safe_zones:
                # Choose the largest safe zone
                recommended = max(empty_safe_zones, key=lambda z: self._zone_area(z))
                recommended_zone = recommended.zone_id
                reason = "nearest_safe_zone"
                confidence = 0.9
            else:
                # Choose safe zone with fewest people
                recommended = min(safe_zones, key=lambda z: z.people_count)
                recommended_zone = recommended.zone_id
                reason = "least_crowded_safe_zone"
                confidence = 0.7
        
        if not recommended_zone:
            # No safe zones - recommend zone with lowest flood
            if zone_result.zones:
                min_flood_zone = min(zone_result.zones, key=lambda z: z.flood_percent)
                recommended_zone = min_flood_zone.zone_id
                reason = "lowest_flood_zone"
                confidence = 0.4
        
        safe_zone_ids = [z.zone_id for z in safe_zones]
        
        recommendation = RouteRecommendation(
            recommended_zone=recommended_zone or "N/A",
            reason=reason,
            safe_zones=safe_zone_ids,
            avoid_zones=avoid_zones,
            confidence=confidence
        )
        
        return recommendation
    
    def _zone_area(self, zone: Zone) -> int:
        """Calculate zone area."""
        x1, y1, x2, y2 = zone.bbox
        return (x2 - x1) * (y2 - y1)
    
    def get_route_summary(self, recommendation: RouteRecommendation) -> dict:
        """Get route recommendation summary."""
        return recommendation.to_dict()