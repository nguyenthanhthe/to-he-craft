/**
 * Tò He — Real Live Telemetry, Faculty Cup & 3s Student Feedback (/api/telemetry).
 *
 * GET  /api/telemetry -> tổng hợp số liệu ẩn danh phiên luyện tập ngôn ngữ.
 * POST /api/telemetry -> ghi nhận phiên chơi (kind: 'session') hoặc khảo sát 3s (kind: 'feedback').
 */

const RATE_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = 60;
const DAILY_TREND_WINDOW_MS = 14 * 24 * 60 * 60 * 1000;
const GET_CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=15, s-maxage=30, stale-while-revalidate=60',
};

const ipBuckets = new Map();
const initializedDbs = new WeakSet();

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function clampStr(value, max) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, max);
}

function sanitizeComment(value, max = 240) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

function clampNum(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function getClientIp(request) {
  const cfIp = request.headers.get('CF-Connecting-IP');
  if (cfIp) return cfIp.trim().slice(0, 64);
  const forwarded = request.headers.get('X-Forwarded-For');
  if (forwarded) return forwarded.split(',')[0].trim().slice(0, 64) || 'unknown';
  return 'unknown';
}

function checkRateLimit(ip, now) {
  if (ipBuckets.size > 500) {
    for (const [key, entry] of ipBuckets.entries()) {
      if (now >= entry.resetAt) ipBuckets.delete(key);
    }
  }
  const existing = ipBuckets.get(ip);
  if (!existing || now >= existing.resetAt) {
    ipBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (existing.count >= RATE_LIMIT_MAX) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return { allowed: false, retryAfterSec };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

async function ensureSchema(db) {
  if (initializedDbs.has(db)) return;
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS telemetry_sessions (id TEXT PRIMARY KEY, anon_code TEXT, faculty TEXT NOT NULL, mode TEXT NOT NULL, campaign_id TEXT, score INTEGER NOT NULL, first_try_accuracy REAL, retry_accuracy REAL, duration_sec INTEGER NOT NULL, completed INTEGER NOT NULL, confidence INTEGER, failed_trap TEXT, created_at INTEGER NOT NULL)',
    )
    .run();
  await db
    .prepare(
      'CREATE INDEX IF NOT EXISTS idx_telemetry_sessions_created ON telemetry_sessions(created_at DESC)',
    )
    .run();
  await db
    .prepare(
      'CREATE INDEX IF NOT EXISTS idx_telemetry_sessions_faculty_summary ON telemetry_sessions(faculty, completed, score)',
    )
    .run();
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS student_feedback (id TEXT PRIMARY KEY, anon_code TEXT, faculty TEXT NOT NULL, learned_new INTEGER NOT NULL, comment TEXT, created_at INTEGER NOT NULL)',
    )
    .run();
  await db
    .prepare(
      'CREATE INDEX IF NOT EXISTS idx_student_feedback_created ON student_feedback(created_at DESC)',
    )
    .run();
  initializedDbs.add(db);
}

export async function onRequestGet(context) {
  const { request, env } = context;
  if (!env?.ROOMS) return json({ ok: false, error: 'db_not_configured' }, 503);

  let view = '';
  if (request?.url) {
    try {
      view = new URL(request.url).searchParams.get('view')?.trim().toLowerCase() || '';
    } catch {
      view = '';
    }
  }

  try {
    await ensureSchema(env.ROOMS);

    if (view === 'summary') {
      const [cupRes, feedbackCountRow] = await Promise.all([
        env.ROOMS.prepare(
          'SELECT faculty, COUNT(*) AS sessions, COALESCE(ROUND(AVG(score)), 0) AS avg_score, COALESCE(SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END), 0) AS figurines_sculpted FROM telemetry_sessions GROUP BY faculty ORDER BY figurines_sculpted DESC, avg_score DESC, sessions DESC',
        ).all(),
        env.ROOMS.prepare('SELECT COUNT(*) AS total FROM student_feedback').first(),
      ]);

      const allFaculties = (Array.isArray(cupRes?.results) ? cupRes.results : []).map((row) => ({
        faculty: row.faculty,
        sessions: Number(row.sessions) || 0,
        avgScore: Number(row.avg_score) || 0,
        figurinesSculpted: Number(row.figurines_sculpted) || 0,
      }));

      const totalLiveSessions = allFaculties.reduce((acc, row) => acc + row.sessions, 0);
      const facultyCup = allFaculties.slice(0, 20);

      return json(
        {
          ok: true,
          totalLiveSessions,
          totalFeedback: Number(feedbackCountRow?.total) || 0,
          facultyCup,
        },
        200,
        GET_CACHE_HEADERS,
      );
    }

    const trendCutoffMs = Date.now() - DAILY_TREND_WINDOW_MS;

    const [summaryRow, cupRes, trendRes, feedbackCountRow, feedbackRes, sessionsRes] =
      await Promise.all([
        env.ROOMS.prepare(
          'SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END), 0) AS completed_count, COALESCE(ROUND(AVG(duration_sec)), 0) AS avg_duration, ROUND(AVG(confidence), 1) AS avg_confidence, ROUND(AVG(first_try_accuracy), 1) AS avg_first_try, ROUND(AVG(retry_accuracy), 1) AS avg_retry FROM telemetry_sessions',
        ).first(),
        env.ROOMS.prepare(
          'SELECT faculty, COUNT(*) AS sessions, COALESCE(ROUND(AVG(score)), 0) AS avg_score, COALESCE(SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END), 0) AS figurines_sculpted FROM telemetry_sessions GROUP BY faculty ORDER BY figurines_sculpted DESC, avg_score DESC, sessions DESC LIMIT 20',
        ).all(),
        env.ROOMS.prepare(
          "SELECT date(created_at / 1000, 'unixepoch') AS date, COUNT(*) AS sessions FROM telemetry_sessions WHERE created_at >= ?1 GROUP BY date ORDER BY date DESC LIMIT 14",
        )
          .bind(trendCutoffMs)
          .all(),
        env.ROOMS.prepare('SELECT COUNT(*) AS total FROM student_feedback').first(),
        env.ROOMS.prepare(
          'SELECT anon_code, faculty, learned_new, comment, created_at FROM student_feedback ORDER BY created_at DESC LIMIT 25',
        ).all(),
        env.ROOMS.prepare(
          'SELECT anon_code, faculty, mode, campaign_id, score, first_try_accuracy, retry_accuracy, duration_sec, completed, confidence, failed_trap, created_at FROM telemetry_sessions ORDER BY created_at DESC LIMIT 30',
        ).all(),
      ]);

    const facultyCup = (Array.isArray(cupRes?.results) ? cupRes.results : []).map((row) => ({
      faculty: row.faculty,
      sessions: Number(row.sessions) || 0,
      avgScore: Number(row.avg_score) || 0,
      figurinesSculpted: Number(row.figurines_sculpted) || 0,
    }));

    const dailyTrend = (Array.isArray(trendRes?.results) ? trendRes.results : [])
      .filter((row) => typeof row.date === 'string' && row.date)
      .map((row) => ({
        date: row.date,
        sessions: Number(row.sessions) || 0,
      }))
      .reverse();

    const recentFeedback = (
      Array.isArray(feedbackRes?.results) ? feedbackRes.results : []
    ).map((row) => ({
      anonCode: row.anon_code || 'SV-0000',
      faculty: row.faculty,
      learnedNew: Number(row.learned_new) === 1,
      comment: row.comment || '',
      createdAt: Number(row.created_at) || 0,
    }));

    const recentSessions = (
      Array.isArray(sessionsRes?.results) ? sessionsRes.results : []
    ).map((row) => ({
      anonCode: row.anon_code || 'SV-0000',
      faculty: row.faculty,
      mode: row.mode,
      campaignId: row.campaign_id || '',
      score: Number(row.score) || 0,
      firstTryAccuracy:
        row.first_try_accuracy !== null && row.first_try_accuracy !== undefined
          ? Number(row.first_try_accuracy)
          : null,
      retryAccuracy:
        row.retry_accuracy !== null && row.retry_accuracy !== undefined
          ? Number(row.retry_accuracy)
          : null,
      durationSec: Number(row.duration_sec) || 0,
      completed: Number(row.completed) === 1,
      confidence:
        row.confidence !== null && row.confidence !== undefined
          ? Number(row.confidence)
          : null,
      failedTrap: row.failed_trap || null,
      createdAt: Number(row.created_at) || 0,
    }));

    return json(
      {
        ok: true,
        totalLiveSessions: Number(summaryRow?.total) || 0,
        completedCount: Number(summaryRow?.completed_count) || 0,
        avgDurationSec: Number(summaryRow?.avg_duration) || 0,
        avgConfidence:
          summaryRow?.avg_confidence !== null && summaryRow?.avg_confidence !== undefined
            ? Number(summaryRow.avg_confidence)
            : null,
        avgFirstTryAccuracy:
          summaryRow?.avg_first_try !== null && summaryRow?.avg_first_try !== undefined
            ? Number(summaryRow.avg_first_try)
            : null,
        avgRetryAccuracy:
          summaryRow?.avg_retry !== null && summaryRow?.avg_retry !== undefined
            ? Number(summaryRow.avg_retry)
            : null,
        totalFeedback: Number(feedbackCountRow?.total) || 0,
        facultyCup,
        dailyTrend,
        recentFeedback,
        recentSessions,
      },
      200,
      GET_CACHE_HEADERS,
    );
  } catch {
    return json({ ok: false, error: 'telemetry_query_failed' }, 500);
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env?.ROOMS) return json({ ok: false, error: 'db_not_configured' }, 503);

  const now = Date.now();
  const rate = checkRateLimit(getClientIp(request), now);
  if (!rate.allowed) {
    return json(
      { ok: false, error: 'rate_limited', retryAfterSec: rate.retryAfterSec },
      429,
      { 'Retry-After': String(rate.retryAfterSec) },
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'invalid_json' }, 400);
  }

  const kind = clampStr(body?.kind, 24).toLowerCase();

  try {
    await ensureSchema(env.ROOMS);

    if (kind === 'session') {
      const faculty = clampStr(body?.faculty, 80);
      const mode = clampStr(body?.mode, 32);
      if (!faculty || !mode) {
        return json({ ok: false, error: 'missing_faculty_or_mode' }, 400);
      }

      const id = crypto.randomUUID();
      const anonCode = clampStr(body?.anonCode, 24) || 'SV-0000';
      const campaignId = clampStr(body?.campaignId, 80) || null;
      const score = Math.round(clampNum(body?.score, 0, 1000000, 0));
      const durationSec = Math.round(clampNum(body?.durationSec, 0, 3600, 0));
      const completed = body?.completed === true || body?.completed === 1 ? 1 : 0;

      const firstTryAccuracy =
        body?.firstTryAccuracy !== undefined &&
        body?.firstTryAccuracy !== null &&
        Number.isFinite(Number(body.firstTryAccuracy))
          ? Math.round(clampNum(body.firstTryAccuracy, 0, 100, 0) * 10) / 10
          : null;

      const retryAccuracy =
        body?.retryAccuracy !== undefined &&
        body?.retryAccuracy !== null &&
        Number.isFinite(Number(body.retryAccuracy))
          ? Math.round(clampNum(body.retryAccuracy, 0, 100, 0) * 10) / 10
          : null;

      const confidence =
        body?.confidence !== undefined &&
        body?.confidence !== null &&
        Number.isFinite(Number(body.confidence))
          ? Math.round(clampNum(body.confidence, 1, 5, 3))
          : null;

      const failedTrap = clampStr(body?.failedTrap, 120) || null;

      await env.ROOMS.prepare(
        'INSERT INTO telemetry_sessions (id, anon_code, faculty, mode, campaign_id, score, first_try_accuracy, retry_accuracy, duration_sec, completed, confidence, failed_trap, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)',
      )
        .bind(
          id,
          anonCode,
          faculty,
          mode,
          campaignId,
          score,
          firstTryAccuracy,
          retryAccuracy,
          durationSec,
          completed,
          confidence,
          failedTrap,
          now,
        )
        .run();

      return json({ ok: true, id, kind: 'session', createdAt: now });
    }

    if (kind === 'feedback') {
      const faculty = clampStr(body?.faculty, 80);
      if (!faculty) {
        return json({ ok: false, error: 'missing_faculty' }, 400);
      }

      const id = crypto.randomUUID();
      const anonCode = clampStr(body?.anonCode, 24) || 'SV-0000';
      const learnedNew = body?.learnedNew === true || body?.learnedNew === 1 ? 1 : 0;
      const comment = sanitizeComment(body?.comment, 240);

      await env.ROOMS.prepare(
        'INSERT INTO student_feedback (id, anon_code, faculty, learned_new, comment, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)',
      )
        .bind(id, anonCode, faculty, learnedNew, comment, now)
        .run();

      return json({ ok: true, id, kind: 'feedback', createdAt: now });
    }

    return json({ ok: false, error: 'invalid_kind' }, 400);
  } catch {
    return json({ ok: false, error: 'telemetry_write_failed' }, 500);
  }
}
