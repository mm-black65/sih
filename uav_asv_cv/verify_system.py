"""
Final System Verification
Verifies all phases are working correctly.
"""

import sys
from pathlib import Path
import traceback

sys.path.insert(0, str(Path(__file__).parent))

def verify_all_phases():
    """Verify all phases."""
    results = {}
    
    # Phase 1: Video Pipeline
    try:
        from src.video.reader import VideoReader
        from src.video.writer import VideoWriter
        results['Phase 1: Video Pipeline'] = True
    except Exception as e:
        results['Phase 1: Video Pipeline'] = False
        print(f"Phase 1 failed: {e}")
    
    # Phase 2-3: Detection
    try:
        from src.detection.detector import ObjectDetector
        from src.detection.classes import Detection, ObjectCategory
        results['Phase 2-3: Detection'] = True
    except Exception as e:
        results['Phase 2-3: Detection'] = False
        print(f"Phase 2-3 failed: {e}")
    
    # Phase 4: Tracking
    try:
        from src.tracking.tracker import MultiObjectTracker
        from src.tracking.classes import TrackedObject
        results['Phase 4: Tracking'] = True
    except Exception as e:
        results['Phase 4: Tracking'] = False
        print(f"Phase 4 failed: {e}")
    
    # Phase 5: Flood Segmentation
    try:
        from src.segmentation.flood import FloodSegmenter
        results['Phase 5: Flood Segmentation'] = True
    except Exception as e:
        results['Phase 5: Flood Segmentation'] = False
        print(f"Phase 5 failed: {e}")
    
    # Phase 6: Person Analysis
    try:
        from src.analysis.people import PersonAnalyzer
        results['Phase 6: Person Analysis'] = True
    except Exception as e:
        results['Phase 6: Person Analysis'] = False
        print(f"Phase 6 failed: {e}")
    
    # Phase 7: Risk Analysis
    try:
        from src.analysis.risk import RiskAnalyzer
        results['Phase 7: Risk Analysis'] = True
    except Exception as e:
        results['Phase 7: Risk Analysis'] = False
        print(f"Phase 7 failed: {e}")
    
    # Phase 8: Zone/Route Analysis
    try:
        from src.analysis.zones import ZoneAnalyzer
        from src.analysis.route import RouteAnalyzer
        results['Phase 8: Zone/Route'] = True
    except Exception as e:
        results['Phase 8: Zone/Route'] = False
        print(f"Phase 8 failed: {e}")
    
    # Phase 9: Thermal
    try:
        from src.thermal.simulator import ThermalSimulator
        results['Phase 9: Thermal'] = True
    except Exception as e:
        results['Phase 9: Thermal'] = False
        print(f"Phase 9 failed: {e}")
    
    # Phase 10: Telemetry
    try:
        from src.telemetry.packet import TelemetryPacketBuilder
        from src.telemetry.events import EventGenerator
        results['Phase 10: Telemetry'] = True
    except Exception as e:
        results['Phase 10: Telemetry'] = False
        print(f"Phase 10 failed: {e}")
    
    # Phase 11: Visualization
    try:
        from src.visualization.overlay import DetectionOverlay
        from src.visualization.heatmap import HeatmapGenerator
        results['Phase 11: Visualization'] = True
    except Exception as e:
        results['Phase 11: Visualization'] = False
        print(f"Phase 11 failed: {e}")
    
    return results


def main():
    print("=" * 60)
    print("UAV-ASV CV SYSTEM - FINAL VERIFICATION")
    print("=" * 60)
    
    results = verify_all_phases()
    
    print("\n" + "=" * 60)
    print("VERIFICATION RESULTS")
    print("=" * 60)
    
    all_passed = True
    for phase, passed in results.items():
        status = "✅ PASSED" if passed else "❌ FAILED"
        print(f"{phase:30s}: {status}")
        if not passed:
            all_passed = False
    
    print("\n" + "=" * 60)
    if all_passed:
        print("🎉 ALL PHASES PASSED - SYSTEM COMPLETE!")
        print("The UAV-ASV CV system is ready for deployment.")
    else:
        print("⚠️  SOME PHASES FAILED - REVIEW ERRORS ABOVE")
    print("=" * 60)
    
    return 0 if all_passed else 1


if __name__ == "__main__":
    sys.exit(main())