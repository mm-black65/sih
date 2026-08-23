"""
Tests for risk and priority analysis.
"""

import unittest
import numpy as np
import sys
from pathlib import Path

# Add project root to path
sys.path.append(str(Path(__file__).parent.parent))

from src.analysis.risk import (
    RiskAnalyzer, RiskAssessment, PersonPriority,
    RiskLevel, PriorityLevel
)
from src.analysis.people import PersonAnalysis, MovementState
from src.segmentation.flood import FloodResult, FloodSegmenter


class TestRiskLevel(unittest.TestCase):
    """Test RiskLevel enum."""
    
    def test_risk_levels(self):
        self.assertEqual(RiskLevel.LOW.value, "LOW")
        self.assertEqual(RiskLevel.MEDIUM.value, "MEDIUM")
        self.assertEqual(RiskLevel.HIGH.value, "HIGH")
        self.assertEqual(RiskLevel.CRITICAL.value, "CRITICAL")


class TestPriorityLevel(unittest.TestCase):
    """Test PriorityLevel enum."""
    
    def test_priority_levels(self):
        self.assertEqual(PriorityLevel.LOW.value, "LOW")
        self.assertEqual(PriorityLevel.MEDIUM.value, "MEDIUM")
        self.assertEqual(PriorityLevel.HIGH.value, "HIGH")


class TestRiskAnalyzer(unittest.TestCase):
    """Test RiskAnalyzer."""
    
    def setUp(self):
        """Set up test analyzer."""
        self.analyzer = RiskAnalyzer(
            high_threshold=0.70,
            critical_threshold=0.90
        )
    
    def test_analyzer_initialization(self):
        """Test analyzer initialization."""
        self.assertIsNotNone(self.analyzer)
        self.assertEqual(self.analyzer.high_threshold, 0.70)
        self.assertEqual(self.analyzer.critical_threshold, 0.90)
    
    def test_assess_person_priority_near_flood(self):
        """Test priority for person near flood."""
        analysis = PersonAnalysis(
            track_id=1,
            movement_state=MovementState.STATIONARY,
            near_flood=True,
            distance_to_flood=20.0,
            isolated=True,
            flood_proximity_level="HIGH"
        )
        
        priority = self.analyzer.assess_person_priority(analysis)
        
        self.assertEqual(priority.track_id, 1)
        self.assertEqual(priority.priority, PriorityLevel.HIGH)
        self.assertGreater(priority.score, 0.65)
        self.assertIn("near_flood_region", priority.reasons)
        self.assertIn("low_movement", priority.reasons)
        self.assertIn("isolated", priority.reasons)
    
    def test_assess_person_priority_safe(self):
        """Test priority for person in safe area."""
        analysis = PersonAnalysis(
            track_id=2,
            movement_state=MovementState.MOVING,
            near_flood=False,
            distance_to_flood=200.0,
            isolated=False,
            flood_proximity_level="LOW"
        )
        
        priority = self.analyzer.assess_person_priority(analysis)
        
        self.assertEqual(priority.track_id, 2)
        self.assertEqual(priority.priority, PriorityLevel.LOW)
        self.assertLess(priority.score, 0.35)
    
    def test_analyze_scene_risk_low(self):
        """Test low risk scene."""
        flood_result = FloodResult(
            frame_index=0,
            timestamp=0.0,
            flood_detected=False,
            flood_mask=None,
            flood_area_pixels=0,
            flood_area_percent=0.0
        )
        
        priorities = [
            PersonPriority(1, PriorityLevel.LOW, 0.1, ["no_immediate_risk_factors"])
        ]
        
        risk = self.analyzer.analyze_scene_risk(
            flood_result=flood_result,
            tracking_result=None,
            person_priorities=priorities,
            obstacle_count=0
        )
        
        self.assertEqual(risk.risk_level, RiskLevel.LOW)
        self.assertLess(risk.score, 0.3)
    
    def test_analyze_scene_risk_high(self):
        """Test high risk scene."""
        flood_result = FloodResult(
            frame_index=0,
            timestamp=0.0,
            flood_detected=True,
            flood_mask=np.ones((100, 100), dtype=np.uint8) * 255,
            flood_area_pixels=5000,
            flood_area_percent=50.0
        )
        
        priorities = [
            PersonPriority(1, PriorityLevel.HIGH, 0.9, ["near_flood_region", "isolated"]),
            PersonPriority(2, PriorityLevel.HIGH, 0.8, ["near_flood_region"]),
            PersonPriority(3, PriorityLevel.HIGH, 0.85, ["low_movement", "isolated"])
        ]
        
        risk = self.analyzer.analyze_scene_risk(
            flood_result=flood_result,
            tracking_result=None,
            person_priorities=priorities,
            obstacle_count=3
        )
        
        self.assertIn(risk.risk_level, [RiskLevel.HIGH, RiskLevel.CRITICAL])
        self.assertGreater(risk.score, 0.5)
    
    def test_determine_risk_level(self):
        """Test risk level determination."""
        self.assertEqual(self.analyzer._determine_risk_level(0.95), RiskLevel.CRITICAL)
        self.assertEqual(self.analyzer._determine_risk_level(0.80), RiskLevel.HIGH)
        self.assertEqual(self.analyzer._determine_risk_level(0.50), RiskLevel.MEDIUM)
        self.assertEqual(self.analyzer._determine_risk_level(0.10), RiskLevel.LOW)
    
    def test_determine_priority_level(self):
        """Test priority level determination."""
        self.assertEqual(self.analyzer._determine_priority_level(0.80), PriorityLevel.HIGH)
        self.assertEqual(self.analyzer._determine_priority_level(0.50), PriorityLevel.MEDIUM)
        self.assertEqual(self.analyzer._determine_priority_level(0.20), PriorityLevel.LOW)
    
    def test_assess_all_priorities(self):
        """Test assessing all priorities."""
        analyses = [
            PersonAnalysis(
                track_id=1,
                movement_state=MovementState.STATIONARY,
                near_flood=True,
                isolated=True
            ),
            PersonAnalysis(
                track_id=2,
                movement_state=MovementState.MOVING,
                near_flood=False,
                isolated=False
            )
        ]
        
        priorities = self.analyzer.assess_all_priorities(analyses)
        
        self.assertEqual(len(priorities), 2)
        self.assertEqual(priorities[0].track_id, 1)
        self.assertEqual(priorities[1].track_id, 2)
    
    def test_get_summary(self):
        """Test summary generation."""
        priorities = [
            PersonPriority(1, PriorityLevel.HIGH, 0.9, ["near_flood"]),
            PersonPriority(2, PriorityLevel.MEDIUM, 0.5, ["isolated"]),
            PersonPriority(3, PriorityLevel.LOW, 0.1, ["safe"])
        ]
        
        risk = RiskAssessment(
            risk_level=RiskLevel.HIGH,
            score=0.75,
            reasons=["high_flood_coverage"]
        )
        
        summary = self.analyzer.get_summary(priorities, risk)
        
        self.assertIn("risk", summary)
        self.assertIn("priorities", summary)
        self.assertEqual(summary["priorities"]["total"], 3)
        self.assertEqual(summary["priorities"]["high"], 1)
        self.assertEqual(summary["priorities"]["medium"], 1)
        self.assertEqual(summary["priorities"]["low"], 1)


if __name__ == "__main__":
    unittest.main()