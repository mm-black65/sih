"""
UAV-ASV Flood Rescue System - Complete Pipeline
Phase 12: Full Integration with all components
"""

import cv2
import logging
import yaml
from pathlib import Path
from typing import Optional
import sys
import time
import json

# Add project root to path
sys.path.append(str(Path(__file__).parent.parent))

from src.video.reader import VideoReader
from src.video.writer import VideoWriter
from src.detection.detector import ObjectDetector
from src.detection.classes import DetectionResult
from src.tracking.tracker import MultiObjectTracker
from src.tracking.classes import TrackingResult
from src.segmentation.flood import FloodSegmenter, FloodResult
from src.analysis.people import PersonAnalyzer, PersonAnalysis
from src.analysis.risk import RiskAnalyzer, RiskAssessment, PersonPriority
from src.analysis.zones import ZoneAnalyzer, ZoneAnalysisResult
from src.analysis.route import RouteAnalyzer, RouteRecommendation
from src.thermal.simulator import ThermalSimulator, ThermalResult
from src.telemetry.packet import TelemetryPacketBuilder
from src.telemetry.events import EventGenerator, Event
from src.visualization.overlay import DetectionOverlay
from src.visualization.heatmap import HeatmapGenerator


class CompleteVideoPipeline:
    """Complete integrated video processing pipeline."""
    
    def __init__(self, config_path: str = "config.yaml"):
        """
        Initialize complete pipeline.
        
        Args:
            config_path: Path to configuration file
        """
        self.config = self._load_config(config_path)
        self.logger = logging.getLogger(__name__)
        self._setup_logging()
        
        # Extract configuration
        self.video_config = self.config.get("video", {})
        self.detection_config = self.config.get("detection", {})
        self.tracking_config = self.config.get("tracking", {})
        self.flood_config = self.config.get("flood", {})
        self.analysis_config = self.config.get("analysis", {})
        self.risk_config = self.config.get("risk", {})
        self.zones_config = self.config.get("zones", {})
        self.route_config = self.config.get("route", {})
        self.thermal_config = self.config.get("thermal", {})
        self.telemetry_config = self.config.get("telemetry", {})
        self.visualization_config = self.config.get("visualization", {})
        self.overlay_config = self.config.get("overlay", {})
        
        # Set up directories
        self.input_dir = Path(self.video_config.get("input_dir", "data/videos"))
        self.output_dir = Path(self.video_config.get("output_dir", "output/videos"))
        self.telemetry_dir = Path(self.telemetry_config.get("output_dir", "output/telemetry"))
        self.events_dir = Path(self.telemetry_config.get("events_dir", "output/events"))
        self.reports_dir = Path("output/reports")
        
        # Create directories
        for dir_path in [self.output_dir, self.telemetry_dir, self.events_dir, self.reports_dir]:
            dir_path.mkdir(parents=True, exist_ok=True)
        
        # Initialize components
        self.detector = None
        self.tracker = None
        self.flood_segmenter = None
        self.person_analyzer = None
        self.risk_analyzer = None
        self.zone_analyzer = None
        self.route_analyzer = None
        self.thermal_simulator = None
        self.telemetry_builder = None
        self.event_generator = None
        self.overlay = DetectionOverlay(self.overlay_config)
        self.heatmap_generator = None
        
        # Statistics
        self.processing_stats = {}
        self.telemetry_packets = []
        
        # Initialize all components
        self._initialize_components()
    
    def _load_config(self, config_path: str) -> dict:
        """Load configuration from YAML file."""
        try:
            with open(config_path, "r") as f:
                return yaml.safe_load(f)
        except FileNotFoundError:
            self.logger.warning(f"Config file not found: {config_path}. Using defaults.")
            return {}
        except yaml.YAMLError as e:
            self.logger.error(f"Error parsing config file: {e}")
            return {}
    
    def _setup_logging(self):
        """Configure logging."""
        logging.basicConfig(
            level=logging.INFO,
            format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
        )
    
    def _initialize_components(self):
        """Initialize all pipeline components."""
        self.logger.info("=" * 60)
        self.logger.info("INITIALIZING COMPLETE PIPELINE")
        self.logger.info("=" * 60)
        
        # Detector
        if self.detection_config.get("enabled", True):
            try:
                self.detector = ObjectDetector(
                    model_path=self.detection_config.get("model_path", "yolov8n.pt"),
                    confidence_threshold=self.detection_config.get("confidence_threshold", 0.40),
                    iou_threshold=self.detection_config.get("iou_threshold", 0.45),
                    max_detections=self.detection_config.get("max_detections", 300),
                    device=self.detection_config.get("device", None),
                    target_classes=self.detection_config.get("target_classes", ["person", "car", "truck", "bus", "motorcycle", "boat"]),
                    class_confidence_thresholds=self.detection_config.get("class_confidence_thresholds", {}),
                    enabled_classes=self.detection_config.get("enabled_classes", {})
                )
                self.logger.info("✓ Detector initialized")
            except Exception as e:
                self.logger.error(f"✗ Detector initialization failed: {e}")
        
        # Tracker
        if self.tracking_config.get("enabled", True):
            try:
                self.tracker = MultiObjectTracker(
                    algorithm=self.tracking_config.get("algorithm", "bytetrack"),
                    track_buffer=self.tracking_config.get("track_buffer", 30),
                    match_thresh=self.tracking_config.get("match_thresh", 0.50),
                    new_track_thresh=self.tracking_config.get("new_track_thresh", 0.50),
                    min_track_length=self.tracking_config.get("min_track_length", 1)
                )
                self.logger.info("✓ Tracker initialized")
            except Exception as e:
                self.logger.error(f"✗ Tracker initialization failed: {e}")
        
        # Flood Segmenter
        if self.flood_config.get("enabled", False):
            try:
                self.flood_segmenter = FloodSegmenter(
                    method=self.flood_config.get("method", "color_threshold"),
                    hsv_lower=self.flood_config.get("hsv_lower", [90, 50, 50]),
                    hsv_upper=self.flood_config.get("hsv_upper", [140, 255, 255]),
                    min_area_percent=self.flood_config.get("min_area_percent", 1.0),
                    use_morphology=self.flood_config.get("use_morphology", True)
                )
                self.logger.info("✓ Flood segmenter initialized")
            except Exception as e:
                self.logger.error(f"✗ Flood segmenter initialization failed: {e}")
        
        # Person Analyzer
        if self.analysis_config.get("enabled", True):
            try:
                self.person_analyzer = PersonAnalyzer(
                    movement_threshold=self.analysis_config.get("movement_threshold", 5.0),
                    proximity_threshold=self.analysis_config.get("proximity_threshold", 50.0),
                    isolation_threshold=self.analysis_config.get("isolation_threshold", 100.0)
                )
                self.logger.info("✓ Person analyzer initialized")
            except Exception as e:
                self.logger.error(f"✗ Person analyzer initialization failed: {e}")
        
        # Risk Analyzer
        if self.risk_config.get("enabled", True):
            try:
                self.risk_analyzer = RiskAnalyzer(
                    high_threshold=self.risk_config.get("high_threshold", 0.70),
                    critical_threshold=self.risk_config.get("critical_threshold", 0.90)
                )
                self.logger.info("✓ Risk analyzer initialized")
            except Exception as e:
                self.logger.error(f"✗ Risk analyzer initialization failed: {e}")
        
        # Zone Analyzer
        if self.zones_config.get("enabled", True):
            try:
                self.zone_analyzer = ZoneAnalyzer(
                    rows=self.zones_config.get("rows", 3),
                    columns=self.zones_config.get("columns", 3),
                    safe_flood_threshold=self.zones_config.get("safe_flood_threshold", 10.0)
                )
                self.logger.info("✓ Zone analyzer initialized")
            except Exception as e:
                self.logger.error(f"✗ Zone analyzer initialization failed: {e}")
        
        # Route Analyzer
        if self.route_config.get("enabled", True):
            try:
                self.route_analyzer = RouteAnalyzer(
                    recommend_safe_zone=self.route_config.get("recommend_safe_zone", True)
                )
                self.logger.info("✓ Route analyzer initialized")
            except Exception as e:
                self.logger.error(f"✗ Route analyzer initialization failed: {e}")
        
        # Thermal Simulator
        if self.thermal_config.get("enabled", False):
            try:
                self.thermal_simulator = ThermalSimulator(
                    colormap=self.thermal_config.get("colormap", "inferno"),
                    contrast_enhancement=self.thermal_config.get("contrast_enhancement", 1.5)
                )
                self.logger.info("✓ Thermal simulator initialized")
            except Exception as e:
                self.logger.error(f"✗ Thermal simulator initialization failed: {e}")
        
        # Telemetry Builder
        if self.telemetry_config.get("enabled", True):
            try:
                self.telemetry_builder = TelemetryPacketBuilder(
                    mission_id=self.telemetry_config.get("mission_id", "UAV-001")
                )
                self.logger.info("✓ Telemetry builder initialized")
            except Exception as e:
                self.logger.error(f"✗ Telemetry builder initialization failed: {e}")
        
        # Event Generator
        if self.telemetry_config.get("enabled", True):
            try:
                self.event_generator = EventGenerator(
                    debounce_frames=self.telemetry_config.get("event_debounce_frames", 30)
                )
                self.logger.info("✓ Event generator initialized")
            except Exception as e:
                self.logger.error(f"✗ Event generator initialization failed: {e}")
        
        # Heatmap Generator
        if self.visualization_config.get("generate_heatmap", False):
            try:
                self.heatmap_generator = HeatmapGenerator(
                    alpha=self.visualization_config.get("heatmap_alpha", 0.3)
                )
                self.logger.info("✓ Heatmap generator initialized")
            except Exception as e:
                self.logger.error(f"✗ Heatmap generator initialization failed: {e}")
        
        self.logger.info("=" * 60)
    
    def process_video(self, video_filename: str):
        """Process a complete video with all components."""
        video_path = self.input_dir / video_filename
        self.logger.info(f"Processing video: {video_path}")
        
        # Reset statistics
        self.processing_stats = {
            "video": video_filename,
            "total_frames": 0,
            "total_detections": 0,
            "total_tracks": 0,
            "total_persons": 0,
            "total_vehicles": 0,
            "total_watercraft": 0,
            "frames_with_flood": 0,
            "average_flood_percent": 0.0,
            "high_priority_persons": 0,
            "events_generated": 0,
            "processing_time": 0.0,
            "average_fps": 0.0
        }
        
        self.telemetry_packets = []
        
        # Reset tracker and events
        if self.tracker:
            self.tracker.reset()
        if self.event_generator:
            self.event_generator.clear()
        
        start_time = time.time()
        processing_times = []
        
        with VideoReader(str(video_path)) as reader:
            metadata = reader.get_metadata()
            self.logger.info(f"Video: {metadata['width']}x{metadata['height']}, {metadata['fps']}fps, {metadata['frame_count']} frames")
            
            # Create output writers
            output_filename = f"{video_path.stem}_analyzed.mp4"
            output_path = self.output_dir / output_filename
            
            # Thermal video output
            thermal_output_path = None
            if self.thermal_simulator:
                thermal_filename = f"{video_path.stem}_thermal.mp4"
                thermal_output_path = self.output_dir / thermal_filename
            
            with VideoWriter(str(output_path), reader.fps, reader.width, reader.height) as writer:
                thermal_writer = None
                if thermal_output_path:
                    thermal_writer = VideoWriter(str(thermal_output_path), reader.fps, reader.width, reader.height)
                
                for frame_index, timestamp, frame in reader:
                    frame_start = time.time()
                    processed_frame = frame.copy()
                    
                    # 1. Detection
                    detection_result = None
                    if self.detector:
                        detection_result = self.detector.detect(frame, frame_index, timestamp)
                    
                    # 2. Tracking
                    tracking_result = None
                    if self.tracker and detection_result:
                        tracking_result = self.tracker.update(
                            detection_result.detections, frame_index, timestamp, frame.shape
                        )
                    
                    # 3. Flood Segmentation
                    flood_result = None
                    if self.flood_segmenter:
                        flood_result = self.flood_segmenter.segment(frame, frame_index, timestamp)
                    
                    # 4. Person Analysis
                    person_analyses = []
                    if self.person_analyzer and tracking_result:
                        person_analyses = self.person_analyzer.analyze(
                            tracking_result, flood_result, self.zones_config
                        )
                    
                    # 5. Risk Analysis
                    risk_assessment = None
                    person_priorities = []
                    if self.risk_analyzer and person_analyses:
                        person_priorities = self.risk_analyzer.assess_all_priorities(person_analyses)
                        risk_assessment = self.risk_analyzer.analyze_scene_risk(
                            flood_result, tracking_result, person_priorities
                        )
                    
                    # 6. Zone Analysis
                    zone_result = None
                    route_recommendation = None
                    if self.zone_analyzer:
                        zone_result = self.zone_analyzer.analyze(
                            frame, flood_result, tracking_result, person_priorities, frame_index, timestamp
                        )
                        if self.route_analyzer:
                            route_recommendation = self.route_analyzer.analyze(zone_result)
                    
                    # 7. Visualization
                    if tracking_result:
                        processed_frame = self.overlay.draw_tracked_objects(processed_frame, tracking_result)
                    
                    if flood_result and flood_result.flood_detected:
                        processed_frame = self.overlay.draw_flood_overlay(
                            processed_frame, flood_result,
                            color=tuple(self.flood_config.get("flood_color", [255, 100, 0])),
                            alpha=self.flood_config.get("overlay_alpha", 0.3)
                        )
                    
                    if self.visualization_config.get("show_zone_grid", True) and self.zone_analyzer:
                        processed_frame = self.overlay.draw_zone_grid(
                            processed_frame,
                            rows=self.zones_config.get("rows", 3),
                            columns=self.zones_config.get("columns", 3)
                        )
                    
                    if self.visualization_config.get("show_risk_banner", True) and risk_assessment:
                        processed_frame = self.overlay.draw_risk_banner(
                            processed_frame,
                            risk_assessment.risk_level.value,
                            risk_assessment.score
                        )
                    
                    if self.visualization_config.get("show_priority_labels", True) and person_priorities:
                        processed_frame = self.overlay.draw_priority_labels(
                            processed_frame, tracking_result, person_priorities
                        )
                    
                    if self.visualization_config.get("show_route_recommendation", True) and route_recommendation:
                        processed_frame = self.overlay.draw_route_recommendation(
                            processed_frame, route_recommendation
                        )
                    
                    # Statistics overlay
                    processed_frame = self.overlay.draw_statistics(
                        processed_frame,
                        tracking_result=tracking_result,
                        flood_result=flood_result
                    )
                    
                    # Frame info
                    processed_frame = self.overlay.draw_frame_info(
                        processed_frame, frame_index, timestamp
                    )
                    
                    # 8. Telemetry
                    if self.telemetry_builder:
                        packet = self.telemetry_builder.build_packet(
                            frame_index, timestamp,
                            tracking_result=tracking_result,
                            flood_result=flood_result,
                            risk_assessment=risk_assessment,
                            person_priorities=person_priorities,
                            zone_result=zone_result,
                            route_recommendation=route_recommendation
                        )
                        self.telemetry_packets.append(packet)
                        
                        # Generate events
                        if self.event_generator:
                            events = self.event_generator.generate_events(
                                frame_index, timestamp,
                                tracking_result=tracking_result,
                                flood_result=flood_result,
                                risk_assessment=risk_assessment,
                                person_priorities=person_priorities,
                                zone_result=zone_result
                            )
                            self.processing_stats["events_generated"] += len(events)
                    
                    # 9. Thermal output
                    if self.thermal_simulator and thermal_writer:
                        thermal_result = self.thermal_simulator.simulate(frame, frame_index, timestamp)
                        thermal_writer.write_frame(thermal_result.thermal_frame)
                    
                    # Write processed frame
                    writer.write_frame(processed_frame)
                    
                    # Update statistics
                    self._update_stats(tracking_result, flood_result, person_priorities)
                    
                    processing_time = time.time() - frame_start
                    processing_times.append(processing_time)
                    
                    if frame_index % 50 == 0:
                        avg_time = sum(processing_times) / len(processing_times)
                        fps = 1.0 / avg_time if avg_time > 0 else 0
                        self.logger.info(f"Frame {frame_index}/{metadata['frame_count']} | FPS: {fps:.1f} | Tracks: {tracking_result.count if tracking_result else 0}")
                
                if thermal_writer:
                    thermal_writer.close()
        
        # Finalize statistics
        self.processing_stats["total_frames"] = frame_index + 1
        self.processing_stats["processing_time"] = time.time() - start_time
        self.processing_stats["average_fps"] = self.processing_stats["total_frames"] / self.processing_stats["processing_time"] if self.processing_stats["processing_time"] > 0 else 0
        
        # Save telemetry and events
        self._save_outputs(video_path.stem)
        
        # Log summary
        self._log_summary()
        
        return output_path
    
    def _update_stats(self, tracking_result, flood_result, priorities):
        """Update processing statistics."""
        if tracking_result:
            self.processing_stats["total_detections"] += tracking_result.count
            self.processing_stats["total_tracks"] += tracking_result.count
            self.processing_stats["total_persons"] += tracking_result.person_count
            self.processing_stats["total_vehicles"] += tracking_result.vehicle_count
            self.processing_stats["total_watercraft"] += tracking_result.watercraft_count
        
        if flood_result and flood_result.flood_detected:
            self.processing_stats["frames_with_flood"] += 1
            self.processing_stats["average_flood_percent"] += flood_result.flood_area_percent
        
        if priorities:
            self.processing_stats["high_priority_persons"] += sum(1 for p in priorities if p.priority.value == "HIGH")
    
    def _save_outputs(self, video_stem: str):
        """Save telemetry, events, and reports."""
        # Save telemetry
        if self.telemetry_packets:
            telemetry_path = self.telemetry_dir / f"{video_stem}_telemetry.jsonl"
            with open(telemetry_path, 'w') as f:
                for packet in self.telemetry_packets:
                    f.write(json.dumps(packet) + '\n')
            self.logger.info(f"Telemetry saved: {telemetry_path}")
        
        # Save events
        if self.event_generator:
            events_path = self.events_dir / f"{video_stem}_events.json"
            self.event_generator.save_events(events_path)
            self.logger.info(f"Events saved: {events_path}")
        
        # Save summary report
        report_path = self.reports_dir / f"{video_stem}_summary.json"
        with open(report_path, 'w') as f:
            json.dump(self.processing_stats, f, indent=2)
        self.logger.info(f"Report saved: {report_path}")
    
    def _log_summary(self):
        """Log processing summary."""
        self.logger.info("=" * 60)
        self.logger.info("PROCESSING COMPLETE")
        self.logger.info("=" * 60)
        for key, value in self.processing_stats.items():
            self.logger.info(f"{key}: {value}")
        self.logger.info("=" * 60)
    
    def run(self):
        """Run the complete pipeline."""
        self.logger.info("Starting complete UAV-ASV CV pipeline")
        
        if not self.input_dir.exists():
            self.logger.error(f"Input directory not found: {self.input_dir}")
            return
        
        video_files = list(self.input_dir.glob("*.mp4")) + list(self.input_dir.glob("*.avi"))
        
        if not video_files:
            self.logger.warning(f"No video files found in {self.input_dir}")
            return
        
        self.logger.info(f"Found {len(video_files)} video files")
        
        for video_file in video_files:
            try:
                self.process_video(video_file.name)
            except Exception as e:
                self.logger.error(f"Error processing {video_file.name}: {e}", exc_info=True)
                continue
        
        self.logger.info("Complete pipeline execution finished")


def main():
    """Main entry point."""
    pipeline = CompleteVideoPipeline()
    pipeline.run()


if __name__ == "__main__":
    main()