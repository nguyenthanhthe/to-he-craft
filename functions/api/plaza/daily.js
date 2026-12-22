/**
 * Global Plaza Daily Craft Counter Endpoint (/api/plaza/daily).
 *
 * Records deduplicated global Daily Craft completions per client per UTC dateKey
 * (`PRIMARY KEY (date_key, client_hash)`) with server-derived `request.cf.country`
 * and per-IP rate limiting (10 POST/min). Zero free-text fields.
 */
import {
  VALID_LANGS,
  checkRateLimit,
  ensurePlazaSchema,
  getClientCountry,
  getClientIp,
  hashClientToken,
  jsonResponse,
  readBoundedJsonBody,
  validateClientToken,
  validateDateKey,
} from '../../_lib/plazaShared.js';

const DAILY_RATE_MAX = 10;
const DAILY_ALLOWED_KEYS = new Set(['dateKey', 'lang', 'clientToken']);

export function validateDailyPostBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, status: 400, error: 'invalid_body' };
  }
  for (const key of Object.keys(body)) {
    if (!DAILY_ALLOWED_KEYS.has(key)) {
      return { ok: false, status: 400, error: 'unexpected_field' };
    }
  }
  const dateKey = validateDateKey(body.dateKey);
  if (!dateKey) {
    return { ok: false, status: 400, error: 'invalid_date_key' };
  }
  const lang = typeof body.lang === 'string' ? body.lang.trim().toLowerCase() : '';
  if (!VALID_LANGS.has(lang)) {
    return { ok: false, status: 400, error: 'invalid_lang' };
  }
  const clientToken = validateClientToken(body.clientToken);
  if (!clientToken) {
    return { ok: false, status: 400, error: 'invalid_client_token' };
  }
  return { ok: true, dateKey, lang, clientToken };
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env?.ROOMS) return jsonResponse({ ok: false, error: 'db_not_configured' }, 503);

  const now = Date.now();
  const ip = getClientIp(request);
  const rate = checkRateLimit('plaza_daily', ip, DAILY_RATE_MAX, 60_000, now);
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

  const checked = validateDailyPostBody(parsed.body);
  if (!checked.ok) {
    return jsonResponse({ ok: false, error: checked.error }, checked.status);
  }

  const country = getClientCountry(request);

  try {
    await ensurePlazaSchema(env.ROOMS);
    const clientHash = await hashClientToken(checked.clientToken);

    const ins = await env.ROOMS.prepare(
      'INSERT OR IGNORE INTO plaza_daily_completions (date_key, client_hash, lang, country, created_at) VALUES (?, ?, ?, ?, ?)',
    )
      .bind(checked.dateKey, clientHash, checked.lang, country, now)
      .run();

    const alreadyCounted = (ins?.meta?.changes ?? 0) === 0;
    const countRow = await env.ROOMS.prepare(
      'SELECT COUNT(*) AS cnt FROM plaza_daily_completions WHERE date_key = ?',
    )
      .bind(checked.dateKey)
      .first();

    return jsonResponse({
      ok: true,
      dateKey: checked.dateKey,
      alreadyCounted,
      globalCount: Number(countRow?.cnt) || 0,
    });
  } catch (err) {
    console.error('[api/plaza/daily] POST error:', err);
    return jsonResponse({ ok: false, error: 'daily_write_failed' }, 500);
  }
}
