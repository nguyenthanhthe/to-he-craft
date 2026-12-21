/**
 * Cookieless client telemetry helper for the main Tò He Craft game (`/`).
 *
 * - Sends custom gameplay funnel, share, and client error events to `/api/events`
 *   using `navigator.sendBeacon` (with silent `fetch(..., { keepalive: true })` fallback).
 * - Uses an ephemeral per-tab session ID stored only in `sessionStorage` (never cookies
 *   or `localStorage`), plus initial referrer domain and UTM tags captured per tab.
 * - All failures are strictly silent so offline or ad-blocked gameplay never degrades.
 */

import type { GameLangId } from '@/game/data/lexicon';

export type GameTelemetryEventName =
  | 'lang_change'
  | 'mode_start'
  | 'mode_complete'
  | 'share_action'
  | 'client_error';

export type GameTelemetryMode =
  | 'orders'
  | 'rush'
  | 'daily'
  | 'free'
  | 'stage-express'
  | 'landing'
  | 'album';

export interface GameTelemetryInput {
  event: GameTelemetryEventName;
  lang: GameLangId;
  playMode?: GameTelemetryMode;
  action?: string;
  detail?: string;
  value?: number;
  durationSec?: number;
}

export interface GameTelemetryPayload {
  event: GameTelemetryEventName;
  lang: GameLangId;
  playMode: GameTelemetryMode;
  sessionId: string;
  referrerDomain: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  action: string;
  detail: string;
  path: string;
  value: number;
  durationSec: number;
}

interface AcquisitionContext {
  referrerDomain: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
}

const SESSION_ID_KEY = 'tohe-tab-sid';
const ACQUISITION_KEY = 'tohe-tab-acq';
const EVENTS_ENDPOINT = '/api/events';
const MAX_ERRORS_PER_TAB = 10;

let memorySessionId = '';
let memoryAcquisition: AcquisitionContext | null = null;
let tabErrorCount = 0;

function generateEphemeralId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {
    // fallback below
  }
  return `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function getEphemeralSessionId(): string {
  if (typeof window === 'undefined') return 'ssr';
  try {
    const existing = window.sessionStorage.getItem(SESSION_ID_KEY);
    if (existing && existing.length >= 6) return existing.slice(0, 48);
    const created = generateEphemeralId().slice(0, 48);
    window.sessionStorage.setItem(SESSION_ID_KEY, created);
    return created;
  } catch {
    if (!memorySessionId) memorySessionId = generateEphemeralId().slice(0, 48);
    return memorySessionId;
  }
}

export function extractReferrerDomain(referrer: string, currentHost: string): string {
  if (!referrer) return 'direct';
  try {
    const refUrl = new URL(referrer);
    const refHost = refUrl.hostname.toLowerCase();
    const curHost = currentHost.split(':')[0].toLowerCase();
    if (!refHost || refHost === curHost) return 'direct';
    return refHost.replace(/[^a-z0-9.-]/g, '').slice(0, 64) || 'direct';
  } catch {
    return 'direct';
  }
}

function sanitizeUtm(raw: string | null): string {
  if (!raw) return '';
  return raw
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, '')
    .slice(0, 48);
}

export function extractUtmTags(search: string): {
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
} {
  try {
    const params = new URLSearchParams(search);
    return {
      utmSource: sanitizeUtm(params.get('utm_source')),
      utmMedium: sanitizeUtm(params.get('utm_medium')),
      utmCampaign: sanitizeUtm(params.get('utm_campaign')),
    };
  } catch {
    return { utmSource: '', utmMedium: '', utmCampaign: '' };
  }
}

function getAcquisitionContext(): AcquisitionContext {
  if (typeof window === 'undefined') {
    return { referrerDomain: 'direct', utmSource: '', utmMedium: '', utmCampaign: '' };
  }
  try {
    const cached = window.sessionStorage.getItem(ACQUISITION_KEY);
    if (cached) {
      const parsed = JSON.parse(cached) as Partial<AcquisitionContext>;
      if (parsed && typeof parsed.referrerDomain === 'string') {
        return {
          referrerDomain: parsed.referrerDomain,
          utmSource: typeof parsed.utmSource === 'string' ? parsed.utmSource : '',
          utmMedium: typeof parsed.utmMedium === 'string' ? parsed.utmMedium : '',
          utmCampaign: typeof parsed.utmCampaign === 'string' ? parsed.utmCampaign : '',
        };
      }
    }
  } catch {
    // ignore storage read error
  }

  if (memoryAcquisition) return memoryAcquisition;

  const utms = extractUtmTags(window.location.search);
  const ctx: AcquisitionContext = {
    referrerDomain: extractReferrerDomain(
      typeof document !== 'undefined' ? document.referrer : '',
      window.location.host,
    ),
    ...utms,
  };
  memoryAcquisition = ctx;
  try {
    window.sessionStorage.setItem(ACQUISITION_KEY, JSON.stringify(ctx));
  } catch {
    // ignore storage write error
  }
  return ctx;
}

export function sanitizeClientErrorDetail(raw: unknown): string {
  const text =
    raw instanceof Error
      ? `${raw.name}: ${raw.message}`
      : typeof raw === 'string'
        ? raw
        : raw && typeof raw === 'object' && 'message' in raw
          ? String((raw as { message?: unknown }).message ?? 'error')
          : 'unknown_error';

  return text
    .replace(/https?:\/\/\S+/gi, '[url]')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted]')
    .replace(/[\u0000-\u001F\u007F<>`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 96) || 'unknown_error';
}

export function buildGameTelemetryPayload(input: GameTelemetryInput): GameTelemetryPayload {
  const acq = getAcquisitionContext();
  const path =
    typeof window !== 'undefined' && typeof window.location?.pathname === 'string'
      ? window.location.pathname.slice(0, 64)
      : '/';

  return {
    event: input.event,
    lang: input.lang,
    playMode: input.playMode ?? 'landing',
    sessionId: getEphemeralSessionId(),
    referrerDomain: acq.referrerDomain,
    utmSource: acq.utmSource,
    utmMedium: acq.utmMedium,
    utmCampaign: acq.utmCampaign,
    action: (input.action ?? '').slice(0, 48),
    detail: (input.detail ?? '').slice(0, 96),
    path,
    value: Number.isFinite(input.value) ? Number(input.value) : 0,
    durationSec: Number.isFinite(input.durationSec) ? Number(input.durationSec) : 0,
  };
}

export function trackGameEvent(input: GameTelemetryInput): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const payload = buildGameTelemetryPayload(input);
    const body = JSON.stringify(payload);

    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' });
      return navigator.sendBeacon(EVENTS_ENDPOINT, blob);
    }

    if (typeof fetch === 'function') {
      void fetch(EVENTS_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true,
      }).catch(() => {});
      return true;
    }
  } catch {
    // Keep client telemetry failures completely silent.
  }
  return false;
}

export function installGlobalErrorTelemetry(
  getContext: () => { lang: GameLangId; playMode: GameTelemetryMode },
): () => void {
  if (typeof window === 'undefined') return () => {};

  const onError = (event: ErrorEvent) => {
    if (tabErrorCount >= MAX_ERRORS_PER_TAB) return;
    tabErrorCount += 1;
    const ctx = getContext();
    trackGameEvent({
      event: 'client_error',
      lang: ctx.lang,
      playMode: ctx.playMode,
      action: 'window_error',
      detail: sanitizeClientErrorDetail(event.error ?? event.message),
    });
  };

  const onUnhandledRejection = (event: PromiseRejectionEvent) => {
    if (tabErrorCount >= MAX_ERRORS_PER_TAB) return;
    tabErrorCount += 1;
    const ctx = getContext();
    trackGameEvent({
      event: 'client_error',
      lang: ctx.lang,
      playMode: ctx.playMode,
      action: 'unhandledrejection',
      detail: sanitizeClientErrorDetail(event.reason),
    });
  };

  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onUnhandledRejection);

  return () => {
    window.removeEventListener('error', onError);
    window.removeEventListener('unhandledrejection', onUnhandledRejection);
  };
}

export function resetTelemetryStateForTests(): void {
  memorySessionId = '';
  memoryAcquisition = null;
  tabErrorCount = 0;
}
