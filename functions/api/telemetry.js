/**
 * Tò He — Real Live Telemetry, Faculty Cup & 3s Student Feedback (/api/telemetry).
 *
 * GET  /api/telemetry -> tổng hợp số liệu ẩn danh phiên luyện tập ngôn ngữ.
 * GET  /api/telemetry?kind=sculpt_perf -> daily aggregated 3D sculpt performance rollups.
 * POST /api/telemetry -> ghi nhận phiên chơi (kind: 'session'), khảo sát 3s (kind: 'feedback'),
 *                        hoặc tổng hợp histogram hiệu năng 3D sculpt (kind: 'sculpt_perf').
 */

const RATE_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = 60;

const SCULPT_PERF_SCHEMA_VERSION = 1;
const SCULPT_PERF_MAX_BYTES = 2048;
const SCULPT_PERF_BIN_COUNT = 8;
const SCULPT_PERF_MAX_BIN_VALUE = 1_000_000;
const SCULPT_PERF_MAX_SLOW_TRIGGERS = 100_000;
const SCULPT_PERF_MAX_CONTEXT_EVENTS = 1_000;
const SCULPT_PERF_BUILD_RE = /^[a-zA-Z0-9._-]{1,24}$/;

const SCULPT_PERF_ALLOWED_KEYS = new Set([
  'kind',
  'schemaVersion',
  'buildVersion',
  'sculptMode',
  'qualityTier',
  'deviceClass',
  'provenance',
  'startupBins',
  'rafBins',
  'strokeBins',
  'slowFrameTriggers',
  'contextLostCount',
  'contextRestoredCount',
]);

const SCULPT_PERF_MODES = new Set(['classic_3d', 'volumetric_sdf', 'fallback_2d']);
const SCULPT_PERF_QUALITY_TIERS = new Set(['low', 'balanced', 'detailed', 'high']);
const SCULPT_PERF_DEVICE_CLASSES = new Set([
  'mobile_dpr1',
  'mobile_dpr2',
  'mobile_dpr3',
  'tablet',
  'desktop',
]);
const SCULPT_PERF_PROVENANCES = new Set([
  'actual_handset_field',
  'actual_handset_local',
  'simulated_mobile_playwright_swiftshader',
  'replayed_node_cpu',
]);

function isValidSculptBinArray(arr) {
  if (!Array.isArray(arr) || arr.length !== SCULPT_PERF_BIN_COUNT) return false;
  for (let i = 0; i < arr.length; i += 1) {
    const v = arr[i];
    if (
      typeof v !== 'number' ||
      !Number.isInteger(v) ||
      v < 0 ||
      v > SCULPT_PERF_MAX_BIN_VALUE
    ) {
      return false;
    }
  }
  return true;
}

export function validateSculptPerfPayload(body, rawByteLen = 0) {
  if (rawByteLen > SCULPT_PERF_MAX_BYTES) {
    return { ok: false, error: 'payload_too_large' };
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'invalid_payload' };
  }

  const keys = Object.keys(body);
  for (let i = 0; i < keys.length; i += 1) {
    if (!SCULPT_PERF_ALLOWED_KEYS.has(keys[i])) {
      return { ok: false, error: `unknown_field:${keys[i]}` };
    }
  }

  if (body.kind !== 'sculpt_perf') {
    return { ok: false, error: 'invalid_kind' };
  }
  if (body.schemaVersion !== SCULPT_PERF_SCHEMA_VERSION) {
    return { ok: false, error: 'invalid_schema_version' };
  }
  if (typeof body.buildVersion !== 'string' || !SCULPT_PERF_BUILD_RE.test(body.buildVersion)) {
    return { ok: false, error: 'invalid_build_version' };
  }
  if (typeof body.sculptMode !== 'string' || !SCULPT_PERF_MODES.has(body.sculptMode)) {
    return { ok: false, error: 'invalid_sculpt_mode' };
  }
  if (typeof body.qualityTier !== 'string' || !SCULPT_PERF_QUALITY_TIERS.has(body.qualityTier)) {
    return { ok: false, error: 'invalid_quality_tier' };
  }
  if (typeof body.deviceClass !== 'string' || !SCULPT_PERF_DEVICE_CLASSES.has(body.deviceClass)) {
    return { ok: false, error: 'invalid_device_class' };
  }
  if (typeof body.provenance !== 'string' || !SCULPT_PERF_PROVENANCES.has(body.provenance)) {
    return { ok: false, error: 'invalid_provenance' };
  }
  if (!isValidSculptBinArray(body.startupBins)) {
    return { ok: false, error: 'invalid_startup_bins' };
  }
  if (!isValidSculptBinArray(body.rafBins)) {
    return { ok: false, error: 'invalid_raf_bins' };
  }
  if (!isValidSculptBinArray(body.strokeBins)) {
    return { ok: false, error: 'invalid_stroke_bins' };
  }
  if (
    typeof body.slowFrameTriggers !== 'number' ||
    !Number.isInteger(body.slowFrameTriggers) ||
    body.slowFrameTriggers < 0 ||
    body.slowFrameTriggers > SCULPT_PERF_MAX_SLOW_TRIGGERS
  ) {
    return { ok: false, error: 'invalid_slow_frame_triggers' };
  }
  if (
    typeof body.contextLostCount !== 'number' ||
    !Number.isInteger(body.contextLostCount) ||
    body.contextLostCount < 0 ||
    body.contextLostCount > SCULPT_PERF_MAX_CONTEXT_EVENTS
  ) {
    return { ok: false, error: 'invalid_context_lost_count' };
  }
  if (
    typeof body.contextRestoredCount !== 'number' ||
    !Number.isInteger(body.contextRestoredCount) ||
    body.contextRestoredCount < 0 ||
    body.contextRestoredCount > SCULPT_PERF_MAX_CONTEXT_EVENTS
  ) {
    return { ok: false, error: 'invalid_context_restored_count' };
  }

  return {
    ok: true,
    payload: {
      buildVersion: body.buildVersion,
      sculptMode: body.sculptMode,
      qualityTier: body.qualityTier,
      deviceClass: body.deviceClass,
      provenance: body.provenance,
      startupBins: body.startupBins,
      rafBins: body.rafBins,
      strokeBins: body.strokeBins,
      slowFrameTriggers: body.slowFrameTriggers,
      contextLostCount: body.contextLostCount,
      contextRestoredCount: body.contextRestoredCount,
    },
  };
}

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
      'CREATE TABLE IF NOT EXISTS student_feedback (id TEXT PRIMARY KEY, anon_code TEXT, faculty TEXT NOT NULL, learned_new INTEGER NOT NULL, comment TEXT, created_at INTEGER NOT NULL)',
    )
    .run();
  await db
    .prepare(
      'CREATE INDEX IF NOT EXISTS idx_student_feedback_created ON student_feedback(created_at DESC)',
    )
    .run();
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS sculpt_perf_daily_rollups (
        day_utc TEXT NOT NULL,
        build_version TEXT NOT NULL,
        sculpt_mode TEXT NOT NULL,
        quality_tier TEXT NOT NULL,
        device_class TEXT NOT NULL,
        provenance TEXT NOT NULL,
        sessions_count INTEGER NOT NULL DEFAULT 0,
        startup_b0 INTEGER NOT NULL DEFAULT 0,
        startup_b1 INTEGER NOT NULL DEFAULT 0,
        startup_b2 INTEGER NOT NULL DEFAULT 0,
        startup_b3 INTEGER NOT NULL DEFAULT 0,
        startup_b4 INTEGER NOT NULL DEFAULT 0,
        startup_b5 INTEGER NOT NULL DEFAULT 0,
        startup_b6 INTEGER NOT NULL DEFAULT 0,
        startup_b7 INTEGER NOT NULL DEFAULT 0,
        raf_b0 INTEGER NOT NULL DEFAULT 0,
        raf_b1 INTEGER NOT NULL DEFAULT 0,
        raf_b2 INTEGER NOT NULL DEFAULT 0,
        raf_b3 INTEGER NOT NULL DEFAULT 0,
        raf_b4 INTEGER NOT NULL DEFAULT 0,
        raf_b5 INTEGER NOT NULL DEFAULT 0,
        raf_b6 INTEGER NOT NULL DEFAULT 0,
        raf_b7 INTEGER NOT NULL DEFAULT 0,
        stroke_b0 INTEGER NOT NULL DEFAULT 0,
        stroke_b1 INTEGER NOT NULL DEFAULT 0,
        stroke_b2 INTEGER NOT NULL DEFAULT 0,
        stroke_b3 INTEGER NOT NULL DEFAULT 0,
        stroke_b4 INTEGER NOT NULL DEFAULT 0,
        stroke_b5 INTEGER NOT NULL DEFAULT 0,
        stroke_b6 INTEGER NOT NULL DEFAULT 0,
        stroke_b7 INTEGER NOT NULL DEFAULT 0,
        slow_frame_triggers INTEGER NOT NULL DEFAULT 0,
        context_lost_count INTEGER NOT NULL DEFAULT 0,
        context_restored_count INTEGER NOT NULL DEFAULT 0,
        updated_at INTEGER NOT NULL,
        PRIMARY KEY (day_utc, build_version, sculpt_mode, quality_tier, device_class, provenance)
      )`,
    )
    .run();
  await db
    .prepare(
      'CREATE INDEX IF NOT EXISTS idx_sculpt_perf_rollups_day ON sculpt_perf_daily_rollups(day_utc DESC)',
    )
    .run();
  initializedDbs.add(db);
}

export async function onRequestGet(context) {
  const { env, request } = context;
  if (!env?.ROOMS) return json({ ok: false, error: 'db_not_configured' }, 503);

  try {
    await ensureSchema(env.ROOMS);

    const reqKind = request?.url
      ? new URL(request.url).searchParams.get('kind')?.trim().toLowerCase()
      : '';

    if (reqKind === 'sculpt_perf') {
      const rollupRes = await env.ROOMS.prepare(
        `SELECT
          day_utc, build_version, sculpt_mode, quality_tier, device_class, provenance,
          sessions_count,
          startup_b0, startup_b1, startup_b2, startup_b3, startup_b4, startup_b5, startup_b6, startup_b7,
          raf_b0, raf_b1, raf_b2, raf_b3, raf_b4, raf_b5, raf_b6, raf_b7,
          stroke_b0, stroke_b1, stroke_b2, stroke_b3, stroke_b4, stroke_b5, stroke_b6, stroke_b7,
          slow_frame_triggers, context_lost_count, context_restored_count, updated_at
        FROM sculpt_perf_daily_rollups
        ORDER BY day_utc DESC, sessions_count DESC
        LIMIT 100`,
      ).all();

      const rollups = (Array.isArray(rollupRes?.results) ? rollupRes.results : []).map((row) => ({
        dayUtc: row.day_utc,
        buildVersion: row.build_version,
        sculptMode: row.sculpt_mode,
        qualityTier: row.quality_tier,
        deviceClass: row.device_class,
        provenance: row.provenance,
        sessionsCount: Number(row.sessions_count) || 0,
        startupBins: [
          Number(row.startup_b0) || 0,
          Number(row.startup_b1) || 0,
          Number(row.startup_b2) || 0,
          Number(row.startup_b3) || 0,
          Number(row.startup_b4) || 0,
          Number(row.startup_b5) || 0,
          Number(row.startup_b6) || 0,
          Number(row.startup_b7) || 0,
        ],
        rafBins: [
          Number(row.raf_b0) || 0,
          Number(row.raf_b1) || 0,
          Number(row.raf_b2) || 0,
          Number(row.raf_b3) || 0,
          Number(row.raf_b4) || 0,
          Number(row.raf_b5) || 0,
          Number(row.raf_b6) || 0,
          Number(row.raf_b7) || 0,
        ],
        strokeBins: [
          Number(row.stroke_b0) || 0,
          Number(row.stroke_b1) || 0,
          Number(row.stroke_b2) || 0,
          Number(row.stroke_b3) || 0,
          Number(row.stroke_b4) || 0,
          Number(row.stroke_b5) || 0,
          Number(row.stroke_b6) || 0,
          Number(row.stroke_b7) || 0,
        ],
        slowFrameTriggers: Number(row.slow_frame_triggers) || 0,
        contextLostCount: Number(row.context_lost_count) || 0,
        contextRestoredCount: Number(row.context_restored_count) || 0,
        updatedAt: Number(row.updated_at) || 0,
      }));

      return json({ ok: true, kind: 'sculpt_perf', rollups });
    }

    const [summaryRow, cupRes, trendRes, feedbackRes, sessionsRes] = await Promise.all([
      env.ROOMS.prepare(
        'SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END), 0) AS completed_count, COALESCE(ROUND(AVG(duration_sec)), 0) AS avg_duration, ROUND(AVG(confidence), 1) AS avg_confidence, ROUND(AVG(first_try_accuracy), 1) AS avg_first_try, ROUND(AVG(retry_accuracy), 1) AS avg_retry FROM telemetry_sessions',
      ).first(),
      env.ROOMS.prepare(
        'SELECT faculty, COUNT(*) AS sessions, COALESCE(ROUND(AVG(score)), 0) AS avg_score, COALESCE(SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END), 0) AS figurines_sculpted FROM telemetry_sessions GROUP BY faculty ORDER BY figurines_sculpted DESC, avg_score DESC, sessions DESC LIMIT 20',
      ).all(),
      env.ROOMS.prepare(
        "SELECT date(created_at / 1000, 'unixepoch') AS date, COUNT(*) AS sessions FROM telemetry_sessions GROUP BY date ORDER BY date DESC LIMIT 14",
      ).all(),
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

    return json({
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
      facultyCup,
      dailyTrend,
      recentFeedback,
      recentSessions,
    });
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

  let rawText = '';
  let body;
  try {
    rawText = await request.text();
    body = JSON.parse(rawText);
  } catch {
    return json({ ok: false, error: 'invalid_json' }, 400);
  }

  const kind = clampStr(body?.kind, 24).toLowerCase();

  try {
    await ensureSchema(env.ROOMS);

    if (kind === 'sculpt_perf') {
      const rawByteLen = new TextEncoder().encode(rawText).length;
      const validated = validateSculptPerfPayload(body, rawByteLen);
      if (!validated.ok) {
        return json({ ok: false, error: validated.error }, 400);
      }
      const p = validated.payload;
      const dayUtc = new Date(now).toISOString().slice(0, 10);

      await env.ROOMS.prepare(
        `INSERT INTO sculpt_perf_daily_rollups (
          day_utc, build_version, sculpt_mode, quality_tier, device_class, provenance,
          sessions_count,
          startup_b0, startup_b1, startup_b2, startup_b3, startup_b4, startup_b5, startup_b6, startup_b7,
          raf_b0, raf_b1, raf_b2, raf_b3, raf_b4, raf_b5, raf_b6, raf_b7,
          stroke_b0, stroke_b1, stroke_b2, stroke_b3, stroke_b4, stroke_b5, stroke_b6, stroke_b7,
          slow_frame_triggers, context_lost_count, context_restored_count, updated_at
        ) VALUES (
          ?1, ?2, ?3, ?4, ?5, ?6,
          1,
          ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14,
          ?15, ?16, ?17, ?18, ?19, ?20, ?21, ?22,
          ?23, ?24, ?25, ?26, ?27, ?28, ?29, ?30,
          ?31, ?32, ?33, ?34
        )
        ON CONFLICT(day_utc, build_version, sculpt_mode, quality_tier, device_class, provenance)
        DO UPDATE SET
          sessions_count = sessions_count + 1,
          startup_b0 = startup_b0 + excluded.startup_b0,
          startup_b1 = startup_b1 + excluded.startup_b1,
          startup_b2 = startup_b2 + excluded.startup_b2,
          startup_b3 = startup_b3 + excluded.startup_b3,
          startup_b4 = startup_b4 + excluded.startup_b4,
          startup_b5 = startup_b5 + excluded.startup_b5,
          startup_b6 = startup_b6 + excluded.startup_b6,
          startup_b7 = startup_b7 + excluded.startup_b7,
          raf_b0 = raf_b0 + excluded.raf_b0,
          raf_b1 = raf_b1 + excluded.raf_b1,
          raf_b2 = raf_b2 + excluded.raf_b2,
          raf_b3 = raf_b3 + excluded.raf_b3,
          raf_b4 = raf_b4 + excluded.raf_b4,
          raf_b5 = raf_b5 + excluded.raf_b5,
          raf_b6 = raf_b6 + excluded.raf_b6,
          raf_b7 = raf_b7 + excluded.raf_b7,
          stroke_b0 = stroke_b0 + excluded.stroke_b0,
          stroke_b1 = stroke_b1 + excluded.stroke_b1,
          stroke_b2 = stroke_b2 + excluded.stroke_b2,
          stroke_b3 = stroke_b3 + excluded.stroke_b3,
          stroke_b4 = stroke_b4 + excluded.stroke_b4,
          stroke_b5 = stroke_b5 + excluded.stroke_b5,
          stroke_b6 = stroke_b6 + excluded.stroke_b6,
          stroke_b7 = stroke_b7 + excluded.stroke_b7,
          slow_frame_triggers = slow_frame_triggers + excluded.slow_frame_triggers,
          context_lost_count = context_lost_count + excluded.context_lost_count,
          context_restored_count = context_restored_count + excluded.context_restored_count,
          updated_at = excluded.updated_at`,
      )
        .bind(
          dayUtc,
          p.buildVersion,
          p.sculptMode,
          p.qualityTier,
          p.deviceClass,
          p.provenance,
          p.startupBins[0],
          p.startupBins[1],
          p.startupBins[2],
          p.startupBins[3],
          p.startupBins[4],
          p.startupBins[5],
          p.startupBins[6],
          p.startupBins[7],
          p.rafBins[0],
          p.rafBins[1],
          p.rafBins[2],
          p.rafBins[3],
          p.rafBins[4],
          p.rafBins[5],
          p.rafBins[6],
          p.rafBins[7],
          p.strokeBins[0],
          p.strokeBins[1],
          p.strokeBins[2],
          p.strokeBins[3],
          p.strokeBins[4],
          p.strokeBins[5],
          p.strokeBins[6],
          p.strokeBins[7],
          p.slowFrameTriggers,
          p.contextLostCount,
          p.contextRestoredCount,
          now,
        )
        .run();

      return json({
        ok: true,
        kind: 'sculpt_perf',
        dayUtc,
        provenance: p.provenance,
        updatedAt: now,
      });
    }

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
