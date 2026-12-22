/**
 * Shared Cloudflare D1 Schema, Strict Enum Validators, SHA-256 Client Hashing,
 * Server-Derived Country Resolution & Per-IP Rate Limiter for Global Plaza APIs.
 *
 * Security & Quota Invariants:
 *  - ZERO free-text fields anywhere (no usernames, comments, or custom titles).
 *  - Strictly enum-validated v1 FigurineDNA (`<= 400` UTF-8 bytes) across all 7 languages.
 *  - Client deduplication uses SHA-256 hashed opaque browser tokens (raw tokens never stored).
 *  - Country codes are derived exclusively from `request.cf.country` (never client body).
 *  - `ensurePlazaSchema` is ONLY invoked on `POST` routes — `GET` routes remain strictly read-only.
 */

export const MAX_DNA_BYTES = 400;
export const MAX_BODY_BYTES = 2048;
export const GALLERY_CAP = 36;
export const LEADERBOARD_CAP = 20;

export const VALID_BASES = new Set([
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
export const VALID_PIGMENTS = new Set(['rice', 'gac', 'hoe', 'cham', 'nhonoi']);
export const VALID_FACES = new Set(['smile', 'wink', 'proud', 'awe']);
export const VALID_ACCESSORIES = new Set([
  'none',
  'nonla',
  'sensu',
  'beret',
  'hanbok',
  'lantern',
  'ushanka',
]);
export const VALID_LANGS = new Set(['en', 'kr', 'jp', 'fr', 'cn', 'ru', 'vi']);
export const VALID_TIERS = new Set(['blunt', 'friendly', 'respectful']);
export const VALID_REACTIONS = new Set(['clap', 'heart', 'lantern', 'sparkle']);
export const VALID_SORTS = new Set(['newest', 'reactions']);
export const VALID_WEEKLY_THEMES = new Set([
  'lantern-dragon',
  'lotus-pond',
  'golden-carp',
  'moon-rabbit',
  'phoenix-dawn',
  'harvest-buffalo',
  'jester-festival',
  'monkey-legend',
]);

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

const REACTION_COLUMN_MAP = {
  clap: 'reaction_clap',
  heart: 'reaction_heart',
  lantern: 'reaction_lantern',
  sparkle: 'reaction_sparkle',
};

const initializedDbs = new WeakSet();
const rateBuckets = new Map();

export function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

export function utf8Bytes(str) {
  return new TextEncoder().encode(str).length;
}

export function getClientIp(request) {
  const cfIp = request.headers.get('CF-Connecting-IP');
  if (cfIp) return cfIp.trim().slice(0, 64);
  const forwarded = request.headers.get('X-Forwarded-For');
  if (forwarded) return forwarded.split(',')[0].trim().slice(0, 64) || 'unknown';
  return 'unknown';
}

/** Server-derived ISO 3166-1 alpha-2 country code from Cloudflare edge metadata. */
export function getClientCountry(request) {
  const raw = request?.cf?.country;
  if (typeof raw === 'string') {
    const clean = raw.trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(clean)) return clean;
  }
  return 'XX';
}

export function checkRateLimit(scope, ip, maxRequests, windowMs = 60_000, now = Date.now()) {
  if (rateBuckets.size > 1000) {
    for (const [k, entry] of rateBuckets.entries()) {
      if (now >= entry.resetAt) rateBuckets.delete(k);
    }
  }
  const key = `${scope}:${ip}`;
  const existing = rateBuckets.get(key);
  if (!existing || now >= existing.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export async function readBoundedJsonBody(request, maxBytes = MAX_BODY_BYTES) {
  let rawText;
  try {
    rawText = await request.text();
  } catch {
    return { ok: false, status: 400, error: 'invalid_body' };
  }
  if (utf8Bytes(rawText) > maxBytes) {
    return { ok: false, status: 400, error: 'payload_too_large' };
  }
  try {
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, status: 400, error: 'invalid_body' };
    }
    return { ok: true, body: parsed };
  } catch {
    return { ok: false, status: 400, error: 'invalid_json' };
  }
}

export function sanitizeEntityId(raw, prefix = 'plz') {
  if (typeof raw === 'string') {
    const clean = raw.trim();
    if (/^[a-zA-Z0-9_-]{6,48}$/.test(clean)) return clean;
  }
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function validateStrictId(raw) {
  if (typeof raw !== 'string') return null;
  const clean = raw.trim();
  return /^[a-zA-Z0-9_-]{6,48}$/.test(clean) ? clean : null;
}

export function validateClientToken(raw) {
  if (typeof raw !== 'string') return null;
  const clean = raw.trim();
  return /^[a-zA-Z0-9_-]{12,80}$/.test(clean) ? clean : null;
}

export async function hashClientToken(token) {
  const bytes = new TextEncoder().encode(`tohe-plaza-v1:${token}`);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  const arr = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < 16; i += 1) {
    hex += arr[i].toString(16).padStart(2, '0');
  }
  return hex;
}

export function validateDateKey(raw) {
  if (typeof raw !== 'string') return null;
  const clean = raw.trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(clean) ? clean : null;
}

export function validateWeekId(raw) {
  if (typeof raw !== 'string') return null;
  const clean = raw.trim();
  return /^\d{4}-W\d{2}$/.test(clean) ? clean : null;
}

export function getCurrentUtcWeekId(nowMs = Date.now()) {
  const DAY_MS = 86_400_000;
  const WEEK_MS = 7 * DAY_MS;
  const EPOCH = Date.UTC(2026, 0, 5);
  const weekIndex = Math.max(0, Math.floor((nowMs - EPOCH) / WEEK_MS));
  const startsAt = EPOCH + weekIndex * WEEK_MS;
  const thu = new Date(startsAt + 3 * DAY_MS);
  const year = thu.getUTCFullYear();
  const jan4 = Date.UTC(year, 0, 4);
  const jan4Dow = (new Date(jan4).getUTCDay() + 6) % 7;
  const week1Mon = jan4 - jan4Dow * DAY_MS;
  const weekNum = Math.floor((startsAt - week1Mon) / WEEK_MS) + 1;
  return `${year}-W${String(Math.max(1, Math.min(53, weekNum))).padStart(2, '0')}`;
}

export function validateFigurineDna(rawDna) {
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

export function reactionColumnName(reaction) {
  return REACTION_COLUMN_MAP[reaction] || null;
}

export function isNoSuchTableError(err) {
  return /no such table/i.test(String(err?.message || err || ''));
}

export async function ensurePlazaSchema(db) {
  if (initializedDbs.has(db)) return;
  const statements = [
    `CREATE TABLE IF NOT EXISTS plaza_figurines (
      id TEXT PRIMARY KEY,
      dna TEXT NOT NULL,
      lang TEXT NOT NULL,
      country TEXT NOT NULL DEFAULT 'XX',
      parent_id TEXT,
      weekly_theme_id TEXT,
      reaction_clap INTEGER NOT NULL DEFAULT 0,
      reaction_heart INTEGER NOT NULL DEFAULT 0,
      reaction_lantern INTEGER NOT NULL DEFAULT 0,
      reaction_sparkle INTEGER NOT NULL DEFAULT 0,
      total_reactions INTEGER NOT NULL DEFAULT 0,
      remix_count INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    )`,
    'CREATE INDEX IF NOT EXISTS idx_plaza_figurines_created ON plaza_figurines(created_at DESC)',
    'CREATE INDEX IF NOT EXISTS idx_plaza_figurines_reactions ON plaza_figurines(total_reactions DESC, created_at DESC)',
    'CREATE INDEX IF NOT EXISTS idx_plaza_figurines_lang ON plaza_figurines(lang, created_at DESC)',
    'CREATE INDEX IF NOT EXISTS idx_plaza_figurines_theme ON plaza_figurines(weekly_theme_id, total_reactions DESC)',
    `CREATE TABLE IF NOT EXISTS plaza_reactions (
      figurine_id TEXT NOT NULL,
      reaction TEXT NOT NULL,
      client_hash TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (figurine_id, reaction, client_hash)
    )`,
    'CREATE INDEX IF NOT EXISTS idx_plaza_reactions_client ON plaza_reactions(client_hash)',
    `CREATE TABLE IF NOT EXISTS plaza_daily_completions (
      date_key TEXT NOT NULL,
      client_hash TEXT NOT NULL,
      lang TEXT NOT NULL,
      country TEXT NOT NULL DEFAULT 'XX',
      created_at INTEGER NOT NULL,
      PRIMARY KEY (date_key, client_hash)
    )`,
    'CREATE INDEX IF NOT EXISTS idx_plaza_daily_date ON plaza_daily_completions(date_key)',
    `CREATE TABLE IF NOT EXISTS plaza_rush_scores (
      id TEXT PRIMARY KEY,
      week_id TEXT NOT NULL,
      client_hash TEXT NOT NULL,
      score INTEGER NOT NULL,
      served INTEGER NOT NULL DEFAULT 0,
      lang TEXT NOT NULL,
      country TEXT NOT NULL DEFAULT 'XX',
      mascot_id TEXT NOT NULL DEFAULT 'carp',
      created_at INTEGER NOT NULL
    )`,
    'CREATE INDEX IF NOT EXISTS idx_plaza_rush_week ON plaza_rush_scores(week_id, score DESC, created_at ASC)',
    'CREATE INDEX IF NOT EXISTS idx_plaza_rush_all ON plaza_rush_scores(score DESC, created_at ASC)',
  ];

  for (const sql of statements) {
    await db.prepare(sql).run();
  }
  initializedDbs.add(db);
}

export function formatFigurineRow(row) {
  try {
    const parsedDna = JSON.parse(row.dna);
    return {
      id: String(row.id),
      dna: parsedDna,
      lang: String(row.lang),
      country: String(row.country || 'XX'),
      parentId: row.parent_id ? String(row.parent_id) : null,
      weeklyThemeId: row.weekly_theme_id ? String(row.weekly_theme_id) : null,
      reactions: {
        clap: Number(row.reaction_clap) || 0,
        heart: Number(row.reaction_heart) || 0,
        lantern: Number(row.reaction_lantern) || 0,
        sparkle: Number(row.reaction_sparkle) || 0,
      },
      totalReactions: Number(row.total_reactions) || 0,
      remixCount: Number(row.remix_count) || 0,
      createdAt: Number(row.created_at) || 0,
    };
  } catch {
    return null;
  }
}

export function formatRushRow(row) {
  return {
    id: String(row.id),
    weekId: String(row.week_id),
    score: Number(row.score) || 0,
    served: Number(row.served) || 0,
    lang: String(row.lang),
    country: String(row.country || 'XX'),
    mascotId: String(row.mascot_id || 'carp'),
    createdAt: Number(row.created_at) || 0,
  };
}
