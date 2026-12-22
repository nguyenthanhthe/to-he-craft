/**
 * Global Plaza Preset Reactions Endpoint (/api/plaza/react).
 *
 * Accepts ONLY fixed preset reaction enums (`clap`, `heart`, `lantern`, `sparkle`).
 * Enforces per-client deduplication via SHA-256 hashed browser token so a single
 * device cannot spam reaction counts, plus per-IP rate limiting (40 POST/min).
 */
import {
  VALID_REACTIONS,
  checkRateLimit,
  ensurePlazaSchema,
  getClientIp,
  hashClientToken,
  jsonResponse,
  reactionColumnName,
  readBoundedJsonBody,
  validateClientToken,
  validateStrictId,
} from '../../_lib/plazaShared.js';

const REACT_RATE_MAX = 40;
const REACT_ALLOWED_KEYS = new Set(['figurineId', 'reaction', 'clientToken']);

export function validateReactBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, status: 400, error: 'invalid_body' };
  }
  for (const key of Object.keys(body)) {
    if (!REACT_ALLOWED_KEYS.has(key)) {
      return { ok: false, status: 400, error: 'unexpected_field' };
    }
  }
  const figurineId = validateStrictId(body.figurineId);
  if (!figurineId) {
    return { ok: false, status: 400, error: 'invalid_figurine_id' };
  }
  const reaction = typeof body.reaction === 'string' ? body.reaction.trim() : '';
  if (!VALID_REACTIONS.has(reaction)) {
    return { ok: false, status: 400, error: 'invalid_reaction' };
  }
  const clientToken = validateClientToken(body.clientToken);
  if (!clientToken) {
    return { ok: false, status: 400, error: 'invalid_client_token' };
  }
  return { ok: true, figurineId, reaction, clientToken };
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env?.ROOMS) return jsonResponse({ ok: false, error: 'db_not_configured' }, 503);

  const now = Date.now();
  const ip = getClientIp(request);
  const rate = checkRateLimit('plaza_react', ip, REACT_RATE_MAX, 60_000, now);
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

  const checked = validateReactBody(parsed.body);
  if (!checked.ok) {
    return jsonResponse({ ok: false, error: checked.error }, checked.status);
  }

  const col = reactionColumnName(checked.reaction);
  if (!col) {
    return jsonResponse({ ok: false, error: 'invalid_reaction' }, 400);
  }

  try {
    await ensurePlazaSchema(env.ROOMS);

    const existingFig = await env.ROOMS.prepare(
      'SELECT id, reaction_clap, reaction_heart, reaction_lantern, reaction_sparkle, total_reactions FROM plaza_figurines WHERE id = ?',
    )
      .bind(checked.figurineId)
      .first();

    if (!existingFig) {
      return jsonResponse({ ok: false, error: 'figurine_not_found' }, 404);
    }

    const clientHash = await hashClientToken(checked.clientToken);
    const ins = await env.ROOMS.prepare(
      'INSERT OR IGNORE INTO plaza_reactions (figurine_id, reaction, client_hash, created_at) VALUES (?, ?, ?, ?)',
    )
      .bind(checked.figurineId, checked.reaction, clientHash, now)
      .run();

    const alreadyReacted = (ins?.meta?.changes ?? 0) === 0;
    if (!alreadyReacted) {
      await env.ROOMS.prepare(
        `UPDATE plaza_figurines SET ${col} = ${col} + 1, total_reactions = total_reactions + 1 WHERE id = ?`,
      )
        .bind(checked.figurineId)
        .run();
    }

    const updated = await env.ROOMS.prepare(
      'SELECT reaction_clap, reaction_heart, reaction_lantern, reaction_sparkle, total_reactions FROM plaza_figurines WHERE id = ?',
    )
      .bind(checked.figurineId)
      .first();

    const row = updated || existingFig;
    return jsonResponse({
      ok: true,
      figurineId: checked.figurineId,
      reaction: checked.reaction,
      alreadyReacted,
      reactions: {
        clap: Number(row.reaction_clap) || 0,
        heart: Number(row.reaction_heart) || 0,
        lantern: Number(row.reaction_lantern) || 0,
        sparkle: Number(row.reaction_sparkle) || 0,
      },
      totalReactions: Number(row.total_reactions) || 0,
    });
  } catch (err) {
    console.error('[api/plaza/react] POST error:', err);
    return jsonResponse({ ok: false, error: 'reaction_write_failed' }, 500);
  }
}
