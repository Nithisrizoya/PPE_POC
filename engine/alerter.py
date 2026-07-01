import platform
import time

from config import ALERT_COOLDOWN


class Alerter:
    """Rate-limited per-worker sound + desktop notification alerts."""

    def __init__(self):
        self._last_alert: dict[int, float] = {}

    def trigger(self, worker_id: int, violations: list[str], zone: str) -> bool:
        """Fire an alert if cooldown has elapsed. Returns True when alert is sent."""
        now = time.time()
        if now - self._last_alert.get(worker_id, 0) < ALERT_COOLDOWN:
            return False

        self._last_alert[worker_id] = now
        message = f"Worker #{worker_id} in {zone}: {', '.join(violations)}"

        self._desktop_notify(worker_id, violations, zone, message)
        self._beep()
        print(f"[ALERT] {message}")
        return True

    # ------------------------------------------------------------------
    # Private helpers
    # ------------------------------------------------------------------

    def _desktop_notify(self, worker_id, violations, zone, message):
        # Try winotify first (reliable on Windows 10/11, no extra backend needed)
        try:
            from winotify import Notification
            toast = Notification(
                app_id="PPE Monitor",
                title="PPE Violation Detected",
                msg=message,
                duration="short",
            )
            toast.show()
            return
        except Exception:
            pass

        # Fallback: plyer (requires win10toast installed separately)
        try:
            from plyer import notification
            notification.notify(
                title="PPE Violation Detected",
                message=message,
                app_name="PPE Monitor",
                timeout=5,
            )
        except Exception:
            pass  # console print in trigger() is always shown

    def _beep(self):
        if platform.system() != "Windows":
            return
        try:
            import winsound
            winsound.Beep(1000, 300)
        except Exception:
            pass
