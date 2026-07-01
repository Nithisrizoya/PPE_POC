"""
Paths, environment variables, and shared helpers.
"""
import json
import os
from pathlib import Path

# ── Directory layout ────────────────────────────────────────────────────────
HERE          = Path(__file__).parent.resolve()
PROJECT_ROOT  = HERE.parent.parent          # d:\PPE_POC
ENGINE_DIR    = PROJECT_ROOT / "engine"
OUTPUT_DIR    = PROJECT_ROOT / "output"
EVENTS_PATH   = OUTPUT_DIR / "events.json"
LIVE_PATH     = OUTPUT_DIR / "live.json"
SNAPSHOTS_DIR = OUTPUT_DIR / "snapshots"
UPLOADS_DIR   = OUTPUT_DIR / "uploads"
PREVIEW_PATH  = OUTPUT_DIR / "preview_frame.jpg"
PROGRESS_PATH = OUTPUT_DIR / "progress.json"

for _d in (SNAPSHOTS_DIR, UPLOADS_DIR):
    _d.mkdir(parents=True, exist_ok=True)

# ── Environment variables ────────────────────────────────────────────────────
def get_env(key: str, fallback: str = "") -> str:
    if os.environ.get(key):
        return os.environ[key]
    env_file = HERE / ".env"
    try:
        for line in env_file.read_text(encoding="utf-8").splitlines():
            if line.startswith(key + "="):
                return line[len(key) + 1:].strip()
    except Exception:
        pass
    return fallback


DOMO_BASE_URL   = get_env("DOMO_BASE_URL", "https://gwcteq-partner.domo.com/api")
DOMO_API_KEY    = get_env("DOMO_API_KEY")
SMTP_USER       = get_env("SMTP_USER")
SMTP_PASS       = get_env("SMTP_PASS")
RECIPIENT_EMAIL = get_env("RECIPIENT_EMAIL")

ZONE_LABELS = {
    "default":    "Construction Zone",
    "loading":    "Loading Zone",
    "warehouse":  "Warehouse",
    "office":     "Office Area",
    "inspection": "Inspection Bay",
}

ALLOWED_EXTENSIONS = {".mp4", ".avi", ".mov", ".mkv", ".webm"}

# ── Helpers ──────────────────────────────────────────────────────────────────
def read_json(path: Path, fallback):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return fallback
