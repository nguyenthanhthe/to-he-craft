/**
 * Tò He — Shared D1-Backed Atomic Fixed-Window Rate Limiter Middleware.
 *
 * Enforces route-specific per-IP budgets across Cloudflare Worker isolates using
 * parameterized D1 SQL (`INSERT ... ON CONFLICT DO UPDATE`), keyed strictly by
 * `CF-Connecting-IP` (never falling back to client-spoofable `X-Forwarded-For`).
 *
 * Also exports shared helpers for auth-failure throttling (mentor passcodes &
 * profile delete tokens) and bounded LRU in-memory fallback when D1 is unbound.
 */

const MEMORY_LRU_MAX = 2000;
const PRUNE_INTERVAL_MS = 60 * 1000;

export const AUTH_FAILURE_LIMIT = 5;
export const AUTH_FAILURE_WINDOW_MS = 15 * 60 * 1000;

export const RATE_LIMIT_RULES = [
  // Profiles: strict write budgets to prevent directory flooding/eviction; generous reads
  { method: 'POST', path: '/api/profiles', scope: 'profiles:post', limit: 20, windowMs: 60 * 1000 },
  { method: 'DELETE', path: '/api/profiles', scope: 'profiles:delete', limit: 10, windowMs: 60 * 1000 },
  { method: 'GET', path: '/api/profiles', scope: 'profiles:get', limit: 120, windowMs: 60 * 1000 },

  // Reviews: write budget (in addition to stricter failed-passcode lockout) + read budget
  { method: 'POST', path: '/api/reviews', scope: 'reviews:post', limit: 20, windowMs: 60 * 1000 },
  { method: 'GET', path: '/api/reviews', scope: 'reviews:get', limit: 120, windowMs: 60 * 1000 },

  // Classroom room relay: higher read budget for shared school NAT polling; bounded writes
  { method: 'POST', path: '/api/room', scope: 'room:post', limit: 120, windowMs: 60 * 1000 },
  { method: 'GET', path: '/api/room', scope: 'room:get', limit: 1500, windowMs: 60 * 1000 },

  // Sibling API endpoints (AI, quests, wall, telemetry, feedback)
  {
    method: 'POST',
    path: '/api/sculpt',
    scope: 'sculpt:post',
    limit: 25,
    windowMs: 60 * 1000,
    extraBody: { fallback: true },
  },
  {
    method: 'POST',
    path: '/api/evaluate',
    scope: 'evaluate:post',
    limit: 30,
    windowMs: 60 * 1000,
    extraBody: { fallback: true },
  },
  {
    method: 'POST',
    path: '/api/quests',
    scope: 'quests:post',
    limit: 20,
    windowMs: 60 * 1000,
  },
  {
    method: 'POST',
    path: '/api/wall',
    scope: 'wall:post',
    limit: 30,
    windowMs: 60 * 1000,
  },
  {
    method: 'POST',
    path: '/api/telemetry',
    scope: 'telemetry:post',
    limit: 60,
    windowMs: 60 * 1000,
  },
  {
    method: 'POST',
    path: '/api/feedback',
    scope: 'feedback:post',
    limit: 8,
    windowMs: 10 * 60 * 1000,
    errorCode: 'rate-limited',
  },
];

const initializedDbs = new WeakSet();
const memoryBuckets = new Map();
let lastPruneAt = 0;

/**
 * Extracts the client IP strictly from Cloudflare's trusted `CF-Connecting-IP` header.
 * Never falls back to client-spoofable `X-Forwarded-For`.
 */
export function getClientIp(request) {
  const cfIp = request?.headers?.get('CF-Connecting-IP');
  if (typeof cfIp === 'string') {
    const cleaned = cfIp.trim().slice(0, 64);
    if (cleaned) return cleaned;
  }
  return 'unknown';
}

export function createRateLimitedResponse(retryAfterSec, extraBody = {}, errorCode = 'rate_limited') {
  const safeRetry = Math.max(1, Math.ceil(Number(retryAfterSec) || 1));
  return new Response(
    JSON.stringify({
      ok: false,
      error: errorCode,
      retryAfterSec: safeRetry,
      ...extraBody,
    }),
    {
      status: 429,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'Retry-After': String(safeRetry),
      },
    },
  );
}

async function ensureRateLimitSchema(db) {
  if (initializedDbs.has(db)) return;
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS rate_limits (bucket_key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires_at INTEGER NOT NULL)',
    )
    .run();
  await db
    .prepare('CREATE INDEX IF NOT EXISTS idx_rate_limits_expires ON rate_limits(expires_at)')
    .run();
  initializedDbs.add(db);
}

function schedulePrune(db, now, waitUntil) {
  if (now - lastPruneAt < PRUNE_INTERVAL_MS) return;
  lastPruneAt = now;
  const prunePromise = db
    .prepare('DELETE FROM rate_limits WHERE expires_at <= ?1')
    .bind(now)
    .run()
    .catch(() => {
      // Best-effort pruning; never block or fail the request.
    });
  if (typeof waitUntil === 'function') {
    waitUntil(prunePromise);
  }
}

export async function pruneExpiredRateLimits(db, now = Date.now()) {
  if (!db) return;
  await ensureRateLimitSchema(db);
  await db.prepare('DELETE FROM rate_limits WHERE expires_at <= ?1').bind(now).run();
}

function evictMemoryLruIfNeeded(now) {
  if (memoryBuckets.size < MEMORY_LRU_MAX) return;
  // 1. Remove expired entries first
  for (const [key, entry] of memoryBuckets.entries()) {
    if (now >= entry.expiresAt) {
      memoryBuckets.delete(key);
    }
  }
  if (memoryBuckets.size < MEMORY_LRU_MAX) return;

  // 2. Evict oldest non-saturated entry before ever touching a throttled IP
  for (const [key, entry] of memoryBuckets.entries()) {
    if (entry.count < entry.limit) {
      memoryBuckets.delete(key);
      if (memoryBuckets.size < MEMORY_LRU_MAX) return;
    }
  }

  // 3. Fallback: evict oldest LRU entry (never .clear() the whole Map)
  while (memoryBuckets.size >= MEMORY_LRU_MAX) {
    const oldestKey = memoryBuckets.keys().next().value;
    if (oldestKey === undefined) break;
    memoryBuckets.delete(oldestKey);
  }
}

/**
 * Bounded LRU fixed-window in-memory rate limiter (fallback when D1 is unavailable
 * or when an endpoint handler is invoked directly without middleware).
 */
export function checkMemoryRateLimit(scope, ip, limit, windowMs, now = Date.now()) {
  const windowStart = Math.floor(now / windowMs) * windowMs;
  const expiresAt = windowStart + windowMs;
  const key = `${scope}:${ip}`;
  const existing = memoryBuckets.get(key);

  if (existing && now < existing.expiresAt && existing.windowStart === windowStart) {
    // Refresh LRU recency
    memoryBuckets.delete(key);
    existing.count += 1;
    memoryBuckets.set(key, existing);
    if (existing.count > limit) {
      return {
        allowed: false,
        count: existing.count,
        retryAfterSec: Math.max(1, Math.ceil((existing.expiresAt - now) / 1000)),
      };
    }
    return { allowed: true, count: existing.count, retryAfterSec: 0 };
  }

  if (existing) {
    memoryBuckets.delete(key);
  }
  evictMemoryLruIfNeeded(now);
  memoryBuckets.set(key, { count: 1, limit, windowStart, expiresAt });
  return { allowed: true, count: 1, retryAfterSec: 0 };
}

function getMemoryCount(scope, ip, windowMs, now = Date.now()) {
  const windowStart = Math.floor(now / windowMs) * windowMs;
  const key = `${scope}:${ip}`;
  const existing = memoryBuckets.get(key);
  if (!existing || now >= existing.expiresAt || existing.windowStart !== windowStart) {
    return { count: 0, expiresAt: windowStart + windowMs };
  }
  return { count: existing.count, expiresAt: existing.expiresAt };
}

/**
 * Atomic D1 fixed-window rate limiter using `INSERT ... ON CONFLICT DO UPDATE`.
 */
export async function checkD1RateLimit(
  db,
  scope,
  ip,
  limit,
  windowMs,
  now = Date.now(),
  waitUntil = null,
) {
  if (!db) {
    return checkMemoryRateLimit(scope, ip, limit, windowMs, now);
  }

  const windowStart = Math.floor(now / windowMs) * windowMs;
  const expiresAt = windowStart + windowMs;
  const bucketKey = `${scope}:${ip}:${windowStart}`;

  try {
    await ensureRateLimitSchema(db);
    let row = await db
      .prepare(
        'INSERT INTO rate_limits (bucket_key, count, expires_at) VALUES (?1, 1, ?2) ON CONFLICT(bucket_key) DO UPDATE SET count = count + 1 RETURNING count',
      )
      .bind(bucketKey, expiresAt)
      .first();

    if (!row || row.count === undefined) {
      row = await db
        .prepare('SELECT count FROM rate_limits WHERE bucket_key = ?1')
        .bind(bucketKey)
        .first();
    }

    const count = Number(row?.count) || 1;
    schedulePrune(db, now, waitUntil);

    if (count > limit) {
      return {
        allowed: false,
        count,
        retryAfterSec: Math.max(1, Math.ceil((expiresAt - now) / 1000)),
      };
    }
    return { allowed: true, count, retryAfterSec: 0 };
  } catch {
    return checkMemoryRateLimit(scope, ip, limit, windowMs, now);
  }
}

/**
 * Read-only check for whether an IP is currently locked out due to repeated auth failures.
 */
export async function checkAuthLockout(
  db,
  scope,
  ip,
  now = Date.now(),
  limit = AUTH_FAILURE_LIMIT,
  windowMs = AUTH_FAILURE_WINDOW_MS,
) {
  const windowStart = Math.floor(now / windowMs) * windowMs;
  const expiresAt = windowStart + windowMs;
  const bucketKey = `${scope}:${ip}:${windowStart}`;

  if (!db) {
    const mem = getMemoryCount(scope, ip, windowMs, now);
    if (mem.count >= limit) {
      return {
        locked: true,
        count: mem.count,
        retryAfterSec: Math.max(1, Math.ceil((mem.expiresAt - now) / 1000)),
      };
    }
    return { locked: false, count: mem.count, retryAfterSec: 0 };
  }

  try {
    await ensureRateLimitSchema(db);
    const row = await db
      .prepare('SELECT count, expires_at FROM rate_limits WHERE bucket_key = ?1')
      .bind(bucketKey)
      .first();
    const count = Number(row?.count) || 0;
    const rowExpires = Number(row?.expires_at) || expiresAt;
    if (count >= limit && now < rowExpires) {
      return {
        locked: true,
        count,
        retryAfterSec: Math.max(1, Math.ceil((rowExpires - now) / 1000)),
      };
    }
    return { locked: false, count, retryAfterSec: 0 };
  } catch {
    const mem = getMemoryCount(scope, ip, windowMs, now);
    if (mem.count >= limit) {
      return {
        locked: true,
        count: mem.count,
        retryAfterSec: Math.max(1, Math.ceil((mem.expiresAt - now) / 1000)),
      };
    }
    return { locked: false, count: mem.count, retryAfterSec: 0 };
  }
}

/**
 * Records a failed auth attempt (wrong mentor passcode or profile delete token)
 * atomically in D1 (or bounded LRU fallback) and returns lockout status.
 */
export async function recordAuthFailure(
  db,
  scope,
  ip,
  now = Date.now(),
  waitUntil = null,
  limit = AUTH_FAILURE_LIMIT,
  windowMs = AUTH_FAILURE_WINDOW_MS,
) {
  const result = await checkD1RateLimit(db, scope, ip, limit, windowMs, now, waitUntil);
  return {
    locked: !result.allowed,
    count: result.count,
    retryAfterSec: result.retryAfterSec,
  };
}

export function matchRateLimitRule(method, pathname) {
  const upperMethod = String(method || '').toUpperCase();
  const normalizedPath = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  return RATE_LIMIT_RULES.find(
    (rule) => rule.method === upperMethod && rule.path === normalizedPath,
  ) || null;
}

/**
 * Test helper to reset in-memory LRU state cleanly between unit tests.
 */
export function _resetMemoryRateLimiterForTests() {
  memoryBuckets.clear();
  lastPruneAt = 0;
}

export async function onRequest(context) {
  const { request, env } = context;
  const method = request.method.toUpperCase();
  if (method === 'OPTIONS' || method === 'HEAD') {
    return context.next();
  }

  let pathname = '';
  try {
    pathname = new URL(request.url).pathname;
  } catch {
    return context.next();
  }

  if (!pathname.startsWith('/api/')) {
    return context.next();
  }

  const rule = matchRateLimitRule(method, pathname);
  if (!rule) {
    return context.next();
  }

  const ip = getClientIp(request);
  const now = Date.now();
  const waitUntil =
    typeof context.waitUntil === 'function' ? (p) => context.waitUntil(p) : null;

  const result = await checkD1RateLimit(
    env?.ROOMS || null,
    rule.scope,
    ip,
    rule.limit,
    rule.windowMs,
    now,
    waitUntil,
  );

  if (!result.allowed) {
    return createRateLimitedResponse(
      result.retryAfterSec,
      rule.extraBody || {},
      rule.errorCode || 'rate_limited',
    );
  }

  if (!context.data || typeof context.data !== 'object') {
    context.data = {};
  }
  context.data.rateLimitChecked = true;
  context.data.clientIp = ip;

  return context.next();
}
