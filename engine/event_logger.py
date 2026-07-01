import json
import os
import uuid
from datetime import date, datetime
from pathlib import Path
from threading import Lock


class EventLogger:
    """Persists violation events and live worker status to local JSON files.

    Two files are maintained:
      events.json  – append-only violation log (historical)
      live.json    – current-session worker status (overwritten each update)
    """

    def __init__(self, events_path: Path, live_path: Path):
        self._events_path  = events_path
        self._live_path    = live_path
        self._lock         = Lock()
        self._seen_workers: set = set()   # all unique tracker IDs this session
        events_path.parent.mkdir(parents=True, exist_ok=True)
        if not events_path.exists():
            self._atomic_write(events_path, {"events": []})

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def log_violation(
        self,
        worker_id: int,
        zone: str,
        violations: list[str],
        snapshot_filename: str | None,
    ) -> None:
        now = datetime.now()
        event = {
            "id":        uuid.uuid4().hex[:8],
            "timestamp": now.isoformat(timespec="seconds"),
            "date":      now.date().isoformat(),
            "time":      now.strftime("%H:%M:%S"),
            "worker_id": int(worker_id),
            "zone":      zone,
            "violations": violations,
            "snapshot":  snapshot_filename,
        }
        with self._lock:
            data = self._read_json(self._events_path, {"events": []})
            data["events"].append(event)
            self._atomic_write(self._events_path, data)

    def update_live(self, status: dict[int, dict], zone: str) -> None:
        """Overwrite live.json with current worker states."""
        # Accumulate all tracker IDs ever seen this session
        self._seen_workers.update(int(wid) for wid in status.keys())

        workers: dict[str, dict] = {}
        for wid, s in status.items():
            hv = bool(s.get("helmet_violation"))
            vv = bool(s.get("vest_violation"))
            workers[str(wid)] = {
                "worker_id":        int(wid),
                "helmet_ok":        not hv,
                "vest_ok":          not vv,
                "helmet_violation": hv,
                "vest_violation":   vv,
                "zone":             zone,
                "status":           "violation" if (hv or vv) else "compliant",
                "violations":       (["No Helmet"] if hv else []) + (["No Vest"] if vv else []),
            }

        total    = len(workers)
        n_viol   = sum(1 for w in workers.values() if w["status"] == "violation")
        h_ok     = sum(1 for w in workers.values() if w["helmet_ok"])
        v_ok     = sum(1 for w in workers.values() if w["vest_ok"])

        live = {
            "session_active":     True,
            "last_updated":       datetime.now().isoformat(timespec="seconds"),
            "date":               date.today().isoformat(),
            "zone":               zone,
            "total_workers_seen": len(self._seen_workers),   # all unique IDs this session
            "workers":            workers,
            "stats": {
                "total_workers":          total,
                "active_violations":      n_viol,
                "helmet_compliance_pct":  round(h_ok / total * 100) if total else 100,
                "vest_compliance_pct":    round(v_ok / total * 100) if total else 100,
            },
        }
        with self._lock:
            self._atomic_write(self._live_path, live)

    def close_session(self) -> None:
        """Mark session inactive when the pipeline stops, preserving final counts."""
        if not self._live_path.exists():
            return
        try:
            with self._lock:
                data = self._read_json(self._live_path, {})
                data["session_active"]     = False
                data["workers"]            = {}
                data["total_workers_seen"] = len(self._seen_workers)
                self._atomic_write(self._live_path, data)
        except Exception:
            pass

    # ------------------------------------------------------------------
    # Private helpers
    # ------------------------------------------------------------------

    @staticmethod
    def _read_json(path: Path, default):
        try:
            with open(path, "r", encoding="utf-8") as fh:
                return json.load(fh)
        except Exception:
            return default

    @staticmethod
    def _atomic_write(path: Path, data: dict) -> None:
        """Write JSON to a temp file then rename for atomicity."""
        tmp = path.with_suffix(".tmp")
        with open(tmp, "w", encoding="utf-8") as fh:
            json.dump(data, fh, indent=2)
        os.replace(tmp, path)
