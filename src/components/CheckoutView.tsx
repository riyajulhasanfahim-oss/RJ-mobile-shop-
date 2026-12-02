import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  CheckCircle2,
  CreditCard,
  Lock,
  LogIn,
  MapPin,
  Package,
  ShieldCheck,
  Smartphone,
  Truck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatBDT } from '../data/catalog';
import {
  BANGLADESH_DISTRICTS,
  calculateDeliveryCharge,
  normalizePhoneForTracking,
} from '../services/firestoreService';
import {
  CartItem,
  CustomerProfile,
  Order,
  OrderCustomer,
  PaymentMethod,
  Product,
  SiteSettings,
} from '../types/store';
import { SafeImage } from './SafeImage';

interface CheckoutViewProps {
  items: CartItem[];
  products: Product[];
  profile: CustomerProfile;
  siteSettings: SiteSettings;
  isExpressMode: boolean;
  onBack: () => void;
  onSubmitOrder: (params: {
    orderId: string;
    items: CartItem[];
    paymentMethod: PaymentMethod;
    customer: OrderCustomer;
  }) => Promise<Order>;
  onTrackOrder: (orderId: string, phone: string) => void;
  onViewAccountOrders: () => void;
  onContinueShopping: () => void;
}

function generateSessionOrderId(): string {
  return `RJ-${Date.now().toString().slice(-6)}-${Math.floor(10 + Math.random() * 89)}`;
}

export const CheckoutView: React.FC<CheckoutViewProps> = ({
  items,
  products,
  profile,
  siteSettings,
  isExpressMode,
  onBack,
  onSubmitOrder,
  onTrackOrder,
  onViewAccountOrders,
  onContinueShopping,
}) => {
  const { user, signInWithGoogle, authError } = useAuth();

  const [fullName, setFullName] = useState(profile.fullName || '');
  const [phone, setPhone] = useState(profile.phone || '');
  const [email, setEmail] = useState(profile.email || user?.email || '');
  const [city, setCity] = useState(profile.city || siteSettings.insideCityName || 'Dhaka');
  const [area, setArea] = useState(profile.area || '');
  const [address, setAddress] = useState(profile.address || '');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');

  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  // Idempotent order ID + submission lock prevents duplicate order creation on double-click
  const sessionOrderIdRef = useRef<string>(generateSessionOrderId());
  const submittingLockRef = useRef<boolean>(false);

  useEffect(() => {
    setFullName((prev) => prev || profile.fullName || user?.displayName || '');
    setPhone((prev) => prev || profile.phone || '');
    setEmail((prev) => prev || profile.email || user?.email || '');
    setCity((prev) => prev || profile.city || siteSettings.insideCityName || 'Dhaka');
    setArea((prev) => prev || profile.area || '');
    setAddress((prev) => prev || profile.address || '');
  }, [profile, user, siteSettings.insideCityName]);

  const productMap = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  // Recompute authoritative preview prices from live products
  const resolvedItems = useMemo(() => {
    return items.map((item) => {
      const live = productMap.get(item.productId);
      if (!live) {
        return { item, liveProduct: null, unitPrice: item.unitPrice, stockOk: true };
      }
      const matchedStorage = live.storageOptions.find((s) => s.label === item.storage);
      const unitPrice = Math.max(0, live.price + (matchedStorage?.priceDelta || 0));
      return {
        item,
        liveProduct: live,
        unitPrice,
        stockOk: live.inStock && live.stockCount >= item.quantity,
      };
    });
  }, [items, productMap]);

  const stockErrorItem = useMemo(() => {
    const qtyByProduct = new Map<string, number>();
    for (const entry of resolvedItems) {
      const next = (qtyByProduct.get(entry.item.productId) || 0) + entry.item.quantity;
      qtyByProduct.set(entry.item.productId, next);
      if (entry.liveProduct && (!entry.liveProduct.inStock || entry.liveProduct.stockCount < next)) {
        return entry;
      }
    }
    return null;
  }, [resolvedItems]);

  const subtotal = resolvedItems.reduce(
    (sum, entry) => sum + entry.unitPrice * entry.item.quantity,
    0
  );

  const deliveryInfo = useMemo(
    () =>
      calculateDeliveryCharge({
        subtotal,
        city,
        settings: siteSettings,
      }),
    [subtotal, city, siteSettings]
  );

  const payableTotal = subtotal + deliveryInfo.deliveryFee;

  const isVerifiedSignedIn = Boolean(user && user.emailVerified);

  const validateInputs = (): string | null => {
    if (items.length === 0) {
      return 'Your cart is empty. Add a product before placing an order.';
    }
    if (stockErrorItem && stockErrorItem.liveProduct) {
      return `Insufficient stock for ${stockErrorItem.liveProduct.name} (only ${stockErrorItem.liveProduct.stockCount} available).`;
    }
    if (fullName.trim().length < 2) {
      return 'Please enter your full name (at least 2 characters).';
    }
    const digits = normalizePhoneForTracking(phone);
    if (digits.length < 10 || digits.length > 15) {
      return 'Please enter a valid mobile phone number (e.g., 01711-889900).';
    }
    if (!city.trim()) {
      return 'Please select your district / city.';
    }
    if (area.trim().length < 2) {
      return 'Please enter your area or thana (e.g., Uttara, Dhanmondi, Agrabad).';
    }
    if (address.trim().length < 5) {
      return 'Please enter your full delivery address (house, road, block).';
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingLockRef.current || submitting) return;

    const validationError = validateInputs();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    if (!isVerifiedSignedIn) {
      setFormError('Please sign in with Google below to place a verified order.');
      return;
    }

    setFormError(null);
    submittingLockRef.current = true;
    setSubmitting(true);

    try {
      const order = await onSubmitOrder({
        orderId: sessionOrderIdRef.current,
        items,
        paymentMethod,
        customer: {
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim() || user?.email || undefined,
          city: city.trim(),
          area: area.trim(),
          address: address.trim(),
          note: note.trim() || undefined,
        },
      });
      setPlacedOrder(order);
      // Generate fresh session ID for any future checkout
      sessionOrderIdRef.current = generateSessionOrderId();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Could not submit your order right now. Please try again.';
      setFormError(message);
    } finally {
      submittingLockRef.current = false;
      setSubmitting(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Order Confirmation Page
  // ---------------------------------------------------------------------------
  if (placedOrder) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 pb-24 md:pb-16">
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_12px_40px_rgba(91,33,182,0.08)] overflow-hidden">
          <div className="bg-gradient-to-r from-violet-700 via-purple-700 to-blue-600 px-6 py-8 text-center text-white space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-white/15 backdrop-blur-xs flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9 text-white" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-100">
              Order Confirmed · RJ Mobile Shop
            </p>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
              Thank you, {placedOrder.customer.fullName}!
            </h1>
            <p className="text-sm text-violet-100 max-w-md mx-auto">
              Your order has been securely recorded and stock has been reserved. Our team will call{' '}
              <span className="font-mono font-semibold text-white">
                {placedOrder.customer.phone}
              </span>{' '}
              shortly to confirm dispatch.
            </p>
          </div>

          <div className="p-5 sm:p-8 space-y-6">
            {/* Order ID + Status Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-[#F8F9FC] border border-slate-200/80 text-sm">
              <div>
                <p className="text-xs text-slate-500">Order ID</p>
                <p className="font-mono font-bold text-slate-950 text-base mt-0.5">
                  {placedOrder.id}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Status</p>
                <p className="font-semibold text-amber-700 mt-0.5">
                  {placedOrder.status}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Payment Method</p>
                <p className="font-mono uppercase font-semibold text-slate-900 mt-0.5">
                  {placedOrder.paymentMethod === 'cod'
                    ? 'Cash on Delivery'
                    : placedOrder.paymentMethod}
                </p>
              </div>
            </div>

            {/* Delivery Info */}
            <div className="p-4 rounded-2xl border border-slate-200/80 space-y-1.5 text-sm">
              <p className="font-display font-semibold text-slate-900 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-violet-700" />
                <span>Delivery Destination</span>
              </p>
              <p className="text-slate-700">
                {placedOrder.customer.fullName} ·{' '}
                <span className="font-mono">{placedOrder.customer.phone}</span>
              </p>
              <p className="text-slate-600 text-xs sm:text-sm">
                {placedOrder.customer.address}
                {placedOrder.customer.area ? `, ${placedOrder.customer.area}` : ''},{' '}
                {placedOrder.customer.city}
              </p>
            </div>

            {/* Ordered Items */}
            <div className="space-y-2.5">
              <p className="font-display font-semibold text-sm text-slate-900">
                Ordered Items ({placedOrder.items.reduce((a, b) => a + b.quantity, 0)})
              </p>
              <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 overflow-hidden">
                {placedOrder.items.map((item) => (
                  <div key={item.key} className="p-3.5 flex items-center gap-3">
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

            {/* Totals */}
            <div className="p-4 rounded-2xl bg-[#F8F9FC] border border-slate-200/80 space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatBDT(placedOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery Charge</span>
                <span className="font-mono tabular-nums text-emerald-700 font-medium">
                  {placedOrder.deliveryFee === 0
                    ? 'Free'
                    : formatBDT(placedOrder.deliveryFee)}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-base text-slate-950">
                <span>Final Payable Amount</span>
                <span className="font-mono text-violet-700 tabular-nums">
                  {formatBDT(placedOrder.total)}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <button
                type="button"
                onClick={() => onTrackOrder(placedOrder.id, placedOrder.customer.phone)}
                className="min-h-[48px] px-4 rounded-xl bg-gradient-to-r from-violet-700 to-blue-600 hover:from-violet-800 hover:to-blue-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-md shadow-violet-700/20 cursor-pointer"
              >
                <Package className="w-4 h-4" />
                <span>Track Order</span>
              </button>
              <button
                type="button"
                onClick={onViewAccountOrders}
                className="min-h-[48px] px-4 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-800 border border-violet-200 text-sm font-semibold cursor-pointer"
              >
                View My Orders
              </button>
              <button
                type="button"
                onClick={onContinueShopping}
                className="min-h-[48px] px-4 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-sm font-semibold cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ---------------------------------------------------------------------------
  // Empty Cart Guard
  // ---------------------------------------------------------------------------
  if (items.length === 0) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-12 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-violet-50 text-violet-700 flex items-center justify-center mx-auto">
          <Package className="w-8 h-8" />
        </div>
        <h1 className="font-display font-bold text-2xl text-slate-900">
          Your checkout cart is empty
        </h1>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          Select a smartphone or accessory from RJ Mobile Shop to start your order.
        </p>
        <button
          type="button"
          onClick={onContinueShopping}
          className="min-h-[46px] px-6 rounded-xl bg-gradient-to-r from-violet-700 to-blue-600 text-white text-sm font-semibold cursor-pointer"
        >
          Browse Smartphones
        </button>
      </section>
    );
  }

  // ---------------------------------------------------------------------------
  // Main Mobile-Friendly Checkout Page
  // ---------------------------------------------------------------------------
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 md:pb-14 space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-600 hover:text-violet-700 mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isExpressMode ? 'Back to Product' : 'Back to Store'}</span>
          </button>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-950 tracking-tight">
            Secure Checkout
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Fast delivery across Bangladesh · Live stock verification & official warranty
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-violet-50 border border-violet-200/80 text-xs font-semibold text-violet-800">
          <Lock className="w-3.5 h-3.5" />
          <span>Verified Price & Stock Protection</span>
        </div>
      </div>

      {/* Sign-In Verification Banner when Guest */}
      {!isVerifiedSignedIn && (
        <div className="rounded-2xl bg-gradient-to-r from-violet-700 via-purple-700 to-blue-600 text-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md shadow-violet-900/15">
          <div className="space-y-1">
            <p className="font-display font-bold text-base">
              {user && !user.emailVerified
                ? 'Verify your email or sign in with Google to place orders'
                : 'Sign in with Google to complete your order'}
            </p>
            <p className="text-xs sm:text-sm text-violet-100 max-w-xl">
              Signing in protects your order history, automatically saves your delivery details, and reserves live product stock securely in Cloud Firestore.
            </p>
            {authError && (
              <p className="text-xs text-amber-200 font-medium pt-1">{authError}</p>
            )}
          </div>
          <button
            type="button"
            onClick={signInWithGoogle}
            className="min-h-[46px] px-5 rounded-xl bg-white text-violet-800 hover:bg-violet-50 text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign in with Google</span>
          </button>
        </div>
      )}

      {/* Main Responsive Split */}
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start"
      >
        {/* Left: Delivery Details + Payment Method */}
        <div className="lg:col-span-7 space-y-6">
          {/* Customer & Delivery Information */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 space-y-4 shadow-[0_4px_20px_rgba(15,23,42,0.03)]">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display font-bold text-lg text-slate-900">
                  Delivery Information
                </h2>
                <p className="text-xs text-slate-500">
                  Enter recipient contact and full shipping address
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="co-name"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Customer Full Name *
                </label>
                <input
                  id="co-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Rahim Uddin"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-violet-600 focus:ring-2 focus:ring-violet-100"
                />
              </div>

              <div>
                <label
                  htmlFor="co-phone"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Mobile Phone Number *
                </label>
                <input
                  id="co-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01711-889900"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm font-mono text-slate-900 focus:outline-none focus:border-violet-600 focus:ring-2 focus:ring-violet-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="co-city"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  District / City *
                </label>
                <select
                  id="co-city"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-violet-600 focus:ring-2 focus:ring-violet-100"
                >
                  {BANGLADESH_DISTRICTS.map((dist) => (
                    <option key={dist} value={dist}>
                      {dist}
                    </option>
                  ))}
                  {!BANGLADESH_DISTRICTS.includes(city) && city && (
                    <option value={city}>{city}</option>
                  )}
                </select>
              </div>

              <div>
                <label
                  htmlFor="co-area"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Area / Thana *
                </label>
                <input
                  id="co-area"
                  type="text"
                  required
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="e.g. Dhanmondi, Uttara, Mirpur 10"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-violet-600 focus:ring-2 focus:ring-violet-100"
                />
              </div>
            </div>

            {/* Live Delivery Zone Banner */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-violet-50 to-blue-50 border border-violet-100 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-slate-700">
                <Truck className="w-4 h-4 text-violet-700 shrink-0" />
                <span>
                  Delivery Zone:{' '}
                  <strong className="text-slate-900">{deliveryInfo.zoneLabel}</strong>
                </span>
              </div>
              <span className="font-mono font-bold text-violet-700 tabular-nums shrink-0">
                {deliveryInfo.isFreeDelivery
                  ? 'FREE DELIVERY'
                  : formatBDT(deliveryInfo.deliveryFee)}
              </span>
            </div>

            <div>
              <label
                htmlFor="co-address"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Full Delivery Address *
              </label>
              <textarea
                id="co-address"
                rows={3}
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House #, Road #, Apartment / Floor, Nearby Landmark"
                className="w-full p-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-violet-600 focus:ring-2 focus:ring-violet-100"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="co-email"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Email Address (Optional)
                </label>
                <input
                  id="co-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-violet-600 focus:ring-2 focus:ring-violet-100"
                />
              </div>

              <div>
                <label
                  htmlFor="co-note"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Delivery Note (Optional)
                </label>
                <input
                  id="co-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Call before arriving"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-violet-600 focus:ring-2 focus:ring-violet-100"
                />
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 space-y-4 shadow-[0_4px_20px_rgba(15,23,42,0.03)]">
            <div>
              <h2 className="font-display font-bold text-lg text-slate-900">
                Payment Method
              </h2>
              <p className="text-xs text-slate-500">
                Choose Cash on Delivery to inspect your sealed handset before paying
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  {
                    id: 'cod',
                    label: 'Cash on Delivery',
                    sub: 'Pay cash at doorstep',
                    icon: Banknote,
                  },
                  {
                    id: 'bkash',
                    label: 'bKash Payment',
                    sub: 'Fast mobile checkout',
                    icon: Smartphone,
                  },
                  {
                    id: 'nagad',
                    label: 'Nagad Payment',
                    sub: 'Zero extra fee',
                    icon: Smartphone,
                  },
                  {
                    id: 'card',
                    label: 'Visa / Mastercard',
                    sub: 'Card on delivery / EMI',
                    icon: CreditCard,
                  },
                ] as const
              ).map((option) => {
                const Icon = option.icon;
                const active = paymentMethod === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setPaymentMethod(option.id)}
                    className={`min-h-[60px] p-3.5 rounded-2xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                      active
                        ? 'border-violet-700 bg-violet-50/80 ring-1 ring-violet-700'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        active ? 'bg-violet-700 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">{option.label}</p>
                      <p className="text-xs text-slate-500 truncate">{option.sub}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Sticky Order Summary & Final Payable Breakdown */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 space-y-5 shadow-[0_6px_28px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display font-bold text-lg text-slate-900">
              Order Summary
            </h2>
            <span className="text-xs font-mono font-semibold text-violet-700 bg-violet-50 px-2.5 py-1 rounded-lg tabular-nums">
              {items.reduce((acc, i) => acc + i.quantity, 0)} item(s)
            </span>
          </div>

          <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto pr-1">
            {resolvedItems.map(({ item, liveProduct, unitPrice, stockOk }) => (
              <div key={item.key} className="py-3 flex items-center gap-3">
                <div className="w-14 h-14 rounded-xl bg-[#F4F6FB] border border-slate-100 overflow-hidden shrink-0">
                  <SafeImage src={item.image} alt={item.name} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {item.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {item.color} · {item.storage} · Qty {item.quantity}
                  </p>
                  {!stockOk && liveProduct && (
                    <p className="text-[11px] font-semibold text-rose-600 mt-0.5">
                      Only {liveProduct.stockCount} left in stock
                    </p>
                  )}
                </div>
                <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums shrink-0">
                  {formatBDT(unitPrice * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          {/* Pricing Breakdown */}
          <div className="p-4 rounded-2xl bg-[#F8F9FC] border border-slate-200/80 space-y-2 text-sm">
            <div className="flex items-center justify-between text-slate-600">
              <span>Products Subtotal</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatBDT(subtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span>
                Delivery Charge{' '}
                <span className="text-xs text-slate-400">({deliveryInfo.zoneLabel})</span>
              </span>
              <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                {deliveryInfo.deliveryFee === 0
                  ? 'Free'
                  : formatBDT(deliveryInfo.deliveryFee)}
              </span>
            </div>
            <div className="text-[11px] text-slate-500 pt-1">
              Inside {siteSettings.insideCityName}: {formatBDT(siteSettings.insideCityDeliveryCharge)} · Outside {siteSettings.insideCityName}: {formatBDT(siteSettings.outsideCityDeliveryCharge)}
              {siteSettings.freeDeliveryThreshold > 0
                ? ` · Free over ${formatBDT(siteSettings.freeDeliveryThreshold)}`
                : ''}
            </div>
            <div className="pt-2.5 border-t border-slate-200 flex items-center justify-between text-base font-bold text-slate-950">
              <span>Final Payable Amount</span>
              <span className="font-mono text-lg text-violet-700 tabular-nums">
                {formatBDT(payableTotal)}
              </span>
            </div>
          </div>

          {/* Error Feedback */}
          {formError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-800"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          {/* Confirm Order CTA */}
          <button
            type="submit"
            disabled={submitting || Boolean(stockErrorItem) || !isVerifiedSignedIn}
            className="w-full min-h-[52px] px-6 rounded-xl bg-gradient-to-r from-violet-700 to-blue-600 hover:from-violet-800 hover:to-blue-700 disabled:opacity-55 disabled:cursor-not-allowed text-white font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-lg shadow-violet-700/20 active:scale-[0.99] transition-all cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>
              {submitting
                ? 'Verifying Stock & Confirming Order...'
                : `Confirm Order · ${formatBDT(payableTotal)}`}
            </span>
          </button>

          <p className="text-[11px] text-slate-500 text-center leading-relaxed">
            Prices and available stock are verified directly against RJ Mobile Shop’s live inventory when you place your order.
          </p>
        </div>
      </form>
    </section>
  );
};
