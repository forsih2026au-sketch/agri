import { useMemo, useState } from 'react';
import {
  ArrowRight,
  MapPin,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sprout,
  User,
} from 'lucide-react';
import type {
  AuthUser,
  CropStorageProfile,
  CustomerOrder,
  ProduceBatch,
  Product,
  StorageCompartment,
  Warehouse,
} from '../../types';
import { daysUntil, formatINR } from '../../lib/domain';
import { ProduceVisual } from '../ProduceVisual';
import { ProductDetailModal } from './ProductDetailModal';
import { CartDrawer, type CartEntry } from './CartDrawer';
import { OrderTrackingView } from './OrderTrackingView';

const HERO_IMAGE = '/src/assets/images/hero_fresh_harvest_1797639557145.jpg';

interface CustomerPortalProps {
  products: Product[];
  cropProfiles: CropStorageProfile[];
  batches: ProduceBatch[];
  warehouses: Warehouse[];
  compartments: StorageCompartment[];
  orders: CustomerOrder[];
  ordersLoading: boolean;
  user: AuthUser | null;
  token: string | null;
  onOpenAuth: (portal: 'customer' | 'admin') => void;
  onOpenAdmin: () => void;
  onOpenFarmerRequest: () => void;
  onLogout: () => void;
  onOrderPlaced: (order: CustomerOrder) => void;
  onRefreshOrders: () => void;
}

type CategoryFilter = 'all' | 'vegetable' | 'fruit' | 'best_seller' | 'fresh_arrival' | 'seasonal';

export function CustomerPortal({
  products,
  cropProfiles,
  batches,
  warehouses,
  compartments,
  orders,
  ordersLoading,
  user,
  token,
  onOpenAuth,
  onOpenAdmin,
  onOpenFarmerRequest,
  onLogout,
  onOrderPlaced,
  onRefreshOrders,
}: CustomerPortalProps) {
  const [view, setView] = useState<'shop' | 'orders'>('shop');
  const [location, setLocation] = useState('Jubilee Hills, Hyderabad');
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const profileMap = useMemo(() => new Map(cropProfiles.map((p) => [p.crop, p])), [cropProfiles]);

  const getBatchFreshness = (cropKey: string) => {
    const matching = batches
      .filter((b) => b.crop.toLowerCase() === cropKey.toLowerCase() && b.quantityAvailableKg > 0)
      .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
    const lead = matching[0];
    if (!lead) return { label: 'Restocking', days: 0, availableKg: 0, origin: 'Telangana belt' };
    const totalKg = matching.reduce((s, b) => s + b.quantityAvailableKg, 0);
    const days = Math.max(1, daysUntil(lead.expiryDate, new Date('2026-12-18T00:00:00Z')));
    return {
      label: days <= 2 ? `Dispatch fast · ~${days}d` : `Fresh · ~${days}d shelf`,
      days,
      availableKg: Math.round(totalKg),
      origin: `${lead.village}, ${lead.district}`,
      urgent: days <= 2,
    };
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (category === 'vegetable' && p.category !== 'vegetable') return false;
      if (category === 'fruit' && p.category !== 'fruit') return false;
      if (category === 'best_seller' && p.featuredGroup !== 'best_seller') return false;
      if (category === 'fresh_arrival' && p.featuredGroup !== 'fresh_arrival') return false;
      if (category === 'seasonal' && p.featuredGroup !== 'seasonal') return false;
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          p.cropKey.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, category, searchQuery]);

  const cartEntries: CartEntry[] = useMemo(() => {
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const product = products.find((p) => p.id === id);
        return product ? { product, quantity: qty } : null;
      })
      .filter((x): x is CartEntry => Boolean(x));
  }, [cart, products]);

  const totalCartItems = cartEntries.reduce((s, e) => s + e.quantity, 0);

  const updateQty = (product: Product, nextQty: number) => {
    setCart((prev) => {
      const next = { ...prev };
      if (nextQty <= 0) {
        delete next[product.id];
      } else {
        next[product.id] = Math.min(25, nextQty);
      }
      return next;
    });
  };

  const jumpToCategory = (cat: CategoryFilter) => {
    setView('shop');
    setCategory(cat);
    const el = document.getElementById('catalog-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#FAFAF7] text-[#14231B]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-[#E2E6DE] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => {
              setView('shop');
              setCategory('all');
              setSearchQuery('');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-display text-xl font-extrabold tracking-tight text-[#14532D] whitespace-nowrap shrink-0"
          >
            AgriSaathi
          </button>

          {/* Zone 2: 4 concise single-line navigation links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#56645B]" aria-label="Primary">
            <button
              type="button"
              onClick={() => jumpToCategory('all')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#14532D] ${
                view === 'shop' && category === 'all' ? 'text-[#14532D] underline underline-offset-8' : ''
              }`}
            >
              Shop
            </button>
            <button
              type="button"
              onClick={() => jumpToCategory('vegetable')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#14532D] ${
                view === 'shop' && category === 'vegetable' ? 'text-[#14532D] underline underline-offset-8' : ''
              }`}
            >
              Vegetables
            </button>
            <button
              type="button"
              onClick={() => jumpToCategory('fruit')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#14532D] ${
                view === 'shop' && category === 'fruit' ? 'text-[#14532D] underline underline-offset-8' : ''
              }`}
            >
              Fruits
            </button>
            <button
              type="button"
              onClick={() => {
                setView('orders');
                onRefreshOrders();
              }}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#14532D] ${
                view === 'orders' ? 'text-[#14532D] underline underline-offset-8' : ''
              }`}
            >
              Track Order
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Open shopping basket with ${totalCartItems} items`}
            className="flex items-center gap-2 rounded-lg bg-[#14532D] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0F3F22] whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Basket</span>
            {totalCartItems > 0 && (
              <span className="font-mono tabular-nums text-[#DCFCE7]">({totalCartItems})</span>
            )}
          </button>
        </div>
      </header>

      {view === 'orders' ? (
        <OrderTrackingView
          orders={orders}
          loading={ordersLoading}
          onBackToShop={() => setView('shop')}
          onRefresh={onRefreshOrders}
        />
      ) : (
        <main>
          {/* Editorial Split Hero */}
          <section className="mx-auto max-w-7xl px-4 pt-6 pb-8 sm:px-6 lg:pt-10 lg:pb-12">
            <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
              <div className="flex flex-col justify-center lg:col-span-5">
                <p className="text-xs font-semibold tracking-wide text-[#15803D]">
                  From Farm to Freshness
                </p>
                <h1 className="mt-3 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-[#14231B] sm:text-5xl [text-wrap:balance]">
                  Fresh harvest, traced from field to kitchen.
                </h1>
                <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[#56645B]">
                  Shop farm-direct vegetables and seasonal fruits monitored through cold-chain storage,
                  first-expiring batch dispatch, and transparent origin history.
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => jumpToCategory('all')}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#14532D] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0F3F22]"
                  >
                    Shop Today&apos;s Harvest
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (user?.role === 'admin') onOpenAdmin();
                      else onOpenAuth('admin');
                    }}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#D4DAD0] bg-white px-5 py-3 text-sm font-semibold text-[#14231B] transition-colors hover:bg-[#F0F2ED]"
                  >
                    <ShieldCheck className="h-4 w-4 text-[#14532D]" />
                    Admin Operations
                  </button>
                </div>
                <p className="mt-5 text-xs text-[#56645B]">
                  25 Telangana &amp; regional partner farms · 5 cold-storage hubs · Simulated demo data
                </p>
              </div>

              <div className="lg:col-span-7">
                <div className="h-full min-h-[280px] overflow-hidden rounded-3xl border border-[#E2E6DE] bg-[#E8ECE6]">
                  <img
                    src={HERO_IMAGE}
                    alt="Freshly harvested tomatoes, leafy spinach, red onions, green chillies, and ripe mangoes in woven bamboo baskets"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>

            {/* Utility Workspace Bar below hero (keeps top header uncluttered) */}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2E6DE] bg-white px-4 py-3 sm:px-5">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5 text-xs text-[#14231B]">
                  <MapPin className="h-3.5 w-3.5 text-[#14532D]" />
                  <label htmlFor="loc-select" className="sr-only">
                    Delivery location
                  </label>
                  <select
                    id="loc-select"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="bg-transparent font-medium text-[#14231B] focus:outline-none"
                  >
                    <option>Jubilee Hills, Hyderabad</option>
                    <option>Banjara Hills, Hyderabad</option>
                    <option>Gachibowli, Hyderabad</option>
                    <option>Madhapur, Hyderabad</option>
                    <option>Bowenpally, Secunderabad</option>
                  </select>
                </div>
                <span className="hidden h-4 w-px bg-[#E2E6DE] sm:inline-block" aria-hidden="true" />
                <div className="flex items-center gap-2 rounded-lg bg-[#F5F7F4] px-3 py-1.5 sm:w-72">
                  <Search className="h-3.5 w-3.5 text-[#56645B]" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search tomatoes, spinach, mango..."
                    aria-label="Search fruits and vegetables"
                    className="w-full bg-transparent text-xs text-[#14231B] placeholder:text-[#56645B] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={onOpenFarmerRequest}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DAD0] bg-[#FAFAF7] px-3 py-1.5 text-xs font-medium text-[#14231B] hover:bg-[#F0F2ED] whitespace-nowrap"
                >
                  <Sprout className="h-3.5 w-3.5 text-[#15803D]" />
                  Submit Farmer Harvest
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setView('orders');
                    onRefreshOrders();
                  }}
                  className="md:hidden rounded-lg border border-[#D4DAD0] px-3 py-1.5 text-xs font-medium text-[#14231B]"
                >
                  Orders
                </button>
                {user ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-[#14231B]">{user.name}</span>
                    {user.role === 'admin' && (
                      <button
                        type="button"
                        onClick={onOpenAdmin}
                        className="text-xs font-semibold text-[#14532D] hover:underline whitespace-nowrap"
                      >
                        Dashboard
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onLogout}
                      className="text-xs text-[#56645B] hover:text-[#14231B] whitespace-nowrap"
                    >
                      Sign out
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenAuth('customer')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#F0F2ED] px-3 py-1.5 text-xs font-medium text-[#14231B] hover:bg-[#E4E9DF] whitespace-nowrap"
                  >
                    <User className="h-3.5 w-3.5" />
                    Sign in
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* Produce Catalog */}
          <section id="catalog-section" className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E6DE] pb-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#14231B]">
                  {category === 'all'
                    ? 'All Fresh Produce'
                    : category === 'vegetable'
                    ? 'Fresh Vegetables'
                    : category === 'fruit'
                    ? 'Fresh Fruits'
                    : category === 'best_seller'
                    ? 'Best Sellers'
                    : category === 'fresh_arrival'
                    ? 'Fresh Arrivals'
                    : 'Seasonal Harvest'}
                </h2>
                <p className="mt-0.5 text-xs text-[#56645B]">
                  {filteredProducts.length} item(s) available · Click any card for batch lineage &amp; farm journey
                </p>
              </div>

              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar rounded-xl bg-[#EEF1EC] p-1">
                {(
                  [
                    ['all', 'All'],
                    ['vegetable', 'Vegetables'],
                    ['fruit', 'Fruits'],
                    ['best_seller', 'Best Sellers'],
                    ['fresh_arrival', 'Fresh Arrivals'],
                    ['seasonal', 'Seasonal'],
                  ] as Array<[CategoryFilter, string]>
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCategory(key)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      category === key
                        ? 'bg-white text-[#14231B] shadow-sm'
                        : 'text-[#56645B] hover:text-[#14231B]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="mt-10 rounded-2xl border border-[#E2E6DE] bg-white p-12 text-center">
                <p className="font-display text-base font-semibold text-[#14231B]">
                  No produce matches &ldquo;{searchQuery}&rdquo;
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setCategory('all');
                  }}
                  className="mt-4 rounded-lg bg-[#14532D] px-4 py-2 text-xs font-semibold text-white"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {filteredProducts.map((product) => {
                  const qty = cart[product.id] || 0;
                  const freshness = getBatchFreshness(product.cropKey);
                  const discountPct =
                    product.originalPrice > product.pricePerUnit
                      ? Math.round(((product.originalPrice - product.pricePerUnit) / product.originalPrice) * 100)
                      : 0;

                  return (
                    <article
                      key={product.id}
                      className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E2E6DE] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedProduct(product)}
                        className="block w-full text-left"
                        aria-label={`View details and farm journey for ${product.name}`}
                      >
                        <ProduceVisual product={product} className="aspect-[4/3] w-full" />
                        <div className="p-4 pb-2">
                          <div className="flex items-center justify-between gap-2 text-[11px] text-[#56645B]">
                            <span>{product.category === 'vegetable' ? 'Vegetable' : 'Fruit'} · {product.unitLabel}</span>
                            <span className={`font-medium ${freshness.urgent ? 'text-[#B45309]' : 'text-[#15803D]'}`}>
                              {freshness.label}
                            </span>
                          </div>
                          <h3 className="mt-1.5 font-display text-base font-bold text-[#14231B]">
                            {product.name}
                          </h3>
                          <p className="mt-0.5 truncate text-xs text-[#56645B]">
                            {freshness.origin} · {freshness.availableKg} kg in hub
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center justify-between gap-2 px-4 pt-2 pb-4">
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-[15px] font-bold text-[#14231B] tabular-nums">
                            {formatINR(product.pricePerUnit)}
                          </span>
                          {discountPct > 0 && (
                            <span className="text-xs text-[#56645B] line-through tabular-nums">
                              {formatINR(product.originalPrice)}
                            </span>
                          )}
                        </div>

                        {qty > 0 ? (
                          <div className="flex items-center rounded-lg border border-[#14532D] bg-[#F3F8F4]">
                            <button
                              type="button"
                              onClick={() => updateQty(product, qty - 1)}
                              aria-label={`Decrease quantity of ${product.name}`}
                              className="px-2 py-1.5 text-[#14532D] hover:bg-[#E7F3EB]"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-[22px] text-center text-xs font-bold text-[#14231B] tabular-nums">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(product, qty + 1)}
                              aria-label={`Increase quantity of ${product.name}`}
                              className="px-2 py-1.5 text-[#14532D] hover:bg-[#E7F3EB]"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => updateQty(product, 1)}
                            disabled={freshness.availableKg <= 0}
                            className="rounded-lg border border-[#14532D]/25 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#14532D] transition-colors hover:bg-[#14532D] hover:text-white disabled:opacity-40"
                          >
                            {freshness.availableKg <= 0 ? 'Sold out' : 'Add'}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Farm-to-Freshness Story Band */}
            <div className="mt-14 grid grid-cols-1 gap-6 rounded-3xl border border-[#E2E6DE] bg-white p-6 sm:p-8 md:grid-cols-3">
              <div>
                <p className="text-xs font-semibold text-[#15803D]">01. Harvest &amp; Intake</p>
                <h3 className="mt-1.5 font-display text-lg font-bold text-[#14231B]">
                  Direct farm scheduling
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#56645B]">
                  Farmers notify harvest readiness; operations assigns refrigerated vehicles and generates unique batch codes.
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#15803D]">02. Climate Monitoring</p>
                <h3 className="mt-1.5 font-display text-lg font-bold text-[#14231B]">
                  Crop-specific storage
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#56645B]">
                  Spinach rests at 0–2°C while tomatoes stay at 12–15°C — tailored profiles reduce chilling damage and shrinkage.
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#15803D]">03. FEFO Allocation</p>
                <h3 className="mt-1.5 font-display text-lg font-bold text-[#14231B]">
                  Zero hidden lineage
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#56645B]">
                  Every customer order pulls from the earliest-expiring fresh batch and prints the originating farm on your tracking view.
                </p>
              </div>
            </div>
          </section>
        </main>
      )}

      {/* Clean Footer */}
      <footer className="border-t border-[#E2E6DE] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-[#56645B] sm:px-6">
          <p>
            <strong className="font-display font-bold text-[#14532D]">AgriSaathi</strong> — From Farm to Freshness.
            All farm, vehicle, order, and sensor values are simulated demonstration data.
          </p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onOpenFarmerRequest}
              className="hover:text-[#14532D] hover:underline"
            >
              Submit Farmer Request
            </button>
            <button
              type="button"
              onClick={() => {
                if (user?.role === 'admin') onOpenAdmin();
                else onOpenAuth('admin');
              }}
              className="font-medium text-[#14532D] hover:underline"
            >
              Admin Portal
            </button>
          </div>
        </div>
      </footer>

      <ProductDetailModal
        product={selectedProduct}
        batches={batches}
        cropProfile={selectedProduct ? profileMap.get(selectedProduct.cropKey) : undefined}
        warehouses={warehouses}
        compartments={compartments}
        cartQuantity={selectedProduct ? cart[selectedProduct.id] || 0 : 0}
        onClose={() => setSelectedProduct(null)}
        onUpdateQty={updateQty}
      />

      <CartDrawer
        open={cartOpen}
        items={cartEntries}
        user={user}
        token={token}
        onClose={() => setCartOpen(false)}
        onUpdateQty={updateQty}
        onClearCart={() => setCart({})}
        onOrderPlaced={(order) => {
          onOrderPlaced(order);
          setView('orders');
        }}
      />
    </div>
  );
}
