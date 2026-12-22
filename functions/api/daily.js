/**
 * Tò He Craft — Persistent Daily Craft Global Counter (/api/daily).
 *
 * Reuses existing `env.ROOMS` Cloudflare D1 binding with an isolated `daily_completions`
 * table (no 12-hour TTL).
 *
 * Security & Privacy Invariants:
 *  - ZERO free-text fields, ZERO raw IP addresses or PII stored in D1.
 *  - Per-device daily deduplication via SHA-256 hash of anonymous client token (`PRIMARY KEY (date_key, device_hash, mode)`).
 *  - Optional 2-letter country code derived strictly from Cloudflare request metadata (`request.cf.country`).
 *  - `GET /api/daily` performs ZERO D1 writes (not even DDL on cold start).
 *  - Per-IP rate limit (20 POST/min).
 */

const RATE_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = 20;
const DAY_MS = 86_400_000;

const VALID_LANGS = new Set(['en', 'kr', 'jp', 'fr', 'cn', 'ru', 'vi']);
const VALID_MODES = new Set(['craft', 'nuance']);
const ALLOWED_BODY_KEYS = new Set(['dateKey', 'deviceId', 'lang', 'mode']);
const DATE_KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DEVICE_ID_RE = /^[a-zA-Z0-9_-]{8,64}$/;

const ipBuckets = new Map();
const initializedDbs = new WeakSet();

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

function getClientIp(request) {
  const cfIp = request.headers.get('CF-Connecting-IP');
  if (cfIp) return cfIp.trim().slice(0, 64);
  const forwarded = request.headers.get('X-Forwarded-For');
  if (forwarded) return forwarded.split(',')[0].trim().slice(0, 64) || 'unknown';
  return 'unknown';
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
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

function extractCountryCode(request) {
  const raw =
    (request?.cf && typeof request.cf.country === 'string' ? request.cf.country : '') ||
    request?.headers?.get?.('CF-IPCountry') ||
    '';
  const code = raw.trim().toUpperCase();
  if (/^[A-Z]{2}$/.test(code) && code !== 'XX' && code !== 'T1') {
    return code;
  }
  return null;
}

function getUtcDateKey(nowMs = Date.now()) {
  return new Date(nowMs).toISOString().slice(0, 10);
}

function parseValidDateKeyMs(dateKey) {
  if (typeof dateKey !== 'string') return null;
  const match = DATE_KEY_RE.exec(dateKey.trim());
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const ms = Date.UTC(y, m - 1, d);
  const check = new Date(ms);
  if (
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() + 1 !== m ||
    check.getUTCDate() !== d
  ) {
    return null;
  }
  return ms;
}

async function hashDeviceToken(deviceId) {
  const encoded = new TextEncoder().encode(`tohe-daily-v1:${deviceId}`);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  const bytes = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < 16; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

/**
 * Pure strict validator for POST /api/daily.
 */
export function validateDailyPostBody(body, nowMs = Date.now()) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, status: 400, error: 'invalid_body' };
  }

  for (const key of Object.keys(body)) {
    if (!ALLOWED_BODY_KEYS.has(key)) {
      return { ok: false, status: 400, error: 'unexpected_body_key' };
    }
  }

  const dateKey = typeof body.dateKey === 'string' ? body.dateKey.trim() : getUtcDateKey(nowMs);
  const dateMs = parseValidDateKeyMs(dateKey);
  if (dateMs === null) {
    return { ok: false, status: 400, error: 'invalid_date_key' };
  }
  // Allow UTC and Vietnam (UTC+7) calendar dates within +/- 2 days of server time
  if (Math.abs(dateMs - nowMs) > 2 * DAY_MS) {
    return { ok: false, status: 400, error: 'date_out_of_range' };
  }

  if (typeof body.deviceId !== 'string' || !DEVICE_ID_RE.test(body.deviceId.trim())) {
    return { ok: false, status: 400, error: 'invalid_device_id' };
  }

  const lang = typeof body.lang === 'string' ? body.lang.trim().toLowerCase() : 'en';
  if (!VALID_LANGS.has(lang)) {
    return { ok: false, status: 400, error: 'invalid_lang' };
  }

  const mode = typeof body.mode === 'string' ? body.mode.trim().toLowerCase() : 'craft';
  if (!VALID_MODES.has(mode)) {
    return { ok: false, status: 400, error: 'invalid_mode' };
  }

  return {
    ok: true,
    dateKey,
    deviceId: body.deviceId.trim(),
    lang,
    mode,
  };
}

async function ensureSchema(db) {
  if (initializedDbs.has(db)) return;
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS daily_completions (date_key TEXT NOT NULL, device_hash TEXT NOT NULL, mode TEXT NOT NULL, lang TEXT NOT NULL, country TEXT, created_at INTEGER NOT NULL, PRIMARY KEY (date_key, device_hash, mode))',
    )
    .run();
  await db
    .prepare(
      'CREATE INDEX IF NOT EXISTS idx_daily_completions_date ON daily_completions(date_key, created_at DESC)',
    )
    .run();
  initializedDbs.add(db);
}

async function readDailySummary(db, dateKey) {
  const [todayRow, totalRow, langRes, countryRes] = await Promise.all([
    db
      .prepare('SELECT COUNT(*) AS cnt FROM daily_completions WHERE date_key = ?')
      .bind(dateKey)
      .first(),
    db.prepare('SELECT COUNT(*) AS cnt FROM daily_completions').first(),
    db
      .prepare(
        'SELECT lang, COUNT(*) AS cnt FROM daily_completions WHERE date_key = ? GROUP BY lang',
      )
      .bind(dateKey)
      .all(),
    db
      .prepare(
        'SELECT country, COUNT(*) AS cnt FROM daily_completions WHERE date_key = ? AND country IS NOT NULL GROUP BY country ORDER BY cnt DESC LIMIT 8',
      )
      .bind(dateKey)
      .all(),
  ]);

  const byLang = { en: 0, kr: 0, jp: 0, fr: 0, cn: 0, ru: 0, vi: 0 };
  for (const r of Array.isArray(langRes?.results) ? langRes.results : []) {
    const l = String(r.lang || '');
    if (l in byLang) byLang[l] = Number(r.cnt) || 0;
  }

  const byCountry = (Array.isArray(countryRes?.results) ? countryRes.results : [])
    .map((r) => ({
      country: String(r.country || ''),
      count: Number(r.cnt) || 0,
    }))
    .filter((r) => /^[A-Z]{2}$/.test(r.country) && r.count > 0);

  return {
    todayCount: Number(todayRow?.cnt) || 0,
    totalCount: Number(totalRow?.cnt) || 0,
    byLang,
    byCountry,
  };
}

/**
 * GET /api/daily?date=YYYY-MM-DD
 * Strictly read-only (ZERO D1 writes — not even DDL on cold start).
 */
export async function onRequestGet(context) {
  const { request, env } = context;
  if (!env?.ROOMS) return json({ ok: false, error: 'db_not_configured' }, 503);

  const now = Date.now();
  const url = new URL(request.url);
  const rawDate = (url.searchParams.get('date') || '').trim();
  const dateKey = rawDate || getUtcDateKey(now);
  if (parseValidDateKeyMs(dateKey) === null) {
    return json({ ok: false, error: 'invalid_date_key' }, 400);
  }

  try {
    const summary = await readDailySummary(env.ROOMS, dateKey);
    return json({
      ok: true,
      dateKey,
      ...summary,
      serverTime: now,
    });
  } catch (err) {
    const msg = String(err?.message || err || '');
    if (/no such table/i.test(msg)) {
      return json({
        ok: true,
        dateKey,
        todayCount: 0,
        totalCount: 0,
        byLang: { en: 0, kr: 0, jp: 0, fr: 0, cn: 0, ru: 0, vi: 0 },
        byCountry: [],
        serverTime: now,
      });
    }
    console.error('[api/daily] GET error:', err);
    return json({ ok: false, error: 'daily_read_failed' }, 500);
  }
}

/**
 * POST /api/daily
 * Body: { dateKey?: "YYYY-MM-DD", deviceId: string, lang: GameLangId, mode?: "craft" | "nuance" }
 */
export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env?.ROOMS) return json({ ok: false, error: 'db_not_configured' }, 503);

  const now = Date.now();
  const ip = getClientIp(request);
  const rate = checkRateLimit(ip, now);
  if (!rate.allowed) {
    return json(
      { ok: false, error: 'rate_limited', retryAfterSec: rate.retryAfterSec },
      429,
      { 'Retry-After': String(rate.retryAfterSec) },
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'invalid_json' }, 400);
  }

  const checked = validateDailyPostBody(body, now);
  if (!checked.ok) {
    return json({ ok: false, error: checked.error }, checked.status);
  }

  const country = extractCountryCode(request);

  try {
    await ensureSchema(env.ROOMS);
    const deviceHash = await hashDeviceToken(checked.deviceId);

    const insertResult = await env.ROOMS.prepare(
      'INSERT OR IGNORE INTO daily_completions (date_key, device_hash, mode, lang, country, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    )
      .bind(checked.dateKey, deviceHash, checked.mode, checked.lang, country, now)
      .run();

    const summary = await readDailySummary(env.ROOMS, checked.dateKey);

    return json({
      ok: true,
      dateKey: checked.dateKey,
      counted: (insertResult?.meta?.changes ?? 0) > 0,
      ...summary,
      serverTime: now,
    });
  } catch (err) {
    console.error('[api/daily] POST error:', err);
    return json({ ok: false, error: 'daily_write_failed' }, 500);
  }
}
