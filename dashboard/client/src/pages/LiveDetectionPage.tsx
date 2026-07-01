import { useState } from 'react';
import { Play, StopCircle, MapPin, Radio, Shield, AlertCircle, X } from 'lucide-react';
import { CameraFeed }       from '@/components/live/CameraFeed';
import { LiveStatistics }   from '@/components/live/LiveStatistics';
import { DetectionLog }     from '@/components/live/DetectionLog';
import { AlertPanel }       from '@/components/live/AlertPanel';
import { useLiveDetection } from '@/hooks/useLiveDetection';
import { Card }             from '@/components/ui/Card';

const ZONES = [
  { value: 'default',    label: 'Construction Zone' },
  { value: 'loading',    label: 'Loading Zone' },
  { value: 'warehouse',  label: 'Warehouse' },
  { value: 'office',     label: 'Office Area' },
  { value: 'inspection', label: 'Inspection Bay' },
];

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

export function LiveDetectionPage() {
  const [zone,     setZone]     = useState('default');
  const [starting, setStarting] = useState(false);
  const [snapshot, setSnapshot] = useState<string | null>(null);
  const { events, isRunning, error, start, stop } = useLiveDetection();

  const handleStart = async () => {
    setStarting(true);
    await start(zone);
    setStarting(false);
  };

  return (
    <div className="space-y-4">

      {snapshot && <SnapshotModal src={snapshot} onClose={() => setSnapshot(null)} />}

      {/* Control bar */}
      <Card className="px-4 py-3">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 transition-colors ${isRunning ? 'bg-red-500 animate-pulse' : 'bg-slate-300'}`} />
            <span className={`text-sm font-bold tracking-widest ${isRunning ? 'text-red-500' : 'text-slate-400'}`}>
              {isRunning ? 'LIVE' : 'OFFLINE'}
            </span>
          </div>

          <div className="h-4 w-px bg-slate-200" />

          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Zone</span>
            <select value={zone} onChange={e => setZone(e.target.value)} disabled={isRunning}
              className="bg-white border border-slate-200 text-slate-700 text-sm rounded-lg px-3 py-1.5 focus:outline-none focus:border-blue-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all">
              {ZONES.map(z => <option key={z.value} value={z.value}>{z.label}</option>)}
            </select>
          </div>

          <div className="flex-1" />

          {!isRunning ? (
            <button onClick={handleStart} disabled={starting}
              className="flex items-center gap-2 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 disabled:opacity-60 text-white text-sm font-semibold transition-all shadow-sm">
              {starting
                ? <><span className="w-3.5 h-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />Starting…</>
                : <><Play className="w-3.5 h-3.5" />Start Detection</>}
            </button>
          ) : (
            <button onClick={stop}
              className="flex items-center gap-2 px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 active:scale-95 text-white text-sm font-semibold transition-all shadow-sm">
              <StopCircle className="w-3.5 h-3.5" />Stop Detection
            </button>
          )}
        </div>
      </Card>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-red-50 border border-red-200">
          <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
          <p className="text-red-700 text-sm">{error}</p>
        </div>
      )}

      {/* Stats */}
      <LiveStatistics events={events} isRunning={isRunning} />

      {/* Camera + Alerts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2">
          <CameraFeed detectionActive={isRunning} />
        </div>
        <AlertPanel events={events} onViewSnapshot={setSnapshot} />
      </div>

      {/* Detection log */}
      <DetectionLog events={events} onViewSnapshot={setSnapshot} />

      {/* Idle hint */}
      {!isRunning && !error && (
        <Card className="px-4 py-3 border border-blue-200 bg-blue-50/60 flex items-start gap-3">
          <div className="p-1.5 rounded-lg bg-blue-100 flex-shrink-0 mt-0.5">
            <Radio className="w-3.5 h-3.5 text-blue-600" />
          </div>
          <p className="text-blue-700 text-xs leading-relaxed">
            Select a zone then click <strong>Start Detection</strong>. The AI model opens your webcam and runs real-time PPE detection. Violations appear instantly with snapshot evidence.
          </p>
          <div className="p-1.5 rounded-lg bg-blue-100 flex-shrink-0 mt-0.5">
            <Shield className="w-3.5 h-3.5 text-blue-600" />
          </div>
        </Card>
      )}

    </div>
  );
}
