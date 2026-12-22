/**
 * Global Tò He Community Endpoint (/api/community).
 *
 * Reuses existing `env.ROOMS` Cloudflare D1 binding with two isolated tables:
 *  - `featured_figurines`: persistent featured gallery capped at newest 100 entries (no 12h expiry).
 *  - `daily_craft_counts`: per-date global Daily Craft completion counter.
 *
 * Security & Concurrency Invariants:
 *  - Strictly enum-only v1 FigurineDNA (`<= 400` UTF-8 bytes, all 7 languages including `vi`); ZERO free-text fields.
 *  - Server-derived `request.cf.country` ISO alpha-2 code (never client-supplied); ZERO PII or raw IPs stored in D1.
 *  - `GET /api/community?date=YYYY-MM-DD` performs ZERO D1 writes (not even DDL on cold start).
 *  - Atomic `INSERT OR IGNORE` for figurines and atomic `ON CONFLICT DO UPDATE` for daily counters.
 *  - Per-IP in-memory rate limit (30 POST/min).
 */

const RATE_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = 30;
const GALLERY_CAP = 100;
const MAX_DNA_BYTES = 400;
const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const COUNTRY_CODE_RE = /^[A-Z]{2}$/;

const VALID_BASES = new Set([
  'carp',
  'lotus',
  'dragon',
  'cat',
  'dragonfly',
  'rabbit',
  'phoenix',
  'buffalo',
  'teu',
  'monkey',
]);
const VALID_PIGMENTS = new Set(['rice', 'gac', 'hoe', 'cham', 'nhonoi']);
const VALID_FACES = new Set(['smile', 'wink', 'proud', 'awe']);
const VALID_ACCESSORIES = new Set([
  'none',
  'nonla',
  'sensu',
  'beret',
  'hanbok',
  'lantern',
  'ushanka',
]);
const VALID_LANGS = new Set(['en', 'kr', 'jp', 'fr', 'cn', 'ru', 'vi']);
const VALID_TIERS = new Set(['blunt', 'friendly', 'respectful']);
const ALLOWED_DNA_KEYS = new Set([
  'v',
  'baseId',
  'p1',
  'p2',
  'mix',
  'squash',
  'faceId',
  'accId',
  'grooves',
  'lang',
  'tier',
  'seed',
]);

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

function utf8Bytes(str) {
  return new TextEncoder().encode(str).length;
}

function utcDateKey(nowMs = Date.now()) {
  return new Date(nowMs).toISOString().slice(0, 10);
}

function sanitizeId(raw) {
  if (typeof raw === 'string') {
    const clean = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
    if (clean.length >= 6) return clean;
  }
  const rand = Math.random().toString(36).slice(2, 10);
  return `g_${Date.now().toString(36)}_${rand}`;
}

function extractCountry(request) {
  const raw = request?.cf?.country;
  if (typeof raw !== 'string') return '';
  const code = raw.trim().toUpperCase();
  if (!COUNTRY_CODE_RE.test(code) || code === 'XX' || code === 'T1') return '';
  return code;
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

function validateStrictDna(rawDna) {
  let dnaObj = rawDna;
  if (typeof dnaObj === 'string') {
    if (utf8Bytes(dnaObj) > MAX_DNA_BYTES) {
      return { ok: false, status: 400, error: 'dna_too_large' };
    }
    try {
      dnaObj = JSON.parse(dnaObj);
    } catch {
      return { ok: false, status: 400, error: 'dna_invalid_json' };
    }
  }

  if (!dnaObj || typeof dnaObj !== 'object' || Array.isArray(dnaObj)) {
    return { ok: false, status: 400, error: 'dna_missing' };
  }

  const keys = Object.keys(dnaObj);
  if (keys.length !== ALLOWED_DNA_KEYS.size) {
    return { ok: false, status: 400, error: 'dna_unexpected_keys' };
  }
  for (const k of keys) {
    if (!ALLOWED_DNA_KEYS.has(k)) {
      return { ok: false, status: 400, error: 'dna_unknown_key' };
    }
  }

  if (dnaObj.v !== 1) return { ok: false, status: 400, error: 'dna_bad_version' };
  if (!VALID_BASES.has(dnaObj.baseId)) return { ok: false, status: 400, error: 'dna_bad_base' };
  if (!VALID_PIGMENTS.has(dnaObj.p1) || !VALID_PIGMENTS.has(dnaObj.p2)) {
    return { ok: false, status: 400, error: 'dna_bad_pigment' };
  }
  if (!VALID_FACES.has(dnaObj.faceId)) return { ok: false, status: 400, error: 'dna_bad_face' };
  if (!VALID_ACCESSORIES.has(dnaObj.accId)) return { ok: false, status: 400, error: 'dna_bad_acc' };
  if (!VALID_LANGS.has(dnaObj.lang)) return { ok: false, status: 400, error: 'dna_bad_lang' };
  if (!VALID_TIERS.has(dnaObj.tier)) return { ok: false, status: 400, error: 'dna_bad_tier' };

  if (!Number.isInteger(dnaObj.mix) || dnaObj.mix < 0 || dnaObj.mix > 100) {
    return { ok: false, status: 400, error: 'dna_bad_mix' };
  }
  if (!Number.isInteger(dnaObj.squash) || dnaObj.squash < -30 || dnaObj.squash > 30) {
    return { ok: false, status: 400, error: 'dna_bad_squash' };
  }
  if (!Number.isInteger(dnaObj.seed) || dnaObj.seed < 0 || dnaObj.seed > 4294967295) {
    return { ok: false, status: 400, error: 'dna_bad_seed' };
  }

  if (!Array.isArray(dnaObj.grooves) || dnaObj.grooves.length > 6) {
    return { ok: false, status: 400, error: 'dna_bad_grooves' };
  }
  const cleanGrooves = [];
  for (const stroke of dnaObj.grooves) {
    if (!Array.isArray(stroke) || stroke.length !== 4) {
      return { ok: false, status: 400, error: 'dna_bad_groove_tuple' };
    }
    for (const c of stroke) {
      if (!Number.isInteger(c) || c < 0 || c > 255) {
        return { ok: false, status: 400, error: 'dna_bad_groove_coord' };
      }
    }
    cleanGrooves.push([stroke[0], stroke[1], stroke[2], stroke[3]]);
  }

  const cleanDna = {
    v: 1,
    baseId: dnaObj.baseId,
    p1: dnaObj.p1,
    p2: dnaObj.p2,
    mix: dnaObj.mix,
    squash: dnaObj.squash,
    faceId: dnaObj.faceId,
    accId: dnaObj.accId,
    grooves: cleanGrooves,
    lang: dnaObj.lang,
    tier: dnaObj.tier,
    seed: dnaObj.seed,
  };

  const dnaJson = JSON.stringify(cleanDna);
  if (utf8Bytes(dnaJson) > MAX_DNA_BYTES) {
    return { ok: false, status: 400, error: 'dna_too_large' };
  }

  return { ok: true, dna: cleanDna, dnaJson };
}

/**
 * Pure strict validator exported for direct unit testing & runtime enforcement.
 * Accepts only:
 *  - `{ action: 'daily_complete', dateKey?: 'YYYY-MM-DD' }`
 *  - `{ action: 'submit_figurine', dna: FigurineDNA, id?: string }`
 * Rejects any free-text field or unexpected keys.
 */
export function validateCommunityPostBody(body, nowMs = Date.now()) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, status: 400, error: 'invalid_body' };
  }

  const action = body.action;
  if (action === 'daily_complete') {
    const allowedKeys = new Set(['action', 'dateKey']);
    for (const k of Object.keys(body)) {
      if (!allowedKeys.has(k)) {
        return { ok: false, status: 400, error: 'unexpected_body_key' };
      }
    }
    const rawDate = body.dateKey;
    if (rawDate !== undefined) {
      if (typeof rawDate !== 'string' || !DATE_KEY_RE.test(rawDate.trim())) {
        return { ok: false, status: 400, error: 'invalid_date_key' };
      }
      return { ok: true, action: 'daily_complete', dateKey: rawDate.trim() };
    }
    return { ok: true, action: 'daily_complete', dateKey: utcDateKey(nowMs) };
  }

  if (action === 'submit_figurine') {
    const allowedKeys = new Set(['action', 'dna', 'id']);
    for (const k of Object.keys(body)) {
      if (!allowedKeys.has(k)) {
        return { ok: false, status: 400, error: 'unexpected_body_key' };
      }
    }
    const checkedDna = validateStrictDna(body.dna);
    if (!checkedDna.ok) return checkedDna;
    return {
      ok: true,
      action: 'submit_figurine',
      id: sanitizeId(body.id),
      dna: checkedDna.dna,
      dnaJson: checkedDna.dnaJson,
    };
  }

  return { ok: false, status: 400, error: 'invalid_action' };
}

async function ensureSchema(db) {
  if (initializedDbs.has(db)) return;
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS featured_figurines (id TEXT PRIMARY KEY, dna TEXT NOT NULL, lang TEXT NOT NULL, country TEXT NOT NULL DEFAULT \'\', created_at INTEGER NOT NULL)',
    )
    .run();
  await db
    .prepare(
      'CREATE INDEX IF NOT EXISTS idx_featured_figurines_time ON featured_figurines(created_at DESC)',
    )
    .run();
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS daily_craft_counts (date_key TEXT PRIMARY KEY, count INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL)',
    )
    .run();
  initializedDbs.add(db);
}

/**
 * GET /api/community?date=YYYY-MM-DD
 * Strictly read-only (ZERO D1 writes — not even DDL on cold start).
 * Returns today's global Daily Craft count + newest 100 persistent featured figurines (no 12h expiry).
 */
export async function onRequestGet(context) {
  const { request, env } = context;
  if (!env?.ROOMS) return json({ ok: false, error: 'db_not_configured' }, 503);

  const now = Date.now();
  const url = new URL(request.url);
  const rawDate = (url.searchParams.get('date') || '').trim();
  const dateKey = DATE_KEY_RE.test(rawDate) ? rawDate : utcDateKey(now);

  let dailyCount = 0;
  try {
    const countRow = await env.ROOMS.prepare(
      'SELECT count FROM daily_craft_counts WHERE date_key = ?',
    )
      .bind(dateKey)
      .first();
    if (countRow && typeof countRow.count === 'number' && Number.isFinite(countRow.count)) {
      dailyCount = Math.max(0, Math.floor(countRow.count));
    }
  } catch (err) {
    const msg = String(err?.message || err || '');
    if (!/no such table/i.test(msg)) {
      console.error('[api/community] GET daily count error:', err);
      return json({ ok: false, error: 'community_read_failed' }, 500);
    }
  }

  let entries = [];
  try {
    const res = await env.ROOMS.prepare(
      'SELECT id, dna, lang, country, created_at FROM featured_figurines ORDER BY created_at DESC LIMIT ?',
    )
      .bind(GALLERY_CAP)
      .all();

    const rows = Array.isArray(res?.results) ? res.results : [];
    entries = rows
      .map((row) => {
        try {
          const parsedDna = JSON.parse(row.dna);
          return {
            id: String(row.id),
            dna: parsedDna,
            lang: String(row.lang),
            country: typeof row.country === 'string' ? row.country : '',
            createdAt: Number(row.created_at) || 0,
          };
        } catch {
          return null;
        }
      })
      .filter(Boolean);
  } catch (err) {
    const msg = String(err?.message || err || '');
    if (!/no such table/i.test(msg)) {
      console.error('[api/community] GET gallery error:', err);
      return json({ ok: false, error: 'community_read_failed' }, 500);
    }
  }

  return json({
    ok: true,
    dateKey,
    dailyCount,
    entries,
    serverTime: now,
  });
}

/**
 * POST /api/community
 * Body:
 *  - { action: "daily_complete", dateKey?: "YYYY-MM-DD" }
 *  - { action: "submit_figurine", dna: FigurineDNA, id?: string }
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

  const checked = validateCommunityPostBody(body, now);
  if (!checked.ok) {
    return json({ ok: false, error: checked.error }, checked.status);
  }

  try {
    await ensureSchema(env.ROOMS);

    if (checked.action === 'daily_complete') {
      await env.ROOMS.prepare(
        'INSERT INTO daily_craft_counts (date_key, count, updated_at) VALUES (?, 1, ?) ON CONFLICT(date_key) DO UPDATE SET count = count + 1, updated_at = excluded.updated_at',
      )
        .bind(checked.dateKey, now)
        .run();

      const row = await env.ROOMS.prepare(
        'SELECT count FROM daily_craft_counts WHERE date_key = ?',
      )
        .bind(checked.dateKey)
        .first();
      const dailyCount =
        row && typeof row.count === 'number' && Number.isFinite(row.count)
          ? Math.max(1, Math.floor(row.count))
          : 1;

      return json({
        ok: true,
        action: 'daily_complete',
        dateKey: checked.dateKey,
        dailyCount,
      });
    }

    // action === 'submit_figurine'
    const country = extractCountry(request);
    const insertResult = await env.ROOMS.prepare(
      'INSERT OR IGNORE INTO featured_figurines (id, dna, lang, country, created_at) VALUES (?, ?, ?, ?, ?)',
    )
      .bind(checked.id, checked.dnaJson, checked.dna.lang, country, now)
      .run();

    if (insertResult?.meta?.changes === 0) {
      return json({ ok: false, error: 'figurine_id_conflict' }, 409);
    }

    // Keep persistent table bounded to newest 100 entries (no 12h expiry) via waitUntil.
    const trimPromise = env.ROOMS.prepare(
      'DELETE FROM featured_figurines WHERE id NOT IN (SELECT id FROM featured_figurines ORDER BY created_at DESC LIMIT ?)',
    )
      .bind(GALLERY_CAP)
      .run()
      .catch((trimErr) => console.error('[api/community] cap trim error:', trimErr));
    if (typeof context.waitUntil === 'function') {
      context.waitUntil(trimPromise);
    }

    return json({
      ok: true,
      action: 'submit_figurine',
      id: checked.id,
      dna: checked.dna,
      lang: checked.dna.lang,
      country,
      createdAt: now,
    });
  } catch (err) {
    console.error('[api/community] POST error:', err);
    return json({ ok: false, error: 'community_write_failed' }, 500);
  }
}
