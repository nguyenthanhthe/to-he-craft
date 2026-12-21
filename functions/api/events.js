/**
 * Tò He Craft — Main Game Telemetry Ingestion (/api/events) -> Workers Analytics Engine.
 *
 * Privacy & Scalability Invariants:
 *  - Zero D1 (`env.ROOMS`) reads or writes — writes exclusively to Workers Analytics Engine
 *    (`env.GAME_ANALYTICS`, dataset `tohe_game_events`) via non-blocking `writeDataPoint`.
 *  - Zero cookies, zero IP addresses, zero personal data stored in blobs or indexes.
 *  - Strict same-origin validation + strict event type & field allowlists.
 *  - Never blocks or fails HTTP responses if `env.GAME_ANALYTICS` is absent in local dev.
 *
 * Fixed Workers Analytics Engine Column Schema (12 blobs <= 20, 3 doubles <= 20, 1 index):
 *   index1  : sessionId      (ephemeral per-tab random ID, max 48 chars)
 *   blob1   : event          (lang_change | mode_start | mode_complete | share_action | client_error)
 *   blob2   : country        (coarse ISO country from request.cf.country, fallback 'XX')
 *   blob3   : lang           (en | kr | jp | fr | cn | ru | vi | unknown)
 *   blob4   : playMode       (orders | rush | daily | free | stage-express | landing | album | none)
 *   blob5   : sessionId      (ephemeral per-tab random ID, max 48 chars)
 *   blob6   : referrerDomain (external referrer hostname only, or 'direct', max 64 chars)
 *   blob7   : utmSource      (sanitized token, max 48 chars)
 *   blob8   : utmMedium      (sanitized token, max 48 chars)
 *   blob9   : utmCampaign    (sanitized token, max 48 chars)
 *   blob10  : action         (event sub-type / previous lang / channel / error kind, max 48 chars)
 *   blob11  : detail         (sanitized coarse detail, e.g. mascot baseId or error code, max 96 chars)
 *   blob12  : path           (sanitized pathname without query/hash, max 64 chars)
 *   double1 : value          (numeric score / stars / metric, default 0)
 *   double2 : durationSec    (elapsed duration in seconds, default 0)
 *   double3 : count          (always 1 for SUM(double3) / _sample_interval aggregation)
 */

const MAX_BODY_BYTES = 4096;

export const ALLOWED_EVENTS = new Set([
  'lang_change',
  'mode_start',
  'mode_complete',
  'share_action',
  'client_error',
]);

export const ALLOWED_LANGS = new Set(['en', 'kr', 'jp', 'fr', 'cn', 'ru', 'vi']);

export const ALLOWED_PLAY_MODES = new Set([
  'orders',
  'rush',
  'daily',
  'free',
  'stage-express',
  'landing',
  'album',
]);

export const ANALYTICS_SCHEMA = Object.freeze({
  maxBlobs: 20,
  maxDoubles: 20,
  blobs: Object.freeze({
    event: 1,
    country: 2,
    lang: 3,
    playMode: 4,
    sessionId: 5,
    referrerDomain: 6,
    utmSource: 7,
    utmMedium: 8,
    utmCampaign: 9,
    action: 10,
    detail: 11,
    path: 12,
  }),
  doubles: Object.freeze({
    value: 1,
    durationSec: 2,
    count: 3,
  }),
});

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function sanitizeToken(value, maxLen = 48) {
  if (typeof value !== 'string') return '';
  return value
    .trim()
    .replace(/[^a-zA-Z0-9._:/-]/g, '')
    .slice(0, maxLen);
}

function sanitizeDetail(value, maxLen = 96) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/https?:\/\/\S+/gi, '[url]')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted]')
    .replace(/[\u0000-\u001F\u007F<>`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function sanitizeDomain(value, maxLen = 64) {
  if (typeof value !== 'string') return 'direct';
  const trimmed = value.trim().toLowerCase();
  if (!trimmed || trimmed === 'direct') return 'direct';
  let host = trimmed;
  if (trimmed.includes('://')) {
    try {
      host = new URL(trimmed).hostname.toLowerCase();
    } catch {
      return 'direct';
    }
  } else {
    host = trimmed.split('/')[0].split(':')[0];
  }
  const clean = host.replace(/[^a-z0-9.-]/g, '').slice(0, maxLen);
  return clean || 'direct';
}

function sanitizePath(value, maxLen = 64) {
  if (typeof value !== 'string') return '/';
  const raw = value.split('?')[0].split('#')[0].trim();
  if (!raw.startsWith('/')) return '/';
  const clean = raw.replace(/[^a-zA-Z0-9/_-]/g, '').slice(0, maxLen);
  return clean || '/';
}

function sanitizeCountry(request) {
  const raw = request?.cf?.country;
  if (typeof raw !== 'string') return 'XX';
  const upper = raw.trim().toUpperCase();
  return /^[A-Z0-9]{2}$/.test(upper) ? upper : 'XX';
}

function clampFiniteNumber(value, min, max, fallback = 0) {
  if (value === null || value === undefined || value === '') return fallback;
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function isSameOriginRequest(request) {
  const secFetchSite = (request.headers.get('sec-fetch-site') || '').trim().toLowerCase();
  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
    return false;
  }

  let reqHost;
  try {
    reqHost = new URL(request.url).host.toLowerCase();
  } catch {
    return false;
  }

  const origin = request.headers.get('origin');
  if (origin) {
    try {
      return new URL(origin).host.toLowerCase() === reqHost;
    } catch {
      return false;
    }
  }

  const referer = request.headers.get('referer');
  if (referer) {
    try {
      return new URL(referer).host.toLowerCase() === reqHost;
    } catch {
      return false;
    }
  }

  return false;
}

export function sanitizeEventPayload(raw, request) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'invalid_payload' };
  }

  const event = typeof raw.event === 'string' ? raw.event.trim() : '';
  if (!ALLOWED_EVENTS.has(event)) {
    return { ok: false, error: 'invalid_event' };
  }

  const rawLang = typeof raw.lang === 'string' ? raw.lang.trim().toLowerCase() : '';
  const lang = ALLOWED_LANGS.has(rawLang) ? rawLang : 'unknown';

  const rawMode = typeof raw.playMode === 'string' ? raw.playMode.trim().toLowerCase() : '';
  const playMode = ALLOWED_PLAY_MODES.has(rawMode) ? rawMode : 'none';

  const sessionId = sanitizeToken(raw.sessionId, 48) || 'ephemeral';
  const country = sanitizeCountry(request);
  const referrerDomain = sanitizeDomain(raw.referrerDomain, 64);
  const utmSource = sanitizeToken(raw.utmSource, 48);
  const utmMedium = sanitizeToken(raw.utmMedium, 48);
  const utmCampaign = sanitizeToken(raw.utmCampaign, 48);
  const action = sanitizeToken(raw.action, 48);
  const detail = sanitizeDetail(raw.detail, 96);
  const path = sanitizePath(raw.path, 64);

  const value = clampFiniteNumber(raw.value, 0, 1000000, 0);
  const durationSec = clampFiniteNumber(raw.durationSec, 0, 86400, 0);

  return {
    ok: true,
    data: {
      event,
      country,
      lang,
      playMode,
      sessionId,
      referrerDomain,
      utmSource,
      utmMedium,
      utmCampaign,
      action,
      detail,
      path,
      value,
      durationSec,
      count: 1,
    },
  };
}

export function buildDataPoint(data) {
  return {
    indexes: [data.sessionId],
    blobs: [
      data.event,          // blob1
      data.country,        // blob2
      data.lang,           // blob3
      data.playMode,       // blob4
      data.sessionId,      // blob5
      data.referrerDomain, // blob6
      data.utmSource,      // blob7
      data.utmMedium,      // blob8
      data.utmCampaign,    // blob9
      data.action,         // blob10
      data.detail,         // blob11
      data.path,           // blob12
    ],
    doubles: [
      data.value,          // double1
      data.durationSec,    // double2
      data.count,          // double3
    ],
  };
}

export async function onRequestPost(context) {
  const { request, env } = context;

  if (!isSameOriginRequest(request)) {
    return json({ ok: false, error: 'forbidden_origin' }, 403);
  }

  let rawText;
  try {
    rawText = await request.text();
  } catch {
    return json({ ok: false, error: 'invalid_body' }, 400);
  }

  if (!rawText || new TextEncoder().encode(rawText).length > MAX_BODY_BYTES) {
    return json({ ok: false, error: 'payload_too_large' }, 413);
  }

  let body;
  try {
    body = JSON.parse(rawText);
  } catch {
    return json({ ok: false, error: 'invalid_json' }, 400);
  }

  const parsed = sanitizeEventPayload(body, request);
  if (!parsed.ok) {
    return json({ ok: false, error: parsed.error }, 400);
  }

  const dataPoint = buildDataPoint(parsed.data);

  if (env?.GAME_ANALYTICS && typeof env.GAME_ANALYTICS.writeDataPoint === 'function') {
    try {
      env.GAME_ANALYTICS.writeDataPoint(dataPoint);
      return json({ ok: true, recorded: true }, 202);
    } catch {
      // Never block or fail the HTTP response if Analytics Engine write throws.
      return json({ ok: true, recorded: false, reason: 'write_error' }, 202);
    }
  }

  return json({ ok: true, recorded: false, reason: 'binding_not_configured' }, 202);
}
