/**
 * Cloudflare Pages Function — Same-Origin MediaPipe Asset Proxy (/api/mediapipe/*).
 *
 * Streams version-matched MediaPipe WASM runtime files (`<semver>/wasm/*.wasm|*.js`)
 * and hand landmarker model bundles (`models/*.task`) from the `MEDIAPIPE_ASSETS` R2
 * bucket with immutable edge/browser caching and strict MIME types.
 */

const IMMUTABLE_CACHE_CONTROL = 'public, max-age=31536000, immutable';
const SEGMENT_RE = /^[a-zA-Z0-9._-]+$/;
const VERSIONED_WASM_KEY_RE = /^\d+\.\d+\.\d+\/wasm\/[a-zA-Z0-9._-]+\.(wasm|js)$/;
const MODEL_KEY_RE = /^models\/[a-zA-Z0-9._-]+\.task$/;

const CONTENT_TYPES = {
  '.wasm': 'application/wasm',
  '.js': 'application/javascript',
  '.task': 'application/octet-stream',
};

function jsonError(error, status) {
  return new Response(JSON.stringify({ ok: false, error }), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function getExtension(key) {
  const dot = key.lastIndexOf('.');
  if (dot < 0) return '';
  return key.slice(dot).toLowerCase();
}

/**
 * Validates and normalizes the requested MediaPipe R2 object key.
 * Rejects path traversal, invalid characters, disallowed prefixes, and unknown extensions.
 */
export function resolveMediaPipeAssetKey(paramsPath, requestUrl) {
  let rawSegments = [];

  if (Array.isArray(paramsPath)) {
    rawSegments = paramsPath;
  } else if (typeof paramsPath === 'string' && paramsPath.length > 0) {
    rawSegments = paramsPath.split('/');
  } else if (typeof requestUrl === 'string' && requestUrl.length > 0) {
    try {
      const url = new URL(requestUrl);
      const prefix = '/api/mediapipe/';
      if (!url.pathname.startsWith(prefix)) {
        return { ok: false, error: 'invalid_asset_path' };
      }
      rawSegments = url.pathname.slice(prefix.length).split('/');
    } catch {
      return { ok: false, error: 'invalid_asset_path' };
    }
  }

  if (rawSegments.length < 2) {
    return { ok: false, error: 'invalid_asset_path' };
  }

  const decodedSegments = [];
  for (const raw of rawSegments) {
    if (typeof raw !== 'string' || raw.length === 0) {
      return { ok: false, error: 'invalid_asset_path' };
    }
    let decoded;
    try {
      decoded = decodeURIComponent(raw);
    } catch {
      return { ok: false, error: 'invalid_asset_path' };
    }
    if (
      decoded.length === 0 ||
      decoded === '.' ||
      decoded === '..' ||
      decoded.includes('..') ||
      decoded.includes('/') ||
      decoded.includes('\\') ||
      decoded.includes('\0') ||
      !SEGMENT_RE.test(decoded)
    ) {
      return { ok: false, error: 'invalid_asset_path' };
    }
    decodedSegments.push(decoded);
  }

  const key = decodedSegments.join('/');
  if (!VERSIONED_WASM_KEY_RE.test(key) && !MODEL_KEY_RE.test(key)) {
    return { ok: false, error: 'invalid_asset_path' };
  }

  const ext = getExtension(key);
  const contentType = CONTENT_TYPES[ext];
  if (!contentType) {
    return { ok: false, error: 'unsupported_asset_type' };
  }

  return { ok: true, key, contentType };
}

async function handleAssetRequest(context, isHead) {
  const { request, env, params } = context;
  const resolved = resolveMediaPipeAssetKey(params?.path, request?.url);
  if (!resolved.ok) {
    return jsonError(resolved.error, 400);
  }

  const bucket = env?.MEDIAPIPE_ASSETS;
  if (!bucket || typeof bucket.get !== 'function') {
    return jsonError('mediapipe_storage_unavailable', 503);
  }

  const object = isHead && typeof bucket.head === 'function'
    ? await bucket.head(resolved.key)
    : await bucket.get(resolved.key);

  if (!object) {
    return jsonError('asset_not_found', 404);
  }

  const headers = new Headers({
    'Content-Type': resolved.contentType,
    'Cache-Control': IMMUTABLE_CACHE_CONTROL,
    'X-Content-Type-Options': 'nosniff',
  });

  if (typeof object.httpEtag === 'string' && object.httpEtag.length > 0) {
    headers.set('ETag', object.httpEtag);
  }
  if (typeof object.size === 'number' && Number.isFinite(object.size)) {
    headers.set('Content-Length', String(object.size));
  }

  return new Response(isHead ? null : object.body, {
    status: 200,
    headers,
  });
}

export async function onRequestGet(context) {
  return handleAssetRequest(context, false);
}

export async function onRequestHead(context) {
  return handleAssetRequest(context, true);
}
