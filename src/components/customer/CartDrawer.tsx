import { useState, type FormEvent } from 'react';
import { ArrowLeft, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type { AuthUser, CustomerOrder, Product } from '../../types';
import { calculateCartTotals, formatINR } from '../../lib/domain';
import { apiRequest } from '../../lib/api';

export interface CartEntry {
  product: Product;
  quantity: number;
}

interface CartDrawerProps {
  open: boolean;
  items: CartEntry[];
  user: AuthUser | null;
  token: string | null;
  onClose: () => void;
  onUpdateQty: (product: Product, nextQty: number) => void;
  onClearCart: () => void;
  onOrderPlaced: (order: CustomerOrder) => void;
}

export function CartDrawer({
  open,
  items,
  user,
  token,
  onClose,
  onUpdateQty,
  onClearCart,
  onOrderPlaced,
}: CartDrawerProps) {
  const [step, setStep] = useState<'cart' | 'checkout'>('cart');
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '+91 98490 22001');
  const [address, setAddress] = useState(user?.location || 'Plot 42, Jubilee Hills Road 36, Hyderabad');
  const [deliverySlot, setDeliverySlot] = useState('Today · 5:00 PM – 7:00 PM');
  const [paymentMethod, setPaymentMethod] = useState<CustomerOrder['paymentMethod']>('UPI (Simulated)');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const totals = calculateCartTotals(
    items.map((it) => ({
      unitPrice: it.product.pricePerUnit,
      originalPrice: it.product.originalPrice,
      quantity: it.quantity,
    }))
  );

  const handleCheckout = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!customerName.trim() || !phone.trim() || !address.trim()) {
      setError('Please complete your name, phone number, and delivery address.');
      return;
    }
    setSubmitting(true);
    try {
      const order = await apiRequest<CustomerOrder>('/api/customer/orders', {
        method: 'POST',
        token,
        body: {
          customerName: customerName.trim(),
          email: user?.email || 'customer@agrisaathi.demo',
          phone: phone.trim(),
          address: address.trim(),
          deliverySlot,
          paymentMethod,
          items: items.map((it) => ({
            productId: it.product.id,
            quantity: it.quantity,
          })),
        },
      });
      onClearCart();
      setStep('cart');
      onOrderPlaced(order);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0C2F1B]/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart and checkout"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E2E6DE] px-5 py-4">
          <div className="flex items-center gap-2">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => setStep('cart')}
                aria-label="Back to cart"
                className="rounded-lg p-1 text-[#56645B] hover:bg-[#F0F2ED]"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <h2 className="font-display text-lg font-bold text-[#14231B]">
              {step === 'cart' ? `Your Basket (${items.reduce((s, i) => s + i.quantity, 0)})` : 'Checkout'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close basket"
            className="rounded-lg p-1.5 text-[#56645B] hover:bg-[#F0F2ED]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <ShoppingBag className="h-10 w-10 text-[#9CA69E]" />
            <p className="mt-3 font-display text-base font-semibold text-[#14231B]">Your basket is empty</p>
            <p className="mt-1 text-xs text-[#56645B]">
              Add fresh vegetables or fruits to see live batch allocation and checkout.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 rounded-lg bg-[#14532D] px-4 py-2 text-sm font-medium text-white hover:bg-[#0F3F22]"
            >
              Browse Produce
            </button>
          </div>
        ) : step === 'cart' ? (
          <>
            <div className="border-b border-[#E2E6DE] bg-[#F3F8F4] px-5 py-2.5 text-xs text-[#14532D]">
              {totals.freeDeliveryGap === 0
                ? 'Free cold-chain delivery unlocked for this order.'
                : `Add ${formatINR(totals.freeDeliveryGap)} more for free cold-chain delivery (₹299+).`}
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-3 divide-y divide-[#E2E6DE]">
              {items.map(({ product, quantity }) => (
                <div key={product.id} className="flex items-center justify-between gap-3 py-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#14231B]">{product.name}</p>
                    <p className="text-xs text-[#56645B] tabular-nums">
                      {product.unitLabel} · {formatINR(product.pricePerUnit)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center rounded-lg border border-[#D4DAD0] bg-white">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(product, quantity - 1)}
                        aria-label={`Decrease ${product.name}`}
                        className="px-2 py-1.5 text-[#14231B] hover:bg-[#F0F2ED]"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-[24px] text-center text-xs font-semibold tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(product, quantity + 1)}
                        aria-label={`Increase ${product.name}`}
                        className="px-2 py-1.5 text-[#14231B] hover:bg-[#F0F2ED]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <span className="w-14 text-right text-sm font-semibold text-[#14231B] tabular-nums">
                      {formatINR(product.pricePerUnit * quantity)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(product, 0)}
                      aria-label={`Remove ${product.name}`}
                      className="rounded p-1 text-[#56645B] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-[#E2E6DE] bg-[#FAFAF7] p-5">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-[#56645B]">
                  <span>Item subtotal</span>
                  <span className="tabular-nums">{formatINR(totals.subtotal)}</span>
                </div>
                {totals.discount > 0 && (
                  <div className="flex justify-between text-[#15803D]">
                    <span>Farm-direct savings</span>
                    <span className="tabular-nums">−{formatINR(totals.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#56645B]">
                  <span>Delivery charge</span>
                  <span className="tabular-nums">
                    {totals.deliveryCharge === 0 ? 'Free' : formatINR(totals.deliveryCharge)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#E2E6DE] pt-2.5 text-base font-bold text-[#14231B]">
                  <span>Total payable</span>
                  <span className="tabular-nums">{formatINR(totals.totalAmount)}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!customerName && user?.name) setCustomerName(user.name);
                  setStep('checkout');
                }}
                className="mt-4 w-full rounded-xl bg-[#14532D] px-4 py-3 text-sm font-semibold text-white hover:bg-[#0F3F22]"
              >
                Proceed to Checkout
              </button>
            </div>
          </>
        ) : (
          <form onSubmit={handleCheckout} className="flex flex-1 flex-col overflow-y-auto">
            <div className="flex-1 space-y-4 p-5">
              <div>
                <label htmlFor="co-name" className="block text-xs font-medium text-[#14231B]">
                  Full name
                </label>
                <input
                  id="co-name"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter delivery recipient name"
                  className="mt-1 w-full rounded-lg border border-[#D4DAD0] px-3 py-2 text-sm focus:border-[#14532D] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="co-phone" className="block text-xs font-medium text-[#14231B]">
                  Phone number
                </label>
                <input
                  id="co-phone"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D4DAD0] px-3 py-2 text-sm focus:border-[#14532D] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="co-address" className="block text-xs font-medium text-[#14231B]">
                  Delivery address
                </label>
                <textarea
                  id="co-address"
                  rows={2}
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D4DAD0] px-3 py-2 text-sm focus:border-[#14532D] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="co-slot" className="block text-xs font-medium text-[#14231B]">
                  Delivery time slot
                </label>
                <select
                  id="co-slot"
                  value={deliverySlot}
                  onChange={(e) => setDeliverySlot(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D4DAD0] bg-white px-3 py-2 text-sm focus:border-[#14532D] focus:outline-none"
                >
                  <option>Express · Within 45 minutes</option>
                  <option>Today · 5:00 PM – 7:00 PM</option>
                  <option>Tomorrow · 7:00 AM – 9:00 AM</option>
                </select>
              </div>
              <div>
                <label htmlFor="co-pay" className="block text-xs font-medium text-[#14231B]">
                  Payment method (simulated)
                </label>
                <select
                  id="co-pay"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as CustomerOrder['paymentMethod'])}
                  className="mt-1 w-full rounded-lg border border-[#D4DAD0] bg-white px-3 py-2 text-sm focus:border-[#14532D] focus:outline-none"
                >
                  <option value="UPI (Simulated)">UPI (Simulated)</option>
                  <option value="Card (Simulated)">Card (Simulated)</option>
                  <option value="Cash on Delivery (Simulated)">Cash on Delivery (Simulated)</option>
                </select>
                <p className="mt-1 text-[11px] text-[#56645B]">
                  No real payment is charged. Orders immediately reserve FEFO inventory in the shared database.
                </p>
              </div>

              {error && (
                <div role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
                  {error}
                </div>
              )}
            </div>

            <div className="border-t border-[#E2E6DE] bg-[#FAFAF7] p-5">
              <div className="mb-3 flex justify-between text-sm font-bold text-[#14231B]">
                <span>Order total</span>
                <span className="tabular-nums">{formatINR(totals.totalAmount)}</span>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-[#14532D] px-4 py-3 text-sm font-semibold text-white hover:bg-[#0F3F22] disabled:opacity-60"
              >
                {submitting ? 'Placing order...' : `Place Order — ${formatINR(totals.totalAmount)}`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
