"""
API Server for UAV-ASV CV Module
Serves output videos, telemetry, and events to the dashboard.
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from pathlib import Path
import json
from typing import List, Dict, Any
import uvicorn

app = FastAPI(title="UAV-ASV CV API", version="1.0.0")

# Enable CORS for dashboard
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Paths
BASE_DIR = Path(__file__).parent
OUTPUT_DIR = BASE_DIR / "output"
VIDEOS_DIR = OUTPUT_DIR / "videos"
TELEMETRY_DIR = OUTPUT_DIR / "telemetry"
EVENTS_DIR = OUTPUT_DIR / "events"
REPORTS_DIR = OUTPUT_DIR / "reports"
RAW_VIDEOS_DIR = BASE_DIR / "data" / "videos"


@app.get("/")
def root():
    """API health check."""
    return {
        "status": "online",
        "service": "UAV-ASV CV API",
        "version": "1.0.0",
        "available_videos": [v.name for v in VIDEOS_DIR.glob("*.mp4")] if VIDEOS_DIR.exists() else [],
    }


@app.get("/api/videos")
def list_videos():
    """List all available output videos."""
    if not VIDEOS_DIR.exists():
        return {"videos": []}
    
    videos = []
    for video in VIDEOS_DIR.glob("*.mp4"):
        if "_web" in video.name:
            continue  # Skip web versions in main list
        videos.append({
            "name": video.name,
            "path": f"/api/videos/{video.name}",
            "size_mb": round(video.stat().st_size / (1024 * 1024), 2),
            "type": "thermal" if "thermal" in video.name.lower() else "analyzed",
        })
    return {"videos": videos}


@app.get("/api/videos/{video_name}")
def get_video(video_name: str):
    """Stream a video file."""
    video_path = VIDEOS_DIR / video_name
    if not video_path.exists():
        raise HTTPException(status_code=404, detail="Video not found")
    return FileResponse(video_path, media_type="video/mp4", headers={"Accept-Ranges": "bytes"})


@app.get("/api/web-videos/{video_name}")
def get_web_video(video_name: str):
    """Stream browser-compatible H.264 video."""
    # Try _web version first
    web_path = VIDEOS_DIR / video_name.replace('.mp4', '_web.mp4')
    if web_path.exists():
        print(f"✅ Serving web video: {web_path}")
        return FileResponse(
            web_path, 
            media_type="video/mp4",
            headers={"Accept-Ranges": "bytes"}
        )
    
    # Fall back to original
    original_path = VIDEOS_DIR / video_name
    if original_path.exists():
        print(f"⚠️ Serving original (may not be browser-compatible): {original_path}")
        return FileResponse(
            original_path,
            media_type="video/mp4",
            headers={"Accept-Ranges": "bytes"}
        )
    
    print(f"❌ Video not found: {video_name}")
    raise HTTPException(status_code=404, detail=f"Video not found: {video_name}")


@app.get("/api/raw-videos")
def list_raw_videos():
    """List all raw input videos."""
    if not RAW_VIDEOS_DIR.exists():
        return {"videos": []}
    
    videos = []
    for video in RAW_VIDEOS_DIR.glob("*.mp4"):
        videos.append({
            "name": video.name,
            "path": f"/api/raw-videos/{video.name}",
            "size_mb": round(video.stat().st_size / (1024 * 1024), 2),
        })
    return {"videos": videos}


@app.get("/api/raw-videos/{video_name}")
def get_raw_video(video_name: str):
    """Stream a raw input video."""
    video_path = RAW_VIDEOS_DIR / video_name
    if not video_path.exists():
        raise HTTPException(status_code=404, detail="Raw video not found")
    return FileResponse(video_path, media_type="video/mp4", headers={"Accept-Ranges": "bytes"})


@app.get("/api/telemetry/latest")
def get_latest_telemetry():
    """Get the latest telemetry packet."""
    telemetry_files = list(TELEMETRY_DIR.glob("*.jsonl")) if TELEMETRY_DIR.exists() else []
    
    if not telemetry_files:
        return {"telemetry": None, "message": "No telemetry data available"}
    
    latest_file = max(telemetry_files, key=lambda f: f.stat().st_mtime)
    
    last_packet = None
    lines = []
    with open(latest_file, 'r') as f:
        lines = f.readlines()
        if lines:
            last_packet = json.loads(lines[-1])
    
    return {
        "video": latest_file.stem.replace("_telemetry", ""),
        "latest_packet": last_packet,
        "total_packets": len(lines),
    }


@app.get("/api/events")
def get_events():
    """Get all events."""
    event_files = list(EVENTS_DIR.glob("*.json")) if EVENTS_DIR.exists() else []
    
    if not event_files:
        return {"events": [], "message": "No events available"}
    
    latest_file = max(event_files, key=lambda f: f.stat().st_mtime)
    
    with open(latest_file, 'r') as f:
        events_data = json.load(f)
    
    return events_data


if __name__ == "__main__":
    print("=" * 50)
    print("UAV-ASV CV API Server")
    print("=" * 50)
    print(f"Videos: {VIDEOS_DIR}")
    print(f"Web Videos: {VIDEOS_DIR}/*_web.mp4")
    print(f"Raw Videos: {RAW_VIDEOS_DIR}")
    print(f"Telemetry: {TELEMETRY_DIR}")
    print(f"Events: {EVENTS_DIR}")
    print("=" * 50)
    print("Starting server at http://localhost:8000")
    uvicorn.run(app, host="0.0.0.0", port=8000)