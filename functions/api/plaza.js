/**
 * Global Plaza Gallery & Community Hub (/api/plaza).
 *
 * - GET /api/plaza: strictly read-only (ZERO D1 writes, even on cold start).
 *   Supports filtering by all 7 languages (`en|kr|jp|fr|cn|ru|vi|all`),
 *   weekly theme (`all|<themeId>`), and sorting (`newest|reactions`).
 *   Also returns today's global Daily Craft count, weekly + all-time 60s Rush
 *   leaderboards, and the caller's own recorded reactions (by hashed clientToken).
 * - POST /api/plaza: publishes an enum-only FigurineDNA with optional `parentId`
 *   (remix attribution) and `weeklyThemeId`. Strictly zero free-text fields.
 */
import {
  GALLERY_CAP,
  LEADERBOARD_CAP,
  VALID_LANGS,
  VALID_SORTS,
  VALID_WEEKLY_THEMES,
  checkRateLimit,
  ensurePlazaSchema,
  formatFigurineRow,
  formatRushRow,
  getClientCountry,
  getClientIp,
  getCurrentUtcWeekId,
  hashClientToken,
  isNoSuchTableError,
  jsonResponse,
  readBoundedJsonBody,
  sanitizeEntityId,
  validateClientToken,
  validateDateKey,
  validateFigurineDna,
  validateStrictId,
  validateWeekId,
} from '../_lib/plazaShared.js';

const PUBLISH_RATE_MAX = 20;
const PUBLISH_ALLOWED_KEYS = new Set(['id', 'dna', 'parentId', 'weeklyThemeId']);

export function validatePlazaPostBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, status: 400, error: 'invalid_body' };
  }

  for (const key of Object.keys(body)) {
    if (!PUBLISH_ALLOWED_KEYS.has(key)) {
      return { ok: false, status: 400, error: 'unexpected_field' };
    }
  }

  const dnaCheck = validateFigurineDna(body.dna);
  if (!dnaCheck.ok) return dnaCheck;

  let parentId = null;
  if (body.parentId !== undefined && body.parentId !== null && body.parentId !== '') {
    const validParent = validateStrictId(body.parentId);
    if (!validParent) {
      return { ok: false, status: 400, error: 'invalid_parent_id' };
    }
    parentId = validParent;
  }

  let weeklyThemeId = null;
  if (
    body.weeklyThemeId !== undefined &&
    body.weeklyThemeId !== null &&
    body.weeklyThemeId !== ''
  ) {
    if (typeof body.weeklyThemeId !== 'string' || !VALID_WEEKLY_THEMES.has(body.weeklyThemeId)) {
      return { ok: false, status: 400, error: 'invalid_weekly_theme' };
    }
    weeklyThemeId = body.weeklyThemeId;
  }

  return {
    ok: true,
    id: sanitizeEntityId(body.id, 'plz'),
    dna: dnaCheck.dna,
    dnaJson: dnaCheck.dnaJson,
    parentId,
    weeklyThemeId,
  };
}

/**
 * GET /api/plaza?lang=all&theme=all&sort=newest&weekId=YYYY-Www&dateKey=YYYY-MM-DD&clientToken=...
 * Strictly read-only (ZERO D1 writes).
 */
export async function onRequestGet(context) {
  const { request, env } = context;
  if (!env?.ROOMS) return jsonResponse({ ok: false, error: 'db_not_configured' }, 503);

  const url = new URL(request.url);
  const rawLang = (url.searchParams.get('lang') || 'all').trim().toLowerCase();
  if (rawLang !== 'all' && !VALID_LANGS.has(rawLang)) {
    return jsonResponse({ ok: false, error: 'invalid_lang' }, 400);
  }

  const rawTheme = (url.searchParams.get('theme') || 'all').trim();
  if (rawTheme !== 'all' && !VALID_WEEKLY_THEMES.has(rawTheme)) {
    return jsonResponse({ ok: false, error: 'invalid_weekly_theme' }, 400);
  }

  const rawSort = (url.searchParams.get('sort') || 'newest').trim().toLowerCase();
  if (!VALID_SORTS.has(rawSort)) {
    return jsonResponse({ ok: false, error: 'invalid_sort' }, 400);
  }

  const now = Date.now();
  const rawWeekId = url.searchParams.get('weekId');
  const weekId = rawWeekId ? validateWeekId(rawWeekId) : getCurrentUtcWeekId(now);
  if (!weekId) {
    return jsonResponse({ ok: false, error: 'invalid_week_id' }, 400);
  }

  const rawDateKey = url.searchParams.get('dateKey');
  const dateKey = rawDateKey ? validateDateKey(rawDateKey) : new Date(now).toISOString().slice(0, 10);
  if (!dateKey) {
    return jsonResponse({ ok: false, error: 'invalid_date_key' }, 400);
  }

  const rawToken = url.searchParams.get('clientToken') || request.headers.get('X-ToHe-Client') || '';
  const validToken = rawToken ? validateClientToken(rawToken) : null;
  const clientHash = validToken ? await hashClientToken(validToken) : null;

  const whereClauses = [];
  const binds = [];
  if (rawLang !== 'all') {
    whereClauses.push('lang = ?');
    binds.push(rawLang);
  }
  if (rawTheme !== 'all') {
    whereClauses.push('weekly_theme_id = ?');
    binds.push(rawTheme);
  }
  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
  const orderSql =
    rawSort === 'reactions'
      ? 'ORDER BY total_reactions DESC, created_at DESC'
      : 'ORDER BY created_at DESC';

  const safeQuery = async (fn, fallback) => {
    try {
      return await fn();
    } catch (err) {
      if (isNoSuchTableError(err)) return fallback;
      throw err;
    }
  };

  try {
    const figurineRows = await safeQuery(async () => {
      const res = await env.ROOMS.prepare(
        `SELECT id, dna, lang, country, parent_id, weekly_theme_id, reaction_clap, reaction_heart, reaction_lantern, reaction_sparkle, total_reactions, remix_count, created_at FROM plaza_figurines ${whereSql} ${orderSql} LIMIT ?`,
      )
        .bind(...binds, GALLERY_CAP)
        .all();
      return Array.isArray(res?.results) ? res.results : [];
    }, []);

    const figurines = figurineRows.map(formatFigurineRow).filter(Boolean);

    const dailyCount = await safeQuery(async () => {
      const row = await env.ROOMS.prepare(
        'SELECT COUNT(*) AS cnt FROM plaza_daily_completions WHERE date_key = ?',
      )
        .bind(dateKey)
        .first();
      return Number(row?.cnt) || 0;
    }, 0);

    const weeklyRows = await safeQuery(async () => {
      const sql =
        rawLang !== 'all'
          ? 'SELECT id, week_id, score, served, lang, country, mascot_id, created_at FROM plaza_rush_scores WHERE week_id = ? AND lang = ? ORDER BY score DESC, created_at ASC LIMIT ?'
          : 'SELECT id, week_id, score, served, lang, country, mascot_id, created_at FROM plaza_rush_scores WHERE week_id = ? ORDER BY score DESC, created_at ASC LIMIT ?';
      const stmt = env.ROOMS.prepare(sql);
      const res =
        rawLang !== 'all'
          ? await stmt.bind(weekId, rawLang, LEADERBOARD_CAP).all()
          : await stmt.bind(weekId, LEADERBOARD_CAP).all();
      return Array.isArray(res?.results) ? res.results : [];
    }, []);

    const allTimeRows = await safeQuery(async () => {
      const sql =
        rawLang !== 'all'
          ? 'SELECT id, week_id, score, served, lang, country, mascot_id, created_at FROM plaza_rush_scores WHERE lang = ? ORDER BY score DESC, created_at ASC LIMIT ?'
          : 'SELECT id, week_id, score, served, lang, country, mascot_id, created_at FROM plaza_rush_scores ORDER BY score DESC, created_at ASC LIMIT ?';
      const stmt = env.ROOMS.prepare(sql);
      const res =
        rawLang !== 'all'
          ? await stmt.bind(rawLang, LEADERBOARD_CAP).all()
          : await stmt.bind(LEADERBOARD_CAP).all();
      return Array.isArray(res?.results) ? res.results : [];
    }, []);

    let viewerReactions = {};
    if (clientHash && figurines.length > 0) {
      const reactionRows = await safeQuery(async () => {
        const res = await env.ROOMS.prepare(
          'SELECT figurine_id, reaction FROM plaza_reactions WHERE client_hash = ? LIMIT 200',
        )
          .bind(clientHash)
          .all();
        return Array.isArray(res?.results) ? res.results : [];
      }, []);
      const map = {};
      for (const r of reactionRows) {
        const fid = String(r.figurine_id);
        if (!map[fid]) map[fid] = [];
        map[fid].push(String(r.reaction));
      }
      viewerReactions = map;
    }

    return jsonResponse({
      ok: true,
      figurines,
      viewerReactions,
      dailyCount,
      dateKey,
      weekId,
      weeklyLeaderboard: weeklyRows.map(formatRushRow),
      allTimeLeaderboard: allTimeRows.map(formatRushRow),
      serverTime: now,
    });
  } catch (err) {
    console.error('[api/plaza] GET error:', err);
    return jsonResponse({ ok: false, error: 'plaza_read_failed' }, 500);
  }
}

/**
 * POST /api/plaza
 * Body: { dna: FigurineDNA, id?: string, parentId?: string, weeklyThemeId?: string }
 */
export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env?.ROOMS) return jsonResponse({ ok: false, error: 'db_not_configured' }, 503);

  const now = Date.now();
  const ip = getClientIp(request);
  const rate = checkRateLimit('plaza_post', ip, PUBLISH_RATE_MAX, 60_000, now);
  if (!rate.allowed) {
    return jsonResponse(
      { ok: false, error: 'rate_limited', retryAfterSec: rate.retryAfterSec },
      429,
      { 'Retry-After': String(rate.retryAfterSec) },
    );
  }

  const parsed = await readBoundedJsonBody(request);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status);
  }

  const checked = validatePlazaPostBody(parsed.body);
  if (!checked.ok) {
    return jsonResponse({ ok: false, error: checked.error }, checked.status);
  }

  const country = getClientCountry(request);

  try {
    await ensurePlazaSchema(env.ROOMS);

    const insertResult = await env.ROOMS.prepare(
      `INSERT OR IGNORE INTO plaza_figurines
        (id, dna, lang, country, parent_id, weekly_theme_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        checked.id,
        checked.dnaJson,
        checked.dna.lang,
        country,
        checked.parentId,
        checked.weeklyThemeId,
        now,
      )
      .run();

    if (insertResult?.meta?.changes === 0) {
      return jsonResponse({ ok: false, error: 'figurine_id_conflict' }, 409);
    }

    if (checked.parentId) {
      await env.ROOMS.prepare(
        'UPDATE plaza_figurines SET remix_count = remix_count + 1 WHERE id = ?',
      )
        .bind(checked.parentId)
        .run();
    }

    return jsonResponse({
      ok: true,
      entry: {
        id: checked.id,
        dna: checked.dna,
        lang: checked.dna.lang,
        country,
        parentId: checked.parentId,
        weeklyThemeId: checked.weeklyThemeId,
        reactions: { clap: 0, heart: 0, lantern: 0, sparkle: 0 },
        totalReactions: 0,
        remixCount: 0,
        createdAt: now,
      },
    });
  } catch (err) {
    console.error('[api/plaza] POST error:', err);
    return jsonResponse({ ok: false, error: 'plaza_write_failed' }, 500);
  }
}
