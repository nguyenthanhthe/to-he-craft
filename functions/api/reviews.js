/**
 * Tò He — Festival Mentor Academic Approval Portal (/api/reviews).
 *
 * GET  /api/reviews[?trackId=...] -> trả về map các mục đã duyệt & thống kê.
 * POST /api/reviews               -> lưu đánh dấu chuyên môn ('approved' | 'needs_edit')
 *                                    sau khi xác thực mentor passcode.
 */

const VALID_STATUSES = new Set(['approved', 'needs_edit']);
const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_LIMIT_MAX = 10;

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

function clampStr(value, max) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, max);
}

function getClientIp(request) {
  const cfIp = request.headers.get('CF-Connecting-IP');
  if (cfIp) return cfIp.trim().slice(0, 64);
  const forwarded = request.headers.get('X-Forwarded-For');
  if (forwarded) return forwarded.split(',')[0].trim().slice(0, 64) || 'unknown';
  return 'unknown';
}

function checkRateLimit(ip, now) {
  const bucket = ipBuckets.get(ip) || [];
  const fresh = bucket.filter((ts) => now - ts < RATE_WINDOW_MS);
  if (fresh.length >= RATE_LIMIT_MAX) {
    ipBuckets.set(ip, fresh);
    const oldest = fresh[0];
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((oldest + RATE_WINDOW_MS - now) / 1000)),
    };
  }
  fresh.push(now);
  ipBuckets.set(ip, fresh);
  if (ipBuckets.size > 500) {
    const firstKey = ipBuckets.keys().next().value;
    if (firstKey) ipBuckets.delete(firstKey);
  }
  return { allowed: true, retryAfterSec: 0 };
}

async function timingSafeEqualStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') {
    return false;
  }
  const encoder = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(a)),
    crypto.subtle.digest('SHA-256', encoder.encode(b)),
  ]);
  const bytesA = new Uint8Array(hashA);
  const bytesB = new Uint8Array(hashB);
  let diff = 0;
  for (let i = 0; i < bytesA.length; i += 1) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}

async function ensureSchema(db) {
  if (initializedDbs.has(db)) return;
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS content_reviews (item_id TEXT PRIMARY KEY, track_id TEXT NOT NULL, status TEXT NOT NULL, reviewer_name TEXT NOT NULL, reviewer_unit TEXT, note TEXT, updated_at INTEGER NOT NULL)',
    )
    .run();
  initializedDbs.add(db);
}

function toReviewDto(row) {
  return {
    itemId: row.item_id,
    trackId: row.track_id,
    status: row.status,
    reviewerName: row.reviewer_name,
    reviewerUnit: row.reviewer_unit || '',
    note: row.note || '',
    updatedAt: Number(row.updated_at) || 0,
  };
}

export async function onRequestGet(context) {
  const { request, env } = context;
  if (!env?.ROOMS) return json({ ok: false, error: 'db_not_configured' }, 503);

  const url = new URL(request.url);
  const trackId = clampStr(url.searchParams.get('trackId'), 32);

  try {
    await ensureSchema(env.ROOMS);

    const stmt = trackId
      ? env.ROOMS.prepare(
          'SELECT item_id, track_id, status, reviewer_name, reviewer_unit, note, updated_at FROM content_reviews WHERE track_id = ?1 ORDER BY updated_at DESC',
        ).bind(trackId)
      : env.ROOMS.prepare(
          'SELECT item_id, track_id, status, reviewer_name, reviewer_unit, note, updated_at FROM content_reviews ORDER BY updated_at DESC',
        );

    const res = await stmt.all();
    const rows = Array.isArray(res?.results) ? res.results : [];
    const reviews = {};
    let approvedCount = 0;

    for (const row of rows) {
      const dto = toReviewDto(row);
      reviews[dto.itemId] = dto;
      if (dto.status === 'approved') approvedCount += 1;
    }

    return json({
      ok: true,
      reviews,
      approvedCount,
      totalReviewed: rows.length,
    });
  } catch {
    return json({ ok: false, error: 'reviews_query_failed' }, 500);
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env?.ROOMS) return json({ ok: false, error: 'db_not_configured' }, 503);

  const expectedPasscode =
    typeof env?.MENTOR_PASSCODE === 'string' ? env.MENTOR_PASSCODE.trim() : '';
  if (!expectedPasscode) {
    return json({ ok: false, error: 'mentor_auth_not_configured' }, 503);
  }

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

  const providedPasscode =
    typeof body?.passcode === 'string' ? body.passcode.trim() : '';

  if (!(await timingSafeEqualStr(providedPasscode, expectedPasscode))) {
    return json({ ok: false, error: 'invalid_passcode' }, 401);
  }

  const itemId = clampStr(body?.itemId, 100);
  const trackId = clampStr(body?.trackId, 32);
  const status = clampStr(body?.status, 24);
  const reviewerName = clampStr(body?.reviewerName, 80);
  const reviewerUnit = clampStr(body?.reviewerUnit, 100);
  const note = clampStr(body?.note, 500);

  if (!itemId || !trackId) {
    return json({ ok: false, error: 'missing_item_or_track' }, 400);
  }
  if (!VALID_STATUSES.has(status)) {
    return json({ ok: false, error: 'invalid_status' }, 400);
  }
  if (reviewerName.length < 2) {
    return json({ ok: false, error: 'invalid_reviewer_name' }, 400);
  }

  const savedAt = Date.now();

  try {
    await ensureSchema(env.ROOMS);
    await env.ROOMS.prepare(
      'INSERT INTO content_reviews (item_id, track_id, status, reviewer_name, reviewer_unit, note, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7) ON CONFLICT(item_id) DO UPDATE SET track_id = ?2, status = ?3, reviewer_name = ?4, reviewer_unit = ?5, note = ?6, updated_at = ?7',
    )
      .bind(itemId, trackId, status, reviewerName, reviewerUnit, note, savedAt)
      .run();

    return json({
      ok: true,
      review: {
        itemId,
        trackId,
        status,
        reviewerName,
        reviewerUnit,
        note,
        updatedAt: savedAt,
      },
    });
  } catch {
    return json({ ok: false, error: 'review_save_failed' }, 500);
  }
}
