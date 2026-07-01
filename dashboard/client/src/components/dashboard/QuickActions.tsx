import { FileText, Download, Camera, RefreshCw } from 'lucide-react';
import { Card } from '@/components/ui/Card';

const ACTIONS = [
  { label: 'View Reports',            desc: 'Open full compliance report',  icon: FileText,  colorBg: 'bg-blue-600 hover:bg-blue-700',       isLight: false },
  { label: 'Export Compliance Report',desc: 'Download as PDF / Excel',      icon: Download,  colorBg: 'bg-slate-700 hover:bg-slate-800',     isLight: false },
  { label: 'Camera Health',           desc: 'Check all 16 camera feeds',   icon: Camera,    colorBg: 'bg-emerald-600 hover:bg-emerald-700', isLight: false },
  { label: 'Refresh Dashboard',       desc: 'Reload live data',             icon: RefreshCw, colorBg: 'bg-slate-100 hover:bg-slate-200',     isLight: true  },
];

export function QuickActions() {
  return (
    <Card>
      <div className="px-5 py-4 border-b border-slate-100"><h3 className="text-slate-900 font-semibold text-sm">Quick Actions</h3><p className="text-slate-400 text-xs mt-0.5">Common dashboard operations</p></div>
      <div className="p-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {ACTIONS.map(action => {
          const Icon = action.icon;
          return (
            <button key={action.label} className={`group flex flex-col items-center gap-2 p-4 rounded-xl transition-all duration-150 active:scale-95 ${action.colorBg}`}>
              <div className={`p-2.5 rounded-lg ${action.isLight ? 'bg-slate-200 group-hover:bg-slate-300' : 'bg-white/15'}`}>
                <Icon className={`w-4 h-4 ${action.isLight ? 'text-slate-700' : 'text-white'}`} />
              </div>
              <div className="text-center">
                <p className={`text-xs font-semibold ${action.isLight ? 'text-slate-800' : 'text-white'}`}>{action.label}</p>
                <p className={`text-[10px] mt-0.5 ${action.isLight ? 'text-slate-500' : 'text-white/70'}`}>{action.desc}</p>
              </div>
            </button>
          );
        })}
      </div>
    </Card>
  );
}
