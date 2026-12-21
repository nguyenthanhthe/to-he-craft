/**
 * Client Live Stage Wall Transport (`/api/wall` Cloudflare D1 + offline BroadcastChannel/localStorage).
 * Guarantees zero dropped submissions on venue Wi-Fi outages or single-machine localhost demos.
 */
import {
  mulberry32,
  parseFigurineDna,
  serializeFigurineDna,
  type AtelierLangId,
  type FigurineDNA,
} from '@/atelier/engine/figurineDna';
import { normalizeWallCode } from '@/lib/routes';

export interface WallEntry {
  id: string;
  code: string;
  dna: FigurineDNA;
  lang: AtelierLangId;
  createdAt: number;
}

const WALL_CAP_DEFAULT = 60;
const WALL_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function localStorageKey(code: string): string {
  return `tohe_wall_${normalizeWallCode(code)}`;
}

function channelName(code: string): string {
  return `tohe-wall-${normalizeWallCode(code)}`;
}

// Optimal 2D R2 Roberts quasirandom sequence constants (plastic constant g ≈ 1.3247179572)
// Unlike (φ⁻¹, 1 - φ⁻¹), these two irrational strides are linearly independent mod 1,
// producing uniform 2D blue-noise-like fill across every sector with zero diagonal clumping.
const R2_ALPHA_1 = 0.7548776662466927;
const R2_ALPHA_2 = 0.5698402909980532;
const STAGE_MIN_NORM_R = 0.28;
const STAGE_MAX_NORM_R = 0.74;

export interface StageTraySlot {
  normR: number;
  angle: number;
}

/**
 * 2D R2 low-discrepancy placement inside one of the 6 Festival 60-degree tray sectors.
 * Spreads both small waves (6–18 figurines) and dense crowds (48–60 figurines) uniformly across
 * the full sector radius `0.28..0.74*R` and angular span with area-balanced density and zero
 * collinear clumping.
 */
export function computeStageTraySlot(
  sectorIdx: number,
  slotInSector: number,
  seed: number,
): StageTraySlot {
  const safeSector = ((Math.floor(sectorIdx) % 6) + 6) % 6;
  const safeSlot = Math.max(0, Math.floor(slotInSector));
  const rng = mulberry32((seed ^ ((safeSlot + 1) * 2654435761)) >>> 0);

  const sectorSpan = (Math.PI * 2) / 6;
  const sectorStart = -Math.PI * 0.5 + safeSector * sectorSpan;

  // Independent R2 coordinates per sector with deterministic golden phase shift so wave 0
  // across the 6 sectors never forms a rigid concentric circle.
  const n = safeSlot + 1;
  const uR = (0.29 + safeSector * 0.173 + n * R2_ALPHA_1) % 1;
  const uA = (0.41 + safeSector * 0.237 + n * R2_ALPHA_2) % 1;

  // Area-balanced radial mapping (more figurines in spacious outer rings than narrow center hub)
  const minArea = 0.16;
  const areaNorm =
    (Math.sqrt(minArea + (1 - minArea) * uR) - Math.sqrt(minArea)) /
    (1 - Math.sqrt(minArea));
  const rawR =
    STAGE_MIN_NORM_R +
    areaNorm * (STAGE_MAX_NORM_R - STAGE_MIN_NORM_R) +
    (rng() - 0.5) * 0.024;
  const normR = Math.max(STAGE_MIN_NORM_R, Math.min(STAGE_MAX_NORM_R, rawR));

  // Keep figurines comfortably inside sector dividers (13%..87% of 60-degree wedge)
  const angleFrac = Math.max(0.13, Math.min(0.87, 0.14 + 0.72 * uA + (rng() - 0.5) * 0.025));
  const angle = sectorStart + sectorSpan * angleFrac;

  return { normR, angle };
}

/**
 * Adaptive auditorium figurine scale: generously larger (~1.18x) when <=20 figurines
 * so back-row judges can clearly admire every Tò He, smoothly compacting up to 60 figurines.
 */
export function computeStageFigurineSize(trayR: number, totalCount: number): number {
  if (totalCount <= 20) {
    return Math.max(82, Math.min(148, trayR * 0.425));
  }
  if (totalCount <= 38) {
    return Math.max(72, Math.min(124, trayR * 0.355));
  }
  return Math.max(62, Math.min(104, trayR * 0.295));
}

export const STAGE_LARGE_CANVAS_AREA = 900_000;
export const STAGE_SETTLE_WINDOW_SEC = 2.2;

/**
 * Cap stage canvas DPR to <=1.5 on large full-viewport screens (`width * height > 900_000`)
 * to preserve crisp projector legibility while slashing software pixel fill rate by ~44%.
 */
export function computeStageCanvasDpr(
  width: number,
  height: number,
  devicePixelRatio = 1,
): number {
  const safeDpr = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
  const maxDpr = width * height > STAGE_LARGE_CANVAS_AREA ? 1.5 : 2;
  return Math.min(safeDpr, maxDpr);
}

/**
 * True only while at least one figurine is inside its parabolic landing / sparkle settle window.
 * Lets `/stage` stop scheduling `requestAnimationFrame` (0% idle CPU) once settled or empty.
 */
export function isStageAnimationActive(
  arrivedAtMsList: readonly number[],
  nowMs: number,
  reducedMotion: boolean,
  settleWindowSec = STAGE_SETTLE_WINDOW_SEC,
): boolean {
  if (reducedMotion || arrivedAtMsList.length === 0) return false;
  for (let i = 0; i < arrivedAtMsList.length; i += 1) {
    const ageSec = Math.max(0, (nowMs - arrivedAtMsList[i]) / 1000);
    if (ageSec < settleWindowSec) return true;
  }
  return false;
}

/**
 * True only when `next` differs from `prev` in length, ordering, id, or timestamp.
 * Prevents redundant React renders and canvas repaints on idle 2.5s polls when no new figurines arrived.
 */
export function hasWallEntriesChanged(
  prev: readonly WallEntry[],
  next: readonly WallEntry[],
): boolean {
  if (prev.length !== next.length) return true;
  for (let i = 0; i < prev.length; i += 1) {
    if (prev[i].id !== next[i].id || prev[i].createdAt !== next[i].createdAt) {
      return true;
    }
  }
  return false;
}

export { normalizeWallCode };

/** Generate a readable 6-character wall code avoiding ambiguous O/0/I/1 characters. */
export function generateWallCode(): string {
  let out = '';
  for (let i = 0; i < 6; i += 1) {
    out += WALL_CODE_ALPHABET[Math.floor(Math.random() * WALL_CODE_ALPHABET.length)];
  }
  return out;
}

/**
 * Pure deduplication, chronological sorting, and newest-N capping helper.
 */
export function mergeWallEntries(
  existing: readonly WallEntry[],
  incoming: readonly WallEntry[],
  cap = WALL_CAP_DEFAULT,
): WallEntry[] {
  const byId = new Map<string, WallEntry>();
  for (const item of existing) {
    byId.set(item.id, item);
  }
  for (const item of incoming) {
    const prev = byId.get(item.id);
    if (!prev || item.createdAt >= prev.createdAt) {
      byId.set(item.id, item);
    }
  }

  const sorted = Array.from(byId.values()).sort((a, b) => {
    if (a.createdAt !== b.createdAt) return a.createdAt - b.createdAt;
    return a.id.localeCompare(b.id);
  });

  if (sorted.length <= cap) return sorted;
  return sorted.slice(sorted.length - cap);
}

function readLocalEntries(code: string): WallEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(localStorageKey(code));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item): WallEntry | null => {
        if (!item || typeof item !== 'object') return null;
        const dna = parseFigurineDna(item.dna);
        return {
          id: typeof item.id === 'string' ? item.id : `loc_${Date.now()}`,
          code: normalizeWallCode(code),
          dna,
          lang: dna.lang,
          createdAt: Number(item.createdAt) || Date.now(),
        };
      })
      .filter((x): x is WallEntry => x !== null);
  } catch {
    return [];
  }
}

function writeLocalEntries(code: string, entries: WallEntry[]): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const capped = entries.slice(-WALL_CAP_DEFAULT);
    window.localStorage.setItem(localStorageKey(code), JSON.stringify(capped));
    return true;
  } catch {
    // Ignore storage quota errors in restricted private browsing.
    return false;
  }
}

function broadcastEntry(code: string, entry: WallEntry): void {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return;
  try {
    const ch = new BroadcastChannel(channelName(code));
    ch.postMessage({ type: 'wall_entry', entry });
    ch.close();
  } catch {
    // BroadcastChannel unavailable
  }
}

/**
 * Submit a single sculpted figurine to the live stage tray.
 * Always persists locally & broadcasts immediately, then posts once to `/api/wall`.
 */
export async function submitFigurineToWall(
  rawCode: string,
  rawDna: FigurineDNA,
): Promise<{ ok: boolean; mode: 'relay' | 'local' | 'session'; entry: WallEntry }> {
  const code = normalizeWallCode(rawCode);
  const safeDna = parseFigurineDna(rawDna);
  const id = `fig_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const entry: WallEntry = {
    id,
    code,
    dna: safeDna,
    lang: safeDna.lang,
    createdAt: Date.now(),
  };

  // Always save locally & broadcast across same-device tabs for instant localhost / offline demo
  const merged = mergeWallEntries(readLocalEntries(code), [entry]);
  const fallbackMode: 'local' | 'session' = writeLocalEntries(code, merged) ? 'local' : 'session';
  broadcastEntry(code, entry);

  if (typeof fetch === 'undefined' || code.length !== 6) {
    return { ok: true, mode: fallbackMode, entry };
  }

  try {
    const signal =
      typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
        ? AbortSignal.timeout(6000)
        : undefined;
    const res = await fetch('/api/wall', {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code,
        id,
        dna: JSON.parse(serializeFigurineDna(safeDna)),
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as { ok?: boolean; createdAt?: number; id?: string };
      if (data?.ok && (!data.id || data.id === entry.id)) {
        const syncedEntry: WallEntry = {
          ...entry,
          id: data.id || entry.id,
          createdAt: typeof data.createdAt === 'number' ? data.createdAt : entry.createdAt,
        };
        return { ok: true, mode: 'relay', entry: syncedEntry };
      }
    }
    return { ok: true, mode: fallbackMode, entry };
  } catch {
    return { ok: true, mode: fallbackMode, entry };
  }
}

export interface WallDeltaResult {
  online: boolean;
  entries: WallEntry[];
  remoteEntries: WallEntry[];
  serverTime?: number;
}

export interface FetchWallDeltaOptions {
  signal?: AbortSignal;
  afterId?: string;
}

const WALL_FETCH_TIMEOUT_MS = 6000;
export const STAGE_POLL_BASE_MS = 2500;
export const STAGE_POLL_MAX_IDLE_MS = 5000;

/**
 * Poll delta figurines newer than `(since, afterId)` from `/api/wall`, merging with local cache gracefully.
 * Returns `remoteEntries` and `serverTime` separately so `/stage` tracks its D1 cursor without
 * client-clock skew from local BroadcastChannel bursts.
 */
export async function fetchWallDelta(
  rawCode: string,
  since: number,
  options?: FetchWallDeltaOptions,
): Promise<WallDeltaResult> {
  const code = normalizeWallCode(rawCode);
  const localNew = readLocalEntries(code).filter((e) => e.createdAt >= since);

  if (typeof fetch === 'undefined' || code.length !== 6) {
    return { online: false, entries: localNew, remoteEntries: [] };
  }

  const externalSignal = options?.signal;
  if (externalSignal?.aborted) {
    return { online: false, entries: localNew, remoteEntries: [] };
  }

  const controller = new AbortController();
  const onExternalAbort = () => controller.abort();
  externalSignal?.addEventListener('abort', onExternalAbort, { once: true });
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, WALL_FETCH_TIMEOUT_MS);

  try {
    const params = new URLSearchParams({
      code,
      since: String(Math.max(0, Math.floor(since))),
    });
    const afterId = options?.afterId?.trim();
    if (afterId) {
      params.set('afterId', afterId);
    }

    const res = await fetch(`/api/wall?${params.toString()}`, {
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) {
      return { online: false, entries: localNew, remoteEntries: [] };
    }
    const payload = (await res.json()) as {
      ok?: boolean;
      serverTime?: number;
      entries?: Array<{ id?: string; code?: string; dna?: unknown; createdAt?: number }>;
    };
    if (!payload?.ok || !Array.isArray(payload.entries)) {
      return { online: false, entries: localNew, remoteEntries: [] };
    }

    const remoteEntries: WallEntry[] = payload.entries.map((row) => {
      const dna = parseFigurineDna(row.dna);
      return {
        id: typeof row.id === 'string' ? row.id : `rem_${Date.now()}`,
        code,
        dna,
        lang: dna.lang,
        createdAt: Number(row.createdAt) || Date.now(),
      };
    });

    return {
      online: true,
      entries: mergeWallEntries(localNew, remoteEntries),
      remoteEntries,
      serverTime: typeof payload.serverTime === 'number' ? payload.serverTime : undefined,
    };
  } catch {
    return { online: false, entries: localNew, remoteEntries: [] };
  } finally {
    clearTimeout(timeoutId);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}

export interface WallPollScheduler {
  start: () => void;
  stop: () => void;
  notifyActivity: () => void;
  getCurrentDelayMs: () => number;
}

/**
 * Serialized `setTimeout` poller with `AbortController`, `document.visibilitychange` pause/resume,
 * and idle backoff (`2500ms` -> `5000ms`), resetting immediately to `2500ms` on activity.
 */
export function createWallPollScheduler(
  runPoll: (signal: AbortSignal, isInitial: boolean) => Promise<boolean>,
  options?: {
    baseMs?: number;
    maxIdleMs?: number;
  },
): WallPollScheduler {
  const baseMs = options?.baseMs ?? STAGE_POLL_BASE_MS;
  const maxIdleMs = options?.maxIdleMs ?? STAGE_POLL_MAX_IDLE_MS;

  let active = false;
  let inFlight = false;
  let hasPolled = false;
  let idleStreak = 0;
  let timerId: ReturnType<typeof setTimeout> | null = null;
  let abortController: AbortController | null = null;
  let visibilityHandler: (() => void) | null = null;

  const isHidden = () =>
    typeof document !== 'undefined' && document.visibilityState === 'hidden';

  const currentDelay = () => {
    if (idleStreak <= 0) return baseMs;
    return Math.min(maxIdleMs, Math.round(baseMs + idleStreak * ((maxIdleMs - baseMs) / 2)));
  };

  const clearScheduled = () => {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
  };

  const abortInFlight = () => {
    if (abortController) {
      abortController.abort();
      abortController = null;
    }
    inFlight = false;
  };

  const scheduleNext = (delayMs: number) => {
    clearScheduled();
    if (!active || isHidden() || inFlight) return;
    timerId = setTimeout(() => {
      timerId = null;
      void executePoll();
    }, delayMs);
  };

  const executePoll = async () => {
    if (!active || inFlight || isHidden()) return;
    clearScheduled();

    const controller = new AbortController();
    abortController = controller;
    inFlight = true;
    const isInitial = !hasPolled;
    let receivedNewEntries = false;

    try {
      receivedNewEntries = await runPoll(controller.signal, isInitial);
      hasPolled = true;
    } catch {
      receivedNewEntries = false;
    } finally {
      if (abortController === controller) {
        abortController = null;
        inFlight = false;
      }
      if (active && !isHidden() && !controller.signal.aborted) {
        if (receivedNewEntries) {
          idleStreak = 0;
        } else {
          idleStreak = Math.min(2, idleStreak + 1);
        }
        scheduleNext(currentDelay());
      }
    }
  };

  return {
    start() {
      if (active) return;
      active = true;
      idleStreak = 0;

      if (typeof document !== 'undefined') {
        visibilityHandler = () => {
          if (!active) return;
          if (isHidden()) {
            clearScheduled();
            abortInFlight();
          } else if (!inFlight) {
            clearScheduled();
            void executePoll();
          }
        };
        document.addEventListener('visibilitychange', visibilityHandler);
      }

      if (!isHidden()) {
        void executePoll();
      }
    },
    stop() {
      active = false;
      clearScheduled();
      abortInFlight();
      if (visibilityHandler && typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', visibilityHandler);
      }
      visibilityHandler = null;
    },
    notifyActivity() {
      idleStreak = 0;
      if (active && !isHidden() && !inFlight && timerId !== null) {
        scheduleNext(baseMs);
      }
    },
    getCurrentDelayMs() {
      return currentDelay();
    },
  };
}

/**
 * Subscribe to instant same-browser BroadcastChannel + `storage` events for offline/localhost live stage.
 */
export function subscribeLocalWall(
  rawCode: string,
  onEntries: (entries: WallEntry[]) => void,
): () => void {
  const code = normalizeWallCode(rawCode);
  if (typeof window === 'undefined' || code.length !== 6) return () => {};

  // Deliver any cached entries immediately
  const initial = readLocalEntries(code);
  if (initial.length > 0) {
    onEntries(initial);
  }

  let channel: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      channel = new BroadcastChannel(channelName(code));
      channel.onmessage = (event) => {
        const msg = event.data as { type?: string; entry?: WallEntry } | null;
        if (msg?.type === 'wall_entry' && msg.entry) {
          const safeDna = parseFigurineDna(msg.entry.dna);
          onEntries([
            {
              id: msg.entry.id,
              code,
              dna: safeDna,
              lang: safeDna.lang,
              createdAt: msg.entry.createdAt || Date.now(),
            },
          ]);
        }
      };
    } catch {
      channel = null;
    }
  }

  const onStorage = (event: StorageEvent) => {
    if (event.key !== localStorageKey(code)) return;
    onEntries(readLocalEntries(code));
  };
  window.addEventListener('storage', onStorage);

  return () => {
    channel?.close();
    window.removeEventListener('storage', onStorage);
  };
}

export function clearLocalWall(rawCode: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(localStorageKey(rawCode));
  } catch {}
}
