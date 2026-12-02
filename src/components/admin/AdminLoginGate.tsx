import React, { useState } from 'react';
import {
  ArrowLeft,
  Lock,
  LogOut,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { BrandLogo } from '../BrandLogo';

interface AdminLoginGateProps {
  onBackToStore: () => void;
  logoUrl?: string;
  storeName?: string;
  children: React.ReactNode;
}

export const AdminLoginGate: React.FC<AdminLoginGateProps> = ({
  onBackToStore,
  logoUrl,
  storeName,
  children,
}) => {
  const {
    user,
    authReady,
    isAdmin,
    checkingAdmin,
    authError,
    signInWithGoogle,
    signOutUser,
  } = useAuth();
  const [signingIn, setSigningIn] = useState(false);

  const handleLogin = async () => {
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } finally {
      setSigningIn(false);
    }
  };

  if (!authReady || checkingAdmin) {
    return (
      <div className="min-h-screen bg-[#F8F9FC] flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl border border-slate-200/80 p-8 max-w-sm w-full text-center space-y-4">
          <div className="w-10 h-10 rounded-full border-2 border-violet-700 border-t-transparent animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-600">
            Verifying administrator session...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#F3EEFF] via-[#F8F9FC] to-[#EBF2FF] flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200/80 shadow-[0_18px_50px_rgba(91,33,182,0.10)] p-7 sm:p-9 space-y-6">
          <div className="flex items-center justify-between">
            <BrandLogo compact logoUrl={logoUrl} storeName={storeName} />
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700">
              <Lock className="w-3.5 h-3.5" />
              Admin Console
            </span>
          </div>

          <div className="space-y-2">
            <h1 className="font-display font-extrabold text-2xl text-slate-950 tracking-tight">
              Sign in to Admin Panel
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Authenticate with your authorized Google account to manage RJ Mobile Shop products, categories, inventory, orders, and customers.
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700"
            >
              {authError}
            </div>
          )}

          <button
            type="button"
            disabled={signingIn}
            onClick={handleLogin}
            className="w-full min-h-[48px] px-5 rounded-xl bg-gradient-to-r from-violet-700 to-blue-600 hover:from-violet-800 hover:to-blue-700 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2.5 shadow-md shadow-violet-700/20 transition-all cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
          </button>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Protected by Firebase Auth & Firestore Rules</span>
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex items-center gap-1 font-semibold text-violet-700 hover:text-blue-600 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Storefront</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#F8F9FC] flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200/80 p-7 sm:p-8 text-center space-y-5 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>

          <div className="space-y-1.5">
            <h1 className="font-display font-bold text-xl text-slate-950">
              Admin Access Restricted
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              The signed-in account{' '}
              <span className="font-mono font-semibold text-slate-900">
                {user.email}
              </span>{' '}
              is not listed as an authorized RJ Mobile Shop administrator.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              onClick={signOutUser}
              className="flex-1 min-h-[44px] px-4 rounded-xl bg-violet-700 hover:bg-violet-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Switch Account</span>
            </button>
            <button
              type="button"
              onClick={onBackToStore}
              className="flex-1 min-h-[44px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Store</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
