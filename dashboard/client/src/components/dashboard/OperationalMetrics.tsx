import { BarChart3, MapPin, Camera, ClipboardCheck } from 'lucide-react';
import { ProgressBar } from '@/components/ui/ProgressBar';

const METRICS = [
  { label: 'Avg Shift Compliance', value: '95%', pct: 95,  icon: BarChart3,      iconBg: 'bg-blue-50',    iconColor: 'text-blue-600',    barColor: 'blue'   as const, sub: 'Across all active shifts today' },
  { label: 'Zones Monitored',      value: '8',   pct: 100, icon: MapPin,         iconBg: 'bg-emerald-50', iconColor: 'text-emerald-600', barColor: 'green'  as const, sub: 'All 8 zones active' },
  { label: 'Cameras Online',       value: '16',  pct: 100, icon: Camera,         iconBg: 'bg-violet-50',  iconColor: 'text-violet-600',  barColor: 'violet' as const, sub: '16 of 16 cameras online' },
  { label: 'Daily Inspection Score',value: '96%', pct: 96,  icon: ClipboardCheck, iconBg: 'bg-amber-50',   iconColor: 'text-amber-600',   barColor: 'amber'  as const, sub: 'Above 90% target' },
];

export function OperationalMetrics() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {METRICS.map(m => {
        const Icon = m.icon;
        return (
          <div key={m.label} className="bg-white rounded-2xl border border-slate-200 shadow-card p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className={`p-2.5 rounded-xl ${m.iconBg}`}><Icon className={`w-4 h-4 ${m.iconColor}`} /></div>
              <p className="text-slate-600 text-xs font-semibold leading-tight">{m.label}</p>
            </div>
            <p className="text-3xl font-bold text-slate-900 tabular-nums">{m.value}</p>
            <div className="mt-3 space-y-1.5">
              <ProgressBar value={m.pct} color={m.barColor} size="xs" />
              <p className="text-slate-400 text-[10px]">{m.sub}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
