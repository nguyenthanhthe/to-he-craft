/**
 * Global Tò He Atelier — Atomic Append-Only Auditorium Stage Wall (/api/wall).
 *
 * Reuses existing `env.ROOMS` Cloudflare D1 binding with an isolated `wall_figurines`
 * table (leaves `functions/api/room.js` untouched) and pairs with Cloudflare R2
 * (`env.WALL_DELTAS`) for compressed v2 figurine vertex displacement deltas.
 *
 * Security & Concurrency Invariants:
 *  - Strictly enum-only v1/v2 FigurineDNA (`<= 400` UTF-8 bytes); ZERO arbitrary text fields.
 *  - Binary vertex deltas validate magic bytes (`THD2`), compressed size (`<= 64 KB`),
 *    uncompressed size (`<= 512 KB`, exact `vertexCount * 6`), numeric bounds, bounded
 *    streaming decompression, and SHA-256 `deltaHash` match before writing to R2.
 *  - Atomic append-only `INSERT OR IGNORE` per figurine row — zero lost updates or cross-wall overwrites under 50–200 concurrent phones.
 *  - `GET /api/wall?code=XXXXXX&since=0` and `GET /api/wall?code=XXXXXX&delta=<hash>` perform ZERO D1 writes.
 *  - Per-IP rate limit (30 POST/min) + 12h automatic D1 & R2 TTL cleanup on POST.
 */

const RATE_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = 30;
const WALL_TTL_MS = 12 * 60 * 60 * 1000;
const WALL_CAP = 60;
const MAX_DNA_BYTES = 400;
const MAX_MESH_TOPOLOGY_VERSION = 65535;
const DELTA_HASH_REGEX = /^[a-f0-9]{16,64}$/;

// THD2 binary vertex delta wire format constants (must match src/atelier/engine/vertexDeltaCodec.ts)
const VERTEX_DELTA_MAGIC = [0x54, 0x48, 0x44, 0x32]; // "THD2"
const VERTEX_DELTA_HEADER_BYTES = 20;
const VERTEX_DELTA_CODEC_VERSION = 1;
const MAX_COMPRESSED_DELTA_BYTES = 64 * 1024; // 64 KB
const MAX_UNCOMPRESSED_DELTA_BYTES = 512 * 1024; // 512 KB
const MAX_DELTA_VERTEX_COUNT = 65535;
const MAX_DELTA_DISPLACEMENT = 2.0;
const FLAG_TO_ALGO = {
  1: 'deflate',
  2: 'gzip',
};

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
const ALLOWED_V1_DNA_KEYS = new Set([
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
const ALLOWED_V2_DNA_KEYS = new Set([
  ...ALLOWED_V1_DNA_KEYS,
  'meshTopologyVersion',
  'deltaHash',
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

function buildDeltaR2Key(code, deltaHash) {
  return `wall/${code}/${deltaHash}.thd2`;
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

function decodeBase64Strict(b64) {
  if (typeof b64 !== 'string' || b64.length === 0) {
    return { ok: false, error: 'delta_invalid_base64' };
  }
  const maxB64Len = Math.ceil(MAX_COMPRESSED_DELTA_BYTES / 3) * 4 + 4;
  if (b64.length > maxB64Len) {
    return { ok: false, error: 'delta_too_large' };
  }
  try {
    const binary = atob(b64);
    if (binary.length > MAX_COMPRESSED_DELTA_BYTES) {
      return { ok: false, error: 'delta_too_large' };
    }
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return { ok: true, bytes };
  } catch {
    return { ok: false, error: 'delta_invalid_base64' };
  }
}

async function sha256Hex(bytes) {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const digest = await crypto.subtle.digest('SHA-256', copy.buffer);
  const view = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < view.length; i += 1) {
    hex += view[i].toString(16).padStart(2, '0');
  }
  return hex;
}

async function decompressBounded(compressed, algorithm, maxBytes) {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('decompression_stream_unavailable');
  }
  const ds = new DecompressionStream(algorithm);
  const writer = ds.writable.getWriter();
  const writePromise = writer
    .write(compressed)
    .then(() => writer.close())
    .catch(() => {});

  const reader = ds.readable.getReader();
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > maxBytes) {
          await reader.cancel();
          throw new Error('delta_uncompressed_too_large');
        }
      }
    }
    await writePromise;
  } catch (err) {
    await reader.cancel().catch(() => {});
    throw err;
  }
  return total;
}

/**
 * Strictly validate a compressed THD2 vertex displacement binary before writing to R2.
 * Checks magic bytes, compressed & uncompressed size bounds, topology version, numeric
 * quantization scale bounds, bounded streaming decompression, and SHA-256 hash match.
 */
export async function validateVertexDeltaBinary(
  bytes,
  expectedTopologyVersion,
  expectedDeltaHash,
) {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength < VERTEX_DELTA_HEADER_BYTES) {
    return { ok: false, status: 400, error: 'delta_too_short' };
  }
  if (bytes.byteLength > MAX_COMPRESSED_DELTA_BYTES) {
    return { ok: false, status: 400, error: 'delta_too_large' };
  }
  if (
    bytes[0] !== VERTEX_DELTA_MAGIC[0] ||
    bytes[1] !== VERTEX_DELTA_MAGIC[1] ||
    bytes[2] !== VERTEX_DELTA_MAGIC[2] ||
    bytes[3] !== VERTEX_DELTA_MAGIC[3]
  ) {
    return { ok: false, status: 400, error: 'delta_bad_magic' };
  }
  if (bytes[4] !== VERTEX_DELTA_CODEC_VERSION) {
    return { ok: false, status: 400, error: 'delta_bad_version' };
  }
  const algorithm = FLAG_TO_ALGO[bytes[5]];
  if (!algorithm) {
    return { ok: false, status: 400, error: 'delta_bad_compression' };
  }

  const header = new DataView(bytes.buffer, bytes.byteOffset, VERTEX_DELTA_HEADER_BYTES);
  const meshTopologyVersion = header.getUint16(6, true);
  const vertexCount = header.getUint32(8, true);
  const uncompressedByteLength = header.getUint32(12, true);
  const quantScale = header.getFloat32(16, true);

  if (meshTopologyVersion < 1 || meshTopologyVersion > MAX_MESH_TOPOLOGY_VERSION) {
    return { ok: false, status: 400, error: 'delta_bad_topology_version' };
  }
  if (
    expectedTopologyVersion !== undefined &&
    meshTopologyVersion !== expectedTopologyVersion
  ) {
    return { ok: false, status: 400, error: 'delta_topology_mismatch' };
  }
  if (vertexCount < 1 || vertexCount > MAX_DELTA_VERTEX_COUNT) {
    return { ok: false, status: 400, error: 'delta_bad_vertex_count' };
  }
  if (
    uncompressedByteLength !== vertexCount * 3 * 2 ||
    uncompressedByteLength > MAX_UNCOMPRESSED_DELTA_BYTES
  ) {
    return { ok: false, status: 400, error: 'delta_bad_uncompressed_size' };
  }
  if (!Number.isFinite(quantScale) || quantScale <= 0 || quantScale > MAX_DELTA_DISPLACEMENT) {
    return { ok: false, status: 400, error: 'delta_bad_quant_scale' };
  }

  const payload = bytes.subarray(VERTEX_DELTA_HEADER_BYTES);
  if (payload.byteLength === 0) {
    return { ok: false, status: 400, error: 'delta_empty_payload' };
  }

  let actualUncompressedBytes = 0;
  try {
    actualUncompressedBytes = await decompressBounded(
      payload,
      algorithm,
      uncompressedByteLength,
    );
  } catch (err) {
    const code = err?.message === 'delta_uncompressed_too_large'
      ? 'delta_uncompressed_too_large'
      : 'delta_decompress_failed';
    return { ok: false, status: 400, error: code };
  }

  if (actualUncompressedBytes !== uncompressedByteLength) {
    return { ok: false, status: 400, error: 'delta_uncompressed_size_mismatch' };
  }

  const actualHash = await sha256Hex(bytes);
  if (expectedDeltaHash && actualHash !== expectedDeltaHash) {
    return { ok: false, status: 400, error: 'delta_hash_mismatch' };
  }

  return {
    ok: true,
    meshTopologyVersion,
    vertexCount,
    uncompressedByteLength,
    quantScale,
    algorithm,
    deltaHash: actualHash,
  };
}

/**
 * Pure strict validator exported for direct unit testing & runtime enforcement.
 * Accepts valid v1 and v2 FigurineDNA; rejects any free-text field, unknown key,
 * unsupported version, bad groove, invalid deltaHash, or > 400B payload.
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

  const version = dnaObj.v;
  if (version !== 1 && version !== 2) {
    return { ok: false, status: 400, error: 'dna_bad_version' };
  }

  const keys = Object.keys(dnaObj);
  if (version === 1) {
    if (keys.length !== ALLOWED_V1_DNA_KEYS.size) {
      return { ok: false, status: 400, error: 'dna_unexpected_keys' };
    }
    for (const k of keys) {
      if (!ALLOWED_V1_DNA_KEYS.has(k)) {
        return { ok: false, status: 400, error: 'dna_unknown_key' };
      }
    }
  } else {
    const hasDeltaHash = Object.prototype.hasOwnProperty.call(dnaObj, 'deltaHash') && dnaObj.deltaHash !== undefined;
    const expectedKeyCount = hasDeltaHash
      ? ALLOWED_V2_DNA_KEYS.size
      : ALLOWED_V2_DNA_KEYS.size - 1;
    if (keys.length !== expectedKeyCount) {
      return { ok: false, status: 400, error: 'dna_unexpected_keys' };
    }
    for (const k of keys) {
      if (!ALLOWED_V2_DNA_KEYS.has(k)) {
        return { ok: false, status: 400, error: 'dna_unknown_key' };
      }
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

  let cleanDna;
  if (version === 2) {
    if (
      !Number.isInteger(dnaObj.meshTopologyVersion) ||
      dnaObj.meshTopologyVersion < 1 ||
      dnaObj.meshTopologyVersion > MAX_MESH_TOPOLOGY_VERSION
    ) {
      return { ok: false, status: 400, error: 'dna_bad_topology_version' };
    }
    if (dnaObj.deltaHash !== undefined) {
      if (typeof dnaObj.deltaHash !== 'string' || !DELTA_HASH_REGEX.test(dnaObj.deltaHash)) {
        return { ok: false, status: 400, error: 'dna_bad_delta_hash' };
      }
    }
    cleanDna = {
      v: 2,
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
      meshTopologyVersion: dnaObj.meshTopologyVersion,
      ...(dnaObj.deltaHash !== undefined ? { deltaHash: dnaObj.deltaHash } : {}),
    };
  } else {
    cleanDna = {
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
  }

  const dnaJson = JSON.stringify(cleanDna);
  if (utf8Bytes(dnaJson) > MAX_DNA_BYTES) {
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
 * GET /api/wall?code=XXXXXX&delta=<deltaHash>
 *
 * Strictly read-only on D1 (ZERO D1 writes — not even DDL on cold start).
 * When `delta` is supplied, streams the compressed THD2 vertex delta from R2 (`env.WALL_DELTAS`)
 * enforcing the same 12-hour TTL window.
 */
export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const code = normalizeCode(url.searchParams.get('code') || '');
  const deltaHashParam = url.searchParams.get('delta');

  if (deltaHashParam !== null) {
    if (code.length !== 6) {
      return json({ ok: false, error: 'invalid_wall_code' }, 400);
    }
    if (!DELTA_HASH_REGEX.test(deltaHashParam)) {
      return json({ ok: false, error: 'invalid_delta_hash' }, 400);
    }
    if (!env?.WALL_DELTAS) {
      return json({ ok: false, error: 'r2_not_configured' }, 503);
    }
    const r2Key = buildDeltaR2Key(code, deltaHashParam);
    try {
      const obj = await env.WALL_DELTAS.get(r2Key);
      if (!obj) {
        return json({ ok: false, error: 'delta_not_found' }, 404);
      }
      const expiresAt = Number(obj.customMetadata?.expiresAt || 0);
      if (expiresAt > 0 && Date.now() > expiresAt) {
        if (typeof env.WALL_DELTAS.delete === 'function') {
          const delPromise = Promise.resolve(env.WALL_DELTAS.delete(r2Key)).catch(() => {});
          if (typeof context.waitUntil === 'function') {
            context.waitUntil(delPromise);
          }
        }
        return json({ ok: false, error: 'delta_expired' }, 404);
      }
      const body = obj.body ?? (typeof obj.arrayBuffer === 'function' ? await obj.arrayBuffer() : null);
      if (!body) {
        return json({ ok: false, error: 'delta_not_found' }, 404);
      }
      return new Response(body, {
        status: 200,
        headers: {
          'Content-Type': 'application/octet-stream',
          'Cache-Control': 'public, max-age=3600, immutable',
          'X-Delta-Hash': deltaHashParam,
        },
      });
    } catch (err) {
      console.error('[api/wall] R2 GET error:', err);
      return json({ ok: false, error: 'delta_read_failed' }, 500);
    }
  }

  if (!env?.ROOMS) return json({ ok: false, error: 'db_not_configured' }, 503);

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

async function parsePostRequestPayload(request) {
  const contentType = (request.headers.get('Content-Type') || '').toLowerCase();
  if (contentType.includes('multipart/form-data')) {
    let formData;
    try {
      formData = await request.formData();
    } catch {
      return { ok: false, status: 400, error: 'invalid_multipart' };
    }
    const code = formData.get('code');
    const id = formData.get('id');
    const dna = formData.get('dna');
    const deltaField = formData.get('delta');
    let deltaBytes = null;
    if (deltaField !== null && deltaField !== undefined) {
      if (typeof deltaField === 'string') {
        const dec = decodeBase64Strict(deltaField);
        if (!dec.ok) return { ok: false, status: 400, error: dec.error };
        deltaBytes = dec.bytes;
      } else if (typeof deltaField.arrayBuffer === 'function') {
        if (typeof deltaField.size === 'number' && deltaField.size > MAX_COMPRESSED_DELTA_BYTES) {
          return { ok: false, status: 400, error: 'delta_too_large' };
        }
        const buf = await deltaField.arrayBuffer();
        deltaBytes = new Uint8Array(buf);
      } else {
        return { ok: false, status: 400, error: 'delta_invalid_field' };
      }
    }
    return {
      ok: true,
      body: { code, id: typeof id === 'string' ? id : undefined, dna },
      deltaBytes,
    };
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return { ok: false, status: 400, error: 'invalid_json' };
  }

  let deltaBytes = null;
  if (body && typeof body === 'object' && !Array.isArray(body) && body.deltaBase64 !== undefined) {
    if (body.deltaBase64 !== null) {
      const dec = decodeBase64Strict(body.deltaBase64);
      if (!dec.ok) return { ok: false, status: 400, error: dec.error };
      deltaBytes = dec.bytes;
    }
  }

  return { ok: true, body, deltaBytes };
}

async function pruneExpiredWallEntries(db, r2Bucket, cutoff) {
  if (r2Bucket && typeof r2Bucket.delete === 'function') {
    try {
      const expired = await db
        .prepare('SELECT wall_code, dna FROM wall_figurines WHERE created_at < ?')
        .bind(cutoff)
        .all();
      const rows = Array.isArray(expired?.results) ? expired.results : [];
      const keysToDelete = [];
      for (const row of rows) {
        try {
          const dna = JSON.parse(row.dna);
          if (dna?.v === 2 && typeof dna.deltaHash === 'string' && DELTA_HASH_REGEX.test(dna.deltaHash)) {
            keysToDelete.push(buildDeltaR2Key(String(row.wall_code), dna.deltaHash));
          }
        } catch {
          // Ignore malformed legacy row during cleanup
        }
      }
      if (keysToDelete.length > 0) {
        await r2Bucket.delete(keysToDelete);
      }
    } catch (r2PruneErr) {
      console.error('[api/wall] R2 TTL prune error:', r2PruneErr);
    }
  }

  await db
    .prepare('DELETE FROM wall_figurines WHERE created_at < ?')
    .bind(cutoff)
    .run();
}

/**
 * POST /api/wall
 * JSON Body: { code: "XXXXXX", dna: FigurineDNA, id?: string, deltaBase64?: string }
 * Multipart Form: code, dna (JSON string), id?, delta? (binary File/Blob)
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

  const parsedPayload = await parsePostRequestPayload(request);
  if (!parsedPayload.ok) {
    return json({ ok: false, error: parsedPayload.error }, parsedPayload.status);
  }

  const checked = validateWallPostBody(parsedPayload.body);
  if (!checked.ok) {
    return json({ ok: false, error: checked.error }, checked.status);
  }

  const deltaBytes = parsedPayload.deltaBytes;
  if (deltaBytes !== null) {
    if (checked.dna.v !== 2 || !checked.dna.deltaHash) {
      return json({ ok: false, error: 'delta_requires_v2_hash' }, 400);
    }
    const deltaCheck = await validateVertexDeltaBinary(
      deltaBytes,
      checked.dna.meshTopologyVersion,
      checked.dna.deltaHash,
    );
    if (!deltaCheck.ok) {
      return json({ ok: false, error: deltaCheck.error }, deltaCheck.status);
    }
    if (!env?.WALL_DELTAS) {
      return json({ ok: false, error: 'r2_not_configured' }, 503);
    }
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

    if (deltaBytes !== null && checked.dna.v === 2 && checked.dna.deltaHash && env?.WALL_DELTAS) {
      const r2Key = buildDeltaR2Key(checked.code, checked.dna.deltaHash);
      await env.WALL_DELTAS.put(r2Key, deltaBytes, {
        httpMetadata: {
          contentType: 'application/octet-stream',
        },
        customMetadata: {
          expiresAt: String(now + WALL_TTL_MS),
          wallCode: checked.code,
          figurineId: checked.id,
          deltaHash: checked.dna.deltaHash,
        },
      });
    }

    // Opportunistic 12h TTL prune scheduled via waitUntil so Cloudflare Workers never cancels it early
    const cutoff = now - WALL_TTL_MS;
    const prunePromise = pruneExpiredWallEntries(env.ROOMS, env.WALL_DELTAS, cutoff).catch(
      (pruneErr) => console.error('[api/wall] TTL prune error:', pruneErr),
    );
    if (typeof context.waitUntil === 'function') {
      context.waitUntil(prunePromise);
    }

    return json({
      ok: true,
      id: checked.id,
      code: checked.code,
      lang: checked.dna.lang,
      createdAt: now,
      ...(checked.dna.v === 2 && checked.dna.deltaHash
        ? { deltaStored: deltaBytes !== null, deltaHash: checked.dna.deltaHash }
        : {}),
    });
  } catch (err) {
    console.error('[api/wall] POST error:', err);
    return json({ ok: false, error: 'wall_write_failed' }, 500);
  }
}
