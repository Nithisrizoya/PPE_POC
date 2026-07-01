import argparse
import sys
import time
from datetime import datetime
from pathlib import Path

import cv2

from config import (
    OUTPUT_DIR, SNAPSHOT_DIR, FRAME_SKIP,
    EVENT_LOG_PATH, LIVE_LOG_PATH,
    DEFAULT_ZONE, LIVE_UPDATE_INTERVAL,
)

PREVIEW_PATH = OUTPUT_DIR / "preview_frame.jpg"
PROGRESS_PATH = OUTPUT_DIR / "progress.json"
from detector import PPEDetector
from tracker import PPETracker
from ppe_engine import PPEEngine
from visualizer import draw_ppe_detections, draw_person, draw_hud
from alerter import Alerter
from event_logger import EventLogger
from zones import load_zones, get_zone_requirements


def process_video(
    video_path: str,
    zone_key: str = DEFAULT_ZONE,
    show_preview: bool = True,
    save_output: bool = True,
) -> None:
    # Support live camera: pass "0" (or any integer string) for webcam
    is_camera = video_path.strip().lstrip("-").isdigit()
    if is_camera:
        cam_index = int(video_path.strip())
        cap = cv2.VideoCapture(cam_index)
        if not cap.isOpened():
            print(f"[ERROR] Cannot open camera index {cam_index}")
            sys.exit(1)
    else:
        path = Path(video_path)
        if not path.exists():
            print(f"[ERROR] File not found: {video_path}")
            sys.exit(1)
        cap = cv2.VideoCapture(str(path))
        if not cap.isOpened():
            print(f"[ERROR] Cannot open video: {video_path}")
            sys.exit(1)

    fps_src      = cap.get(cv2.CAP_PROP_FPS) or 25.0
    width        = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height       = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    total_frames = 0 if is_camera else int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

    print(f"Source : {video_path}")
    print(f"Size   : {width}×{height}  |  FPS: {fps_src:.1f}  |  Frames: {total_frames}")

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    SNAPSHOT_DIR.mkdir(parents=True, exist_ok=True)

    # Reset progress immediately so the UI never shows stale data from a previous run
    import json as _json
    try:
        with open(str(PROGRESS_PATH), "w") as _f:
            _json.dump({"pct": 0, "frame": 0, "violations": 0}, _f)
    except Exception:
        pass

    # Zone setup
    zones     = load_zones()
    zone_reqs = get_zone_requirements(zones, zone_key)
    zone_name = zone_reqs["name"]
    print(f"Zone   : {zone_name}  |  Helmet: {zone_reqs['helmet']}  |  Vest: {zone_reqs['vest']}")

    # Output video writer.
    # Priority order:
    #   avc1 + CAP_FFMPEG  → opencv-python's bundled libx264 (no system install needed, Chrome ✓)
    #   avc1 + CAP_ANY     → Windows VfW/MSMF H.264 (needs system codec)
    #   mp4v + CAP_FFMPEG  → MPEG-4 Part 2 via bundled ffmpeg (download-only — Chrome won't inline)
    #   mp4v + CAP_ANY     → last resort (download-only)
    # We validate each option by writing 2 blank test frames and checking the file size > 0.
    writer   = None
    out_path = ""
    _chosen_codec = ""
    if save_output:
        import numpy as _np
        out_fps  = max(1.0, fps_src / FRAME_SKIP)
        out_path = str(OUTPUT_DIR / f"{path.stem}_annotated.mp4")

        _CODEC_BACKENDS = [
            ("avc1", cv2.CAP_FFMPEG),
            ("avc1", cv2.CAP_ANY),
            ("mp4v", cv2.CAP_FFMPEG),
            ("mp4v", cv2.CAP_ANY),
        ]
        for fourcc_str, backend in _CODEC_BACKENDS:
            fourcc = cv2.VideoWriter_fourcc(*fourcc_str)
            _w = cv2.VideoWriter(out_path, backend, fourcc, out_fps, (width, height))
            if not _w.isOpened():
                _w.release()
                continue
            _blank = _np.zeros((height, width, 3), dtype=_np.uint8)
            _w.write(_blank)
            _w.write(_blank)
            _w.release()
            _sz = Path(out_path).stat().st_size if Path(out_path).exists() else 0
            if _sz < 512:
                try:
                    Path(out_path).unlink()
                except Exception:
                    pass
                continue
            writer = cv2.VideoWriter(out_path, backend, fourcc, out_fps, (width, height))
            if writer.isOpened():
                _bname = {cv2.CAP_FFMPEG: "ffmpeg", cv2.CAP_ANY: "auto"}.get(backend, str(backend))
                _chosen_codec = fourcc_str
                print(f"Output : {out_path}  [codec: {fourcc_str}/{_bname}  fps: {out_fps:.1f}]")
                break
            writer.release()
            writer = None

        if writer is None:
            print("[WARN] Could not open VideoWriter — output video skipped")

    # Pipeline components
    detector  = PPEDetector()
    tracker   = PPETracker()
    engine    = PPEEngine()
    alerter   = Alerter()
    event_log = EventLogger(EVENT_LOG_PATH, LIVE_LOG_PATH)

    frame_idx        = 0
    processed        = 0
    total_violations = 0
    t0               = time.perf_counter()

    # Per-worker: violations already logged (reset when worker goes compliant)
    logged_violations: dict[int, set] = {}

    if show_preview:
        print("Preview active — press Q or ESC to quit early\n")

    try:
        while True:
            ret, frame = cap.read()
            if not ret:
                break

            frame_idx += 1
            if frame_idx % FRAME_SKIP != 0:
                continue

            processed += 1

            # ── 1. Detect ──────────────────────────────────────────────
            detections = detector.detect(frame)

            # ── 2. Track ───────────────────────────────────────────────
            tracked = tracker.update(detections)

            # ── 3. PPE association + temporal smoothing (zone-aware) ───
            status = engine.process_frame(tracked, detections, zone_reqs)

            # ── 4. Draw all annotations first ─────────────────────────
            draw_ppe_detections(frame, detections)
            for tid, s in status.items():
                draw_person(frame, s["box"], tid, s)

            elapsed  = time.perf_counter() - t0
            proc_fps = processed / elapsed if elapsed > 0 else 0.0
            draw_hud(frame, frame_idx, proc_fps, total_violations)

            # ── 5. Rule engine: snapshot (annotated), log, alert ───────
            frame_violations = 0
            for tid, s in status.items():
                violations: list[str] = []
                if s.get("helmet_violation"):
                    violations.append("No Helmet")
                if s.get("vest_violation"):
                    violations.append("No Vest")

                if violations:
                    frame_violations += 1
                    prev_logged = logged_violations.get(tid, set())
                    new_viols   = set(violations) - prev_logged

                    if new_viols:
                        # Save annotated frame as evidence (boxes already drawn)
                        ts_str        = datetime.now().strftime("%Y%m%d_%H%M%S")
                        snap_filename = f"worker_{tid}_{ts_str}.jpg"
                        cv2.imwrite(str(SNAPSHOT_DIR / snap_filename), frame)

                        event_log.log_violation(
                            worker_id=tid,
                            zone=zone_name,
                            violations=violations,
                            snapshot_filename=snap_filename,
                        )
                        alerter.trigger(tid, violations, zone_name)
                        logged_violations[tid] = prev_logged | new_viols
                else:
                    logged_violations.pop(tid, None)

            if frame_violations:
                total_violations += frame_violations

            # ── 6. Flush live status periodically ─────────────────────
            if processed % LIVE_UPDATE_INTERVAL == 0:
                event_log.update_live(status, zone_name)

            # ── 7. Write preview frame for browser streaming ───────────
            if processed % 3 == 0:
                cv2.imwrite(str(PREVIEW_PATH), frame)
                pct = min(99, round(frame_idx / total_frames * 100)) if total_frames > 0 else -1
                try:
                    with open(str(PROGRESS_PATH), "w") as _f:
                        _json.dump({"pct": pct, "frame": frame_idx, "violations": total_violations}, _f)
                except Exception:
                    pass

            if writer:
                writer.write(frame)

            if show_preview:
                cv2.imshow("PPE Monitor", frame)
                key = cv2.waitKey(1) & 0xFF
                if key in (ord("q"), 27):
                    print("Quit early.")
                    break

            if processed % 100 == 0:
                if total_frames > 0:
                    pct = frame_idx / total_frames * 100
                    print(f"  {pct:5.1f}%  frame {frame_idx}/{total_frames}  |  violations: {total_violations}")
                else:
                    print(f"  frame {frame_idx}  |  violations: {total_violations}")

    finally:
        cap.release()
        if writer:
            writer.release()
        cv2.destroyAllWindows()
        event_log.update_live({}, zone_name)
        event_log.close_session()
        # Mark progress as 100% so the bar completes before results appear
        try:
            with open(str(PROGRESS_PATH), "w") as _f:
                _json.dump({"pct": 100, "frame": total_frames or frame_idx, "violations": total_violations}, _f)
        except Exception:
            pass
        # Remove live preview so browser shows "done" state
        try:
            if PREVIEW_PATH.exists():
                PREVIEW_PATH.unlink()
        except Exception:
            pass

    elapsed = time.perf_counter() - t0
    print(f"\n{'─' * 52}")
    print(f"Processed : {processed} frames in {elapsed:.1f}s  ({processed / elapsed:.1f} fps)")
    print(f"Violations: {total_violations} person-frames flagged")

    # ── Optional: system ffmpeg faststart pass ───────────────────────────────
    # If we encoded with H.264 (avc1) via opencv's bundled ffmpeg, the video is already
    # playable in Chrome — the server handles range requests so moov-at-end is fine.
    # If we fell back to mp4v (MPEG-4 Part 2), try a system ffmpeg re-encode so the file
    # becomes H.264 + faststart.  If ffmpeg is not installed, the download button still works.
    if out_path and Path(out_path).exists():
        import shutil as _shutil, subprocess as _sp
        _ffmpeg = _shutil.which("ffmpeg")
        if _chosen_codec != "avc1" and _ffmpeg:
            _tmp = out_path.replace(".mp4", "_h264.mp4")
            _r = _sp.run(
                [_ffmpeg, "-y", "-i", out_path,
                 "-c:v", "libx264", "-preset", "fast", "-crf", "23",
                 "-movflags", "+faststart",
                 _tmp],
                capture_output=True,
            )
            if _r.returncode == 0 and Path(_tmp).exists() and Path(_tmp).stat().st_size > 1000:
                Path(_tmp).replace(Path(out_path))
                print(f"Re-encoded : H.264 + faststart via system ffmpeg")
            else:
                try:
                    Path(_tmp).unlink()
                except Exception:
                    pass
                print("[WARN] ffmpeg re-encode failed — video is download-only in Chrome")
        elif _chosen_codec != "avc1" and not _ffmpeg:
            print("[WARN] Encoded as mp4v — Chrome cannot play this inline. Install ffmpeg to fix.")
        elif _chosen_codec == "avc1" and _ffmpeg:
            # Already H.264 — just do a cheap faststart repack (no re-encode)
            _tmp = out_path.replace(".mp4", "_fs.mp4")
            _r = _sp.run(
                [_ffmpeg, "-y", "-i", out_path,
                 "-c", "copy", "-movflags", "+faststart", _tmp],
                capture_output=True,
            )
            if _r.returncode == 0 and Path(_tmp).exists() and Path(_tmp).stat().st_size > 1000:
                Path(_tmp).replace(Path(out_path))
                print(f"Repacked   : faststart applied via system ffmpeg")

    if out_path:
        print(f"Video out : {out_path}")
    print(f"Snapshots : {SNAPSHOT_DIR}")
    print(f"Events    : {EVENT_LOG_PATH}")


def main():
    ap = argparse.ArgumentParser(
        description="PPE Compliance Monitor — Helmet & Vest detection",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  python main.py video.mp4
  python main.py video.mp4 --zone loading
  python main.py video.mp4 --no-preview --no-save
""",
    )
    ap.add_argument("video", help="Path to input video file (.mp4, .avi, etc.)")
    ap.add_argument("--zone", default=DEFAULT_ZONE,
                    help=f"Zone key from zones.yaml (default: {DEFAULT_ZONE})")
    ap.add_argument("--no-preview", action="store_true", help="Disable real-time preview window")
    ap.add_argument("--no-save",    action="store_true", help="Skip saving annotated output video")
    args = ap.parse_args()

    process_video(
        video_path=args.video,
        zone_key=args.zone,
        show_preview=not args.no_preview,
        save_output=not args.no_save,
    )


if __name__ == "__main__":
    main()
