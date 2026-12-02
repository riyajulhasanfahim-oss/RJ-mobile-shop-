import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  Smartphone,
  Truck,
  X,
} from 'lucide-react';
import {
  FREE_DELIVERY_THRESHOLD,
  STANDARD_DELIVERY_FEE,
  formatBDT,
} from '../data/catalog';
import {
  CartItem,
  CustomerProfile,
  Order,
  OrderCustomer,
  PaymentMethod,
} from '../types/store';
import { SafeImage } from './SafeImage';

interface OrderModalProps {
  open: boolean;
  items: CartItem[];
  profile: CustomerProfile;
  onClose: () => void;
  onSubmitOrder: (params: {
    items: CartItem[];
    subtotal: number;
    deliveryFee: number;
    paymentMethod: PaymentMethod;
    customer: OrderCustomer;
  }) => Order | Promise<Order>;
  onViewOrders: () => void;
}

const CITIES = [
  'Dhaka',
  'Chattogram',
  'Sylhet',
  'Rajshahi',
  'Khulna',
  'Barishal',
  'Rangpur',
  'Mymensingh',
];

export const OrderModal: React.FC<OrderModalProps> = ({
  open,
  items,
  profile,
  onClose,
  onSubmitOrder,
  onViewOrders,
}) => {
  const [fullName, setFullName] = useState(profile.fullName === 'Guest Shopper' ? '' : profile.fullName);
  const [phone, setPhone] = useState(profile.phone);
  const [city, setCity] = useState(profile.city || 'Dhaka');
  const [address, setAddress] = useState(profile.address);
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (open) {
      setConfirmedOrder(null);
      setError('');
      setFullName(profile.fullName === 'Guest Shopper' ? '' : profile.fullName);
      setPhone(profile.phone);
      setCity(profile.city || 'Dhaka');
      setAddress(profile.address);
    }
  }, [open, profile]);

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const deliveryFee = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
  const total = subtotal + deliveryFee;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim() || !address.trim()) {
      setError('Please complete your full name, phone number, and delivery address.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const created = await onSubmitOrder({
        items,
        subtotal,
        deliveryFee,
        paymentMethod,
        customer: {
          fullName: fullName.trim(),
          phone: phone.trim(),
          city,
          address: address.trim(),
          note: note.trim() || undefined,
        },
      });
      setConfirmedOrder(created);
    } catch {
      setError('Unable to complete order right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Order checkout"
    >
      <div
        className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
        onClick={onClose}
      />

      <div className="relative z-10 w-full sm:max-w-2xl max-h-[92vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 sm:px-6 h-16 border-b border-slate-200/80 flex items-center justify-between shrink-0">
          <div>
            <h2 className="font-display font-bold text-lg text-slate-900">
              {confirmedOrder ? 'Order Confirmed' : 'Complete Your Order'}
            </h2>
            <p className="text-xs text-slate-500">RJ Mobile Shop Express Checkout</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout modal"
            className="min-w-[44px] min-h-[44px] -mr-2 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {confirmedOrder ? (
            <div className="py-4 text-center space-y-5">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div className="space-y-1.5">
                <p className="font-mono text-xs font-semibold text-violet-700">
                  Order #{confirmedOrder.id} Confirmed · Preparing Shipment
                </p>
                <h3 className="font-display font-bold text-2xl text-slate-950">
                  Thank you, {confirmedOrder.customer.fullName}
                </h3>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Our RJ Mobile Shop fulfillment team will call{' '}
                  <span className="font-mono font-semibold text-slate-900">
                    {confirmedOrder.customer.phone}
                  </span>{' '}
                  shortly to verify delivery to {confirmedOrder.customer.city}.
                </p>
              </div>

              {/* Order Receipt Summary */}
              <div className="text-left bg-[#F8F9FC] rounded-2xl border border-slate-200/80 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500 border-b border-slate-200/70 pb-2">
                  <span>Order Summary</span>
                  <span className="font-mono uppercase">{confirmedOrder.paymentMethod}</span>
                </div>
                {confirmedOrder.items.map((item) => (
                  <div key={item.key} className="flex items-center justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">
                        {item.name} × {item.quantity}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.color} · {item.storage}
                      </p>
                    </div>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums shrink-0">
                      {formatBDT(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                ))}
                <div className="pt-2.5 border-t border-slate-200/70 flex items-center justify-between text-base font-bold text-slate-950">
                  <span>Total Payable</span>
                  <span className="font-mono text-violet-700 tabular-nums">
                    {formatBDT(confirmedOrder.total)}
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewOrders();
                  }}
                  className="w-full sm:w-auto min-h-[46px] px-6 rounded-xl bg-gradient-to-r from-violet-700 to-blue-600 text-white text-sm font-semibold cursor-pointer"
                >
                  Track Order in Account
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full sm:w-auto min-h-[46px] px-6 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold cursor-pointer"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Compact Order Preview */}
              <div className="rounded-2xl bg-[#F8F9FC] border border-slate-200/80 p-4 space-y-3">
                <div className="space-y-2.5 max-h-40 overflow-y-auto">
                  {items.map((item) => (
                    <div key={item.key} className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-white border border-slate-100 overflow-hidden shrink-0">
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
                      <span className="font-mono text-sm font-semibold text-violet-700 tabular-nums shrink-0">
                        {formatBDT(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-slate-200/70 flex items-center justify-between text-sm">
                  <span className="text-slate-600">
                    Delivery ({deliveryFee === 0 ? 'Free Express' : formatBDT(deliveryFee)})
                  </span>
                  <span className="font-mono font-bold text-base text-slate-950 tabular-nums">
                    Total: {formatBDT(total)}
                  </span>
                </div>
              </div>

              {/* Customer Delivery Information */}
              <div className="space-y-4">
                <h3 className="font-display font-semibold text-sm text-slate-900">
                  Delivery Information
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label htmlFor="order-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                      Full Name *
                    </label>
                    <input
                      id="order-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Rafiqul Islam"
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-violet-600 focus:ring-2 focus:ring-violet-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="order-phone" className="block text-xs font-medium text-slate-700 mb-1.5">
                      Mobile Number *
                    </label>
                    <input
                      id="order-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+880 17XX-XXXXXX"
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm font-mono text-slate-900 focus:outline-none focus:border-violet-600 focus:ring-2 focus:ring-violet-100"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label htmlFor="order-city" className="block text-xs font-medium text-slate-700 mb-1.5">
                      District / City *
                    </label>
                    <select
                      id="order-city"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-violet-600"
                    >
                      {CITIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="order-address" className="block text-xs font-medium text-slate-700 mb-1.5">
                      Full Delivery Address *
                    </label>
                    <input
                      id="order-address"
                      type="text"
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="House, Road, Area / Thana"
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-violet-600 focus:ring-2 focus:ring-violet-100"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="order-note" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Delivery Note (Optional)
                  </label>
                  <input
                    id="order-note"
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Preferred delivery window or instructions"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-violet-600 focus:ring-2 focus:ring-violet-100"
                  />
                </div>
              </div>

              {/* Payment Method Selector */}
              <div className="space-y-2.5">
                <h3 className="font-display font-semibold text-sm text-slate-900">
                  Payment Method
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {(
                    [
                      { id: 'cod', label: 'Cash on Delivery', icon: Truck },
                      { id: 'bkash', label: 'bKash', icon: Smartphone },
                      { id: 'nagad', label: 'Nagad', icon: Smartphone },
                      { id: 'card', label: 'Card / EMI', icon: CreditCard },
                    ] as const
                  ).map((method) => {
                    const Icon = method.icon;
                    const active = paymentMethod === method.id;
                    return (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => setPaymentMethod(method.id)}
                        className={`min-h-[52px] px-3 py-2 rounded-xl border text-xs font-semibold flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                          active
                            ? 'border-violet-700 bg-violet-50 text-violet-900 ring-1 ring-violet-700'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span className="whitespace-nowrap">{method.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {error && (
                <p role="alert" className="text-xs font-medium text-rose-600 bg-rose-50 px-3.5 py-2.5 rounded-xl">
                  {error}
                </p>
              )}

              <div className="space-y-3 pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[50px] px-6 rounded-xl bg-gradient-to-r from-violet-700 to-blue-600 hover:from-violet-800 hover:to-blue-700 disabled:opacity-60 text-white font-semibold text-sm shadow-md shadow-violet-700/20 active:scale-[0.99] transition-all cursor-pointer"
                >
                  {submitting ? 'Placing Order...' : `Confirm Order · ${formatBDT(total)}`}
                </button>
                <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-violet-700" />
                  <span>100% Authentic Sealed Box · Verify IMEI Before Payment</span>
                </p>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
