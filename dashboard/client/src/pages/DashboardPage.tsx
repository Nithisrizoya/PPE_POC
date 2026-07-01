import { KPICards }           from '@/components/dashboard/KPICards';
import { DetectionTrendChart }  from '@/components/dashboard/DetectionTrendChart';
import { ViolationPieChart }    from '@/components/dashboard/ViolationPieChart';
import { RecentAlerts }         from '@/components/dashboard/RecentAlerts';
import { SystemHealth }         from '@/components/dashboard/SystemHealth';
import { OperationalMetrics }   from '@/components/dashboard/OperationalMetrics';

export function DashboardPage() {
  return (
    <div className="space-y-5">
      {/* Row 1 — 4 KPI cards */}
      <KPICards />

      {/* Row 2 — Trend chart (wide) + Violation breakdown (narrow) */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2">
          <DetectionTrendChart />
        </div>
        <ViolationPieChart />
      </div>

      {/* Row 3 — Operational metrics: 4 equal cards */}
      <OperationalMetrics />

      {/* Row 4 — Recent alerts table */}
      <RecentAlerts />

      {/* Row 5 — System health */}
      <SystemHealth />
    </div>
  );
}
