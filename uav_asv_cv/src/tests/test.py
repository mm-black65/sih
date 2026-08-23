import cv2
import numpy as np

# Create a video with moving objects
fps = 30
width, height = 640, 480
num_frames = 90

fourcc = cv2.VideoWriter_fourcc(*"mp4v")
writer = cv2.VideoWriter("data/videos/test_tracking.mp4", fourcc, fps, (width, height))

# Create two moving objects
for i in range(num_frames):
    frame = np.zeros((height, width, 3), dtype=np.uint8)
    
    # Person 1 - moves right
    x1 = 100 + i * 2
    cv2.rectangle(frame, (x1, 200), (x1 + 50, 300), (0, 255, 0), -1)
    
    # Person 2 - moves left
    x2 = 500 - i * 2
    cv2.rectangle(frame, (x2, 200), (x2 + 50, 300), (0, 255, 0), -1)
    
    writer.write(frame)

writer.release()
print("Test video created: data/videos/test_tracking.mp4")