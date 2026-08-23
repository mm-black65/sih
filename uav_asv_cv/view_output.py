"""
View CV Analysis Output Videos
Opens analyzed and thermal videos for review.
"""

import cv2
import sys
from pathlib import Path

def view_single_video(video_path: str):
    """View a single video with playback controls."""
    cap = cv2.VideoCapture(video_path)
    
    if not cap.isOpened():
        print(f"❌ Could not open video: {video_path}")
        return
    
    fps = cap.get(cv2.CAP_PROP_FPS)
    frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    
    print(f"\n{'='*50}")
    print(f"VIDEO PLAYER")
    print(f"{'='*50}")
    print(f"File: {video_path}")
    print(f"Resolution: {width}x{height}")
    print(f"FPS: {fps}")
    print(f"Frames: {frame_count}")
    print(f"Duration: {frame_count/fps:.1f} seconds")
    print(f"{'='*50}")
    print(f"Controls:")
    print(f"  SPACE - Pause/Play")
    print(f"  ←/→   - Seek -5/+5 seconds")
    print(f"  ↑/↓   - Speed up/down")
    print(f"  ESC   - Exit")
    print(f"{'='*50}\n")
    
    paused = False
    speed = 1.0
    current_frame = 0
    
    # Window name
    window_name = f"CV Output - {Path(video_path).name}"
    cv2.namedWindow(window_name, cv2.WINDOW_NORMAL)
    cv2.resizeWindow(window_name, width // 2, height // 2)
    
    while True:
        if not paused:
            ret, frame = cap.read()
            if not ret:
                print("End of video reached.")
                break
            current_frame = int(cap.get(cv2.CAP_PROP_POS_FRAMES))
        
        if frame is not None:
            # Add overlay info
            display_frame = frame.copy()
            info_text = f"Frame: {current_frame}/{frame_count} | {'PAUSED' if paused else 'PLAYING'} | Speed: {speed:.1f}x"
            cv2.putText(display_frame, info_text, (20, 30), 
                       cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)
            
            cv2.imshow(window_name, display_frame)
        
        key = cv2.waitKey(int(30 / speed)) & 0xFF
        
        if key == 27:  # ESC
            break
        elif key == ord(' '):  # Space
            paused = not paused
            print(f"{'⏸ Paused' if paused else '▶ Playing'}")
        elif key == ord('a') or key == 81:  # Left arrow
            seek_to = max(0, current_frame - int(fps * 5))
            cap.set(cv2.CAP_PROP_POS_FRAMES, seek_to)
            current_frame = seek_to
            ret, frame = cap.read()
            print(f"⏪ Seeked to frame {seek_to}")
        elif key == ord('d') or key == 83:  # Right arrow
            seek_to = min(frame_count, current_frame + int(fps * 5))
            cap.set(cv2.CAP_PROP_POS_FRAMES, seek_to)
            current_frame = seek_to
            ret, frame = cap.read()
            print(f"⏩ Seeked to frame {seek_to}")
        elif key == ord('w') or key == 82:  # Up arrow
            speed = min(4.0, speed + 0.5)
            print(f"Speed: {speed:.1f}x")
        elif key == ord('s') or key == 84:  # Down arrow
            speed = max(0.5, speed - 0.5)
            print(f"Speed: {speed:.1f}x")
    
    cap.release()
    cv2.destroyAllWindows()


def view_side_by_side(analyzed_path: str, thermal_path: str):
    """View analyzed and thermal videos side by side."""
    cap1 = cv2.VideoCapture(analyzed_path)
    cap2 = cv2.VideoCapture(thermal_path)
    
    if not cap1.isOpened() or not cap2.isOpened():
        print("❌ Could not open one or both videos")
        return
    
    fps = cap1.get(cv2.CAP_PROP_FPS)
    frame_count1 = int(cap1.get(cv2.CAP_PROP_FRAME_COUNT))
    frame_count2 = int(cap2.get(cv2.CAP_PROP_FRAME_COUNT))
    total_frames = min(frame_count1, frame_count2)
    
    print(f"\n{'='*50}")
    print(f"SIDE-BY-SIDE VIDEO PLAYER")
    print(f"{'='*50}")
    print(f"Analyzed: {Path(analyzed_path).name}")
    print(f"Thermal: {Path(thermal_path).name}")
    print(f"FPS: {fps}")
    print(f"Frames: {total_frames}")
    print(f"{'='*50}")
    print(f"Controls:")
    print(f"  SPACE - Pause/Play")
    print(f"  ESC   - Exit")
    print(f"{'='*50}\n")
    
    paused = False
    current_frame = 0
    
    window_name = "CV Output - Analyzed | Thermal"
    cv2.namedWindow(window_name, cv2.WINDOW_NORMAL)
    cv2.resizeWindow(window_name, 1000, 400)
    
    while True:
        if not paused:
            ret1, frame1 = cap1.read()
            ret2, frame2 = cap2.read()
            
            if not ret1 or not ret2:
                print("End of video reached.")
                break
            
            current_frame = int(cap1.get(cv2.CAP_PROP_POS_FRAMES))
        
        if frame1 is not None and frame2 is not None:
            # Resize frames to same height
            h1, w1 = frame1.shape[:2]
            h2, w2 = frame2.shape[:2]
            
            target_height = 400
            scale1 = target_height / h1
            scale2 = target_height / h2
            
            frame1_resized = cv2.resize(frame1, (int(w1 * scale1), target_height))
            frame2_resized = cv2.resize(frame2, (int(w2 * scale2), target_height))
            
            # Add labels
            cv2.putText(frame1_resized, "ANALYZED", (10, 25),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 255, 0), 2)
            cv2.putText(frame2_resized, "THERMAL", (10, 25),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.8, (255, 100, 0), 2)
            
            # Combine side by side
            combined = cv2.hconcat([frame1_resized, frame2_resized])
            
            # Add progress bar
            progress = int((current_frame / total_frames) * combined.shape[1])
            cv2.line(combined, (0, combined.shape[0] - 5), (progress, combined.shape[0] - 5), (0, 255, 0), 5)
            
            cv2.imshow(window_name, combined)
        
        key = cv2.waitKey(30) & 0xFF
        
        if key == 27:  # ESC
            break
        elif key == ord(' '):  # Space
            paused = not paused
            print(f"{'⏸ Paused' if paused else '▶ Playing'}")
    
    cap1.release()
    cap2.release()
    cv2.destroyAllWindows()


def main():
    """Main entry point for video viewer."""
    output_dir = Path("output/videos")
    
    if not output_dir.exists():
        print("❌ Output directory not found. Run the pipeline first.")
        return
    
    videos = list(output_dir.glob("*.mp4"))
    
    if not videos:
        print("❌ No output videos found.")
        return
    
    print(f"\n{'='*50}")
    print(f"CV OUTPUT VIDEOS")
    print(f"{'='*50}")
    
    analyzed_videos = []
    thermal_videos = []
    
    for i, video in enumerate(videos, 1):
        print(f"  [{i}] {video.name}")
        if "thermal" in video.name.lower():
            thermal_videos.append(video)
        else:
            analyzed_videos.append(video)
    
    print(f"\n{'='*50}")
    print(f"Options:")
    print(f"  1. View single video")
    print(f"  2. View analyzed + thermal side by side")
    print(f"  3. View all analyzed videos")
    print(f"  4. View all thermal videos")
    print(f"  q. Quit")
    print(f"{'='*50}")
    
    choice = input("\nEnter choice: ").strip()
    
    if choice == '1':
        print("\nSelect video number:")
        for i, video in enumerate(videos, 1):
            print(f"  [{i}] {video.name}")
        vid_choice = input("Enter number: ").strip()
        try:
            vid_idx = int(vid_choice) - 1
            if 0 <= vid_idx < len(videos):
                view_single_video(str(videos[vid_idx]))
        except ValueError:
            print("Invalid choice.")
    
    elif choice == '2':
        if analyzed_videos and thermal_videos:
            view_side_by_side(str(analyzed_videos[0]), str(thermal_videos[0]))
        else:
            print("Need both analyzed and thermal videos.")
    
    elif choice == '3':
        for video in analyzed_videos:
            view_single_video(str(video))
    
    elif choice == '4':
        for video in thermal_videos:
            view_single_video(str(video))
    
    elif choice.lower() == 'q':
        print("Goodbye!")
    else:
        print("Invalid choice.")


if __name__ == "__main__":
    main()