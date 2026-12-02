import React, { useMemo, useState } from 'react';
import {
  MapPin,
  Phone,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import { formatBDT } from '../../data/catalog';
import { firestoreService } from '../../services/firestoreService';
import { Order, OrderStatus } from '../../types/store';
import { SafeImage } from '../SafeImage';

interface AdminOrdersManagerProps {
  orders: Order[];
  onNotify: (msg: string) => void;
}

const ALL_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

const STATUS_STYLE: Record<OrderStatus, string> = {
  Pending: 'text-amber-700 bg-amber-50 border-amber-200',
  Confirmed: 'text-blue-700 bg-blue-50 border-blue-200',
  Processing: 'text-indigo-700 bg-indigo-50 border-indigo-200',
  Shipped: 'text-violet-700 bg-violet-50 border-violet-200',
  Delivered: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  Cancelled: 'text-rose-700 bg-rose-50 border-rose-200',
};

export const AdminOrdersManager: React.FC<AdminOrdersManagerProps> = ({
  orders,
  onNotify,
}) => {
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [query, setQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (statusFilter !== 'All' && order.status !== statusFilter) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          order.id.toLowerCase().includes(q) ||
          order.customer.fullName.toLowerCase().includes(q) ||
          order.customer.phone.toLowerCase().includes(q) ||
          order.customer.city.toLowerCase().includes(q) ||
          (order.customer.area || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orders, statusFilter, query]);

  const handleStatusChange = async (order: Order, nextStatus: OrderStatus) => {
    setUpdatingId(order.id);
    try {
      await firestoreService.updateOrderStatus(order.id, nextStatus, order.trackingKey);
      if (selectedOrder && selectedOrder.id === order.id) {
        setSelectedOrder({ ...selectedOrder, status: nextStatus });
      }
      onNotify(`Order ${order.id} marked as ${nextStatus}`);
    } catch {
      onNotify('Failed to update order status.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-xl text-slate-900">
            Order Management ({orders.length})
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Inspect customer orders and update live tracking status across all 6 stages
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search order ID, name, phone..."
            className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:border-violet-600"
          />
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {(['All', ...ALL_STATUSES] as const).map((st) => {
          const count =
            st === 'All'
              ? orders.length
              : orders.filter((o) => o.status === st).length;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                statusFilter === st
                  ? 'bg-violet-700 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:border-violet-300'
              }`}
            >
              {st} ({count})
            </button>
          );
        })}
      </div>

      {/* Orders List / Table */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-10 text-center space-y-2">
          <ShoppingBag className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="font-display font-semibold text-base text-slate-900">
            No matching orders
          </p>
          <p className="text-sm text-slate-500">
            New customer orders from RJ Mobile Shop will stream into this table automatically.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F8F9FC] border-b border-slate-200/80 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4">Order</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Ordered Items</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="font-mono font-bold text-slate-900">{order.id}</p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {new Date(order.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">{order.customer.fullName}</p>
                      <p className="text-xs font-mono text-slate-500">{order.customer.phone}</p>
                    </td>
                    <td className="py-3.5 px-4 max-w-[230px]">
                      <p className="text-slate-700 truncate">
                        {order.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {order.items.reduce((acc, i) => acc + i.quantity, 0)} unit(s)
                      </p>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs uppercase text-slate-600">
                      {order.paymentMethod}
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        aria-label={`Status for order ${order.id}`}
                        disabled={updatingId === order.id}
                        value={order.status}
                        onChange={(e) =>
                          handleStatusChange(order, e.target.value as OrderStatus)
                        }
                        className={`h-9 px-2.5 rounded-lg border text-xs font-semibold cursor-pointer focus:outline-none ${
                          STATUS_STYLE[order.status] || STATUS_STYLE.Pending
                        }`}
                      >
                        {ALL_STATUSES.map((st) => (
                          <option key={st} value={st} className="bg-white text-slate-900">
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-violet-700 tabular-nums whitespace-nowrap">
                      {formatBDT(order.total)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="min-h-[36px] px-3 rounded-lg bg-violet-50 hover:bg-violet-100 text-violet-700 text-xs font-semibold whitespace-nowrap cursor-pointer"
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Order Details Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Order ${selectedOrder.id} details`}
        >
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setSelectedOrder(null)}
          />
          <div className="relative z-10 w-full sm:max-w-xl max-h-[90vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 h-15 border-b border-slate-200/80 flex items-center justify-between shrink-0">
              <div>
                <h3 className="font-mono font-bold text-base text-slate-950">
                  Order #{selectedOrder.id}
                </h3>
                <p className="text-xs text-slate-500">
                  Placed {new Date(selectedOrder.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-5 space-y-5">
              {/* Fulfillment Status Control */}
              <div className="p-4 rounded-2xl bg-[#F8F9FC] border border-slate-200/80 space-y-2.5">
                <p className="text-xs font-semibold text-slate-600">
                  Update Fulfillment Status (syncs live to Order Tracking)
                </p>
                <div className="flex flex-wrap gap-2">
                  {ALL_STATUSES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={updatingId === selectedOrder.id}
                      onClick={() => handleStatusChange(selectedOrder, st)}
                      className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                        selectedOrder.status === st
                          ? 'bg-violet-700 text-white border-violet-700'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-violet-300'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {/* Customer Contact Card */}
              <div className="space-y-2">
                <h4 className="font-display font-semibold text-sm text-slate-900">
                  Customer Information
                </h4>
                <div className="p-4 rounded-2xl border border-slate-200/80 space-y-1.5 text-sm">
                  <p className="font-semibold text-slate-900">
                    {selectedOrder.customer.fullName}
                  </p>
                  <p className="text-slate-600 flex items-center gap-2 font-mono text-xs">
                    <Phone className="w-3.5 h-3.5 text-violet-700" />
                    <span>{selectedOrder.customer.phone}</span>
                  </p>
                  <p className="text-slate-600 flex items-start gap-2 text-xs">
                    <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                    <span>
                      {selectedOrder.customer.address}
                      {selectedOrder.customer.area ? `, ${selectedOrder.customer.area}` : ''},{' '}
                      {selectedOrder.customer.city}
                    </span>
                  </p>
                  {selectedOrder.customer.note && (
                    <p className="text-xs text-slate-500 pt-1">
                      Note: {selectedOrder.customer.note}
                    </p>
                  )}
                </div>
              </div>

              {/* Ordered Products */}
              <div className="space-y-2">
                <h4 className="font-display font-semibold text-sm text-slate-900">
                  Ordered Products
                </h4>
                <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-2xl overflow-hidden">
                  {selectedOrder.items.map((item) => (
                    <div key={item.key} className="p-3 flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-[#F4F6FB] overflow-hidden shrink-0">
                        <SafeImage src={item.image} alt={item.name} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {item.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {item.color} · {item.storage} · Qty {item.quantity}
                        </p>
                      </div>
                      <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums shrink-0">
                        {formatBDT(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Financial Summary */}
              <div className="p-4 rounded-2xl bg-[#F8F9FC] border border-slate-200/80 space-y-1.5 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Payment Method</span>
                  <span className="font-mono uppercase font-semibold text-slate-900">
                    {selectedOrder.paymentMethod}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">{formatBDT(selectedOrder.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Delivery Fee</span>
                  <span className="font-mono tabular-nums">
                    {selectedOrder.deliveryFee === 0 ? 'Free' : formatBDT(selectedOrder.deliveryFee)}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-200/70 flex justify-between font-bold text-base text-slate-950">
                  <span>Total</span>
                  <span className="font-mono text-violet-700 tabular-nums">
                    {formatBDT(selectedOrder.total)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
