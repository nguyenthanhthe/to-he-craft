/**
 * Tò He — Privacy-Enforced D1 Profiles (/api/profiles).
 *
 * GET    /api/profiles?q=&faculty=&level=
 * POST   /api/profiles
 * DELETE /api/profiles?id=...&token=...
 *
 * Quy tắc bảo mật nghiêm ngặt:
 * - Hồ sơ không có visibility === 'public' KHÔNG BAO GIỜ lộ displayName trong JSON,
 *   và tham số tìm kiếm `q` chỉ được lọc theo `anon_code`.
 * - `delete_token` được băm SHA-256 (Web Crypto) trước khi lưu và không bao giờ trả về.
 */

import {
  checkAuthLockout,
  createRateLimitedResponse,
  getClientIp,
  recordAuthFailure,
} from '../_middleware.js';

const VALID_FACULTIES = new Set(['EN', 'KR', 'JP', 'FR', 'CN', 'RU', 'UET', 'CNN']);
const VALID_LEVELS = new Set(['A2', 'B1', 'B2', 'C1', 'C2']);
const VALID_VISIBILITIES = new Set(['public', 'anonymous']);
const DEFAULT_PAGE_LIMIT = 100;
const MAX_PAGE_LIMIT = 100;
const MAX_PAGE_OFFSET = 100000;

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

function clampInt(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

function deriveAnonCode(id) {
  let h = 0;
  for (let i = 0; i < id.length; i += 1) {
    h = (h * 31 + id.charCodeAt(i)) >>> 0;
  }
  return `SV-${String(h % 10000).padStart(4, '0')}`;
}

async function sha256Hex(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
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

function escapeLike(str) {
  return str.replace(/[\\%_]/g, '\\$&');
}

async function ensureSchema(db) {
  if (initializedDbs.has(db)) return;
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS profiles (id TEXT PRIMARY KEY, anon_code TEXT NOT NULL, display_name TEXT NOT NULL, faculty TEXT NOT NULL, level TEXT NOT NULL, visibility TEXT NOT NULL, delete_token_hash TEXT NOT NULL, figurines_count INTEGER DEFAULT 0, best_score INTEGER DEFAULT 0, updated_at INTEGER NOT NULL)',
    )
    .run();
  await db
    .prepare('CREATE INDEX IF NOT EXISTS idx_profiles_updated ON profiles(updated_at DESC)')
    .run();
  await db
    .prepare('CREATE INDEX IF NOT EXISTS idx_profiles_updated_id ON profiles(updated_at DESC, id DESC)')
    .run();
  initializedDbs.add(db);
}

function parseCursor(raw) {
  if (!raw) return null;
  const sep = raw.indexOf(':');
  if (sep <= 0 || sep === raw.length - 1) return { invalid: true };
  const tsStr = raw.slice(0, sep);
  const id = raw.slice(sep + 1);
  if (!/^\d{1,16}$/.test(tsStr) || !/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
    return { invalid: true };
  }
  const updatedAt = Number(tsStr);
  if (!Number.isSafeInteger(updatedAt) || updatedAt < 0) {
    return { invalid: true };
  }
  return { invalid: false, updatedAt, id };
}

function toPublicProfile(row) {
  const isPublic = row.visibility === 'public';
  return {
    id: row.id,
    anonCode: row.anon_code,
    displayName: isPublic ? row.display_name : '',
    faculty: row.faculty,
    level: row.level,
    visibility: row.visibility,
    figurinesCount: Number(row.figurines_count) || 0,
    bestScore: Number(row.best_score) || 0,
    updatedAt: Number(row.updated_at) || 0,
  };
}

export async function onRequestGet(context) {
  const { request, env } = context;
  if (!env?.ROOMS) return json({ ok: false, error: 'db_not_configured' }, 503);

  const url = new URL(request.url);
  const q = clampStr(url.searchParams.get('q'), 64).toLowerCase();
  const facultyParam = clampStr(url.searchParams.get('faculty'), 16).toUpperCase();
  const levelParam = clampStr(url.searchParams.get('level'), 8).toUpperCase();
  const rawLimit = url.searchParams.get('limit');
  const rawOffset = url.searchParams.get('offset');
  const rawCursor = clampStr(url.searchParams.get('cursor'), 96);

  const limit =
    rawLimit !== null && rawLimit !== ''
      ? clampInt(rawLimit, 1, MAX_PAGE_LIMIT, DEFAULT_PAGE_LIMIT)
      : DEFAULT_PAGE_LIMIT;
  const offset =
    !rawCursor && rawOffset !== null && rawOffset !== ''
      ? clampInt(rawOffset, 0, MAX_PAGE_OFFSET, 0)
      : 0;

  const parsedCursor = rawCursor ? parseCursor(rawCursor) : null;
  if (parsedCursor?.invalid) {
    return json({ ok: false, error: 'invalid_cursor' }, 400);
  }

  try {
    await ensureSchema(env.ROOMS);

    const baseClauses = [];
    const baseParams = [];

    if (facultyParam) {
      if (!VALID_FACULTIES.has(facultyParam)) {
        return json({
          ok: true,
          profiles: [],
          total: 0,
          limit,
          offset,
          hasMore: false,
          nextCursor: null,
          source: 'd1',
        });
      }
      baseParams.push(facultyParam);
      baseClauses.push(`faculty = ?${baseParams.length}`);
    }

    if (levelParam) {
      if (!VALID_LEVELS.has(levelParam)) {
        return json({
          ok: true,
          profiles: [],
          total: 0,
          limit,
          offset,
          hasMore: false,
          nextCursor: null,
          source: 'd1',
        });
      }
      baseParams.push(levelParam);
      baseClauses.push(`level = ?${baseParams.length}`);
    }

    if (q) {
      const pattern = `%${escapeLike(q)}%`;
      baseParams.push(pattern);
      const idx = baseParams.length;
      baseClauses.push(
        `(LOWER(anon_code) LIKE ?${idx} ESCAPE '\\' OR (visibility = 'public' AND LOWER(display_name) LIKE ?${idx} ESCAPE '\\'))`,
      );
    }

    const baseWhereSql = baseClauses.length > 0 ? `WHERE ${baseClauses.join(' AND ')}` : '';
    let countStmt = env.ROOMS.prepare(`SELECT COUNT(*) AS total FROM profiles ${baseWhereSql}`);
    if (baseParams.length > 0) {
      countStmt = countStmt.bind(...baseParams);
    }
    const countRow = await countStmt.first();
    const totalCount = Number(countRow?.total) || 0;

    const queryClauses = [...baseClauses];
    const queryParams = [...baseParams];
    if (parsedCursor && !parsedCursor.invalid) {
      queryParams.push(parsedCursor.updatedAt);
      const tsIdx = queryParams.length;
      queryParams.push(parsedCursor.id);
      const idIdx = queryParams.length;
      queryClauses.push(`(updated_at < ?${tsIdx} OR (updated_at = ?${tsIdx} AND id < ?${idIdx}))`);
    }

    const whereSql = queryClauses.length > 0 ? `WHERE ${queryClauses.join(' AND ')}` : '';
    queryParams.push(limit + 1);
    const limitIdx = queryParams.length;

    let sql = `SELECT id, anon_code, display_name, faculty, level, visibility, figurines_count, best_score, updated_at FROM profiles ${whereSql} ORDER BY updated_at DESC, id DESC LIMIT ?${limitIdx}`;
    if (!parsedCursor && offset > 0) {
      queryParams.push(offset);
      sql += ` OFFSET ?${queryParams.length}`;
    }

    const result = await env.ROOMS.prepare(sql).bind(...queryParams).all();
    const rawRows = Array.isArray(result?.results) ? result.results : [];
    const hasMore = rawRows.length > limit;
    const pageRows = hasMore ? rawRows.slice(0, limit) : rawRows;
    const profiles = pageRows.map(toPublicProfile);
    const lastRow = pageRows.length > 0 ? pageRows[pageRows.length - 1] : null;
    const nextCursor = hasMore && lastRow ? `${Number(lastRow.updated_at) || 0}:${lastRow.id}` : null;

    return json({
      ok: true,
      profiles,
      total: totalCount,
      limit,
      offset,
      hasMore,
      nextCursor,
      source: 'd1',
    });
  } catch {
    return json({ ok: false, error: 'profiles_query_failed' }, 500);
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env?.ROOMS) return json({ ok: false, error: 'db_not_configured' }, 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'invalid_json' }, 400);
  }

  const id = clampStr(body?.id, 64);
  if (!id || !/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
    return json({ ok: false, error: 'invalid_id' }, 400);
  }

  const deleteToken = typeof body?.deleteToken === 'string' ? body.deleteToken.trim() : '';
  if (deleteToken.length < 4 || deleteToken.length > 128) {
    return json({ ok: false, error: 'invalid_delete_token' }, 400);
  }

  const faculty = clampStr(body?.faculty, 16).toUpperCase();
  if (!VALID_FACULTIES.has(faculty)) {
    return json({ ok: false, error: 'invalid_faculty' }, 400);
  }

  const level = clampStr(body?.level, 8).toUpperCase();
  if (!VALID_LEVELS.has(level)) {
    return json({ ok: false, error: 'invalid_level' }, 400);
  }

  const visibility = clampStr(body?.visibility, 16).toLowerCase() || 'anonymous';
  if (!VALID_VISIBILITIES.has(visibility)) {
    return json({ ok: false, error: 'invalid_visibility' }, 400);
  }

  const rawDisplayName = clampStr(body?.displayName, 40);
  if (visibility === 'public' && rawDisplayName.length < 2) {
    return json({ ok: false, error: 'invalid_display_name' }, 400);
  }
  const storedDisplayName = visibility === 'public' ? rawDisplayName : '';

  const anonCode = clampStr(body?.anonCode, 24) || deriveAnonCode(id);
  const now = Date.now();

  try {
    await ensureSchema(env.ROOMS);
    const tokenHash = await sha256Hex(deleteToken);

    const existing = await env.ROOMS.prepare(
      'SELECT delete_token_hash, figurines_count, best_score FROM profiles WHERE id = ?1',
    )
      .bind(id)
      .first();

    if (existing) {
      const ip = context?.data?.clientIp || getClientIp(request);
      const waitUntil =
        typeof context.waitUntil === 'function' ? (p) => context.waitUntil(p) : null;
      const lockout = await checkAuthLockout(env.ROOMS, 'auth:profiles', ip, now);
      if (lockout.locked) {
        return createRateLimitedResponse(lockout.retryAfterSec);
      }
      if (!timingSafeEqualStr(existing.delete_token_hash, tokenHash)) {
        const failure = await recordAuthFailure(env.ROOMS, 'auth:profiles', ip, now, waitUntil);
        if (failure.locked) {
          return createRateLimitedResponse(failure.retryAfterSec);
        }
        return json({ ok: false, error: 'forbidden' }, 403);
      }
    }

    const hasFigurines =
      body?.figurinesCount !== undefined &&
      body?.figurinesCount !== null &&
      Number.isFinite(Number(body.figurinesCount));
    const hasBestScore =
      body?.bestScore !== undefined &&
      body?.bestScore !== null &&
      Number.isFinite(Number(body.bestScore));

    const figurinesCount = hasFigurines
      ? clampInt(body.figurinesCount, 0, 10000, 0)
      : existing
        ? Number(existing.figurines_count) || 0
        : 0;
    const bestScore = hasBestScore
      ? clampInt(body.bestScore, 0, 1000000, 0)
      : existing
        ? Number(existing.best_score) || 0
        : 0;

    if (existing) {
      await env.ROOMS.prepare(
        'UPDATE profiles SET anon_code = ?2, display_name = ?3, faculty = ?4, level = ?5, visibility = ?6, figurines_count = ?7, best_score = ?8, updated_at = ?9 WHERE id = ?1',
      )
        .bind(
          id,
          anonCode,
          storedDisplayName,
          faculty,
          level,
          visibility,
          figurinesCount,
          bestScore,
          now,
        )
        .run();
    } else {
      await env.ROOMS.prepare(
        'INSERT INTO profiles (id, anon_code, display_name, faculty, level, visibility, delete_token_hash, figurines_count, best_score, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)',
      )
        .bind(
          id,
          anonCode,
          storedDisplayName,
          faculty,
          level,
          visibility,
          tokenHash,
          figurinesCount,
          bestScore,
          now,
        )
        .run();
    }

    return json({
      ok: true,
      profile: toPublicProfile({
        id,
        anon_code: anonCode,
        display_name: storedDisplayName,
        faculty,
        level,
        visibility,
        figurines_count: figurinesCount,
        best_score: bestScore,
        updated_at: now,
      }),
    });
  } catch {
    return json({ ok: false, error: 'profile_save_failed' }, 500);
  }
}

export async function onRequestDelete(context) {
  const { request, env } = context;
  if (!env?.ROOMS) return json({ ok: false, error: 'db_not_configured' }, 503);

  const url = new URL(request.url);
  let id = clampStr(url.searchParams.get('id'), 64);
  let token = (url.searchParams.get('token') || '').trim();

  if (!id || !token) {
    try {
      const body = await request.json();
      if (!id) id = clampStr(body?.id, 64);
      if (!token) {
        const rawTok = body?.token ?? body?.deleteToken;
        if (typeof rawTok === 'string') token = rawTok.trim();
      }
    } catch {
      // Optional JSON body absent or invalid; handled by validation below.
    }
  }

  if (!id || !token || token.length > 128) {
    return json({ ok: false, error: 'missing_id_or_token' }, 400);
  }

  try {
    await ensureSchema(env.ROOMS);
    const existing = await env.ROOMS.prepare(
      'SELECT delete_token_hash FROM profiles WHERE id = ?1',
    )
      .bind(id)
      .first();

    if (!existing) {
      return json({ ok: false, error: 'not_found' }, 404);
    }

    const ip = context?.data?.clientIp || getClientIp(request);
    const waitUntil =
      typeof context.waitUntil === 'function' ? (p) => context.waitUntil(p) : null;
    const now = Date.now();
    const lockout = await checkAuthLockout(env.ROOMS, 'auth:profiles', ip, now);
    if (lockout.locked) {
      return createRateLimitedResponse(lockout.retryAfterSec);
    }

    const tokenHash = await sha256Hex(token);
    if (!timingSafeEqualStr(existing.delete_token_hash, tokenHash)) {
      const failure = await recordAuthFailure(env.ROOMS, 'auth:profiles', ip, now, waitUntil);
      if (failure.locked) {
        return createRateLimitedResponse(failure.retryAfterSec);
      }
      return json({ ok: false, error: 'forbidden' }, 403);
    }

    await env.ROOMS.prepare('DELETE FROM profiles WHERE id = ?1').bind(id).run();
    return json({ ok: true, deleted: true, id });
  } catch {
    return json({ ok: false, error: 'profile_delete_failed' }, 500);
  }
}
