import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { TrendingUp } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { trendData } from '@/data/staticData';

interface TTP { active?: boolean; payload?: Array<{ name: string; value: number; color: string }>; label?: string; }

function ChartTooltip({ active, payload, label }: TTP) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-card-md p-3 text-xs">
      <p className="text-slate-600 font-semibold mb-2">{label}</p>
      {payload.map(p => (
        <div key={p.name} className="flex items-center gap-2 mb-1 last:mb-0">
          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: p.color }} />
          <span className="text-slate-500 w-28">{p.name}</span>
          <span className="font-bold text-slate-900 ml-auto tabular-nums">{p.value}</span>
        </div>
      ))}
    </div>
  );
}

export function DetectionTrendChart() {
  return (
    <Card className="p-5 xl:col-span-2">
      <div className="flex items-start justify-between mb-5">
        <div>
          <h3 className="text-slate-900 font-semibold text-sm">PPE Detection Trend</h3>
          <p className="text-slate-400 text-xs mt-0.5">Last 7 days · Daily detection counts</p>
        </div>
        <div className="flex items-center gap-1.5 text-emerald-600 bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-lg">
          <TrendingUp className="w-3.5 h-3.5" />
          <span className="text-xs font-semibold">+5.2% vs prior week</span>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={280}>
        <AreaChart data={trendData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
          <defs>
            <linearGradient id="gW" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#3b82f6" stopOpacity={0.12} /><stop offset="95%" stopColor="#3b82f6" stopOpacity={0} /></linearGradient>
            <linearGradient id="gH" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#10b981" stopOpacity={0.12} /><stop offset="95%" stopColor="#10b981" stopOpacity={0} /></linearGradient>
            <linearGradient id="gV" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.12} /><stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} /></linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
          <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} domain={[80, 200]} />
          <Tooltip content={<ChartTooltip />} />
          <Legend formatter={(v) => <span className="text-xs text-slate-600">{v}</span>} iconType="circle" iconSize={7} />
          <Area type="monotone" dataKey="workers" name="Workers" stroke="#3b82f6" strokeWidth={2} fill="url(#gW)" dot={{ fill: '#3b82f6', r: 3, strokeWidth: 0 }} activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }} />
          <Area type="monotone" dataKey="helmets" name="Helmet Detection" stroke="#10b981" strokeWidth={2} fill="url(#gH)" dot={{ fill: '#10b981', r: 3, strokeWidth: 0 }} activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }} />
          <Area type="monotone" dataKey="vests" name="Vest Detection" stroke="#8b5cf6" strokeWidth={2} fill="url(#gV)" dot={{ fill: '#8b5cf6', r: 3, strokeWidth: 0 }} activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }} />
        </AreaChart>
      </ResponsiveContainer>
    </Card>
  );
}
