"""
Tests for thermal simulation.
"""

import unittest
import numpy as np
import cv2
import sys
from pathlib import Path

# Add project root to path
sys.path.append(str(Path(__file__).parent.parent))

from src.thermal.simulator import ThermalSimulator, ThermalResult


class TestThermalSimulator(unittest.TestCase):
    """Test ThermalSimulator."""
    
    def setUp(self):
        self.simulator = ThermalSimulator(
            colormap="inferno",
            contrast_enhancement=1.5
        )
    
    def test_simulator_initialization(self):
        """Test simulator initialization."""
        self.assertIsNotNone(self.simulator)
        self.assertEqual(self.simulator.colormap_name, "inferno")
        self.assertEqual(self.simulator.contrast_enhancement, 1.5)
    
    def test_simulate_frame(self):
        """Test thermal simulation on frame."""
        frame = np.zeros((480, 640, 3), dtype=np.uint8)
        # Add some content
        cv2.rectangle(frame, (100, 100), (200, 200), (255, 255, 255), -1)
        
        result = self.simulator.simulate(frame, frame_index=0, timestamp=0.0)
        
        self.assertIsNotNone(result)
        self.assertEqual(result.frame_index, 0)
        self.assertEqual(result.colormap_name, "inferno")
        self.assertIsNotNone(result.thermal_frame)
        self.assertIsNotNone(result.grayscale_frame)
        self.assertEqual(result.thermal_frame.shape, frame.shape)
    
    def test_different_colormaps(self):
        """Test different colormaps."""
        frame = np.random.randint(0, 255, (100, 100, 3), dtype=np.uint8)
        
        for colormap in ["inferno", "jet", "hot", "magma"]:
            simulator = ThermalSimulator(colormap=colormap)
            result = simulator.simulate(frame, 0, 0.0)
            self.assertEqual(result.colormap_name, colormap)
    
    def test_invalid_colormap(self):
        """Test invalid colormap falls back to inferno."""
        simulator = ThermalSimulator(colormap="invalid_colormap")
        self.assertEqual(simulator.colormap_name, "inferno")
    
    def test_contrast_enhancement(self):
        """Test contrast enhancement."""
        frame = np.zeros((100, 100, 3), dtype=np.uint8)
        frame[50:60, 50:60] = [200, 200, 200]  # Add bright spot
        
        # No enhancement
        simulator1 = ThermalSimulator(contrast_enhancement=1.0)
        result1 = simulator1.simulate(frame, 0, 0.0)
        
        # High enhancement
        simulator2 = ThermalSimulator(contrast_enhancement=2.0)
        result2 = simulator2.simulate(frame, 0, 0.0)
        
        # Enhanced should have more variance
        std1 = np.std(result1.grayscale_frame)
        std2 = np.std(result2.grayscale_frame)
        
        self.assertGreaterEqual(std2, std1)
    
    def test_blend_with_original(self):
        """Test blending thermal with original."""
        frame = np.random.randint(0, 255, (100, 100, 3), dtype=np.uint8)
        
        result = self.simulator.simulate(frame, 0, 0.0)
        blended = self.simulator.blend_with_original(
            frame,
            result.thermal_frame,
            alpha=0.5
        )
        
        self.assertEqual(blended.shape, frame.shape)
    
    def test_get_model_info(self):
        """Test getting model info."""
        info = self.simulator.get_model_info()
        
        self.assertIn("colormap", info)
        self.assertIn("contrast_enhancement", info)
        self.assertIn("available_colormaps", info)
    
    def test_brightness_adjustment(self):
        """Test brightness adjustment."""
        frame = np.zeros((100, 100, 3), dtype=np.uint8)
        
        # No adjustment
        simulator1 = ThermalSimulator(brightness_adjustment=0)
        result1 = simulator1.simulate(frame, 0, 0.0)
        
        # Positive adjustment
        simulator2 = ThermalSimulator(brightness_adjustment=50)
        result2 = simulator2.simulate(frame, 0, 0.0)
        
        # Brighter should have higher mean
        mean1 = np.mean(result1.grayscale_frame)
        mean2 = np.mean(result2.grayscale_frame)
        
        self.assertGreater(mean2, mean1)


if __name__ == "__main__":
    unittest.main()