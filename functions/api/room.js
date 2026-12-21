/**
 * Tò He — Pages Function relay cho phòng học liên thiết bị (/api/room).
 *
 * GET  /api/room?pin=123456
 *      -> trạng thái phòng (strictly read-only: ZERO D1 writes / DDL;
 *         lọc active members và tính chuyển pha countdown -> live trong bộ nhớ).
 * POST /api/room  body JSON: { pin, action, ...payload }
 *      action: create | reclaim | configure | join | ping | leave | score | start | end | reset
 *
 * Lưu trữ chuẩn hóa trên 3 bảng trong D1 (`env.ROOMS`):
 *  - `rooms_meta`   (metadata phòng + index `updated_at` cho TTL 12h)
 *  - `room_members` (hiện diện từng thành viên + index `(pin, last_seen)`)
 *  - `room_scores`  (điểm & lỗi từng thành viên, ghi nguyên tử theo từng dòng)
 * Tự dọn phòng quá hạn TTL 12 giờ bất đồng bộ qua `context.waitUntil` và giới hạn 50 thành viên mỗi phòng.
 */

const DEFAULT_TOPIC = 'Thang từ CEFR A2→C2';
const DEFAULT_FACULTY = 'jp';
const DEFAULT_MODE = 'ladder';
const DEFAULT_DURATION_SEC = 60;
const MIN_DURATION_SEC = 30;
const MAX_DURATION_SEC = 300;
const MEMBER_CAP = 50;
const MEMBER_STALE_MS = 15000;
const COUNTDOWN_MS = 3200;
const ROOM_TTL_MS = 12 * 60 * 60 * 1000;
const MISTAKES_CAP = 40;
const SCORE_MISTAKES_CAP = 10;

const VALID_FACULTIES = new Set(['en', 'kr', 'jp', 'fr', 'cn', 'ru']);
const VALID_MODES = new Set(['ladder', 'grid', 'tricontext']);
const VALID_PHASES = new Set(['lobby', 'countdown', 'live', 'ended']);
const VALID_ACTIONS = new Set([
  'create',
  'reclaim',
  'configure',
  'join',
  'ping',
  'leave',
  'score',
  'start',
  'end',
  'reset',
]);

const initializedDbs = new WeakSet();

function clampStr(value, max) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, max);
}

function clampNum(value, min, max, fallback) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function emptyState() {
  return {
    phase: 'lobby',
    topic: DEFAULT_TOPIC,
    faculty: DEFAULT_FACULTY,
    mode: DEFAULT_MODE,
    puzzleId: '',
    durationSec: DEFAULT_DURATION_SEC,
    startedAt: 0,
    countdownEndsAt: 0,
    members: [],
    scores: [],
    mistakes: [],
    memberMistakes: {},
  };
}

function normalizeMistakesList(rawList, maxItems) {
  if (!Array.isArray(rawList)) return [];
  const seen = new Map();
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const itemKey = clampStr(item.itemKey, 80);
    if (!itemKey) continue;
    const label = clampStr(item.label, 120) || itemKey;
    seen.set(itemKey, { itemKey, label });
    if (seen.size >= maxItems) break;
  }
  return Array.from(seen.values());
}

function aggregateMistakes(memberMistakes) {
  const counts = new Map();
  const labels = new Map();
  for (const list of Object.values(memberMistakes)) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (!item || typeof item !== 'object') continue;
      const key = clampStr(item.itemKey, 80);
      if (!key) continue;
      counts.set(key, (counts.get(key) || 0) + 1);
      const label = clampStr(item.label, 120);
      if (label) labels.set(key, label);
    }
  }
  return Array.from(counts.entries())
    .map(([itemKey, count]) => ({
      itemKey,
      label: labels.get(itemKey) || itemKey,
      count,
    }))
    .sort((a, b) => b.count - a.count || a.itemKey.localeCompare(b.itemKey))
    .slice(0, MISTAKES_CAP);
}

function normalizeScoreEntry(s) {
  const entry = {
    id: clampStr(s.id, 64),
    name: clampStr(s.name, 40) || 'Khách',
    faculty: clampStr(s.faculty, 40),
    score: Math.round(clampNum(s.score, 0, 1000000, 0)),
    solved: Math.round(clampNum(s.solved, 0, 1000, 0)),
    updatedAt: Math.round(clampNum(s.updatedAt, 0, Number.MAX_SAFE_INTEGER, 0)),
  };
  if (typeof s.accuracy === 'number' && Number.isFinite(s.accuracy)) {
    entry.accuracy = Math.round(clampNum(s.accuracy, 0, 100, 0) * 10) / 10;
  }
  if (typeof s.elapsedMs === 'number' && Number.isFinite(s.elapsedMs)) {
    entry.elapsedMs = Math.round(clampNum(s.elapsedMs, 0, 3600000, 0));
  }
  return entry;
}

function normalizeMetaRow(metaRow, now) {
  const meta = emptyState();
  if (metaRow && typeof metaRow === 'object') {
    if (VALID_PHASES.has(metaRow.phase)) {
      meta.phase = metaRow.phase;
    }
    meta.topic = clampStr(metaRow.topic, 80) || DEFAULT_TOPIC;
    const faculty = clampStr(metaRow.faculty, 16).toLowerCase();
    meta.faculty = VALID_FACULTIES.has(faculty) ? faculty : DEFAULT_FACULTY;
    const mode = clampStr(metaRow.mode, 24).toLowerCase();
    meta.mode = VALID_MODES.has(mode) ? mode : DEFAULT_MODE;
    meta.puzzleId = clampStr(metaRow.puzzle_id, 80);
    meta.durationSec = Math.round(
      clampNum(Number(metaRow.duration_sec), MIN_DURATION_SEC, MAX_DURATION_SEC, DEFAULT_DURATION_SEC),
    );
    meta.startedAt = Math.round(clampNum(Number(metaRow.started_at), 0, Number.MAX_SAFE_INTEGER, 0));
    meta.countdownEndsAt = Math.round(
      clampNum(Number(metaRow.countdown_ends_at), 0, Number.MAX_SAFE_INTEGER, 0),
    );
  }

  if (meta.phase === 'countdown' && meta.countdownEndsAt > 0 && now >= meta.countdownEndsAt) {
    meta.phase = 'live';
    meta.startedAt = meta.startedAt || meta.countdownEndsAt;
    meta.countdownEndsAt = 0;
  }

  return meta;
}

function assembleRoomState(metaRow, memberRows, scoreRows, now) {
  const state = normalizeMetaRow(metaRow, now);

  if (Array.isArray(memberRows)) {
    state.members = memberRows
      .filter((m) => m && typeof m.member_id === 'string' && clampStr(m.member_id, 64))
      .map((m) => ({
        id: clampStr(m.member_id, 64),
        name: clampStr(m.name, 40) || 'Khách',
        faculty: clampStr(m.faculty, 40),
        isHost: Number(m.is_host) === 1 || m.is_host === true,
        lastSeen: Math.round(clampNum(Number(m.last_seen), 0, Number.MAX_SAFE_INTEGER, 0)),
      }))
      .filter((m) => m.isHost || now - m.lastSeen < MEMBER_STALE_MS)
      .slice(0, MEMBER_CAP);
  }

  if (Array.isArray(scoreRows)) {
    const memberMistakes = {};
    const scores = [];
    for (const row of scoreRows.slice(0, MEMBER_CAP)) {
      if (!row || typeof row.member_id !== 'string') continue;
      const memberId = clampStr(row.member_id, 64);
      if (!memberId) continue;

      scores.push(
        normalizeScoreEntry({
          id: memberId,
          name: row.name,
          faculty: row.faculty,
          score: Number(row.score),
          solved: Number(row.solved),
          accuracy: row.accuracy !== null && row.accuracy !== undefined ? Number(row.accuracy) : undefined,
          elapsedMs: row.elapsed_ms !== null && row.elapsed_ms !== undefined ? Number(row.elapsed_ms) : undefined,
          updatedAt: Number(row.updated_at),
        }),
      );

      if (typeof row.mistakes_json === 'string' && row.mistakes_json.trim()) {
        try {
          const parsed = JSON.parse(row.mistakes_json);
          const cleanList = normalizeMistakesList(parsed, SCORE_MISTAKES_CAP);
          if (cleanList.length > 0) {
            memberMistakes[memberId] = cleanList;
          }
        } catch {
          // Ignore malformed mistakes_json
        }
      }
    }
    state.scores = scores;
    state.memberMistakes = memberMistakes;
    state.mistakes = aggregateMistakes(memberMistakes);
  }

  return state;
}

function toPublicState(state) {
  return {
    phase: state.phase,
    topic: state.topic,
    faculty: state.faculty,
    mode: state.mode,
    puzzleId: state.puzzleId,
    durationSec: state.durationSec,
    startedAt: state.startedAt,
    countdownEndsAt: state.countdownEndsAt,
    members: state.members,
    scores: state.scores,
    mistakes: state.mistakes,
  };
}

function applyConfig(state, payload) {
  const src =
    payload?.config && typeof payload.config === 'object'
      ? { ...payload.config, ...payload }
      : payload || {};
  const prevFaculty = state.faculty;
  const prevMode = state.mode;
  const prevPuzzleId = state.puzzleId;

  if (typeof src.topic === 'string' && src.topic.trim()) {
    state.topic = clampStr(src.topic, 80);
  }
  if (typeof src.faculty === 'string') {
    const f = clampStr(src.faculty, 16).toLowerCase();
    if (VALID_FACULTIES.has(f)) state.faculty = f;
  }
  if (typeof src.mode === 'string') {
    const m = clampStr(src.mode, 24).toLowerCase();
    if (VALID_MODES.has(m)) state.mode = m;
  }
  if (typeof src.puzzleId === 'string') {
    state.puzzleId = clampStr(src.puzzleId, 80);
  }
  if (src.durationSec !== undefined && src.durationSec !== null) {
    const parsedDuration = Number(src.durationSec);
    if (Number.isFinite(parsedDuration)) {
      state.durationSec = Math.round(
        clampNum(parsedDuration, MIN_DURATION_SEC, MAX_DURATION_SEC, state.durationSec),
      );
    }
  }

  return (
    state.faculty !== prevFaculty ||
    state.mode !== prevMode ||
    state.puzzleId !== prevPuzzleId
  );
}

async function ensureSchema(db) {
  if (initializedDbs.has(db)) return;
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS rooms_meta (pin TEXT PRIMARY KEY, phase TEXT NOT NULL, topic TEXT NOT NULL, faculty TEXT NOT NULL, mode TEXT NOT NULL, puzzle_id TEXT NOT NULL, duration_sec INTEGER NOT NULL, started_at INTEGER NOT NULL, countdown_ends_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)',
    )
    .run();
  await db
    .prepare('CREATE INDEX IF NOT EXISTS idx_rooms_meta_updated_at ON rooms_meta(updated_at)')
    .run();
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS room_members (pin TEXT NOT NULL, member_id TEXT NOT NULL, name TEXT NOT NULL, faculty TEXT NOT NULL, is_host INTEGER NOT NULL DEFAULT 0, last_seen INTEGER NOT NULL, PRIMARY KEY (pin, member_id))',
    )
    .run();
  await db
    .prepare(
      'CREATE INDEX IF NOT EXISTS idx_room_members_pin_last_seen ON room_members(pin, last_seen)',
    )
    .run();
  await db
    .prepare(
      "CREATE TABLE IF NOT EXISTS room_scores (pin TEXT NOT NULL, member_id TEXT NOT NULL, name TEXT NOT NULL, faculty TEXT NOT NULL, score INTEGER NOT NULL, solved INTEGER NOT NULL, accuracy REAL, elapsed_ms INTEGER, mistakes_json TEXT NOT NULL DEFAULT '[]', updated_at INTEGER NOT NULL, PRIMARY KEY (pin, member_id))",
    )
    .run();
  initializedDbs.add(db);
}

async function readRoomState(db, pin, now) {
  const staleCutoff = now - MEMBER_STALE_MS;
  const results = await db.batch([
    db
      .prepare(
        'SELECT pin, phase, topic, faculty, mode, puzzle_id, duration_sec, started_at, countdown_ends_at, updated_at FROM rooms_meta WHERE pin = ?1',
      )
      .bind(pin),
    db
      .prepare(
        'SELECT member_id, name, faculty, is_host, last_seen FROM room_members WHERE pin = ?1 AND (is_host = 1 OR last_seen > ?2) ORDER BY is_host DESC, last_seen DESC LIMIT ?3',
      )
      .bind(pin, staleCutoff, MEMBER_CAP),
    db
      .prepare(
        'SELECT member_id, name, faculty, score, solved, accuracy, elapsed_ms, mistakes_json, updated_at FROM room_scores WHERE pin = ?1 LIMIT ?2',
      )
      .bind(pin, MEMBER_CAP),
  ]);

  const metaRow = Array.isArray(results?.[0]?.results) ? results[0].results[0] || null : null;
  const memberRows = Array.isArray(results?.[1]?.results) ? results[1].results : [];
  const scoreRows = Array.isArray(results?.[2]?.results) ? results[2].results : [];

  return assembleRoomState(metaRow, memberRows, scoreRows, now);
}

async function readMetaRow(db, pin) {
  return db
    .prepare(
      'SELECT pin, phase, topic, faculty, mode, puzzle_id, duration_sec, started_at, countdown_ends_at, updated_at FROM rooms_meta WHERE pin = ?1',
    )
    .bind(pin)
    .first();
}

async function upsertRoomMeta(db, pin, meta, now) {
  await db
    .prepare(
      'INSERT INTO rooms_meta (pin, phase, topic, faculty, mode, puzzle_id, duration_sec, started_at, countdown_ends_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10) ON CONFLICT(pin) DO UPDATE SET phase = excluded.phase, topic = excluded.topic, faculty = excluded.faculty, mode = excluded.mode, puzzle_id = excluded.puzzle_id, duration_sec = excluded.duration_sec, started_at = excluded.started_at, countdown_ends_at = excluded.countdown_ends_at, updated_at = excluded.updated_at',
    )
    .bind(
      pin,
      meta.phase,
      meta.topic,
      meta.faculty,
      meta.mode,
      meta.puzzleId,
      meta.durationSec,
      meta.startedAt,
      meta.countdownEndsAt,
      now,
    )
    .run();
}

async function touchRoomMeta(db, pin, now) {
  const def = emptyState();
  await db
    .prepare(
      'INSERT INTO rooms_meta (pin, phase, topic, faculty, mode, puzzle_id, duration_sec, started_at, countdown_ends_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10) ON CONFLICT(pin) DO UPDATE SET updated_at = excluded.updated_at',
    )
    .bind(
      pin,
      def.phase,
      def.topic,
      def.faculty,
      def.mode,
      def.puzzleId,
      def.durationSec,
      def.startedAt,
      def.countdownEndsAt,
      now,
    )
    .run();
}

async function upsertMemberRow(db, pin, member, isHost, now, pingOnly = false) {
  const staleCutoff = now - MEMBER_STALE_MS;
  const sql = pingOnly
    ? 'INSERT INTO room_members (pin, member_id, name, faculty, is_host, last_seen) SELECT ?1, ?2, ?3, ?4, ?5, ?6 WHERE EXISTS (SELECT 1 FROM room_members WHERE pin = ?1 AND member_id = ?2) OR (SELECT COUNT(*) FROM room_members WHERE pin = ?1 AND (is_host = 1 OR last_seen > ?7)) < ?8 ON CONFLICT(pin, member_id) DO UPDATE SET last_seen = excluded.last_seen'
    : 'INSERT INTO room_members (pin, member_id, name, faculty, is_host, last_seen) SELECT ?1, ?2, ?3, ?4, ?5, ?6 WHERE EXISTS (SELECT 1 FROM room_members WHERE pin = ?1 AND member_id = ?2) OR (SELECT COUNT(*) FROM room_members WHERE pin = ?1 AND (is_host = 1 OR last_seen > ?7)) < ?8 ON CONFLICT(pin, member_id) DO UPDATE SET name = excluded.name, faculty = excluded.faculty, is_host = CASE WHEN excluded.is_host = 1 THEN 1 ELSE room_members.is_host END, last_seen = excluded.last_seen';

  await db
    .prepare(sql)
    .bind(pin, member.id, member.name, member.faculty, isHost ? 1 : 0, now, staleCutoff, MEMBER_CAP)
    .run();
}

async function upsertScoreRow(db, pin, normalized, mistakesJsonOrNull) {
  const hasMistakes = mistakesJsonOrNull !== null;
  const sql = hasMistakes
    ? 'INSERT INTO room_scores (pin, member_id, name, faculty, score, solved, accuracy, elapsed_ms, mistakes_json, updated_at) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10 WHERE EXISTS (SELECT 1 FROM room_scores WHERE pin = ?1 AND member_id = ?2) OR (SELECT COUNT(*) FROM room_scores WHERE pin = ?1) < ?11 ON CONFLICT(pin, member_id) DO UPDATE SET name = excluded.name, faculty = excluded.faculty, score = excluded.score, solved = excluded.solved, accuracy = excluded.accuracy, elapsed_ms = excluded.elapsed_ms, mistakes_json = excluded.mistakes_json, updated_at = excluded.updated_at'
    : 'INSERT INTO room_scores (pin, member_id, name, faculty, score, solved, accuracy, elapsed_ms, mistakes_json, updated_at) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10 WHERE EXISTS (SELECT 1 FROM room_scores WHERE pin = ?1 AND member_id = ?2) OR (SELECT COUNT(*) FROM room_scores WHERE pin = ?1) < ?11 ON CONFLICT(pin, member_id) DO UPDATE SET name = excluded.name, faculty = excluded.faculty, score = excluded.score, solved = excluded.solved, accuracy = excluded.accuracy, elapsed_ms = excluded.elapsed_ms, updated_at = excluded.updated_at';

  await db
    .prepare(sql)
    .bind(
      pin,
      normalized.id,
      normalized.name,
      normalized.faculty,
      normalized.score,
      normalized.solved,
      normalized.accuracy !== undefined ? normalized.accuracy : null,
      normalized.elapsedMs !== undefined ? normalized.elapsedMs : null,
      hasMistakes ? mistakesJsonOrNull : '[]',
      normalized.updatedAt,
      MEMBER_CAP,
    )
    .run();
}

function scheduleTtlCleanup(context, db, now) {
  const cutoff = now - ROOM_TTL_MS;
  const prunePromise = db
    .batch([
      db
        .prepare(
          'DELETE FROM room_members WHERE last_seen < ?1 OR pin IN (SELECT pin FROM rooms_meta WHERE updated_at < ?1)',
        )
        .bind(cutoff),
      db
        .prepare(
          'DELETE FROM room_scores WHERE updated_at < ?1 OR pin IN (SELECT pin FROM rooms_meta WHERE updated_at < ?1)',
        )
        .bind(cutoff),
      db.prepare('DELETE FROM rooms_meta WHERE updated_at < ?1').bind(cutoff),
    ])
    .catch((err) => console.error('[api/room] TTL prune error:', err));

  if (typeof context.waitUntil === 'function') {
    context.waitUntil(prunePromise);
  }
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

/**
 * GET /api/room?pin=123456
 * Strictly read-only (ZERO D1 writes — not even DDL on cold start).
 */
export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const pin = (url.searchParams.get('pin') || '').replace(/\D/g, '').slice(0, 6);
  const now = Date.now();
  if (!env?.ROOMS) return json({ ok: false, error: 'relay-not-configured' }, 503);
  if (pin.length !== 6) return json({ ok: false, error: 'invalid-pin' }, 400);

  try {
    const state = await readRoomState(env.ROOMS, pin, now);
    return json({ ok: true, state: toPublicState(state), serverNow: now });
  } catch (err) {
    const msg = String(err?.message || err || '');
    if (/no such table/i.test(msg)) {
      return json({ ok: true, state: toPublicState(emptyState()), serverNow: now });
    }
    return json({ ok: false, error: 'relay-error' }, 500);
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const now = Date.now();
  if (!env?.ROOMS) return json({ ok: false, error: 'relay-not-configured' }, 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'invalid-json' }, 400);
  }

  const pin = (clampStr(body?.pin, 6) || '').replace(/\D/g, '').slice(0, 6);
  const action = clampStr(body?.action, 16);
  if (pin.length !== 6) return json({ ok: false, error: 'invalid-pin' }, 400);
  if (!VALID_ACTIONS.has(action)) return json({ ok: false, error: 'unknown-action' }, 400);

  const self = body?.self || {};
  const selfMember = {
    id: clampStr(self.id, 64),
    name: clampStr(self.name, 40) || 'Khách',
    faculty: clampStr(self.faculty, 40),
  };

  try {
    await ensureSchema(env.ROOMS);

    switch (action) {
      case 'create': {
        const meta = normalizeMetaRow(await readMetaRow(env.ROOMS, pin), now);
        applyConfig(meta, body);
        await upsertRoomMeta(env.ROOMS, pin, meta, now);
        if (selfMember.id) {
          await upsertMemberRow(env.ROOMS, pin, selfMember, true, now, false);
        }
        break;
      }
      case 'reclaim': {
        await touchRoomMeta(env.ROOMS, pin, now);
        if (selfMember.id) {
          await upsertMemberRow(env.ROOMS, pin, selfMember, true, now, false);
        }
        break;
      }
      case 'configure': {
        if (selfMember.id) {
          const caller = await env.ROOMS.prepare(
            'SELECT is_host, last_seen FROM room_members WHERE pin = ?1 AND member_id = ?2',
          )
            .bind(pin, selfMember.id)
            .first();
          const callerActive =
            caller &&
            (Number(caller.is_host) === 1 ||
              caller.is_host === true ||
              now - Number(caller.last_seen) < MEMBER_STALE_MS);
          if (callerActive && Number(caller.is_host) !== 1 && caller.is_host !== true) {
            return json({ ok: false, error: 'host-only' }, 403);
          }
        }
        const meta = normalizeMetaRow(await readMetaRow(env.ROOMS, pin), now);
        if (meta.phase !== 'lobby' && meta.phase !== 'ended') {
          return json({ ok: false, error: 'cannot-configure-active-round' }, 409);
        }
        const puzzleChanged = applyConfig(meta, body);
        await upsertRoomMeta(env.ROOMS, pin, meta, now);
        if (puzzleChanged) {
          await env.ROOMS.prepare("UPDATE room_scores SET mistakes_json = '[]' WHERE pin = ?1")
            .bind(pin)
            .run();
        }
        break;
      }
      case 'join': {
        if (!selfMember.id) return json({ ok: false, error: 'missing-self' }, 400);
        await touchRoomMeta(env.ROOMS, pin, now);
        await upsertMemberRow(env.ROOMS, pin, selfMember, false, now, false);
        break;
      }
      case 'ping': {
        if (selfMember.id) {
          await upsertMemberRow(env.ROOMS, pin, selfMember, false, now, true);
        }
        break;
      }
      case 'leave': {
        const id = clampStr(body?.id, 64);
        if (id) {
          await env.ROOMS.batch([
            env.ROOMS.prepare('DELETE FROM room_members WHERE pin = ?1 AND member_id = ?2').bind(
              pin,
              id,
            ),
            env.ROOMS.prepare('DELETE FROM room_scores WHERE pin = ?1 AND member_id = ?2').bind(
              pin,
              id,
            ),
          ]);
        }
        break;
      }
      case 'score': {
        const entry = body?.entry || {};
        const entryId = clampStr(entry.id, 64);
        if (!entryId) return json({ ok: false, error: 'missing-entry' }, 400);

        const rawAccuracy = entry.accuracy ?? body?.accuracy;
        const rawElapsed = entry.elapsedMs ?? body?.elapsedMs;
        const normalized = normalizeScoreEntry({
          id: entryId,
          name: entry.name,
          faculty: entry.faculty,
          score: Number(entry.score),
          solved: Number(entry.solved),
          accuracy:
            rawAccuracy !== undefined && rawAccuracy !== null ? Number(rawAccuracy) : undefined,
          elapsedMs:
            rawElapsed !== undefined && rawElapsed !== null ? Number(rawElapsed) : undefined,
          updatedAt: now,
        });

        const rawMistakes = Array.isArray(body?.mistakes)
          ? body.mistakes
          : Array.isArray(entry.mistakes)
            ? entry.mistakes
            : null;
        const mistakesJsonOrNull =
          rawMistakes !== null
            ? JSON.stringify(normalizeMistakesList(rawMistakes, SCORE_MISTAKES_CAP))
            : null;

        await upsertScoreRow(env.ROOMS, pin, normalized, mistakesJsonOrNull);
        break;
      }
      case 'start': {
        const meta = normalizeMetaRow(await readMetaRow(env.ROOMS, pin), now);
        applyConfig(meta, body);
        meta.phase = 'countdown';
        meta.countdownEndsAt = now + COUNTDOWN_MS;
        meta.startedAt = 0;
        await upsertRoomMeta(env.ROOMS, pin, meta, now);
        break;
      }
      case 'end': {
        const meta = normalizeMetaRow(await readMetaRow(env.ROOMS, pin), now);
        meta.phase = 'ended';
        meta.countdownEndsAt = 0;
        await upsertRoomMeta(env.ROOMS, pin, meta, now);
        break;
      }
      case 'reset': {
        const meta = normalizeMetaRow(await readMetaRow(env.ROOMS, pin), now);
        meta.phase = 'lobby';
        meta.startedAt = 0;
        meta.countdownEndsAt = 0;
        await env.ROOMS.batch([
          env.ROOMS.prepare(
            'INSERT INTO rooms_meta (pin, phase, topic, faculty, mode, puzzle_id, duration_sec, started_at, countdown_ends_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10) ON CONFLICT(pin) DO UPDATE SET phase = excluded.phase, topic = excluded.topic, faculty = excluded.faculty, mode = excluded.mode, puzzle_id = excluded.puzzle_id, duration_sec = excluded.duration_sec, started_at = excluded.started_at, countdown_ends_at = excluded.countdown_ends_at, updated_at = excluded.updated_at',
          ).bind(
            pin,
            meta.phase,
            meta.topic,
            meta.faculty,
            meta.mode,
            meta.puzzleId,
            meta.durationSec,
            meta.startedAt,
            meta.countdownEndsAt,
            now,
          ),
          env.ROOMS.prepare('DELETE FROM room_scores WHERE pin = ?1').bind(pin),
        ]);
        break;
      }
    }

    scheduleTtlCleanup(context, env.ROOMS, now);

    const state = await readRoomState(env.ROOMS, pin, now);
    return json({ ok: true, state: toPublicState(state), serverNow: now });
  } catch {
    return json({ ok: false, error: 'relay-error' }, 500);
  }
}
