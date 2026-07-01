# PPE Monitor

Real-time Personal Protective Equipment (PPE) compliance monitoring system powered by computer vision.

![GWC Data](gwc_logo.png)

## Overview

PPE Monitor detects whether workers are wearing required safety equipment (helmets, safety vests, masks, etc.) from video uploads or live camera feeds. It uses YOLOv8 for multi-class PPE detection, ByteTrack for multi-person tracking, and a React dashboard for live monitoring, event history, and annotated video playback.

---

## Features

- Real-time PPE detection using a fine-tuned YOLOv8 model (10 classes)
- Multi-person tracking with ByteTrack
- Temporal smoothing to reduce false positives (5-frame rolling window)
- Zone-aware compliance rules (helmet/vest requirements vary by zone)
- React dashboard with live preview, violation alerts, and trend charts
- Annotated video output with bounding boxes and compliance status
- JSON event logging (live state + historical violations)
- JPEG snapshot capture on violations
- Desktop notifications (Windows) + optional email alerts
- Fully containerized with Docker

---

## Tech Stack

| Layer | Technology |
|---|---|
| Detection | YOLOv8 (Ultralytics) |
| Tracking | ByteTrack (Supervision) |
| Backend API | FastAPI + Uvicorn (Python 3.11) |
| Frontend | React 18 + TypeScript + Vite + Tailwind CSS |
| Charts | Recharts |
| Storage | JSON files + MP4 video |
| Deployment | Docker + docker-compose |

---

## Detected Classes

| Class | Description |
|---|---|
| Hardhat | Helmet detected |
| NO-Hardhat | Missing helmet (violation) |
| Safety Vest | Vest detected |
| NO-Safety Vest | Missing vest (violation) |
| Mask | Face mask detected |
| NO-Mask | Missing mask |
| Person | Worker detected |
| Safety Cone | Safety cone |
| Machinery | Heavy machinery |
| Vehicle | Vehicle in frame |

---

## Project Structure

```
PPE_POC/
├── detector.py                  # Entry point (delegates to engine/)
├── engine/
│   ├── main.py                  # Pipeline orchestrator (video/webcam)
│   ├── detector.py              # YOLOv8 inference wrapper
│   ├── tracker.py               # ByteTrack person tracker
│   ├── ppe_engine.py            # PPE–person association + smoothing
│   ├── visualizer.py            # Frame annotation & HUD rendering
│   ├── event_logger.py          # JSON event persistence (events + live)
│   ├── alerter.py               # Desktop notifications + rate limiting
│   ├── zones.py                 # Zone config loader
│   ├── zones.yaml               # Zone definitions & PPE requirements
│   ├── config.py                # All thresholds, paths, class IDs
│   ├── best.pt                  # Fine-tuned YOLOv8 model weights
│   └── requirements.txt
├── dashboard/
│   ├── server/
│   │   ├── app.py               # FastAPI app (port 3001)
│   │   ├── routes/
│   │   │   ├── detection.py     # /api/upload, /api/start-live, /api/stop
│   │   │   ├── events.py        # /api/events
│   │   │   └── media.py         # /api/preview, /api/video (range streaming)
│   │   ├── process_manager.py   # Subprocess management for engine
│   │   ├── email_service.py     # SMTP violation email alerts
│   │   ├── state.py             # Shared process state
│   │   └── requirements.txt
│   └── client/                  # React 18 + TypeScript frontend
│       ├── src/
│       │   ├── pages/           # Dashboard, LiveDetection, VideoDetection
│       │   ├── components/      # Layout, charts, live feed, UI primitives
│       │   └── hooks/           # useLiveDetection, useVideoDetection
│       └── package.json
├── output/                      # Runtime output (gitignored)
│   ├── events.json              # Violation history
│   ├── live.json                # Current worker compliance state
│   ├── snapshots/               # Violation frame captures
│   └── uploads/                 # Uploaded video files
├── Dockerfile                   # Multi-stage build (React → Python runtime)
├── docker-compose.yml
└── pyproject.toml
```

---

## Getting Started

### Run with Docker (Recommended)

```bash
docker-compose up --build
```

Dashboard: [http://localhost:3001](http://localhost:3001)

### Run Locally

**1. Install Python dependencies**
```bash
pip install -e .
pip install -r engine/requirements.txt
pip install -r dashboard/server/requirements.txt
```

**2. Build the React frontend**
```bash
cd dashboard/client
npm install
npm run build
```

**3. Start the server**
```bash
python dashboard/server/app.py
```

Dashboard: [http://localhost:3001](http://localhost:3001)

---

## Configuration

Key settings in `engine/config.py`:

| Parameter | Default | Description |
|---|---|---|
| CONF_THRESHOLD | 0.15 | YOLO inference confidence |
| IOU_THRESHOLD | 0.45 | NMS IoU threshold |
| PERSON_CONF_MIN | 0.38 | Min confidence to track a person |
| SMOOTH_WINDOW | 5 | Frames for temporal smoothing |
| VIOLATION_THRESHOLD | 0.70 | % of window frames needed to flag violation |
| ALERT_COOLDOWN | 30s | Per-worker alert rate limit |
| FRAME_SKIP | 2 | Process every Nth frame |

### Zones

Edit `engine/zones.yaml` to define areas with different PPE requirements:

```yaml
zones:
  construction:
    name: Construction
    requires: [helmet, vest]
  office:
    name: Office
    requires: []
  warehouse:
    name: Warehouse
    requires: [helmet, vest]
```

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/upload` | Upload video + zone, start detection |
| POST | `/api/start-live` | Start webcam detection |
| POST | `/api/stop` | Stop running process |
| GET | `/api/processing` | Current process state & logs |
| GET | `/api/events` | Violation history |
| GET | `/api/preview` | Latest annotated frame (JPEG) |
| GET | `/api/progress` | Frame progress & violation count |
| GET | `/api/video/{filename}` | Stream annotated video (range requests) |

---

## Email Alerts (Optional)

Set these environment variables (or in `docker-compose.yml`) to enable email notifications on violations:

```env
RECIPIENT_EMAIL=you@example.com
SMTP_USER=sender@example.com
SMTP_PASS=your_smtp_password
```

---

## How It Works

```
Video / Webcam
      ↓
  YOLOv8 Detection  →  10-class PPE detection per frame
      ↓
  ByteTrack          →  Assigns persistent IDs to persons
      ↓
  PPE Engine         →  Associates PPE with each person
                        Applies 5-frame temporal smoothing
                        Evaluates zone requirements
      ↓
  Visualizer         →  Annotates frame (boxes, labels, HUD)
      ↓
  Event Logger       →  Writes events.json + live.json
  Alerter            →  Desktop notification + email
      ↓
  Output MP4 + Snapshots
```

---

## License

Internal use — GWC Data AI
