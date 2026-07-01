import { Users, HardHat, Shirt, AlertTriangle } from 'lucide-react';
import type { ViolationEvent } from '@/types';

interface Props { events: ViolationEvent[]; isRunning: boolean; }

export function LiveStatistics({ events, isRunning }: Props) {
  const workers  = new Set(events.map(e => e.worker_id)).size;
  const noHelmet = events.filter(e => e.violations.includes('No Helmet')).length;
  const noVest   = events.filter(e => e.violations.includes('No Vest')).length;
  const total    = events.length;

  const stats = [
    { label: 'Workers Detected', value: workers,  icon: Users,         color: 'text-blue-600',   bg: 'bg-blue-50'    },
    { label: 'No Helmet',        value: noHelmet, icon: HardHat,       color: 'text-red-600',    bg: 'bg-red-50'     },
    { label: 'No Safety Vest',   value: noVest,   icon: Shirt,         color: 'text-orange-600', bg: 'bg-orange-50'  },
    { label: 'Total Violations', value: total,    icon: AlertTriangle, color: 'text-red-700',    bg: 'bg-red-50'     },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {stats.map(s => {
        const Icon = s.icon;
        return (
          <div key={s.label} className="bg-white rounded-xl border border-slate-200 shadow-card p-4 flex items-center gap-3">
            <div className={`p-2.5 rounded-xl ${s.bg}`}><Icon className={`w-4 h-4 ${s.color}`} /></div>
            <div>
              <p className="text-slate-400 text-[10px] font-semibold uppercase tracking-wider">{s.label}</p>
              <p className={`text-xl font-bold tabular-nums ${isRunning || s.value > 0 ? s.color : 'text-slate-300'}`}>{s.value}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
