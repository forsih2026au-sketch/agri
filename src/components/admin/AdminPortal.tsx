import { useState } from 'react';
import {
  BarChart3,
  Bell,
  Brain,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShoppingCart,
  Sprout,
  Store,
  Thermometer,
  Truck,
  X,
} from 'lucide-react';
import type {
  AdminStateSnapshot,
  AuthUser,
  CollectionStatus,
  OrderStatus,
  VehicleStatus,
} from '../../types';
import { OverviewView } from './OverviewView';
import { FarmerRequestsView } from './FarmerRequestsView';
import { HarvestManagementView } from './HarvestManagementView';
import { TransportationView } from './TransportationView';
import { StorageManagementView } from './StorageManagementView';
import { CustomerOrdersAdminView, InventoryManagementView } from './InventoryOrdersView';
import { AnalyticsReportsView, PostHarvestIntelligenceView } from './IntelligenceAnalyticsView';
import { SettingsView } from './SettingsView';

export type AdminSection =
  | 'overview'
  | 'requests'
  | 'harvests'
  | 'transport'
  | 'storage'
  | 'inventory'
  | 'orders'
  | 'intelligence'
  | 'analytics'
  | 'settings';

const NAV_ITEMS: Array<{ id: AdminSection; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'requests', label: 'Farmer Requests', icon: Sprout },
  { id: 'harvests', label: 'Harvest Management', icon: ClipboardList },
  { id: 'transport', label: 'Transportation', icon: Truck },
  { id: 'storage', label: 'Storage Management', icon: Thermometer },
  { id: 'inventory', label: 'Inventory (FEFO)', icon: Package },
  { id: 'orders', label: 'Customer Orders', icon: ShoppingCart },
  { id: 'intelligence', label: 'Post-Harvest AI', icon: Brain },
  { id: 'analytics', label: 'Analytics & Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface AdminPortalProps {
  data: AdminStateSnapshot;
  user: AuthUser;
  token: string;
  onExitToStore: () => void;
  onLogout: () => void;
  onOpenNewRequest: () => void;
  onAcceptRequest: (id: string) => Promise<void>;
  onRejectRequest: (id: string, reason: string) => Promise<void>;
  onScheduleRequest: (id: string, payload: { vehicleId: string; collectionDate: string; operatorName: string }) => Promise<void>;
  onUpdateHarvestStatus: (id: string, status: CollectionStatus, collectedQuantityKg?: number) => Promise<void>;
  onUpdateTransport: (id: string, payload: { progressPct?: number; status?: VehicleStatus; tempC?: number; note?: string }) => Promise<void>;
  onUpdateStorageReading: (id: string, tempC: number, humidityPct: number) => Promise<void>;
  onAcknowledgeAlert: (id: string, correctiveAction: string) => Promise<void>;
  onTransferBatch: (batchId: string, compartmentId: string) => Promise<void>;
  onRecordDamage: (batchId: string, damagedKg: number, rescuedKg: number, reason: string) => Promise<void>;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onReadAllNotifications: () => Promise<void>;
  onResetDemo: () => Promise<void>;
}

export function AdminPortal({
  data,
  user,
  token,
  onExitToStore,
  onLogout,
  onOpenNewRequest,
  onAcceptRequest,
  onRejectRequest,
  onScheduleRequest,
  onUpdateHarvestStatus,
  onUpdateTransport,
  onUpdateStorageReading,
  onAcknowledgeAlert,
  onTransferBatch,
  onRecordDamage,
  onUpdateOrderStatus,
  onReadAllNotifications,
  onResetDemo,
}: AdminPortalProps) {
  const [section, setSection] = useState<AdminSection>('overview');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const adminNotifs = data.notifications.filter((n) => n.audience === 'admin');
  const unreadCount = adminNotifs.filter((n) => !n.read).length;

  const activeNav = NAV_ITEMS.find((i) => i.id === section)!;

  return (
    <div className="flex min-h-screen bg-[#F5F6F3] text-[#14231B]">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col border-r border-[#E2E6DE] bg-white transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-[248px]'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#E2E6DE] px-4">
          {!collapsed && (
            <span className="font-display text-lg font-extrabold tracking-tight text-[#14532D] whitespace-nowrap">
              AgriSaathi
            </span>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-lg p-1.5 text-[#56645B] hover:bg-[#F0F2ED]"
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Admin navigation">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = section === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSection(id)}
                title={collapsed ? label : undefined}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#14532D] text-white'
                    : 'text-[#56645B] hover:bg-[#F0F2ED] hover:text-[#14231B]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#E2E6DE] p-3 space-y-1">
          <button
            type="button"
            onClick={onExitToStore}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium text-[#14532D] hover:bg-[#F3F8F4] whitespace-nowrap"
          >
            <Store className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Customer Portal</span>}
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium text-[#56645B] hover:bg-[#F0F2ED] whitespace-nowrap"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Nav Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden bg-[#0C2F1B]/40">
          <div className="flex h-full w-64 flex-col bg-white p-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2E6DE] pb-3">
              <span className="font-display text-lg font-extrabold text-[#14532D]">AgriSaathi</span>
              <button type="button" onClick={() => setMobileNavOpen(false)} aria-label="Close navigation">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="mt-3 flex-1 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setSection(id);
                    setMobileNavOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-medium ${
                    section === id ? 'bg-[#14532D] text-white' : 'text-[#56645B]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </button>
              ))}
            </nav>
            <button
              type="button"
              onClick={onExitToStore}
              className="mt-3 flex items-center gap-2 rounded-lg border border-[#D4DAD0] px-3 py-2 text-xs font-medium text-[#14532D]"
            >
              <Store className="h-4 w-4" /> Switch to Storefront
            </button>
          </div>
          <div className="flex-1" onClick={() => setMobileNavOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#E2E6DE] bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open admin menu"
              className="rounded-lg p-1.5 text-[#56645B] hover:bg-[#F0F2ED] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <p className="truncate text-xs text-[#56645B]">
              Operations <span className="mx-1.5">/</span>{' '}
              <strong className="font-semibold text-[#14231B]">{activeNav.label}</strong>
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label={`Notifications (${unreadCount} unread)`}
                className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E6DE] bg-white text-[#14231B] hover:bg-[#F0F2ED]"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#B91C1C] px-1 font-mono text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-[#E2E6DE] bg-white p-3 shadow-xl z-40">
                  <div className="flex items-center justify-between border-b border-[#E2E6DE] pb-2">
                    <span className="text-xs font-bold text-[#14231B]">Notifications</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await onReadAllNotifications();
                        setNotifOpen(false);
                      }}
                      className="text-[11px] font-medium text-[#14532D] hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="mt-2 max-h-72 overflow-y-auto divide-y divide-[#E2E6DE]">
                    {adminNotifs.slice(0, 8).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          if (n.linkView) setSection(n.linkView as AdminSection);
                          setNotifOpen(false);
                        }}
                        className={`block w-full py-2 text-left text-xs hover:bg-[#FAFAF7] ${n.read ? 'opacity-70' : ''}`}
                      >
                        <p className="font-semibold text-[#14231B]">{n.title}</p>
                        <p className="mt-0.5 text-[11px] text-[#56645B]">{n.message}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="hidden sm:block text-right">
              <p className="text-xs font-semibold text-[#14231B]">{user.name}</p>
              <p className="text-[10px] text-[#56645B]">Administrator</p>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 sm:p-6">
          {section === 'overview' && (
            <OverviewView data={data} onNavigate={(v) => setSection(v as AdminSection)} />
          )}
          {section === 'requests' && (
            <FarmerRequestsView
              requests={data.farmerRequests}
              vehicles={data.vehicles}
              onAccept={onAcceptRequest}
              onReject={onRejectRequest}
              onSchedule={onScheduleRequest}
              onOpenNewRequest={onOpenNewRequest}
            />
          )}
          {section === 'harvests' && (
            <HarvestManagementView
              harvests={data.harvestRecords}
              vehicles={data.vehicles}
              onUpdateStatus={onUpdateHarvestStatus}
              onNavigateTransport={() => setSection('transport')}
            />
          )}
          {section === 'transport' && (
            <TransportationView
              assignments={data.transportAssignments}
              onUpdateAssignment={onUpdateTransport}
            />
          )}
          {section === 'storage' && (
            <StorageManagementView
              warehouses={data.warehouses}
              compartments={data.storageCompartments}
              alerts={data.storageAlerts}
              profiles={data.cropStorageProfiles}
              onUpdateReading={onUpdateStorageReading}
              onAcknowledgeAlert={onAcknowledgeAlert}
            />
          )}
          {section === 'inventory' && (
            <InventoryManagementView
              batches={data.produceBatches}
              warehouses={data.warehouses}
              compartments={data.storageCompartments}
              onTransfer={onTransferBatch}
              onRecordDamage={onRecordDamage}
            />
          )}
          {section === 'orders' && (
            <CustomerOrdersAdminView
              orders={data.customerOrders}
              onUpdateStatus={onUpdateOrderStatus}
            />
          )}
          {section === 'intelligence' && (
            <PostHarvestIntelligenceView data={data} token={token} />
          )}
          {section === 'analytics' && <AnalyticsReportsView data={data} />}
          {section === 'settings' && (
            <SettingsView
              profiles={data.cropStorageProfiles}
              aiConfigured={data.aiConfigured}
              onResetDemo={onResetDemo}
            />
          )}
        </main>
      </div>
    </div>
  );
}
