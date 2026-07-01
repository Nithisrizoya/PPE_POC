import { Activity, Clock, User, Eye } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import type { ViolationEvent } from '@/types';

interface Props {
  events: ViolationEvent[];
  onViewSnapshot?: (src: string) => void;
}

const VIOLATION_COLORS: Record<string, string> = {
  'No Helmet':  'danger',
  'No Vest':    'warning',
  'No Gloves':  'warning',
  'No Goggles': 'warning',
  'No Boots':   'neutral',
  'No Mask':    'neutral',
};

export function DetectionLog({ events, onViewSnapshot }: Props) {
  const sorted = [...events]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 20);

  return (
    <Card className="flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-blue-50">
            <Activity className="w-3.5 h-3.5 text-blue-600" />
          </div>
          <div>
            <h3 className="text-slate-700 font-semibold text-sm">Live Detection Log</h3>
            <p className="text-slate-400 text-[10px]">Real-time violation events</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-emerald-50 border border-emerald-200">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-emerald-700 text-[10px] font-semibold">Live</span>
        </div>
      </div>

      {/* Rows */}
      <div className="flex-1 overflow-y-auto max-h-72 divide-y divide-slate-100">
        {sorted.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 gap-2">
            <div className="p-3 rounded-full bg-slate-100">
              <Activity className="w-5 h-5 text-slate-400" />
            </div>
            <p className="text-slate-500 text-sm font-medium">No events yet</p>
            <p className="text-slate-400 text-xs">Start detection to see live events</p>
          </div>
        ) : (
          sorted.map((e, i) => (
            <div key={`${e.id}-${i}`} className="flex items-start gap-3 px-4 py-3 hover:bg-slate-50 transition-colors">
              {/* Worker icon */}
              <div className="flex-shrink-0 mt-0.5 flex items-center justify-center w-7 h-7 rounded-full bg-slate-100">
                <User className="w-3.5 h-3.5 text-slate-500" />
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                {/* Row 1: name + time */}
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-slate-800 text-xs font-semibold">Worker #{e.worker_id}</span>
                  <div className="flex items-center gap-1 text-slate-400 flex-shrink-0">
                    <Clock className="w-2.5 h-2.5" />
                    <span className="text-[10px] tabular-nums">{e.time}</span>
                  </div>
                </div>
                {/* Row 2: badges */}
                <div className="flex flex-wrap gap-1 mb-1.5">
                  {e.violations.map(v => (
                    <Badge key={v}
                      variant={(VIOLATION_COLORS[v] as 'danger' | 'warning' | 'neutral') || 'neutral'}
                      className="text-[10px] px-1.5 py-0.5">
                      {v}
                    </Badge>
                  ))}
                </div>
                {/* Row 3: zone + view */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400 text-[10px]">Zone: {e.zone}</span>
                  {e.snapshot && onViewSnapshot && (
                    <button
                      onClick={() => onViewSnapshot(`/snapshots/${e.snapshot}`)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 text-[10px] font-semibold transition-colors">
                      <Eye className="w-2.5 h-2.5" />View
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-2 border-t border-slate-100 flex items-center justify-between">
        <span className="text-slate-400 text-[10px]">{sorted.length} event{sorted.length !== 1 ? 's' : ''} shown</span>
        <span className="text-slate-400 text-[10px]">{events.length} total detected</span>
      </div>
    </Card>
  );
}
