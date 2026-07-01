"""
Violation report: generate body via Domo AI, send via Gmail SMTP.
"""
import smtplib
from datetime import datetime
from email import encoders
from email.mime.base import MIMEBase
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

import httpx

from config import (
    DOMO_API_KEY, DOMO_BASE_URL,
    EVENTS_PATH, LIVE_PATH,
    RECIPIENT_EMAIL, SNAPSHOTS_DIR,
    SMTP_PASS, SMTP_USER,
    ZONE_LABELS, read_json,
)
from state import ProcState, proc as _global_proc


# ── Domo AI ──────────────────────────────────────────────────────────────────
def _domo_ai(payload: dict) -> dict:
    url = f"{DOMO_BASE_URL}/ai/v1/image/text"
    with httpx.Client(timeout=30) as client:
        r = client.post(url, json=payload, headers={
            "X-DOMO-Developer-Token": DOMO_API_KEY,
            "Content-Type": "application/json",
            "Accept": "application/json",
        })
        r.raise_for_status()
        return r.json()


# ── Auto-trigger after a run finishes ────────────────────────────────────────
def auto_send_report(run_start: str):
    events_data = read_json(EVENTS_PATH, {"events": []})
    live_data   = read_json(LIVE_PATH, {})

    run_start_ms = _parse_ts(run_start)
    run_events = [
        e for e in events_data.get("events", [])
        if _parse_ts(e.get("timestamp", "")) >= run_start_ms
    ]
    if not run_events:
        return
    if RECIPIENT_EMAIL:
        send_violation_report(RECIPIENT_EMAIL, run_events, live_data, _global_proc)
        print(f"[REPORT] Sent to {RECIPIENT_EMAIL}")


def _parse_ts(s: str) -> int:
    try:
        from datetime import timezone
        dt = datetime.fromisoformat(s.replace("Z", "+00:00"))
        return int(dt.timestamp() * 1000)
    except Exception:
        return 0


# ── Build and send ────────────────────────────────────────────────────────────
def send_violation_report(to: str, events: list, live: dict, run_proc: ProcState):
    total_workers  = live.get("total_workers_seen", 0)
    violated_ids   = {e["worker_id"] for e in events}
    total_violated = len(violated_ids)
    helmet_viols   = sum(1 for e in events if "No Helmet" in e.get("violations", []))
    vest_viols     = sum(1 for e in events if "No Vest"   in e.get("violations", []))
    zone           = ZONE_LABELS.get(run_proc.zone or "", run_proc.zone or "Inspection Zone")
    inspected_file = run_proc.filename or "—"
    now            = datetime.now().strftime("%d %b %Y, %I:%M %p")

    # Violation table rows
    rows_html = "".join(
        f"""<tr style="border-bottom:1px solid #e2e8f0;">
          <td style="padding:9px 14px;font-size:13px;color:#374151;">{e.get("time","—")}</td>
          <td style="padding:9px 14px;font-size:13px;font-weight:700;color:#1d3f8a;">Worker #{e["worker_id"]}</td>
          <td style="padding:9px 14px;font-size:13px;color:#374151;">{e.get("zone", zone)}</td>
          <td style="padding:9px 14px;">{"".join(
              f'<span style="background:#fee2e2;color:#b91c1c;padding:3px 8px;border-radius:4px;font-size:11px;font-weight:700;margin-right:4px;">{v}</span>'
              for v in e.get("violations", [])
          )}</td>
        </tr>"""
        for e in events
    )

    # Domo AI body
    highlight = "#b91c1c" if total_violated > 0 else "#15803d"
    ai_prompt = f"""You are a senior workplace safety communications specialist writing a formal PPE compliance inspection email to a company Safety Officer.

INSPECTION DATA:
  Date & Time             : {now}
  Inspection Zone         : {zone}
  Video File              : {inspected_file}
  Total Workers Detected  : {total_workers}
  Workers with Violations : {total_violated}
  Fully Compliant Workers : {max(0, total_workers - total_violated)}
  No Helmet Incidents     : {helmet_viols}
  No Safety Vest Incidents: {vest_viols}

INSTRUCTIONS:
- Write exactly 2 paragraphs. No headings, no bullet points.
- Paragraph 1: Inspection complete, mention zone, date, total workers.
- Paragraph 2: Non-compliant count and violations. End with corrective action if violations exist; commend compliance if none.
- Tone: formal, objective, authoritative.
- OUTPUT: Return only 2 <p> tags with inline style — font-family:Georgia,'Times New Roman',serif;font-size:14px;color:#1a2535;line-height:1.8;margin:0 0 16px 0
- Highlight numbers with <strong style="color:{highlight}">
- No other tags, no markdown."""

    generated_body = ""
    try:
        ai = _domo_ai({
            "input":  ai_prompt,
            "model":  "domo.google.gemini-2.5-pro",
            "system": "Return ONLY 2 <p> tags with inline CSS. No markdown.",
        })
        generated_body = (
            ai.get("output") or ai.get("text") or ai.get("response") or
            ai.get("content") or
            ((ai.get("choices") or [{}])[0].get("message", {}).get("content", ""))
        )
    except Exception as e:
        print(f"[REPORT] Domo AI error: {e}")

    if not generated_body.strip():
        w  = "worker was" if total_workers  == 1 else "workers were"
        w2 = "worker was" if total_violated == 1 else "workers were"
        if total_violated == 0:
            p2 = f'All <strong style="color:#15803d;">{total_workers}</strong> detected {w} found fully compliant. No violations were recorded.'
        else:
            p2 = (
                f'<strong style="color:#b91c1c;">{total_violated}</strong> out of {total_workers} {w} found non-compliant — '
                f'<strong>{helmet_viols}</strong> {"instance" if helmet_viols==1 else "instances"} of missing safety helmet and '
                f'<strong>{vest_viols}</strong> {"instance" if vest_viols==1 else "instances"} of missing safety vest recorded. '
                f'Immediate corrective action and PPE compliance retraining are strongly recommended.'
            )
        generated_body = f"""
        <p style="font-family:Georgia,'Times New Roman',serif;font-size:14px;color:#1a2535;line-height:1.8;margin:0 0 16px 0;">
          The PPE Compliance Monitoring System has completed its automated inspection of footage recorded at
          <strong>{zone}</strong> on {now}. A total of <strong>{total_workers}</strong> {w} identified and assessed for PPE compliance.
        </p>
        <p style="font-family:Georgia,'Times New Roman',serif;font-size:14px;color:#1a2535;line-height:1.8;margin:0 0 16px 0;">{p2}</p>"""

    table_section = f"""
    <div style="margin-top:24px;">
      <p style="font-family:Arial,sans-serif;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:#64748b;margin:0 0 10px 0;">Violation Details</p>
      <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e2e8f0;border-radius:6px;overflow:hidden;">
        <thead><tr style="background:#f8fafc;">
          {"".join(f'<th style="padding:9px 14px;text-align:left;font-family:Arial,sans-serif;font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase;border-bottom:1px solid #e2e8f0;">{h}</th>' for h in ("Time","Worker","Zone","Missing PPE"))}
        </tr></thead>
        <tbody>{rows_html}</tbody>
      </table>
    </div>""" if events else """
    <div style="margin-top:20px;padding:14px 18px;background:#f0fdf4;border:1px solid #86efac;border-radius:6px;">
      <p style="font-family:Arial,sans-serif;font-size:13px;font-weight:700;color:#15803d;margin:0;">All workers detected were fully PPE compliant.</p>
    </div>"""

    html = f"""<!DOCTYPE html><html lang="en">
<head><meta charset="UTF-8"><title>PPE Compliance Report</title></head>
<body style="margin:0;padding:0;background:#f2f5f9;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f2f5f9;padding:36px 16px;">
<tr><td align="center">
<table width="620" cellpadding="0" cellspacing="0" style="max-width:620px;width:100%;background:#fff;border-radius:6px;box-shadow:0 2px 14px rgba(0,0,0,.09);">
  <tr><td style="background:#1d3f8a;height:5px;border-radius:6px 6px 0 0;font-size:0;">&nbsp;</td></tr>
  <tr><td style="padding:36px 44px 28px;">
    <p style="font-family:Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#1d3f8a;margin:0 0 4px 0;">PPE Compliance Monitoring System</p>
    <p style="font-family:Arial,sans-serif;font-size:11px;color:#64748b;margin:0 0 28px 0;">{zone} &nbsp;|&nbsp; {now}</p>
    <p style="font-family:Georgia,'Times New Roman',serif;font-size:14px;color:#1a2535;margin:0 0 20px 0;">Dear Safety Officer,</p>
    {generated_body}
    {table_section}
    <p style="font-family:Georgia,'Times New Roman',serif;font-size:14px;color:#1a2535;margin:28px 0 4px 0;">Regards,</p>
    <p style="font-family:Arial,sans-serif;font-size:13px;font-weight:700;color:#1d3f8a;margin:0;">PPE Compliance Monitoring System</p>
    <p style="font-family:Arial,sans-serif;font-size:11px;color:#94a3b8;margin:4px 0 0 0;">Automated Safety Report &nbsp;·&nbsp; {inspected_file}</p>
  </td></tr>
  <tr><td style="border-top:1px solid #e2e8f0;padding:14px 44px;background:#f8fafc;border-radius:0 0 6px 6px;">
    <p style="font-family:Arial,sans-serif;font-size:10px;color:#b0bcc9;margin:0;text-align:center;">This is an automated report. Do not reply to this email.</p>
  </td></tr>
</table></td></tr></table>
</body></html>"""

    subject = (
        f"PPE Alert: {total_violated} Violation{'s' if total_violated>1 else ''} Detected — {zone}"
        if total_violated > 0
        else f"PPE Report: Full Compliance Confirmed — {zone}"
    )
    msg = MIMEMultipart("mixed")
    msg["From"]    = f"PPE Compliance Monitor <{SMTP_USER}>"
    msg["To"]      = to
    msg["Subject"] = subject
    msg.attach(MIMEText(html, "html"))

    for i, e in enumerate(events[:4]):
        snap_name = e.get("snapshot", "")
        snap_path = SNAPSHOTS_DIR / snap_name if snap_name else None
        if snap_path and snap_path.exists():
            with open(snap_path, "rb") as fh:
                part = MIMEBase("application", "octet-stream")
                part.set_payload(fh.read())
                encoders.encode_base64(part)
                part.add_header("Content-Disposition",
                    f'attachment; filename="evidence_worker_{e["worker_id"]}_{i+1}.jpg"')
                msg.attach(part)

    with smtplib.SMTP_SSL("smtp.gmail.com", 465) as srv:
        srv.login(SMTP_USER, SMTP_PASS)
        srv.sendmail(SMTP_USER, to, msg.as_string())
