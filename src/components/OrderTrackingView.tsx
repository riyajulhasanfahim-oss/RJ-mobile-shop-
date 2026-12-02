import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Cog,
  MapPin,
  Package,
  Search,
  Truck,
  XCircle,
} from 'lucide-react';
import { formatBDT } from '../data/catalog';
import {
  buildTrackingKey,
  firestoreService,
  maskCustomerName,
} from '../services/firestoreService';
import { Order, OrderStatus, OrderTrackingRecord } from '../types/store';

interface OrderTrackingViewProps {
  initialOrderId?: string;
  initialPhone?: string;
  recentOrders: Order[];
  onBrowseShop: () => void;
}

const TRACKING_STEPS: {
  status: OrderStatus;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    status: 'Pending',
    label: 'Pending',
    desc: 'Order received & awaiting verification',
    icon: Clock,
  },
  {
    status: 'Confirmed',
    label: 'Confirmed',
    desc: 'Order verified by RJ Mobile Shop',
    icon: CheckCircle2,
  },
  {
    status: 'Processing',
    label: 'Processing',
    desc: 'IMEI check & protective packaging',
    icon: Cog,
  },
  {
    status: 'Shipped',
    label: 'Shipped',
    desc: 'Handed over to insured courier',
    icon: Truck,
  },
  {
    status: 'Delivered',
    label: 'Delivered',
    desc: 'Delivered to customer',
    icon: Package,
  },
];

const STATUS_BADGE: Record<OrderStatus, string> = {
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Confirmed: 'bg-blue-50 text-blue-800 border-blue-200',
  Processing: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Shipped: 'bg-violet-50 text-violet-800 border-violet-200',
  Delivered: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Cancelled: 'bg-rose-50 text-rose-800 border-rose-200',
};

export const OrderTrackingView: React.FC<OrderTrackingViewProps> = ({
  initialOrderId = '',
  initialPhone = '',
  recentOrders,
  onBrowseShop,
}) => {
  const [orderIdInput, setOrderIdInput] = useState(initialOrderId);
  const [phoneInput, setPhoneInput] = useState(initialPhone);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<OrderTrackingRecord | null>(null);
  const [searched, setSearched] = useState(false);

  const performLookup = async (rawOrderId: string, rawPhone: string) => {
    const cleanId = rawOrderId.trim().replace(/^#/, '');
    const cleanPhone = rawPhone.trim();

    if (!cleanId || !cleanPhone) {
      setError('Please enter both your Order ID and Mobile Phone Number.');
      return;
    }

    setError(null);
    setLoading(true);
    setSearched(true);

    try {
      const record = await firestoreService.lookupOrderTracking(cleanId, cleanPhone);
      if (record) {
        setResult(record);
        return;
      }

      // Fallback check against signed-in user's loaded orders (for earlier orders without tracking projection)
      const expectedKey = buildTrackingKey(cleanId, cleanPhone);
      const matchedLocal = recentOrders.find(
        (o) =>
          o.id.toUpperCase() === cleanId.toUpperCase() &&
          buildTrackingKey(o.id, o.customer.phone) === expectedKey
      );

      if (matchedLocal) {
        setResult({
          trackingKey: expectedKey,
          orderId: matchedLocal.id,
          customerId: matchedLocal.customerId || '',
          status: matchedLocal.status,
          customerLabel: maskCustomerName(matchedLocal.customer.fullName),
          city: matchedLocal.customer.city,
          area: matchedLocal.customer.area,
          itemCount: matchedLocal.items.reduce((sum, i) => sum + i.quantity, 0),
          itemSummary: matchedLocal.items.map((i) => `${i.name} ×${i.quantity}`).join(', '),
          total: matchedLocal.total,
          paymentMethod: matchedLocal.paymentMethod,
          createdAt: matchedLocal.createdAt,
          updatedAt: matchedLocal.updatedAt || matchedLocal.createdAt,
        });
      } else {
        setResult(null);
      }
    } catch {
      setError('Unable to check order status right now. Please try again in a moment.');
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialOrderId && initialPhone) {
      setOrderIdInput(initialOrderId);
      setPhoneInput(initialPhone);
      void performLookup(initialOrderId, initialPhone);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialOrderId, initialPhone]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLookup(orderIdInput, phoneInput);
  };

  const activeStepIndex = result
    ? TRACKING_STEPS.findIndex((s) => s.status === result.status)
    : -1;

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 pb-24 md:pb-16 space-y-8">
      {/* Page Title */}
      <div className="text-center space-y-2">
        <p className="text-xs font-semibold text-violet-700">Live Fulfillment Tracker</p>
        <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-950 tracking-tight">
          Track Your RJ Mobile Shop Order
        </h1>
        <p className="text-sm text-slate-500 max-w-xl mx-auto">
          Enter your Order ID and the phone number used during checkout to view real-time delivery updates.
        </p>
      </div>

      {/* Lookup Card */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-7 shadow-[0_8px_30px_rgba(91,33,182,0.06)] space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="track-order-id"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Order ID *
            </label>
            <input
              id="track-order-id"
              type="text"
              required
              value={orderIdInput}
              onChange={(e) => setOrderIdInput(e.target.value)}
              placeholder="e.g. RJ-482910-42"
              className="w-full h-12 px-4 rounded-xl border border-slate-200 text-sm font-mono text-slate-900 focus:outline-none focus:border-violet-600 focus:ring-2 focus:ring-violet-100"
            />
          </div>

          <div>
            <label
              htmlFor="track-phone"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Phone Number *
            </label>
            <input
              id="track-phone"
              type="tel"
              required
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="e.g. 01711-889900"
              className="w-full h-12 px-4 rounded-xl border border-slate-200 text-sm font-mono text-slate-900 focus:outline-none focus:border-violet-600 focus:ring-2 focus:ring-violet-100"
            />
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-800">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full sm:w-auto min-h-[48px] px-7 rounded-xl bg-gradient-to-r from-violet-700 to-blue-600 hover:from-violet-800 hover:to-blue-700 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-md shadow-violet-700/20 cursor-pointer"
        >
          <Search className="w-4 h-4" />
          <span>{loading ? 'Checking Order Status...' : 'Track Order'}</span>
        </button>

        {/* Quick-fill pills for signed-in user's recent orders */}
        {recentOrders.length > 0 && (
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Your recent orders:</span>
            {recentOrders.slice(0, 4).map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => {
                  setOrderIdInput(o.id);
                  setPhoneInput(o.customer.phone);
                  void performLookup(o.id, o.customer.phone);
                }}
                className="px-2.5 py-1 rounded-lg bg-violet-50 hover:bg-violet-100 border border-violet-200 text-violet-800 font-mono text-xs font-semibold cursor-pointer"
              >
                #{o.id}
              </button>
            ))}
          </div>
        )}
      </form>

      {/* Tracking Result */}
      {searched && !loading && !result && !error && (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
            <Package className="w-6 h-6" />
          </div>
          <h2 className="font-display font-bold text-lg text-slate-900">
            No matching order found
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Double-check your Order ID (e.g., <span className="font-mono">RJ-123456-78</span>) and ensure the phone number matches the one used during checkout.
          </p>
        </div>
      )}

      {result && (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-7 shadow-[0_8px_30px_rgba(15,23,42,0.05)] space-y-6">
          {/* Result Header */}
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <p className="text-xs text-slate-500">Order Reference</p>
              <h2 className="font-mono font-extrabold text-xl text-slate-950">
                #{result.orderId}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Placed on{' '}
                {new Date(result.createdAt).toLocaleString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
            <span
              className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold ${
                STATUS_BADGE[result.status] || STATUS_BADGE.Pending
              }`}
            >
              {result.status}
            </span>
          </div>

          {/* Cancelled Banner or 5-Step Progress Timeline */}
          {result.status === 'Cancelled' ? (
            <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3">
              <XCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-display font-bold text-base text-rose-900">
                  Order Cancelled
                </p>
                <p className="text-sm text-rose-800/90">
                  This order has been cancelled. If you believe this was a mistake or want to reorder, please contact our RJ Care support desk.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs font-semibold text-slate-500">Fulfillment Progress</p>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                {TRACKING_STEPS.map((step, idx) => {
                  const Icon = step.icon;
                  const completed = idx <= activeStepIndex;
                  const isCurrent = idx === activeStepIndex;
                  return (
                    <div
                      key={step.status}
                      className={`p-3.5 rounded-2xl border transition-all ${
                        isCurrent
                          ? 'border-violet-600 bg-violet-50/90 ring-1 ring-violet-600'
                          : completed
                          ? 'border-emerald-200 bg-emerald-50/50'
                          : 'border-slate-200/80 bg-[#FAFBFD] opacity-70'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1.5">
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                            isCurrent
                              ? 'bg-violet-700 text-white'
                              : completed
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-200 text-slate-500'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <span
                          className={`font-display font-bold text-xs ${
                            isCurrent
                              ? 'text-violet-900'
                              : completed
                              ? 'text-emerald-900'
                              : 'text-slate-500'
                          }`}
                        >
                          {step.label}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 leading-snug">{step.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-[#F8F9FC] border border-slate-200/80 text-sm">
            <div className="space-y-1">
              <p className="text-xs text-slate-500">Recipient & Destination</p>
              <p className="font-semibold text-slate-900">{result.customerLabel}</p>
              <p className="text-xs text-slate-600 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-violet-700 shrink-0" />
                <span>
                  {result.area ? `${result.area}, ` : ''}
                  {result.city}
                </span>
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs text-slate-500">Items ({result.itemCount})</p>
              <p className="font-medium text-slate-900 text-xs sm:text-sm leading-snug">
                {result.itemSummary}
              </p>
            </div>

            <div className="space-y-1 sm:text-right">
              <p className="text-xs text-slate-500">Total Payable</p>
              <p className="font-mono font-bold text-lg text-violet-700 tabular-nums">
                {formatBDT(result.total)}
              </p>
              <p className="text-xs font-mono uppercase text-slate-500">
                {result.paymentMethod === 'cod' ? 'Cash on Delivery' : result.paymentMethod}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs text-slate-400">
              Last updated: {new Date(result.updatedAt).toLocaleString()}
            </p>
            <button
              type="button"
              onClick={onBrowseShop}
              className="text-xs font-semibold text-violet-700 hover:text-blue-600 cursor-pointer"
            >
              Continue Shopping →
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
