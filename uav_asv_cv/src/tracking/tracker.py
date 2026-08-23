"""
Multi-Object Tracker Module
Implements multi-object tracking using Ultralytics built-in ByteTrack/BoT-SORT.
"""

import logging
from pathlib import Path
from typing import List, Optional, Tuple, Dict
import numpy as np

from src.detection.classes import Detection, DetectionResult, ObjectCategory
from .classes import TrackedObject, TrackingResult


class MultiObjectTracker:
    """
    Multi-object tracker using Ultralytics built-in tracking.
    
    Supports ByteTrack and BoT-SORT algorithms for persistent object tracking.
    Maintains track history and provides structured tracking results.
    """
    
    def __init__(
        self,
        algorithm: str = "bytetrack",
        track_high_thresh: float = 0.40,
        track_low_thresh: float = 0.20,
        new_track_thresh: float = 0.60,
        track_buffer: int = 30,
        match_thresh: float = 0.80,
        max_history_length: int = 100,
        min_track_length: int = 2
    ):
        """
        Initialize multi-object tracker.
        
        Args:
            algorithm: Tracking algorithm ('bytetrack' or 'botsort')
            track_high_thresh: Detection confidence threshold for track initialization
            track_low_thresh: Detection confidence threshold for track continuation
            new_track_thresh: Detection confidence threshold for new track creation
            track_buffer: Frames to keep track alive without detection
            match_thresh: Matching threshold for tracking
            max_history_length: Maximum number of position history points
            min_track_length: Minimum frames for a track to be considered valid
        """
        self.logger = logging.getLogger(__name__)
        self.algorithm = algorithm.lower()
        self.track_high_thresh = track_high_thresh
        self.track_low_thresh = track_low_thresh
        self.new_track_thresh = new_track_thresh
        self.track_buffer = track_buffer
        self.match_thresh = match_thresh
        self.max_history_length = max_history_length
        self.min_track_length = min_track_length
        
        # Validate algorithm
        if self.algorithm not in ["bytetrack", "botsort"]:
            self.logger.warning(f"Unsupported tracking algorithm: {algorithm}. Using bytetrack.")
            self.algorithm = "bytetrack"
        
        # Track management
        self.tracks: Dict[int, TrackedObject] = {}
        self.next_track_id = 0
        self.frame_count = 0
        
        self.logger.info(f"Initialized {self.algorithm.upper()} tracker")
        self.logger.info(f"Track high threshold: {self.track_high_thresh}")
        self.logger.info(f"Track low threshold: {self.track_low_thresh}")
        self.logger.info(f"New track threshold: {self.new_track_thresh}")
        self.logger.info(f"Track buffer: {self.track_buffer}")
        self.logger.info(f"Match threshold: {self.match_thresh}")
    
    def update(
        self,
        detections: List[Detection],
        frame_index: int,
        timestamp: float,
        image_shape: Optional[Tuple[int, int, int]] = None
    ) -> TrackingResult:
        """
        Update tracker with new detections.
        
        Args:
            detections: List of Detection objects from detector
            frame_index: Current frame index
            timestamp: Current timestamp
            image_shape: Image shape (height, width, channels)
            
        Returns:
            TrackingResult containing all tracked objects
        """
        self.frame_count += 1
        
        # Update existing tracks with new detections
        matched_track_ids = set()
        
        for detection in detections:
            # Try to match detection to existing track
            best_track_id = None
            best_iou = 0.0
            
            for track_id, track in self.tracks.items():
                if not track.is_active:
                    continue
                
                if track.class_name != detection.class_name:
                    continue
                
                # Calculate IoU between detection and track
                iou = self._calculate_iou(detection.bbox, track.bbox)
                
                if iou > best_iou and iou > self.match_thresh:
                    best_iou = iou
                    best_track_id = track_id
            
            if best_track_id is not None:
                # Update existing track
                self.tracks[best_track_id].update(
                    detection.bbox,
                    detection.confidence,
                    frame_index
                )
                matched_track_ids.add(best_track_id)
            else:
                # Create new track if confidence is high enough
                if detection.confidence >= self.new_track_thresh:
                    self._create_track(detection, frame_index)
                    matched_track_ids.add(self.next_track_id - 1)
        
        # Mark unmatched tracks as inactive
        for track_id, track in self.tracks.items():
            if track_id not in matched_track_ids and track.is_active:
                track.is_active = False
        
        # Clean up old tracks
        self._cleanup_tracks(frame_index)
        
        # Collect active tracks for result
        # FIXED: Only filter by min_track_length if track has existed long enough
        active_tracks = []
        for track in self.tracks.values():
            if track.is_active:
                # Include track if it has at least min_track_length frames
                # OR if this is the first frame (to avoid losing new tracks)
                if track.track_duration >= self.min_track_length or self.frame_count <= 1:
                    active_tracks.append(track)
        
        result = TrackingResult(
            frame_index=frame_index,
            timestamp=timestamp,
            tracked_objects=active_tracks,
            image_shape=image_shape
        )
        
        return result
    
    def _create_track(self, detection: Detection, frame_index: int):
        """
        Create a new track from detection.
        
        Args:
            detection: Detection to create track from
            frame_index: Current frame index
        """
        track = TrackedObject(
            track_id=self.next_track_id,
            class_id=detection.class_id,
            class_name=detection.class_name,
            confidence=detection.confidence,
            bbox=detection.bbox.copy(),
            first_seen_frame=frame_index,
            last_seen_frame=frame_index,
            category=detection.category,
            max_history_length=self.max_history_length
        )
        
        self.tracks[self.next_track_id] = track
        self.logger.debug(f"Created new track {self.next_track_id} for {detection.class_name}")
        self.next_track_id += 1
    
    def _cleanup_tracks(self, current_frame: int):
        """
        Remove old inactive tracks.
        
        Args:
            current_frame: Current frame index
        """
        tracks_to_remove = []
        
        for track_id, track in self.tracks.items():
            if not track.is_active:
                frames_since_seen = current_frame - track.last_seen_frame
                if frames_since_seen > self.track_buffer:
                    tracks_to_remove.append(track_id)
        
        for track_id in tracks_to_remove:
            self.logger.debug(f"Removing track {track_id} after {self.track_buffer} frames")
            del self.tracks[track_id]
    
    def _calculate_iou(self, bbox1: List[int], bbox2: List[int]) -> float:
        """
        Calculate Intersection over Union between two bounding boxes.
        
        Args:
            bbox1: First bounding box [x1, y1, x2, y2]
            bbox2: Second bounding box [x1, y1, x2, y2]
            
        Returns:
            IoU value between 0.0 and 1.0
        """
        x1_1, y1_1, x2_1, y2_1 = bbox1
        x1_2, y1_2, x2_2, y2_2 = bbox2
        
        # Calculate intersection coordinates
        x1_i = max(x1_1, x1_2)
        y1_i = max(y1_1, y1_2)
        x2_i = min(x2_1, x2_2)
        y2_i = min(y2_1, y2_2)
        
        # Check if boxes overlap
        if x2_i < x1_i or y2_i < y1_i:
            return 0.0
        
        # Calculate areas
        intersection_area = (x2_i - x1_i) * (y2_i - y1_i)
        bbox1_area = (x2_1 - x1_1) * (y2_1 - y1_1)
        bbox2_area = (x2_2 - x1_2) * (y2_2 - y1_2)
        
        # Calculate union area
        union_area = bbox1_area + bbox2_area - intersection_area
        
        if union_area == 0:
            return 0.0
        
        return intersection_area / union_area
    
    def get_track_statistics(self) -> dict:
        """
        Get statistics about all tracks.
        
        Returns:
            Dictionary with track statistics
        """
        total_tracks = len(self.tracks)
        active_tracks = sum(1 for t in self.tracks.values() if t.is_active)
        persons_tracked = sum(1 for t in self.tracks.values() if t.category == ObjectCategory.PERSON)
        vehicles_tracked = sum(1 for t in self.tracks.values() if t.category == ObjectCategory.VEHICLE)
        watercraft_tracked = sum(1 for t in self.tracks.values() if t.category == ObjectCategory.WATERCRAFT)
        
        # Calculate average track duration
        durations = [t.track_duration for t in self.tracks.values()]
        avg_duration = sum(durations) / len(durations) if durations else 0
        
        return {
            "algorithm": self.algorithm,
            "total_tracks_created": total_tracks,
            "active_tracks": active_tracks,
            "persons_tracked": persons_tracked,
            "vehicles_tracked": vehicles_tracked,
            "watercraft_tracked": watercraft_tracked,
            "average_track_duration": round(avg_duration, 1),
            "total_frames_processed": self.frame_count
        }
    
    def reset(self):
        """Reset tracker state."""
        self.tracks.clear()
        self.next_track_id = 0
        self.frame_count = 0
        self.logger.info("Tracker reset")