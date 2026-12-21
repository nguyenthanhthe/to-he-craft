'use client';

/**
 * Cookieless, zero-PII client telemetry helper for Tò He Craft (`/`).
 *
 * - Uses `navigator.sendBeacon` with `fetch(..., { keepalive: true })` fallback.
 * - Stores ZERO cookies, ZERO IP addresses, ZERO raw user agents, and ZERO PII.
 * - Uses an ephemeral per-tab session ID stored only in `sessionStorage` (in-memory fallback).
 * - Fails completely silently so offline or restricted browsers experience zero errors or latency.
 */
import type { GameLangId } from '@/game/data/lexicon';
import type { GlossLang } from '@/game/store/game-ui-store';

export const TELEMETRY_ENDPOINT = '/api/telemetry';
export const SESSION_STORAGE_KEY = 'tohe-telemetry-sid-v1';
export const MAX_SESSION_ERRORS = 50;

export type GameTelemetryEventName =
  | 'page_view'
  | 'lang_change'
  | 'mode_start'
  | 'mode_complete'
  | 'share_action'
  | 'client_error';

export type TelemetryPlayMode =
  | 'landing'
  | 'orders'
  | 'rush'
  | 'daily'
  | 'free'
  | 'stage-express';

export type ViewportCategory = 'mobile' | 'tablet' | 'desktop';

export interface GameTelemetryMeta {
  prevLang?: GameLangId;
  stars?: number;
  score?: number;
  served?: number;
  orderId?: string;
  durationSec?: number;
  channel?: 'photo_booth' | 'postcard';
  outcome?: 'shared' | 'downloaded' | 'fallback';
  errorSignature?: string;
  source?: 'error' | 'unhandledrejection';
}

export interface GameTelemetryContext {
  lang: GameLangId;
  glossLang: GlossLang;
  playMode: TelemetryPlayMode;
  meta?: GameTelemetryMeta;
}

export interface GameTelemetryPayload {
  kind: 'event';
  event: GameTelemetryEventName;
  sessionId: string;
  lang: GameLangId;
  glossLang: GlossLang;
  playMode: TelemetryPlayMode;
  referrerDomain: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  viewportCategory: ViewportCategory;
  meta?: GameTelemetryMeta;
}

let memorySessionId = '';
const reportedErrorSignatures = new Set<string>();

function generateEphemeralId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID().replace(/-/g, '').slice(0, 24);
    }
  } catch {
    // Fall through to Math.random fallback
  }
  return `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`.slice(0, 24);
}

/**
 * Returns an ephemeral per-tab session ID stored in `sessionStorage`.
 * Falls back to an in-memory ID if `sessionStorage` is blocked or unavailable.
 */
export function getEphemeralSessionId(): string {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      const existing = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
        return existing;
      }
      const next = generateEphemeralId();
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, next);
      return next;
    }
  } catch {
    // Restricted storage mode (e.g. Safari Private Browsing / sandboxed iframe)
  }
  if (!memorySessionId) {
    memorySessionId = generateEphemeralId();
  }
  return memorySessionId;
}

/**
 * Extracts only the lowercased external hostname from `document.referrer`.
 * Strips paths and query parameters so no PII from referrer URLs is ever captured.
 */
export function extractReferrerDomain(referrer: string, currentHost = ''): string {
  if (typeof referrer !== 'string' || !referrer.trim()) return '';
  try {
    const parsed = new URL(referrer.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    const host = parsed.hostname.toLowerCase().slice(0, 120);
    if (!host) return '';
    const currentHostname = currentHost.split(':')[0].toLowerCase();
    if (currentHostname && host === currentHostname) return '';
    return host;
  } catch {
    return '';
  }
}

function sanitizeUtmValue(raw: string | null): string {
  if (!raw) return '';
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, 64);
}

/**
 * Extracts sanitized UTM attribution parameters from a URL query string.
 */
export function extractUtmParams(search: string): {
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
} {
  if (typeof search !== 'string' || !search) {
    return { utmSource: '', utmMedium: '', utmCampaign: '' };
  }
  try {
    const params = new URLSearchParams(search);
    return {
      utmSource: sanitizeUtmValue(params.get('utm_source')),
      utmMedium: sanitizeUtmValue(params.get('utm_medium')),
      utmCampaign: sanitizeUtmValue(params.get('utm_campaign')),
    };
  } catch {
    return { utmSource: '', utmMedium: '', utmCampaign: '' };
  }
}

/**
 * Maps viewport width to a coarse non-fingerprinting category.
 */
export function getViewportCategory(width: number): ViewportCategory {
  if (!Number.isFinite(width) || width <= 0) return 'desktop';
  if (width < 640) return 'mobile';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

/**
 * Produces a concise, zero-PII error signature suitable for aggregation.
 * Strips URLs, file paths, email addresses, and long numeric/token sequences.
 */
export function sanitizeErrorSignature(input: unknown): string {
  let raw = '';
  if (input instanceof Error) {
    const name = typeof input.name === 'string' ? input.name.trim() : 'Error';
    const msg = typeof input.message === 'string' ? input.message.trim() : '';
    raw = msg ? `${name}: ${msg}` : name;
  } else if (typeof input === 'string') {
    raw = input;
  } else if (input && typeof input === 'object') {
    const obj = input as Record<string, unknown>;
    const name = typeof obj.name === 'string' ? obj.name.trim() : '';
    const msg = typeof obj.message === 'string' ? obj.message.trim() : '';
    raw = name && msg ? `${name}: ${msg}` : msg || name || 'UnknownError';
  } else {
    raw = 'UnknownError';
  }

  const cleaned = raw
    .replace(/https?:\/\/[^\s)]+/gi, '<url>')
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '<email>')
    .replace(/(?:\/[a-zA-Z0-9._-]+){2,}(?::\d+:\d+)?/g, '<path>')
    .replace(/\b\d{6,}\b/g, '<num>')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140);

  return cleaned || 'UnknownError';
}

export function buildTelemetryPayload(
  event: GameTelemetryEventName,
  context: GameTelemetryContext,
  env?: {
    sessionId?: string;
    referrer?: string;
    currentHost?: string;
    search?: string;
    innerWidth?: number;
  },
): GameTelemetryPayload {
  const sessionId = env?.sessionId ?? getEphemeralSessionId();
  const referrer =
    env?.referrer ?? (typeof document !== 'undefined' ? document.referrer : '');
  const currentHost =
    env?.currentHost ?? (typeof window !== 'undefined' ? window.location.host : '');
  const search =
    env?.search ?? (typeof window !== 'undefined' ? window.location.search : '');
  const innerWidth =
    env?.innerWidth ?? (typeof window !== 'undefined' ? window.innerWidth : 1280);

  const utm = extractUtmParams(search);
  const payload: GameTelemetryPayload = {
    kind: 'event',
    event,
    sessionId,
    lang: context.lang,
    glossLang: context.glossLang,
    playMode: context.playMode,
    referrerDomain: extractReferrerDomain(referrer, currentHost),
    utmSource: utm.utmSource,
    utmMedium: utm.utmMedium,
    utmCampaign: utm.utmCampaign,
    viewportCategory: getViewportCategory(innerWidth),
  };

  if (context.meta && Object.keys(context.meta).length > 0) {
    payload.meta = context.meta;
  }
  return payload;
}

/**
 * Sends a single zero-PII game telemetry event without blocking UI or throwing.
 */
export function trackGameEvent(
  event: GameTelemetryEventName,
  context: GameTelemetryContext,
): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const payload = buildTelemetryPayload(event, context);
    const body = JSON.stringify(payload);

    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      try {
        const blob = new Blob([body], { type: 'application/json' });
        if (navigator.sendBeacon(TELEMETRY_ENDPOINT, blob)) {
          return true;
        }
      } catch {
        // Fall through to keepalive fetch
      }
    }

    if (typeof fetch === 'function') {
      void fetch(TELEMETRY_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true,
        credentials: 'omit',
      }).catch(() => {});
      return true;
    }
  } catch {
    // Strictly silent on offline or restricted browsers
  }
  return false;
}

/**
 * Installs global `error` and `unhandledrejection` handlers that emit a
 * sanitized `client_error` event once per unique error signature per tab session.
 */
export function installGlobalErrorTelemetry(
  getContext: () => {
    lang: GameLangId;
    glossLang: GlossLang;
    playMode: TelemetryPlayMode;
  },
): () => void {
  if (typeof window === 'undefined') return () => {};

  const reportOnce = (rawError: unknown, source: 'error' | 'unhandledrejection') => {
    try {
      if (reportedErrorSignatures.size >= MAX_SESSION_ERRORS) return;
      const errorSignature = sanitizeErrorSignature(rawError);
      const dedupeKey = `${source}:${errorSignature}`;
      if (reportedErrorSignatures.has(dedupeKey)) return;
      reportedErrorSignatures.add(dedupeKey);
      const ctx = getContext();
      trackGameEvent('client_error', {
        lang: ctx.lang,
        glossLang: ctx.glossLang,
        playMode: ctx.playMode,
        meta: { errorSignature, source },
      });
    } catch {
      // Never throw from an error handler
    }
  };

  const onError = (event: ErrorEvent) => {
    reportOnce(event.error ?? event.message, 'error');
  };

  const onUnhandledRejection = (event: PromiseRejectionEvent) => {
    reportOnce(event.reason, 'unhandledrejection');
  };

  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onUnhandledRejection);

  return () => {
    window.removeEventListener('error', onError);
    window.removeEventListener('unhandledrejection', onUnhandledRejection);
  };
}

/** Test-only helper to clear in-memory session and error deduplication state. */
export function resetTelemetryClientStateForTests(): void {
  memorySessionId = '';
  reportedErrorSignatures.clear();
}
