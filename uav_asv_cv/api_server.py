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
    allow_origins=["http://localhost:5173", "http://192.168.1.12:5173"],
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
    return FileResponse(video_path, media_type="video/mp4")


# --- Raw video routes (moved here so they're registered before the server starts) ---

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
    return FileResponse(video_path, media_type="video/mp4")


@app.get("/api/telemetry/latest")
def get_latest_telemetry():
    """Get the latest telemetry packet."""
    telemetry_files = list(TELEMETRY_DIR.glob("*.jsonl")) if TELEMETRY_DIR.exists() else []

    if not telemetry_files:
        return {"telemetry": None, "message": "No telemetry data available"}

    # Get most recent file
    latest_file = max(telemetry_files, key=lambda f: f.stat().st_mtime)

    # Read last line
    last_packet = None
    with open(latest_file, 'r') as f:
        lines = f.readlines()
        if lines:
            last_packet = json.loads(lines[-1])

    return {
        "video": latest_file.stem.replace("_telemetry", ""),
        "latest_packet": last_packet,
        "total_packets": len(lines) if lines else 0,
    }


@app.get("/api/telemetry/all")
def get_all_telemetry():
    """Get all telemetry packets (limited to last 100)."""
    telemetry_files = list(TELEMETRY_DIR.glob("*.jsonl")) if TELEMETRY_DIR.exists() else []

    if not telemetry_files:
        return {"telemetry": [], "message": "No telemetry data available"}

    latest_file = max(telemetry_files, key=lambda f: f.stat().st_mtime)

    packets = []
    with open(latest_file, 'r') as f:
        lines = f.readlines()
        # Get last 100 packets
        for line in lines[-100:]:
            try:
                packets.append(json.loads(line))
            except json.JSONDecodeError:
                continue

    return {"telemetry": packets, "total": len(packets)}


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


@app.get("/api/reports")
def get_reports():
    """Get summary reports."""
    report_files = list(REPORTS_DIR.glob("*.json")) if REPORTS_DIR.exists() else []

    if not report_files:
        return {"reports": [], "message": "No reports available"}

    reports = []
    for report_file in report_files:
        with open(report_file, 'r') as f:
            reports.append(json.load(f))

    return {"reports": reports}


if __name__ == "__main__":
    print("=" * 50)
    print("UAV-ASV CV API Server")
    print("=" * 50)
    print(f"Videos: {VIDEOS_DIR}")
    print(f"Raw videos: {RAW_VIDEOS_DIR}")
    print(f"Telemetry: {TELEMETRY_DIR}")
    print(f"Events: {EVENTS_DIR}")
    print("=" * 50)
    print("Starting server at http://localhost:8000")
    uvicorn.run(app, host="0.0.0.0", port=8000)