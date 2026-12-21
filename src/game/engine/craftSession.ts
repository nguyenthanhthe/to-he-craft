import { MAX_GROOVES, type FigurineDNA } from '@/atelier/engine/figurineDna';
import { getPigmentMeta, mixPigments } from '@/atelier/engine/pigmentRecipes';
import {
  evaluateCraftDelivery,
  type CraftDeliveryInput,
  type CraftPhase,
  type CraftDeliveryResult,
  type FestivalOrderSpec,
} from './craftLoopEngine';

// The challenge uses the existing Orders mode. Festival Rush has its own clock and bonuses.
const DEMO_DURATION_MS = 60_000;

function recipeHint({ targetP1, targetP2 }: FestivalOrderSpec) {
  return {
    first: getPigmentMeta(targetP1),
    second: getPigmentMeta(targetP2),
    blend: mixPigments(targetP1, targetP2),
  };
}

type ChallengeSession = {
  mode: 'orders';
  order: FestivalOrderSpec;
  hint: ReturnType<typeof recipeHint>;
  dna: FigurineDNA;
  durationMs: number;
  elapsedMs: number;
} & (
  | { status: 'briefing' | 'expired'; clock: null; result: null }
  | { status: 'running'; clock: { startMs: number }; result: null }
  | { status: 'paused'; clock: { pausedAtMs: number }; result: null }
  | { status: 'delivered'; clock: null; result: CraftDeliveryResult }
);

type FreeSession = { mode: 'free'; dna: FigurineDNA; result: null };
export type CraftSession = ChallengeSession | FreeSession;

export type CraftSessionEvent =
  | { type: 'ready' | 'tick' | 'pause' | 'resume'; nowMs: number }
  | { type: 'retry' }
  | {
      type: 'deliver';
      nowMs: number;
      delivery: Omit<CraftDeliveryInput, 'order' | 'dna' | 'elapsedSec'>;
    };

export function createFreeSession(dna: FigurineDNA): FreeSession {
  return { mode: 'free', dna, result: null };
}

export function createChallengeSession(
  order: FestivalOrderSpec,
  dna: FigurineDNA,
  durationMs = DEMO_DURATION_MS,
): ChallengeSession {
  if (!Number.isFinite(durationMs) || durationMs <= 0) {
    throw new RangeError('Challenge duration must be a positive number of milliseconds');
  }
  return {
    mode: 'orders',
    order,
    hint: recipeHint(order),
    dna,
    durationMs,
    elapsedMs: 0,
    status: 'briefing',
    clock: null,
    result: null,
  };
}

export function countdownMs(session: CraftSession): number | null {
  if (session.mode === 'free' || session.status === 'briefing') return null;
  return session.durationMs - session.elapsedMs;
}

/**
 * Pass the current bench DNA and timestamps from one monotonic clock. Only Ready
 * starts the clock. Pausing counts time up to the pause and resuming reanchors it.
 * Apply rewards only on the transition to delivered.
 */
export function advanceCraftSession(session: CraftSession, event: CraftSessionEvent): CraftSession {
  if (session.mode === 'free' || session.status === 'delivered') return session;
  if (event.type === 'retry') {
    return session.status === 'expired'
      ? createChallengeSession(session.order, session.dna, session.durationMs)
      : session;
  }
  const { nowMs } = event;
  if (!Number.isFinite(nowMs) || nowMs < 0) return session;
  if (session.status === 'briefing' || session.status === 'paused') {
    const startEvent = session.status === 'briefing' ? 'ready' : 'resume';
    if (event.type !== startEvent || nowMs < (session.clock?.pausedAtMs ?? 0)) return session;
    return { ...session, status: 'running', clock: { startMs: nowMs - session.elapsedMs } };
  }
  if (session.status !== 'running' || event.type === 'ready' || event.type === 'resume') {
    return session;
  }

  // Compare against a fixed deadline so fractional frame deltas cannot change the outcome.
  const { startMs } = session.clock;
  if (nowMs >= startMs + session.durationMs) {
    return { ...session, status: 'expired', elapsedMs: session.durationMs, clock: null };
  }
  const elapsedMs = nowMs - startMs;
  if (elapsedMs < session.elapsedMs) return session;
  const next = { ...session, elapsedMs };
  if (event.type === 'pause') return { ...next, status: 'paused', clock: { pausedAtMs: nowMs } };
  if (event.type !== 'deliver') return next;

  const result = evaluateCraftDelivery({
    ...event.delivery,
    order: session.order,
    dna: session.dna,
    elapsedSec: elapsedMs / 1000,
  });
  // As in the stall, a wrong greeting leaves the order open for another attempt.
  if (!result.registerMatched) return next;
  return { ...next, status: 'delivered', clock: null, result };
}

/** Ready mounts the bench, but its clock waits until the first active 3D signal. */
export function prepareCraftChallenge(session: CraftSession, nowMs: number): CraftSession {
  if (session.mode !== 'orders' || session.status !== 'briefing') return session;
  const ready = advanceCraftSession(session, { type: 'ready', nowMs });
  return advanceCraftSession(ready, { type: 'pause', nowMs });
}


/** Keep renderer events and player updates in the same functional state queue. */
export function applyCraftRendererState(
  session: CraftSession,
  renderer: import('./benchRenderer').BenchRendererState,
  nowMs: number,
): CraftSession {
  if (renderer === 'active') return advanceCraftSession(session, { type: 'resume', nowMs });
  if (renderer === 'context-lost' || renderer === 'unavailable') {
    return advanceCraftSession(session, { type: 'pause', nowMs });
  }
  return session;
}

export function retryCraftPhase(phase: CraftPhase): CraftPhase {
  return phase === 'serve' ? 'style' : phase;
}

export function editCraftGrooves(
  session: CraftSession,
  edit: { type: 'add'; stroke: FigurineDNA['grooves'][number] } | { type: 'undo' },
): CraftSession {
  const { grooves } = session.dna;
  if (edit.type === 'add' ? grooves.length >= MAX_GROOVES : grooves.length === 0) return session;
  const next = edit.type === 'add' ? [...grooves, edit.stroke] : grooves.slice(0, -1);
  return { ...session, dna: { ...session.dna, grooves: next } };
}
