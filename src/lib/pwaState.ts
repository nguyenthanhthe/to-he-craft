/**
 * Pure PWA platform detection and install-dismissal persistence helpers.
 * Kept DOM-decoupled so they are directly unit-testable in Node.
 */

export const PWA_DISMISS_STORAGE_KEY = 'tohe-pwa-install-dismissed-v1';

export interface PlatformProbe {
  userAgent: string;
  platform?: string;
  maxTouchPoints?: number;
}

export interface StandaloneProbe {
  matchMediaStandalone: boolean;
  navigatorStandalone?: boolean;
}

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

/**
 * Returns true for iOS / iPadOS Safari (excluding third-party iOS browsers
 * like Chrome/Firefox/Edge on iOS, which do not expose Safari's Share -> Add to Home Screen flow).
 */
export function isIosSafari(probe: PlatformProbe): boolean {
  const ua = probe.userAgent ?? '';
  const platform = probe.platform ?? '';
  const maxTouchPoints = probe.maxTouchPoints ?? 0;

  const isIosDevice =
    /iP(hone|ad|od)/i.test(ua) ||
    (/Macintosh/i.test(platform) && maxTouchPoints > 1) ||
    (/Macintosh/i.test(ua) && maxTouchPoints > 1);

  if (!isIosDevice) return false;

  const isSafariEngine = /Safari/i.test(ua) && /WebKit/i.test(ua);
  const isOtherIosBrowser = /CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo/i.test(ua);
  return isSafariEngine && !isOtherIosBrowser;
}

export function isStandaloneMode(probe: StandaloneProbe): boolean {
  return Boolean(probe.matchMediaStandalone || probe.navigatorStandalone);
}

export function readInstallDismissed(storage: StorageLike | null | undefined): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(PWA_DISMISS_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function persistInstallDismissed(storage: StorageLike | null | undefined): boolean {
  if (!storage) return false;
  try {
    storage.setItem(PWA_DISMISS_STORAGE_KEY, '1');
    return true;
  } catch {
    return false;
  }
}
