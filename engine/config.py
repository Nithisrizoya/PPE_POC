from pathlib import Path

ENGINE_DIR = Path(__file__).parent        # d:\PPE_POC\engine\
ROOT_DIR   = ENGINE_DIR.parent            # d:\PPE_POC\

# Output paths — always at project root so the API server can find them
OUTPUT_DIR     = ROOT_DIR / "output"
SNAPSHOT_DIR   = ROOT_DIR / "output" / "snapshots"
EVENT_LOG_PATH = ROOT_DIR / "output" / "events.json"
LIVE_LOG_PATH  = ROOT_DIR / "output" / "live.json"

# Engine-local assets
ZONE_CONFIG_PATH = ENGINE_DIR / "zones.yaml"
DEFAULT_ZONE     = "default"

MODEL_PATH = ENGINE_DIR / "best.pt"

# ── Detection thresholds ────────────────────────────────────────────────────
# Run YOLO at a LOW global threshold so helmet/vest boxes are never silently
# dropped at inference time.  High-confidence filtering for persons is done
# inside tracker.py so ghost tracks are still suppressed.
CONF_THRESHOLD  = 0.15   # global inference — keeps all PPE detections
IOU_THRESHOLD   = 0.45
FRAME_SKIP      = 2      # process every Nth frame

# Class IDs (fine-tuned best.pt — 10 classes)
#   0: Hardhat       1: Mask          2: NO-Hardhat
#   3: NO-Mask       4: NO-Safety Vest  5: Person
#   6: Safety Cone   7: Safety Vest   8: machinery  9: vehicle
CLS_HARDHAT    = 0
CLS_NO_HARDHAT = 2
CLS_NO_VEST    = 4
CLS_PERSON     = 5
CLS_VEST       = 7

# Persons must reach this confidence before being handed to ByteTrack.
# Keeps PPE detection sensitive (CONF_THRESHOLD=0.15) while preventing
# low-confidence blobs from spawning ghost person tracks.
PERSON_CONF_MIN = 0.38

# PPE zone ratios — vertical range within person bounding box
HELMET_ZONE_MAX = 0.45   # helmet within top 45% of person height
VEST_ZONE_MIN   = 0.15   # vest starts below 15% of person height
VEST_ZONE_MAX   = 0.85   # vest ends before 85% of person height

# Min fraction of PPE box that must overlap the body zone
CONTAINMENT_MIN = 0.15   # slightly looser — catches partial PPE boxes

# ── ByteTrack ───────────────────────────────────────────────────────────────
TRACK_ACTIVATION_THRESHOLD = 0.40   # new track only on high-conf detection
LOST_TRACK_BUFFER          = 60     # keep track alive ~2.4 s at 25 fps
MINIMUM_MATCHING_THRESHOLD = 0.70   # lenient re-association reduces ID switches
TRACKER_FPS                = 25

# ── Temporal smoothing ──────────────────────────────────────────────────────
# "Raise violation only if 3-4 frames show missing PPE"
SMOOTH_WINDOW       = 5    # rolling history (processed frames)
MIN_HISTORY_FRAMES  = 4    # don't flag until at least 4 frames observed
VIOLATION_THRESHOLD = 0.70 # 70% of window = 3-4 frames must show missing

# Minimum confidence for NO-Hardhat / NO-Safety-Vest boxes to be treated
# as a violation signal.  Raised to 0.58 so wire coils, shadows, and other
# non-PPE objects that score ≤ 0.55 never pollute the temporal history.
# Real missing-PPE detections on people reliably score 0.60+.
VIOLATION_CLS_CONF = 0.58

# Alert cooldown — seconds between alerts per worker
ALERT_COOLDOWN = 30

# Live JSON flush interval (processed frames)
LIVE_UPDATE_INTERVAL = 5

# ── Visualisation ───────────────────────────────────────────────────────────
COLOR_OK        = (34, 197, 94)    # green (BGR)
COLOR_VIOLATION = (30,  30, 210)   # red   (BGR)
COLOR_TEXT      = (255, 255, 255)  # white

BOX_THICKNESS     = 3   # person bounding box
PPE_BOX_THICKNESS = 2   # helmet / vest overlay boxes

FONT       = 0     # cv2.FONT_HERSHEY_SIMPLEX
FONT_SCALE = 0.52
