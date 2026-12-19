import { ArrowRight, CheckCircle2, Clock, MapPin, Package, Plus, Minus, Thermometer, X } from 'lucide-react';
import type { CropStorageProfile, ProduceBatch, Product, StorageCompartment, Warehouse } from '../../types';
import { daysUntil, formatDateShort, formatDateTimeShort, formatINR } from '../../lib/domain';
import { ProduceVisual } from '../ProduceVisual';

interface ProductDetailModalProps {
  product: Product | null;
  batches: ProduceBatch[];
  cropProfile?: CropStorageProfile;
  warehouses: Warehouse[];
  compartments: StorageCompartment[];
  cartQuantity: number;
  onClose: () => void;
  onUpdateQty: (product: Product, nextQty: number) => void;
}

export function ProductDetailModal({
  product,
  batches,
  cropProfile,
  warehouses,
  compartments,
  cartQuantity,
  onClose,
  onUpdateQty,
}: ProductDetailModalProps) {
  if (!product) return null;

  const matchingBatches = batches
    .filter((b) => b.crop.toLowerCase() === product.cropKey.toLowerCase())
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
  const activeBatch = matchingBatches.find((b) => b.quantityAvailableKg > 0) || matchingBatches[0];
  const cmp = activeBatch ? compartments.find((c) => c.id === activeBatch.compartmentId) : undefined;
  const wh = activeBatch ? warehouses.find((w) => w.id === activeBatch.warehouseId) : undefined;
  const remainingDays = activeBatch
    ? Math.max(0, daysUntil(activeBatch.expiryDate, new Date('2026-12-18T00:00:00Z')))
    : cropProfile?.baseShelfLifeDays ?? 7;
  const discountPct =
    product.originalPrice > product.pricePerUnit
      ? Math.round(((product.originalPrice - product.pricePerUnit) / product.originalPrice) * 100)
      : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C2F1B]/45 p-3 sm:p-6 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#E2E6DE] bg-white shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="sticky top-4 float-right mr-4 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-[#E2E6DE] bg-white/95 text-[#14231B] shadow-sm hover:bg-[#F0F2ED]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Left: Produce visual */}
          <div className="p-5 md:p-6">
            <ProduceVisual product={product} className="aspect-[4/3] w-full rounded-2xl" />
            <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-[#F5F7F4] p-2.5">
                <p className="text-[#56645B]">Calories</p>
                <p className="mt-0.5 font-semibold text-[#14231B] tabular-nums">{product.nutrition.calories}</p>
              </div>
              <div className="rounded-xl bg-[#F5F7F4] p-2.5">
                <p className="text-[#56645B]">Fiber</p>
                <p className="mt-0.5 font-semibold text-[#14231B] tabular-nums">{product.nutrition.fiber}</p>
              </div>
              <div className="rounded-xl bg-[#F5F7F4] p-2.5">
                <p className="text-[#56645B]">Key vitamin</p>
                <p className="mt-0.5 font-semibold text-[#14231B]">{product.nutrition.vitamin}</p>
              </div>
              <div className="rounded-xl bg-[#F5F7F4] p-2.5">
                <p className="text-[#56645B]">Minerals</p>
                <p className="mt-0.5 font-semibold text-[#14231B]">{product.nutrition.minerals}</p>
              </div>
            </div>
          </div>

          {/* Right: Contiguous Purchase Module */}
          <div className="flex flex-col justify-between border-t border-[#E2E6DE] p-5 md:border-l md:border-t-0 md:p-6">
            <div>
              <p className="text-xs font-medium text-[#56645B]">
                {product.category === 'vegetable' ? 'Fresh Vegetable' : 'Fresh Fruit'} · {product.unitLabel}
              </p>
              <h2 id="pdp-title" className="mt-1 font-display text-2xl font-bold text-[#14231B]">
                {product.name}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#56645B]">{product.description}</p>

              <div className="mt-4 flex items-baseline gap-2.5">
                <span className="font-display text-2xl font-bold text-[#14231B] tabular-nums">
                  {formatINR(product.pricePerUnit)}
                </span>
                {discountPct > 0 && (
                  <>
                    <span className="text-sm text-[#56645B] line-through tabular-nums">
                      {formatINR(product.originalPrice)}
                    </span>
                    <span className="text-xs font-semibold text-[#15803D]">{discountPct}% off</span>
                  </>
                )}
              </div>

              {/* Active Batch Summary */}
              {activeBatch && (
                <div className="mt-4 space-y-2 border-y border-[#E2E6DE] py-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#56645B]">Batch ID</span>
                    <span className="font-mono font-medium text-[#14231B]">{activeBatch.id}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#56645B]">Origin farm</span>
                    <span className="font-medium text-[#14231B]">
                      {activeBatch.farmerName} · {activeBatch.village}, {activeBatch.district}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#56645B]">Harvest date</span>
                    <span className="font-medium text-[#14231B] tabular-nums">
                      {formatDateShort(activeBatch.harvestDate)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#56645B]">Quality grade</span>
                    <span className="font-medium text-[#14231B]">{activeBatch.qualityGrade}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#56645B]">Current storage</span>
                    <span className="font-medium text-[#14231B] tabular-nums">
                      {cmp ? `${cmp.temperatureC}°C · ${cmp.humidityPct}% RH` : 'Cold hub active'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#56645B]">Estimated remaining shelf life</span>
                    <span className={`font-semibold tabular-nums ${remainingDays <= 2 ? 'text-[#B45309]' : 'text-[#15803D]'}`}>
                      ~{remainingDays} days ({activeBatch.status})
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4">
              {cartQuantity > 0 ? (
                <div className="flex items-center justify-between rounded-xl border border-[#14532D] bg-[#F3F8F4] px-3 py-2">
                  <button
                    type="button"
                    onClick={() => onUpdateQty(product, cartQuantity - 1)}
                    aria-label={`Decrease quantity of ${product.name}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#14532D] shadow-sm hover:bg-[#E7F3EB]"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="text-sm font-semibold text-[#14231B] tabular-nums">
                    {cartQuantity} in cart · {formatINR(cartQuantity * product.pricePerUnit)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateQty(product, cartQuantity + 1)}
                    aria-label={`Increase quantity of ${product.name}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#14532D] text-white hover:bg-[#0F3F22]"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onUpdateQty(product, 1)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#14532D] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0F3F22]"
                >
                  <Plus className="h-4 w-4" />
                  Add to Cart — {formatINR(product.pricePerUnit)}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Know Your Produce — Farm to Home Journey */}
        <div className="border-t border-[#E2E6DE] bg-[#FAFAF7] p-5 md:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-bold text-[#14231B]">
                Know Your Produce — Farm to Home Journey
              </h3>
              <p className="mt-0.5 text-xs text-[#56645B]">
                Chronological batch lineage linking harvest, transport, storage, and freshness estimates.
              </p>
            </div>
            <span className="text-xs text-[#56645B]">
              {wh ? `${wh.name}` : 'Hyderabad Central Distribution'}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {(activeBatch?.journey ?? []).map((ev, idx) => {
              const Icon =
                idx === 0
                  ? MapPin
                  : idx === 1
                  ? CheckCircle2
                  : idx === 2
                  ? ArrowRight
                  : idx === 3
                  ? Thermometer
                  : Clock;
              const isEstimated = ev.recordType === 'estimated';
              return (
                <div
                  key={idx}
                  className={`rounded-xl border p-3.5 ${
                    isEstimated
                      ? 'border-dashed border-[#C7CFC2] bg-[#F5F7F3]'
                      : 'border-[#E2E6DE] bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <Icon className={`h-4 w-4 ${isEstimated ? 'text-[#B45309]' : 'text-[#14532D]'}`} />
                    <span
                      className={`text-[10px] font-medium ${
                        isEstimated ? 'text-[#B45309]' : 'text-[#15803D]'
                      }`}
                    >
                      {isEstimated ? 'Estimated' : 'Demo Record'}
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs font-semibold text-[#14231B]">{ev.stage}</p>
                  <p className="mt-1 text-[11px] leading-snug text-[#56645B]">{ev.location}</p>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#56645B]">{ev.details}</p>
                  <p className="mt-2 font-mono text-[10px] text-[#56645B] tabular-nums">
                    {formatDateTimeShort(ev.timestamp)}
                  </p>
                </div>
              );
            })}
          </div>

          {cropProfile && (
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#56645B]">
              <span className="flex items-center gap-1">
                <Package className="h-3.5 w-3.5 text-[#14532D]" />
                Recommended storage for {cropProfile.crop}: {cropProfile.minTempC}–{cropProfile.maxTempC}°C ·{' '}
                {cropProfile.minHumidityPct}–{cropProfile.maxHumidityPct}% RH
              </span>
              <span aria-hidden="true">·</span>
              <span>{cropProfile.notes}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
