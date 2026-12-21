/**
 * Tò He Craft — Cookieless Funnel Telemetry & Legacy /study Telemetry (/api/telemetry).
 *
 * GET  /api/telemetry
 *   - Unauthenticated: returns ONLY public aggregate totals for legacy `/study` LobbyScreen
 *     (zero raw `telemetry_sessions` rows, zero `student_feedback` comment text).
 *   - Authenticated (`Authorization: Bearer <TELEMETRY_ADMIN_TOKEN>`): returns full
 *     main-game funnel rollups (`gameReport`: daily, country, language, referrer, UTM, mode,
 *     sanitized errors) plus legacy detailed rows.
 *
 * POST /api/telemetry
 *   - Enforces same-origin validation, 2 KB payload limit, per-IP in-memory rate limiting,
 *     and strict allowlisting.
 *   - `kind: 'event'`    -> zero-PII main-game funnel / error event into `game_telemetry_events`
 *                           with 90-day retention pruning.
 *   - `kind: 'session'`  -> legacy `/study` practice session.
 *   - `kind: 'feedback'` -> legacy `/study` 3s student survey.
 */

export const RATE_WINDOW_MS = 60 * 1000;
export const RATE_LIMIT_MAX = 60;
export const MAX_PAYLOAD_BYTES = 2048;
export const RETENTION_DAYS = 90;
const RETENTION_MS = RETENTION_DAYS * 24 * 60 * 60 * 1000;
const PRUNE_INTERVAL_MS = 60 * 60 * 1000;

export const ALLOWED_GAME_EVENTS = new Set([
  'page_view',
  'lang_change',
  'mode_start',
  'mode_complete',
  'share_action',
  'client_error',
]);

const VALID_LANGS = new Set(['en', 'kr', 'jp', 'fr', 'cn', 'ru', 'vi']);
const VALID_GLOSS_LANGS = new Set(['off', 'vi', 'en']);
const VALID_PLAY_MODES = new Set([
  'landing',
  'orders',
  'rush',
  'daily',
  'free',
  'stage-express',
]);
const VALID_VIEWPORTS = new Set(['mobile', 'tablet', 'desktop']);
const VALID_SHARE_CHANNELS = new Set(['photo_booth', 'postcard']);
const VALID_SHARE_OUTCOMES = new Set(['shared', 'downloaded', 'fallback']);
const VALID_ERROR_SOURCES = new Set(['error', 'unhandledrejection']);

const ipBuckets = new Map();
const initializedDbs = new WeakSet();
const lastPruneByDb = new WeakMap();

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function clampStr(value, max) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, max);
}

function sanitizeComment(value, max = 240) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

function sanitizeToken(value, max = 64) {
  if (typeof value !== 'string') return '';
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, max);
}

function sanitizeDomain(value, max = 120) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return '';
  // If a full URL is sent accidentally, extract hostname only to avoid leaking path/query PII
  if (trimmed.includes('://') || trimmed.includes('/')) {
    try {
      const parsed = new URL(trimmed.includes('://') ? trimmed : `https://${trimmed}`);
      return parsed.hostname.toLowerCase().replace(/[^a-z0-9.-]/g, '').slice(0, max);
    } catch {
      return '';
    }
  }
  return trimmed.replace(/[^a-z0-9.-]/g, '').slice(0, max);
}

function sanitizeSessionId(value) {
  if (typeof value !== 'string') return '';
  const cleaned = value.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return cleaned.length >= 6 ? cleaned : '';
}

function sanitizeErrorSig(value) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/https?:\/\/[^\s)]+/gi, '<url>')
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '<email>')
    .replace(/(?:\/[a-zA-Z0-9._-]+){2,}(?::\d+:\d+)?/g, '<path>')
    .replace(/\b\d{6,}\b/g, '<num>')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140);
}

function clampNum(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function getClientIp(request) {
  const cfIp = request.headers.get('CF-Connecting-IP');
  if (cfIp) return cfIp.trim().slice(0, 64);
  const forwarded = request.headers.get('X-Forwarded-For');
  if (forwarded) return forwarded.split(',')[0].trim().slice(0, 64) || 'unknown';
  return 'unknown';
}

function getCountryCode(request) {
  const raw = request?.cf?.country;
  if (typeof raw === 'string' && /^[A-Za-z]{2}$/.test(raw.trim())) {
    return raw.trim().toUpperCase();
  }
  return 'ZZ';
}

export function isSameOrigin(request) {
  const secFetchSite = (request.headers.get('sec-fetch-site') || '').trim().toLowerCase();
  if (secFetchSite === 'cross-site') return false;

  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    const reqUrl = new URL(request.url);
    const origUrl = new URL(origin);
    return origUrl.host === reqUrl.host;
  } catch {
    return false;
  }
}

function constantTimeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const len = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < len; i += 1) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

export function isAuthorizedAdmin(request, env) {
  const configured = typeof env?.TELEMETRY_ADMIN_TOKEN === 'string'
    ? env.TELEMETRY_ADMIN_TOKEN.trim()
    : '';
  const authHeader = (request.headers.get('authorization') || '').trim();
  if (!authHeader) {
    return { attempted: false, authorized: false };
  }
  if (!configured) {
    return { attempted: true, authorized: false };
  }
  const match = /^Bearer\s+(.+)$/i.exec(authHeader);
  if (!match) {
    return { attempted: true, authorized: false };
  }
  return {
    attempted: true,
    authorized: constantTimeEqual(match[1].trim(), configured),
  };
}

function checkRateLimit(ip, now) {
  if (ipBuckets.size > 500) {
    for (const [key, entry] of ipBuckets.entries()) {
      if (now >= entry.resetAt) ipBuckets.delete(key);
    }
  }
  const existing = ipBuckets.get(ip);
  if (!existing || now >= existing.resetAt) {
    ipBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (existing.count >= RATE_LIMIT_MAX) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return { allowed: false, retryAfterSec };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export function resetTelemetryRateLimitForTests() {
  ipBuckets.clear();
}

function sanitizeEventMeta(event, rawMeta) {
  if (!rawMeta || typeof rawMeta !== 'object' || Array.isArray(rawMeta)) {
    return '';
  }
  const clean = {};
  if (event === 'lang_change') {
    const prevLang = clampStr(rawMeta.prevLang, 8).toLowerCase();
    if (VALID_LANGS.has(prevLang)) clean.prevLang = prevLang;
  } else if (event === 'mode_complete') {
    if (rawMeta.stars !== undefined) {
      clean.stars = Math.round(clampNum(rawMeta.stars, 1, 3, 3));
    }
    if (rawMeta.score !== undefined) {
      clean.score = Math.round(clampNum(rawMeta.score, 0, 1000000, 0));
    }
    if (rawMeta.served !== undefined) {
      clean.served = Math.round(clampNum(rawMeta.served, 0, 500, 0));
    }
    if (rawMeta.durationSec !== undefined) {
      clean.durationSec = Math.round(clampNum(rawMeta.durationSec, 0, 7200, 0));
    }
    const orderId = sanitizeToken(rawMeta.orderId, 48);
    if (orderId) clean.orderId = orderId;
  } else if (event === 'share_action') {
    const channel = clampStr(rawMeta.channel, 24).toLowerCase();
    if (VALID_SHARE_CHANNELS.has(channel)) clean.channel = channel;
    const outcome = clampStr(rawMeta.outcome, 24).toLowerCase();
    if (VALID_SHARE_OUTCOMES.has(outcome)) clean.outcome = outcome;
  } else if (event === 'client_error') {
    const sig = sanitizeErrorSig(rawMeta.errorSignature);
    if (sig) clean.errorSignature = sig;
    const source = clampStr(rawMeta.source, 24).toLowerCase();
    if (VALID_ERROR_SOURCES.has(source)) clean.source = source;
  }

  const keys = Object.keys(clean);
  if (keys.length === 0) return '';
  return JSON.stringify(clean).slice(0, 240);
}

/**
 * Validates and normalizes a main-game cookieless telemetry event payload.
 */
export function validateGameEventPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'invalid_body' };
  }

  const eventName = clampStr(body.event, 32).toLowerCase();
  if (!ALLOWED_GAME_EVENTS.has(eventName)) {
    return { ok: false, error: 'invalid_event' };
  }

  const rawLang = body.lang === undefined ? 'en' : clampStr(body.lang, 8).toLowerCase();
  if (!VALID_LANGS.has(rawLang)) {
    return { ok: false, error: 'invalid_lang' };
  }

  const rawGloss = body.glossLang === undefined ? 'off' : clampStr(body.glossLang, 8).toLowerCase();
  if (!VALID_GLOSS_LANGS.has(rawGloss)) {
    return { ok: false, error: 'invalid_gloss_lang' };
  }

  const rawMode = body.playMode === undefined ? 'landing' : clampStr(body.playMode, 24).toLowerCase();
  if (!VALID_PLAY_MODES.has(rawMode)) {
    return { ok: false, error: 'invalid_play_mode' };
  }

  const rawViewport =
    body.viewportCategory === undefined
      ? 'desktop'
      : clampStr(body.viewportCategory, 16).toLowerCase();
  if (!VALID_VIEWPORTS.has(rawViewport)) {
    return { ok: false, error: 'invalid_viewport' };
  }

  const sessionId = sanitizeSessionId(body.sessionId) || crypto.randomUUID().replace(/-/g, '').slice(0, 24);
  const referrerDomain = sanitizeDomain(body.referrerDomain, 120);
  const utmSource = sanitizeToken(body.utmSource, 64);
  const utmMedium = sanitizeToken(body.utmMedium, 64);
  const utmCampaign = sanitizeToken(body.utmCampaign, 64);
  const detail = sanitizeEventMeta(eventName, body.meta);

  return {
    ok: true,
    data: {
      eventName,
      sessionId,
      lang: rawLang,
      glossLang: rawGloss,
      playMode: rawMode,
      referrerDomain,
      utmSource,
      utmMedium,
      utmCampaign,
      viewportCategory: rawViewport,
      detail,
    },
  };
}

async function ensureSchema(db) {
  if (initializedDbs.has(db)) return;
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS telemetry_sessions (id TEXT PRIMARY KEY, anon_code TEXT, faculty TEXT NOT NULL, mode TEXT NOT NULL, campaign_id TEXT, score INTEGER NOT NULL, first_try_accuracy REAL, retry_accuracy REAL, duration_sec INTEGER NOT NULL, completed INTEGER NOT NULL, confidence INTEGER, failed_trap TEXT, created_at INTEGER NOT NULL)',
    )
    .run();
  await db
    .prepare(
      'CREATE INDEX IF NOT EXISTS idx_telemetry_sessions_created ON telemetry_sessions(created_at DESC)',
    )
    .run();
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS student_feedback (id TEXT PRIMARY KEY, anon_code TEXT, faculty TEXT NOT NULL, learned_new INTEGER NOT NULL, comment TEXT, created_at INTEGER NOT NULL)',
    )
    .run();
  await db
    .prepare(
      'CREATE INDEX IF NOT EXISTS idx_student_feedback_created ON student_feedback(created_at DESC)',
    )
    .run();
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS game_telemetry_events (id TEXT PRIMARY KEY, event_date TEXT NOT NULL, event_name TEXT NOT NULL, session_id TEXT NOT NULL, lang TEXT NOT NULL, gloss_lang TEXT NOT NULL, play_mode TEXT NOT NULL, country TEXT NOT NULL, referrer_domain TEXT NOT NULL, utm_source TEXT NOT NULL, utm_medium TEXT NOT NULL, utm_campaign TEXT NOT NULL, viewport_category TEXT NOT NULL, detail TEXT NOT NULL, created_at INTEGER NOT NULL)',
    )
    .run();
  await db
    .prepare(
      'CREATE INDEX IF NOT EXISTS idx_game_telemetry_date_event ON game_telemetry_events(event_date DESC, event_name)',
    )
    .run();
  await db
    .prepare(
      'CREATE INDEX IF NOT EXISTS idx_game_telemetry_created ON game_telemetry_events(created_at DESC)',
    )
    .run();
  initializedDbs.add(db);
}

function scheduleRetentionPrune(context, db, now) {
  const lastPrune = lastPruneByDb.get(db) || 0;
  if (now - lastPrune < PRUNE_INTERVAL_MS) return;
  lastPruneByDb.set(db, now);
  const cutoff = now - RETENTION_MS;
  const prunePromise = db
    .prepare('DELETE FROM game_telemetry_events WHERE created_at < ?1')
    .bind(cutoff)
    .run()
    .catch(() => {});
  if (typeof context?.waitUntil === 'function') {
    context.waitUntil(prunePromise);
  }
}

export async function onRequestGet(context) {
  const { request, env } = context;
  if (!env?.ROOMS) return json({ ok: false, error: 'db_not_configured' }, 503);

  const url = new URL(request.url);
  const auth = isAuthorizedAdmin(request, env);
  const wantsAdminReport =
    url.searchParams.get('scope') === 'admin' || url.searchParams.get('report') === '1';

  if ((auth.attempted || wantsAdminReport) && !auth.authorized) {
    return json({ ok: false, error: 'unauthorized' }, 401);
  }

  try {
    await ensureSchema(env.ROOMS);

    const [summaryRow, cupRes, trendRes, feedbackCountRow] = await Promise.all([
      env.ROOMS.prepare(
        'SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END), 0) AS completed_count, COALESCE(ROUND(AVG(duration_sec)), 0) AS avg_duration, ROUND(AVG(confidence), 1) AS avg_confidence, ROUND(AVG(first_try_accuracy), 1) AS avg_first_try, ROUND(AVG(retry_accuracy), 1) AS avg_retry FROM telemetry_sessions',
      ).first(),
      env.ROOMS.prepare(
        'SELECT faculty, COUNT(*) AS sessions, COALESCE(ROUND(AVG(score)), 0) AS avg_score, COALESCE(SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END), 0) AS figurines_sculpted FROM telemetry_sessions GROUP BY faculty ORDER BY figurines_sculpted DESC, avg_score DESC, sessions DESC LIMIT 20',
      ).all(),
      env.ROOMS.prepare(
        "SELECT date(created_at / 1000, 'unixepoch') AS date, COUNT(*) AS sessions FROM telemetry_sessions GROUP BY date ORDER BY date DESC LIMIT 14",
      ).all(),
      env.ROOMS.prepare('SELECT COUNT(*) AS total_feedback FROM student_feedback').first(),
    ]);

    const facultyCup = (Array.isArray(cupRes?.results) ? cupRes.results : []).map((row) => ({
      faculty: row.faculty,
      sessions: Number(row.sessions) || 0,
      avgScore: Number(row.avg_score) || 0,
      figurinesSculpted: Number(row.figurines_sculpted) || 0,
    }));

    const dailyTrend = (Array.isArray(trendRes?.results) ? trendRes.results : [])
      .filter((row) => typeof row.date === 'string' && row.date)
      .map((row) => ({
        date: row.date,
        sessions: Number(row.sessions) || 0,
      }))
      .reverse();

    const publicPayload = {
      ok: true,
      authenticated: auth.authorized,
      totalLiveSessions: Number(summaryRow?.total) || 0,
      completedCount: Number(summaryRow?.completed_count) || 0,
      totalFeedback: Number(feedbackCountRow?.total_feedback) || 0,
      avgDurationSec: Number(summaryRow?.avg_duration) || 0,
      avgConfidence:
        summaryRow?.avg_confidence !== null && summaryRow?.avg_confidence !== undefined
          ? Number(summaryRow.avg_confidence)
          : null,
      avgFirstTryAccuracy:
        summaryRow?.avg_first_try !== null && summaryRow?.avg_first_try !== undefined
          ? Number(summaryRow.avg_first_try)
          : null,
      avgRetryAccuracy:
        summaryRow?.avg_retry !== null && summaryRow?.avg_retry !== undefined
          ? Number(summaryRow.avg_retry)
          : null,
      facultyCup,
      dailyTrend,
    };

    if (!auth.authorized) {
      return json(publicPayload);
    }

    const windowDays = Math.round(clampNum(url.searchParams.get('days'), 1, RETENTION_DAYS, 30));
    const sinceMs = Date.now() - windowDays * 24 * 60 * 60 * 1000;

    const [
      feedbackRes,
      sessionsRes,
      gameTotalsRow,
      dailyFunnelRes,
      byCountryRes,
      byLangRes,
      byReferrerRes,
      byUtmRes,
      byPlayModeRes,
      dailyBreakdownRes,
      errorSummaryRes,
    ] = await Promise.all([
      env.ROOMS.prepare(
        'SELECT id, anon_code, faculty, learned_new, comment, created_at FROM student_feedback ORDER BY created_at DESC LIMIT 25',
      ).all(),
      env.ROOMS.prepare(
        'SELECT id, anon_code, faculty, mode, campaign_id, score, first_try_accuracy, retry_accuracy, duration_sec, completed, confidence, failed_trap, created_at FROM telemetry_sessions ORDER BY created_at DESC LIMIT 30',
      ).all(),
      env.ROOMS.prepare(
        "SELECT COUNT(*) AS total_events, COUNT(DISTINCT session_id) AS unique_sessions, COALESCE(SUM(CASE WHEN event_name = 'page_view' THEN 1 ELSE 0 END), 0) AS page_views, COALESCE(SUM(CASE WHEN event_name = 'lang_change' THEN 1 ELSE 0 END), 0) AS lang_changes, COALESCE(SUM(CASE WHEN event_name = 'mode_start' THEN 1 ELSE 0 END), 0) AS mode_starts, COALESCE(SUM(CASE WHEN event_name = 'mode_complete' THEN 1 ELSE 0 END), 0) AS mode_completes, COALESCE(SUM(CASE WHEN event_name = 'share_action' THEN 1 ELSE 0 END), 0) AS share_actions, COALESCE(SUM(CASE WHEN event_name = 'client_error' THEN 1 ELSE 0 END), 0) AS client_errors FROM game_telemetry_events WHERE created_at >= ?1",
      )
        .bind(sinceMs)
        .first(),
      env.ROOMS.prepare(
        "SELECT event_date AS date, COUNT(DISTINCT session_id) AS unique_sessions, COALESCE(SUM(CASE WHEN event_name = 'page_view' THEN 1 ELSE 0 END), 0) AS page_views, COALESCE(SUM(CASE WHEN event_name = 'lang_change' THEN 1 ELSE 0 END), 0) AS lang_changes, COALESCE(SUM(CASE WHEN event_name = 'mode_start' THEN 1 ELSE 0 END), 0) AS mode_starts, COALESCE(SUM(CASE WHEN event_name = 'mode_complete' THEN 1 ELSE 0 END), 0) AS mode_completes, COALESCE(SUM(CASE WHEN event_name = 'share_action' THEN 1 ELSE 0 END), 0) AS share_actions, COALESCE(SUM(CASE WHEN event_name = 'client_error' THEN 1 ELSE 0 END), 0) AS client_errors FROM game_telemetry_events WHERE created_at >= ?1 GROUP BY event_date ORDER BY event_date DESC LIMIT 90",
      )
        .bind(sinceMs)
        .all(),
      env.ROOMS.prepare(
        "SELECT country, COUNT(DISTINCT session_id) AS unique_sessions, COALESCE(SUM(CASE WHEN event_name = 'page_view' THEN 1 ELSE 0 END), 0) AS page_views, COALESCE(SUM(CASE WHEN event_name = 'mode_start' THEN 1 ELSE 0 END), 0) AS mode_starts, COALESCE(SUM(CASE WHEN event_name = 'mode_complete' THEN 1 ELSE 0 END), 0) AS mode_completes, COALESCE(SUM(CASE WHEN event_name = 'share_action' THEN 1 ELSE 0 END), 0) AS share_actions FROM game_telemetry_events WHERE created_at >= ?1 GROUP BY country ORDER BY page_views DESC, unique_sessions DESC LIMIT 50",
      )
        .bind(sinceMs)
        .all(),
      env.ROOMS.prepare(
        "SELECT lang, COUNT(DISTINCT session_id) AS unique_sessions, COALESCE(SUM(CASE WHEN event_name = 'page_view' THEN 1 ELSE 0 END), 0) AS page_views, COALESCE(SUM(CASE WHEN event_name = 'lang_change' THEN 1 ELSE 0 END), 0) AS lang_changes, COALESCE(SUM(CASE WHEN event_name = 'mode_start' THEN 1 ELSE 0 END), 0) AS mode_starts, COALESCE(SUM(CASE WHEN event_name = 'mode_complete' THEN 1 ELSE 0 END), 0) AS mode_completes, COALESCE(SUM(CASE WHEN event_name = 'share_action' THEN 1 ELSE 0 END), 0) AS share_actions FROM game_telemetry_events WHERE created_at >= ?1 GROUP BY lang ORDER BY unique_sessions DESC, page_views DESC LIMIT 16",
      )
        .bind(sinceMs)
        .all(),
      env.ROOMS.prepare(
        "SELECT referrer_domain AS referrerDomain, COUNT(DISTINCT session_id) AS unique_sessions, COALESCE(SUM(CASE WHEN event_name = 'page_view' THEN 1 ELSE 0 END), 0) AS page_views, COALESCE(SUM(CASE WHEN event_name = 'mode_start' THEN 1 ELSE 0 END), 0) AS mode_starts, COALESCE(SUM(CASE WHEN event_name = 'mode_complete' THEN 1 ELSE 0 END), 0) AS mode_completes FROM game_telemetry_events WHERE created_at >= ?1 GROUP BY referrer_domain ORDER BY page_views DESC, unique_sessions DESC LIMIT 40",
      )
        .bind(sinceMs)
        .all(),
      env.ROOMS.prepare(
        "SELECT utm_source AS utmSource, utm_medium AS utmMedium, utm_campaign AS utmCampaign, COUNT(DISTINCT session_id) AS unique_sessions, COALESCE(SUM(CASE WHEN event_name = 'page_view' THEN 1 ELSE 0 END), 0) AS page_views, COALESCE(SUM(CASE WHEN event_name = 'mode_complete' THEN 1 ELSE 0 END), 0) AS mode_completes FROM game_telemetry_events WHERE created_at >= ?1 AND utm_source != '' GROUP BY utm_source, utm_medium, utm_campaign ORDER BY page_views DESC, unique_sessions DESC LIMIT 40",
      )
        .bind(sinceMs)
        .all(),
      env.ROOMS.prepare(
        "SELECT play_mode AS playMode, COUNT(DISTINCT session_id) AS unique_sessions, COALESCE(SUM(CASE WHEN event_name = 'mode_start' THEN 1 ELSE 0 END), 0) AS mode_starts, COALESCE(SUM(CASE WHEN event_name = 'mode_complete' THEN 1 ELSE 0 END), 0) AS mode_completes, COALESCE(SUM(CASE WHEN event_name = 'share_action' THEN 1 ELSE 0 END), 0) AS share_actions, COALESCE(SUM(CASE WHEN event_name = 'client_error' THEN 1 ELSE 0 END), 0) AS client_errors FROM game_telemetry_events WHERE created_at >= ?1 GROUP BY play_mode ORDER BY mode_starts DESC, unique_sessions DESC LIMIT 16",
      )
        .bind(sinceMs)
        .all(),
      env.ROOMS.prepare(
        "SELECT event_date AS date, country, lang, referrer_domain AS referrerDomain, play_mode AS playMode, COUNT(*) AS events, COUNT(DISTINCT session_id) AS unique_sessions, COALESCE(SUM(CASE WHEN event_name = 'page_view' THEN 1 ELSE 0 END), 0) AS page_views, COALESCE(SUM(CASE WHEN event_name = 'mode_start' THEN 1 ELSE 0 END), 0) AS mode_starts, COALESCE(SUM(CASE WHEN event_name = 'mode_complete' THEN 1 ELSE 0 END), 0) AS mode_completes, COALESCE(SUM(CASE WHEN event_name = 'share_action' THEN 1 ELSE 0 END), 0) AS share_actions, COALESCE(SUM(CASE WHEN event_name = 'client_error' THEN 1 ELSE 0 END), 0) AS client_errors FROM game_telemetry_events WHERE created_at >= ?1 GROUP BY event_date, country, lang, referrer_domain, play_mode ORDER BY event_date DESC, events DESC LIMIT 200",
      )
        .bind(sinceMs)
        .all(),
      env.ROOMS.prepare(
        "SELECT event_date AS date, lang, play_mode AS playMode, detail, COUNT(*) AS occurrences FROM game_telemetry_events WHERE created_at >= ?1 AND event_name = 'client_error' GROUP BY event_date, lang, play_mode, detail ORDER BY event_date DESC, occurrences DESC LIMIT 50",
      )
        .bind(sinceMs)
        .all(),
    ]);

    const recentFeedback = (
      Array.isArray(feedbackRes?.results) ? feedbackRes.results : []
    ).map((row) => ({
      id: row.id,
      anonCode: row.anon_code || 'SV-0000',
      faculty: row.faculty,
      learnedNew: Number(row.learned_new) === 1,
      comment: row.comment || '',
      createdAt: Number(row.created_at) || 0,
    }));

    const recentSessions = (
      Array.isArray(sessionsRes?.results) ? sessionsRes.results : []
    ).map((row) => ({
      id: row.id,
      anonCode: row.anon_code || 'SV-0000',
      faculty: row.faculty,
      mode: row.mode,
      campaignId: row.campaign_id || '',
      score: Number(row.score) || 0,
      firstTryAccuracy:
        row.first_try_accuracy !== null && row.first_try_accuracy !== undefined
          ? Number(row.first_try_accuracy)
          : null,
      retryAccuracy:
        row.retry_accuracy !== null && row.retry_accuracy !== undefined
          ? Number(row.retry_accuracy)
          : null,
      durationSec: Number(row.duration_sec) || 0,
      completed: Number(row.completed) === 1,
      confidence:
        row.confidence !== null && row.confidence !== undefined
          ? Number(row.confidence)
          : null,
      failedTrap: row.failed_trap || null,
      createdAt: Number(row.created_at) || 0,
    }));

    const gameReport = {
      windowDays,
      retentionDays: RETENTION_DAYS,
      totals: {
        totalEvents: Number(gameTotalsRow?.total_events) || 0,
        uniqueSessions: Number(gameTotalsRow?.unique_sessions) || 0,
        pageViews: Number(gameTotalsRow?.page_views) || 0,
        langChanges: Number(gameTotalsRow?.lang_changes) || 0,
        modeStarts: Number(gameTotalsRow?.mode_starts) || 0,
        modeCompletes: Number(gameTotalsRow?.mode_completes) || 0,
        shareActions: Number(gameTotalsRow?.share_actions) || 0,
        clientErrors: Number(gameTotalsRow?.client_errors) || 0,
      },
      dailyFunnel: (Array.isArray(dailyFunnelRes?.results) ? dailyFunnelRes.results : [])
        .map((r) => ({
          date: r.date,
          uniqueSessions: Number(r.unique_sessions) || 0,
          pageViews: Number(r.page_views) || 0,
          langChanges: Number(r.lang_changes) || 0,
          modeStarts: Number(r.mode_starts) || 0,
          modeCompletes: Number(r.mode_completes) || 0,
          shareActions: Number(r.share_actions) || 0,
          clientErrors: Number(r.client_errors) || 0,
        }))
        .reverse(),
      byCountry: (Array.isArray(byCountryRes?.results) ? byCountryRes.results : []).map((r) => ({
        country: r.country || 'ZZ',
        uniqueSessions: Number(r.unique_sessions) || 0,
        pageViews: Number(r.page_views) || 0,
        modeStarts: Number(r.mode_starts) || 0,
        modeCompletes: Number(r.mode_completes) || 0,
        shareActions: Number(r.share_actions) || 0,
      })),
      byLang: (Array.isArray(byLangRes?.results) ? byLangRes.results : []).map((r) => ({
        lang: r.lang,
        uniqueSessions: Number(r.unique_sessions) || 0,
        pageViews: Number(r.page_views) || 0,
        langChanges: Number(r.lang_changes) || 0,
        modeStarts: Number(r.mode_starts) || 0,
        modeCompletes: Number(r.mode_completes) || 0,
        shareActions: Number(r.share_actions) || 0,
      })),
      byReferrer: (Array.isArray(byReferrerRes?.results) ? byReferrerRes.results : []).map((r) => ({
        referrerDomain: r.referrerDomain || '(direct)',
        uniqueSessions: Number(r.unique_sessions) || 0,
        pageViews: Number(r.page_views) || 0,
        modeStarts: Number(r.mode_starts) || 0,
        modeCompletes: Number(r.mode_completes) || 0,
      })),
      byUtmSource: (Array.isArray(byUtmRes?.results) ? byUtmRes.results : []).map((r) => ({
        utmSource: r.utmSource || '',
        utmMedium: r.utmMedium || '',
        utmCampaign: r.utmCampaign || '',
        uniqueSessions: Number(r.unique_sessions) || 0,
        pageViews: Number(r.page_views) || 0,
        modeCompletes: Number(r.mode_completes) || 0,
      })),
      byPlayMode: (Array.isArray(byPlayModeRes?.results) ? byPlayModeRes.results : []).map((r) => ({
        playMode: r.playMode,
        uniqueSessions: Number(r.unique_sessions) || 0,
        modeStarts: Number(r.mode_starts) || 0,
        modeCompletes: Number(r.mode_completes) || 0,
        shareActions: Number(r.share_actions) || 0,
        clientErrors: Number(r.client_errors) || 0,
      })),
      dailyBreakdown: (
        Array.isArray(dailyBreakdownRes?.results) ? dailyBreakdownRes.results : []
      ).map((r) => ({
        date: r.date,
        country: r.country || 'ZZ',
        lang: r.lang,
        referrerDomain: r.referrerDomain || '(direct)',
        playMode: r.playMode,
        events: Number(r.events) || 0,
        uniqueSessions: Number(r.unique_sessions) || 0,
        pageViews: Number(r.page_views) || 0,
        modeStarts: Number(r.mode_starts) || 0,
        modeCompletes: Number(r.mode_completes) || 0,
        shareActions: Number(r.share_actions) || 0,
        clientErrors: Number(r.client_errors) || 0,
      })),
      errorSummary: (Array.isArray(errorSummaryRes?.results) ? errorSummaryRes.results : []).map(
        (r) => ({
          date: r.date,
          lang: r.lang,
          playMode: r.playMode,
          detail: r.detail || '',
          occurrences: Number(r.occurrences) || 0,
        }),
      ),
    };

    return json({
      ...publicPayload,
      recentFeedback,
      recentSessions,
      gameReport,
    });
  } catch {
    return json({ ok: false, error: 'telemetry_query_failed' }, 500);
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env?.ROOMS) return json({ ok: false, error: 'db_not_configured' }, 503);

  if (!isSameOrigin(request)) {
    return json({ ok: false, error: 'forbidden_origin' }, 403);
  }

  const now = Date.now();
  const rate = checkRateLimit(getClientIp(request), now);
  if (!rate.allowed) {
    return json(
      { ok: false, error: 'rate_limited', retryAfterSec: rate.retryAfterSec },
      429,
      { 'Retry-After': String(rate.retryAfterSec) },
    );
  }

  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader) {
    const declaredBytes = Number(contentLengthHeader);
    if (Number.isFinite(declaredBytes) && declaredBytes > MAX_PAYLOAD_BYTES) {
      return json({ ok: false, error: 'payload_too_large' }, 400);
    }
  }

  let rawText;
  try {
    rawText = await request.text();
  } catch {
    return json({ ok: false, error: 'invalid_json' }, 400);
  }

  if (new TextEncoder().encode(rawText).byteLength > MAX_PAYLOAD_BYTES) {
    return json({ ok: false, error: 'payload_too_large' }, 400);
  }

  let body;
  try {
    body = JSON.parse(rawText);
  } catch {
    return json({ ok: false, error: 'invalid_json' }, 400);
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return json({ ok: false, error: 'invalid_json' }, 400);
  }

  const kind = clampStr(body.kind, 24).toLowerCase() || (body.event ? 'event' : '');

  try {
    await ensureSchema(env.ROOMS);

    if (kind === 'event') {
      const validated = validateGameEventPayload(body);
      if (!validated.ok) {
        return json({ ok: false, error: validated.error }, 400);
      }

      const ev = validated.data;
      const id = crypto.randomUUID();
      const eventDate = new Date(now).toISOString().slice(0, 10);
      const country = getCountryCode(request);

      await env.ROOMS.prepare(
        'INSERT INTO game_telemetry_events (id, event_date, event_name, session_id, lang, gloss_lang, play_mode, country, referrer_domain, utm_source, utm_medium, utm_campaign, viewport_category, detail, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15)',
      )
        .bind(
          id,
          eventDate,
          ev.eventName,
          ev.sessionId,
          ev.lang,
          ev.glossLang,
          ev.playMode,
          country,
          ev.referrerDomain,
          ev.utmSource,
          ev.utmMedium,
          ev.utmCampaign,
          ev.viewportCategory,
          ev.detail,
          now,
        )
        .run();

      scheduleRetentionPrune(context, env.ROOMS, now);

      return json({ ok: true, id, kind: 'event', event: ev.eventName, createdAt: now }, 202);
    }

    if (kind === 'session') {
      const faculty = clampStr(body.faculty, 80);
      const mode = clampStr(body.mode, 32);
      if (!faculty || !mode) {
        return json({ ok: false, error: 'missing_faculty_or_mode' }, 400);
      }

      const id = clampStr(body.id, 64) || crypto.randomUUID();
      const anonCode = clampStr(body.anonCode, 24) || 'SV-0000';
      const campaignId = clampStr(body.campaignId, 80) || null;
      const score = Math.round(clampNum(body.score, 0, 1000000, 0));
      const durationSec = Math.round(clampNum(body.durationSec, 0, 3600, 0));
      const completed = body.completed === true || body.completed === 1 ? 1 : 0;

      const firstTryAccuracy =
        body.firstTryAccuracy !== undefined &&
        body.firstTryAccuracy !== null &&
        Number.isFinite(Number(body.firstTryAccuracy))
          ? Math.round(clampNum(body.firstTryAccuracy, 0, 100, 0) * 10) / 10
          : null;

      const retryAccuracy =
        body.retryAccuracy !== undefined &&
        body.retryAccuracy !== null &&
        Number.isFinite(Number(body.retryAccuracy))
          ? Math.round(clampNum(body.retryAccuracy, 0, 100, 0) * 10) / 10
          : null;

      const confidence =
        body.confidence !== undefined &&
        body.confidence !== null &&
        Number.isFinite(Number(body.confidence))
          ? Math.round(clampNum(body.confidence, 1, 5, 3))
          : null;

      const failedTrap = clampStr(body.failedTrap, 120) || null;

      await env.ROOMS.prepare(
        'INSERT INTO telemetry_sessions (id, anon_code, faculty, mode, campaign_id, score, first_try_accuracy, retry_accuracy, duration_sec, completed, confidence, failed_trap, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13) ON CONFLICT(id) DO UPDATE SET anon_code = ?2, faculty = ?3, mode = ?4, campaign_id = ?5, score = ?6, first_try_accuracy = COALESCE(?7, first_try_accuracy), retry_accuracy = COALESCE(?8, retry_accuracy), duration_sec = ?9, completed = ?10, confidence = COALESCE(?11, confidence), failed_trap = COALESCE(?12, failed_trap)',
      )
        .bind(
          id,
          anonCode,
          faculty,
          mode,
          campaignId,
          score,
          firstTryAccuracy,
          retryAccuracy,
          durationSec,
          completed,
          confidence,
          failedTrap,
          now,
        )
        .run();

      return json({ ok: true, id, kind: 'session', createdAt: now });
    }

    if (kind === 'feedback') {
      const faculty = clampStr(body.faculty, 80);
      if (!faculty) {
        return json({ ok: false, error: 'missing_faculty' }, 400);
      }

      const id = clampStr(body.id, 64) || crypto.randomUUID();
      const anonCode = clampStr(body.anonCode, 24) || 'SV-0000';
      const learnedNew = body.learnedNew === true || body.learnedNew === 1 ? 1 : 0;
      const comment = sanitizeComment(body.comment, 240);

      await env.ROOMS.prepare(
        'INSERT INTO student_feedback (id, anon_code, faculty, learned_new, comment, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6) ON CONFLICT(id) DO UPDATE SET anon_code = ?2, faculty = ?3, learned_new = ?4, comment = ?5',
      )
        .bind(id, anonCode, faculty, learnedNew, comment, now)
        .run();

      return json({ ok: true, id, kind: 'feedback', createdAt: now });
    }

    return json({ ok: false, error: 'invalid_kind' }, 400);
  } catch {
    return json({ ok: false, error: 'telemetry_write_failed' }, 500);
  }
}
