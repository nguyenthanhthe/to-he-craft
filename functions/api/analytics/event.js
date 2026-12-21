/**
 * Optional first-party Cloudflare Pages Function proxy for Plausible events
 * (`POST /api/analytics/event`).
 *
 * Enforces same-origin requests, caps payload size, and strips Cookie/Authorization
 * headers before forwarding to Plausible's cookieless `/api/event` endpoint.
 */

const DEFAULT_PLAUSIBLE_ORIGIN = 'https://plausible.io';
const MAX_BODY_BYTES = 4096;

function resolveEventUrl(env) {
  const raw =
    typeof env?.PLAUSIBLE_ORIGIN === 'string' && env.PLAUSIBLE_ORIGIN.trim()
      ? env.PLAUSIBLE_ORIGIN.trim()
      : DEFAULT_PLAUSIBLE_ORIGIN;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return `${DEFAULT_PLAUSIBLE_ORIGIN}/api/event`;
    return `${parsed.origin}/api/event`;
  } catch {
    return `${DEFAULT_PLAUSIBLE_ORIGIN}/api/event`;
  }
}

function isSameOrigin(request) {
  const reqOrigin = new URL(request.url).origin;
  const originHeader = request.headers.get('Origin');
  if (originHeader) {
    return originHeader === reqOrigin;
  }
  const refererHeader = request.headers.get('Referer');
  if (refererHeader) {
    try {
      return new URL(refererHeader).origin === reqOrigin;
    } catch {
      return false;
    }
  }
  return false;
}

function getClientIp(request) {
  const cfIp = request.headers.get('CF-Connecting-IP');
  if (cfIp) return cfIp.trim().slice(0, 64);
  const forwarded = request.headers.get('X-Forwarded-For');
  if (forwarded) return forwarded.split(',')[0].trim().slice(0, 64);
  return '';
}

export async function onRequestPost(context) {
  const { request, env } = context;

  if (!isSameOrigin(request)) {
    return new Response(JSON.stringify({ ok: false, error: 'forbidden_origin' }), {
      status: 403,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  }

  let bodyText;
  try {
    bodyText = await request.text();
  } catch {
    return new Response(JSON.stringify({ ok: false, error: 'invalid_body' }), {
      status: 400,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  }

  if (!bodyText || new TextEncoder().encode(bodyText).byteLength > MAX_BODY_BYTES) {
    return new Response(JSON.stringify({ ok: false, error: 'payload_too_large' }), {
      status: 413,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  }

  const forwardHeaders = {
    'Content-Type': 'application/json',
  };
  const ua = request.headers.get('User-Agent');
  if (ua) forwardHeaders['User-Agent'] = ua;
  const clientIp = getClientIp(request);
  if (clientIp) forwardHeaders['X-Forwarded-For'] = clientIp;

  try {
    const upstream = await fetch(resolveEventUrl(env), {
      method: 'POST',
      headers: forwardHeaders,
      body: bodyText,
    });

    return new Response(null, {
      status: upstream.status,
      headers: {
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return new Response(null, {
      status: 502,
      headers: {
        'Cache-Control': 'no-store',
      },
    });
  }
}
