import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { CollectionStatus, HarvestRecord, Vehicle } from '../../types';
import { COLLECTION_STATUS_STEPS, formatDateShort } from '../../lib/domain';

interface HarvestManagementViewProps {
  harvests: HarvestRecord[];
  vehicles: Vehicle[];
  onUpdateStatus: (id: string, status: CollectionStatus, collectedQuantityKg?: number) => Promise<void>;
  onNavigateTransport: () => void;
}

export function HarvestManagementView({
  harvests,
  vehicles,
  onUpdateStatus,
  onNavigateTransport,
}: HarvestManagementViewProps) {
  const [busyId, setBusyId] = useState<string | null>(null);

  const getNextStatus = (current: CollectionStatus): CollectionStatus | null => {
    const idx = COLLECTION_STATUS_STEPS.indexOf(current);
    if (idx === -1 || idx >= COLLECTION_STATUS_STEPS.length - 1) return null;
    return COLLECTION_STATUS_STEPS[idx + 1];
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#14231B]">Harvest Management</h1>
          <p className="mt-0.5 text-sm text-[#56645B]">
            Advance accepted requests from scheduling to collection. Marking a lot <strong>Collected</strong> creates a traceable batch ID and transport trip.
          </p>
        </div>
        <button
          type="button"
          onClick={onNavigateTransport}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DAD0] bg-white px-3.5 py-2 text-xs font-medium text-[#14231B] hover:bg-[#F0F2ED]"
        >
          Transportation Tracking <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#E2E6DE] bg-white">
        <table className="w-full min-w-[860px] text-left text-xs">
          <thead>
            <tr className="border-b border-[#E2E6DE] bg-[#F7F8F5] text-[#56645B]">
              <th className="px-4 py-3 font-semibold">Collection Ref</th>
              <th className="px-4 py-3 font-semibold">Farmer &amp; Origin</th>
              <th className="px-4 py-3 font-semibold">Crop</th>
              <th className="px-4 py-3 font-semibold text-right">Accepted Qty</th>
              <th className="px-4 py-3 font-semibold">Vehicle</th>
              <th className="px-4 py-3 font-semibold">Batch ID</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold text-right">Update</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E6DE]">
            {harvests.map((h) => {
              const veh = vehicles.find((v) => v.id === h.vehicleId);
              const nextStatus = getNextStatus(h.status);
              return (
                <tr key={h.id} className="hover:bg-[#FAFAF7]">
                  <td className="px-4 py-3">
                    <p className="font-mono font-semibold text-[#14231B]">{h.collectionRefId}</p>
                    <p className="text-[11px] text-[#56645B]">{formatDateShort(h.scheduledDate)}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#14231B]">{h.farmerName}</p>
                    <p className="text-[11px] text-[#56645B]">{h.village}, {h.district}</p>
                  </td>
                  <td className="px-4 py-3 font-medium text-[#14231B]">{h.crop}</td>
                  <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">
                    {h.acceptedQuantityKg.toLocaleString('en-IN')} kg
                  </td>
                  <td className="px-4 py-3 text-[#56645B]">
                    {veh ? (
                      <>
                        <p className="font-mono text-[#14231B]">{veh.registrationNumber}</p>
                        <p className="text-[11px]">{h.operatorName || veh.driverName}</p>
                      </>
                    ) : (
                      <span>Unassigned</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono font-semibold text-[#14532D]">
                    {h.batchId || 'Pending collection'}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`font-semibold ${
                        h.status === 'Received at Collection Centre' || h.status === 'Collected'
                          ? 'text-[#15803D]'
                          : h.status === 'Collection Started'
                          ? 'text-[#1D4ED8]'
                          : 'text-[#B45309]'
                      }`}
                    >
                      {h.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {nextStatus ? (
                      <button
                        type="button"
                        disabled={busyId === h.id}
                        onClick={async () => {
                          setBusyId(h.id);
                          try {
                            await onUpdateStatus(h.id, nextStatus, h.acceptedQuantityKg);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="rounded-md bg-[#14532D] px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-[#0F3F22] disabled:opacity-50 whitespace-nowrap"
                      >
                        Mark {nextStatus === 'Received at Collection Centre' ? 'Received' : nextStatus}
                      </button>
                    ) : (
                      <span className="text-[11px] text-[#15803D] font-medium">Done</span>
                    )}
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
