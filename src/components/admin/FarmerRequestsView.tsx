import { useMemo, useState, type FormEvent } from 'react';
import { Plus, Search, X } from 'lucide-react';
import type { FarmerRequest, RequestStatus, Vehicle } from '../../types';
import { formatDateShort } from '../../lib/domain';

interface FarmerRequestsViewProps {
  requests: FarmerRequest[];
  vehicles: Vehicle[];
  onAccept: (id: string) => Promise<void>;
  onReject: (id: string, reason: string) => Promise<void>;
  onSchedule: (id: string, payload: { vehicleId: string; collectionDate: string; operatorName: string }) => Promise<void>;
  onOpenNewRequest: () => void;
}

export function FarmerRequestsView({
  requests,
  vehicles,
  onAccept,
  onReject,
  onSchedule,
  onOpenNewRequest,
}: FarmerRequestsViewProps) {
  const [search, setSearch] = useState('');
  const [cropFilter, setCropFilter] = useState('All');
  const [districtFilter, setDistrictFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [dateFilter, setDateFilter] = useState('');
  const [detailReq, setDetailReq] = useState<FarmerRequest | null>(null);
  const [rejectReq, setRejectReq] = useState<FarmerRequest | null>(null);
  const [rejectReason, setRejectReason] = useState('Quality below Grade B intake threshold during field check.');
  const [scheduleReq, setScheduleReq] = useState<FarmerRequest | null>(null);
  const [selectedVehicleId, setSelectedVehicleId] = useState(vehicles.find((v) => v.status === 'Available')?.id || vehicles[0]?.id || '');
  const [collectionDate, setCollectionDate] = useState('2026-12-18');
  const [operatorName, setOperatorName] = useState('Ravi Kumar');
  const [busyId, setBusyId] = useState<string | null>(null);

  const crops = useMemo(() => ['All', ...Array.from(new Set(requests.map((r) => r.crop)))], [requests]);
  const districts = useMemo(() => ['All', ...Array.from(new Set(requests.map((r) => r.district)))], [requests]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((r) => {
      if (cropFilter !== 'All' && r.crop !== cropFilter) return false;
      if (districtFilter !== 'All' && r.district !== districtFilter) return false;
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (dateFilter && r.harvestReadinessDate !== dateFilter) return false;
      if (q) {
        return (
          r.farmerName.toLowerCase().includes(q) ||
          r.crop.toLowerCase().includes(q) ||
          r.village.toLowerCase().includes(q) ||
          r.id.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [requests, search, cropFilter, districtFilter, statusFilter, dateFilter]);

  const statusColor = (status: RequestStatus) => {
    if (status === 'Pending') return 'text-[#B45309]';
    if (status === 'Accepted') return 'text-[#1D4ED8]';
    if (status === 'Scheduled') return 'text-[#0F766E]';
    if (status === 'Collected') return 'text-[#15803D]';
    return 'text-[#B91C1C]';
  };

  const handleRejectSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!rejectReq || !rejectReason.trim()) return;
    setBusyId(rejectReq.id);
    try {
      await onReject(rejectReq.id, rejectReason.trim());
      setRejectReq(null);
    } finally {
      setBusyId(null);
    }
  };

  const handleScheduleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!scheduleReq || !selectedVehicleId) return;
    setBusyId(scheduleReq.id);
    try {
      await onSchedule(scheduleReq.id, {
        vehicleId: selectedVehicleId,
        collectionDate,
        operatorName: operatorName.trim() || 'Field Operator',
      });
      setScheduleReq(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#14231B]">Farmer Harvest Requests</h1>
          <p className="mt-0.5 text-sm text-[#56645B]">
            Review incoming harvest notifications, accept into the harvest queue, and schedule pickup vehicles.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenNewRequest}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F3F22]"
        >
          <Plus className="h-4 w-4" />
          New Demo Request
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E2E6DE] bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="flex items-center gap-2 rounded-lg border border-[#D4DAD0] px-3 py-1.5">
          <Search className="h-4 w-4 text-[#56645B]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Farmer, crop, village..."
            aria-label="Search farmer requests"
            className="w-full bg-transparent text-xs focus:outline-none"
          />
        </div>
        <select
          aria-label="Filter by crop"
          value={cropFilter}
          onChange={(e) => setCropFilter(e.target.value)}
          className="rounded-lg border border-[#D4DAD0] bg-white px-3 py-1.5 text-xs"
        >
          {crops.map((c) => (
            <option key={c} value={c}>
              {c === 'All' ? 'All crops' : c}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by district"
          value={districtFilter}
          onChange={(e) => setDistrictFilter(e.target.value)}
          className="rounded-lg border border-[#D4DAD0] bg-white px-3 py-1.5 text-xs"
        >
          {districts.map((d) => (
            <option key={d} value={d}>
              {d === 'All' ? 'All districts' : d}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by request status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-[#D4DAD0] bg-white px-3 py-1.5 text-xs"
        >
          <option value="All">All statuses</option>
          <option value="Pending">Pending</option>
          <option value="Accepted">Accepted</option>
          <option value="Scheduled">Scheduled</option>
          <option value="Collected">Collected</option>
          <option value="Rejected">Rejected</option>
        </select>
        <input
          type="date"
          aria-label="Filter by harvest date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="rounded-lg border border-[#D4DAD0] bg-white px-3 py-1.5 text-xs"
        />
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-[#E2E6DE] bg-white">
        <table className="w-full min-w-[880px] text-left text-xs">
          <thead>
            <tr className="border-b border-[#E2E6DE] bg-[#F7F8F5] text-[#56645B]">
              <th className="px-4 py-3 font-semibold">Request / Farmer</th>
              <th className="px-4 py-3 font-semibold">Location</th>
              <th className="px-4 py-3 font-semibold">Crop &amp; Grade</th>
              <th className="px-4 py-3 font-semibold text-right">Quantity</th>
              <th className="px-4 py-3 font-semibold">Readiness</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E6DE]">
            {filtered.map((r) => (
              <tr key={r.id} className="hover:bg-[#FAFAF7]">
                <td className="px-4 py-3">
                  <p className="font-semibold text-[#14231B]">{r.farmerName}</p>
                  <p className="font-mono text-[11px] text-[#56645B]">
                    {r.id} · {r.farmerId}
                  </p>
                </td>
                <td className="px-4 py-3 text-[#14231B]">
                  {r.village}, {r.district}
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium text-[#14231B]">{r.crop}</p>
                  <p className="text-[11px] text-[#56645B]">{r.gradeEstimate}</p>
                </td>
                <td className="px-4 py-3 text-right font-mono font-semibold text-[#14231B] tabular-nums">
                  {r.expectedQuantityKg.toLocaleString('en-IN')} kg
                </td>
                <td className="px-4 py-3 text-[#56645B] tabular-nums">
                  {formatDateShort(r.harvestReadinessDate)} · {r.harvestTime}
                </td>
                <td className="px-4 py-3">
                  <span className={`font-semibold ${statusColor(r.status)}`}>{r.status}</span>
                  {r.collectionRefId && (
                    <p className="font-mono text-[10px] text-[#56645B]">{r.collectionRefId}</p>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setDetailReq(r)}
                      className="rounded-md border border-[#D4DAD0] px-2.5 py-1 font-medium text-[#14231B] hover:bg-[#F0F2ED]"
                    >
                      View
                    </button>
                    {r.status === 'Pending' && (
                      <>
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={async () => {
                            setBusyId(r.id);
                            try {
                              await onAccept(r.id);
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="rounded-md bg-[#14532D] px-2.5 py-1 font-medium text-white hover:bg-[#0F3F22] disabled:opacity-50"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => setRejectReq(r)}
                          className="rounded-md border border-[#FECACA] px-2.5 py-1 font-medium text-[#B91C1C] hover:bg-[#FEF2F2]"
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {(r.status === 'Accepted' || r.status === 'Scheduled') && (
                      <button
                        type="button"
                        onClick={() => {
                          setScheduleReq(r);
                          setCollectionDate(r.harvestReadinessDate);
                        }}
                        className="rounded-md bg-[#0F766E] px-2.5 py-1 font-medium text-white hover:bg-[#0B5A54]"
                      >
                        {r.status === 'Scheduled' ? 'Reschedule' : 'Schedule Collection'}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-[#56645B]">
                  No farmer requests match the current filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* View Details Modal */}
      {detailReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C2F1B]/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl border border-[#E2E6DE] bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-xs text-[#14532D]">{detailReq.id}</p>
                <h2 className="font-display text-lg font-bold text-[#14231B]">{detailReq.farmerName}</h2>
              </div>
              <button type="button" onClick={() => setDetailReq(null)} aria-label="Close details" className="rounded-lg p-1 hover:bg-[#F0F2ED]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <dl className="mt-4 space-y-2.5 text-xs">
              <div className="flex justify-between"><dt className="text-[#56645B]">Location</dt><dd className="font-medium">{detailReq.village}, {detailReq.district}</dd></div>
              <div className="flex justify-between"><dt className="text-[#56645B]">Phone</dt><dd className="font-mono">{detailReq.phone}</dd></div>
              <div className="flex justify-between"><dt className="text-[#56645B]">Crop / Grade</dt><dd className="font-medium">{detailReq.crop} · {detailReq.gradeEstimate}</dd></div>
              <div className="flex justify-between"><dt className="text-[#56645B]">Expected qty</dt><dd className="font-mono font-semibold">{detailReq.expectedQuantityKg} kg</dd></div>
              <div className="flex justify-between"><dt className="text-[#56645B]">Readiness</dt><dd>{formatDateShort(detailReq.harvestReadinessDate)} at {detailReq.harvestTime}</dd></div>
              <div className="flex justify-between"><dt className="text-[#56645B]">Status</dt><dd className={`font-semibold ${statusColor(detailReq.status)}`}>{detailReq.status}</dd></div>
              <div className="border-t border-[#E2E6DE] pt-2.5">
                <dt className="text-[#56645B]">Quality notes</dt>
                <dd className="mt-1 text-[#14231B]">{detailReq.qualityInfo}</dd>
              </div>
              {detailReq.rejectionReason && (
                <div className="rounded-lg bg-[#FEF2F2] p-2.5 text-[#B91C1C]">
                  Rejection reason: {detailReq.rejectionReason}
                </div>
              )}
            </dl>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C2F1B]/40 p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleRejectSubmit} className="w-full max-w-md rounded-2xl border border-[#E2E6DE] bg-white p-6 shadow-xl">
            <h2 className="font-display text-lg font-bold text-[#14231B]">Reject Request {rejectReq.id}</h2>
            <p className="mt-1 text-xs text-[#56645B]">Record the reason so the farmer receives clear feedback.</p>
            <textarea
              required
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="mt-4 w-full rounded-lg border border-[#D4DAD0] px-3 py-2 text-sm"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setRejectReq(null)} className="rounded-lg border border-[#D4DAD0] px-4 py-2 text-xs font-medium">
                Cancel
              </button>
              <button type="submit" disabled={busyId === rejectReq.id} className="rounded-lg bg-[#B91C1C] px-4 py-2 text-xs font-semibold text-white">
                Confirm Rejection
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Schedule Collection Modal */}
      {scheduleReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C2F1B]/40 p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleScheduleSubmit} className="w-full max-w-md rounded-2xl border border-[#E2E6DE] bg-white p-6 shadow-xl space-y-4">
            <div>
              <p className="font-mono text-xs text-[#0F766E]">{scheduleReq.id}</p>
              <h2 className="font-display text-lg font-bold text-[#14231B]">Schedule Collection</h2>
              <p className="text-xs text-[#56645B]">
                {scheduleReq.farmerName} · {scheduleReq.crop} ({scheduleReq.expectedQuantityKg} kg)
              </p>
            </div>
            <div>
              <label htmlFor="sc-date" className="block text-xs font-medium text-[#14231B]">Collection date</label>
              <input id="sc-date" type="date" required value={collectionDate} onChange={(e) => setCollectionDate(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D4DAD0] px-3 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="sc-veh" className="block text-xs font-medium text-[#14231B]">Assign vehicle</label>
              <select id="sc-veh" value={selectedVehicleId} onChange={(e) => setSelectedVehicleId(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D4DAD0] bg-white px-3 py-2 text-sm">
                {vehicles.filter((v) => v.status !== 'Maintenance').map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.registrationNumber} — {v.type} ({v.capacityKg} kg) [{v.status}]
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="sc-op" className="block text-xs font-medium text-[#14231B]">Collection operator</label>
              <input id="sc-op" required value={operatorName} onChange={(e) => setOperatorName(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D4DAD0] px-3 py-2 text-sm" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setScheduleReq(null)} className="rounded-lg border border-[#D4DAD0] px-4 py-2 text-xs font-medium">
                Cancel
              </button>
              <button type="submit" disabled={busyId === scheduleReq.id} className="rounded-lg bg-[#14532D] px-4 py-2 text-xs font-semibold text-white">
                Save Schedule
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
