import { useMemo, useState, type FormEvent } from 'react';
import { ArrowRightLeft, Search, X } from 'lucide-react';
import type {
  CustomerOrder,
  OrderStatus,
  ProduceBatch,
  StorageCompartment,
  Warehouse,
} from '../../types';
import {
  daysUntil,
  formatDateShort,
  formatINR,
  ORDER_STATUS_STEPS,
} from '../../lib/domain';

interface InventoryViewProps {
  batches: ProduceBatch[];
  warehouses: Warehouse[];
  compartments: StorageCompartment[];
  onTransfer: (batchId: string, compartmentId: string) => Promise<void>;
  onRecordDamage: (batchId: string, damagedKg: number, rescuedKg: number, reason: string) => Promise<void>;
}

export function InventoryManagementView({
  batches,
  warehouses,
  compartments,
  onTransfer,
  onRecordDamage,
}: InventoryViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [transferBatch, setTransferBatch] = useState<ProduceBatch | null>(null);
  const [targetCmpId, setTargetCmpId] = useState(compartments[0]?.id || '');
  const [damageBatch, setDamageBatch] = useState<ProduceBatch | null>(null);
  const [damagedKg, setDamagedKg] = useState('10');
  const [rescuedKg, setRescuedKg] = useState('4');
  const [reason, setReason] = useState('Minor bruising culled during morning sorting');
  const [busy, setBusy] = useState(false);

  const sortedFefo = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...batches]
      .filter((b) => {
        if (statusFilter !== 'All' && b.status !== statusFilter) return false;
        if (q) {
          return (
            b.id.toLowerCase().includes(q) ||
            b.crop.toLowerCase().includes(q) ||
            b.farmerName.toLowerCase().includes(q) ||
            b.village.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
  }, [batches, search, statusFilter]);

  const handleTransfer = async (e: FormEvent) => {
    e.preventDefault();
    if (!transferBatch || !targetCmpId) return;
    setBusy(true);
    try {
      await onTransfer(transferBatch.id, targetCmpId);
      setTransferBatch(null);
    } finally {
      setBusy(false);
    }
  };

  const handleDamage = async (e: FormEvent) => {
    e.preventDefault();
    if (!damageBatch) return;
    setBusy(true);
    try {
      await onRecordDamage(damageBatch.id, Number(damagedKg), Number(rescuedKg), reason);
      setDamageBatch(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#14231B]">Inventory Management (FEFO)</h1>
          <p className="mt-0.5 text-sm text-[#56645B]">
            Produce batches sorted First Expiring, First Out so customer orders dispatch oldest fresh stock first.
          </p>
        </div>
        <span className="font-mono text-xs text-[#56645B] tabular-nums">{sortedFefo.length} batch(es)</span>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E2E6DE] bg-white p-4">
        <div className="flex flex-1 min-w-[200px] items-center gap-2 rounded-lg border border-[#D4DAD0] px-3 py-1.5">
          <Search className="h-4 w-4 text-[#56645B]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search batch ID, crop, farmer..."
            aria-label="Search inventory batches"
            className="w-full bg-transparent text-xs focus:outline-none"
          />
        </div>
        <select
          aria-label="Filter inventory by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-[#D4DAD0] bg-white px-3 py-1.5 text-xs"
        >
          <option value="All">All statuses</option>
          <option value="Fresh">Fresh</option>
          <option value="Available">Available</option>
          <option value="Reserved">Reserved</option>
          <option value="In Transit">In Transit</option>
          <option value="Expiring Soon">Expiring Soon</option>
          <option value="Damaged">Damaged</option>
          <option value="Sold">Sold</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#E2E6DE] bg-white">
        <table className="w-full min-w-[960px] text-left text-xs">
          <thead>
            <tr className="border-b border-[#E2E6DE] bg-[#F7F8F5] text-[#56645B]">
              <th className="px-4 py-3 font-semibold">Batch ID</th>
              <th className="px-4 py-3 font-semibold">Crop &amp; Grade</th>
              <th className="px-4 py-3 font-semibold">Farmer / Origin</th>
              <th className="px-4 py-3 font-semibold">Warehouse</th>
              <th className="px-4 py-3 font-semibold text-right">Available</th>
              <th className="px-4 py-3 font-semibold text-right">Reserved</th>
              <th className="px-4 py-3 font-semibold">Shelf Left</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E6DE]">
            {sortedFefo.map((b) => {
              const wh = warehouses.find((w) => w.id === b.warehouseId);
              const cmp = compartments.find((c) => c.id === b.compartmentId);
              const daysLeft = daysUntil(b.expiryDate, new Date('2026-12-18T00:00:00Z'));
              return (
                <tr key={b.id} className="hover:bg-[#FAFAF7]">
                  <td className="px-4 py-3 font-mono font-semibold text-[#14532D]">{b.id}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#14231B]">{b.crop}</p>
                    <p className="text-[11px] text-[#56645B]">{b.qualityGrade} · {b.maturityStage}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-[#14231B]">{b.farmerName}</p>
                    <p className="text-[11px] text-[#56645B]">{b.village}, {b.district}</p>
                  </td>
                  <td className="px-4 py-3 text-[#56645B]">
                    <p className="text-[#14231B]">{cmp?.name || 'Unassigned'}</p>
                    <p className="text-[11px] truncate max-w-[160px]">{wh?.city || 'Hub'}</p>
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold text-[#14231B] tabular-nums">
                    {b.quantityAvailableKg} kg
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-[#56645B] tabular-nums">
                    {b.quantityReservedKg} kg
                  </td>
                  <td className={`px-4 py-3 font-mono font-semibold tabular-nums ${daysLeft <= 2 ? 'text-[#B91C1C]' : daysLeft <= 5 ? 'text-[#B45309]' : 'text-[#15803D]'}`}>
                    {daysLeft > 0 ? `${daysLeft}d` : 'Due'}
                  </td>
                  <td className="px-4 py-3 font-medium text-[#14231B]">{b.status}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setTransferBatch(b);
                          setTargetCmpId(b.compartmentId || compartments[0]?.id || '');
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-[#D4DAD0] px-2 py-1 text-[11px] font-medium hover:bg-[#F0F2ED]"
                      >
                        <ArrowRightLeft className="h-3 w-3" /> Move
                      </button>
                      {b.quantityAvailableKg > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setDamageBatch(b);
                            setDamagedKg(String(Math.min(10, b.quantityAvailableKg)));
                            setRescuedKg(String(Math.min(4, Math.floor(b.quantityAvailableKg / 2))));
                          }}
                          className="rounded-md border border-[#FED7AA] px-2 py-1 text-[11px] font-medium text-[#C2410C] hover:bg-[#FFF7ED]"
                        >
                          Log Loss
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {transferBatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C2F1B]/40 p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleTransfer} className="w-full max-w-sm rounded-2xl border border-[#E2E6DE] bg-white p-6 shadow-xl space-y-4">
            <div className="flex justify-between">
              <h2 className="font-display text-lg font-bold text-[#14231B]">Transfer {transferBatch.id}</h2>
              <button type="button" onClick={() => setTransferBatch(null)} aria-label="Close"><X className="h-4 w-4" /></button>
            </div>
            <select value={targetCmpId} onChange={(e) => setTargetCmpId(e.target.value)} className="w-full rounded-lg border border-[#D4DAD0] bg-white px-3 py-2 text-sm">
              {compartments.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.warehouseName} — {c.name} ({c.crop}, {c.temperatureC}°C)
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setTransferBatch(null)} className="rounded-lg border border-[#D4DAD0] px-4 py-2 text-xs">Cancel</button>
              <button type="submit" disabled={busy} className="rounded-lg bg-[#14532D] px-4 py-2 text-xs font-semibold text-white">Transfer Batch</button>
            </div>
          </form>
        </div>
      )}

      {damageBatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C2F1B]/40 p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleDamage} className="w-full max-w-sm rounded-2xl border border-[#E2E6DE] bg-white p-6 shadow-xl space-y-3.5">
            <div className="flex justify-between">
              <h2 className="font-display text-lg font-bold text-[#14231B]">Log Quality Loss</h2>
              <button type="button" onClick={() => setDamageBatch(null)} aria-label="Close"><X className="h-4 w-4" /></button>
            </div>
            <p className="text-xs text-[#56645B]">{damageBatch.id} · {damageBatch.crop} ({damageBatch.quantityAvailableKg} kg available)</p>
            <div>
              <label className="block text-xs font-medium">Affected quantity (kg)</label>
              <input type="number" min="1" max={damageBatch.quantityAvailableKg} required value={damagedKg} onChange={(e) => setDamagedKg(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D4DAD0] px-3 py-2 text-sm tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-medium">Rescued via processing/redistribution (kg)</label>
              <input type="number" min="0" max={Number(damagedKg) || 0} required value={rescuedKg} onChange={(e) => setRescuedKg(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D4DAD0] px-3 py-2 text-sm tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-medium">Reason</label>
              <input required value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D4DAD0] px-3 py-2 text-sm" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setDamageBatch(null)} className="rounded-lg border border-[#D4DAD0] px-4 py-2 text-xs">Cancel</button>
              <button type="submit" disabled={busy} className="rounded-lg bg-[#C2410C] px-4 py-2 text-xs font-semibold text-white">Record Loss</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

interface CustomerOrdersAdminViewProps {
  orders: CustomerOrder[];
  onUpdateStatus: (orderId: string, status: OrderStatus) => Promise<void>;
}

export function CustomerOrdersAdminView({ orders, onUpdateStatus }: CustomerOrdersAdminViewProps) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = orders.filter((o) => {
    if (statusFilter !== 'All' && o.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return o.id.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q);
    }
    return true;
  });

  const nextStep = (status: OrderStatus): OrderStatus | null => {
    const idx = ORDER_STATUS_STEPS.indexOf(status);
    if (idx === -1 || idx >= ORDER_STATUS_STEPS.length - 1) return null;
    return ORDER_STATUS_STEPS[idx + 1];
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#14231B]">Customer Order Management</h1>
        <p className="mt-0.5 text-sm text-[#56645B]">
          Process customer orders placed from the storefront. Every status change updates the customer tracking screen and batch inventory immediately.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E2E6DE] bg-white p-4">
        <div className="flex flex-1 min-w-[200px] items-center gap-2 rounded-lg border border-[#D4DAD0] px-3 py-1.5">
          <Search className="h-4 w-4 text-[#56645B]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order ID or customer name..."
            aria-label="Search customer orders"
            className="w-full bg-transparent text-xs focus:outline-none"
          />
        </div>
        <select
          aria-label="Filter orders by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-[#D4DAD0] bg-white px-3 py-1.5 text-xs"
        >
          <option value="All">All statuses</option>
          {ORDER_STATUS_STEPS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#E2E6DE] bg-white">
        <table className="w-full min-w-[920px] text-left text-xs">
          <thead>
            <tr className="border-b border-[#E2E6DE] bg-[#F7F8F5] text-[#56645B]">
              <th className="px-4 py-3 font-semibold">Order ID</th>
              <th className="px-4 py-3 font-semibold">Customer &amp; Address</th>
              <th className="px-4 py-3 font-semibold">Items</th>
              <th className="px-4 py-3 font-semibold">Allocated Batch(es)</th>
              <th className="px-4 py-3 font-semibold text-right">Amount</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E6DE]">
            {filtered.map((o) => {
              const next = nextStep(o.status);
              return (
                <tr key={o.id} className="hover:bg-[#FAFAF7]">
                  <td className="px-4 py-3">
                    <p className="font-mono font-semibold text-[#14231B]">{o.id}</p>
                    <p className="text-[11px] text-[#56645B]">{formatDateShort(o.createdAt)}</p>
                  </td>
                  <td className="px-4 py-3 max-w-[200px]">
                    <p className="font-semibold text-[#14231B]">{o.customerName}</p>
                    <p className="truncate text-[11px] text-[#56645B]">{o.address}</p>
                  </td>
                  <td className="px-4 py-3 text-[#56645B]">
                    {o.items.map((it) => `${it.productName} ×${it.quantity}`).join(', ')}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-[#14532D]">
                    {o.allocations.slice(0, 2).map((a) => a.batchId).join(', ') || 'Pending'}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">
                    {formatINR(o.totalAmount)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`font-semibold ${
                        o.status === 'Delivered'
                          ? 'text-[#15803D]'
                          : o.status === 'Cancelled'
                          ? 'text-[#B91C1C]'
                          : 'text-[#1D4ED8]'
                      }`}
                    >
                      {o.status}
                    </span>
                    <p className="text-[10px] text-[#56645B]">{o.paymentStatus}</p>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {next && (
                        <button
                          type="button"
                          disabled={busyId === o.id}
                          onClick={async () => {
                            setBusyId(o.id);
                            try {
                              await onUpdateStatus(o.id, next);
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="rounded-md bg-[#14532D] px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-[#0F3F22] whitespace-nowrap"
                        >
                          {next === 'Order Confirmed' ? 'Confirm' : next === 'Out for Delivery' ? 'Dispatch' : `Mark ${next}`}
                        </button>
                      )}
                      {o.status !== 'Delivered' && o.status !== 'Cancelled' && (
                        <button
                          type="button"
                          disabled={busyId === o.id}
                          onClick={async () => {
                            setBusyId(o.id);
                            try {
                              await onUpdateStatus(o.id, 'Cancelled');
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="rounded-md border border-[#FECACA] px-2 py-1.5 text-[11px] font-medium text-[#B91C1C] hover:bg-[#FEF2F2]"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
