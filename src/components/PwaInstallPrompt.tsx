import React, { useEffect, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Add01Icon,
  Cancel01Icon,
  Download01Icon,
  Share08Icon,
} from '@hugeicons/core-free-icons';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const DISMISS_STORAGE_KEY = 'kw_pwa_install_dismissed_at';
const DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function isDismissedRecently(): boolean {
  try {
    const raw = window.localStorage.getItem(DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    return Number.isFinite(ts) && Date.now() - ts < DISMISS_TTL_MS;
  } catch {
    return false;
  }
}

function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIosDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  return (
    /iphone|ipad|ipod/i.test(ua) ||
    (/macintosh/i.test(ua) && window.navigator.maxTouchPoints > 1)
  );
}

export const PwaInstallPrompt: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [iosMode, setIosMode] = useState(false);
  const [visible, setVisible] = useState(false);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if (isStandaloneMode() || isDismissedRecently()) return;

    let showTimer: number | undefined;

    if (isIosDevice()) {
      setIosMode(true);
      showTimer = window.setTimeout(() => setVisible(true), 2200);
      return () => {
        if (showTimer) window.clearTimeout(showTimer);
      };
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
      // Wait briefly so it appears smoothly after the splash screen clears.
      showTimer = window.setTimeout(() => setVisible(true), 2000);
    };

    const handleAppInstalled = () => {
      setVisible(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      if (showTimer) window.clearTimeout(showTimer);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt || installing) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setVisible(false);
        setDeferredPrompt(null);
      }
    } finally {
      setInstalling(false);
    }
  };

  const handleDismiss = () => {
    setVisible(false);
    try {
      window.localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {
      // Ignore storage errors in private browsing.
    }
  };

  if (!visible || (!deferredPrompt && !iosMode)) return null;

  return (
    <div
      role="dialog"
      aria-label="Install KapitalWerk App"
      className="fixed inset-x-3 bottom-3 z-[90] mx-auto max-w-md rounded-2xl border border-[#D4C6FB] bg-white/95 p-3.5 shadow-xl backdrop-blur-md transition-all duration-300 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-96"
    >
      <div className="flex items-center gap-3">
        <img
          src="/pwa-192x192.png"
          alt="KapitalWerk"
          className="h-11 w-11 shrink-0 rounded-xl border border-[#E6DEFF] bg-[#F8F6FF] object-cover"
        />
        <div className="min-w-0 flex-1">
          <h3 className="font-['IBM_Plex_Sans'] text-sm font-bold text-[#35168A]">
            Install KapitalWerk
          </h3>
          <p className="mt-0.5 text-xs text-slate-600">
            {iosMode
              ? 'Add KapitalWerk to your iPhone or iPad Home Screen.'
              : 'Add the app icon to your Home Screen for quick access.'}
          </p>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss install prompt"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-[#F4F0FF] hover:text-[#35168A]"
        >
          <HugeiconsIcon icon={Cancel01Icon} size={15} strokeWidth={2} />
        </button>
      </div>

      {iosMode ? (
        <div className="mt-3 space-y-2 rounded-xl border border-[#E6DEFF] bg-[#F8F6FF] px-3 py-2.5 text-xs text-slate-700">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#5628D9] text-[10px] font-bold text-white">
              1
            </span>
            <span className="flex items-center gap-1">
              Tap <HugeiconsIcon icon={Share08Icon} size={14} strokeWidth={2} className="text-[#5628D9]" /> <strong>Share</strong> in Safari&apos;s toolbar
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#5628D9] text-[10px] font-bold text-white">
              2
            </span>
            <span className="flex items-center gap-1">
              Tap <HugeiconsIcon icon={Add01Icon} size={14} strokeWidth={2} className="text-[#5628D9]" /> <strong>Add to Home Screen</strong>
            </span>
          </div>
          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={handleDismiss}
              className="rounded-lg bg-[#5628D9] px-3 py-1 font-['Open_Sans'] text-[11px] font-semibold text-white transition hover:bg-[#461EB8]"
            >
              Got it
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleDismiss}
            className="rounded-lg px-3 py-1.5 font-['Open_Sans'] text-xs font-semibold text-slate-600 transition-colors hover:bg-[#F4F0FF] hover:text-[#35168A]"
          >
            Not now
          </button>
          <button
            type="button"
            onClick={handleInstall}
            disabled={installing}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#5628D9] px-3.5 py-1.5 font-['Open_Sans'] text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#461EB8] disabled:opacity-60"
          >
            <HugeiconsIcon icon={Download01Icon} size={14} strokeWidth={2} />
            <span>{installing ? 'Opening...' : 'Add to Home Screen'}</span>
          </button>
        </div>
      )}
    </div>
  );
};
