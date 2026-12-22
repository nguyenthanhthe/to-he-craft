/**
 * Tò He Craft — Persistent Global Plaza Gallery (/api/plaza).
 *
 * Reuses existing `env.ROOMS` Cloudflare D1 binding with an isolated `plaza_figurines`
 * table (no 12-hour TTL so creations persist across global sessions).
 *
 * Security & Concurrency Invariants:
 *  - Strictly enum-only v1 FigurineDNA (`<= 400` UTF-8 bytes); ZERO arbitrary text fields.
 *  - Supports all 7 game languages including Vietnamese (`'vi'`).
 *  - Optional 2-letter country code derived strictly from Cloudflare request metadata (`request.cf.country`).
 *  - Atomic append-only `INSERT OR IGNORE` per figurine row — 409 on duplicate ID.
 *  - `GET /api/plaza` performs ZERO D1 writes (not even DDL on cold start).
 *  - Per-IP rate limit (20 POST/min); zero raw IP addresses stored in D1.
 */

const RATE_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = 20;
const DEFAULT_LIMIT = 36;
const MAX_LIMIT = 60;
const MAX_DNA_BYTES = 400;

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
const ALLOWED_BODY_KEYS = new Set(['dna', 'id']);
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

function sanitizeId(raw) {
  if (typeof raw === 'string') {
    const clean = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
    if (clean.length >= 6) return clean;
  }
  const rand = Math.random().toString(36).slice(2, 10);
  return `gp_${Date.now().toString(36)}_${rand}`;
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

/**
 * Derive an optional ISO 3166-1 alpha-2 region code strictly from Cloudflare request metadata.
 * Never accepts user-supplied country text.
 */
export function extractCountryCode(request) {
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

/**
 * Strict validator for POST /api/plaza.
 * Rejects unknown body keys, free-text fields, bad enums, bad grooves, or >400B DNA payloads.
 */
export function validatePlazaPostBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, status: 400, error: 'invalid_body' };
  }

  for (const key of Object.keys(body)) {
    if (!ALLOWED_BODY_KEYS.has(key)) {
      return { ok: false, status: 400, error: 'unexpected_body_key' };
    }
  }

  let dnaObj = body.dna;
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

  return {
    ok: true,
    id: sanitizeId(body.id),
    dna: cleanDna,
    dnaJson,
  };
}

function emptyLangCounts() {
  return { en: 0, kr: 0, jp: 0, fr: 0, cn: 0, ru: 0, vi: 0 };
}

async function ensureSchema(db) {
  if (initializedDbs.has(db)) return;
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS plaza_figurines (id TEXT PRIMARY KEY, dna TEXT NOT NULL, lang TEXT NOT NULL, country TEXT, created_at INTEGER NOT NULL)',
    )
    .run();
  await db
    .prepare(
      'CREATE INDEX IF NOT EXISTS idx_plaza_figurines_time ON plaza_figurines(created_at DESC)',
    )
    .run();
  await db
    .prepare(
      'CREATE INDEX IF NOT EXISTS idx_plaza_figurines_lang_time ON plaza_figurines(lang, created_at DESC)',
    )
    .run();
  initializedDbs.add(db);
}

/**
 * GET /api/plaza?lang=all|en|kr|jp|fr|cn|ru|vi&limit=36
 * Strictly read-only (ZERO D1 writes — not even DDL on cold start).
 */
export async function onRequestGet(context) {
  const { request, env } = context;
  if (!env?.ROOMS) return json({ ok: false, error: 'db_not_configured' }, 503);

  const url = new URL(request.url);
  const rawLang = (url.searchParams.get('lang') || 'all').trim().toLowerCase();
  const langFilter = rawLang === 'all' || rawLang === '' ? null : rawLang;
  if (langFilter && !VALID_LANGS.has(langFilter)) {
    return json({ ok: false, error: 'invalid_lang_filter' }, 400);
  }

  const rawLimit = Number(url.searchParams.get('limit') || DEFAULT_LIMIT);
  const limit = Number.isFinite(rawLimit)
    ? Math.max(1, Math.min(MAX_LIMIT, Math.floor(rawLimit)))
    : DEFAULT_LIMIT;
  const now = Date.now();

  try {
    const entriesQuery = langFilter
      ? env.ROOMS.prepare(
          'SELECT id, dna, lang, country, created_at FROM plaza_figurines WHERE lang = ? ORDER BY created_at DESC LIMIT ?',
        ).bind(langFilter, limit)
      : env.ROOMS.prepare(
          'SELECT id, dna, lang, country, created_at FROM plaza_figurines ORDER BY created_at DESC LIMIT ?',
        ).bind(limit);

    const [entriesRes, countsRes] = await Promise.all([
      entriesQuery.all(),
      env.ROOMS.prepare(
        'SELECT lang, COUNT(*) AS cnt FROM plaza_figurines GROUP BY lang',
      ).all(),
    ]);

    const rows = Array.isArray(entriesRes?.results) ? entriesRes.results : [];
    const entries = rows
      .map((row) => {
        try {
          const parsedDna = JSON.parse(row.dna);
          return {
            id: String(row.id),
            dna: parsedDna,
            lang: String(row.lang),
            country: typeof row.country === 'string' && row.country.length === 2 ? row.country : null,
            createdAt: Number(row.created_at) || 0,
          };
        } catch {
          return null;
        }
      })
      .filter(Boolean);

    const langCounts = emptyLangCounts();
    let totalCount = 0;
    const countRows = Array.isArray(countsRes?.results) ? countsRes.results : [];
    for (const r of countRows) {
      const l = String(r.lang || '');
      const c = Number(r.cnt) || 0;
      if (l in langCounts) {
        langCounts[l] = c;
      }
      totalCount += c;
    }

    return json({
      ok: true,
      entries,
      totalCount,
      langCounts,
      serverTime: now,
    });
  } catch (err) {
    const msg = String(err?.message || err || '');
    if (/no such table/i.test(msg)) {
      return json({
        ok: true,
        entries: [],
        totalCount: 0,
        langCounts: emptyLangCounts(),
        serverTime: now,
      });
    }
    console.error('[api/plaza] GET error:', err);
    return json({ ok: false, error: 'plaza_read_failed' }, 500);
  }
}

/**
 * POST /api/plaza
 * Body: { dna: FigurineDNA, id?: string }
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

  const checked = validatePlazaPostBody(body);
  if (!checked.ok) {
    return json({ ok: false, error: checked.error }, checked.status);
  }

  const country = extractCountryCode(request);

  try {
    await ensureSchema(env.ROOMS);

    const insertResult = await env.ROOMS.prepare(
      'INSERT OR IGNORE INTO plaza_figurines (id, dna, lang, country, created_at) VALUES (?, ?, ?, ?, ?)',
    )
      .bind(checked.id, checked.dnaJson, checked.dna.lang, country, now)
      .run();

    if (insertResult?.meta?.changes === 0) {
      return json({ ok: false, error: 'figurine_id_conflict' }, 409);
    }

    return json({
      ok: true,
      id: checked.id,
      lang: checked.dna.lang,
      country,
      createdAt: now,
    });
  } catch (err) {
    console.error('[api/plaza] POST error:', err);
    return json({ ok: false, error: 'plaza_write_failed' }, 500);
  }
}
