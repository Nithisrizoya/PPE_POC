import { AlertTriangle, Clock } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { safetyAlerts } from '@/data/staticData';
import type { AlertSeverity, AlertStatus } from '@/types';
import { cn } from '@/lib/utils';

const severityBadge = (s: AlertSeverity) =>
  s === 'High' ? <Badge variant="danger">{s}</Badge> : s === 'Medium' ? <Badge variant="warning">{s}</Badge> : <Badge variant="neutral">{s}</Badge>;

const statusBadge = (s: AlertStatus) =>
  s === 'Resolved' ? <Badge variant="success">{s}</Badge> : s === 'Active' ? <Badge variant="danger">{s}</Badge> : <Badge variant="warning">{s}</Badge>;

export function RecentAlerts() {
  return (
    <Card>
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-red-50"><AlertTriangle className="w-4 h-4 text-red-600" /></div>
          <div><h3 className="text-slate-900 font-semibold text-sm">Recent Safety Alerts</h3><p className="text-slate-400 text-xs">Today's violation log</p></div>
        </div>
        <div className="flex items-center gap-1.5 text-slate-500"><Clock className="w-3 h-3" /><span className="text-xs">Last updated just now</span></div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/60">
              {['Time','Camera','Location','Violation','Severity','Status'].map((h, i) => (
                <th key={h} className={cn('text-left px-5 py-3 text-[10px] font-semibold text-slate-500 uppercase tracking-wider', i === 2 && 'hidden md:table-cell', i === 4 && 'hidden sm:table-cell')}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {safetyAlerts.map((alert, idx) => (
              <tr key={alert.id} className={cn('transition-colors duration-100 hover:bg-slate-50/80', idx === 2 && 'bg-red-50/30')}>
                <td className="px-5 py-3.5 text-xs text-slate-600 font-medium tabular-nums whitespace-nowrap">{alert.time}</td>
                <td className="px-5 py-3.5 text-xs text-slate-700 font-semibold whitespace-nowrap">{alert.camera}</td>
                <td className="px-5 py-3.5 text-xs text-slate-600 hidden md:table-cell whitespace-nowrap">{alert.location}</td>
                <td className="px-5 py-3.5 text-xs text-slate-800 font-medium whitespace-nowrap">{alert.violation}</td>
                <td className="px-5 py-3.5 hidden sm:table-cell">{severityBadge(alert.severity)}</td>
                <td className="px-5 py-3.5">{statusBadge(alert.status)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
