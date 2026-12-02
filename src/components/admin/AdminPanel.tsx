import React, { useEffect, useState } from 'react';
import {
  Bell,
  Check,
  CheckCircle2,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingBag,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { formatBDT } from '../../data/catalog';
import { firestoreService } from '../../services/firestoreService';
import {
  AdminUserRecord,
  CategoryMeta,
  CustomerProfile,
  Order,
  OrderStatus,
  Product,
  SiteSettings,
} from '../../types/store';
import { BrandLogo } from '../BrandLogo';
import { AdminCategoriesManager } from './AdminCategoriesManager';
import {
  AdminDashboardOverview,
  AdminSection,
} from './AdminDashboardOverview';
import { AdminCustomersManager } from './AdminCustomersManager';
import { AdminLoginGate } from './AdminLoginGate';
import { AdminOrdersManager } from './AdminOrdersManager';
import { AdminProductsManager } from './AdminProductsManager';
import { AdminSettingsManager } from './AdminSettingsManager';

interface AdminPanelProps {
  products: Product[];
  categories: CategoryMeta[];
  settings: SiteSettings;
  isFirestoreSeeded: boolean;
  onExitAdmin: () => void;
}

const NAV_ITEMS: {
  id: AdminSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'categories', label: 'Categories', icon: FolderTree },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const AdminWorkspace: React.FC<AdminPanelProps> = ({
  products,
  categories,
  settings,
  isFirestoreSeeded,
  onExitAdmin,
}) => {
  const { user, signOutUser } = useAuth();
  const [section, setSection] = useState<AdminSection>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<CustomerProfile[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUserRecord[]>([]);
  const [seeding, setSeeding] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3000);
  };

  // Attach admin-only Firestore listeners only once inside AdminLoginGate
  useEffect(() => {
    const unsubOrders = firestoreService.subscribeAllOrders(setOrders, () => {});
    const unsubCustomers = firestoreService.subscribeCustomers(setCustomers, () => {});
    const unsubAdmins = firestoreService.subscribeAdminUsers(setAdminUsers, () => {});

    return () => {
      unsubOrders();
      unsubCustomers();
      unsubAdmins();
    };
  }, []);

  const pendingOrders = orders.filter((o) => o.status === 'Pending');

  const handleQuickUpdateOrderStatus = async (order: Order, nextStatus: OrderStatus) => {
    setUpdatingOrderId(order.id);
    try {
      await firestoreService.updateOrderStatus(order.id, nextStatus, order.trackingKey);
      notify(`Order #${order.id} marked as ${nextStatus}`);
    } catch {
      notify('Unable to update order status. Please try again.');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleSeedCatalog = async (force = false) => {
    setSeeding(true);
    try {
      const result = await firestoreService.seedInitialCatalogIfEmpty(force);
      notify(
        `Synced ${result.productsSeeded} products & ${result.categoriesSeeded} categories to Firestore`
      );
    } catch {
      notify('Unable to seed Firestore catalog. Check admin permissions.');
    } finally {
      setSeeding(false);
    }
  };

  const activeTitle =
    NAV_ITEMS.find((item) => item.id === section)?.label || 'Dashboard';

  const SidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200/90">
      <div className="px-5 h-16 border-b border-slate-200/80 flex items-center justify-between">
        <BrandLogo compact logoUrl={settings.logoUrl} storeName={settings.storeName} />
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close admin menu"
          className="lg:hidden w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label="Admin navigation" className="flex-1 p-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSection(item.id);
                setMobileNavOpen(false);
              }}
              className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center justify-between text-sm font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-violet-700 to-blue-600 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-violet-50 hover:text-violet-700'
              }`}
            >
              <span className="inline-flex items-center gap-3">
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </span>
              {item.id === 'orders' && pendingOrders.length > 0 && (
                <span
                  className={`font-mono text-[11px] px-1.5 py-0.5 rounded-md tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {pendingOrders.length}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Admin User Footer */}
      <div className="p-3.5 border-t border-slate-200/80 space-y-2.5 bg-[#FAFBFD]">
        <div className="px-2">
          <p className="text-xs font-semibold text-slate-900 truncate">
            {user?.displayName || 'RJ Administrator'}
          </p>
          <p className="text-[11px] font-mono text-slate-500 truncate">{user?.email}</p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onExitAdmin}
            className="min-h-[38px] px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Storefront</span>
          </button>
          <button
            type="button"
            onClick={signOutUser}
            className="min-h-[38px] px-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8F9FC] text-slate-900 flex">
      {/* Desktop Fixed Sidebar (256px) */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb Left + Notifications & Storefront Right */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open admin navigation"
              className="lg:hidden min-w-[44px] min-h-[44px] -ml-2 rounded-xl flex items-center justify-center text-slate-700 hover:bg-violet-50 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 font-medium hidden sm:inline">RJ Admin</span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-display font-bold text-slate-950 truncate">
                {activeTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Live New Order Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label={`New order notifications (${pendingOrders.length})`}
                aria-expanded={notifOpen}
                className={`relative min-w-[42px] min-h-[42px] rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                  notifOpen
                    ? 'bg-violet-50 border-violet-300 text-violet-700'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-violet-50 hover:text-violet-700'
                }`}
              >
                <Bell className="w-4 h-4" />
                {pendingOrders.length > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-amber-500 text-white text-[10px] font-mono font-bold flex items-center justify-center shadow-xs tabular-nums">
                    {pendingOrders.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setNotifOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-[90vw] sm:w-96 bg-white rounded-2xl border border-slate-200 shadow-2xl z-40 overflow-hidden">
                    <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                      <p className="font-display font-bold text-sm text-slate-900">
                        New Orders ({pendingOrders.length})
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          setSection('orders');
                        }}
                        className="text-xs font-semibold text-violet-700 hover:underline cursor-pointer"
                      >
                        View All
                      </button>
                    </div>

                    {pendingOrders.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500">
                        All caught up! No pending orders waiting for confirmation.
                      </div>
                    ) : (
                      <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                        {pendingOrders.slice(0, 6).map((order) => (
                          <div key={order.id} className="p-3.5 space-y-2 hover:bg-slate-50/70">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="font-mono font-bold text-xs text-slate-900">
                                  #{order.id} · {order.customer.fullName}
                                </p>
                                <p className="text-[11px] font-mono text-slate-500">
                                  {order.customer.phone} · {order.customer.city}
                                </p>
                                <p className="text-xs text-slate-600 truncate mt-0.5">
                                  {order.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')}
                                </p>
                              </div>
                              <span className="font-mono font-bold text-xs text-violet-700 tabular-nums shrink-0">
                                {formatBDT(order.total)}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={updatingOrderId === order.id}
                                onClick={() => handleQuickUpdateOrderStatus(order, 'Confirmed')}
                                className="flex-1 min-h-[34px] rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Confirm</span>
                              </button>
                              <button
                                type="button"
                                disabled={updatingOrderId === order.id}
                                onClick={() => handleQuickUpdateOrderStatus(order, 'Cancelled')}
                                className="flex-1 min-h-[34px] rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>Cancel</span>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={onExitAdmin}
              className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-violet-50 hover:border-violet-200 text-slate-700 hover:text-violet-700 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ExternalLink className="w-4 h-4" />
              <span className="hidden sm:inline">View Live Store</span>
              <span className="sm:hidden">Store</span>
            </button>
          </div>
        </header>

        {/* Active Admin Module */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {section === 'overview' && (
            <AdminDashboardOverview
              products={products}
              categories={categories}
              orders={orders}
              customers={customers}
              isFirestoreSeeded={isFirestoreSeeded}
              seeding={seeding}
              updatingOrderId={updatingOrderId}
              onSeedCatalog={() => handleSeedCatalog(false)}
              onNavigateSection={setSection}
              onQuickUpdateOrderStatus={handleQuickUpdateOrderStatus}
            />
          )}

          {section === 'products' && (
            <AdminProductsManager
              products={products}
              categories={categories}
              onNotify={notify}
            />
          )}

          {section === 'categories' && (
            <AdminCategoriesManager
              categories={categories}
              products={products}
              onNotify={notify}
            />
          )}

          {section === 'orders' && (
            <AdminOrdersManager orders={orders} onNotify={notify} />
          )}

          {section === 'customers' && (
            <AdminCustomersManager
              customers={customers}
              orders={orders}
              onNotify={notify}
            />
          )}

          {section === 'settings' && (
            <AdminSettingsManager
              settings={settings}
              products={products}
              adminUsers={adminUsers}
              seeding={seeding}
              onReseedCatalog={() => handleSeedCatalog(true)}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* Admin Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl bg-slate-900 text-white text-sm font-medium shadow-xl border border-white/10 inline-flex items-center gap-2.5"
        >
          <CheckCircle2 className="w-4 h-4 text-violet-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
};

export const AdminPanel: React.FC<AdminPanelProps> = (props) => {
  return (
    <AdminLoginGate
      onBackToStore={props.onExitAdmin}
      logoUrl={props.settings.logoUrl}
      storeName={props.settings.storeName}
    >
      <AdminWorkspace {...props} />
    </AdminLoginGate>
  );
};
