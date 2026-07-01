import { useRef, useState, useEffect } from 'react';
import {
  Upload, Film, Play, StopCircle, CheckCircle, AlertTriangle,
  FileVideo, MapPin, Download, RefreshCw, Users, HardHat, Shirt, X, Eye, AlertCircle,
} from 'lucide-react';
import { Card }              from '@/components/ui/Card';
import { Badge }             from '@/components/ui/Badge';
import { useVideoDetection } from '@/hooks/useVideoDetection';
import type { ViolationEvent } from '@/types';

const ZONES = [
  { value: 'default',    label: 'Construction Zone' },
  { value: 'loading',    label: 'Loading Zone' },
  { value: 'warehouse',  label: 'Warehouse' },
  { value: 'office',     label: 'Office Area' },
  { value: 'inspection', label: 'Inspection Bay' },
];

function fmt(sec: number) {
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

// ── Snapshot lightbox ──────────────────────────────────────────────────────
function SnapshotModal({ src, onClose }: { src: string; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={onClose}>
      <div className="relative max-w-3xl w-full" onClick={e => e.stopPropagation()}>
        <button onClick={onClose}
          className="absolute -top-3 -right-3 z-10 w-7 h-7 rounded-full bg-white shadow-lg flex items-center justify-center text-slate-600 hover:text-red-600 transition-colors">
          <X className="w-4 h-4" />
        </button>
        <img src={src} alt="Violation evidence" className="w-full rounded-xl shadow-2xl border border-slate-200" />
      </div>
    </div>
  );
}

// ── Clean loading card ─────────────────────────────────────────────────────
function ProcessingCard({ filename, elapsed, onCancel }: { filename: string; elapsed: number; onCancel: () => void }) {
  const [progress, setProgress] = useState(0);
  const activeRef = useRef(true);

  useEffect(() => {
    activeRef.current = true;
    const poll = async () => {
      if (!activeRef.current) return;
      try {
        const r = await fetch('/api/progress');
        if (r.ok && activeRef.current) {
          const d = await r.json();
          if (d.pct >= 0) setProgress(Math.min(100, d.pct));
        }
      } catch { /* ignore */ }
      if (activeRef.current) setTimeout(poll, 800);
    };
    poll();
    return () => { activeRef.current = false; };
  }, []);

  return (
    <Card className="p-8 flex flex-col items-center gap-5 text-center">
      {/* Spinner */}
      <div className="relative w-20 h-20 flex-shrink-0">
        <div className="absolute inset-0 rounded-full border-4 border-slate-200" />
        <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-blue-600 animate-spin" />
        <div className="absolute inset-0 flex items-center justify-center">
          <Film className="w-6 h-6 text-blue-500" />
        </div>
      </div>

      <div>
        <p className="text-slate-800 font-bold text-base">Analysing Video</p>
        <p className="text-slate-400 text-sm mt-1 max-w-xs truncate">{filename}</p>
      </div>

      {/* Progress bar */}
      <div className="w-full max-w-sm">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="text-slate-500">
            {progress > 0 ? `${progress}% complete` : 'Initialising model…'}
          </span>
          <span className="text-slate-400 tabular-nums font-mono">{fmt(elapsed)}</span>
        </div>
        <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
          <div className="h-full bg-blue-500 rounded-full transition-all duration-500"
            style={{ width: `${Math.min(100, Math.max(progress, 2))}%` }} />
        </div>
      </div>

      <p className="text-slate-400 text-[11px]">PPE Compliance Analysis in progress…</p>

      <button onClick={onCancel}
        className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-100 hover:bg-red-50 border border-slate-200 hover:border-red-200 text-slate-500 hover:text-red-600 text-xs font-semibold transition-colors">
        <StopCircle className="w-3.5 h-3.5" />Cancel Analysis
      </button>
    </Card>
  );
}

// ── Result stats ────────────────────────────────────────────────────────────
function ResultStats({ events, totalWorkers }: { events: ViolationEvent[]; totalWorkers: number }) {
  const workers  = totalWorkers;
  const noHelmet = events.filter(e => e.violations.includes('No Helmet')).length;
  const noVest   = events.filter(e => e.violations.includes('No Vest')).length;
  const total    = events.length;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {[
        { label: 'Workers Detected', value: workers,  icon: Users,         color: 'text-blue-600',   bg: 'bg-blue-50'   },
        { label: 'No Helmet',        value: noHelmet, icon: HardHat,       color: 'text-red-600',    bg: 'bg-red-50'    },
        { label: 'No Safety Vest',   value: noVest,   icon: Shirt,         color: 'text-orange-600', bg: 'bg-orange-50' },
        { label: 'Total Violations', value: total,    icon: AlertTriangle, color: 'text-red-700',    bg: 'bg-red-50'    },
      ].map(s => {
        const Icon = s.icon;
        return (
          <div key={s.label} className="bg-white rounded-xl border border-slate-200 shadow-card p-4 flex items-center gap-3">
            <div className={`p-2.5 rounded-xl ${s.bg}`}>
              <Icon className={`w-4 h-4 ${s.color}`} />
            </div>
            <div>
              <p className="text-slate-400 text-[10px] font-semibold uppercase tracking-wider">{s.label}</p>
              <p className={`text-xl font-bold tabular-nums ${s.color}`}>{s.value}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────
export function VideoDetectionPage() {
  const inputRef  = useRef<HTMLInputElement>(null);
  const [zone,     setZone]     = useState('default');
  const [file,     setFile]     = useState<File | null>(null);
  const [drag,     setDrag]     = useState(false);
  const [elapsed,  setElapsed]  = useState(0);
  const [starting, setStarting] = useState(false);
  const [snapshot, setSnapshot] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const { proc, events, isProcessing, isDone, uploadError, onStart, reset } = useVideoDetection();
  const [videoError, setVideoError] = useState(false);

  const handleFile = (f: File) => {
    if (f.type.startsWith('video/') || /\.(mp4|avi|mov|mkv|webm)$/i.test(f.name)) setFile(f);
  };

  const startProcessing = async () => {
    if (!file || starting) return;
    setStarting(true);
    setElapsed(0);
    timerRef.current = setInterval(() => setElapsed(p => p + 1), 1000);
    const ok = await onStart(file, zone);
    setStarting(false);
    if (!ok && timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
  };

  const handleReset = () => {
    setFile(null);
    setElapsed(0);
    setStarting(false);
    setSnapshot(null);
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    reset();
  };

  // Stop elapsed timer when done
  useEffect(() => {
    if (isDone && timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
  }, [isDone]);

  // Reset video error state whenever output video changes
  useEffect(() => { setVideoError(false); }, [proc?.outputVideo]);

  return (
    <div className="space-y-4">

      {snapshot && <SnapshotModal src={snapshot} onClose={() => setSnapshot(null)} />}

      {/* ── Upload ──────────────────────────────────────────────────────── */}
      {!isProcessing && !isDone && (
        <Card className="p-5">
          <div className="flex items-center gap-3 mb-5">
            <div className="p-2 rounded-xl bg-blue-50"><Film className="w-4 h-4 text-blue-600" /></div>
            <div>
              <h2 className="text-slate-900 font-bold text-sm">Upload Video for PPE Analysis</h2>
              <p className="text-slate-400 text-xs mt-0.5">MP4 · AVI · MOV · MKV · WEBM · Max 4 GB</p>
            </div>
          </div>

          {uploadError && (
            <div className="flex items-center gap-2 mb-4 px-3 py-2.5 rounded-lg bg-red-50 border border-red-200">
              <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
              <p className="text-red-700 text-xs font-medium">{uploadError}</p>
            </div>
          )}

          <div
            onDragOver={e => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={e => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
            onClick={() => inputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center gap-3 cursor-pointer transition-all
              ${drag ? 'border-blue-400 bg-blue-50' : file ? 'border-emerald-400 bg-emerald-50/50' : 'border-slate-300 bg-slate-50 hover:border-blue-400 hover:bg-blue-50/40'}`}>
            <input ref={inputRef} type="file" accept="video/*,.mp4,.avi,.mov,.mkv,.webm" className="hidden"
              onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
            {file ? (
              <>
                <div className="p-3 rounded-xl bg-emerald-100"><FileVideo className="w-7 h-7 text-emerald-600" /></div>
                <div className="text-center">
                  <p className="text-emerald-800 font-bold text-sm">{file.name}</p>
                  <p className="text-emerald-600 text-xs mt-0.5">{(file.size / 1_048_576).toFixed(1)} MB · Click to change</p>
                </div>
              </>
            ) : (
              <>
                <div className="p-3 rounded-xl bg-slate-200"><Upload className="w-7 h-7 text-slate-500" /></div>
                <div className="text-center">
                  <p className="text-slate-700 font-semibold text-sm">Drop video here or click to browse</p>
                  <p className="text-slate-400 text-xs mt-0.5">MP4 · AVI · MOV · MKV · WEBM</p>
                </div>
              </>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-end gap-3">
            <div className="flex flex-col gap-1 flex-1 min-w-44">
              <label className="flex items-center gap-1 text-slate-500 text-[10px] font-bold uppercase tracking-wider">
                <MapPin className="w-3 h-3" />Zone
              </label>
              <select value={zone} onChange={e => setZone(e.target.value)}
                className="bg-white border border-slate-200 text-slate-700 text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-blue-400 transition-all">
                {ZONES.map(z => <option key={z.value} value={z.value}>{z.label}</option>)}
              </select>
            </div>
            <button onClick={startProcessing} disabled={!file || starting}
              className="flex items-center gap-2 px-5 py-2 rounded-lg font-semibold text-sm text-white bg-blue-600 hover:bg-blue-700 active:scale-95 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed transition-all shadow-sm">
              {starting
                ? <><span className="w-3.5 h-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />Uploading…</>
                : <><Play className="w-3.5 h-3.5" />Run Analysis</>}
            </button>
          </div>
        </Card>
      )}

      {/* ── Loading card ────────────────────────────────────────────────── */}
      {isProcessing && (
        <ProcessingCard
          filename={proc?.filename || file?.name || ''}
          elapsed={elapsed}
          onCancel={handleReset}
        />
      )}

      {/* ── Results ─────────────────────────────────────────────────────── */}
      {isDone && (
        <>
          <div className={`rounded-xl border-l-4 px-4 py-3 flex flex-wrap items-center gap-3 ${events.length > 0 ? 'bg-red-50 border-red-500' : 'bg-emerald-50 border-emerald-500'}`}>
            <div className={`p-2 rounded-lg ${events.length > 0 ? 'bg-red-100' : 'bg-emerald-100'}`}>
              {events.length > 0
                ? <AlertTriangle className="w-4 h-4 text-red-600" />
                : <CheckCircle className="w-4 h-4 text-emerald-600" />}
            </div>
            <div>
              <p className={`font-bold text-sm ${events.length > 0 ? 'text-red-800' : 'text-emerald-800'}`}>
                {events.length > 0
                  ? `${events.length} Violation${events.length > 1 ? 's' : ''} Detected`
                  : 'Full Compliance — No Violations'}
              </p>
              <p className={`text-xs ${events.length > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                {proc?.filename} · {fmt(elapsed)}
              </p>
            </div>
            <div className="ml-auto flex gap-2">
              <button onClick={handleReset}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold transition-colors">
                <RefreshCw className="w-3 h-3" />New Analysis
              </button>
              {proc?.outputVideo && (
                <a href={`/api/video/${proc.outputVideo}`} download={proc.outputVideo}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors">
                  <Download className="w-3 h-3" />Download Video
                </a>
              )}
            </div>
          </div>

          <ResultStats events={events} totalWorkers={proc?.total_workers_seen ?? 0} />

          {proc?.outputVideo && (
            <Card className="overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Film className="w-3.5 h-3.5 text-slate-500" />
                  <h3 className="text-slate-700 font-semibold text-sm">Annotated Output</h3>
                </div>
                {videoError && (
                  <span className="text-[10px] text-amber-600 font-medium">
                    Browser cannot decode this format — download to play
                  </span>
                )}
              </div>
              <div className="relative w-full bg-black" style={{ aspectRatio: '16/9', maxHeight: '480px' }}>
                {!videoError ? (
                  <video key={proc.outputVideo} controls
                    className="w-full h-full"
                    style={{ objectFit: 'contain', display: 'block' }}
                    onError={() => setVideoError(true)}>
                    <source src={`/api/video/${proc.outputVideo}`} type="video/mp4" />
                  </video>
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
                    <div className="p-4 rounded-full bg-slate-800">
                      <Film className="w-7 h-7 text-slate-400" />
                    </div>
                    <p className="text-slate-400 text-sm text-center max-w-xs">
                      This video format cannot play in the browser.<br />
                      Download it and open with VLC or Windows Media Player.
                    </p>
                    <a href={`/api/video/${proc.outputVideo}`} download={proc.outputVideo}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors">
                      <Download className="w-4 h-4" />Download Annotated Video
                    </a>
                  </div>
                )}
              </div>
            </Card>
          )}

          {events.length > 0 && (
            <Card>
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-red-500" />
                  <h3 className="text-slate-700 font-semibold text-sm">Violation Events</h3>
                </div>
                <Badge variant="danger">{events.length} events</Badge>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50">
                    <tr>{['Time', 'Worker', 'Zone', 'Missing PPE', 'Snapshot'].map(h =>
                      <th key={h} className="text-left px-4 py-2.5 text-[10px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                    )}</tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {events.map((e, i) => (
                      <tr key={i} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-4 py-2.5 text-xs text-slate-500 tabular-nums whitespace-nowrap">{e.time}</td>
                        <td className="px-4 py-2.5 text-xs font-bold text-slate-800">Worker #{e.worker_id}</td>
                        <td className="px-4 py-2.5 text-xs text-slate-500">{e.zone}</td>
                        <td className="px-4 py-2.5">
                          <div className="flex flex-wrap gap-1">
                            {e.violations.map(v => <Badge key={v} variant="danger" className="text-[10px]">{v}</Badge>)}
                          </div>
                        </td>
                        <td className="px-4 py-2.5">
                          {e.snapshot ? (
                            <button onClick={() => setSnapshot(`/snapshots/${e.snapshot}`)}
                              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 text-xs font-semibold transition-colors">
                              <Eye className="w-3 h-3" />View
                            </button>
                          ) : <span className="text-slate-300 text-xs">—</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {events.length === 0 && (
            <Card className="p-8 flex flex-col items-center gap-3 text-center">
              <div className="p-4 rounded-full bg-emerald-100"><CheckCircle className="w-8 h-8 text-emerald-500" /></div>
              <p className="text-emerald-800 font-bold">Full PPE Compliance</p>
              <p className="text-slate-400 text-sm max-w-sm">All detected workers were wearing required PPE. No violations recorded.</p>
            </Card>
          )}
        </>
      )}

      {!isProcessing && !isDone && !file && (
        <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/40 p-8 flex flex-col items-center gap-3 text-center">
          <div className="p-3 rounded-xl bg-slate-100"><Film className="w-6 h-6 text-slate-400" /></div>
          <p className="text-slate-500 text-sm font-semibold">No video selected yet</p>
          <p className="text-slate-400 text-xs max-w-xs">Upload a recorded video to run automated PPE compliance analysis.</p>
        </div>
      )}
    </div>
  );
}
