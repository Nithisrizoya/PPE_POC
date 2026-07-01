import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { AlertTriangle } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { violationData } from '@/data/staticData';

interface CTP { active?: boolean; payload?: Array<{ name: string; value: number; payload: { color: string } }>; }
function ChartTooltip({ active, payload }: CTP) {
  if (!active || !payload?.length) return null;
  const total = violationData.reduce((s, d) => s + d.value, 0);
  const pct   = ((payload[0].value / total) * 100).toFixed(1);
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-card-md p-3 text-xs">
      <p className="font-semibold text-slate-900 mb-1">{payload[0].name}</p>
      <p className="text-slate-500">Count: <span className="font-bold text-slate-900">{payload[0].value}</span></p>
      <p className="text-slate-500">Share: <span className="font-bold text-slate-900">{pct}%</span></p>
    </div>
  );
}

interface LP { cx: number; cy: number; midAngle: number; innerRadius: number; outerRadius: number; percent: number; }
function PieLabel({ cx, cy, midAngle, innerRadius, outerRadius, percent }: LP) {
  if (percent < 0.08) return null;
  const r = innerRadius + (outerRadius - innerRadius) * 0.55;
  const x = cx + r * Math.cos(-(midAngle * Math.PI) / 180);
  const y = cy + r * Math.sin(-(midAngle * Math.PI) / 180);
  return <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={10} fontWeight={700}>{`${(percent * 100).toFixed(0)}%`}</text>;
}

export function ViolationPieChart() {
  const total = violationData.reduce((s, d) => s + d.value, 0);
  return (
    <Card className="p-5 flex flex-col">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-slate-900 font-semibold text-sm">Violation Types</h3>
          <p className="text-slate-400 text-xs mt-0.5">Distribution analysis</p>
        </div>
        <div className="flex items-center gap-1.5 bg-red-50 border border-red-100 px-2.5 py-1 rounded-lg">
          <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
          <span className="text-xs font-semibold text-red-700">{total} Total</span>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={200}>
        <PieChart>
          <Pie data={violationData} cx="50%" cy="50%" innerRadius={52} outerRadius={88} paddingAngle={2.5} dataKey="value" labelLine={false} label={PieLabel}>
            {violationData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
          </Pie>
          <Tooltip content={<ChartTooltip />} />
        </PieChart>
      </ResponsiveContainer>
      <div className="mt-1 space-y-1.5">
        {violationData.map(item => (
          <div key={item.name} className="flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ background: item.color }} />
              <span className="text-slate-600 text-xs truncate">{item.name}</span>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0 ml-2">
              <span className="text-slate-900 text-xs font-bold tabular-nums">{item.value}</span>
              <span className="text-slate-400 text-[10px] tabular-nums w-8 text-right">{((item.value / total) * 100).toFixed(0)}%</span>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
