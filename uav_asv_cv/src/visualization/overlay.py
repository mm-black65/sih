"""
Visualization Overlay Module
Handles drawing detections, tracking, flood, zones, and information on video frames.
"""

import cv2
import logging
from typing import List, Optional, Tuple, Dict
import numpy as np

from src.detection.classes import Detection, DetectionResult, ObjectCategory
from src.tracking.classes import TrackedObject, TrackingResult
from src.segmentation.flood import FloodResult


class DetectionOverlay:
    """
    Draws detection and tracking results on video frames.
    
    Complete visualization with all overlay methods.
    """
    
    def __init__(self, config: Optional[dict] = None):
        """
        Initialize overlay renderer.
        
        Args:
            config: Configuration dictionary
        """
        self.logger = logging.getLogger(__name__)
        self.config = config or {}
        
        # Overlay settings
        self.font_scale = self.config.get("font_scale", 0.7)
        self.font_thickness = self.config.get("font_thickness", 2)
        self.font_color = tuple(self.config.get("font_color", [255, 255, 255]))
        self.bg_color = tuple(self.config.get("background_color", [0, 0, 0]))
        self.box_thickness = self.config.get("box_thickness", 2)
        self.show_confidence = self.config.get("show_confidence", True)
        self.show_statistics = self.config.get("show_statistics", True)
        self.statistics_position = self.config.get("statistics_position", "top_right")
        
        # Tracking visualization settings
        self.show_track_id = self.config.get("show_track_id", True)
        self.show_trajectory = self.config.get("show_trajectory", True)
        self.trajectory_length = self.config.get("trajectory_length", 30)
        self.trajectory_thickness = self.config.get("trajectory_thickness", 2)
        self.track_id_font_scale = self.config.get("track_id_font_scale", 0.5)
        self.track_id_font_thickness = self.config.get("track_id_font_thickness", 1)
        
        # Detection colors
        self.detection_colors = {
            "person": (0, 255, 0),      # Green
            "car": (255, 0, 0),         # Blue
            "truck": (0, 0, 255),       # Red
            "bus": (255, 255, 0),       # Cyan
            "motorcycle": (0, 255, 255), # Yellow
            "boat": (255, 0, 255),      # Magenta
            "default": (255, 255, 255)   # White
        }
        
        # Update with config if provided
        if "detection_colors" in self.config:
            for class_name, color in self.config["detection_colors"].items():
                self.detection_colors[class_name] = tuple(color)
    
    def _get_detection_color(self, class_name: str) -> Tuple[int, int, int]:
        """Get color for a detection based on its class."""
        return self.detection_colors.get(
            class_name,
            self.detection_colors.get("default", (255, 255, 255))
        )
    
    def draw_flood_overlay(
        self,
        frame: np.ndarray,
        flood_result: FloodResult,
        color: Tuple[int, int, int] = (255, 100, 0),
        alpha: float = 0.3
    ) -> np.ndarray:
        """Draw flood segmentation overlay on frame."""
        frame_with_flood = frame.copy()
        
        if flood_result.flood_detected and flood_result.flood_mask is not None:
            colored_mask = np.zeros_like(frame)
            colored_mask[flood_result.flood_mask > 0] = color
            cv2.addWeighted(colored_mask, alpha, frame_with_flood, 1 - alpha, 0, frame_with_flood)
            
            for region in flood_result.flood_regions:
                cv2.drawContours(frame_with_flood, [region.contour], -1, color, 2)
            
            text = f"FLOOD: {flood_result.flood_area_percent:.1f}%"
            (text_width, text_height), _ = cv2.getTextSize(text, cv2.FONT_HERSHEY_SIMPLEX, 0.7, 2)
            text_x = (frame.shape[1] - text_width) // 2
            text_y = 30
            
            cv2.rectangle(
                frame_with_flood,
                (text_x - 10, text_y - text_height - 10),
                (text_x + text_width + 10, text_y + 10),
                (0, 0, 0),
                -1
            )
            cv2.putText(frame_with_flood, text, (text_x, text_y), cv2.FONT_HERSHEY_SIMPLEX, 0.7, color, 2, cv2.LINE_AA)
        
        return frame_with_flood
    
    def draw_tracked_objects(
        self,
        frame: np.ndarray,
        tracking_result: TrackingResult
    ) -> np.ndarray:
        """Draw tracked objects with IDs and trajectories."""
        frame_with_tracks = frame.copy()
        
        for track in tracking_result.tracked_objects:
            color = self._get_detection_color(track.class_name)
            
            if self.show_trajectory and len(track.position_history) > 1:
                history = track.position_history[-self.trajectory_length:]
                for i in range(1, len(history)):
                    pt1 = tuple(map(int, history[i-1]))
                    pt2 = tuple(map(int, history[i]))
                    alpha = i / len(history)
                    faded_color = tuple(int(c * alpha) for c in color)
                    cv2.line(frame_with_tracks, pt1, pt2, faded_color, self.trajectory_thickness)
            
            x1, y1, x2, y2 = track.bbox
            cv2.rectangle(frame_with_tracks, (x1, y1), (x2, y2), color, self.box_thickness)
            
            label_parts = []
            if self.show_track_id:
                label_parts.append(f"ID:{track.track_id}")
            label_parts.append(track.class_name.upper())
            if self.show_confidence:
                label_parts.append(f"{track.confidence:.2f}")
            label = " | ".join(label_parts)
            
            (label_width, label_height), _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, self.font_scale, self.font_thickness)
            label_bg_start = (x1, y1 - label_height - 10)
            label_bg_end = (x1 + label_width + 10, y1)
            
            if label_bg_start[1] < 0:
                label_bg_start = (x1, y2)
                label_bg_end = (x1 + label_width + 10, y2 + label_height + 10)
            
            cv2.rectangle(frame_with_tracks, label_bg_start, label_bg_end, color, -1)
            cv2.putText(frame_with_tracks, label, (label_bg_start[0] + 5, label_bg_start[1] + label_height + 5), cv2.FONT_HERSHEY_SIMPLEX, self.font_scale, (0, 0, 0), self.font_thickness, cv2.LINE_AA)
        
        return frame_with_tracks
    
    def draw_detections(
        self,
        frame: np.ndarray,
        detection_result: DetectionResult
    ) -> np.ndarray:
        """Draw detection boxes and labels on frame."""
        frame_with_detections = frame.copy()
        
        for detection in detection_result.detections:
            color = self._get_detection_color(detection.class_name)
            x1, y1, x2, y2 = detection.bbox
            cv2.rectangle(frame_with_detections, (x1, y1), (x2, y2), color, self.box_thickness)
            
            label_parts = [detection.class_name.upper()]
            if self.show_confidence:
                label_parts.append(f"{detection.confidence:.2f}")
            label = " | ".join(label_parts)
            
            (label_width, label_height), _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, self.font_scale, self.font_thickness)
            label_bg_start = (x1, y1 - label_height - 10)
            label_bg_end = (x1 + label_width + 10, y1)
            
            if label_bg_start[1] < 0:
                label_bg_start = (x1, y2)
                label_bg_end = (x1 + label_width + 10, y2 + label_height + 10)
            
            cv2.rectangle(frame_with_detections, label_bg_start, label_bg_end, color, -1)
            cv2.putText(frame_with_detections, label, (label_bg_start[0] + 5, label_bg_start[1] + label_height + 5), cv2.FONT_HERSHEY_SIMPLEX, self.font_scale, (0, 0, 0), self.font_thickness, cv2.LINE_AA)
        
        return frame_with_detections
    
    def draw_statistics(
        self,
        frame: np.ndarray,
        tracking_result: Optional[TrackingResult] = None,
        detection_result: Optional[DetectionResult] = None,
        flood_result: Optional[FloodResult] = None
    ) -> np.ndarray:
        """Draw statistics on frame."""
        frame_with_stats = frame.copy()
        stats_lines = []
        
        if tracking_result:
            stats_lines.extend([
                f"Tracks: {tracking_result.count}",
                f"Persons: {tracking_result.person_count}",
                f"Vehicles: {tracking_result.vehicle_count}",
                f"Boats: {tracking_result.watercraft_count}"
            ])
        elif detection_result:
            stats_lines.extend([
                f"Detections: {detection_result.count}",
                f"Persons: {detection_result.person_count}",
                f"Vehicles: {detection_result.vehicle_count}",
                f"Boats: {detection_result.watercraft_count}"
            ])
        
        if flood_result:
            stats_lines.append(f"Flood: {flood_result.flood_area_percent:.1f}%")
        
        if not stats_lines:
            return frame_with_stats
        
        margin = 10
        line_height = 25
        start_y = margin + 25
        box_width = 180
        
        if self.statistics_position == "top_right":
            x_pos = frame.shape[1] - box_width - margin
        else:
            x_pos = margin
        
        box_height = len(stats_lines) * line_height + 20
        cv2.rectangle(frame_with_stats, (x_pos - 5, margin - 5), (x_pos + box_width, margin + box_height), (0, 0, 0), -1)
        
        for i, line in enumerate(stats_lines):
            y_pos = start_y + i * line_height
            cv2.putText(frame_with_stats, line, (x_pos, y_pos), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1, cv2.LINE_AA)
        
        return frame_with_stats
    
    def draw_frame_info(
        self,
        frame: np.ndarray,
        frame_index: int,
        timestamp: float,
        extra_info: Optional[str] = None
    ) -> np.ndarray:
        """Draw frame counter and timestamp on frame."""
        frame_with_info = frame.copy()
        
        text = f"Frame: {frame_index:06d} | Time: {timestamp:.2f}s"
        if extra_info:
            text += f" | {extra_info}"
        
        margin = 10
        text_pos = (margin, frame.shape[0] - margin)
        
        (text_width, text_height), _ = cv2.getTextSize(text, cv2.FONT_HERSHEY_SIMPLEX, self.font_scale, self.font_thickness)
        bg_start = (text_pos[0] - 5, text_pos[1] - text_height - 5)
        bg_end = (text_pos[0] + text_width + 5, text_pos[1] + 5)
        
        cv2.rectangle(frame_with_info, bg_start, bg_end, self.bg_color, -1)
        cv2.putText(frame_with_info, text, text_pos, cv2.FONT_HERSHEY_SIMPLEX, self.font_scale, self.font_color, self.font_thickness, cv2.LINE_AA)
        
        return frame_with_info
    
    def draw_legend(
        self,
        frame: np.ndarray,
        classes: List[str]
    ) -> np.ndarray:
        """Draw color legend for detected classes."""
        frame_with_legend = frame.copy()
        
        margin = 10
        line_height = 25
        box_width = 150
        start_x = margin
        start_y = margin + 80
        
        box_height = len(classes) * line_height + 20
        cv2.rectangle(frame_with_legend, (start_x - 5, start_y - line_height - 5), (start_x + box_width, start_y + box_height), (0, 0, 0), -1)
        
        for i, class_name in enumerate(classes):
            color = self._get_detection_color(class_name)
            y_pos = start_y + i * line_height
            cv2.rectangle(frame_with_legend, (start_x, y_pos - 15), (start_x + 20, y_pos + 5), color, -1)
            cv2.putText(frame_with_legend, class_name.capitalize(), (start_x + 30, y_pos), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1, cv2.LINE_AA)
        
        return frame_with_legend
    
    def draw_zone_grid(
        self,
        frame: np.ndarray,
        rows: int = 3,
        columns: int = 3,
        color: Tuple[int, int, int] = (200, 200, 200),
        thickness: int = 1
    ) -> np.ndarray:
        """Draw zone grid on frame."""
        frame_with_grid = frame.copy()
        height, width = frame.shape[:2]
        
        for col in range(1, columns):
            x = col * (width // columns)
            cv2.line(frame_with_grid, (x, 0), (x, height), color, thickness)
        
        for row in range(1, rows):
            y = row * (height // rows)
            cv2.line(frame_with_grid, (0, y), (width, y), color, thickness)
        
        font = cv2.FONT_HERSHEY_SIMPLEX
        font_scale = 0.5
        font_thickness = 1
        
        for row in range(rows):
            for col in range(columns):
                zone_id = f"{chr(65 + row)}{col + 1}"
                x = col * (width // columns) + 10
                y = row * (height // rows) + 20
                
                (text_w, text_h), _ = cv2.getTextSize(zone_id, font, font_scale, font_thickness)
                cv2.rectangle(frame_with_grid, (x - 5, y - text_h - 5), (x + text_w + 5, y + 5), (0, 0, 0), -1)
                cv2.putText(frame_with_grid, zone_id, (x, y), font, font_scale, (255, 255, 255), font_thickness, cv2.LINE_AA)
        
        return frame_with_grid
    
    def draw_risk_banner(
        self,
        frame: np.ndarray,
        risk_level: str,
        risk_score: float,
        banner_height: int = 40
    ) -> np.ndarray:
        """Draw risk banner at top of frame."""
        frame_with_banner = frame.copy()
        
        risk_colors = {
            "LOW": (0, 255, 0),
            "MEDIUM": (0, 255, 255),
            "HIGH": (0, 165, 255),
            "CRITICAL": (0, 0, 255)
        }
        
        color = risk_colors.get(risk_level, (255, 255, 255))
        cv2.rectangle(frame_with_banner, (0, 0), (frame.shape[1], banner_height), color, -1)
        
        text = f"RISK: {risk_level} ({risk_score:.2f})"
        (text_w, text_h), _ = cv2.getTextSize(text, cv2.FONT_HERSHEY_SIMPLEX, 0.8, 2)
        text_x = (frame.shape[1] - text_w) // 2
        text_y = banner_height // 2 + text_h // 2
        cv2.putText(frame_with_banner, text, (text_x, text_y), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 0, 0), 2, cv2.LINE_AA)
        
        return frame_with_banner
    
    def draw_priority_labels(
        self,
        frame: np.ndarray,
        tracking_result,
        priorities: List
    ) -> np.ndarray:
        """Draw priority labels on tracked persons."""
        frame_with_priorities = frame.copy()
        
        if not tracking_result or not priorities:
            return frame_with_priorities
        
        priority_map = {p.track_id: p for p in priorities}
        priority_colors = {
            "HIGH": (0, 0, 255),
            "MEDIUM": (0, 255, 255),
            "LOW": (0, 255, 0)
        }
        
        for track in tracking_result.tracked_objects:
            if track.track_id in priority_map:
                priority = priority_map[track.track_id]
                color = priority_colors.get(priority.priority.value, (255, 255, 255))
                x1, y1, x2, y2 = track.bbox
                
                label = f"P:{priority.priority.value}"
                (label_w, label_h), _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.5, 1)
                cv2.rectangle(frame_with_priorities, (x1, y1 - label_h - 30), (x1 + label_w + 10, y1 - 10), color, -1)
                cv2.putText(frame_with_priorities, label, (x1 + 5, y1 - 15), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 0), 1, cv2.LINE_AA)
        
        return frame_with_priorities
    
    def draw_route_recommendation(
        self,
        frame: np.ndarray,
        recommendation
    ) -> np.ndarray:
        """Draw route recommendation on frame."""
        frame_with_route = frame.copy()
        
        if not recommendation:
            return frame_with_route
        
        text = f"RECOMMENDED ZONE: {recommendation.recommended_zone}"
        (text_w, text_h), _ = cv2.getTextSize(text, cv2.FONT_HERSHEY_SIMPLEX, 0.6, 2)
        text_x = (frame.shape[1] - text_w) // 2
        text_y = frame.shape[0] - 50
        
        cv2.rectangle(frame_with_route, (text_x - 10, text_y - text_h - 10), (text_x + text_w + 10, text_y + 10), (0, 0, 0), -1)
        cv2.putText(frame_with_route, text, (text_x, text_y), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 0), 2, cv2.LINE_AA)
        
        return frame_with_route
    
    def draw_thermal_info(
        self,
        frame: np.ndarray,
        colormap_name: str,
        position: str = "bottom_right"
    ) -> np.ndarray:
        """Draw thermal information on frame."""
        frame_with_info = frame.copy()
        
        text = f"THERMAL: {colormap_name.upper()}"
        (text_width, text_height), _ = cv2.getTextSize(text, cv2.FONT_HERSHEY_SIMPLEX, 0.6, 2)
        
        margin = 10
        if position == "bottom_right":
            text_x = frame.shape[1] - text_width - margin
            text_y = frame.shape[0] - margin - 30
        else:
            text_x = margin
            text_y = frame.shape[0] - margin - 30
        
        cv2.rectangle(frame_with_info, (text_x - 5, text_y - text_height - 5), (text_x + text_width + 5, text_y + 5), (0, 0, 0), -1)
        cv2.putText(frame_with_info, text, (text_x, text_y), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 2, cv2.LINE_AA)
        
        return frame_with_info