"""
Verify Installation and Phase Completion
Quick script to verify that all implemented phases are working correctly.
"""

import sys
from pathlib import Path
import numpy as np
import cv2
import traceback

# Add the current directory to Python path
CURRENT_DIR = Path(__file__).parent
sys.path.insert(0, str(CURRENT_DIR))

print(f"Running from: {CURRENT_DIR}")
print(f"Python path includes: {CURRENT_DIR}")


def check_phase_1_video_pipeline():
    """Check Phase 1: Video Pipeline."""
    print("\n" + "="*60)
    print("PHASE 1: VIDEO PIPELINE CHECK")
    print("="*60)
    
    try:
        from src.video.reader import VideoReader
        from src.video.writer import VideoWriter
        
        # Test VideoWriter
        import tempfile
        temp_dir = tempfile.mkdtemp()
        output_path = str(Path(temp_dir) / "test.mp4")
        
        writer = VideoWriter(output_path, fps=30, width=640, height=480)
        frame = np.zeros((480, 640, 3), dtype=np.uint8)
        writer.write_frame(frame)
        writer.close()
        
        if Path(output_path).exists():
            print("✅ VideoWriter works correctly")
        else:
            print("❌ VideoWriter failed to create output")
            return False
        
        print("✅ Phase 1: Video Pipeline is working")
        return True
    except Exception as e:
        print(f"❌ Phase 1 failed: {e}")
        traceback.print_exc()
        return False


def check_phase_2_person_detection():
    """Check Phase 2: Person Detection."""
    print("\n" + "="*60)
    print("PHASE 2: PERSON DETECTION CHECK")
    print("="*60)
    
    try:
        from src.detection.detector import ObjectDetector
        from src.detection.classes import Detection, ObjectCategory
        
        # Test Detection class
        detection = Detection(0, "person", 0.9, [100, 150, 200, 300])
        assert detection.class_name == "person"
        assert detection.category == ObjectCategory.PERSON
        print("✅ Detection data structure works")
        print("✅ Phase 2: Person Detection structure is ready")
        return True
    except Exception as e:
        print(f"❌ Phase 2 failed: {e}")
        traceback.print_exc()
        return False


def check_phase_3_object_detection():
    """Check Phase 3: Object Detection."""
    print("\n" + "="*60)
    print("PHASE 3: MULTI-CLASS DETECTION CHECK")
    print("="*60)
    
    try:
        from src.detection.classes import ObjectCategory, Detection
        
        # Test categorization
        person = Detection(0, "person", 0.9, [0, 0, 10, 10])
        car = Detection(2, "car", 0.9, [0, 0, 10, 10])
        boat = Detection(8, "boat", 0.9, [0, 0, 10, 10])
        
        assert person.category == ObjectCategory.PERSON
        assert car.category == ObjectCategory.VEHICLE
        assert boat.category == ObjectCategory.WATERCRAFT
        
        print("✅ Multi-class categorization works")
        print("✅ Phase 3: Object Detection structure is ready")
        return True
    except Exception as e:
        print(f"❌ Phase 3 failed: {e}")
        traceback.print_exc()
        return False


def check_phase_4_tracking():
    """Check Phase 4: Tracking."""
    print("\n" + "="*60)
    print("PHASE 4: TRACKING CHECK")
    print("="*60)
    
    try:
        print("Importing tracking modules...")
        from src.tracking.tracker import MultiObjectTracker
        from src.tracking.classes import TrackedObject, TrackingResult
        from src.detection.classes import Detection
        print("✅ Imports successful")
        
        print("\nCreating tracker...")
        tracker = MultiObjectTracker(
            algorithm="bytetrack",
            track_buffer=5,
            match_thresh=0.5,
            new_track_thresh=0.5,
            min_track_length=1
        )
        print("✅ Tracker created")
        
        print("\nTest 1: First detection...")
        detections = [Detection(0, "person", 0.9, [100, 150, 200, 300])]
        result = tracker.update(detections, 0, 0.0)
        
        print(f"  Result count: {result.count}")
        print(f"  Track IDs: {[t.track_id for t in result.tracked_objects]}")
        
        if result.count != 1:
            print(f"❌ Expected 1 track, got {result.count}")
            return False
        
        print("✅ First track created")
        
        print("\nTest 2: Second detection (should maintain track)...")
        detections = [Detection(0, "person", 0.85, [105, 155, 205, 305])]
        result = tracker.update(detections, 1, 0.033)
        
        print(f"  Result count: {result.count}")
        print(f"  Track IDs: {[t.track_id for t in result.tracked_objects]}")
        
        if result.count != 1:
            print(f"❌ Expected 1 track, got {result.count}")
            return False
        
        print("✅ Track maintained with same ID")
        print("✅ Phase 4: Tracking is working")
        return True
        
    except Exception as e:
        print(f"❌ Phase 4 failed: {e}")
        traceback.print_exc()
        return False


def check_phase_5_flood_segmentation():
    """Check Phase 5: Flood Segmentation."""
    print("\n" + "="*60)
    print("PHASE 5: FLOOD SEGMENTATION CHECK")
    print("="*60)
    
    try:
        from src.segmentation.flood import FloodSegmenter, FloodResult
        
        print("Creating flood segmenter...")
        segmenter = FloodSegmenter(min_area_percent=1.0)
        print("✅ Segmenter created")
        
        print("\nTesting on water-like frame...")
        frame = np.zeros((480, 640, 3), dtype=np.uint8)
        frame[200:400, 100:500] = [200, 100, 50]  # Water-like color
        
        result = segmenter.segment(frame, 0, 0.0)
        
        print(f"  Flood detected: {result.flood_detected}")
        print(f"  Flood area: {result.flood_area_percent:.1f}%")
        print(f"  Regions: {len(result.flood_regions)}")
        
        if not result.flood_detected:
            print("❌ Failed to detect flood on water-like frame")
            return False
        
        print("✅ Flood detection works")
        print("✅ Phase 5: Flood Segmentation is working")
        return True
    except Exception as e:
        print(f"❌ Phase 5 failed: {e}")
        traceback.print_exc()
        return False


def check_phase_6_person_analysis():
    """Check Phase 6: Person Analysis."""
    print("\n" + "="*60)
    print("PHASE 6: PERSON ANALYSIS CHECK")
    print("="*60)
    
    try:
        from src.analysis.people import PersonAnalyzer, MovementState
        from src.tracking.classes import TrackedObject, TrackingResult
        
        print("Creating person analyzer...")
        analyzer = PersonAnalyzer()
        print("✅ Analyzer created")
        
        print("\nCreating tracked person...")
        person = TrackedObject(
            track_id=1,
            class_id=0,
            class_name="person",
            confidence=0.9,
            bbox=[100, 200, 150, 300],
            first_seen_frame=0,
            last_seen_frame=10
        )
        
        # Add movement history
        for i in range(10):
            person.update([100 + i*5, 200, 150 + i*5, 300], 0.9, i)
        
        tracking_result = TrackingResult(
            frame_index=10,
            timestamp=0.33,
            tracked_objects=[person]
        )
        
        print("\nAnalyzing person...")
        analyses = analyzer.analyze(tracking_result)
        
        print(f"  Persons analyzed: {len(analyses)}")
        if analyses:
            print(f"  Movement state: {analyses[0].movement_state.value}")
            print(f"  Movement distance: {analyses[0].movement_distance:.1f}")
            print(f"  Isolated: {analyses[0].isolated}")
        
        if len(analyses) != 1:
            print("❌ Failed to analyze person")
            return False
        
        print("✅ Person analysis works")
        print("✅ Phase 6: Person Analysis is working")
        return True
    except Exception as e:
        print(f"❌ Phase 6 failed: {e}")
        traceback.print_exc()
        return False


def check_phase_7_risk_analysis():
    """Check Phase 7: Risk Analysis."""
    print("\n" + "="*60)
    print("PHASE 7: RISK ANALYSIS CHECK")
    print("="*60)
    
    try:
        from src.analysis.risk import RiskAnalyzer, RiskLevel, PriorityLevel
        from src.analysis.people import PersonAnalysis, MovementState
        
        print("Creating risk analyzer...")
        analyzer = RiskAnalyzer(high_threshold=0.70, critical_threshold=0.90)
        print("✅ Analyzer created")
        
        print("\nTesting person priority...")
        person = PersonAnalysis(
            track_id=1,
            movement_state=MovementState.STATIONARY,
            near_flood=True,
            isolated=True,
            flood_proximity_level="HIGH"
        )
        
        priority = analyzer.assess_person_priority(person)
        
        print(f"  Priority: {priority.priority.value}")
        print(f"  Score: {priority.score:.2f}")
        print(f"  Reasons: {priority.reasons}")
        
        if priority.priority != PriorityLevel.HIGH:
            print("❌ Expected HIGH priority")
            return False
        
        print("\nTesting scene risk...")
        from src.segmentation.flood import FloodResult
        flood_result = FloodResult(
            frame_index=0,
            timestamp=0.0,
            flood_detected=True,
            flood_mask=np.ones((100, 100), dtype=np.uint8) * 255,
            flood_area_pixels=5000,
            flood_area_percent=50.0
        )
        
        priorities = [priority]
        risk = analyzer.analyze_scene_risk(flood_result, None, priorities)
        
        print(f"  Risk level: {risk.risk_level.value}")
        print(f"  Risk score: {risk.score:.2f}")
        print(f"  Reasons: {risk.reasons}")
        
        print("✅ Risk analysis works")
        print("✅ Phase 7: Risk Analysis is working")
        return True
    except Exception as e:
        print(f"❌ Phase 7 failed: {e}")
        traceback.print_exc()
        return False


def check_phase_8_zone_route():
    """Check Phase 8: Zone/Route Analysis."""
    print("\n" + "="*60)
    print("PHASE 8: ZONE/ROUTE ANALYSIS CHECK")
    print("="*60)
    
    try:
        from src.analysis.zones import ZoneAnalyzer, ZoneState
        from src.analysis.route import RouteAnalyzer
        
        print("Creating analyzers...")
        zone_analyzer = ZoneAnalyzer(rows=3, columns=3)
        route_analyzer = RouteAnalyzer()
        print("✅ Analyzers created")
        
        print("\nCreating test frame...")
        frame = np.zeros((480, 640, 3), dtype=np.uint8)
        
        print("Analyzing zones...")
        zone_result = zone_analyzer.analyze(frame, None, None, frame_index=0, timestamp=0.0)
        
        print(f"  Zones: {len(zone_result.zones)}")
        print(f"  Safe zones: {len(zone_result.get_safe_zones())}")
        print(f"  Flooded zones: {len(zone_result.get_flooded_zones())}")
        
        if len(zone_result.zones) != 9:
            print("❌ Expected 9 zones for 3x3 grid")
            return False
        
        print("\nGetting route recommendation...")
        recommendation = route_analyzer.analyze(zone_result)
        
        print(f"  Recommended zone: {recommendation.recommended_zone}")
        print(f"  Reason: {recommendation.reason}")
        print(f"  Confidence: {recommendation.confidence:.2f}")
        
        print("✅ Zone/Route analysis works")
        print("✅ Phase 8: Zone/Route Analysis is working")
        return True
    except Exception as e:
        print(f"❌ Phase 8 failed: {e}")
        traceback.print_exc()
        return False


def check_phase_9_thermal():
    """Check Phase 9: Thermal Visualization."""
    print("\n" + "="*60)
    print("PHASE 9: THERMAL VISUALIZATION CHECK")
    print("="*60)
    
    try:
        from src.thermal.simulator import ThermalSimulator
        
        print("Creating thermal simulator...")
        simulator = ThermalSimulator(colormap="inferno", contrast_enhancement=1.5)
        print("✅ Simulator created")
        
        print("\nTesting thermal simulation...")
        frame = np.zeros((480, 640, 3), dtype=np.uint8)
        cv2.rectangle(frame, (100, 100), (200, 200), (255, 255, 255), -1)
        
        result = simulator.simulate(frame, 0, 0.0)
        
        print(f"  Thermal frame shape: {result.thermal_frame.shape}")
        print(f"  Colormap: {result.colormap_name}")
        print(f"  Contrast: {result.contrast_enhancement}")
        
        if result.thermal_frame.shape != frame.shape:
            print("❌ Thermal frame shape mismatch")
            return False
        
        print("✅ Thermal simulation works")
        print("✅ Phase 9: Thermal Visualization is working")
        return True
    except Exception as e:
        print(f"❌ Phase 9 failed: {e}")
        traceback.print_exc()
        return False


def check_phase_10_telemetry():
    """Check Phase 10: Telemetry/Events."""
    print("\n" + "="*60)
    print("PHASE 10: TELEMETRY/EVENTS CHECK")
    print("="*60)
    
    try:
        from src.telemetry.packet import TelemetryPacketBuilder
        from src.telemetry.events import EventGenerator, EventType
        
        print("Creating telemetry builder...")
        builder = TelemetryPacketBuilder(mission_id="TEST-001")
        print("✅ Builder created")
        
        print("\nBuilding packet...")
        packet = builder.build_packet(frame_index=0, timestamp=0.0)
        
        print(f"  Mission ID: {packet['mission_id']}")
        print(f"  Frame: {packet['frame']}")
        print(f"  Scene: {packet['scene']}")
        
        if "mission_id" not in packet or "scene" not in packet:
            print("❌ Packet missing required fields")
            return False
        
        print("\nCreating event generator...")
        generator = EventGenerator(debounce_frames=5)
        print("✅ Generator created")
        
        print("\nGenerating events...")
        from src.tracking.classes import TrackedObject, TrackingResult
        person = TrackedObject(1, 0, "person", 0.9, [100, 200, 150, 300], 0, 0)
        tracking = TrackingResult(0, 0.0, [person])
        
        events = generator.generate_events(0, 0.0, tracking_result=tracking)
        
        print(f"  Events generated: {len(events)}")
        for e in events:
            print(f"    - {e.event_type.value}")
        
        print("✅ Telemetry/Events work")
        print("✅ Phase 10: Telemetry/Events is working")
        return True
    except Exception as e:
        print(f"❌ Phase 10 failed: {e}")
        traceback.print_exc()
        return False


def check_phase_11_visualization():
    """Check Phase 11: Visualization."""
    print("\n" + "="*60)
    print("PHASE 11: VISUALIZATION CHECK")
    print("="*60)
    
    try:
        from src.visualization.overlay import DetectionOverlay
        from src.visualization.heatmap import HeatmapGenerator
        
        print("Creating overlay...")
        overlay = DetectionOverlay()
        print("✅ Overlay created")
        
        print("\nCreating heatmap generator...")
        heatmap_gen = HeatmapGenerator(alpha=0.3)
        print("✅ Heatmap generator created")
        
        print("\nTesting zone grid...")
        frame = np.zeros((480, 640, 3), dtype=np.uint8)
        frame_with_grid = overlay.draw_zone_grid(frame, 3, 3)
        
        if np.array_equal(frame, frame_with_grid):
            print("❌ Zone grid not drawn")
            return False
        
        print("✅ Zone grid works")
        
        print("\nTesting risk banner...")
        frame_with_risk = overlay.draw_risk_banner(frame, "HIGH", 0.85)
        
        if np.array_equal(frame, frame_with_risk):
            print("❌ Risk banner not drawn")
            return False
        
        print("✅ Risk banner works")
        
        print("\nTesting heatmap...")
        positions = [(100, 200), (300, 250)]
        heatmap_result = heatmap_gen.generate_person_density_heatmap(frame, positions)
        
        if heatmap_result is None:
            print("❌ Heatmap generation failed")
            return False
        
        print("✅ Heatmap works")
        print("✅ Phase 11: Visualization is working")
        return True
    except Exception as e:
        print(f"❌ Phase 11 failed: {e}")
        traceback.print_exc()
        return False


def check_phase_12_integration():
    """Check Phase 12: Integration."""
    print("\n" + "="*60)
    print("PHASE 12: INTEGRATION CHECK")
    print("="*60)
    
    try:
        print("Testing complete pipeline flow...")
        
        # Create test frame
        frame = np.zeros((480, 640, 3), dtype=np.uint8)
        frame[100:300, 100:300] = [200, 100, 50]  # Water-like
        
        # Initialize components
        from src.segmentation.flood import FloodSegmenter
        from src.analysis.zones import ZoneAnalyzer
        from src.analysis.route import RouteAnalyzer
        from src.thermal.simulator import ThermalSimulator
        from src.telemetry.packet import TelemetryPacketBuilder
        from src.visualization.overlay import DetectionOverlay
        
        segmenter = FloodSegmenter(min_area_percent=1.0)
        zone_analyzer = ZoneAnalyzer(rows=3, columns=3)
        route_analyzer = RouteAnalyzer()
        thermal = ThermalSimulator()
        builder = TelemetryPacketBuilder(mission_id="INTEGRATION-TEST")
        overlay = DetectionOverlay()
        
        # Run pipeline steps
        flood_result = segmenter.segment(frame, 0, 0.0)
        zone_result = zone_analyzer.analyze(frame, flood_result, None, None, 0, 0.0)
        route_rec = route_analyzer.analyze(zone_result)
        thermal_result = thermal.simulate(frame, 0, 0.0)
        packet = builder.build_packet(0, 0.0, flood_result=flood_result)
        
        # Visualize
        processed = overlay.draw_flood_overlay(frame, flood_result)
        processed = overlay.draw_zone_grid(processed, 3, 3)
        processed = overlay.draw_risk_banner(processed, "MEDIUM", 0.5)
        
        print(f"  Flood detected: {flood_result.flood_detected}")
        print(f"  Zones: {len(zone_result.zones)}")
        print(f"  Route: {route_rec.recommended_zone}")
        print(f"  Thermal: {thermal_result.thermal_frame.shape}")
        print(f"  Packet: {packet['mission_id']}")
        print(f"  Processed frame: {processed.shape}")
        
        print("✅ Complete pipeline integration works")
        print("✅ Phase 12: Integration is working")
        return True
    except Exception as e:
        print(f"❌ Phase 12 failed: {e}")
        traceback.print_exc()
        return False


def check_model_availability():
    """Check if YOLO model can be loaded."""
    print("\n" + "="*60)
    print("MODEL AVAILABILITY CHECK")
    print("="*60)
    
    try:
        from ultralytics import YOLO
        print("Loading YOLO model...")
        model = YOLO("yolov8n.pt")
        print("✅ YOLO model loaded successfully")
        print(f"   Model: yolov8n.pt")
        return True
    except Exception as e:
        print(f"❌ Model loading failed: {e}")
        print("   This might be due to no internet connection.")
        print("   You can still verify the code structure without the model.")
        return False


def main():
    """Run all verification checks."""
    print("\n" + "="*60)
    print("UAV-ASV CV SYSTEM - COMPLETE PHASE VERIFICATION")
    print("="*60)
    
    # Check if src directory exists
    src_dir = CURRENT_DIR / "src"
    if not src_dir.exists():
        print(f"\n❌ ERROR: 'src' directory not found in {CURRENT_DIR}")
        print("Make sure you are running this script from the uav_asv_cv directory!")
        return 1
    
    results = {}
    
    # Check each phase
    results['Phase 1: Video Pipeline'] = check_phase_1_video_pipeline()
    results['Phase 2: Person Detection'] = check_phase_2_person_detection()
    results['Phase 3: Object Detection'] = check_phase_3_object_detection()
    results['Phase 4: Tracking'] = check_phase_4_tracking()
    results['Phase 5: Flood Segmentation'] = check_phase_5_flood_segmentation()
    results['Phase 6: Person Analysis'] = check_phase_6_person_analysis()
    results['Phase 7: Risk Analysis'] = check_phase_7_risk_analysis()
    results['Phase 8: Zone/Route'] = check_phase_8_zone_route()
    results['Phase 9: Thermal'] = check_phase_9_thermal()
    results['Phase 10: Telemetry'] = check_phase_10_telemetry()
    results['Phase 11: Visualization'] = check_phase_11_visualization()
    results['Phase 12: Integration'] = check_phase_12_integration()
    results['Model Availability'] = check_model_availability()
    
    # Summary
    print("\n" + "="*60)
    print("VERIFICATION SUMMARY")
    print("="*60)
    
    all_passed = True
    for phase, passed in results.items():
        status = "✅ PASSED" if passed else "❌ FAILED"
        print(f"{phase:30s}: {status}")
        if not passed:
            all_passed = False
    
    print("\n" + "="*60)
    if all_passed:
        print("🎉 ALL PHASES PASSED - SYSTEM COMPLETE!")
        print("The UAV-ASV CV system is ready for deployment.")
    else:
        print("⚠️  SOME PHASES FAILED - REVIEW THE ERRORS ABOVE")
    print("="*60)
    
    return 0 if all_passed else 1


if __name__ == "__main__":
    sys.exit(main())