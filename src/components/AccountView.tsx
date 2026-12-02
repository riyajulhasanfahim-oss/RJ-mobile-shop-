import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Heart,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Package,
  RefreshCw,
  Save,
  Truck,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatBDT } from '../data/catalog';
import { BANGLADESH_DISTRICTS } from '../services/firestoreService';
import { CustomerProfile, Order, OrderStatus } from '../types/store';
import { SafeImage } from './SafeImage';

interface AccountViewProps {
  profile: CustomerProfile;
  orders: Order[];
  wishlistCount: number;
  onSaveProfile: (profile: CustomerProfile) => void;
  onOpenWishlist: () => void;
  onBrowseShop: () => void;
  onTrackOrder: (orderId: string, phone: string) => void;
}

const ORDER_STATUS_STYLE: Record<OrderStatus, string> = {
  Pending: 'text-amber-700 bg-amber-50 border-amber-200',
  Confirmed: 'text-blue-700 bg-blue-50 border-blue-200',
  Processing: 'text-indigo-700 bg-indigo-50 border-indigo-200',
  Shipped: 'text-violet-700 bg-violet-50 border-violet-200',
  Delivered: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  Cancelled: 'text-rose-700 bg-rose-50 border-rose-200',
};

export const AccountView: React.FC<AccountViewProps> = ({
  profile,
  orders,
  wishlistCount,
  onSaveProfile,
  onOpenWishlist,
  onBrowseShop,
  onTrackOrder,
}) => {
  const {
    user,
    authError,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    resendVerificationEmail,
    reloadUserStatus,
    signOutUser,
    clearAuthError,
  } = useAuth();

  const [formState, setFormState] = useState<CustomerProfile>(profile);
  const [savedNotice, setSavedNotice] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Customer Email Login / Register Form
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const [refreshingVerify, setRefreshingVerify] = useState(false);

  useEffect(() => {
    setFormState(profile);
  }, [profile]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile(formState);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2600);
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setVerificationSent(false);
    try {
      if (authTab === 'login') {
        await signInWithEmail(authEmail, authPassword);
      } else {
        const res = await registerWithEmail({
          fullName: authName,
          email: authEmail,
          password: authPassword,
        });
        if (res.needsVerification) {
          setVerificationSent(true);
        }
      }
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 md:pb-12 space-y-8">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-violet-700 via-purple-700 to-blue-700 text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-xs flex items-center justify-center shrink-0">
            <User className="w-7 h-7 text-white" />
          </div>
          <div>
            <p className="text-xs font-medium text-blue-200">
              {user ? 'Verified RJ Mobile Shop Account' : 'RJ Mobile Shop Guest'}
            </p>
            <h1 className="font-display font-bold text-2xl text-white">
              {profile.fullName}
            </h1>
            <p className="text-xs sm:text-sm text-violet-100/90 mt-0.5">
              {profile.phone || 'Add phone'} · {profile.area ? `${profile.area}, ` : ''}
              {profile.city}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenWishlist}
            className="min-h-[44px] px-4 rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Heart className="w-4 h-4" />
            <span>Wishlist ({wishlistCount})</span>
          </button>
          {user ? (
            <button
              type="button"
              onClick={signOutUser}
              className="min-h-[44px] px-4 rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={signInWithGoogle}
              className="min-h-[44px] px-4 rounded-xl bg-white text-violet-800 hover:bg-violet-50 text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign in with Google</span>
            </button>
          )}
        </div>
      </div>

      {/* Email Verification Reminder if Signed In via Unverified Email */}
      {user && !user.emailVerified && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-amber-900">
          <div className="flex items-start gap-2.5">
            <Mail className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Verify your email to activate your account</p>
              <p className="text-xs text-amber-800 mt-0.5">
                Check your inbox ({user.email}) for the verification link, then click Refresh Status — or sign in with Google for instant verified access.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={async () => {
                await resendVerificationEmail();
                setVerificationSent(true);
              }}
              className="min-h-[38px] px-3.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
            >
              {verificationSent ? 'Email Sent' : 'Send Verification Link'}
            </button>
            <button
              type="button"
              disabled={refreshingVerify}
              onClick={async () => {
                setRefreshingVerify(true);
                try {
                  await reloadUserStatus();
                } finally {
                  setRefreshingVerify(false);
                }
              }}
              className="min-h-[38px] px-3.5 rounded-xl bg-white hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshingVerify ? 'animate-spin' : ''}`} />
              <span>{refreshingVerify ? 'Checking...' : 'Refresh Status'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Customer Registration & Sign-In Card when Guest */}
      {!user && (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-[0_4px_20px_rgba(15,23,42,0.03)]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 space-y-3">
              <p className="text-xs font-semibold text-violet-700">Customer Account</p>
              <h2 className="font-display font-bold text-xl text-slate-950">
                Sign In or Create Your Account
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Save your delivery address, sync your wishlist across devices, and track every RJ Mobile Shop order live.
              </p>
              <button
                type="button"
                onClick={signInWithGoogle}
                className="w-full sm:w-auto min-h-[46px] px-5 rounded-xl bg-gradient-to-r from-violet-700 to-blue-600 hover:from-violet-800 hover:to-blue-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-md shadow-violet-700/20 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Continue with Google (Instant)</span>
              </button>
            </div>

            <div className="lg:col-span-7 bg-[#F8F9FC] rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('login');
                    clearAuthError();
                  }}
                  className={`flex-1 min-h-[40px] rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    authTab === 'login'
                      ? 'bg-violet-700 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Email Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('register');
                    clearAuthError();
                  }}
                  className={`flex-1 min-h-[40px] rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    authTab === 'register'
                      ? 'bg-violet-700 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Create Account
                </button>
              </div>

              {authError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2 text-xs text-rose-800">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              <form onSubmit={handleEmailAuth} className="space-y-3">
                {authTab === 'register' && (
                  <input
                    type="text"
                    required
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:border-violet-600"
                  />
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="email"
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="Email address"
                    className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:border-violet-600"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Password (min 6 chars)"
                    className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:border-violet-600"
                  />
                </div>
                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full sm:w-auto min-h-[42px] px-5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {authTab === 'register' ? (
                    <UserPlus className="w-3.5 h-3.5" />
                  ) : (
                    <LogIn className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {authBusy
                      ? 'Please wait...'
                      : authTab === 'register'
                      ? 'Register with Email'
                      : 'Sign In with Email'}
                  </span>
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Main Split: Orders + Saved Profile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Order History */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Package className="w-5 h-5 text-violet-700" />
              <h2 className="font-display font-bold text-lg text-slate-900">
                My Orders
              </h2>
            </div>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              {orders.length} {orders.length === 1 ? 'order' : 'orders'}
            </span>
          </div>

          {orders.length === 0 ? (
            <div className="py-10 text-center space-y-3 border border-dashed border-slate-200 rounded-2xl">
              <p className="font-display font-semibold text-base text-slate-900">
                No orders placed yet
              </p>
              <p className="text-sm text-slate-500 max-w-sm mx-auto">
                When you order a smartphone or accessory from RJ Mobile Shop, your live order receipts will appear here.
              </p>
              <button
                type="button"
                onClick={onBrowseShop}
                className="min-h-[42px] px-5 rounded-xl bg-violet-700 hover:bg-violet-800 text-white text-sm font-semibold cursor-pointer"
              >
                Start Shopping
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-2xl border border-slate-200/80 bg-[#FAFBFD] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70">
                    <div>
                      <p className="font-mono font-bold text-sm text-slate-900">
                        Order #{order.id}
                      </p>
                      <p className="text-xs text-slate-500">
                        {new Date(order.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}{' '}
                        · {order.paymentMethod === 'cod' ? 'Cash on Delivery' : order.paymentMethod.toUpperCase()}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-lg border inline-flex items-center gap-1 ${
                        ORDER_STATUS_STYLE[order.status] || ORDER_STATUS_STYLE.Pending
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {order.status}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {order.items.map((item) => (
                      <div key={item.key} className="flex items-center justify-between text-sm gap-2">
                        <span className="text-slate-700 truncate">
                          {item.name} ({item.storage}) × {item.quantity}
                        </span>
                        <span className="font-mono font-medium text-slate-900 tabular-nums shrink-0">
                          {formatBDT(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2.5 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="text-xs text-slate-500 truncate max-w-[60%]">
                      Ship to: {order.customer.area ? `${order.customer.area}, ` : ''}
                      {order.customer.city}
                    </span>
                    <span className="font-mono font-bold text-violet-700 tabular-nums">
                      {formatBDT(order.total)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(order)}
                      className="min-h-[38px] px-3.5 rounded-xl bg-white hover:bg-violet-50 border border-slate-200 hover:border-violet-200 text-slate-700 hover:text-violet-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Order Details</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onTrackOrder(order.id, order.customer.phone)}
                      className="min-h-[38px] px-3.5 rounded-xl bg-violet-50 hover:bg-violet-100 border border-violet-200 text-violet-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      <span>Track Status</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Saved Delivery Profile */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <MapPin className="w-5 h-5 text-blue-600" />
            <h2 className="font-display font-bold text-lg text-slate-900">
              Delivery Profile
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Save your default contact and shipping details for faster one-tap checkout.
          </p>

          <form onSubmit={handleSave} className="space-y-3.5">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-medium text-slate-700 mb-1">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                value={formState.fullName}
                onChange={(e) => setFormState({ ...formState, fullName: e.target.value })}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-600 focus:ring-2 focus:ring-violet-100"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="prof-phone" className="block text-xs font-medium text-slate-700 mb-1">
                  Phone Number
                </label>
                <input
                  id="prof-phone"
                  type="tel"
                  value={formState.phone}
                  onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:border-violet-600 focus:ring-2 focus:ring-violet-100"
                />
              </div>
              <div>
                <label htmlFor="prof-city" className="block text-xs font-medium text-slate-700 mb-1">
                  District / City
                </label>
                <select
                  id="prof-city"
                  value={formState.city}
                  onChange={(e) => setFormState({ ...formState, city: e.target.value })}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-violet-600"
                >
                  {BANGLADESH_DISTRICTS.map((dist) => (
                    <option key={dist} value={dist}>
                      {dist}
                    </option>
                  ))}
                  {!BANGLADESH_DISTRICTS.includes(formState.city) && formState.city && (
                    <option value={formState.city}>{formState.city}</option>
                  )}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="prof-area" className="block text-xs font-medium text-slate-700 mb-1">
                  Area / Thana
                </label>
                <input
                  id="prof-area"
                  type="text"
                  value={formState.area || ''}
                  onChange={(e) => setFormState({ ...formState, area: e.target.value })}
                  placeholder="e.g. Dhanmondi, Uttara"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-600 focus:ring-2 focus:ring-violet-100"
                />
              </div>
              <div>
                <label htmlFor="prof-email" className="block text-xs font-medium text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  id="prof-email"
                  type="email"
                  value={formState.email}
                  onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-600 focus:ring-2 focus:ring-violet-100"
                />
              </div>
            </div>

            <div>
              <label htmlFor="prof-address" className="block text-xs font-medium text-slate-700 mb-1">
                Default Street Address
              </label>
              <textarea
                id="prof-address"
                rows={2}
                value={formState.address}
                onChange={(e) => setFormState({ ...formState, address: e.target.value })}
                className="w-full p-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-600 focus:ring-2 focus:ring-violet-100"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[46px] px-5 rounded-xl bg-gradient-to-r from-violet-700 to-blue-600 hover:from-violet-800 hover:to-blue-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Save Delivery Details</span>
            </button>

            {savedNotice && (
              <p className="text-xs font-semibold text-emerald-700 text-center">
                Delivery profile saved for faster checkout.
              </p>
            )}
          </form>
        </div>
      </div>

      {/* Customer Order Details Modal */}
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
          <div className="relative z-10 w-full sm:max-w-lg max-h-[90vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 h-15 border-b border-slate-200/80 flex items-center justify-between shrink-0">
              <div>
                <h3 className="font-mono font-bold text-base text-slate-950">
                  Order #{selectedOrder.id}
                </h3>
                <p className="text-xs text-slate-500">
                  {new Date(selectedOrder.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close order details"
                className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-5 space-y-4">
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#F8F9FC] border border-slate-200/80">
                <span className="text-xs font-semibold text-slate-600">Current Status</span>
                <span
                  className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${
                    ORDER_STATUS_STYLE[selectedOrder.status] || ORDER_STATUS_STYLE.Pending
                  }`}
                >
                  {selectedOrder.status}
                </span>
              </div>

              <div className="p-4 rounded-2xl border border-slate-200/80 space-y-1 text-sm">
                <p className="font-semibold text-slate-900">{selectedOrder.customer.fullName}</p>
                <p className="text-xs font-mono text-slate-600">{selectedOrder.customer.phone}</p>
                <p className="text-xs text-slate-600">
                  {selectedOrder.customer.address}
                  {selectedOrder.customer.area ? `, ${selectedOrder.customer.area}` : ''},{' '}
                  {selectedOrder.customer.city}
                </p>
                {selectedOrder.customer.note && (
                  <p className="text-xs text-slate-500 pt-1">Note: {selectedOrder.customer.note}</p>
                )}
              </div>

              <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-2xl overflow-hidden">
                {selectedOrder.items.map((item) => (
                  <div key={item.key} className="p-3 flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-[#F4F6FB] overflow-hidden shrink-0">
                      <SafeImage src={item.image} alt={item.name} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{item.name}</p>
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

              <div className="p-4 rounded-2xl bg-[#F8F9FC] border border-slate-200/80 space-y-1.5 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">{formatBDT(selectedOrder.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Delivery Charge</span>
                  <span className="font-mono tabular-nums">
                    {selectedOrder.deliveryFee === 0
                      ? 'Free'
                      : formatBDT(selectedOrder.deliveryFee)}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-base text-slate-950">
                  <span>Total Payable</span>
                  <span className="font-mono text-violet-700 tabular-nums">
                    {formatBDT(selectedOrder.total)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const target = selectedOrder;
                  setSelectedOrder(null);
                  onTrackOrder(target.id, target.customer.phone);
                }}
                className="w-full min-h-[46px] px-5 rounded-xl bg-gradient-to-r from-violet-700 to-blue-600 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Truck className="w-4 h-4" />
                <span>Track Live Order Status</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
