/**
 * Global Tò He Atelier — Atomic Append-Only Auditorium Stage Wall (/api/wall).
 *
 * Reuses existing `env.ROOMS` Cloudflare D1 binding with an isolated `wall_figurines`
 * table (leaves `functions/api/room.js` untouched).
 *
 * Security & Concurrency Invariants:
 *  - Strictly enum-only v1 FigurineDNA (`<= 400` UTF-8 bytes); ZERO arbitrary text fields.
 *  - Atomic append-only `INSERT OR IGNORE` per figurine row — zero lost updates or cross-wall overwrites under 50–200 concurrent phones.
 *  - `GET /api/wall?code=XXXXXX&since=0` performs ZERO D1 writes; capped at 60 newest figurines.
 *  - Per-IP rate limit (30 POST/min) + 12h automatic TTL cleanup on POST.
 */

const RATE_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = 30;
const WALL_TTL_MS = 12 * 60 * 60 * 1000;
const WALL_CAP = 60;
const MAX_DNA_V1_BYTES = 400;
const MAX_DNA_V2_BYTES = 2048;
const MAX_SCULPT_OPS = 32;
const MAX_GROOVES_3D = 16;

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
const VALID_LANGS = new Set(['en', 'kr', 'jp', 'fr', 'cn', 'ru']);
const VALID_TIERS = new Set(['blunt', 'friendly', 'respectful']);
const ALLOWED_DNA_V1_KEYS = new Set([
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
const ALLOWED_DNA_V2_KEYS = new Set([
  ...ALLOWED_DNA_V1_KEYS,
  'sculptOps',
  'grooves3d',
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

function normalizeCode(raw) {
  if (typeof raw !== 'string') return '';
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function sanitizeId(raw) {
  if (typeof raw === 'string') {
    const clean = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
    if (clean.length >= 6) return clean;
  }
  const rand = Math.random().toString(36).slice(2, 10);
  return `w_${Date.now().toString(36)}_${rand}`;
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
 * Pure strict validator exported for direct unit testing & runtime enforcement.
 * Accepts valid v1 (<= 400B) and v2 (<= 2048B) FigurineDNA payloads.
 * Rejects any free-text field, unknown key, unsupported version, out-of-range int, or oversized payload.
 */
export function validateWallPostBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, status: 400, error: 'invalid_body' };
  }

  const code = normalizeCode(body.code);
  if (code.length !== 6) {
    return { ok: false, status: 400, error: 'invalid_wall_code' };
  }

  let dnaObj = body.dna;
  if (typeof dnaObj === 'string') {
    if (utf8Bytes(dnaObj) > MAX_DNA_V2_BYTES) {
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

  const version = dnaObj.v;
  if (version !== 1 && version !== 2) {
    return { ok: false, status: 400, error: 'dna_bad_version' };
  }

  const allowedKeys = version === 2 ? ALLOWED_DNA_V2_KEYS : ALLOWED_DNA_V1_KEYS;
  const keys = Object.keys(dnaObj);
  if (keys.length !== allowedKeys.size) {
    return { ok: false, status: 400, error: 'dna_unexpected_keys' };
  }
  for (const k of keys) {
    if (!allowedKeys.has(k)) {
      return { ok: false, status: 400, error: 'dna_unknown_key' };
    }
  }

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
    v: version,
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

  if (version === 2) {
    if (!Array.isArray(dnaObj.sculptOps) || dnaObj.sculptOps.length > MAX_SCULPT_OPS) {
      return { ok: false, status: 400, error: 'dna_bad_sculpt_ops' };
    }
    const cleanSculptOps = [];
    for (const op of dnaObj.sculptOps) {
      if (!Array.isArray(op) || op.length !== 5) {
        return { ok: false, status: 400, error: 'dna_bad_sculpt_op_tuple' };
      }
      const [tool, az, el, radius, strength] = op;
      if (!Number.isInteger(tool) || tool < 0 || tool > 3) {
        return { ok: false, status: 400, error: 'dna_bad_sculpt_tool' };
      }
      if (
        !Number.isInteger(az) ||
        az < 0 ||
        az > 255 ||
        !Number.isInteger(el) ||
        el < 0 ||
        el > 255 ||
        !Number.isInteger(radius) ||
        radius < 0 ||
        radius > 255
      ) {
        return { ok: false, status: 400, error: 'dna_bad_sculpt_coord' };
      }
      if (!Number.isInteger(strength) || strength < -127 || strength > 127) {
        return { ok: false, status: 400, error: 'dna_bad_sculpt_strength' };
      }
      cleanSculptOps.push([tool, az, el, radius, strength]);
    }

    if (!Array.isArray(dnaObj.grooves3d) || dnaObj.grooves3d.length > MAX_GROOVES_3D) {
      return { ok: false, status: 400, error: 'dna_bad_grooves3d' };
    }
    const cleanGrooves3d = [];
    for (const stroke of dnaObj.grooves3d) {
      if (!Array.isArray(stroke) || stroke.length !== 4) {
        return { ok: false, status: 400, error: 'dna_bad_groove3d_tuple' };
      }
      for (const c of stroke) {
        if (!Number.isInteger(c) || c < 0 || c > 255) {
          return { ok: false, status: 400, error: 'dna_bad_groove3d_coord' };
        }
      }
      cleanGrooves3d.push([stroke[0], stroke[1], stroke[2], stroke[3]]);
    }

    cleanDna.sculptOps = cleanSculptOps;
    cleanDna.grooves3d = cleanGrooves3d;
  }

  const maxBytes = version === 2 ? MAX_DNA_V2_BYTES : MAX_DNA_V1_BYTES;
  const dnaJson = JSON.stringify(cleanDna);
  if (utf8Bytes(dnaJson) > maxBytes) {
    return { ok: false, status: 400, error: 'dna_too_large' };
  }

  return {
    ok: true,
    code,
    id: sanitizeId(body.id),
    dna: cleanDna,
    dnaJson,
  };
}

async function ensureSchema(db) {
  if (initializedDbs.has(db)) return;
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS wall_figurines (id TEXT PRIMARY KEY, wall_code TEXT NOT NULL, dna TEXT NOT NULL, lang TEXT NOT NULL, created_at INTEGER NOT NULL)',
    )
    .run();
  await db
    .prepare(
      'CREATE INDEX IF NOT EXISTS idx_wall_figurines_code_time ON wall_figurines(wall_code, created_at DESC)',
    )
    .run();
  initializedDbs.add(db);
}

/**
 * GET /api/wall?code=XXXXXX&since=0
 * Strictly read-only (ZERO D1 writes — not even DDL on cold start).
 * Uses `created_at >= effectiveSince` (client deduplicates by ID) so same-ms concurrent
 * submissions are never lost, while automatically hiding rows expired past the 12h TTL.
 */
export async function onRequestGet(context) {
  const { request, env } = context;
  if (!env?.ROOMS) return json({ ok: false, error: 'db_not_configured' }, 503);

  const url = new URL(request.url);
  const code = normalizeCode(url.searchParams.get('code') || '');
  if (code.length !== 6) {
    return json({ ok: false, error: 'invalid_wall_code' }, 400);
  }

  const now = Date.now();
  const rawSince = Number(url.searchParams.get('since') || '0');
  const since = Number.isFinite(rawSince) && rawSince > 0 ? Math.floor(rawSince) : 0;
  const ttlCutoff = now - WALL_TTL_MS;
  const effectiveSince = Math.max(since, ttlCutoff);

  try {
    const res = await env.ROOMS.prepare(
      'SELECT id, wall_code, dna, lang, created_at FROM wall_figurines WHERE wall_code = ? AND created_at >= ? ORDER BY created_at DESC LIMIT ?',
    )
      .bind(code, effectiveSince, WALL_CAP)
      .all();

    const rows = Array.isArray(res?.results) ? res.results : [];
    const entries = rows
      .map((row) => {
        try {
          const parsedDna = JSON.parse(row.dna);
          return {
            id: String(row.id),
            code: String(row.wall_code),
            dna: parsedDna,
            lang: String(row.lang),
            createdAt: Number(row.created_at) || 0,
          };
        } catch {
          return null;
        }
      })
      .filter(Boolean)
      .reverse();

    return json({
      ok: true,
      code,
      entries,
      serverTime: now,
    });
  } catch (err) {
    const msg = String(err?.message || err || '');
    // Cold D1 before the first POST has no table yet — return empty wall without performing DDL writes on GET.
    if (/no such table/i.test(msg)) {
      return json({
        ok: true,
        code,
        entries: [],
        serverTime: now,
      });
    }
    console.error('[api/wall] GET error:', err);
    return json({ ok: false, error: 'wall_read_failed' }, 500);
  }
}

/**
 * POST /api/wall
 * Body: { code: "XXXXXX", dna: FigurineDNA, id?: string }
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

  const checked = validateWallPostBody(body);
  if (!checked.ok) {
    return json({ ok: false, error: checked.error }, checked.status);
  }

  try {
    await ensureSchema(env.ROOMS);

    const insertResult = await env.ROOMS.prepare(
      'INSERT OR IGNORE INTO wall_figurines (id, wall_code, dna, lang, created_at) VALUES (?, ?, ?, ?, ?)',
    )
      .bind(checked.id, checked.code, checked.dnaJson, checked.dna.lang, now)
      .run();

    if (insertResult?.meta?.changes === 0) {
      return json({ ok: false, error: 'figurine_id_conflict' }, 409);
    }

    // Opportunistic 12h TTL prune scheduled via waitUntil so Cloudflare Workers never cancels it early
    const cutoff = now - WALL_TTL_MS;
    const prunePromise = env.ROOMS.prepare('DELETE FROM wall_figurines WHERE created_at < ?')
      .bind(cutoff)
      .run()
      .catch((pruneErr) => console.error('[api/wall] TTL prune error:', pruneErr));
    if (typeof context.waitUntil === 'function') {
      context.waitUntil(prunePromise);
    }

    return json({
      ok: true,
      id: checked.id,
      code: checked.code,
      lang: checked.dna.lang,
      createdAt: now,
    });
  } catch (err) {
    console.error('[api/wall] POST error:', err);
    return json({ ok: false, error: 'wall_write_failed' }, 500);
  }
}
