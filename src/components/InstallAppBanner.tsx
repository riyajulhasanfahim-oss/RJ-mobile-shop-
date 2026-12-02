import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { DEFAULT_BRAND_LOGO } from './BrandLogo';

interface InstallAppBannerProps {
  logoUrl?: string;
  storeName?: string;
  hidden?: boolean;
  onInstalled?: () => void;
}

export const InstallAppBanner: React.FC<InstallAppBannerProps> = ({
  logoUrl,
  storeName = 'RJ Mobile Shop',
  hidden = false,
  onInstalled,
}) => {
  const {
    canPromptNatively,
    isInstalled,
    isDismissed,
    isIOS,
    isAndroid,
    isInIframe,
    installing,
    triggerInstall,
    dismiss,
  } = usePWAInstall();

  const [fallbackOpen, setFallbackOpen] = useState(false);

  // Never show when already installed, dismissed by user, or temporarily suppressed (e.g. cart/checkout open)
  if (isInstalled || isDismissed || hidden) {
    return null;
  }

  const resolvedLogo =
    logoUrl && logoUrl.trim().length > 0 ? logoUrl.trim() : DEFAULT_BRAND_LOGO;
  const resolvedName = (storeName || 'RJ Mobile Shop').trim();

  const handleInstallClick = async () => {
    const result = await triggerInstall();
    if (result === 'accepted') {
      onInstalled?.();
    } else if (result === 'fallback') {
      setFallbackOpen(true);
    }
  };

  return (
    <>
      {/* Floating Install App Banner — sits cleanly above MobileBottomNav (60px) on mobile & bottom-right on desktop */}
      <aside
        aria-label={`Install ${resolvedName} app`}
        className="fixed bottom-[68px] left-3 right-3 md:bottom-5 md:left-auto md:right-5 md:w-[392px] z-30 pointer-events-auto"
      >
        <div className="relative flex items-center gap-2.5 sm:gap-3 rounded-2xl bg-white/95 backdrop-blur-md border border-violet-200/90 px-3 py-2.5 shadow-[0_12px_32px_rgba(91,33,182,0.16)] ring-1 ring-white/80">
          {/* Existing Store Logo on the Left */}
          <div className="w-11 h-11 rounded-full bg-white ring-1 ring-violet-200/90 shadow-xs overflow-hidden shrink-0 flex items-center justify-center">
            <img
              src={resolvedLogo}
              alt={`${resolvedName} logo`}
              className="w-full h-full object-contain scale-[1.03]"
            />
          </div>

          {/* Title & Subtitle */}
          <div className="min-w-0 flex-1">
            <p className="font-display font-bold text-[13px] sm:text-sm text-slate-950 leading-tight truncate">
              Install {resolvedName}
            </p>
            <p className="text-[11px] sm:text-xs text-slate-500 leading-snug mt-0.5 line-clamp-1">
              Install our app for a better experience
            </p>
          </div>

          {/* Prominent Purple/Blue Install Button */}
          <button
            type="button"
            disabled={installing}
            onClick={handleInstallClick}
            className="min-h-[38px] px-3.5 sm:px-4 rounded-xl bg-gradient-to-r from-violet-700 to-blue-600 hover:from-violet-800 hover:to-blue-700 active:scale-[0.98] disabled:opacity-60 text-white text-xs sm:text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 shadow-md shadow-violet-700/25 transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{installing ? 'Installing...' : 'Install'}</span>
          </button>

          {/* Close (X) Button on the Right */}
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss install app banner"
            className="w-8 h-8 -mr-1 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Fallback Guided Installation Sheet when native beforeinstallprompt is unavailable */}
      {fallbackOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Install ${resolvedName}`}
        >
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setFallbackOpen(false)}
          />

          <div className="relative z-10 w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden">
            {/* Header */}
            <div className="px-5 py-4 bg-gradient-to-r from-violet-700 via-purple-700 to-blue-600 text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-full bg-white p-0.5 ring-2 ring-white/30 overflow-hidden shrink-0">
                  <img
                    src={resolvedLogo}
                    alt={`${resolvedName} logo`}
                    className="w-full h-full object-contain scale-[1.03]"
                  />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-base leading-tight truncate">
                    Install {resolvedName}
                  </h3>
                  <p className="text-xs text-blue-100 mt-0.5">
                    Add to your home screen for instant app access
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFallbackOpen(false)}
                aria-label="Close installation guide"
                className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center text-white shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Device-Tailored Step-by-Step Instructions */}
            <div className="p-5 space-y-4">
              {isIOS ? (
                <ol className="space-y-3 text-sm text-slate-700">
                  <li className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-xl bg-violet-50 text-violet-700 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <div className="flex-1">
                      <p className="font-semibold text-slate-900">Tap the Share button</p>
                      <p className="text-xs text-slate-500 mt-0.5 inline-flex items-center gap-1 flex-wrap">
                        Look for the <Share className="w-3.5 h-3.5 text-blue-600 inline" /> icon in your Safari toolbar.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-xl bg-violet-50 text-violet-700 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <div className="flex-1">
                      <p className="font-semibold text-slate-900">Choose “Add to Home Screen”</p>
                      <p className="text-xs text-slate-500 mt-0.5 inline-flex items-center gap-1 flex-wrap">
                        Scroll down and tap <PlusSquare className="w-3.5 h-3.5 text-violet-700 inline" /> <strong>Add to Home Screen</strong>.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-xl bg-violet-50 text-violet-700 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                      3
                    </span>
                    <div className="flex-1">
                      <p className="font-semibold text-slate-900">Tap “Add” to finish</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {resolvedName} will appear on your home screen as a full-screen app.
                      </p>
                    </div>
                  </li>
                </ol>
              ) : (
                <ol className="space-y-3 text-sm text-slate-700">
                  <li className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-xl bg-violet-50 text-violet-700 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <div className="flex-1">
                      <p className="font-semibold text-slate-900">
                        {isAndroid
                          ? 'Open your browser menu'
                          : 'Open browser menu or address bar install icon'}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 inline-flex items-center gap-1 flex-wrap">
                        Tap <MoreVertical className="w-3.5 h-3.5 text-violet-700 inline" /> in the top-right corner of Chrome / Edge.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-xl bg-violet-50 text-violet-700 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <div className="flex-1">
                      <p className="font-semibold text-slate-900">
                        Tap “Install app” or “Add to Home screen”
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Confirm the prompt to install {resolvedName} directly onto your device.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-xl bg-violet-50 text-violet-700 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                      3
                    </span>
                    <div className="flex-1">
                      <p className="font-semibold text-slate-900">Launch like a native app</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Enjoy faster browsing, smoother mobile shopping, and quick order tracking.
                      </p>
                    </div>
                  </li>
                </ol>
              )}

              {isInIframe && !canPromptNatively && (
                <div className="p-3 rounded-xl bg-violet-50 border border-violet-100 text-xs text-violet-900 flex items-start gap-2">
                  <Smartphone className="w-4 h-4 text-violet-700 shrink-0 mt-0.5" />
                  <span>
                    Tip: Open {resolvedName} directly in your mobile Chrome or Safari tab to trigger one-tap native app installation.
                  </span>
                </div>
              )}

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setFallbackOpen(false)}
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-violet-700 to-blue-600 hover:from-violet-800 hover:to-blue-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 shadow-md shadow-violet-700/20 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Got It</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
