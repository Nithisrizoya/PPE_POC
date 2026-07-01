import { Users, AlertTriangle, TrendingUp, Activity, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { StatusDot } from '@/components/ui/StatusDot';

interface KPIProps {
  label: string; value: string | number; sub: string; subColor?: string;
  icon: React.ElementType; iconBg: string; iconColor: string;
  trend?: 'up' | 'down'; trendVal?: string; trendGood?: boolean;
  footer?: React.ReactNode;
}

function KPI({ label, value, sub, subColor = 'text-slate-400', icon: Icon, iconBg, iconColor, trend, trendVal, trendGood, footer }: KPIProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-card p-4 flex flex-col gap-3">
      <div className="flex items-start justify-between">
        <div className={`p-2 rounded-lg ${iconBg}`}><Icon className={`w-4 h-4 ${iconColor}`} /></div>
        {trend && trendVal && (
          <span className={`flex items-center gap-0.5 text-[10px] font-semibold px-2 py-0.5 rounded-full ${trendGood ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
            {trend === 'up' ? <ArrowUpRight className="w-2.5 h-2.5" /> : <ArrowDownRight className="w-2.5 h-2.5" />}{trendVal}
          </span>
        )}
      </div>
      <div>
        <p className="text-2xl font-bold text-slate-900 tabular-nums leading-none">{value}</p>
        <p className="text-slate-600 text-xs font-medium mt-1">{label}</p>
        <p className={`text-[10px] mt-0.5 ${subColor}`}>{sub}</p>
      </div>
      {footer && <div>{footer}</div>}
    </div>
  );
}

export function KPICards() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <KPI label="Workers Detected" value={184} sub="Across all cameras today" icon={Users} iconBg="bg-blue-50" iconColor="text-blue-600" trend="up" trendVal="+12" trendGood />
      <KPI label="Today's Violations" value={13} sub="3 high-severity" subColor="text-red-500" icon={AlertTriangle} iconBg="bg-red-50" iconColor="text-red-600" trend="down" trendVal="-4" trendGood />
      <KPI label="Compliance Rate" value="93%" sub="Above 90% target" subColor="text-emerald-600" icon={TrendingUp} iconBg="bg-emerald-50" iconColor="text-emerald-600" trend="up" trendVal="+2%" trendGood footer={<ProgressBar value={93} color="green" size="xs" />} />
      <KPI label="System Status" value="Healthy" sub="16/16 cameras online" subColor="text-emerald-600" icon={Activity} iconBg="bg-emerald-50" iconColor="text-emerald-600" footer={<div className="flex items-center gap-1.5"><StatusDot status="running" pulse /><span className="text-[10px] text-slate-400">Inference Active</span></div>} />
    </div>
  );
}
