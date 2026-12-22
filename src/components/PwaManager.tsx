'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { getPwaCopy } from '@/lib/pwaCopy';
import {
  isIosSafari,
  isStandaloneMode,
  persistInstallDismissed,
  readInstallDismissed,
} from '@/lib/pwaState';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt: () => Promise<void>;
}

function subscribeOnline(callback: () => void) {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

function getOnlineSnapshot() {
  return navigator.onLine;
}

function getOnlineServerSnapshot() {
  return true;
}

function subscribeHtmlLang(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['lang'],
  });
  return () => observer.disconnect();
}

function getHtmlLangSnapshot() {
  return document.documentElement.lang || 'vi';
}

function getHtmlLangServerSnapshot() {
  return 'vi';
}

function subscribeClientMount() {
  return () => {};
}

function getClientSnapshot() {
  return true;
}

function getServerSnapshot() {
  return false;
}

export function PwaManager() {
  const isClient = useSyncExternalStore(
    subscribeClientMount,
    getClientSnapshot,
    getServerSnapshot,
  );
  const isOnline = useSyncExternalStore(
    subscribeOnline,
    getOnlineSnapshot,
    getOnlineServerSnapshot,
  );
  const htmlLang = useSyncExternalStore(
    subscribeHtmlLang,
    getHtmlLangSnapshot,
    getHtmlLangServerSnapshot,
  );

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installedThisSession, setInstalledThisSession] = useState(false);
  const [dismissedInSession, setDismissedInSession] = useState(false);
  const [isPrompting, setIsPrompting] = useState(false);

  // Register Workbox Service Worker in production builds.
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Dev server (`next dev`) does not generate /sw.js; ignore silently.
    });
  }, []);

  // Capture Chromium/Android beforeinstallprompt and appinstalled events.
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setInstalledThisSession(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleDismiss = useCallback(() => {
    if (typeof window !== 'undefined') {
      persistInstallDismissed(window.localStorage);
    }
    setDismissedInSession(true);
    setDeferredPrompt(null);
  }, []);

  const handleInstall = useCallback(async () => {
    if (!deferredPrompt || isPrompting) return;
    setIsPrompting(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setInstalledThisSession(true);
      }
      setDeferredPrompt(null);
    } catch {
      setDeferredPrompt(null);
    } finally {
      setIsPrompting(false);
    }
  }, [deferredPrompt, isPrompting]);

  if (!isClient) return null;

  const copy = getPwaCopy(htmlLang);
  const nav = window.navigator as Navigator & { standalone?: boolean };
  const standalone = isStandaloneMode({
    matchMediaStandalone:
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(display-mode: standalone)').matches,
    navigatorStandalone: nav.standalone === true,
  });
  const dismissed = dismissedInSession || readInstallDismissed(window.localStorage);
  const canShowInstall = !standalone && !installedThisSession && !dismissed;
  const showAndroidPrompt = canShowInstall && deferredPrompt !== null;
  const showIosGuide =
    canShowInstall &&
    !showAndroidPrompt &&
    isIosSafari({
      userAgent: nav.userAgent,
      platform: nav.platform,
      maxTouchPoints: nav.maxTouchPoints,
    });
  const showOfflineBadge = !isOnline;

  if (!showOfflineBadge && !showAndroidPrompt && !showIosGuide) {
    return null;
  }

  return (
    <div
      className="pointer-events-none fixed inset-x-3 bottom-3 z-50 flex flex-col items-end gap-2 sm:inset-x-auto sm:right-4 sm:bottom-4 sm:max-w-sm"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      {showOfflineBadge && (
        <div
          role="status"
          aria-live="polite"
          data-testid="pwa-offline-badge"
          className="pointer-events-auto flex w-full items-start gap-2.5 rounded-2xl border border-[#D9B67A] bg-[#FFF8E8]/95 px-3.5 py-2.5 text-[#3B2410] shadow-[0_3px_0_#C9A467,0_12px_24px_-12px_rgba(30,16,8,0.45)] backdrop-blur-sm"
        >
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F5E2B8] text-[#92400E]">
            <WifiOff className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1 text-xs leading-snug">
            <p className="font-bold tracking-tight text-[#1E1008]">{copy.offlineTitle}</p>
            <p className="mt-0.5 text-[#5B4A3A]">{copy.offlineBody}</p>
          </div>
        </div>
      )}

      {showAndroidPrompt && (
        <aside
          aria-label={copy.installTitle}
          data-testid="pwa-install-banner"
          className="pointer-events-auto flex w-full items-start gap-3 rounded-2xl border border-[#DFD2B8] bg-[#FAF6EE]/95 p-3.5 text-[#1C140D] shadow-[0_3px_0_#CBB896,0_16px_32px_-16px_rgba(30,16,8,0.5)] backdrop-blur-sm"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icon-192.png"
            alt=""
            width={40}
            height={40}
            className="h-10 w-10 shrink-0 rounded-xl border border-[#E2DFD5] bg-[#F7F5EE]"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold leading-tight text-[#1E1008]">{copy.installTitle}</p>
            <p className="mt-1 text-xs leading-snug text-[#5B4A3A]">{copy.installBody}</p>
            <div className="mt-2.5 flex items-center gap-2">
              <button
                type="button"
                onClick={handleInstall}
                disabled={isPrompting}
                data-testid="pwa-install-cta"
                className="lacquer-btn inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.installAction}</span>
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label={copy.dismissLabel}
            data-testid="pwa-install-dismiss"
            className="paper-icon-btn h-7 w-7 shrink-0"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </aside>
      )}

      {showIosGuide && (
        <aside
          aria-label={copy.iosTitle}
          data-testid="pwa-ios-guide"
          className="pointer-events-auto flex w-full items-start gap-3 rounded-2xl border border-[#DFD2B8] bg-[#FAF6EE]/95 p-3.5 text-[#1C140D] shadow-[0_3px_0_#CBB896,0_16px_32px_-16px_rgba(30,16,8,0.5)] backdrop-blur-sm"
        >
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DFD2B8] bg-[#FFFDF8] text-[#C93B2B]">
            <Share className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold leading-tight text-[#1E1008]">{copy.iosTitle}</p>
            <p className="mt-1 text-xs leading-snug text-[#5B4A3A]">{copy.iosBody}</p>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label={copy.dismissLabel}
            data-testid="pwa-install-dismiss"
            className="paper-icon-btn h-7 w-7 shrink-0"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </aside>
      )}
    </div>
  );
}
