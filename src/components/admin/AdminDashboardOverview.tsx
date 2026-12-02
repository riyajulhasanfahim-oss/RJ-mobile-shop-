import React from 'react';
import {
  ArrowRight,
  Bell,
  Boxes,
  Check,
  Database,
  Package,
  Phone,
  ShoppingBag,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import {
  CATEGORIES as SEED_CATEGORIES,
  PRODUCTS as SEED_PRODUCTS,
  formatBDT,
} from '../../data/catalog';
import {
  CategoryMeta,
  CustomerProfile,
  Order,
  OrderStatus,
  Product,
} from '../../types/store';

export type AdminSection =
  | 'overview'
  | 'products'
  | 'categories'
  | 'orders'
  | 'customers'
  | 'settings';

interface AdminDashboardOverviewProps {
  products: Product[];
  categories: CategoryMeta[];
  orders: Order[];
  customers: CustomerProfile[];
  isFirestoreSeeded: boolean;
  seeding: boolean;
  updatingOrderId: string | null;
  onSeedCatalog: () => void;
  onNavigateSection: (section: AdminSection) => void;
  onQuickUpdateOrderStatus: (order: Order, nextStatus: OrderStatus) => Promise<void>;
}

const STATUS_BADGE_MAP: Record<OrderStatus, string> = {
  Pending: 'text-amber-700 bg-amber-50 border-amber-200',
  Confirmed: 'text-blue-700 bg-blue-50 border-blue-200',
  Processing: 'text-indigo-700 bg-indigo-50 border-indigo-200',
  Shipped: 'text-violet-700 bg-violet-50 border-violet-200',
  Delivered: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  Cancelled: 'text-rose-700 bg-rose-50 border-rose-200',
};

export const AdminDashboardOverview: React.FC<AdminDashboardOverviewProps> = ({
  products,
  categories,
  orders,
  customers,
  isFirestoreSeeded,
  seeding,
  updatingOrderId,
  onSeedCatalog,
  onNavigateSection,
  onQuickUpdateOrderStatus,
}) => {
  const totalStock = products.reduce((sum, p) => sum + (p.stockCount || 0), 0);
  const lowStockProducts = products.filter((p) => p.stockCount <= 5);

  const pendingOrders = orders.filter((o) => o.status === 'Pending');
  const nonCancelledOrders = orders.filter((o) => o.status !== 'Cancelled');
  const totalSales = nonCancelledOrders.reduce((sum, o) => sum + o.total, 0);
  const deliveredSales = orders
    .filter((o) => o.status === 'Delivered')
    .reduce((sum, o) => sum + o.total, 0);
  const pendingValue = orders
    .filter(
      (o) =>
        o.status === 'Pending' || o.status === 'Confirmed' || o.status === 'Processing'
    )
    .reduce((sum, o) => sum + o.total, 0);
  const avgOrderValue =
    nonCancelledOrders.length > 0
      ? Math.round(totalSales / nonCancelledOrders.length)
      : 0;

  const statusCounts: Record<OrderStatus, number> = {
    Pending: pendingOrders.length,
    Confirmed: orders.filter((o) => o.status === 'Confirmed').length,
    Processing: orders.filter((o) => o.status === 'Processing').length,
    Shipped: orders.filter((o) => o.status === 'Shipped').length,
    Delivered: orders.filter((o) => o.status === 'Delivered').length,
    Cancelled: orders.filter((o) => o.status === 'Cancelled').length,
  };

  return (
    <div className="space-y-6">
      {/* First-Time Firestore Seed or New Catalog Sync Prompt */}
      {(!isFirestoreSeeded ||
        products.length < SEED_PRODUCTS.length ||
        categories.length < SEED_CATEGORIES.length) && (
        <div className="rounded-2xl bg-gradient-to-r from-violet-700 via-purple-700 to-blue-700 text-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Database className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base sm:text-lg">
                {!isFirestoreSeeded
                  ? 'Initialize Cloud Firestore Catalog'
                  : 'New Catalog Brands & Products Ready to Sync'}
              </h2>
              <p className="text-xs sm:text-sm text-violet-100 mt-0.5 max-w-xl">
                {!isFirestoreSeeded
                  ? `Your Firestore database is connected and empty. Seed all ${SEED_PRODUCTS.length} RJ Mobile Shop smartphones & accessories, ${SEED_CATEGORIES.length} brand categories, and default settings in one click.`
                  : `Sync the newly added Oppo, Vivo, Xiaomi, Realme & Redmi phones and categories to your live Cloud Firestore catalog without overwriting existing items.`}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={onSeedCatalog}
            className="min-h-[44px] px-5 rounded-xl bg-white text-violet-800 hover:bg-violet-50 disabled:opacity-60 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            {seeding
              ? 'Syncing Firestore...'
              : !isFirestoreSeeded
              ? 'Seed Catalog Now'
              : 'Sync New Products'}
          </button>
        </div>
      )}

      {/* 4 Primary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
        <button
          type="button"
          onClick={() => onNavigateSection('products')}
          className="text-left bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 hover:border-violet-300 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-xs font-semibold text-slate-500">Total Products</span>
            <Package className="w-4 h-4 text-violet-700" />
          </div>
          <p className="font-mono font-bold text-2xl sm:text-3xl text-slate-950 tabular-nums">
            {products.length}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            Across {categories.filter((c) => c.visible !== false).length} active categories
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateSection('orders')}
          className="text-left bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 hover:border-violet-300 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-xs font-semibold text-slate-500">Total Orders</span>
            <ShoppingBag className="w-4 h-4 text-blue-600" />
          </div>
          <p className="font-mono font-bold text-2xl sm:text-3xl text-slate-950 tabular-nums">
            {orders.length}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {statusCounts.Pending} pending · {statusCounts.Delivered} delivered
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateSection('customers')}
          className="text-left bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 hover:border-violet-300 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-xs font-semibold text-slate-500">Customers</span>
            <Users className="w-4 h-4 text-violet-700" />
          </div>
          <p className="font-mono font-bold text-2xl sm:text-3xl text-slate-950 tabular-nums">
            {customers.length}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {customers.filter((c) => c.status !== 'suspended').length} active accounts
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateSection('products')}
          className="text-left bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 hover:border-violet-300 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-xs font-semibold text-slate-500">Available Stock</span>
            <Boxes className="w-4 h-4 text-blue-600" />
          </div>
          <p className="font-mono font-bold text-2xl sm:text-3xl text-slate-950 tabular-nums">
            {totalStock}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {lowStockProducts.length} low-stock alerts
          </p>
        </button>
      </div>

      {/* Live New Order Notifications Panel */}
      {pendingOrders.length > 0 && (
        <div className="bg-white rounded-2xl border border-amber-200 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 bg-amber-50/80 border-b border-amber-200/80 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display font-bold text-sm sm:text-base text-slate-900">
                  New Order Notifications ({pendingOrders.length})
                </h2>
                <p className="text-xs text-slate-600">
                  Pending customer orders awaiting confirmation or cancellation
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateSection('orders')}
              className="text-xs font-semibold text-violet-700 hover:text-blue-600 whitespace-nowrap cursor-pointer"
            >
              Open Orders →
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {pendingOrders.slice(0, 5).map((order) => (
              <div
                key={order.id}
                className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-sm text-slate-950">
                      #{order.id}
                    </span>
                    <span className="text-xs font-semibold text-slate-800">
                      {order.customer.fullName}
                    </span>
                    <span className="text-xs font-mono text-slate-500 inline-flex items-center gap-1">
                      <Phone className="w-3 h-3" />
                      {order.customer.phone}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 truncate">
                    {order.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')} ·{' '}
                    {order.customer.area ? `${order.customer.area}, ` : ''}
                    {order.customer.city}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                  <span className="font-mono font-bold text-sm text-violet-700 tabular-nums mr-1">
                    {formatBDT(order.total)}
                  </span>
                  <button
                    type="button"
                    disabled={updatingOrderId === order.id}
                    onClick={() => onQuickUpdateOrderStatus(order, 'Confirmed')}
                    className="min-h-[36px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Confirm</span>
                  </button>
                  <button
                    type="button"
                    disabled={updatingOrderId === order.id}
                    onClick={() => onQuickUpdateOrderStatus(order, 'Cancelled')}
                    className="min-h-[36px] px-3 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 disabled:opacity-50 text-rose-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Cancel</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Total Sales Overview + Order Pipeline Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-bold text-lg text-slate-900">
                Total Sales Overview
              </h2>
              <p className="text-xs text-slate-500">
                Live revenue totals computed from Cloud Firestore orders
              </p>
            </div>
            <TrendingUp className="w-5 h-5 text-violet-700" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
            <div className="p-4 rounded-xl bg-[#F8F9FC] border border-slate-200/70">
              <p className="text-xs font-medium text-slate-500">Gross Sales</p>
              <p className="font-mono font-bold text-xl text-violet-700 tabular-nums mt-1">
                {formatBDT(totalSales)}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#F8F9FC] border border-slate-200/70">
              <p className="text-xs font-medium text-slate-500">Completed Revenue</p>
              <p className="font-mono font-bold text-xl text-emerald-700 tabular-nums mt-1">
                {formatBDT(deliveredSales)}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#F8F9FC] border border-slate-200/70">
              <p className="text-xs font-medium text-slate-500">Avg. Order Value</p>
              <p className="font-mono font-bold text-xl text-slate-900 tabular-nums mt-1">
                {formatBDT(avgOrderValue)}
              </p>
            </div>
          </div>

          {/* Pipeline Status Strip (All 6 Statuses) */}
          <div className="pt-2 border-t border-slate-100 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Order Status Distribution</span>
              <span className="font-mono tabular-nums">
                In Pipeline: {formatBDT(pendingValue)}
              </span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
              {(
                [
                  'Pending',
                  'Confirmed',
                  'Processing',
                  'Shipped',
                  'Delivered',
                  'Cancelled',
                ] as OrderStatus[]
              ).map((st) => (
                <div
                  key={st}
                  className="p-2.5 rounded-xl bg-[#F8F9FC] border border-slate-200/70"
                >
                  <p className="font-mono font-bold text-base text-slate-900 tabular-nums">
                    {statusCounts[st]}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500 truncate mt-0.5">
                    {st}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Low Stock & Quick Inventory Activity */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display font-bold text-lg text-slate-900">
              Inventory Watch
            </h2>
            <button
              type="button"
              onClick={() => onNavigateSection('products')}
              className="text-xs font-semibold text-violet-700 hover:text-blue-600 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Manage Stock</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {products.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No products in Firestore yet. Seed the catalog or add your first smartphone.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {[...products]
                .sort((a, b) => a.stockCount - b.stockCount)
                .slice(0, 5)
                .map((item) => (
                  <div
                    key={item.id}
                    className="py-2.5 flex items-center justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{item.name}</p>
                      <p className="text-xs text-slate-500">
                        {item.brand} · {formatBDT(item.price)}
                      </p>
                    </div>
                    <span
                      className={`font-mono text-xs font-semibold px-2.5 py-1 rounded-lg border shrink-0 tabular-nums ${
                        item.stockCount === 0
                          ? 'text-rose-700 bg-rose-50 border-rose-200'
                          : item.stockCount <= 5
                          ? 'text-amber-700 bg-amber-50 border-amber-200'
                          : 'text-emerald-700 bg-emerald-50 border-emerald-200'
                      }`}
                    >
                      {item.stockCount} in stock
                    </span>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Orders Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200/80 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-base sm:text-lg text-slate-900">
              Recent Orders & Activity
            </h2>
            <p className="text-xs text-slate-500">
              Latest customer purchases synced from the RJ Mobile Shop storefront
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateSection('orders')}
            className="text-xs sm:text-sm font-semibold text-violet-700 hover:text-blue-600 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <span>All Orders</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {orders.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No orders placed yet. Orders placed by customers on the storefront will appear here in real time.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F8F9FC] border-b border-slate-200/80 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4">Order ID</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Items</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.slice(0, 6).map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => onNavigateSection('orders')}
                    className="hover:bg-violet-50/40 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                      {order.id}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900">{order.customer.fullName}</p>
                      <p className="text-xs text-slate-500">{order.customer.city}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-[220px] truncate">
                      {order.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-md border text-xs font-semibold ${
                          STATUS_BADGE_MAP[order.status] || STATUS_BADGE_MAP.Pending
                        }`}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-violet-700 tabular-nums whitespace-nowrap">
                      {formatBDT(order.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
