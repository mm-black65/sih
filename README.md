# 🚁 UAV–ASV Flood Rescue System
### AI-Powered Aerial Surveillance & Autonomous Water Rescue Coordination

An integrated disaster-response system that combines **Unmanned Aerial Vehicles (UAVs), Computer Vision, AI-based risk assessment, and Autonomous Surface Vehicles (ASVs)** to assist search-and-rescue operations during flood emergencies.

The system processes aerial video footage to identify stranded individuals, analyze flood-affected regions, detect potential obstacles, and generate structured information for rescue coordination through an operator dashboard.

Rather than relying entirely on manual visual inspection, the platform aims to transform aerial surveillance into actionable rescue intelligence.

---

## 🌊 Project Overview

During flood emergencies, locating stranded individuals and coordinating rescue teams can be challenging due to inaccessible terrain, limited visibility, and communication delays.

This project addresses these challenges through an integrated UAV-to-ASV rescue architecture:

- **UAV:** Captures aerial footage of flood-affected areas.
- **Computer Vision:** Detects people, vehicles, boats, obstacles, and water regions.
- **AI Risk Assessment:** Analyzes detected individuals and assigns rescue priorities.
- **Operator Dashboard:** Displays video analysis, telemetry, alerts, and mission information.
- **ASV:** Represents the autonomous water-rescue platform responsible for coordinating physical rescue operations.

The current implementation focuses on the computer vision pipeline, dashboard, and simulated communication architecture. Physical UAV and ASV integration is a separate development stage.

## ✨ Key Features

### 1. Computer Vision & Object Detection
- Person detection using YOLOv8.
- Multi-object detection for vehicles, boats, and obstacles.
- Persistent object tracking using ByteTrack.
- Confidence-based detection filtering.
- Annotated video generation for visual analysis.

### 2. Flood Region Analysis
- AI-powered water-region segmentation.
- Flood-affected area identification.
- Grid-based geographical zone analysis.
- Visual identification of potentially navigable and obstructed regions.

### 3. Rescue Intelligence & Risk Assessment
- Identification of individuals requiring assistance.
- CV-derived rescue priority scoring.
- Detection-based event generation.
- Automated alerts for potentially critical situations.

### 4. Visual Analysis & Monitoring
- Pseudo-thermal visualization.
- Night-vision-style visualization mode.
- Processed and annotated video outputs.
- Visual monitoring of flood scenarios.

### 5. UAV–ASV Coordination
- Structured telemetry generation in JSON format.
- Communication architecture for UAV-to-ground-to-ASV coordination.
- Rescue mission information and status monitoring.
- Simulated communication and operational workflows.

### 6. Operator Dashboard
- UAV video monitoring.
- Live-style telemetry visualization.
- Map-based operational interface.
- Rescue alerts and event monitoring.
- Mission controls and ASV operation interface.

---

## 🏗️ System Architecture

The project is divided into two primary software components:

| Component | Responsibility |
|---|---|
| UAV | Aerial footage acquisition |
| CV Pipeline | Detection, tracking, segmentation and risk analysis |
| Python API | Video serving and telemetry communication |
| Operator Dashboard | Visualization, alerts and mission monitoring |
| ASV | Water-rescue coordination and autonomous operation |

### Processing Workflow

```text
       UAV Aerial Footage
               |
               v
     Computer Vision Pipeline
               |
       +-------+-------+
       |       |       |
       v       v       v
    Person  Flood   Obstacle
   Detection Analysis Detection
       |       |       |
       +-------+-------+
               |
               v
       Rescue Risk Analysis
               |
               v
       Telemetry & JSON Data
               |
               v
        Python API Server
               |
               v
       Operator Dashboard
               |
               v
       Rescue Coordination
               |
               v
        ASV Integration
```

---

## 📁 Repository Structure

```text
UAV-ASV-Flood-Rescue-System/
│
├── dashboard/
│   ├── public/
│   │   └── videos/
│   ├── src/
│   ├── package.json
│   └── ...
│
├── uav_asv_cv/
│   ├── api_server.py
│   ├── run_full_pipeline.py
│   └── ...
│
├── requirements.txt
├── README.md
└── ...
```

**Main directories:**

- `dashboard/` – React and Vite-based operator dashboard, including bundled demonstration videos.
- `uav_asv_cv/` – Python computer vision pipeline and API backend.
- `requirements.txt` – Python dependencies for the backend.

---

## ⚙️ Getting Started

Follow these instructions to run the project locally.

### Prerequisites

Install the following before proceeding:

- Python (3.x)
- Node.js and npm
- Git
- A terminal (PowerShell, Command Prompt, or Bash)

### 1. Clone the Repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd UAV-ASV-Flood-Rescue-System
```

Replace `<YOUR_REPOSITORY_URL>` with the repository's Git URL.

### 2. Start the Operator Dashboard

Open your first terminal in the repository root.

Navigate to the dashboard directory:

```bash
cd dashboard
```

Install the required dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL provided by Vite, usually:

```text
http://localhost:5173
```

**Note:** The dashboard includes bundled demonstration videos inside `dashboard/public/videos/`, so you can explore the visual interface without starting the Python backend.

### 3. Start the Python Backend

Open a **second terminal** in the repository root.

Create a virtual environment:

```bash
python -m venv .venv
```

Activate it on Windows PowerShell:

```powershell
.venv\Scripts\Activate.ps1
```

Install the Python dependencies:

```bash
python -m pip install -r requirements.txt
```

Navigate to the backend directory:

```bash
cd uav_asv_cv
```

Start the API server:

```bash
python api_server.py
```

The backend will be available at:

```text
http://localhost:8000
```

Check whether the server is running:

```text
http://localhost:8000/
```

### 4. Run the Full Computer Vision Pipeline (Optional)

To execute the video-processing and analysis pipeline, navigate to `uav_asv_cv/` and run:

```bash
python run_full_pipeline.py
```

This is optional for the normal dashboard demonstration.

### 5. Available Video Endpoints

When the Python API server is running, the following video endpoints are available:

| Endpoint | Description |
|---|---|
| `/api/raw-videos/drone.mp4` | Raw UAV footage |
| `/api/web-videos/drone_analyzed.mp4` | Analyzed UAV footage |

**Important:** Keep both terminals running when testing the dashboard together with the Python backend.

If you only want to explore the dashboard, running the frontend is sufficient.

---

## 🛠️ Technology Stack

| Domain | Technologies |
|---|---|
| Programming | Python, JavaScript |
| Computer Vision | OpenCV |
| Object Detection | YOLOv8 |
| Object Tracking | ByteTrack |
| Frontend | React.js |
| Development Server | Vite |
| Backend | Python API Server |
| Data Exchange | JSON |
| Visualization | Video annotations, maps and telemetry dashboards |

---

## 🚧 Development Status

| Module | Status |
|---|---|
| Person and object detection | Implemented |
| Object tracking | Implemented |
| Flood-region analysis | Implemented |
| Risk assessment pipeline | Implemented |
| Annotated video generation | Implemented |
| Operator dashboard | Implemented |
| Telemetry and event visualization | Implemented |
| Simulated UAV–ASV communication | Implemented |
| Physical hardware integration | In progress |
| Autonomous ASV navigation | In progress |
| Real-world field validation | Pending |

The current platform is a software-focused prototype. Hardware communication, autonomous navigation, and field deployment require further integration and validation.

---

## 🔮 Future Development

- Integration with physical UAV platforms and real-time camera feeds.
- Improved flood segmentation and victim identification models.
- GPS-based victim localization and geographical mapping.
- Real-time communication with physical ASV platforms.
- Autonomous ASV navigation and obstacle avoidance.
- Field testing under realistic flood-rescue conditions.

---

## 🎯 Project Objective

The long-term objective is to develop an integrated aerial and surface rescue platform that can assist emergency response teams in locating stranded individuals, assessing flood conditions, and coordinating water-based rescue operations.

**Turning aerial intelligence into actionable rescue coordination.**

---

*Developed as a UAV–ASV autonomous flood rescue and computer vision project.*