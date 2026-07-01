import { Brain, CheckCircle2, Database, Layers } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { MetricRow } from '@/components/ui/MetricRow';

const CLASSES = [
  { name: 'Person',        count: '21,200 samples' },
  { name: 'Hard Hat',      count: '12,800 samples' },
  { name: 'Safety Helmet', count: '9,600 samples'  },
  { name: 'Safety Vest',   count: '14,400 samples' },
];

export function AITrainingSummary() {
  return (
    <Card className="flex flex-col">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-violet-50"><Brain className="w-4 h-4 text-violet-600" /></div>
          <div>
            <h3 className="text-slate-900 font-semibold text-sm">AI Knowledge Base</h3>
            <p className="text-slate-400 text-xs">GWC Vision-Language Platform</p>
          </div>
        </div>
        <Badge variant="success"><CheckCircle2 className="w-3 h-3" />Updated</Badge>
      </div>
      <div className="px-5 py-4 flex-1">
        <div className="grid grid-cols-2 gap-3 mb-5">
          <div className="bg-violet-50 rounded-xl p-3 border border-violet-100">
            <div className="flex items-center gap-1.5 mb-1"><Database className="w-3.5 h-3.5 text-violet-600" /><span className="text-violet-600 text-[10px] font-semibold uppercase tracking-wide">Training Dataset</span></div>
            <p className="text-xl font-bold text-slate-900 tabular-nums">48,250</p>
            <p className="text-slate-500 text-[10px]">annotated images</p>
          </div>
          <div className="bg-blue-50 rounded-xl p-3 border border-blue-100">
            <div className="flex items-center gap-1.5 mb-1"><Layers className="w-3.5 h-3.5 text-blue-600" /><span className="text-blue-600 text-[10px] font-semibold uppercase tracking-wide">Background</span></div>
            <p className="text-xl font-bold text-slate-900 tabular-nums">12,000</p>
            <p className="text-slate-500 text-[10px]">background samples</p>
          </div>
        </div>
        <div className="space-y-0 mb-4">
          <MetricRow label="Annotation Status"   value={<Badge variant="success">Completed</Badge>} />
          <MetricRow label="Last Pipeline Run"    value="2 Days Ago" />
          <MetricRow label="AI Training Status"   value={<span className="text-emerald-600 font-semibold">Completed Successfully</span>} />
        </div>
        <div className="mb-4">
          <p className="text-slate-500 text-xs font-semibold mb-2">Classes Learned</p>
          <div className="space-y-1.5">
            {CLASSES.map(c => (
              <div key={c.name} className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /><span className="text-slate-700 text-xs font-medium">{c.name}</span></div>
                <span className="text-slate-400 text-[10px]">{c.count}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="p-3 rounded-xl bg-gradient-to-r from-blue-50 to-violet-50 border border-blue-100">
          <div className="flex items-center justify-between mb-1"><span className="text-slate-700 text-xs font-semibold">Vision-Language Knowledge Integration</span></div>
          <div className="flex items-center justify-between"><span className="text-slate-500 text-xs">GWC Vision-Language Platform</span><Badge variant="info">Ready</Badge></div>
        </div>
      </div>
    </Card>
  );
}
