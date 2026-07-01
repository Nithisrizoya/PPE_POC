from collections import defaultdict, deque

import numpy as np
import supervision as sv

from config import (
    CLS_HARDHAT, CLS_NO_HARDHAT, CLS_VEST, CLS_NO_VEST,
    HELMET_ZONE_MAX, VEST_ZONE_MIN, VEST_ZONE_MAX,
    CONTAINMENT_MIN, SMOOTH_WINDOW, VIOLATION_THRESHOLD,
    VIOLATION_CLS_CONF, MIN_HISTORY_FRAMES,
)


def _containment_ratio(inner: np.ndarray, outer: np.ndarray) -> float:
    """Fraction of inner box area that overlaps with outer box."""
    ix1 = max(inner[0], outer[0])
    iy1 = max(inner[1], outer[1])
    ix2 = min(inner[2], outer[2])
    iy2 = min(inner[3], outer[3])
    inter = max(0.0, ix2 - ix1) * max(0.0, iy2 - iy1)
    area  = (inner[2] - inner[0]) * (inner[3] - inner[1])
    return inter / area if area > 0 else 0.0


def _boxes_for_class(
    detections: sv.Detections,
    cls_id: int,
    min_conf: float = 0.0,
) -> np.ndarray:
    mask = detections.class_id == cls_id
    if min_conf > 0.0 and detections.confidence is not None:
        mask = mask & (detections.confidence >= min_conf)
    return detections.xyxy[mask] if mask.any() else np.empty((0, 4))


class PPEEngine:
    """Associates detected PPE with each tracked person and applies temporal
    smoothing to suppress single-frame false positives.

    Accepts an optional zone_reqs dict that specifies which PPE items are
    mandatory in the current zone:
        {"helmet": True, "vest": True, ...}
    Items not required by the zone are never flagged as violations.
    """

    def __init__(self):
        self._helmet_hist: dict[int, deque] = defaultdict(lambda: deque(maxlen=SMOOTH_WINDOW))
        self._vest_hist:   dict[int, deque] = defaultdict(lambda: deque(maxlen=SMOOTH_WINDOW))

    def process_frame(
        self,
        tracked_persons: sv.Detections,
        all_detections: sv.Detections,
        zone_reqs: dict | None = None,
    ) -> dict[int, dict]:
        """Return {tracker_id: {helmet, vest, helmet_violation, vest_violation, box}}."""
        if len(tracked_persons) == 0:
            return {}

        helmet_required = zone_reqs.get("helmet", True) if zone_reqs else True
        vest_required   = zone_reqs.get("vest",   True) if zone_reqs else True

        hardhat_boxes    = _boxes_for_class(all_detections, CLS_HARDHAT)
        no_hardhat_boxes = _boxes_for_class(all_detections, CLS_NO_HARDHAT, min_conf=VIOLATION_CLS_CONF)
        vest_boxes       = _boxes_for_class(all_detections, CLS_VEST)
        no_vest_boxes    = _boxes_for_class(all_detections, CLS_NO_VEST,    min_conf=VIOLATION_CLS_CONF)

        active_ids = list(tracked_persons.tracker_id)
        result: dict[int, dict] = {}

        for i, tid in enumerate(active_ids):
            pbox          = tracked_persons.xyxy[i]
            px1, py1, px2, py2 = pbox
            ph            = py2 - py1

            helmet_zone = (py1, py1 + ph * HELMET_ZONE_MAX)
            vest_zone   = (py1 + ph * VEST_ZONE_MIN, py1 + ph * VEST_ZONE_MAX)

            has_helmet    = self._ppe_in_zone(pbox, hardhat_boxes,    px1, px2, helmet_zone)
            has_no_helmet = self._ppe_in_zone(pbox, no_hardhat_boxes, px1, px2, helmet_zone)
            has_vest      = self._ppe_in_zone(pbox, vest_boxes,       px1, px2, vest_zone)
            has_no_vest   = self._ppe_in_zone(pbox, no_vest_boxes,    px1, px2, vest_zone)

            # Push to history only when the model gave a signal.
            # When both presence and absence are detected simultaneously (model
            # uncertainty), the PRESENCE signal wins — suppresses false positives.
            if has_helmet or has_no_helmet:
                self._helmet_hist[tid].append(has_helmet)   # True = compliant
            if has_vest or has_no_vest:
                self._vest_hist[tid].append(has_vest)       # True = compliant

            result[tid] = {
                "helmet":           has_helmet,
                "vest":             has_vest,
                "helmet_violation": self._is_violation(self._helmet_hist[tid]) if helmet_required else False,
                "vest_violation":   self._is_violation(self._vest_hist[tid])   if vest_required   else False,
                "box":              pbox,
            }

        self._cleanup(active_ids)
        return result

    # ------------------------------------------------------------------
    # Helpers
    # ------------------------------------------------------------------

    def _ppe_in_zone(
        self,
        person_box: np.ndarray,
        ppe_boxes: np.ndarray,
        px1: float,
        px2: float,
        zone_y: tuple[float, float],
    ) -> bool:
        if len(ppe_boxes) == 0:
            return False

        zone_box = np.array([px1, zone_y[0], px2, zone_y[1]])

        for pbox in ppe_boxes:
            cx = (pbox[0] + pbox[2]) / 2
            cy = (pbox[1] + pbox[3]) / 2

            if not (px1 <= cx <= px2):
                continue
            if _containment_ratio(pbox, zone_box) >= CONTAINMENT_MIN:
                return True
            if zone_y[0] <= cy <= zone_y[1]:
                return True

        return False

    def _is_violation(self, history: deque) -> bool:
        if len(history) < MIN_HISTORY_FRAMES:
            return False
        missing_ratio = 1.0 - sum(history) / len(history)
        return missing_ratio >= VIOLATION_THRESHOLD

    def _cleanup(self, active_ids: list[int]):
        stale = set(self._helmet_hist) - set(active_ids)
        for tid in stale:
            del self._helmet_hist[tid]
            del self._vest_hist[tid]
