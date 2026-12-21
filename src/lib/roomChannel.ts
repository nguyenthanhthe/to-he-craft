'use client';

/**
 * Tò He — Phòng học PIN/QR (v3): RELAY LIÊN THIẾT BỊ qua Cloudflare D1 + Live Showdown.
 *
 * Kiến trúc hai tầng:
 *  - Relay (production): mọi hành động POST /api/room (D1 là nguồn sự thật),
 *    poll GET mỗi 1.6s (kèm ping giữ kết nối) → điện thoại quét QR của giáo viên
 *    vào được phòng trên máy chiếu, đồng bộ khoa/chế độ/bài đố/bẫy sắc thái.
 *  - Local echo (BroadcastChannel): fan-out tức thì giữa các tab CÙNG trình duyệt,
 *    giảm cảm giác trễ khi demo trên một máy.
 *  - Fallback: khi /api/room không khả dụng (next dev không chạy Functions,
 *    mất mạng) → tự chuyển chế độ BroadcastChannel thuần, không sập.
 */

import type { FacultyTrackId } from '@/data/ulisMultilangData';
import { buildStudyPinUrl } from '@/lib/routes';

export type RoomPhase = 'lobby' | 'countdown' | 'live' | 'ended';
export type RoomGameMode = 'ladder' | 'grid' | 'tricontext';

export interface RoomConfig {
  topic: string;
  faculty: FacultyTrackId;
  mode: RoomGameMode;
  puzzleId: string;
  durationSec: number;
}

export interface RoomMistakeStat {
  itemKey: string;
  label: string;
  count: number;
}

export interface RoomSelf {
  id: string;
  name: string;
  faculty: string;
}

export interface RoomMember {
  id: string;
  name: string;
  faculty: string;
  isHost: boolean;
}

export interface RoomScoreEntry {
  id: string;
  name: string;
  faculty: string;
  score: number;
  solved: number;
  accuracy?: number;
  elapsedMs?: number;
  updatedAt: number;
}

export interface RoomSnapshot {
  pin: string;
  selfId: string;
  isHost: boolean;
  /** Relay: server trả lời trong 8s gần nhất. Local: Host còn phát roster. */
  connected: boolean;
  phase: RoomPhase;
  topic: string;
  faculty: FacultyTrackId;
  mode: RoomGameMode;
  puzzleId: string;
  durationSec: number;
  startedAt: number;
  countdownEndsAt: number;
  members: RoomMember[];
  scores: RoomScoreEntry[];
  mistakes: RoomMistakeStat[];
}

type RoomMessage =
  | { type: 'join'; self: RoomSelf }
  | { type: 'ping'; id: string; name: string; faculty: string }
  | { type: 'leave'; id: string }
  | {
      type: 'roster';
      members: RoomMember[];
      scores: RoomScoreEntry[];
      mistakes?: RoomMistakeStat[];
      phase: RoomPhase;
      topic: string;
      faculty: FacultyTrackId;
      mode: RoomGameMode;
      puzzleId: string;
      durationSec: number;
      startedAt: number;
      countdownEndsAt: number;
    }
  | {
      type: 'score';
      id: string;
      name: string;
      faculty: string;
      score: number;
      solved: number;
      accuracy?: number;
      elapsedMs?: number;
      updatedAt: number;
      mistakes?: Array<{ itemKey: string; label: string }>;
    }
  | { type: 'state'; state: ServerState };

interface ServerState {
  phase: RoomPhase;
  topic: string;
  faculty?: FacultyTrackId;
  mode?: RoomGameMode;
  puzzleId?: string;
  durationSec?: number;
  startedAt?: number;
  countdownEndsAt: number;
  members: RoomMember[];
  scores: RoomScoreEntry[];
  mistakes?: RoomMistakeStat[];
}

interface RoomSession {
  pin: string;
  self: RoomSelf;
  isHost: boolean;
  mode: 'relay' | 'local';
}

const SESSION_KEY = 'tohe-room-session';
const RELAY_URL = '/api/room';
const POLL_MS = 1600;
const POLL_TIMEOUT_MS = 5000;
const POLL_MAX_BACKOFF_MS = 4800;
const RELAY_CONNECTED_MS = 8000;
const GUEST_PRUNE_MS = 8000;
const LOCAL_HOST_SILENCE_MS = 12000;
const MEMBER_CAP = 50;
const MISTAKE_CAP = 40;

const VALID_FACULTIES = new Set<FacultyTrackId>(['en', 'kr', 'jp', 'fr', 'cn', 'ru']);
const VALID_MODES = new Set<RoomGameMode>(['ladder', 'grid', 'tricontext']);

function isValidFaculty(value: unknown): value is FacultyTrackId {
  return typeof value === 'string' && VALID_FACULTIES.has(value as FacultyTrackId);
}

function isValidMode(value: unknown): value is RoomGameMode {
  return typeof value === 'string' && VALID_MODES.has(value as RoomGameMode);
}

interface HostMember extends RoomMember {
  lastSeen: number;
}

/* ============================ Module state ============================ */

const listeners = new Set<() => void>();
let session: RoomSession | null = null;
let channel: BroadcastChannel | null = null;

/* Mirror trạng thái phòng (relay: từ server; local: host-authoritative). */
let members = new Map<string, HostMember>();
let scores = new Map<string, RoomScoreEntry>();
let mistakesMap = new Map<string, RoomMistakeStat>();
let phase: RoomPhase = 'lobby';
let topic = 'Thang từ CEFR A2→C2';
let faculty: FacultyTrackId = 'en';
let mode: RoomGameMode = 'ladder';
let puzzleId = 'ladder-04';
let durationSec = 60;
let startedAt = 0;
let countdownEndsAt = 0;
let lastRosterAt = 0; // local: roster từ Host gần nhất
let lastRelayOkAt = 0; // relay: server trả lời OK gần nhất

let pollTimer: number | null = null;
let pollAbortController: AbortController | null = null;
let pollInFlight = false;
let consecutivePollFailures = 0;
let sessionEpoch = 0;
let visibilityListener: (() => void) | null = null;
let localHostTimer: number | null = null;
let guestTimer: number | null = null;
let countdownTimer: number | null = null;

let snapshotCache: RoomSnapshot | null = null;

/* ============================== Helpers ============================== */

function secureRandomInt(maxExclusive: number): number {
  // PIN phòng học phải không dự đoán được — bắt buộc crypto, không fallback Math.random.
  if (typeof crypto === 'undefined' || !('getRandomValues' in crypto)) {
    throw new Error('crypto.getRandomValues unavailable');
  }
  const buffer = new Uint32Array(1);
  crypto.getRandomValues(buffer);
  return buffer[0] % maxExclusive;
}

function genPin(): string {
  return String(100000 + secureRandomInt(900000));
}

function mergeMistakeItems(items?: Array<{ itemKey: string; label: string }>): void {
  if (!Array.isArray(items) || items.length === 0) return;
  for (const item of items) {
    if (!item || typeof item.itemKey !== 'string') continue;
    const key = item.itemKey.trim().slice(0, 80);
    if (!key) continue;
    const label = (typeof item.label === 'string' ? item.label.trim() : key).slice(0, 120) || key;
    const prev = mistakesMap.get(key);
    if (prev) {
      mistakesMap.set(key, { itemKey: key, label: prev.label || label, count: prev.count + 1 });
    } else if (mistakesMap.size < MISTAKE_CAP) {
      mistakesMap.set(key, { itemKey: key, label, count: 1 });
    }
  }
}

function sortedScoresList(): RoomScoreEntry[] {
  return Array.from(scores.values()).sort(
    (a, b) =>
      b.score - a.score ||
      (a.elapsedMs ?? Number.MAX_SAFE_INTEGER) - (b.elapsedMs ?? Number.MAX_SAFE_INTEGER) ||
      a.updatedAt - b.updatedAt,
  );
}

function sortedMistakesList(): RoomMistakeStat[] {
  return Array.from(mistakesMap.values()).sort(
    (a, b) => b.count - a.count || a.label.localeCompare(b.label),
  );
}

function emit(): void {
  if (!session) {
    snapshotCache = null;
    listeners.forEach((listener) => listener());
    return;
  }
  const now = Date.now();
  const connected =
    session.mode === 'relay'
      ? now - lastRelayOkAt < RELAY_CONNECTED_MS
      : session.isHost || now - lastRosterAt < LOCAL_HOST_SILENCE_MS;

  // Mất kết nối (relay hoặc local): xóa mirror để không hiển thị dữ liệu ma.
  if (!connected && (members.size > 0 || scores.size > 0 || mistakesMap.size > 0)) {
    members.clear();
    scores.clear();
    mistakesMap.clear();
  }
  // Countdown bị strand (Host đóng tab / mạng đứt): tự chuyển live khi hết giờ.
  const effectivePhase: RoomPhase =
    phase === 'countdown' && countdownEndsAt > 0 && now >= countdownEndsAt
      ? 'live'
      : phase;
  const effectiveStartedAt =
    effectivePhase === 'live'
      ? startedAt || (countdownEndsAt > 0 ? countdownEndsAt : now)
      : startedAt;

  snapshotCache = Object.freeze({
    pin: session.pin,
    selfId: session.self.id,
    isHost: session.isHost,
    connected,
    phase: effectivePhase,
    topic,
    faculty,
    mode,
    puzzleId,
    durationSec,
    startedAt: effectiveStartedAt,
    countdownEndsAt,
    members: Array.from(members.values()).map(({ id, name, faculty: f, isHost }) => ({
      id,
      name,
      faculty: f,
      isHost,
    })),
    scores: sortedScoresList(),
    mistakes: sortedMistakesList(),
  });
  listeners.forEach((listener) => listener());
}

function applyServerState(state: ServerState): void {
  const now = Date.now();
  members = new Map(
    state.members.map((m): [string, HostMember] => [m.id, { ...m, lastSeen: now }]),
  );
  scores = new Map(
    state.scores.map((entry): [string, RoomScoreEntry] => [entry.id, entry]),
  );
  const resolvedPhase: RoomPhase =
    state.phase === 'countdown' && state.countdownEndsAt > 0 && now >= state.countdownEndsAt
      ? 'live'
      : state.phase;

  phase = resolvedPhase;
  topic = state.topic || topic;
  if (isValidFaculty(state.faculty)) faculty = state.faculty;
  if (isValidMode(state.mode)) mode = state.mode;
  if (typeof state.puzzleId === 'string' && state.puzzleId.trim()) puzzleId = state.puzzleId.trim();
  if (typeof state.durationSec === 'number' && Number.isFinite(state.durationSec) && state.durationSec > 0) {
    durationSec = Math.round(state.durationSec);
  }
  countdownEndsAt = resolvedPhase === 'live' ? 0 : state.countdownEndsAt;
  if (typeof state.startedAt === 'number' && state.startedAt > 0) {
    startedAt = state.startedAt;
  } else if (resolvedPhase === 'live') {
    startedAt = startedAt || (state.countdownEndsAt > 0 ? state.countdownEndsAt : now);
  } else if (resolvedPhase === 'lobby' || resolvedPhase === 'countdown') {
    startedAt = 0;
  }

  if (Array.isArray(state.mistakes) && (state.mistakes.length > 0 || resolvedPhase === 'lobby')) {
    mistakesMap = new Map(
      state.mistakes
        .filter((m) => m && typeof m.itemKey === 'string' && m.count > 0)
        .slice(0, MISTAKE_CAP)
        .map((m): [string, RoomMistakeStat] => [m.itemKey, m]),
    );
  }
}

function applyLocalSnapshot(payload: {
  members: RoomMember[];
  scores: RoomScoreEntry[];
  mistakes?: RoomMistakeStat[];
  phase: RoomPhase;
  topic: string;
  faculty?: FacultyTrackId;
  mode?: RoomGameMode;
  puzzleId?: string;
  durationSec?: number;
  startedAt?: number;
  countdownEndsAt: number;
}): void {
  members = new Map(
    payload.members.map((m): [string, HostMember] => [m.id, { ...m, lastSeen: Date.now() }]),
  );
  scores = new Map(
    payload.scores.map((entry): [string, RoomScoreEntry] => [entry.id, entry]),
  );
  if (Array.isArray(payload.mistakes)) {
    mistakesMap = new Map(
      payload.mistakes
        .filter((m) => m && typeof m.itemKey === 'string' && m.count > 0)
        .slice(0, MISTAKE_CAP)
        .map((m): [string, RoomMistakeStat] => [m.itemKey, m]),
    );
  }
  phase = payload.phase;
  topic = payload.topic;
  if (isValidFaculty(payload.faculty)) faculty = payload.faculty;
  if (isValidMode(payload.mode)) mode = payload.mode;
  if (typeof payload.puzzleId === 'string' && payload.puzzleId.trim()) puzzleId = payload.puzzleId;
  if (typeof payload.durationSec === 'number' && payload.durationSec > 0) {
    durationSec = Math.round(payload.durationSec);
  }
  if (typeof payload.startedAt === 'number') startedAt = payload.startedAt;
  countdownEndsAt = payload.countdownEndsAt;
  lastRosterAt = Date.now();
}

function send(message: RoomMessage): void {
  try {
    channel?.postMessage(message);
  } catch {
    // Channel closed mid-send — ignore.
  }
}

async function relayPost(action: string, payload: Record<string, unknown>): Promise<ServerState | null> {
  if (!session) return null;
  const response = await fetch(RELAY_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pin: session.pin, action, ...payload }),
  });
  if (!response.ok) throw new Error(`relay ${response.status}`);
  const data = (await response.json()) as { ok: boolean; state?: ServerState };
  if (!data.ok || !data.state) throw new Error('relay bad payload');
  return data.state;
}

async function relayPostSafe(action: string, payload: Record<string, unknown>): Promise<boolean> {
  const epoch = sessionEpoch;
  const pin = session?.pin;
  try {
    const state = await relayPost(action, payload);
    if (epoch !== sessionEpoch || !session || session.pin !== pin) return false;
    if (state) applyServerState(state);
    lastRelayOkAt = Date.now();
    emit();
    return true;
  } catch {
    return false;
  }
}

function isDocumentHidden(): boolean {
  return typeof document !== 'undefined' && document.visibilityState === 'hidden';
}

function clearPollTimer(): void {
  if (pollTimer !== null) {
    window.clearTimeout(pollTimer);
    pollTimer = null;
  }
}

function abortActivePoll(): void {
  if (pollAbortController) {
    pollAbortController.abort();
    pollAbortController = null;
  }
  pollInFlight = false;
}

function detachVisibilityListener(): void {
  if (visibilityListener && typeof document !== 'undefined') {
    document.removeEventListener('visibilitychange', visibilityListener);
  }
  visibilityListener = null;
}

function nextPollDelayMs(): number {
  if (consecutivePollFailures <= 0) return POLL_MS;
  return Math.min(POLL_MAX_BACKOFF_MS, POLL_MS * 2 ** consecutivePollFailures);
}

function scheduleRelayPoll(delayMs: number, epoch: number): void {
  clearPollTimer();
  if (epoch !== sessionEpoch || !session || session.mode !== 'relay' || isDocumentHidden()) {
    return;
  }
  pollTimer = window.setTimeout(() => {
    pollTimer = null;
    if (epoch !== sessionEpoch || !session || session.mode !== 'relay' || isDocumentHidden()) {
      return;
    }
    void relayPollOnce();
  }, delayMs);
}

function startRelayPolling(immediate: boolean): void {
  const epoch = sessionEpoch;
  consecutivePollFailures = 0;
  clearPollTimer();
  abortActivePoll();
  detachVisibilityListener();

  if (typeof document !== 'undefined') {
    visibilityListener = () => {
      if (epoch !== sessionEpoch || !session || session.mode !== 'relay') return;
      if (isDocumentHidden()) {
        clearPollTimer();
        abortActivePoll();
      } else if (!pollInFlight) {
        clearPollTimer();
        void relayPollOnce();
      }
    };
    document.addEventListener('visibilitychange', visibilityListener);
  }

  if (isDocumentHidden()) return;
  if (immediate) {
    void relayPollOnce();
  } else {
    scheduleRelayPoll(POLL_MS, epoch);
  }
}

async function relayPollOnce(): Promise<void> {
  if (!session || session.mode !== 'relay') return;
  if (pollInFlight || isDocumentHidden()) return;

  clearPollTimer();
  const epoch = sessionEpoch;
  const pin = session.pin;
  const params = new URLSearchParams({ pin });
  params.set('pingId', session.self.id);
  params.set('pingName', session.self.name);
  params.set('pingFaculty', session.self.faculty);

  const controller = new AbortController();
  pollAbortController = controller;
  pollInFlight = true;
  let timedOut = false;
  const timeoutId = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, POLL_TIMEOUT_MS);

  try {
    const response = await fetch(`${RELAY_URL}?${params.toString()}`, {
      signal: controller.signal,
    });
    if (epoch !== sessionEpoch || !session || session.mode !== 'relay' || session.pin !== pin) {
      return;
    }
    if (!response.ok) throw new Error(`relay ${response.status}`);
    const data = (await response.json()) as { ok: boolean; state?: ServerState };
    if (epoch !== sessionEpoch || !session || session.mode !== 'relay' || session.pin !== pin) {
      return;
    }
    if (!data.ok || !data.state) throw new Error('relay bad payload');
    applyServerState(data.state);
    lastRelayOkAt = Date.now();
    consecutivePollFailures = 0;
    emit();
  } catch {
    if (epoch !== sessionEpoch || !session || session.mode !== 'relay' || session.pin !== pin) {
      return;
    }
    if (!timedOut && isDocumentHidden()) {
      return;
    }
    // Poll hỏng tạm thời — giữ mirror, backoff nhẹ dưới 5s, connected sẽ tự false nếu kéo dài.
    consecutivePollFailures += 1;
    emit();
  } finally {
    window.clearTimeout(timeoutId);
    if (pollAbortController === controller) {
      pollAbortController = null;
      pollInFlight = false;
    }
    if (epoch === sessionEpoch && session?.mode === 'relay' && session.pin === pin && !isDocumentHidden()) {
      scheduleRelayPoll(nextPollDelayMs(), epoch);
    }
  }
}

function broadcastLocalSnapshot(): void {
  if (!session) return;
  send({
    type: 'state',
    state: {
      phase,
      topic,
      faculty,
      mode,
      puzzleId,
      durationSec,
      startedAt,
      countdownEndsAt,
      members: Array.from(members.values()).map(({ id, name, faculty: f, isHost }) => ({
        id,
        name,
        faculty: f,
        isHost,
      })),
      scores: Array.from(scores.values()),
      mistakes: sortedMistakesList(),
    },
  });
}

/* ============================ Local mode (v1) ============================ */

function broadcastRoster(): void {
  if (!session?.isHost || session.mode !== 'local') return;
  send({
    type: 'roster',
    members: Array.from(members.values()).map(({ id, name, faculty: f, isHost }) => ({
      id,
      name,
      faculty: f,
      isHost,
    })),
    scores: Array.from(scores.values()),
    mistakes: sortedMistakesList(),
    phase,
    topic,
    faculty,
    mode,
    puzzleId,
    durationSec,
    startedAt,
    countdownEndsAt,
  });
}

function handleMessage(message: RoomMessage): void {
  if (!session) return;
  // Relay echo: hợp lệ ở mọi chế độ — tab khác vừa POST nhận state mới tức thì.
  if (message.type === 'state') {
    if (session.mode !== 'relay') return;
    applyServerState(message.state);
    lastRelayOkAt = Date.now();
    emit();
    return;
  }
  if (session.mode !== 'local') return;
  switch (message.type) {
    case 'join': {
      if (!session.isHost) return;
      if (members.size >= MEMBER_CAP) return;
      members.set(message.self.id, {
        id: message.self.id,
        name: message.self.name,
        faculty: message.self.faculty,
        isHost: false,
        lastSeen: Date.now(),
      });
      broadcastRoster();
      emit();
      return;
    }
    case 'ping': {
      if (!session.isHost) return;
      const member = members.get(message.id);
      if (member) {
        member.lastSeen = Date.now();
      } else if (message.name && members.size < MEMBER_CAP) {
        members.set(message.id, {
          id: message.id,
          name: message.name,
          faculty: message.faculty,
          isHost: false,
          lastSeen: Date.now(),
        });
        broadcastRoster();
        emit();
      }
      return;
    }
    case 'leave': {
      if (members.delete(message.id)) {
        scores.delete(message.id);
        if (session.isHost) broadcastRoster();
        emit();
      }
      return;
    }
    case 'roster': {
      if (session.isHost) return;
      applyLocalSnapshot({
        members: message.members,
        scores: message.scores,
        mistakes: message.mistakes,
        phase: message.phase,
        topic: message.topic,
        faculty: message.faculty,
        mode: message.mode,
        puzzleId: message.puzzleId,
        durationSec: message.durationSec,
        startedAt: message.startedAt,
        countdownEndsAt: message.countdownEndsAt,
      });
      emit();
      return;
    }
    case 'score': {
      scores.set(message.id, {
        id: message.id,
        name: message.name,
        faculty: message.faculty,
        score: message.score,
        solved: message.solved,
        accuracy: message.accuracy,
        elapsedMs: message.elapsedMs,
        updatedAt: message.updatedAt,
      });
      mergeMistakeItems(message.mistakes);
      if (session.isHost) broadcastRoster();
      emit();
      return;
    }
  }
}

function wireChannel(): void {
  if (!channel) return;
  channel.onmessage = (event: MessageEvent<RoomMessage>) => {
    const message = event.data;
    if (!message || typeof message !== 'object' || !('type' in message)) return;
    handleMessage(message);
  };
}

/* ============================ Session setup ============================ */

function clearTimers(): void {
  clearPollTimer();
  abortActivePoll();
  detachVisibilityListener();
  consecutivePollFailures = 0;
  if (localHostTimer !== null) {
    window.clearInterval(localHostTimer);
    localHostTimer = null;
  }
  if (guestTimer !== null) {
    window.clearInterval(guestTimer);
    guestTimer = null;
  }
  if (countdownTimer !== null) {
    window.clearTimeout(countdownTimer);
    countdownTimer = null;
  }
}

function persistSession(): void {
  try {
    if (session) {
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } else {
      window.sessionStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // Storage unavailable — session chỉ sống trong bộ nhớ module.
  }
}

function startSession(next: RoomSession): void {
  sessionEpoch += 1;
  clearTimers();
  session = next;
  members = new Map();
  scores = new Map();
  mistakesMap = new Map();
  phase = 'lobby';
  startedAt = 0;
  countdownEndsAt = 0;
  lastRosterAt = session.isHost ? Date.now() : 0;
  lastRelayOkAt = session.mode === 'relay' ? Date.now() : 0;

  try {
    channel?.close();
  } catch {
    // already closed
  }
  channel = new BroadcastChannel(`tohe-room-${session.pin}`);
  wireChannel();

  if (session.mode === 'relay') {
    // Poll duy nhất cho cả giữ kết nối + nhận state (tuần tự, có timeout + visibility pause).
    startRelayPolling(true);
  } else {
    // Local v1: Host prune + phát roster định kỳ; guest ping 3s.
    if (session.isHost) {
      members.set(session.self.id, {
        id: session.self.id,
        name: session.self.name,
        faculty: session.self.faculty,
        isHost: true,
        lastSeen: Date.now(),
      });
      localHostTimer = window.setInterval(() => {
        const now = Date.now();
        let changed = false;
        for (const [id, member] of members) {
          if (!member.isHost && now - member.lastSeen > GUEST_PRUNE_MS) {
            members.delete(id);
            scores.delete(id);
            changed = true;
          }
        }
        broadcastRoster();
        if (changed) emit();
      }, 3000);
    } else {
      guestTimer = window.setInterval(() => {
        send({
          type: 'ping',
          id: session ? session.self.id : '',
          name: session ? session.self.name : '',
          faculty: session ? session.self.faculty : '',
        });
      }, 3000);
      send({ type: 'join', self: session.self });
    }
  }

  persistSession();
  emit();
}

/** Đọc lại phiên phòng từ sessionStorage sau khi F5 (tab giữ nguyên). */
function restorePersisted(): void {
  if (session) return;
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as RoomSession;
    if (parsed?.pin && parsed?.self?.id && typeof parsed.isHost === 'boolean') {
      const nextMode = parsed.mode === 'relay' ? 'relay' : 'local';
      startSession({ pin: parsed.pin, self: parsed.self, isHost: parsed.isHost, mode: nextMode });
      if (parsed.isHost) {
        // Host F5: đòi lại ghế (relay) để không mất vai trò điều phối.
        if (nextMode === 'relay') {
          void relayPostSafe('reclaim', { self: parsed.self });
        } else {
          members.set(parsed.self.id, {
            id: parsed.self.id,
            name: parsed.self.name,
            faculty: parsed.self.faculty,
            isHost: true,
            lastSeen: Date.now(),
          });
          broadcastRoster();
          emit();
        }
      }
    }
  } catch {
    // Dữ liệu hỏng — bỏ qua, người chơi tự vào lại bằng PIN.
  }
}

/* ============================== Public API ============================== */

function currentMode(): 'relay' | 'local' | null {
  return session ? session.mode : null;
}

export function createRoom(self: RoomSelf): string {
  const pin = genPin();
  // Thử relay trước (production) — thất bại thì rơi về local (next dev/offline).
  void (async () => {
    try {
      const state = await relayPostWithSession(pin, 'create', { self });
      if (state && session?.pin === pin && currentMode() === 'local') {
        // Nâng phiên tạm lên relay ngay khi server xác nhận.
        session.mode = 'relay';
        applyServerState(state);
        lastRelayOkAt = Date.now();
        persistSession();
        clearTimers();
        startRelayPolling(false);
        broadcastLocalSnapshot();
        emit();
      }
    } catch {
      // Relay không khả dụng — phiên tạm local tiếp tục chạy (behavior v1).
      emit();
    }
  })();
  // Session tạm ở local để UI có phản hồi tức thì; relay ok sẽ nâng cấp ngay.
  startSession({ pin, self, isHost: true, mode: 'local' });
  return pin;
}

async function relayPostWithSession(
  pin: string,
  action: string,
  payload: Record<string, unknown>,
): Promise<ServerState | null> {
  const response = await fetch(RELAY_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pin, action, ...payload }),
  });
  if (!response.ok) throw new Error(`relay ${response.status}`);
  const data = (await response.json()) as { ok: boolean; state?: ServerState };
  if (!data.ok || !data.state) throw new Error('relay bad payload');
  return data.state;
}

export function joinRoom(pin: string, self: RoomSelf): void {
  const normalized = pin.replace(/\D/g, '').slice(0, 6);
  if (normalized.length !== 6) return;
  startSession({ pin: normalized, self, isHost: false, mode: 'local' });
  void (async () => {
    try {
      const state = await relayPostWithSession(normalized, 'join', { self });
      if (state && session?.pin === normalized && currentMode() === 'local') {
        session.mode = 'relay';
        applyServerState(state);
        lastRelayOkAt = Date.now();
        persistSession();
        clearTimers();
        startRelayPolling(false);
        broadcastLocalSnapshot();
        emit();
      }
    } catch {
      // Giữ local mode — behavior v1 (cùng trình duyệt).
      if (session?.pin === normalized) {
        persistSession();
        emit();
      }
    }
  })();
}

export function leaveRoom(): void {
  if (session) {
    if (session.mode === 'relay') {
      void relayPostSafe('leave', { id: session.self.id });
    } else {
      send({ type: 'leave', id: session.self.id });
    }
  }
  sessionEpoch += 1;
  abortActivePoll();
  clearTimers();
  try {
    channel?.close();
  } catch {
    // already closed
  }
  channel = null;
  session = null;
  members = new Map();
  scores = new Map();
  mistakesMap = new Map();
  phase = 'lobby';
  startedAt = 0;
  countdownEndsAt = 0;
  lastRosterAt = 0;
  lastRelayOkAt = 0;
  persistSession();
  emit();
}

function applyRoomConfigFields(config: Partial<RoomConfig>): void {
  if (typeof config.topic === 'string' && config.topic.trim()) {
    topic = config.topic.trim().slice(0, 120);
  }
  if (isValidFaculty(config.faculty)) {
    faculty = config.faculty;
  }
  if (isValidMode(config.mode)) {
    mode = config.mode;
  }
  if (typeof config.puzzleId === 'string' && config.puzzleId.trim()) {
    puzzleId = config.puzzleId.trim().slice(0, 80);
  }
  if (typeof config.durationSec === 'number' && Number.isFinite(config.durationSec) && config.durationSec > 0) {
    durationSec = Math.min(300, Math.max(15, Math.round(config.durationSec)));
  }
}

export function hostConfigureRoom(config: Partial<RoomConfig>): void {
  if (!session?.isHost) return;
  applyRoomConfigFields(config);
  if (session.mode === 'relay') {
    void relayPostSafe('configure', {
      topic,
      faculty,
      mode,
      puzzleId,
      durationSec,
      config: { topic, faculty, mode, puzzleId, durationSec },
    }).then(() => broadcastLocalSnapshot());
  } else {
    broadcastRoster();
  }
  emit();
}

/** Phát điểm thật của tab này lên phòng (relay + local echo). */
export function publishScore(
  score: number,
  solved: number,
  name: string,
  facultyLabel: string,
): void {
  if (!session) return;
  const entry: RoomScoreEntry = {
    id: session.self.id,
    name,
    faculty: facultyLabel,
    score,
    solved,
    updatedAt: Date.now(),
  };
  scores.set(session.self.id, entry);
  if (session.mode === 'relay') {
    void relayPostSafe('score', { entry }).then(() => broadcastLocalSnapshot());
  } else {
    send({ type: 'score', ...entry });
    if (session.isHost) broadcastRoster();
    emit();
  }
}

/** Nộp điểm kèm tốc độ & bẫy sắc thái để máy chiếu tổng hợp Heatmap lớp học. */
export function reportRoomAttempt(payload: {
  score: number;
  solved: number;
  accuracy?: number;
  elapsedMs?: number;
  mistakes?: Array<{ itemKey: string; label: string }>;
}): void {
  if (!session) return;
  const prev = scores.get(session.self.id);
  const nextScore = Math.max(prev?.score ?? 0, Math.max(0, Math.round(payload.score)));
  const nextSolved = Math.max(prev?.solved ?? 0, Math.max(0, Math.round(payload.solved)));
  const entry: RoomScoreEntry = {
    id: session.self.id,
    name: session.self.name,
    faculty: session.self.faculty,
    score: nextScore,
    solved: nextSolved,
    accuracy: payload.accuracy ?? prev?.accuracy,
    elapsedMs: payload.elapsedMs ?? prev?.elapsedMs,
    updatedAt: Date.now(),
  };
  scores.set(session.self.id, entry);
  mergeMistakeItems(payload.mistakes);

  if (session.mode === 'relay') {
    void relayPostSafe('score', {
      entry,
      mistakes: payload.mistakes ?? [],
    }).then(() => broadcastLocalSnapshot());
  } else {
    send({
      type: 'score',
      ...entry,
      mistakes: payload.mistakes,
    });
    if (session.isHost) broadcastRoster();
    emit();
  }
}

export function hostStartRound(nextTopicOrConfig?: string | Partial<RoomConfig>): void {
  if (!session?.isHost) return;
  if (countdownTimer !== null) {
    window.clearTimeout(countdownTimer);
    countdownTimer = null;
  }
  if (typeof nextTopicOrConfig === 'string') {
    applyRoomConfigFields({ topic: nextTopicOrConfig });
  } else if (nextTopicOrConfig && typeof nextTopicOrConfig === 'object') {
    applyRoomConfigFields(nextTopicOrConfig);
  }

  scores = new Map();
  mistakesMap = new Map();
  phase = 'countdown';
  startedAt = 0;
  countdownEndsAt = Date.now() + 3200;

  if (session.mode === 'relay') {
    void relayPostSafe('start', {
      topic,
      faculty,
      mode,
      puzzleId,
      durationSec,
    }).then(() => broadcastLocalSnapshot());
  } else {
    broadcastRoster();
  }
  emit();

  countdownTimer = window.setTimeout(() => {
    phase = 'live';
    countdownEndsAt = 0;
    startedAt = Date.now();
    if (session?.mode === 'relay') {
      void relayPollOnce().then(() => broadcastLocalSnapshot());
    } else if (session?.isHost) {
      broadcastRoster();
    }
    emit();
  }, 3250);
}

export function hostEndRound(): void {
  if (!session?.isHost) return;
  if (countdownTimer !== null) {
    window.clearTimeout(countdownTimer);
    countdownTimer = null;
  }
  phase = 'ended';
  countdownEndsAt = 0;
  if (session.mode === 'relay') {
    void relayPostSafe('end', {}).then(() => broadcastLocalSnapshot());
  } else {
    broadcastRoster();
  }
  emit();
}

export function hostResetRound(): void {
  if (!session?.isHost) return;
  if (countdownTimer !== null) {
    window.clearTimeout(countdownTimer);
    countdownTimer = null;
  }
  phase = 'lobby';
  scores = new Map();
  mistakesMap = new Map();
  startedAt = 0;
  countdownEndsAt = 0;
  if (session.mode === 'relay') {
    void relayPostSafe('reset', {}).then(() => broadcastLocalSnapshot());
  } else {
    broadcastRoster();
  }
  emit();
}

export function getRoomSnapshot(): RoomSnapshot | null {
  return snapshotCache;
}

export function getServerRoomSnapshot(): RoomSnapshot | null {
  return null;
}

/** Snapshot boolean cho useSyncExternalStore: đang có phiên phòng nào không. */
export function getRoomActiveSnapshot(): boolean {
  return snapshotCache !== null;
}

/** Server snapshot boolean cho useSyncExternalStore (chỉ đọc trong client effects). */
export function getServerRoomActiveSnapshot(): boolean {
  return false;
}

export function subscribeRoom(listener: () => void): () => void {
  listeners.add(listener);
  // Kết nối lại phiên còn lưu trong sessionStorage sau khi F5.
  if (!session) restorePersisted();
  else if (!channel) startSession(session);
  return () => {
    listeners.delete(listener);
  };
}

export function isRoomActive(): boolean {
  return session !== null;
}

export function buildJoinUrl(pin: string): string {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  return buildStudyPinUrl(url.origin, pin);
}
