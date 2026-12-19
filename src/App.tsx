import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from './lib/api';
import type {
  AdminStateSnapshot,
  AuthUser,
  CollectionStatus,
  CropStorageProfile,
  CustomerOrder,
  OrderStatus,
  ProduceBatch,
  Product,
  StorageCompartment,
  UserRole,
  VehicleStatus,
  Warehouse,
} from './types';
import { CustomerPortal } from './components/customer/CustomerPortal';
import { AdminPortal } from './components/admin/AdminPortal';
import { AuthModal } from './components/AuthModal';
import { FarmerRequestModal } from './components/customer/FarmerRequestModal';
import { ToastBar, type ToastMessage } from './components/ToastBar';

interface CatalogPayload {
  products: Product[];
  cropProfiles: CropStorageProfile[];
  batches: ProduceBatch[];
  warehouses: Warehouse[];
  storageCompartments: StorageCompartment[];
}

export default function App() {
  const [portalMode, setPortalMode] = useState<'customer' | 'admin'>('customer');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);

  const [catalog, setCatalog] = useState<CatalogPayload | null>(null);
  const [catalogError, setCatalogError] = useState('');
  const [customerOrders, setCustomerOrders] = useState<CustomerOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const [adminData, setAdminData] = useState<AdminStateSnapshot | null>(null);
  const [adminLoading, setAdminLoading] = useState(false);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialPortal, setAuthInitialPortal] = useState<UserRole>('customer');
  const [farmerReqOpen, setFarmerReqOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((tone: ToastMessage['tone'], title: string, detail?: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-3), { id, tone, title, detail }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const loadCatalog = useCallback(async () => {
    try {
      setCatalogError('');
      const data = await apiRequest<CatalogPayload>('/api/catalog');
      setCatalog(data);
    } catch (err) {
      setCatalogError(err instanceof Error ? err.message : 'Unable to load catalog.');
    }
  }, []);

  const loadCustomerOrders = useCallback(
    async (overrideToken?: string | null) => {
      setOrdersLoading(true);
      try {
        const res = await apiRequest<{ orders: CustomerOrder[] }>('/api/customer/orders', {
          token: overrideToken ?? token,
        });
        setCustomerOrders(res.orders || []);
      } catch (err) {
        pushToast('error', 'Could not load orders', err instanceof Error ? err.message : undefined);
      } finally {
        setOrdersLoading(false);
      }
    },
    [token, pushToast]
  );

  const loadAdminState = useCallback(
    async (overrideToken?: string | null) => {
      const activeToken = overrideToken ?? token;
      if (!activeToken) return;
      setAdminLoading(true);
      try {
        const snap = await apiRequest<AdminStateSnapshot>('/api/admin/state', {
          token: activeToken,
        });
        setAdminData(snap);
      } catch (err) {
        pushToast('error', 'Unable to sync operations dashboard', err instanceof Error ? err.message : undefined);
      } finally {
        setAdminLoading(false);
      }
    },
    [token, pushToast]
  );

  useEffect(() => {
    void loadCatalog();
    void loadCustomerOrders(null);
  }, [loadCatalog, loadCustomerOrders]);

  const handleOpenAuth = (portal: UserRole) => {
    setAuthInitialPortal(portal);
    setAuthModalOpen(true);
  };

  const handleAuthSuccess = async (nextUser: AuthUser, nextToken: string) => {
    setUser(nextUser);
    setToken(nextToken);
    pushToast('success', `Signed in as ${nextUser.name}`, nextUser.role === 'admin' ? 'Admin Operations unlocked' : 'Customer account active');
    if (nextUser.role === 'admin') {
      await loadAdminState(nextToken);
      setPortalMode('admin');
    } else {
      await loadCustomerOrders(nextToken);
      setPortalMode('customer');
    }
  };

  const handleLogout = async () => {
    if (token) {
      await apiRequest('/api/auth/logout', { method: 'POST', token }).catch(() => undefined);
    }
    setUser(null);
    setToken(null);
    setAdminData(null);
    setPortalMode('customer');
    pushToast('info', 'Signed out cleanly');
  };

  const syncBoth = async () => {
    await Promise.all([loadCatalog(), loadAdminState(), loadCustomerOrders()]);
  };

  const handleOrderPlaced = async (order: CustomerOrder) => {
    pushToast('success', `Order ${order.id} placed`, 'FEFO produce batches reserved and sent to Operations.');
    await Promise.all([loadCatalog(), loadCustomerOrders()]);
    if (user?.role === 'admin' && token) {
      await loadAdminState(token);
    }
  };

  if (portalMode === 'admin' && user?.role === 'admin' && token) {
    if (adminLoading && !adminData) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F5F6F3]">
          <div className="text-center">
            <p className="font-display text-lg font-bold text-[#14532D]">AgriSaathi Operations</p>
            <p className="mt-1 text-xs text-[#56645B]">Loading shared database...</p>
          </div>
        </div>
      );
    }

    if (adminData) {
      return (
        <>
          <AdminPortal
            data={adminData}
            user={user}
            token={token}
            onExitToStore={() => {
              void loadCatalog();
              void loadCustomerOrders();
              setPortalMode('customer');
            }}
            onLogout={handleLogout}
            onOpenNewRequest={() => setFarmerReqOpen(true)}
            onAcceptRequest={async (id) => {
              await apiRequest(`/api/admin/farmer-requests/${id}/accept`, { method: 'POST', token });
              await syncBoth();
              pushToast('success', `Request ${id} accepted`, 'Added to Harvest Management queue.');
            }}
            onRejectRequest={async (id, reason) => {
              await apiRequest(`/api/admin/farmer-requests/${id}/reject`, {
                method: 'POST',
                token,
                body: { reason },
              });
              await syncBoth();
              pushToast('info', `Request ${id} rejected`, reason);
            }}
            onScheduleRequest={async (id, payload) => {
              await apiRequest(`/api/admin/farmer-requests/${id}/schedule`, {
                method: 'POST',
                token,
                body: payload,
              });
              await syncBoth();
              pushToast('success', `Collection scheduled for ${id}`, 'Vehicle assigned and harvest record updated.');
            }}
            onUpdateHarvestStatus={async (id, status: CollectionStatus, collectedQuantityKg?: number) => {
              const res = await apiRequest<{ batch?: ProduceBatch }>(`/api/admin/harvests/${id}/status`, {
                method: 'POST',
                token,
                body: { status, collectedQuantityKg },
              });
              await syncBoth();
              if (res.batch) {
                pushToast('success', `Batch ${res.batch.id} created`, 'Added to Transportation Tracking and Inventory.');
              } else {
                pushToast('success', `Harvest status updated`, status);
              }
            }}
            onUpdateTransport={async (id, payload: { progressPct?: number; status?: VehicleStatus; tempC?: number; note?: string }) => {
              await apiRequest(`/api/admin/transport/${id}/update`, {
                method: 'POST',
                token,
                body: payload,
              });
              await syncBoth();
              pushToast('success', 'Vehicle telemetry updated', payload.status || 'Checkpoint logged.');
            }}
            onUpdateStorageReading={async (id, temperatureC, humidityPct) => {
              await apiRequest(`/api/admin/storage/${id}/reading`, {
                method: 'POST',
                token,
                body: { temperatureC, humidityPct },
              });
              await syncBoth();
              pushToast('success', 'Simulated climate reading saved', `${temperatureC}°C · ${humidityPct}% RH`);
            }}
            onAcknowledgeAlert={async (id, correctiveAction) => {
              await apiRequest(`/api/admin/storage-alerts/${id}/acknowledge`, {
                method: 'POST',
                token,
                body: { correctiveAction },
              });
              await syncBoth();
              pushToast('success', 'Storage alert acknowledged', correctiveAction);
            }}
            onTransferBatch={async (batchId, compartmentId) => {
              await apiRequest(`/api/admin/inventory/${batchId}/transfer`, {
                method: 'POST',
                token,
                body: { compartmentId },
              });
              await syncBoth();
              pushToast('success', `Transferred ${batchId}`, 'Storage compartment utilization updated.');
            }}
            onRecordDamage={async (batchId, damagedKg, rescuedKg, reason) => {
              await apiRequest(`/api/admin/inventory/${batchId}/damage`, {
                method: 'POST',
                token,
                body: { damagedKg, rescuedKg, reason },
              });
              await syncBoth();
              pushToast('info', `Logged loss for ${batchId}`, `${damagedKg} kg affected · ${rescuedKg} kg rescued`);
            }}
            onUpdateOrderStatus={async (orderId, status: OrderStatus) => {
              await apiRequest(`/api/admin/orders/${orderId}/status`, {
                method: 'POST',
                token,
                body: { status },
              });
              await syncBoth();
              pushToast('success', `Order ${orderId} → ${status}`, 'Synced with Customer Order Tracking.');
            }}
            onReadAllNotifications={async () => {
              await apiRequest('/api/admin/notifications/read-all', { method: 'POST', token });
              await loadAdminState();
            }}
            onResetDemo={async () => {
              await apiRequest('/api/admin/reset-demo', { method: 'POST', token });
              await syncBoth();
              pushToast('success', 'Demonstration database reset', 'All seed records restored.');
            }}
          />

          <FarmerRequestModal
            open={farmerReqOpen}
            cropProfiles={adminData.cropStorageProfiles}
            onClose={() => setFarmerReqOpen(false)}
            onSubmitted={async (req) => {
              await syncBoth();
              pushToast('success', `Submitted ${req.id}`, `${req.farmerName} · ${req.crop} (${req.expectedQuantityKg} kg)`);
            }}
          />
          <ToastBar toasts={toasts} onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))} />
        </>
      );
    }
  }

  if (catalogError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAFAF7] p-6">
        <div className="max-w-md rounded-2xl border border-[#FECACA] bg-white p-6 text-center">
          <h1 className="font-display text-lg font-bold text-[#14231B]">Unable to load AgriSaathi</h1>
          <p className="mt-2 text-xs text-[#56645B]">{catalogError}</p>
          <button
            type="button"
            onClick={() => void loadCatalog()}
            className="mt-4 rounded-lg bg-[#14532D] px-4 py-2 text-xs font-semibold text-white"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!catalog) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAFAF7]">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold text-[#14532D]">AgriSaathi</p>
          <p className="mt-1 text-xs text-[#56645B]">Preparing today&apos;s fresh harvest...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <CustomerPortal
        products={catalog.products}
        cropProfiles={catalog.cropProfiles}
        batches={catalog.batches}
        warehouses={catalog.warehouses}
        compartments={catalog.storageCompartments}
        orders={customerOrders}
        ordersLoading={ordersLoading}
        user={user}
        token={token}
        onOpenAuth={handleOpenAuth}
        onOpenAdmin={() => {
          if (user?.role === 'admin' && token) {
            void loadAdminState(token);
            setPortalMode('admin');
          } else {
            handleOpenAuth('admin');
          }
        }}
        onOpenFarmerRequest={() => setFarmerReqOpen(true)}
        onLogout={handleLogout}
        onOrderPlaced={handleOrderPlaced}
        onRefreshOrders={() => void loadCustomerOrders()}
      />

      <AuthModal
        open={authModalOpen}
        initialPortal={authInitialPortal}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(u, t) => void handleAuthSuccess(u, t)}
      />

      <FarmerRequestModal
        open={farmerReqOpen}
        cropProfiles={catalog.cropProfiles}
        onClose={() => setFarmerReqOpen(false)}
        onSubmitted={async (req) => {
          pushToast('success', `Harvest request ${req.id} submitted`, 'Now visible inside Admin → Farmer Requests.');
          if (user?.role === 'admin' && token) {
            await loadAdminState(token);
          }
        }}
      />

      <ToastBar toasts={toasts} onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))} />
    </>
  );
}
