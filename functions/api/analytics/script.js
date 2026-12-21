/**
 * Optional first-party Cloudflare Pages Function proxy for Plausible script.js
 * (`GET /api/analytics/script.js`).
 *
 * Strips cookies and caches the lightweight (< 1 KB) cookieless analytics script
 * at the edge so privacy extensions are less likely to drop aggregate metrics.
 */

const DEFAULT_SCRIPT_URL = 'https://plausible.io/js/script.js';

function resolveScriptUrl(env) {
  const raw =
    typeof env?.PLAUSIBLE_SCRIPT_URL === 'string' && env.PLAUSIBLE_SCRIPT_URL.trim()
      ? env.PLAUSIBLE_SCRIPT_URL.trim()
      : DEFAULT_SCRIPT_URL;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return DEFAULT_SCRIPT_URL;
    return parsed.toString();
  } catch {
    return DEFAULT_SCRIPT_URL;
  }
}

export async function onRequestGet(context) {
  const { env } = context;
  const upstreamUrl = resolveScriptUrl(env);

  try {
    const upstream = await fetch(upstreamUrl, {
      method: 'GET',
      headers: {
        Accept: 'application/javascript, text/javascript;q=0.9, */*;q=0.1',
      },
    });

    if (!upstream.ok) {
      return new Response('/* analytics script unavailable */', {
        status: 502,
        headers: {
          'Content-Type': 'application/javascript; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      });
    }

    const body = await upstream.text();
    return new Response(body, {
      status: 200,
      headers: {
        'Content-Type': 'application/javascript; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return new Response('/* analytics script unavailable */', {
      status: 502,
      headers: {
        'Content-Type': 'application/javascript; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  }
}
