import { useState, type FormEvent } from 'react';
import { AlertTriangle, CheckCircle2, Droplets, Sliders, Thermometer, X } from 'lucide-react';
import type {
  CropStorageProfile,
  StorageAlert,
  StorageCompartment,
  StorageCondition,
  Warehouse,
} from '../../types';
import { formatKg } from '../../lib/domain';

interface StorageManagementViewProps {
  warehouses: Warehouse[];
  compartments: StorageCompartment[];
  alerts: StorageAlert[];
  profiles: CropStorageProfile[];
  onUpdateReading: (id: string, temperatureC: number, humidityPct: number) => Promise<void>;
  onAcknowledgeAlert: (id: string, correctiveAction: string) => Promise<void>;
}

const CONDITION_META: Record<StorageCondition, { label: string; text: string; bg: string; bar: string }> = {
  optimal: { label: 'Optimal', text: 'text-[#15803D]', bg: 'bg-[#F3F8F4] border-[#C9E4D1]', bar: '#15803D' },
  normal: { label: 'Normal', text: 'text-[#1D4ED8]', bg: 'bg-[#EFF6FF] border-[#BFDBFE]', bar: '#1D4ED8' },
  moderate: { label: 'Moderate', text: 'text-[#B45309]', bg: 'bg-[#FFFBEB] border-[#FDE68A]', bar: '#B45309' },
  warning: { label: 'Warning', text: 'text-[#C2410C]', bg: 'bg-[#FFF7ED] border-[#FED7AA]', bar: '#C2410C' },
  critical: { label: 'Critical', text: 'text-[#B91C1C]', bg: 'bg-[#FEF2F2] border-[#FECACA]', bar: '#B91C1C' },
};

export function StorageManagementView({
  warehouses,
  compartments,
  alerts,
  profiles,
  onUpdateReading,
  onAcknowledgeAlert,
}: StorageManagementViewProps) {
  const [selectedWarehouse, setSelectedWarehouse] = useState('All');
  const [editingCmp, setEditingCmp] = useState<StorageCompartment | null>(null);
  const [editTemp, setEditTemp] = useState('13');
  const [editHum, setEditHum] = useState('87');
  const [ackAlert, setAckAlert] = useState<StorageAlert | null>(null);
  const [correctiveAction, setCorrectiveAction] = useState('Adjusted damper valve and inspected evaporator coils.');
  const [busy, setBusy] = useState(false);

  const profileMap = new Map(profiles.map((p) => [p.crop, p]));
  const totalCapKg = compartments.reduce((s, c) => s + c.capacityKg, 0);
  const totalInvKg = compartments.reduce((s, c) => s + c.quantityKg, 0);
  const occupancyPct = totalCapKg > 0 ? Math.round((totalInvKg / totalCapKg) * 100) : 0;
  const openAlerts = alerts.filter((a) => !a.acknowledged);

  const filtered = compartments.filter((c) => selectedWarehouse === 'All' || c.warehouseId === selectedWarehouse);

  const handleSaveReading = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingCmp) return;
    setBusy(true);
    try {
      await onUpdateReading(editingCmp.id, Number(editTemp), Number(editHum));
      setEditingCmp(null);
    } finally {
      setBusy(false);
    }
  };

  const handleAckSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ackAlert || !correctiveAction.trim()) return;
    setBusy(true);
    try {
      await onAcknowledgeAlert(ackAlert.id, correctiveAction.trim());
      setAckAlert(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#14231B]">Storage &amp; Cold-Chain Management</h1>
          <p className="mt-0.5 text-sm text-[#56645B]">
            Crop-specific temperature and humidity monitoring across {warehouses.length} facilities and {compartments.length} compartments.
          </p>
        </div>
        <span className="text-xs text-[#56645B]">All sensor readings are simulated</span>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E2E6DE] bg-white p-4">
          <p className="text-xs text-[#56645B]">Total capacity</p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums">{formatKg(totalCapKg)}</p>
        </div>
        <div className="rounded-xl border border-[#E2E6DE] bg-white p-4">
          <p className="text-xs text-[#56645B]">Current inventory</p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums">{formatKg(totalInvKg)}</p>
        </div>
        <div className="rounded-xl border border-[#E2E6DE] bg-white p-4">
          <p className="text-xs text-[#56645B]">Overall occupancy</p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums">{occupancyPct}%</p>
        </div>
        <div className="rounded-xl border border-[#E2E6DE] bg-white p-4">
          <p className="text-xs text-[#56645B]">Active storage warnings</p>
          <p className={`mt-1 font-display text-2xl font-bold tabular-nums ${openAlerts.length > 0 ? 'text-[#C2410C]' : 'text-[#15803D]'}`}>
            {openAlerts.length}
          </p>
        </div>
      </div>

      {/* Active Alerts Section */}
      {openAlerts.length > 0 && (
        <div className="rounded-xl border border-[#FED7AA] bg-[#FFFBEB] p-5">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[#C2410C]" />
            <h2 className="font-display text-sm font-bold text-[#14231B]">
              Open Storage Alerts ({openAlerts.length})
            </h2>
          </div>
          <div className="mt-3 divide-y divide-[#FDE68A]">
            {openAlerts.map((a) => (
              <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-xs">
                <div>
                  <p className="font-semibold text-[#14231B]">
                    {a.title} · <span className="text-[#56645B] font-normal">{a.warehouseName}</span>
                  </p>
                  <p className="mt-0.5 text-[#56645B]">{a.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setAckAlert(a)}
                  className="rounded-lg border border-[#C2410C]/40 bg-white px-3 py-1.5 text-xs font-semibold text-[#C2410C] hover:bg-[#FFF7ED]"
                >
                  Acknowledge
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Warehouse Filter */}
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar rounded-xl bg-[#ECEFE9] p-1 w-fit max-w-full">
        <button
          type="button"
          onClick={() => setSelectedWarehouse('All')}
          className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
            selectedWarehouse === 'All' ? 'bg-white text-[#14231B] shadow-sm' : 'text-[#56645B]'
          }`}
        >
          All Facilities ({compartments.length})
        </button>
        {warehouses.map((w) => (
          <button
            key={w.id}
            type="button"
            onClick={() => setSelectedWarehouse(w.id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
              selectedWarehouse === w.id ? 'bg-white text-[#14231B] shadow-sm' : 'text-[#56645B]'
            }`}
          >
            {w.name.replace(' Storage Facility', '').replace(' Produce Vault', '').replace(' Pre-Cooling Centre', '')}
          </button>
        ))}
      </div>

      {/* Compartment Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((cmp) => {
          const profile = profileMap.get(cmp.crop);
          const meta = CONDITION_META[cmp.condition];
          const utilPct = Math.round((cmp.quantityKg / cmp.capacityKg) * 100);
          return (
            <div key={cmp.id} className="flex flex-col justify-between rounded-xl border border-[#E2E6DE] bg-white p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] text-[#56645B]">{cmp.warehouseName}</p>
                    <h3 className="mt-0.5 font-display text-base font-bold text-[#14231B]">
                      {cmp.name} · {cmp.crop}
                    </h3>
                  </div>
                  <span className={`text-xs font-semibold ${meta.text}`}>{meta.label}</span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-[#F7F8F5] p-3 text-xs">
                  <div>
                    <p className="flex items-center gap-1 text-[#56645B]">
                      <Thermometer className="h-3.5 w-3.5" /> Temp
                    </p>
                    <p className="mt-0.5 font-mono text-base font-bold text-[#14231B] tabular-nums">
                      {cmp.temperatureC.toFixed(1)}°C
                    </p>
                    {profile && (
                      <p className="text-[10px] text-[#56645B] tabular-nums">
                        Target {profile.minTempC}–{profile.maxTempC}°C
                      </p>
                    )}
                  </div>
                  <div>
                    <p className="flex items-center gap-1 text-[#56645B]">
                      <Droplets className="h-3.5 w-3.5" /> Humidity
                    </p>
                    <p className="mt-0.5 font-mono text-base font-bold text-[#14231B] tabular-nums">
                      {cmp.humidityPct}%
                    </p>
                    {profile && (
                      <p className="text-[10px] text-[#56645B] tabular-nums">
                        Target {profile.minHumidityPct}–{profile.maxHumidityPct}%
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#56645B]">Utilization</span>
                    <span className="font-mono font-semibold text-[#14231B] tabular-nums">
                      {cmp.quantityKg.toLocaleString('en-IN')} / {cmp.capacityKg.toLocaleString('en-IN')} kg ({utilPct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#ECEFE9]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${Math.min(100, utilPct)}%`, backgroundColor: utilPct > 90 ? '#C2410C' : meta.bar }}
                    />
                  </div>
                </div>

                <p className="mt-3 text-[11px] leading-relaxed text-[#56645B]">
                  {cmp.conditionReasons[0]}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#E2E6DE] pt-3 text-xs">
                <span className="text-[#56645B] tabular-nums">Stored {cmp.storageDurationDays} day(s)</span>
                <button
                  type="button"
                  onClick={() => {
                    setEditingCmp(cmp);
                    setEditTemp(String(cmp.temperatureC));
                    setEditHum(String(cmp.humidityPct));
                  }}
                  className="inline-flex items-center gap-1 font-medium text-[#14532D] hover:underline"
                >
                  <Sliders className="h-3.5 w-3.5" /> Adjust reading
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Update Simulated Sensor Reading Modal */}
      {editingCmp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C2F1B]/40 p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleSaveReading} className="w-full max-w-sm rounded-2xl border border-[#E2E6DE] bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-[#14231B]">
                  {editingCmp.name} ({editingCmp.crop})
                </h2>
                <p className="text-xs text-[#56645B]">Simulate new climate sensor reading</p>
              </div>
              <button type="button" onClick={() => setEditingCmp(null)} aria-label="Close" className="rounded p-1 hover:bg-[#F0F2ED]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label htmlFor="st-temp" className="block text-xs font-medium text-[#14231B]">Temperature (°C)</label>
              <input id="st-temp" type="number" step="0.1" required value={editTemp} onChange={(e) => setEditTemp(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D4DAD0] px-3 py-2 text-sm tabular-nums" />
            </div>
            <div>
              <label htmlFor="st-hum" className="block text-xs font-medium text-[#14231B]">Humidity (% RH)</label>
              <input id="st-hum" type="number" min="20" max="100" required value={editHum} onChange={(e) => setEditHum(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D4DAD0] px-3 py-2 text-sm tabular-nums" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingCmp(null)} className="rounded-lg border border-[#D4DAD0] px-4 py-2 text-xs font-medium">Cancel</button>
              <button type="submit" disabled={busy} className="rounded-lg bg-[#14532D] px-4 py-2 text-xs font-semibold text-white">Save Reading</button>
            </div>
          </form>
        </div>
      )}

      {/* Acknowledge Alert Modal */}
      {ackAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C2F1B]/40 p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleAckSubmit} className="w-full max-w-md rounded-2xl border border-[#E2E6DE] bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-[#14532D]" />
              <h2 className="font-display text-lg font-bold text-[#14231B]">Acknowledge Storage Alert</h2>
            </div>
            <p className="text-xs text-[#56645B]">{ackAlert.title} — {ackAlert.message}</p>
            <div>
              <label htmlFor="ack-note" className="block text-xs font-medium text-[#14231B]">Corrective action recorded</label>
              <textarea id="ack-note" required rows={3} value={correctiveAction} onChange={(e) => setCorrectiveAction(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D4DAD0] px-3 py-2 text-sm" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setAckAlert(null)} className="rounded-lg border border-[#D4DAD0] px-4 py-2 text-xs font-medium">Cancel</button>
              <button type="submit" disabled={busy} className="rounded-lg bg-[#14532D] px-4 py-2 text-xs font-semibold text-white">Record &amp; Resolve</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
