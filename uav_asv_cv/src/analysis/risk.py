"""
Risk and Priority Analysis Module
Calculates scene risk levels and person priorities.
"""

import logging
import numpy as np
from dataclasses import dataclass, field
from typing import List, Tuple, Optional, Dict
from enum import Enum

from src.analysis.people import PersonAnalysis, MovementState
from src.segmentation.flood import FloodResult
from src.tracking.classes import TrackingResult


class RiskLevel(Enum):
    """Risk levels for scene assessment."""
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class PriorityLevel(Enum):
    """Priority levels for persons."""
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"


@dataclass
class PersonPriority:
    """
    Priority assessment for a person.
    
    Attributes:
        track_id: Tracking ID of person
        priority: Priority level
        score: Priority score (0.0 to 1.0)
        reasons: List of reasons for priority
    """
    track_id: int
    priority: PriorityLevel
    score: float
    reasons: List[str] = field(default_factory=list)
    
    def to_dict(self) -> dict:
        """Convert to dictionary representation."""
        return {
            "track_id": self.track_id,
            "priority": self.priority.value,
            "score": round(self.score, 3),
            "reasons": self.reasons
        }
    
    def __repr__(self) -> str:
        return (f"PersonPriority(track={self.track_id}, "
                f"priority={self.priority.value}, "
                f"score={self.score:.2f}, "
                f"reasons={self.reasons})")


@dataclass
class RiskAssessment:
    """
    Risk assessment for a scene.
    
    Attributes:
        risk_level: Overall risk level
        score: Risk score (0.0 to 1.0)
        reasons: List of risk factors
        flood_percent: Flood coverage percentage
        people_count: Number of people
        high_priority_count: Number of high priority persons
        obstacle_count: Number of obstacles
    """
    risk_level: RiskLevel
    score: float
    reasons: List[str] = field(default_factory=list)
    flood_percent: float = 0.0
    people_count: int = 0
    high_priority_count: int = 0
    obstacle_count: int = 0
    
    def to_dict(self) -> dict:
        """Convert to dictionary representation."""
        return {
            "risk_level": self.risk_level.value,
            "score": round(self.score, 3),
            "reasons": self.reasons,
            "flood_percent": round(self.flood_percent, 1),
            "people_count": self.people_count,
            "high_priority_count": self.high_priority_count,
            "obstacle_count": self.obstacle_count
        }
    
    def __repr__(self) -> str:
        return (f"RiskAssessment(level={self.risk_level.value}, "
                f"score={self.score:.2f}, "
                f"reasons={self.reasons})")


class RiskAnalyzer:
    """
    Analyzes scene risk and person priorities.
    """
    
    def __init__(
        self,
        high_threshold: float = 0.70,
        critical_threshold: float = 0.90,
        factor_weights: Optional[Dict[str, float]] = None,
        priority_weights: Optional[Dict[str, float]] = None,
        priority_high_threshold: float = 0.65,
        priority_medium_threshold: float = 0.35
    ):
        """
        Initialize risk analyzer.
        
        Args:
            high_threshold: Score threshold for HIGH risk
            critical_threshold: Score threshold for CRITICAL risk
            factor_weights: Weights for risk factors
            priority_weights: Weights for priority factors
            priority_high_threshold: Threshold for HIGH priority
            priority_medium_threshold: Threshold for MEDIUM priority
        """
        self.logger = logging.getLogger(__name__)
        self.high_threshold = high_threshold
        self.critical_threshold = critical_threshold
        self.priority_high_threshold = priority_high_threshold
        self.priority_medium_threshold = priority_medium_threshold
        
        # Default factor weights
        self.factor_weights = factor_weights or {
            "flood_coverage": 0.30,
            "people_count": 0.25,
            "high_priority_count": 0.25,
            "obstacles": 0.20
        }
        
        # Default priority weights
        self.priority_weights = priority_weights or {
            "near_flood": 0.40,
            "low_movement": 0.30,
            "isolation": 0.30
        }
        
        self.logger.info("Risk analyzer initialized")
        self.logger.info(f"High threshold: {high_threshold}")
        self.logger.info(f"Critical threshold: {critical_threshold}")
    
    def analyze_scene_risk(
        self,
        flood_result: Optional[FloodResult],
        tracking_result: Optional[TrackingResult],
        person_priorities: List[PersonPriority],
        obstacle_count: int = 0
    ) -> RiskAssessment:
        """
        Analyze overall scene risk.
        
        Args:
            flood_result: Flood segmentation results
            tracking_result: Tracking results
            person_priorities: Person priority assessments
            obstacle_count: Number of detected obstacles
            
        Returns:
            RiskAssessment object
        """
        reasons = []
        
        # Get flood coverage
        flood_percent = flood_result.flood_area_percent if flood_result and flood_result.flood_detected else 0.0
        
        # Get people count
        people_count = len(person_priorities) if person_priorities else 0
        
        # Get high priority count
        high_priority_count = sum(
            1 for p in person_priorities if p.priority == PriorityLevel.HIGH
        )
        
        # Calculate risk score
        risk_score = 0.0
        
        # Flood coverage factor
        if flood_percent > 0:
            flood_factor = min(flood_percent / 50.0, 1.0)  # 50% flood = max score
            risk_score += flood_factor * self.factor_weights["flood_coverage"]
            if flood_percent > 30:
                reasons.append("high_flood_coverage")
        
        # People count factor
        if people_count > 0:
            people_factor = min(people_count / 10.0, 1.0)  # 10 people = max score
            risk_score += people_factor * self.factor_weights["people_count"]
            if people_count > 5:
                reasons.append("multiple_people")
        
        # High priority count factor
        if high_priority_count > 0:
            priority_factor = min(high_priority_count / 5.0, 1.0)  # 5 high priority = max score
            risk_score += priority_factor * self.factor_weights["high_priority_count"]
            reasons.append("high_priority_persons")
        
        # Obstacles factor
        if obstacle_count > 0:
            obstacle_factor = min(obstacle_count / 5.0, 1.0)  # 5 obstacles = max score
            risk_score += obstacle_factor * self.factor_weights["obstacles"]
            reasons.append("obstacle_detected")
        
        # Determine risk level
        risk_level = self._determine_risk_level(risk_score)
        
        # Add default reason if no specific reasons
        if not reasons:
            if risk_score < 0.3:
                reasons.append("low_risk_scene")
            else:
                reasons.append("moderate_risk")
        
        assessment = RiskAssessment(
            risk_level=risk_level,
            score=risk_score,
            reasons=reasons,
            flood_percent=flood_percent,
            people_count=people_count,
            high_priority_count=high_priority_count,
            obstacle_count=obstacle_count
        )
        
        return assessment
    
    def assess_person_priority(
        self,
        person_analysis: PersonAnalysis
    ) -> PersonPriority:
        """
        Assess priority for a single person.
        
        Args:
            person_analysis: Person analysis result
            
        Returns:
            PersonPriority object
        """
        score = 0.0
        reasons = []
        
        # Near flood factor
        if person_analysis.near_flood:
            score += self.priority_weights["near_flood"]
            reasons.append("near_flood_region")
        elif person_analysis.flood_proximity_level == "MEDIUM":
            score += self.priority_weights["near_flood"] * 0.5
            reasons.append("moderate_flood_proximity")
        
        # Low movement factor
        if person_analysis.movement_state == MovementState.STATIONARY:
            score += self.priority_weights["low_movement"]
            reasons.append("low_movement")
        elif person_analysis.movement_state == MovementState.UNKNOWN:
            score += self.priority_weights["low_movement"] * 0.5
            reasons.append("unknown_movement")
        
        # Isolation factor
        if person_analysis.isolated:
            score += self.priority_weights["isolation"]
            reasons.append("isolated")
        
        # Determine priority level
        priority = self._determine_priority_level(score)
        
        # Add default reason if no specific reasons
        if not reasons:
            reasons.append("no_immediate_risk_factors")
        
        person_priority = PersonPriority(
            track_id=person_analysis.track_id,
            priority=priority,
            score=score,
            reasons=reasons
        )
        
        return person_priority
    
    def assess_all_priorities(
        self,
        person_analyses: List[PersonAnalysis]
    ) -> List[PersonPriority]:
        """
        Assess priorities for all persons.
        
        Args:
            person_analyses: List of person analyses
            
        Returns:
            List of PersonPriority objects
        """
        priorities = []
        
        for analysis in person_analyses:
            priority = self.assess_person_priority(analysis)
            priorities.append(priority)
        
        return priorities
    
    def _determine_risk_level(self, score: float) -> RiskLevel:
        """Determine risk level from score."""
        if score >= self.critical_threshold:
            return RiskLevel.CRITICAL
        elif score >= self.high_threshold:
            return RiskLevel.HIGH
        elif score >= 0.30:
            return RiskLevel.MEDIUM
        else:
            return RiskLevel.LOW
    
    def _determine_priority_level(self, score: float) -> PriorityLevel:
        """Determine priority level from score."""
        if score >= self.priority_high_threshold:
            return PriorityLevel.HIGH
        elif score >= self.priority_medium_threshold:
            return PriorityLevel.MEDIUM
        else:
            return PriorityLevel.LOW
    
    def get_summary(self, priorities: List[PersonPriority], risk: RiskAssessment) -> dict:
        """Get summary of risk and priorities."""
        return {
            "risk": risk.to_dict(),
            "priorities": {
                "total": len(priorities),
                "high": sum(1 for p in priorities if p.priority == PriorityLevel.HIGH),
                "medium": sum(1 for p in priorities if p.priority == PriorityLevel.MEDIUM),
                "low": sum(1 for p in priorities if p.priority == PriorityLevel.LOW)
            },
            "priority_details": [p.to_dict() for p in priorities]
        }