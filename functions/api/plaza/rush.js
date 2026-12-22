/**
 * Global Plaza 60s Festival Rush Leaderboard Endpoint (/api/plaza/rush).
 *
 * Persists enum-validated Rush scores into `plaza_rush_scores` on `env.ROOMS`
 * (queried for both weekly and all-time leaderboards), with server-derived
 * `request.cf.country` and per-IP rate limiting (15 POST/min). Zero free-text.
 */
import {
  VALID_BASES,
  VALID_LANGS,
  checkRateLimit,
  ensurePlazaSchema,
  getClientCountry,
  getClientIp,
  getCurrentUtcWeekId,
  hashClientToken,
  jsonResponse,
  readBoundedJsonBody,
  sanitizeEntityId,
  validateClientToken,
  validateWeekId,
} from '../../_lib/plazaShared.js';

const RUSH_RATE_MAX = 15;
const MAX_RUSH_SCORE = 100_000;
const MAX_RUSH_SERVED = 200;
const RUSH_ALLOWED_KEYS = new Set([
  'score',
  'served',
  'lang',
  'mascotId',
  'weekId',
  'clientToken',
]);

export function validateRushPostBody(body, nowMs = Date.now()) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, status: 400, error: 'invalid_body' };
  }
  for (const key of Object.keys(body)) {
    if (!RUSH_ALLOWED_KEYS.has(key)) {
      return { ok: false, status: 400, error: 'unexpected_field' };
    }
  }
  const score = body.score;
  if (!Number.isInteger(score) || score < 1 || score > MAX_RUSH_SCORE) {
    return { ok: false, status: 400, error: 'invalid_score' };
  }
  const served = body.served === undefined ? 0 : body.served;
  if (!Number.isInteger(served) || served < 0 || served > MAX_RUSH_SERVED) {
    return { ok: false, status: 400, error: 'invalid_served' };
  }
  const lang = typeof body.lang === 'string' ? body.lang.trim().toLowerCase() : '';
  if (!VALID_LANGS.has(lang)) {
    return { ok: false, status: 400, error: 'invalid_lang' };
  }
  const mascotId =
    body.mascotId === undefined
      ? 'carp'
      : typeof body.mascotId === 'string'
        ? body.mascotId.trim()
        : '';
  if (!VALID_BASES.has(mascotId)) {
    return { ok: false, status: 400, error: 'invalid_mascot' };
  }
  const weekId =
    body.weekId === undefined || body.weekId === null || body.weekId === ''
      ? getCurrentUtcWeekId(nowMs)
      : validateWeekId(body.weekId);
  if (!weekId) {
    return { ok: false, status: 400, error: 'invalid_week_id' };
  }
  const clientToken = validateClientToken(body.clientToken);
  if (!clientToken) {
    return { ok: false, status: 400, error: 'invalid_client_token' };
  }
  return { ok: true, score, served, lang, mascotId, weekId, clientToken };
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env?.ROOMS) return jsonResponse({ ok: false, error: 'db_not_configured' }, 503);

  const now = Date.now();
  const ip = getClientIp(request);
  const rate = checkRateLimit('plaza_rush', ip, RUSH_RATE_MAX, 60_000, now);
  if (!rate.allowed) {
    return jsonResponse(
      { ok: false, error: 'rate_limited', retryAfterSec: rate.retryAfterSec },
      429,
      { 'Retry-After': String(rate.retryAfterSec) },
    );
  }

  const parsed = await readBoundedJsonBody(request, 512);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status);
  }

  const checked = validateRushPostBody(parsed.body, now);
  if (!checked.ok) {
    return jsonResponse({ ok: false, error: checked.error }, checked.status);
  }

  const country = getClientCountry(request);
  const id = sanitizeEntityId(undefined, 'rsh');

  try {
    await ensurePlazaSchema(env.ROOMS);
    const clientHash = await hashClientToken(checked.clientToken);

    await env.ROOMS.prepare(
      `INSERT INTO plaza_rush_scores
        (id, week_id, client_hash, score, served, lang, country, mascot_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        id,
        checked.weekId,
        clientHash,
        checked.score,
        checked.served,
        checked.lang,
        country,
        checked.mascotId,
        now,
      )
      .run();

    return jsonResponse({
      ok: true,
      entry: {
        id,
        weekId: checked.weekId,
        score: checked.score,
        served: checked.served,
        lang: checked.lang,
        country,
        mascotId: checked.mascotId,
        createdAt: now,
      },
    });
  } catch (err) {
    console.error('[api/plaza/rush] POST error:', err);
    return jsonResponse({ ok: false, error: 'rush_write_failed' }, 500);
  }
}
