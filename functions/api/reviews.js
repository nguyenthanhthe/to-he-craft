/**
 * Tò He — Festival Mentor Academic Approval Portal (/api/reviews).
 *
 * GET  /api/reviews[?trackId=...] -> trả về map các mục đã duyệt & thống kê.
 * POST /api/reviews               -> lưu đánh dấu chuyên môn ('approved' | 'needs_edit')
 *                                    sau khi xác thực mentor passcode.
 */

import {
  checkAuthLockout,
  createRateLimitedResponse,
  getClientIp,
  recordAuthFailure,
} from '../_middleware.js';

const VALID_STATUSES = new Set(['approved', 'needs_edit']);
const DEFAULT_MENTOR_PASSCODE = 'Tò He Craft';

const initializedDbs = new WeakSet();

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function clampStr(value, max) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, max);
}

function timingSafeEqualStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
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

  const ip = context?.data?.clientIp || getClientIp(request);
  const waitUntil =
    typeof context.waitUntil === 'function' ? (p) => context.waitUntil(p) : null;
  const authNow = Date.now();

  const lockout = await checkAuthLockout(env.ROOMS, 'auth:reviews', ip, authNow);
  if (lockout.locked) {
    return createRateLimitedResponse(lockout.retryAfterSec);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'invalid_json' }, 400);
  }

  const expectedPasscode =
    typeof env?.MENTOR_PASSCODE === 'string' && env.MENTOR_PASSCODE.trim()
      ? env.MENTOR_PASSCODE.trim()
      : DEFAULT_MENTOR_PASSCODE;
  const providedPasscode =
    typeof body?.passcode === 'string' ? body.passcode.trim() : '';

  if (!timingSafeEqualStr(providedPasscode, expectedPasscode)) {
    const failure = await recordAuthFailure(env.ROOMS, 'auth:reviews', ip, Date.now(), waitUntil);
    if (failure.locked) {
      return createRateLimitedResponse(failure.retryAfterSec);
    }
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

  const now = Date.now();

  try {
    await ensureSchema(env.ROOMS);
    await env.ROOMS.prepare(
      'INSERT INTO content_reviews (item_id, track_id, status, reviewer_name, reviewer_unit, note, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7) ON CONFLICT(item_id) DO UPDATE SET track_id = ?2, status = ?3, reviewer_name = ?4, reviewer_unit = ?5, note = ?6, updated_at = ?7',
    )
      .bind(itemId, trackId, status, reviewerName, reviewerUnit, note, now)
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
        updatedAt: now,
      },
    });
  } catch {
    return json({ ok: false, error: 'review_save_failed' }, 500);
  }
}
