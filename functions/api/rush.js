/**
 * Tò He Craft — Persistent 60s Rush Global Leaderboards (/api/rush).
 *
 * Reuses existing `env.ROOMS` Cloudflare D1 binding with an isolated `rush_scores`
 * table (no 12-hour TTL).
 *
 * Security & Integrity Invariants:
 *  - ZERO free-text fields (no usernames, captions, or bios) and ZERO raw IP/PII stored in D1.
 *  - Bounded score sanity checks (`1 <= score <= 50000`, `0 <= ordersServed <= 40`, per-order cap `<= 1800`).
 *  - Optional 2-letter country code derived strictly from Cloudflare request metadata (`request.cf.country`).
 *  - Atomic append-only `INSERT OR IGNORE` per score row.
 *  - `GET /api/rush` performs ZERO D1 writes (not even DDL on cold start).
 *  - Per-IP rate limit (15 POST/min).
 */

const RATE_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = 15;
const DAY_MS = 86_400_000;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

export const MAX_RUSH_SCORE = 50000;
export const MAX_RUSH_ORDERS = 40;
export const MAX_POINTS_PER_ORDER = 1800;

const VALID_LANGS = new Set(['en', 'kr', 'jp', 'fr', 'cn', 'ru', 'vi']);
const ALLOWED_BODY_KEYS = new Set(['score', 'ordersServed', 'lang', 'dateKey', 'id']);
const DATE_KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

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

function sanitizeId(raw) {
  if (typeof raw === 'string') {
    const clean = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
    if (clean.length >= 6) return clean;
  }
  const rand = Math.random().toString(36).slice(2, 10);
  return `rs_${Date.now().toString(36)}_${rand}`;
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

/**
 * Pure strict validator for POST /api/rush.
 * Enforces bounded plausible score limits and rejects free-text / unknown keys.
 */
export function validateRushPostBody(body, nowMs = Date.now()) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, status: 400, error: 'invalid_body' };
  }

  for (const key of Object.keys(body)) {
    if (!ALLOWED_BODY_KEYS.has(key)) {
      return { ok: false, status: 400, error: 'unexpected_body_key' };
    }
  }

  if (!Number.isInteger(body.score) || body.score < 1 || body.score > MAX_RUSH_SCORE) {
    return { ok: false, status: 400, error: 'invalid_rush_score' };
  }

  let ordersServed = 0;
  if (body.ordersServed !== undefined) {
    if (
      !Number.isInteger(body.ordersServed) ||
      body.ordersServed < 0 ||
      body.ordersServed > MAX_RUSH_ORDERS
    ) {
      return { ok: false, status: 400, error: 'invalid_orders_served' };
    }
    ordersServed = body.ordersServed;
    if (ordersServed > 0 && body.score > ordersServed * MAX_POINTS_PER_ORDER) {
      return { ok: false, status: 400, error: 'score_exceeds_orders_cap' };
    }
  }

  const lang = typeof body.lang === 'string' ? body.lang.trim().toLowerCase() : 'en';
  if (!VALID_LANGS.has(lang)) {
    return { ok: false, status: 400, error: 'invalid_lang' };
  }

  const dateKey = typeof body.dateKey === 'string' ? body.dateKey.trim() : getUtcDateKey(nowMs);
  const dateMs = parseValidDateKeyMs(dateKey);
  if (dateMs === null) {
    return { ok: false, status: 400, error: 'invalid_date_key' };
  }
  if (Math.abs(dateMs - nowMs) > 2 * DAY_MS) {
    return { ok: false, status: 400, error: 'date_out_of_range' };
  }

  return {
    ok: true,
    id: sanitizeId(body.id),
    score: body.score,
    ordersServed,
    lang,
    dateKey,
  };
}

async function ensureSchema(db) {
  if (initializedDbs.has(db)) return;
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS rush_scores (id TEXT PRIMARY KEY, date_key TEXT NOT NULL, score INTEGER NOT NULL, orders_served INTEGER NOT NULL, lang TEXT NOT NULL, country TEXT, created_at INTEGER NOT NULL)',
    )
    .run();
  await db
    .prepare(
      'CREATE INDEX IF NOT EXISTS idx_rush_scores_daily ON rush_scores(date_key, score DESC, created_at ASC)',
    )
    .run();
  await db
    .prepare(
      'CREATE INDEX IF NOT EXISTS idx_rush_scores_alltime ON rush_scores(score DESC, created_at ASC)',
    )
    .run();
  initializedDbs.add(db);
}

function mapRushRow(row) {
  return {
    id: String(row.id),
    score: Number(row.score) || 0,
    ordersServed: Number(row.orders_served) || 0,
    lang: String(row.lang),
    country: typeof row.country === 'string' && row.country.length === 2 ? row.country : null,
    dateKey: String(row.date_key),
    createdAt: Number(row.created_at) || 0,
  };
}

/**
 * GET /api/rush?date=YYYY-MM-DD&lang=all|en|...&limit=20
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

  const rawLang = (url.searchParams.get('lang') || 'all').trim().toLowerCase();
  const langFilter = rawLang === 'all' || rawLang === '' ? null : rawLang;
  if (langFilter && !VALID_LANGS.has(langFilter)) {
    return json({ ok: false, error: 'invalid_lang_filter' }, 400);
  }

  const rawLimit = Number(url.searchParams.get('limit') || DEFAULT_LIMIT);
  const limit = Number.isFinite(rawLimit)
    ? Math.max(1, Math.min(MAX_LIMIT, Math.floor(rawLimit)))
    : DEFAULT_LIMIT;

  try {
    const dailyStmt = langFilter
      ? env.ROOMS.prepare(
          'SELECT id, date_key, score, orders_served, lang, country, created_at FROM rush_scores WHERE date_key = ? AND lang = ? ORDER BY score DESC, created_at ASC LIMIT ?',
        ).bind(dateKey, langFilter, limit)
      : env.ROOMS.prepare(
          'SELECT id, date_key, score, orders_served, lang, country, created_at FROM rush_scores WHERE date_key = ? ORDER BY score DESC, created_at ASC LIMIT ?',
        ).bind(dateKey, limit);

    const allTimeStmt = langFilter
      ? env.ROOMS.prepare(
          'SELECT id, date_key, score, orders_served, lang, country, created_at FROM rush_scores WHERE lang = ? ORDER BY score DESC, created_at ASC LIMIT ?',
        ).bind(langFilter, limit)
      : env.ROOMS.prepare(
          'SELECT id, date_key, score, orders_served, lang, country, created_at FROM rush_scores ORDER BY score DESC, created_at ASC LIMIT ?',
        ).bind(limit);

    const [dailyRes, allTimeRes] = await Promise.all([dailyStmt.all(), allTimeStmt.all()]);

    return json({
      ok: true,
      dateKey,
      daily: (Array.isArray(dailyRes?.results) ? dailyRes.results : []).map(mapRushRow),
      allTime: (Array.isArray(allTimeRes?.results) ? allTimeRes.results : []).map(mapRushRow),
      serverTime: now,
    });
  } catch (err) {
    const msg = String(err?.message || err || '');
    if (/no such table/i.test(msg)) {
      return json({
        ok: true,
        dateKey,
        daily: [],
        allTime: [],
        serverTime: now,
      });
    }
    console.error('[api/rush] GET error:', err);
    return json({ ok: false, error: 'rush_read_failed' }, 500);
  }
}

/**
 * POST /api/rush
 * Body: { score: number, ordersServed?: number, lang: GameLangId, dateKey?: "YYYY-MM-DD", id?: string }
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

  const checked = validateRushPostBody(body, now);
  if (!checked.ok) {
    return json({ ok: false, error: checked.error }, checked.status);
  }

  const country = extractCountryCode(request);

  try {
    await ensureSchema(env.ROOMS);

    const insertResult = await env.ROOMS.prepare(
      'INSERT OR IGNORE INTO rush_scores (id, date_key, score, orders_served, lang, country, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    )
      .bind(
        checked.id,
        checked.dateKey,
        checked.score,
        checked.ordersServed,
        checked.lang,
        country,
        now,
      )
      .run();

    if (insertResult?.meta?.changes === 0) {
      return json({ ok: false, error: 'score_id_conflict' }, 409);
    }

    return json({
      ok: true,
      id: checked.id,
      score: checked.score,
      ordersServed: checked.ordersServed,
      lang: checked.lang,
      country,
      dateKey: checked.dateKey,
      createdAt: now,
    });
  } catch (err) {
    console.error('[api/rush] POST error:', err);
    return json({ ok: false, error: 'rush_write_failed' }, 500);
  }
}
