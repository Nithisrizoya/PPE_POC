# ──────────────────────────────────────────────────────────────────────────────
# PPE Compliance AI Monitor
# Single-container: React (built) + FastAPI on port 3001
#
# Build:  docker build -t ppe-monitor .
# Run:    docker compose up          (see docker-compose.yml)
# ──────────────────────────────────────────────────────────────────────────────


# ═══════════════════════════════════════════════════════════════════════════════
# Stage 1 — Build React frontend
# ═══════════════════════════════════════════════════════════════════════════════
FROM node:20-alpine AS frontend-build

WORKDIR /build

# Install all deps first (devDependencies needed for TypeScript + Vite build)
COPY dashboard/client/package*.json ./
RUN npm ci

# Copy source and public assets (includes gwc_logo.png in public/)
COPY dashboard/client/ ./

# tsc type-check → Vite bundle → /build/dist/
RUN npm run build


# ═══════════════════════════════════════════════════════════════════════════════
# Stage 2 — Python runtime
# ═══════════════════════════════════════════════════════════════════════════════
FROM python:3.11-slim AS runtime

# ── System libraries ──────────────────────────────────────────────────────────
# libgl1, libglib2.0-0   : OpenCV runtime
# libgomp1               : PyTorch OpenMP threading
# libsm6, libxext6       : OpenCV video codec I/O
# ffmpeg                 : H.264 re-encode + moov faststart for browser playback
RUN apt-get update && apt-get install -y --no-install-recommends \
    libgl1 \
    libglib2.0-0 \
    libgomp1 \
    libsm6 \
    libxext6 \
    ffmpeg \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# ── Python dependencies ───────────────────────────────────────────────────────
# Install CPU-only PyTorch BEFORE ultralytics so pip uses it instead of the
# 2.5 GB CUDA wheel.  Saves ~1.5 GB in the final image.
RUN pip install --no-cache-dir \
    torch==2.3.1+cpu \
    torchvision==0.18.1+cpu \
    --index-url https://download.pytorch.org/whl/cpu

# Engine: ultralytics, supervision, opencv-python, numpy, pyyaml, plyer
# winotify has a sys_platform marker so pip skips it on Linux
COPY engine/requirements.txt /tmp/engine-req.txt
RUN pip install --no-cache-dir -r /tmp/engine-req.txt

# Dashboard server: fastapi, uvicorn, python-multipart, httpx
COPY dashboard/server/requirements.txt /tmp/server-req.txt
RUN pip install --no-cache-dir -r /tmp/server-req.txt

# ── Application source ────────────────────────────────────────────────────────
# Detection engine (includes best.pt model, yolov8n.pt, zones.yaml)
COPY engine/ /app/engine/

# FastAPI server
COPY dashboard/server/ /app/dashboard/server/

# React production bundle (from Stage 1) — FastAPI serves this at /
COPY --from=frontend-build /build/dist /app/dashboard/client/dist/

# ── Runtime directories ───────────────────────────────────────────────────────
# Mount a named Docker volume at /app/output to persist annotated videos,
# violation snapshots, and event logs across container restarts.
RUN mkdir -p /app/output/snapshots /app/output/uploads

# ── Environment ───────────────────────────────────────────────────────────────
ENV PORT=3001
# Flush Python output immediately so logs appear in `docker logs`
ENV PYTHONUNBUFFERED=1

EXPOSE 3001

WORKDIR /app/dashboard/server
CMD ["python", "app.py"]
