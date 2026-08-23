"""
Object Detector Module
Implements YOLO-based multi-class object detection using Ultralytics.
"""

import logging
from pathlib import Path
from typing import List, Optional, Tuple, Dict
import numpy as np

from ultralytics import YOLO

from .classes import Detection, DetectionResult, ObjectCategory


class ObjectDetector:
    """
    YOLO-based multi-class object detector.
    
    Uses Ultralytics YOLO model for detecting persons, vehicles, and boats.
    Phase 3: Multi-class detection with configurable class thresholds.
    """
    
    # COCO class IDs for reference
    COCO_CLASSES = {
        0: "person",
        1: "bicycle",
        2: "car",
        3: "motorcycle",
        4: "airplane",
        5: "bus",
        6: "train",
        7: "truck",
        8: "boat",
        9: "traffic light",
        10: "fire hydrant",
        11: "stop sign",
        12: "parking meter",
        13: "bench",
        14: "bird",
        15: "cat",
        16: "dog",
        17: "horse",
        18: "sheep",
        19: "cow",
        20: "elephant",
        21: "bear",
        22: "zebra",
        23: "giraffe",
        24: "backpack",
        25: "umbrella",
        26: "handbag",
        27: "tie",
        28: "suitcase",
        29: "frisbee",
        30: "skis",
        31: "snowboard",
        32: "sports ball",
        33: "kite",
        34: "baseball bat",
        35: "baseball glove",
        36: "skateboard",
        37: "surfboard",
        38: "tennis racket",
        39: "bottle",
        40: "wine glass",
        41: "cup",
        42: "fork",
        43: "knife",
        44: "spoon",
        45: "bowl",
        46: "banana",
        47: "apple",
        48: "sandwich",
        49: "orange",
        50: "broccoli",
        51: "carrot",
        52: "hot dog",
        53: "pizza",
        54: "donut",
        55: "cake",
        56: "chair",
        57: "couch",
        58: "potted plant",
        59: "bed",
        60: "dining table",
        61: "toilet",
        62: "tv",
        63: "laptop",
        64: "mouse",
        65: "remote",
        66: "keyboard",
        67: "cell phone",
        68: "microwave",
        69: "oven",
        70: "toaster",
        71: "sink",
        72: "refrigerator",
        73: "book",
        74: "clock",
        75: "vase",
        76: "scissors",
        77: "teddy bear",
        78: "hair drier",
        79: "toothbrush"
    }
    
    def __init__(
        self,
        model_path: str = "yolov8n.pt",
        confidence_threshold: float = 0.40,
        iou_threshold: float = 0.45,
        max_detections: int = 300,
        device: Optional[str] = None,
        target_classes: List[str] = None,
        class_confidence_thresholds: Optional[Dict[str, float]] = None,
        enabled_classes: Optional[Dict[str, bool]] = None
    ):
        """
        Initialize object detector.
        
        Args:
            model_path: Path to YOLO model weights
            confidence_threshold: Global minimum confidence for detection
            iou_threshold: IoU threshold for NMS
            max_detections: Maximum detections per frame
            device: Device to run inference on ('cpu', 'cuda', 'mps', or None for auto)
            target_classes: List of class names to detect
            class_confidence_thresholds: Per-class confidence thresholds
            enabled_classes: Dictionary indicating which classes are enabled
        """
        self.logger = logging.getLogger(__name__)
        self.confidence_threshold = confidence_threshold
        self.iou_threshold = iou_threshold
        self.max_detections = max_detections
        self.device = device
        self.target_classes = target_classes or ["person", "car", "truck", "bus", "motorcycle", "boat"]
        self.class_confidence_thresholds = class_confidence_thresholds or {}
        self.enabled_classes = enabled_classes or {}
        
        # Load YOLO model
        self.logger.info(f"Loading YOLO model from: {model_path}")
        try:
            self.model = YOLO(model_path)
            self.logger.info("YOLO model loaded successfully")
        except Exception as e:
            self.logger.error(f"Failed to load YOLO model: {e}")
            raise
        
        # Map class names to IDs for faster filtering
        self.target_class_ids = set()
        self.class_id_to_name = {}
        
        for class_id, coco_name in self.COCO_CLASSES.items():
            if coco_name in self.target_classes:
                self.target_class_ids.add(class_id)
                self.class_id_to_name[class_id] = coco_name
        
        # Store class names from model
        self.class_names = self.model.names if hasattr(self.model, 'names') else self.COCO_CLASSES
        
        self.logger.info(f"Target classes: {self.target_classes}")
        self.logger.info(f"Target class IDs: {self.target_class_ids}")
        self.logger.info(f"Class confidence thresholds: {self.class_confidence_thresholds}")
        self.logger.info(f"Enabled classes: {self.enabled_classes}")
        
        # Validate target classes
        self._validate_target_classes()
    
    def _validate_target_classes(self):
        """Validate that all target classes are supported by the model."""
        supported_classes = set(self.COCO_CLASSES.values())
        unsupported = set(self.target_classes) - supported_classes
        
        if unsupported:
            self.logger.warning(f"Unsupported classes detected: {unsupported}")
            self.logger.warning("These classes will be ignored during detection")
    
    def _get_class_confidence_threshold(self, class_name: str) -> float:
        """Get confidence threshold for a specific class."""
        return self.class_confidence_thresholds.get(class_name, self.confidence_threshold)
    
    def _is_class_enabled(self, class_name: str) -> bool:
        """Check if a class is enabled."""
        if not self.enabled_classes:
            return True
        return self.enabled_classes.get(class_name, True)
    
    def detect(self, frame: np.ndarray, frame_index: int = 0, timestamp: float = 0.0) -> DetectionResult:
        """
        Detect objects in a single frame.
        
        Args:
            frame: Input image frame (BGR format)
            frame_index: Frame number
            timestamp: Timestamp in seconds
            
        Returns:
            DetectionResult containing all detections
        """
        if frame is None:
            self.logger.warning("Received None frame")
            return DetectionResult(
                frame_index=frame_index,
                timestamp=timestamp,
                detections=[],
                image_shape=None
            )
        
        # Run YOLO inference
        try:
            results = self.model.predict(
                source=frame,
                conf=self.confidence_threshold,
                iou=self.iou_threshold,
                max_det=self.max_detections,
                device=self.device,
                verbose=False,
                classes=list(self.target_class_ids) if self.target_class_ids else None
            )
        except Exception as e:
            self.logger.error(f"Detection failed: {e}")
            return DetectionResult(
                frame_index=frame_index,
                timestamp=timestamp,
                detections=[],
                image_shape=frame.shape
            )
        
        # Parse results
        detections = []
        
        if results and len(results) > 0:
            result = results[0]
            
            if result.boxes is not None:
                boxes = result.boxes
                
                if boxes.xyxy is not None:
                    xyxy = boxes.xyxy.cpu().numpy()
                    confidences = boxes.conf.cpu().numpy() if boxes.conf is not None else []
                    class_ids = boxes.cls.cpu().numpy().astype(int) if boxes.cls is not None else []
                    
                    for i, (bbox, conf, class_id) in enumerate(zip(xyxy, confidences, class_ids)):
                        # Convert bbox to integers
                        x1, y1, x2, y2 = [int(coord) for coord in bbox]
                        
                        # Get class name
                        class_name = self.class_names.get(
                            int(class_id),
                            self.COCO_CLASSES.get(int(class_id), f"class_{class_id}")
                        )
                        
                        # Filter for target classes only
                        if class_name not in self.target_classes:
                            continue
                        
                        # Check if class is enabled
                        if not self._is_class_enabled(class_name):
                            continue
                        
                        # Apply class-specific confidence threshold
                        class_threshold = self._get_class_confidence_threshold(class_name)
                        if conf < class_threshold:
                            continue
                        
                        # Create detection object
                        detection = Detection(
                            class_id=int(class_id),
                            class_name=class_name,
                            confidence=float(conf),
                            bbox=[x1, y1, x2, y2]
                        )
                        detections.append(detection)
        
        detection_result = DetectionResult(
            frame_index=frame_index,
            timestamp=timestamp,
            detections=detections,
            image_shape=frame.shape
        )
        
        return detection_result
    
    def get_model_info(self) -> dict:
        """
        Get information about the loaded model.
        
        Returns:
            Dictionary with model information
        """
        return {
            "model_type": "YOLO",
            "model_name": getattr(self.model, 'model_name', 'unknown'),
            "target_classes": self.target_classes,
            "confidence_threshold": self.confidence_threshold,
            "class_confidence_thresholds": self.class_confidence_thresholds,
            "iou_threshold": self.iou_threshold,
            "max_detections": self.max_detections,
            "device": self.device or "auto",
            "enabled_classes": self.enabled_classes
        }


# Backward compatibility alias
PersonDetector = ObjectDetector