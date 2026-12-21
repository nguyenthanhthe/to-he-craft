/**
 * Cookieless Plausible Analytics wrapper & zero-PII custom event dispatcher.
 *
 * - Strictly cookieless: zero cookies, zero personal data, zero heavy SDKs.
 * - Environment-configured via `NEXT_PUBLIC_PLAUSIBLE_DOMAIN`. When unset,
 *   no third-party script is rendered and `trackEvent` is a silent no-op.
 * - Fail-safe: missing scripts, adblockers, or runtime errors never throw
 *   exceptions or disturb game state.
 */

export type AnalyticsEventName =
  | 'lang_change'
  | 'mode_start'
  | 'mode_complete'
  | 'share_action'
  | 'client_error';

export type AnalyticsPlayMode = 'orders' | 'rush' | 'daily' | 'free' | 'stage-express';
export type AnalyticsShareTarget = 'photo_booth' | 'postcard';
export type AnalyticsShareMethod = 'share' | 'download';

export interface AnalyticsEventProps {
  lang?: string;
  glossLang?: string;
  playMode?: AnalyticsPlayMode;
  shareTarget?: AnalyticsShareTarget;
  shareMethod?: AnalyticsShareMethod;
  errorCategory?: string;
}

export interface AnalyticsConfig {
  enabled: boolean;
  domain: string;
  scriptSrc: string;
  apiEndpoint?: string;
}

export interface PlausibleFn {
  (eventName: string, options?: { props?: Record<string, string> }): void;
  q?: unknown[][];
}

declare global {
  interface Window {
    plausible?: PlausibleFn;
  }
}

const DEFAULT_PLAUSIBLE_SCRIPT_SRC = 'https://plausible.io/js/script.js';
const MAX_QUEUED_EVENTS = 50;
const ERROR_WINDOW_MS = 60_000;
const MAX_ERRORS_PER_WINDOW = 10;
const ERROR_DEDUP_MS = 2_000;

const ALLOWED_PROP_KEYS: readonly (keyof AnalyticsEventProps)[] = [
  'lang',
  'glossLang',
  'playMode',
  'shareTarget',
  'shareMethod',
  'errorCategory',
];

function trimEnv(value: string | undefined): string {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Resolves cookieless Plausible configuration from public environment variables.
 * Automatically disabled when `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` is unset or empty.
 */
export function getAnalyticsConfig(
  env: Record<string, string | undefined> = {
    NEXT_PUBLIC_PLAUSIBLE_DOMAIN: process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN,
    NEXT_PUBLIC_PLAUSIBLE_SCRIPT_SRC: process.env.NEXT_PUBLIC_PLAUSIBLE_SCRIPT_SRC,
    NEXT_PUBLIC_PLAUSIBLE_API: process.env.NEXT_PUBLIC_PLAUSIBLE_API,
  },
): AnalyticsConfig {
  const domain = trimEnv(env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN);
  if (!domain) {
    return {
      enabled: false,
      domain: '',
      scriptSrc: DEFAULT_PLAUSIBLE_SCRIPT_SRC,
    };
  }

  const scriptSrc = trimEnv(env.NEXT_PUBLIC_PLAUSIBLE_SCRIPT_SRC) || DEFAULT_PLAUSIBLE_SCRIPT_SRC;
  const apiEndpoint = trimEnv(env.NEXT_PUBLIC_PLAUSIBLE_API) || undefined;

  return {
    enabled: true,
    domain,
    scriptSrc,
    ...(apiEndpoint ? { apiEndpoint } : {}),
  };
}

/**
 * Strips undefined/non-primitive values, enforces allowlisted flat keys,
 * and removes control characters so zero PII ever leaves the client.
 */
export function sanitizeAnalyticsProps(
  props?: AnalyticsEventProps,
): Record<string, string> {
  const clean: Record<string, string> = {};
  if (!props || typeof props !== 'object') return clean;

  for (const key of ALLOWED_PROP_KEYS) {
    const raw = props[key];
    if (typeof raw !== 'string') continue;
    const value = raw
      .replace(/[\u0000-\u001F\u007F]/g, '')
      .trim()
      .slice(0, 64);
    if (value.length > 0) {
      clean[key] = value;
    }
  }
  return clean;
}

/**
 * Maps arbitrary runtime errors or rejection reasons into a low-cardinality,
 * zero-PII error category string (never leaks stack traces or user data).
 */
export function classifyClientError(errorOrMessage: unknown, fallback = 'runtime_error'): string {
  let name = '';
  let message = '';

  if (errorOrMessage instanceof Error) {
    name = errorOrMessage.name || '';
    message = errorOrMessage.message || '';
  } else if (errorOrMessage && typeof errorOrMessage === 'object') {
    const rec = errorOrMessage as Record<string, unknown>;
    if (typeof rec.name === 'string') name = rec.name;
    if (typeof rec.message === 'string') message = rec.message;
  } else if (typeof errorOrMessage === 'string') {
    message = errorOrMessage;
  }

  const combined = `${name} ${message}`.toLowerCase();

  if (combined.includes('chunkloaderror') || combined.includes('loading chunk')) {
    return 'chunk_load_error';
  }
  if (
    combined.includes('networkerror') ||
    combined.includes('failed to fetch') ||
    combined.includes('load failed')
  ) {
    return 'network_error';
  }
  if (
    combined.includes('notallowederror') ||
    combined.includes('notfounderror') ||
    combined.includes('mediadevices') ||
    combined.includes('audiocontext') ||
    combined.includes('getusermedia')
  ) {
    return 'media_error';
  }
  if (combined.includes('typeerror')) return 'type_error';
  if (combined.includes('referenceerror')) return 'reference_error';
  if (combined.includes('rangeerror')) return 'range_error';
  if (combined.includes('syntaxerror')) return 'syntax_error';
  if (combined.includes('quotaexceeded')) return 'storage_error';
  if (combined.includes('securityerror')) return 'security_error';

  return fallback;
}

/**
 * Fail-safe custom event dispatcher for Plausible.
 * Never throws when blocked, offline, or unconfigured.
 */
export function trackEvent(
  eventName: AnalyticsEventName,
  props?: AnalyticsEventProps,
): void {
  try {
    if (typeof window === 'undefined') return;

    const cleanProps = sanitizeAnalyticsProps(props);
    const hasProps = Object.keys(cleanProps).length > 0;
    const payload = hasProps ? { props: cleanProps } : undefined;

    if (typeof window.plausible === 'function') {
      window.plausible(eventName, payload);
      return;
    }

    if (!getAnalyticsConfig().enabled) return;

    // Queue early events fired before the deferred Plausible script executes.
    const queueFn: PlausibleFn = (...args: unknown[]) => {
      const q = (queueFn.q = queueFn.q || []);
      if (q.length < MAX_QUEUED_EVENTS) {
        q.push(args);
      }
    };
    window.plausible = queueFn;
    queueFn(eventName, payload);
  } catch {
    // Intentionally swallow any analytics error so gameplay is never affected.
  }
}

export interface GlobalErrorContext {
  lang: string;
  glossLang: string;
  playMode?: AnalyticsPlayMode;
}

/**
 * Installs global `error` and `unhandledrejection` listeners that emit sanitized
 * `client_error` events with rate limiting and burst deduplication.
 * Returns a cleanup function that removes both listeners.
 */
export function installGlobalErrorTracking(
  getContext: () => GlobalErrorContext,
  target: Pick<Window, 'addEventListener' | 'removeEventListener'> | undefined =
    typeof window !== 'undefined' ? window : undefined,
): () => void {
  if (!target) return () => {};

  let windowStart = Date.now();
  let countInWindow = 0;
  let lastCategory = '';
  let lastSentAt = 0;

  const emitError = (category: string) => {
    try {
      const now = Date.now();
      if (now - windowStart >= ERROR_WINDOW_MS) {
        windowStart = now;
        countInWindow = 0;
      }
      if (countInWindow >= MAX_ERRORS_PER_WINDOW) return;
      if (category === lastCategory && now - lastSentAt < ERROR_DEDUP_MS) return;

      countInWindow += 1;
      lastCategory = category;
      lastSentAt = now;

      const ctx = getContext();
      trackEvent('client_error', {
        errorCategory: category,
        lang: ctx.lang,
        glossLang: ctx.glossLang,
        playMode: ctx.playMode,
      });
    } catch {
      // Never throw from global error handler.
    }
  };

  const onError = (event: Event) => {
    const errEvent = event as ErrorEvent;
    const category = classifyClientError(
      errEvent.error ?? errEvent.message,
      'runtime_error',
    );
    emitError(category);
  };

  const onUnhandledRejection = (event: Event) => {
    const rejEvent = event as PromiseRejectionEvent;
    const category = classifyClientError(rejEvent.reason, 'unhandled_rejection');
    emitError(category);
  };

  target.addEventListener('error', onError);
  target.addEventListener('unhandledrejection', onUnhandledRejection);

  return () => {
    target.removeEventListener('error', onError);
    target.removeEventListener('unhandledrejection', onUnhandledRejection);
  };
}
