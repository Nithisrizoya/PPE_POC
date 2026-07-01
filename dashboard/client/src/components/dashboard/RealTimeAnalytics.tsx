import { Activity, Zap } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { MetricRow } from '@/components/ui/MetricRow';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Badge } from '@/components/ui/Badge';

export function RealTimeAnalytics() {
  return (
    <Card className="flex flex-col">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-blue-50"><Activity className="w-4 h-4 text-blue-600" /></div>
          <div>
            <h3 className="text-slate-900 font-semibold text-sm">Real-Time PPE Analytics</h3>
            <p className="text-slate-400 text-xs">Current frame analysis</p>
          </div>
        </div>
        <Badge variant="success"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />Live</Badge>
      </div>
      <div className="px-5 py-4 flex-1">
        <div className="grid grid-cols-2 gap-3 mb-5">
          {[
            { label: 'Persons Detected', value: 12, color: 'bg-blue-500' },
            { label: 'Hard Hats',        value: 10, color: 'bg-emerald-500' },
            { label: 'Safety Helmets',   value: 11, color: 'bg-violet-500' },
            { label: 'Safety Vests',     value:  9, color: 'bg-amber-500' },
          ].map(item => (
            <div key={item.label} className="bg-slate-50 rounded-xl p-3 border border-slate-100">
              <div className="flex items-center gap-1.5 mb-1">
                <span className={`w-2 h-2 rounded-full ${item.color}`} />
                <span className="text-slate-400 text-[10px] font-medium">{item.label}</span>
              </div>
              <p className="text-2xl font-bold text-slate-900 tabular-nums">{item.value}</p>
            </div>
          ))}
        </div>
        <div className="mb-5 p-3 bg-emerald-50 rounded-xl border border-emerald-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-emerald-700 text-xs font-semibold">PPE Compliance</span>
            <span className="text-emerald-700 text-sm font-bold">91%</span>
          </div>
          <ProgressBar value={91} color="green" size="md" />
        </div>
        <div className="space-y-0">
          <MetricRow label="Average Detection Confidence" value="97%" />
          <MetricRow label="Frame Processing Speed"        value="18 FPS" />
          <MetricRow label="Detection Latency"             value="120 ms" />
          <MetricRow label="Alerts Generated Today"        value={<span className="text-red-600 font-bold">13</span>} />
        </div>
      </div>
      <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/60 rounded-b-xl">
        <div className="flex items-center gap-1.5">
          <Zap className="w-3 h-3 text-blue-500" />
          <span className="text-slate-500 text-[10px]">Inference Engine · Processing at optimal performance</span>
        </div>
      </div>
    </Card>
  );
}
