import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { CheckCircle2, MapPin, Thermometer, Truck, X } from 'lucide-react';
import type { TransportAssignment, VehicleStatus } from '../../types';

interface TransportationViewProps {
  assignments: TransportAssignment[];
  onUpdateAssignment: (
    id: string,
    payload: { progressPct?: number; status?: VehicleStatus; tempC?: number; note?: string }
  ) => Promise<void>;
}

const STATUS_HEX: Record<VehicleStatus, string> = {
  'On Time': '#15803D',
  'In Transit': '#1D4ED8',
  Loading: '#0F766E',
  'Minor Delay': '#B45309',
  'Critical Delay': '#B91C1C',
  Completed: '#64748B',
};

export function TransportationView({ assignments, onUpdateAssignment }: TransportationViewProps) {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const [selectedId, setSelectedId] = useState<string>(assignments[0]?.id || '');
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [busy, setBusy] = useState(false);

  const filtered = assignments.filter((a) => statusFilter === 'All' || a.status === statusFilter);
  const selected = assignments.find((a) => a.id === selectedId) || filtered[0];

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapRef.current || leafletMapRef.current) return;
    const map = L.map(mapRef.current, { zoomControl: true }).setView([17.36, 78.42], 8);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);
    layerGroupRef.current = L.layerGroup().addTo(map);
    leafletMapRef.current = map;

    return () => {
      map.remove();
      leafletMapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Re-render routes & markers on updates
  useEffect(() => {
    const map = leafletMapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;
    group.clearLayers();

    filtered.forEach((a) => {
      const color = STATUS_HEX[a.status];
      const isSelected = a.id === selected?.id;

      // Dashed route line origin -> destination
      L.polyline(
        [
          [a.originLat, a.originLng],
          [a.destLat, a.destLng],
        ],
        {
          color,
          weight: isSelected ? 4 : 2,
          opacity: isSelected ? 0.9 : 0.45,
          dashArray: a.status === 'Completed' ? undefined : '6 6',
        }
      ).addTo(group);

      // Origin marker
      L.circleMarker([a.originLat, a.originLng], {
        radius: 5,
        color: '#14532D',
        fillColor: '#FFFFFF',
        fillOpacity: 1,
        weight: 2,
      })
        .bindTooltip(`Origin: ${a.origin}`)
        .addTo(group);

      // Destination marker
      L.circleMarker([a.destLat, a.destLng], {
        radius: 6,
        color: '#14231B',
        fillColor: '#14532D',
        fillOpacity: 1,
        weight: 2,
      })
        .bindTooltip(`Hub: ${a.destination}`)
        .addTo(group);

      // Vehicle marker
      const marker = L.circleMarker([a.currentLat, a.currentLng], {
        radius: isSelected ? 10 : 8,
        color: '#FFFFFF',
        weight: 2.5,
        fillColor: color,
        fillOpacity: 1,
      }).addTo(group);

      marker.bindPopup(
        `<div style="font-size:12px;line-height:1.4">
          <strong>${a.vehicleNumber}</strong> (${a.status})<br/>
          ${a.crop} · ${a.quantityKg} kg<br/>
          Temp: ${a.tempC}°C (simulated)<br/>
          ${a.origin} → ${a.destination}
        </div>`
      );
      marker.on('click', () => {
        setSelectedId(a.id);
        setDrawerOpen(true);
      });
    });

    if (selected) {
      map.panTo([selected.currentLat, selected.currentLng], { animate: true, duration: 0.4 });
    }
  }, [filtered, selected?.id, selected?.currentLat, selected?.currentLng]);

  const advanceVehicle = async (a: TransportAssignment) => {
    setBusy(true);
    try {
      const nextProgress = Math.min(100, a.progressPct + 25);
      await onUpdateAssignment(a.id, {
        progressPct: nextProgress,
        status: nextProgress >= 100 ? 'Completed' : 'In Transit',
        tempC: a.crop === 'Spinach' ? 1.8 : a.tempC,
        note:
          nextProgress >= 100
            ? 'Arrived at destination cold storage hub (simulated).'
            : `Advanced simulated position to ${nextProgress}% along route.`,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#14231B]">Transportation Tracking</h1>
          <p className="mt-0.5 text-sm text-[#56645B]">
            Simulated fleet positions, route corridors, and cold-chain temperature telemetry across Telangana &amp; Hyderabad.
          </p>
        </div>
        <span className="rounded-lg border border-[#E2E6DE] bg-white px-3 py-1.5 text-xs font-medium text-[#56645B]">
          Simulated coordinates — no live GPS hardware connected
        </span>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#ECEFE9] p-1 w-fit">
        {['All', 'In Transit', 'On Time', 'Loading', 'Minor Delay', 'Critical Delay', 'Completed'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              statusFilter === st ? 'bg-white text-[#14231B] shadow-sm' : 'text-[#56645B] hover:text-[#14231B]'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Map Canvas */}
        <div className="overflow-hidden rounded-2xl border border-[#E2E6DE] bg-white lg:col-span-7">
          <div ref={mapRef} className="h-[440px] w-full" data-testid="transport-map" />
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E6DE] px-4 py-2.5 text-[11px] text-[#56645B]">
            <div className="flex flex-wrap items-center gap-3">
              {Object.entries(STATUS_HEX).map(([label, color]) => (
                <span key={label} className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
                  {label}
                </span>
              ))}
            </div>
            <span>Click any marker for trip details</span>
          </div>
        </div>

        {/* Vehicle Fleet List */}
        <div className="space-y-3 lg:col-span-5 max-h-[490px] overflow-y-auto pr-1">
          {filtered.map((a) => {
            const isSelected = selected?.id === a.id;
            return (
              <div
                key={a.id}
                className={`rounded-xl border p-4 transition-colors ${
                  isSelected ? 'border-[#14532D] bg-[#F3F8F4]' : 'border-[#E2E6DE] bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-sm font-bold text-[#14231B]">{a.vehicleNumber}</p>
                    <p className="text-xs text-[#56645B]">
                      {a.driverName} · {a.crop} ({a.quantityKg} kg)
                    </p>
                  </div>
                  <span className="text-xs font-semibold" style={{ color: STATUS_HEX[a.status] }}>
                    {a.status}
                  </span>
                </div>

                <div className="mt-2.5 flex items-center justify-between text-xs text-[#56645B]">
                  <span className="truncate">{a.origin} → {a.destination}</span>
                  <span className="font-mono font-semibold text-[#14231B] tabular-nums">{a.tempC}°C</span>
                </div>

                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E2E6DE]">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${a.progressPct}%`, backgroundColor: STATUS_HEX[a.status] }}
                  />
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-[#56645B] tabular-nums">
                    {a.distanceRemainingKm} km left · ETA {a.eta}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(a.id);
                        setDrawerOpen(true);
                      }}
                      className="rounded-md border border-[#D4DAD0] bg-white px-2.5 py-1 font-medium text-[#14231B] hover:bg-[#F0F2ED]"
                    >
                      Details
                    </button>
                    {a.status !== 'Completed' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => advanceVehicle(a)}
                        className="rounded-md bg-[#14532D] px-2.5 py-1 font-medium text-white hover:bg-[#0F3F22] disabled:opacity-50"
                      >
                        Advance
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Vehicle Details Drawer */}
      {drawerOpen && selected && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#0C2F1B]/35 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Vehicle trip details"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <div className="flex h-full w-full max-w-md flex-col bg-white p-6 shadow-2xl overflow-y-auto">
            <div className="flex items-start justify-between border-b border-[#E2E6DE] pb-4">
              <div>
                <p className="font-mono text-xs text-[#14532D]">{selected.batchId}</p>
                <h2 className="font-display text-xl font-bold text-[#14231B]">{selected.vehicleNumber}</h2>
                <p className="text-xs text-[#56645B]">{selected.driverName} · {selected.driverPhone}</p>
              </div>
              <button type="button" onClick={() => setDrawerOpen(false)} aria-label="Close drawer" className="rounded-lg p-1.5 hover:bg-[#F0F2ED]">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-[#F5F7F4] p-3">
                <p className="text-[#56645B]">Status</p>
                <p className="mt-1 font-semibold" style={{ color: STATUS_HEX[selected.status] }}>{selected.status}</p>
              </div>
              <div className="rounded-xl bg-[#F5F7F4] p-3">
                <p className="text-[#56645B] flex items-center gap-1"><Thermometer className="h-3.5 w-3.5" /> Reefer Temp</p>
                <p className="mt-1 font-mono font-semibold text-[#14231B] tabular-nums">{selected.tempC}°C (sim)</p>
              </div>
              <div className="rounded-xl bg-[#F5F7F4] p-3">
                <p className="text-[#56645B]">Cargo</p>
                <p className="mt-1 font-semibold text-[#14231B]">{selected.crop} · {selected.quantityKg} kg</p>
              </div>
              <div className="rounded-xl bg-[#F5F7F4] p-3">
                <p className="text-[#56645B]">Distance remaining</p>
                <p className="mt-1 font-mono font-semibold text-[#14231B] tabular-nums">{selected.distanceRemainingKm} / {selected.distanceKm} km</p>
              </div>
            </div>

            {selected.delayReason && (
              <div className="mt-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#B91C1C]">
                <strong>Alert:</strong> {selected.delayReason}
              </div>
            )}

            <div className="mt-5">
              <h3 className="text-xs font-semibold text-[#14231B]">Simulated Travel History</h3>
              <div className="mt-3 space-y-3 border-l border-[#E2E6DE] pl-4">
                {selected.events.map((ev, idx) => (
                  <div key={idx} className="relative text-xs">
                    <span className="absolute -left-[21px] top-1 h-2 w-2 rounded-full bg-[#14532D]" />
                    <p className="font-semibold text-[#14231B]">
                      {ev.location}{' '}
                      <span className="font-mono font-normal text-[#56645B]">· {ev.timestamp}</span>
                    </p>
                    <p className="mt-0.5 text-[#56645B]">
                      {ev.note} {ev.tempC !== undefined ? `(${ev.tempC}°C)` : ''}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-auto pt-6 space-y-2">
              {selected.status !== 'Completed' ? (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => advanceVehicle(selected)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#14532D] px-3 py-2.5 text-xs font-semibold text-white hover:bg-[#0F3F22]"
                  >
                    <Truck className="h-3.5 w-3.5" /> Advance 25%
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await onUpdateAssignment(selected.id, {
                          progressPct: 100,
                          status: 'Completed',
                          note: 'Unloaded into destination cold storage facility (simulated).',
                        });
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#14532D] bg-white px-3 py-2.5 text-xs font-semibold text-[#14532D] hover:bg-[#F3F8F4]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Mark Arrived
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-lg bg-[#F3F8F4] px-3 py-2.5 text-xs font-medium text-[#15803D]">
                  <MapPin className="h-4 w-4" /> Journey completed and batch stored at facility.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
