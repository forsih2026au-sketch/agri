import { useState } from 'react';
import { CheckCircle2, MapPin, Package, Search, Truck } from 'lucide-react';
import type { CustomerOrder } from '../../types';
import { ORDER_STATUS_STEPS, formatDateTimeShort, formatINR } from '../../lib/domain';

interface OrderTrackingViewProps {
  orders: CustomerOrder[];
  loading: boolean;
  onBackToShop: () => void;
  onRefresh: () => void;
}

export function OrderTrackingView({
  orders,
  loading,
  onBackToShop,
  onRefresh,
}: OrderTrackingViewProps) {
  const [searchId, setSearchId] = useState('');
  const filtered = orders.filter((o) =>
    searchId.trim()
      ? o.id.toLowerCase().includes(searchId.trim().toLowerCase()) ||
        o.items.some((i) => i.productName.toLowerCase().includes(searchId.trim().toLowerCase()))
      : true
  );
  const [selectedId, setSelectedId] = useState<string>(orders[0]?.id || '');
  const activeOrder = filtered.find((o) => o.id === selectedId) || filtered[0];

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E6DE] pb-5">
        <div>
          <p className="text-xs font-medium text-[#15803D]">Traceable Fulfillment</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#14231B]">Track Your Orders</h1>
          <p className="mt-1 text-sm text-[#56645B]">
            Follow live status updates from Operations and inspect the exact farm batch allocated to each item.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            className="rounded-lg border border-[#D4DAD0] bg-white px-3.5 py-2 text-xs font-medium text-[#14231B] hover:bg-[#F0F2ED]"
          >
            Refresh Status
          </button>
          <button
            type="button"
            onClick={onBackToShop}
            className="rounded-lg bg-[#14532D] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#0F3F22]"
          >
            Continue Shopping
          </button>
        </div>
      </div>

      <div className="mt-5 flex items-center gap-2 max-w-sm rounded-lg border border-[#D4DAD0] bg-white px-3 py-2">
        <Search className="h-4 w-4 text-[#56645B]" />
        <input
          type="search"
          value={searchId}
          onChange={(e) => setSearchId(e.target.value)}
          placeholder="Search order ID or produce name..."
          aria-label="Search orders"
          className="w-full bg-transparent text-sm text-[#14231B] focus:outline-none"
        />
      </div>

      {loading ? (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="h-64 animate-pulse rounded-2xl bg-[#ECEEE9]" />
          <div className="h-64 animate-pulse rounded-2xl bg-[#ECEEE9] lg:col-span-2" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-[#E2E6DE] bg-white p-10 text-center">
          <Package className="mx-auto h-9 w-9 text-[#9CA69E]" />
          <p className="mt-3 font-display text-base font-semibold text-[#14231B]">No orders found</p>
          <p className="mt-1 text-xs text-[#56645B]">
            Place a simulated order from the storefront to inspect its timeline and batch origin here.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left: Orders List */}
          <div className="space-y-2.5">
            {filtered.map((order) => {
              const isSelected = activeOrder?.id === order.id;
              return (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => setSelectedId(order.id)}
                  className={`w-full rounded-xl border p-4 text-left transition-colors ${
                    isSelected
                      ? 'border-[#14532D] bg-[#F3F8F4]'
                      : 'border-[#E2E6DE] bg-white hover:border-[#BFC7B9]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#14231B]">{order.id}</span>
                    <span
                      className={`text-xs font-semibold ${
                        order.status === 'Delivered'
                          ? 'text-[#15803D]'
                          : order.status === 'Cancelled'
                          ? 'text-[#B91C1C]'
                          : 'text-[#1D4ED8]'
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#56645B] truncate">
                    {order.items.map((i) => `${i.productName} ×${i.quantity}`).join(', ')}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span className="text-[#56645B]">{order.estimatedDelivery}</span>
                    <span className="font-semibold text-[#14231B] tabular-nums">
                      {formatINR(order.totalAmount)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Active Order Timeline & Batch Traceability */}
          {activeOrder && (
            <div className="rounded-2xl border border-[#E2E6DE] bg-white p-6 lg:col-span-2">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E6DE] pb-4">
                <div>
                  <p className="font-mono text-xs font-semibold text-[#14532D]">{activeOrder.id}</p>
                  <h2 className="mt-0.5 font-display text-xl font-bold text-[#14231B]">
                    {activeOrder.status}
                  </h2>
                  <p className="mt-1 text-xs text-[#56645B]">
                    {activeOrder.address} · {activeOrder.deliverySlot}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-[#56645B]">Estimated arrival</p>
                  <p className="text-sm font-semibold text-[#14231B]">{activeOrder.estimatedDelivery}</p>
                  <p className="mt-1 text-xs text-[#56645B] tabular-nums">
                    {formatINR(activeOrder.totalAmount)} · {activeOrder.paymentStatus}
                  </p>
                </div>
              </div>

              {/* 6-step Horizontal Progress Timeline */}
              {activeOrder.status !== 'Cancelled' && (
                <div className="mt-6">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    {ORDER_STATUS_STEPS.map((st, idx) => {
                      const currentIdx = ORDER_STATUS_STEPS.indexOf(activeOrder.status);
                      const done = idx <= currentIdx;
                      return (
                        <div
                          key={st}
                          className={`rounded-xl border p-3 ${
                            done
                              ? 'border-[#14532D]/30 bg-[#F3F8F4]'
                              : 'border-[#E2E6DE] bg-[#FAFAF7]'
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            {idx === 4 ? (
                              <Truck className={`h-3.5 w-3.5 ${done ? 'text-[#14532D]' : 'text-[#9CA69E]'}`} />
                            ) : (
                              <CheckCircle2 className={`h-3.5 w-3.5 ${done ? 'text-[#14532D]' : 'text-[#9CA69E]'}`} />
                            )}
                            <span className="font-mono text-[10px] text-[#56645B]">{idx + 1}</span>
                          </div>
                          <p className={`mt-1.5 text-[11px] font-semibold leading-tight ${done ? 'text-[#14231B]' : 'text-[#56645B]'}`}>
                            {st}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Items & Traceable Batches */}
              <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <h3 className="text-xs font-semibold text-[#14231B]">Ordered Items</h3>
                  <div className="mt-2.5 divide-y divide-[#E2E6DE] rounded-xl border border-[#E2E6DE]">
                    {activeOrder.items.map((it) => (
                      <div key={it.productId} className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                        <div>
                          <p className="font-medium text-[#14231B]">{it.productName}</p>
                          <p className="text-[#56645B] tabular-nums">
                            {it.unitLabel} × {it.quantity}
                          </p>
                        </div>
                        <span className="font-semibold text-[#14231B] tabular-nums">
                          {formatINR(it.lineTotal)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-[#14231B]">Batch Origin &amp; Traceability</h3>
                  {activeOrder.allocations.length === 0 ? (
                    <p className="mt-2.5 text-xs text-[#56645B]">Batch allocation pending confirmation.</p>
                  ) : (
                    <div className="mt-2.5 space-y-2">
                      {activeOrder.allocations.map((alloc, i) => (
                        <div key={i} className="rounded-xl border border-[#E2E6DE] bg-[#F7F8F5] px-3.5 py-2.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-semibold text-[#14532D]">{alloc.batchId}</span>
                            <span className="font-medium text-[#14231B] tabular-nums">{alloc.allocatedKg} kg</span>
                          </div>
                          <p className="mt-1 flex items-center gap-1 text-[#56645B]">
                            <MapPin className="h-3 w-3 shrink-0" />
                            {alloc.farmerName} · {alloc.origin}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Event Log */}
              <div className="mt-6 border-t border-[#E2E6DE] pt-4">
                <h3 className="text-xs font-semibold text-[#14231B]">Fulfillment History</h3>
                <div className="mt-2.5 space-y-2">
                  {activeOrder.timeline.map((t, i) => (
                    <div key={i} className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                      <span className="font-medium text-[#14231B]">
                        {t.status} <span className="font-normal text-[#56645B]">— {t.note}</span>
                      </span>
                      <span className="font-mono text-[11px] text-[#56645B] tabular-nums">
                        {formatDateTimeShort(t.timestamp)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
