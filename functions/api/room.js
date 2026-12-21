/**
 * Tò He — Pages Function relay cho phòng học liên thiết bị (/api/room).
 *
 * GET  /api/room?pin=123456
 *      -> trạng thái công khai của phòng (chỉ đọc; countdown tự chuyển live nếu phòng đã tồn tại).
 * POST /api/room  body JSON: { pin, action, hostToken?, memberToken?, ...payload }
 *      action: create | reclaim | configure | join | ping | leave | score | start | end | reset
 *
 * Lưu trữ 1 dòng JSON trong D1 (`env.ROOMS`). Không thu thập dữ liệu cá nhân,
 * tự dọn phòng quá hạn TTL 12 giờ và giới hạn 50 thành viên mỗi phòng.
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

const initializedDbs = new WeakSet();
const TOKEN_BYTES = 32;
const HEX_SHA256_RE = /^[0-9a-f]{64}$/i;

function generateToken() {
  const bytes = new Uint8Array(TOKEN_BYTES);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function sha256Hex(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function timingSafeEqualStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function extractToken(value) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 256) return '';
  return trimmed;
}

async function isValidHostToken(state, rawToken) {
  const token = extractToken(rawToken);
  if (!token || !state.hostTokenHash) return false;
  const hash = await sha256Hex(token);
  return timingSafeEqualStr(state.hostTokenHash, hash);
}

async function isValidMemberToken(state, memberId, rawToken) {
  const token = extractToken(rawToken);
  if (!token || !memberId) return false;
  const expectedHash = state.memberTokens?.[memberId];
  if (!expectedHash) return false;
  const hash = await sha256Hex(token);
  return timingSafeEqualStr(expectedHash, hash);
}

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
    hostId: '',
    hostTokenHash: '',
    memberTokens: {},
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

function normalizeLegacyMistakes(rawList) {
  if (!Array.isArray(rawList)) return [];
  const byKey = new Map();
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const itemKey = clampStr(item.itemKey, 80);
    if (!itemKey) continue;
    const label = clampStr(item.label, 120) || itemKey;
    const count = Math.round(clampNum(item.count, 0, 10000, 0));
    if (count <= 0) continue;
    const prev = byKey.get(itemKey);
    if (prev) {
      prev.count += count;
      if (label) prev.label = label;
    } else {
      byKey.set(itemKey, { itemKey, label, count });
    }
  }
  return Array.from(byKey.values())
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

function normalizeState(raw, now) {
  const state = emptyState();
  let transitionedToLive = false;

  if (raw && typeof raw === 'object') {
    if (VALID_PHASES.has(raw.phase)) {
      state.phase = raw.phase;
    }
    state.topic = clampStr(raw.topic, 80) || DEFAULT_TOPIC;
    const faculty = clampStr(raw.faculty, 16).toLowerCase();
    state.faculty = VALID_FACULTIES.has(faculty) ? faculty : DEFAULT_FACULTY;
    const mode = clampStr(raw.mode, 24).toLowerCase();
    state.mode = VALID_MODES.has(mode) ? mode : DEFAULT_MODE;
    state.puzzleId = clampStr(raw.puzzleId, 80);
    state.durationSec = Math.round(
      clampNum(raw.durationSec, MIN_DURATION_SEC, MAX_DURATION_SEC, DEFAULT_DURATION_SEC),
    );
    state.startedAt = Math.round(clampNum(raw.startedAt, 0, Number.MAX_SAFE_INTEGER, 0));
    state.countdownEndsAt = Math.round(
      clampNum(raw.countdownEndsAt, 0, Number.MAX_SAFE_INTEGER, 0),
    );

    if (Array.isArray(raw.members)) {
      state.members = raw.members
        .filter((m) => m && typeof m.id === 'string' && clampStr(m.id, 64))
        .slice(0, MEMBER_CAP)
        .map((m) => ({
          id: clampStr(m.id, 64),
          name: clampStr(m.name, 40) || 'Khách',
          faculty: clampStr(m.faculty, 40),
          isHost: m.isHost === true,
          lastSeen: Math.round(clampNum(m.lastSeen, 0, Number.MAX_SAFE_INTEGER, 0)),
        }));
    }

    if (Array.isArray(raw.scores)) {
      state.scores = raw.scores
        .filter((s) => s && typeof s.id === 'string' && clampStr(s.id, 64))
        .slice(0, MEMBER_CAP)
        .map(normalizeScoreEntry);
    }

    if (raw.memberMistakes && typeof raw.memberMistakes === 'object' && !Array.isArray(raw.memberMistakes)) {
      const normalizedMap = {};
      for (const [memberId, list] of Object.entries(raw.memberMistakes).slice(0, MEMBER_CAP)) {
        const cleanId = clampStr(memberId, 64);
        if (!cleanId) continue;
        const cleanList = normalizeMistakesList(list, SCORE_MISTAKES_CAP);
        if (cleanList.length > 0) {
          normalizedMap[cleanId] = cleanList;
        }
      }
      state.memberMistakes = normalizedMap;
    }

    if (Object.keys(state.memberMistakes).length > 0) {
      state.mistakes = aggregateMistakes(state.memberMistakes);
    } else if (Array.isArray(raw.mistakes)) {
      state.mistakes = normalizeLegacyMistakes(raw.mistakes);
    }

    state.hostId = clampStr(raw.hostId, 64);
    if (typeof raw.hostTokenHash === 'string' && HEX_SHA256_RE.test(raw.hostTokenHash)) {
      state.hostTokenHash = raw.hostTokenHash.toLowerCase();
    }
    if (raw.memberTokens && typeof raw.memberTokens === 'object' && !Array.isArray(raw.memberTokens)) {
      const normalizedTokens = {};
      for (const [memberId, hash] of Object.entries(raw.memberTokens).slice(0, MEMBER_CAP * 2)) {
        const cleanId = clampStr(memberId, 64);
        if (!cleanId) continue;
        if (typeof hash === 'string' && HEX_SHA256_RE.test(hash)) {
          normalizedTokens[cleanId] = hash.toLowerCase();
        }
      }
      state.memberTokens = normalizedTokens;
    }
  }

  state.members = state.members.filter((m) => m.isHost || now - m.lastSeen < MEMBER_STALE_MS);

  if (state.phase === 'countdown' && state.countdownEndsAt > 0 && now >= state.countdownEndsAt) {
    state.phase = 'live';
    state.startedAt = now;
    state.countdownEndsAt = 0;
    transitionedToLive = true;
  }

  return { state, transitionedToLive };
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
      'CREATE TABLE IF NOT EXISTS rooms (pin TEXT PRIMARY KEY, state TEXT NOT NULL, updated_at INTEGER NOT NULL)',
    )
    .run();
  initializedDbs.add(db);
}

async function readRoom(db, pin, now) {
  await ensureSchema(db);
  const row = await db
    .prepare('SELECT state, updated_at FROM rooms WHERE pin = ?1')
    .bind(pin)
    .first();
  let parsed = null;
  if (row && typeof row.state === 'string') {
    try {
      parsed = JSON.parse(row.state);
    } catch {
      parsed = null;
    }
  }
  const { state, transitionedToLive } = normalizeState(parsed, now);
  return { state, persistedAt: row ? row.updated_at : 0, transitionedToLive };
}

async function writeRoom(db, pin, state, now) {
  await ensureSchema(db);
  await db
    .prepare(
      'INSERT INTO rooms (pin, state, updated_at) VALUES (?1, ?2, ?3) ON CONFLICT(pin) DO UPDATE SET state = ?2, updated_at = ?3',
    )
    .bind(pin, JSON.stringify(state), now)
    .run();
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

function upsertMember(state, member, isHost, now) {
  const existing = state.members.find((m) => m.id === member.id);
  if (existing) {
    existing.name = member.name;
    existing.faculty = member.faculty;
    existing.lastSeen = now;
    if (isHost) existing.isHost = true;
    return;
  }
  if (state.members.length >= MEMBER_CAP) return;
  state.members.push({
    id: member.id,
    name: member.name,
    faculty: member.faculty,
    isHost: isHost === true,
    lastSeen: now,
  });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const pin = (url.searchParams.get('pin') || '').replace(/\D/g, '').slice(0, 6);
  const now = Date.now();
  if (!env?.ROOMS) return json({ ok: false, error: 'relay-not-configured' }, 503);
  if (pin.length !== 6) return json({ ok: false, error: 'invalid-pin' }, 400);

  try {
    const { state, persistedAt, transitionedToLive } = await readRoom(env.ROOMS, pin, now);
    if (transitionedToLive && persistedAt > 0) {
      await writeRoom(env.ROOMS, pin, state, now);
    }
    return json({ ok: true, state: toPublicState(state), serverNow: now });
  } catch {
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

  const self = body?.self || {};
  const selfMember = {
    id: clampStr(self.id, 64),
    name: clampStr(self.name, 40) || 'Khách',
    faculty: clampStr(self.faculty, 40),
  };

  try {
    const { state: loadedState, persistedAt } = await readRoom(env.ROOMS, pin, now);
    let state = loadedState;
    const isActiveRoom = persistedAt > 0 && now - persistedAt < ROOM_TTL_MS;
    let issuedHostToken = null;
    let issuedMemberToken = null;

    switch (action) {
      case 'create': {
        if (isActiveRoom) {
          if (!(await isValidHostToken(state, body?.hostToken))) {
            return json({ ok: false, error: 'host-only' }, 403);
          }
        } else {
          state = emptyState();
        }
        issuedHostToken = generateToken();
        state.hostTokenHash = await sha256Hex(issuedHostToken);
        if (selfMember.id) {
          state.hostId = selfMember.id;
          upsertMember(state, selfMember, true, now);
        }
        applyConfig(state, body);
        break;
      }
      case 'reclaim': {
        if (!(await isValidHostToken(state, body?.hostToken))) {
          return json({ ok: false, error: 'host-only' }, 403);
        }
        if (selfMember.id) {
          state.hostId = selfMember.id;
          upsertMember(state, selfMember, true, now);
        }
        break;
      }
      case 'configure': {
        if (!(await isValidHostToken(state, body?.hostToken))) {
          return json({ ok: false, error: 'host-only' }, 403);
        }
        if (state.phase !== 'lobby' && state.phase !== 'ended') {
          return json({ ok: false, error: 'cannot-configure-active-round' }, 409);
        }
        const puzzleChanged = applyConfig(state, body);
        if (puzzleChanged) {
          state.mistakes = [];
          state.memberMistakes = {};
        }
        break;
      }
      case 'join': {
        if (!selfMember.id) return json({ ok: false, error: 'missing-self' }, 400);
        const isExistingHost =
          state.hostId === selfMember.id ||
          state.members.some((m) => m.id === selfMember.id && m.isHost);
        const hasExistingMemberToken = Object.prototype.hasOwnProperty.call(
          state.memberTokens,
          selfMember.id,
        );
        if (isExistingHost) {
          if (!(await isValidHostToken(state, body?.hostToken))) {
            return json({ ok: false, error: 'member-id-taken' }, 403);
          }
        } else if (hasExistingMemberToken) {
          const validMember = await isValidMemberToken(state, selfMember.id, body?.memberToken);
          const validHost = await isValidHostToken(state, body?.hostToken);
          if (!validMember && !validHost) {
            return json({ ok: false, error: 'member-id-taken' }, 403);
          }
        }
        const alreadyInRoom = state.members.some((m) => m.id === selfMember.id);
        if (!alreadyInRoom && state.members.length >= MEMBER_CAP) {
          return json({ ok: false, error: 'room-full' }, 409);
        }
        issuedMemberToken = generateToken();
        state.memberTokens[selfMember.id] = await sha256Hex(issuedMemberToken);
        upsertMember(state, selfMember, isExistingHost, now);
        break;
      }
      case 'ping': {
        if (!selfMember.id) return json({ ok: false, error: 'missing-self' }, 400);
        const isHostCaller = await isValidHostToken(state, body?.hostToken);
        const isMemberCaller = await isValidMemberToken(state, selfMember.id, body?.memberToken);
        const isHostSelf =
          isHostCaller &&
          (state.hostId === selfMember.id ||
            state.members.some((m) => m.id === selfMember.id && m.isHost));
        if (!isMemberCaller && !isHostSelf) {
          return json({ ok: false, error: 'unauthorized' }, 403);
        }
        const member = state.members.find((m) => m.id === selfMember.id);
        if (member) {
          member.lastSeen = now;
        } else if (state.members.length < MEMBER_CAP) {
          upsertMember(state, selfMember, isHostSelf, now);
        }
        break;
      }
      case 'leave': {
        const id = clampStr(body?.id, 64);
        if (!id) return json({ ok: false, error: 'missing-id' }, 400);
        const isHostCaller = await isValidHostToken(state, body?.hostToken);
        const isMemberCaller = await isValidMemberToken(state, id, body?.memberToken);
        if (!isHostCaller && !isMemberCaller) {
          return json({ ok: false, error: 'unauthorized' }, 403);
        }
        state.members = state.members.filter((m) => m.id !== id);
        state.scores = state.scores.filter((s) => s.id !== id);
        if (Object.prototype.hasOwnProperty.call(state.memberTokens, id)) {
          delete state.memberTokens[id];
        }
        if (Object.prototype.hasOwnProperty.call(state.memberMistakes, id)) {
          delete state.memberMistakes[id];
          state.mistakes = aggregateMistakes(state.memberMistakes);
        }
        break;
      }
      case 'score': {
        const entry = body?.entry || {};
        const entryId = clampStr(entry.id, 64);
        if (!entryId) return json({ ok: false, error: 'missing-entry' }, 400);

        const isHostCaller = await isValidHostToken(state, body?.hostToken);
        const isMemberCaller = await isValidMemberToken(state, entryId, body?.memberToken);
        const isHostSelf =
          isHostCaller &&
          (state.hostId === entryId ||
            state.members.some((m) => m.id === entryId && m.isHost));
        if (!isMemberCaller && !isHostSelf) {
          return json({ ok: false, error: 'unauthorized' }, 403);
        }

        const rawAccuracy = entry.accuracy ?? body?.accuracy;
        const rawElapsed = entry.elapsedMs ?? body?.elapsedMs;
        const normalized = normalizeScoreEntry({
          id: entryId,
          name: entry.name,
          faculty: entry.faculty,
          score: Number(entry.score),
          solved: Number(entry.solved),
          accuracy: rawAccuracy !== undefined && rawAccuracy !== null ? Number(rawAccuracy) : undefined,
          elapsedMs: rawElapsed !== undefined && rawElapsed !== null ? Number(rawElapsed) : undefined,
          updatedAt: now,
        });

        const existing = state.scores.findIndex((s) => s.id === normalized.id);
        if (existing === -1) {
          if (state.scores.length < MEMBER_CAP) state.scores.push(normalized);
        } else {
          state.scores[existing] = normalized;
        }

        const rawMistakes = Array.isArray(body?.mistakes)
          ? body.mistakes
          : Array.isArray(entry.mistakes)
            ? entry.mistakes
            : null;
        if (rawMistakes !== null) {
          const cleanMistakes = normalizeMistakesList(rawMistakes, SCORE_MISTAKES_CAP);
          if (cleanMistakes.length > 0) {
            state.memberMistakes[normalized.id] = cleanMistakes;
          } else {
            delete state.memberMistakes[normalized.id];
          }
          state.mistakes = aggregateMistakes(state.memberMistakes);
        }
        break;
      }
      case 'start': {
        if (!(await isValidHostToken(state, body?.hostToken))) {
          return json({ ok: false, error: 'host-only' }, 403);
        }
        applyConfig(state, body);
        state.phase = 'countdown';
        state.countdownEndsAt = now + COUNTDOWN_MS;
        state.startedAt = 0;
        break;
      }
      case 'end': {
        if (!(await isValidHostToken(state, body?.hostToken))) {
          return json({ ok: false, error: 'host-only' }, 403);
        }
        state.phase = 'ended';
        state.countdownEndsAt = 0;
        break;
      }
      case 'reset': {
        if (!(await isValidHostToken(state, body?.hostToken))) {
          return json({ ok: false, error: 'host-only' }, 403);
        }
        state.phase = 'lobby';
        state.scores = [];
        state.mistakes = [];
        state.memberMistakes = {};
        state.startedAt = 0;
        state.countdownEndsAt = 0;
        break;
      }
      default:
        return json({ ok: false, error: 'unknown-action' }, 400);
    }

    await writeRoom(env.ROOMS, pin, state, now);
    if (now % 20 < 2) {
      await env.ROOMS.prepare('DELETE FROM rooms WHERE updated_at < ?1')
        .bind(now - ROOM_TTL_MS)
        .run();
    }
    const responsePayload = { ok: true, state: toPublicState(state), serverNow: now };
    if (issuedHostToken) responsePayload.hostToken = issuedHostToken;
    if (issuedMemberToken) responsePayload.memberToken = issuedMemberToken;
    return json(responsePayload);
  } catch {
    return json({ ok: false, error: 'relay-error' }, 500);
  }
}
