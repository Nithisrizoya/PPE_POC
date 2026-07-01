import cv2
import numpy as np
import supervision as sv

from config import (
    COLOR_OK, COLOR_VIOLATION, COLOR_TEXT,
    CLS_HARDHAT, CLS_NO_HARDHAT, CLS_VEST, CLS_NO_VEST,
    BOX_THICKNESS, PPE_BOX_THICKNESS, FONT, VIOLATION_CLS_CONF,
)

# ── PPE overlay appearance ──────────────────────────────────────────────────
# Each entry: (class_id, BGR_color, short_label, is_negative_class)
# Bright, distinct colors so each type is immediately identifiable on screen.
_PPE_LAYERS = [
    (CLS_HARDHAT,    ( 50, 230,  60), "Helmet",    False),
    (CLS_NO_HARDHAT, ( 30,  30, 220), "No Helmet", True),
    (CLS_VEST,       (230, 200,  20), "Vest",       False),
    (CLS_NO_VEST,    ( 20, 100, 240), "No Vest",    True),
]

# Minimum confidence to draw an overlay box on the annotated video.
# Positive classes (Helmet, Vest) are drawn at lower threshold so
# evidence of correct PPE is always visible.
# Negative classes (No Helmet, No Vest) use VIOLATION_CLS_CONF — if a
# detection is too uncertain to trigger a violation it should not appear
# on screen either (prevents wires / shadows showing as false alarms).
_DRAW_MIN_POSITIVE = 0.20
_DRAW_MIN_NEGATIVE = VIOLATION_CLS_CONF   # same gate as the logic layer

# Banner font sizes
_S_ID     = 0.52   # "Worker #N" line
_S_STATUS = 0.44   # status / violations line


# ── Public drawing functions ────────────────────────────────────────────────

def draw_ppe_detections(frame: np.ndarray, detections: sv.Detections) -> None:
    """Draw thick, clearly colored boxes for each detected PPE class item.

    Negative classes (No Helmet, No Vest) are only drawn when confidence
    meets the same threshold used by the violation logic — this keeps
    non-PPE objects (wire coils, shadows) from appearing on screen.
    """
    for cls_id, color, label, is_neg in _PPE_LAYERS:
        min_conf = _DRAW_MIN_NEGATIVE if is_neg else _DRAW_MIN_POSITIVE
        mask = detections.class_id == cls_id
        if not mask.any():
            continue
        for i, keep in enumerate(mask):
            if not keep:
                continue
            conf = float(detections.confidence[i])
            if conf < min_conf:
                continue
            x1, y1, x2, y2 = map(int, detections.xyxy[i])

            # Thick colored rectangle
            cv2.rectangle(frame, (x1, y1), (x2, y2), color, PPE_BOX_THICKNESS)

            # Small filled label tag placed BELOW the box
            tag = f"{label} {conf:.2f}"
            (tw, th), _ = cv2.getTextSize(tag, FONT, 0.38, 1)
            ty = y2 + th + 4
            cv2.rectangle(frame, (x1, y2 + 1), (x1 + tw + 6, ty + 2), color, -1)
            cv2.putText(frame, tag, (x1 + 3, ty),
                        FONT, 0.38, COLOR_TEXT, 1, cv2.LINE_AA)


def draw_person(
    frame: np.ndarray,
    box: np.ndarray,
    tracker_id: int,
    status: dict,
) -> None:
    """Thick person bounding box with two-line status banner."""
    x1, y1, x2, y2 = map(int, box)
    hv       = status.get("helmet_violation", False)
    vv       = status.get("vest_violation",   False)
    any_viol = hv or vv
    color    = COLOR_VIOLATION if any_viol else COLOR_OK

    # Thick coloured border
    cv2.rectangle(frame, (x1, y1), (x2, y2), color, BOX_THICKNESS)

    # Filled corner badge showing worker ID + PPE status
    id_line  = f"Worker #{tracker_id}"
    viols    = []
    if hv: viols.append("No Helmet")
    if vv: viols.append("No Vest")
    ppe_line = "  |  ".join(viols) if viols else "Compliant"

    _draw_banner(frame, x1, y1, x2, id_line, ppe_line, color)


def draw_hud(
    frame: np.ndarray,
    frame_idx: int,
    proc_fps: float,
    n_violations: int,
) -> None:
    """Semi-transparent HUD in the top-left corner."""
    overlay = frame.copy()
    cv2.rectangle(overlay, (0, 0), (210, 72), (10, 10, 10), -1)
    cv2.addWeighted(overlay, 0.65, frame, 0.35, 0, frame)

    cv2.putText(frame, f"Frame : {frame_idx}",    (8, 18), FONT, 0.48, COLOR_TEXT, 1, cv2.LINE_AA)
    cv2.putText(frame, f"FPS   : {proc_fps:.1f}", (8, 38), FONT, 0.48, COLOR_TEXT, 1, cv2.LINE_AA)
    vc = COLOR_VIOLATION if n_violations > 0 else (100, 220, 100)
    cv2.putText(frame, f"Alerts: {n_violations}", (8, 58), FONT, 0.48, vc, 1, cv2.LINE_AA)


# ── Private ─────────────────────────────────────────────────────────────────

def _draw_banner(
    frame: np.ndarray,
    x1: int,
    y1: int,
    x2: int,
    line1: str,
    line2: str,
    color: tuple,
    pad: int = 5,
) -> None:
    """Solid filled two-line banner placed just above the bounding box.

    Falls back to rendering inside the top of the box when the person is
    near the upper edge of the frame.
    """
    fh, fw = frame.shape[:2]

    (w1, h1), _ = cv2.getTextSize(line1, FONT, _S_ID,     1)
    (w2, h2), _ = cv2.getTextSize(line2, FONT, _S_STATUS,  1)

    bw = max(w1, w2, x2 - x1) + pad * 2   # at least as wide as the person box
    bh = h1 + h2 + pad * 3

    # Prefer banner above the box; fall back to inside-top if near frame edge
    if y1 >= bh + 4:
        ry1 = y1 - bh - 2
        ry2 = y1 - 1
    else:
        ry1 = y1 + BOX_THICKNESS
        ry2 = y1 + BOX_THICKNESS + bh

    rx1 = max(0, x1)
    rx2 = min(fw - 1, x1 + bw)
    ry1 = max(0, ry1)
    ry2 = min(fh - 1, ry2)

    # Filled background
    cv2.rectangle(frame, (rx1, ry1), (rx2, ry2), color, -1)

    # Line 1 — Worker ID
    cv2.putText(frame, line1,
                (rx1 + pad, ry1 + h1 + pad),
                FONT, _S_ID, COLOR_TEXT, 1, cv2.LINE_AA)

    # Line 2 — PPE status / violation list
    cv2.putText(frame, line2,
                (rx1 + pad, ry1 + h1 + h2 + pad * 2),
                FONT, _S_STATUS, COLOR_TEXT, 1, cv2.LINE_AA)
