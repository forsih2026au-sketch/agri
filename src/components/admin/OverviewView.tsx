import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, ArrowRight } from 'lucide-react';
import type { AdminStateSnapshot } from '../../types';
import { computeLossMetrics, formatDateTimeShort, formatINR, formatKg } from '../../lib/domain';

interface OverviewViewProps {
  data: AdminStateSnapshot;
  onNavigate: (view: string) => void;
}

export function OverviewView({ data, onNavigate }: OverviewViewProps) {
  const activeRequests = data.farmerRequests.filter(
    (r) => r.status === 'Pending' || r.status === 'Accepted' || r.status === 'Scheduled'
  ).length;
  const totalCollectedKg = data.produceBatches.reduce((s, b) => s + b.quantityReceivedKg, 0);
  const inTransitKg = data.transportAssignments
    .filter((t) => t.status !== 'Completed')
    .reduce((s, t) => s + t.quantityKg, 0);
  const totalWarehouseInvKg = data.produceBatches.reduce((s, b) => s + b.quantityAvailableKg, 0);
  const pendingOrders = data.customerOrders.filter(
    (o) => !['Delivered', 'Cancelled'].includes(o.status)
  ).length;
  const deliveredOrders = data.customerOrders.filter((o) => o.status === 'Delivered').length;
  const lossSummary = computeLossMetrics(data.lossRecords);

  // Crop-wise inventory chart (top 8)
  const cropTotals = new Map<string, number>();
  for (const b of data.produceBatches) {
    cropTotals.set(b.crop, (cropTotals.get(b.crop) ?? 0) + b.quantityAvailableKg);
  }
  const cropChartData = Array.from(cropTotals.entries())
    .map(([crop, kg]) => ({ crop, kg: Math.round(kg) }))
    .sort((a, b) => b.kg - a.kg)
    .slice(0, 8);

  // Daily supply vs demand (illustrative rolling 7-day trend anchored to live totals)
  const supplyBase = Math.max(800, Math.round(totalCollectedKg / 12));
  const demandBase = Math.max(600, Math.round(supplyBase * 0.88));
  const supplyDemandData = [
    { day: 'Mon', supply: Math.round(supplyBase * 0.82), demand: Math.round(demandBase * 0.9) },
    { day: 'Tue', supply: Math.round(supplyBase * 0.95), demand: Math.round(demandBase * 0.88) },
    { day: 'Wed', supply: Math.round(supplyBase * 1.05), demand: Math.round(demandBase * 0.97) },
    { day: 'Thu', supply: Math.round(supplyBase * 0.92), demand: Math.round(demandBase * 1.04) },
    { day: 'Fri', supply: Math.round(supplyBase * 1.12), demand: Math.round(demandBase * 1.08) },
    { day: 'Sat', supply: Math.round(supplyBase * 1.24), demand: Math.round(demandBase * 1.16) },
    { day: 'Today', supply: supplyBase, demand: demandBase },
  ];

  const storageCounts = {
    optimal: data.storageCompartments.filter((c) => c.condition === 'optimal' || c.condition === 'normal').length,
    moderate: data.storageCompartments.filter((c) => c.condition === 'moderate').length,
    warning: data.storageCompartments.filter((c) => c.condition === 'warning').length,
    critical: data.storageCompartments.filter((c) => c.condition === 'critical').length,
  };

  const activeAlerts = data.storageAlerts.filter((a) => !a.acknowledged);
  const delayedVehicles = data.transportAssignments.filter(
    (t) => t.status === 'Minor Delay' || t.status === 'Critical Delay'
  );

  const kpis = [
    { label: 'Registered farmers', value: String(data.farmers.length), meta: 'Telangana & regional belt' },
    { label: 'Active harvest requests', value: String(activeRequests), meta: `${data.farmerRequests.filter((r) => r.status === 'Pending').length} pending review` },
    { label: 'Produce collected', value: formatKg(totalCollectedKg), meta: `${data.produceBatches.length} tracked batches` },
    { label: 'In transit', value: formatKg(inTransitKg), meta: `${data.transportAssignments.filter((t) => t.status !== 'Completed').length} active trips` },
    { label: 'Warehouse inventory', value: formatKg(totalWarehouseInvKg), meta: `${data.warehouses.length} facilities` },
    { label: 'Customer orders', value: String(data.customerOrders.length), meta: `${pendingOrders} pending · ${deliveredOrders} delivered` },
    { label: 'Physical post-harvest loss', value: `${lossSummary.physicalLossRatePct}%`, meta: `${formatKg(lossSummary.physicalLossKg)} physical loss` },
    { label: 'Produce rescued', value: formatKg(lossSummary.rescuedKg), meta: `${lossSummary.rescueRatePct}% of flagged lots` },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#14231B]">Operations Overview</h1>
          <p className="mt-0.5 text-sm text-[#56645B]">
            Shared supply-chain snapshot across farm intake, transport, cold storage, and customer orders.
          </p>
        </div>
        <span className="text-xs text-[#56645B]">Simulated demonstration metrics</span>
      </div>

      {/* Clean KPI Grid (single-level bordered surface) */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="rounded-xl border border-[#E2E6DE] bg-white p-4">
            <p className="text-xs font-medium text-[#56645B]">{kpi.label}</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[#14231B] tabular-nums">
              {kpi.value}
            </p>
            <p className="mt-1 text-[11px] text-[#56645B] tabular-nums">{kpi.meta}</p>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-xl border border-[#E2E6DE] bg-white p-5 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#14231B]">Demand vs Supply (kg)</h2>
              <p className="text-xs text-[#56645B]">Daily rolling farm inflow compared to retail order demand</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#14532D] hover:underline"
            >
              Full analytics <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={supplyDemandData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8ECE5" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#56645B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#56645B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ borderRadius: 10, borderColor: '#E2E6DE', fontSize: 12 }}
                />
                <Area type="monotone" dataKey="supply" name="Supply (kg)" stroke="#14532D" fill="#14532D" fillOpacity={0.14} strokeWidth={2} />
                <Area type="monotone" dataKey="demand" name="Demand (kg)" stroke="#D97706" fill="#D97706" fillOpacity={0.1} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E6DE] bg-white p-5 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#14231B]">Crop-wise Available Stock</h2>
              <p className="text-xs text-[#56645B]">Top 8 crops currently ready for FEFO dispatch</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('inventory')}
              className="text-xs font-medium text-[#14532D] hover:underline"
            >
              Inventory
            </button>
          </div>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cropChartData} layout="vertical" margin={{ top: 4, right: 14, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8ECE5" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#56645B' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="crop" width={72} tick={{ fontSize: 11, fill: '#14231B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 10, borderColor: '#E2E6DE', fontSize: 12 }} />
                <Bar dataKey="kg" name="Available (kg)" fill="#15803D" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Operational Health Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Critical Alerts */}
        <div className="rounded-xl border border-[#E2E6DE] bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#14231B]">Critical Alerts</h2>
            <span className="font-mono text-xs font-semibold text-[#B91C1C] tabular-nums">
              {activeAlerts.length + delayedVehicles.length} active
            </span>
          </div>
          <div className="mt-4 space-y-3">
            {delayedVehicles.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => onNavigate('transport')}
                className="flex w-full items-start gap-2.5 rounded-lg border border-[#F5E0DC] bg-[#FEF7F6] p-3 text-left hover:bg-[#FDECE9]"
              >
                <AlertTriangle className={`mt-0.5 h-4 w-4 shrink-0 ${v.status === 'Critical Delay' ? 'text-[#B91C1C]' : 'text-[#B45309]'}`} />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#14231B]">
                    {v.vehicleNumber} · {v.status}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#56645B] truncate">
                    {v.delayReason || `${v.crop} (${v.tempC}°C)`}
                  </p>
                </div>
              </button>
            ))}
            {activeAlerts.slice(0, 3).map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => onNavigate('storage')}
                className="flex w-full items-start gap-2.5 rounded-lg border border-[#EAEFE8] bg-[#FAFAF7] p-3 text-left hover:bg-[#F0F2ED]"
              >
                <AlertTriangle
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    a.severity === 'critical'
                      ? 'text-[#B91C1C]'
                      : a.severity === 'warning'
                      ? 'text-[#C2410C]'
                      : 'text-[#B45309]'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#14231B]">{a.title}</p>
                  <p className="mt-0.5 text-[11px] text-[#56645B] truncate">{a.message}</p>
                </div>
              </button>
            ))}
            {activeAlerts.length === 0 && delayedVehicles.length === 0 && (
              <p className="text-xs text-[#56645B]">All compartments and vehicles are operating normally.</p>
            )}
          </div>
        </div>

        {/* Storage Condition Summary */}
        <div className="rounded-xl border border-[#E2E6DE] bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#14231B]">Storage Conditions</h2>
            <button
              type="button"
              onClick={() => onNavigate('storage')}
              className="text-xs font-medium text-[#14532D] hover:underline"
            >
              Manage
            </button>
          </div>
          <p className="mt-1 text-xs text-[#56645B]">
            {data.storageCompartments.length} compartments evaluated against crop-specific ranges
          </p>
          <div className="mt-4 divide-y divide-[#E2E6DE] text-sm">
            {[
              { label: 'Optimal (Green)', count: storageCounts.optimal, color: 'text-[#15803D]' },
              { label: 'Moderate (Amber)', count: storageCounts.moderate, color: 'text-[#B45309]' },
              { label: 'Warning (Orange)', count: storageCounts.warning, color: 'text-[#C2410C]' },
              { label: 'Critical (Red)', count: storageCounts.critical, color: 'text-[#B91C1C]' },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between py-2.5">
                <span className={`font-medium ${row.color}`}>{row.label}</span>
                <span className="font-mono text-sm font-semibold text-[#14231B] tabular-nums">
                  {row.count}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Customer Orders */}
        <div className="rounded-xl border border-[#E2E6DE] bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#14231B]">Recent Orders</h2>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="text-xs font-medium text-[#14532D] hover:underline"
            >
              View all
            </button>
          </div>
          <div className="mt-3 divide-y divide-[#E2E6DE]">
            {data.customerOrders.slice(0, 5).map((ord) => (
              <div key={ord.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                <div className="min-w-0">
                  <p className="font-mono font-semibold text-[#14231B]">{ord.id}</p>
                  <p className="truncate text-[#56645B]">{ord.customerName} · {ord.status}</p>
                </div>
                <span className="font-semibold text-[#14231B] tabular-nums">
                  {formatINR(ord.totalAmount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Farmer Activities */}
      <div className="rounded-xl border border-[#E2E6DE] bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-[#14231B]">Recent Operational Activity</h2>
          <button
            type="button"
            onClick={() => onNavigate('requests')}
            className="text-xs font-medium text-[#14532D] hover:underline"
          >
            Farmer Requests
          </button>
        </div>
        <div className="mt-3 divide-y divide-[#E2E6DE]">
          {data.activityLogs.slice(0, 5).map((log) => (
            <div key={log.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2.5 text-xs">
              <span className="text-[#14231B]">
                <strong className="font-semibold">{log.actor}</strong> — {log.action}{' '}
                <span className="font-mono text-[#56645B]">({log.entityId})</span>
              </span>
              <span className="font-mono text-[11px] text-[#56645B] tabular-nums">
                {formatDateTimeShort(log.timestamp)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
