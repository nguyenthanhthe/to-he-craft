'use client';

/**
 * Lightweight, SSR-safe mobile haptics helper (`haptics.ts`).
 *
 * - Feature-detects `navigator.vibrate`.
 * - Respects `prefers-reduced-motion: reduce`.
 * - Enforces minimum cooldowns between rapid drag ticks so high-refresh
 *   touch screens do not saturate the vibration motor.
 * - Guards all calls in try-catch so desktop browsers and iOS Safari silently no-op.
 */

export type HapticCueName = 'press' | 'dragTick' | 'sculptStep' | 'snap' | 'oops';

const CUE_PATTERNS: Record<HapticCueName, number | number[]> = {
  press: 10,
  dragTick: 6,
  sculptStep: [14, 24, 18],
  snap: [12, 18, 22],
  oops: [20, 30, 20],
};

const CUE_COOLDOWN_MS: Record<HapticCueName, number> = {
  press: 40,
  dragTick: 75,
  sculptStep: 60,
  snap: 60,
  oops: 80,
};

const lastCueAt = new Map<HapticCueName, number>();

function nowMs(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export function isHapticsSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.vibrate === 'function' &&
    !prefersReducedMotion()
  );
}

function triggerCue(cue: HapticCueName, minCooldownMs?: number): boolean {
  if (!isHapticsSupported()) return false;

  const now = nowMs();
  const cooldown = minCooldownMs ?? CUE_COOLDOWN_MS[cue];
  const prev = lastCueAt.get(cue);
  if (prev !== undefined && now - prev < cooldown) {
    return false;
  }

  try {
    const ok = navigator.vibrate(CUE_PATTERNS[cue]);
    lastCueAt.set(cue, now);
    return ok !== false;
  } catch {
    return false;
  }
}

/** Tactile pulse on initial clay press or comb contact. */
export function press(): boolean {
  return triggerCue('press');
}

/** Subtle throttled vibration tick during active kneading, sculpting, or comb drags. */
export function dragTick(minCooldownMs = CUE_COOLDOWN_MS.dragTick): boolean {
  return triggerCue('dragTick', Math.max(CUE_COOLDOWN_MS.dragTick, minCooldownMs));
}

/** Crisp confirmation pulse when a sculpt gesture step completes. */
export function sculptStep(): boolean {
  return triggerCue('sculptStep');
}

/** Magnetic lock pulse when an accessory snaps onto the figurine. */
export function snap(): boolean {
  return triggerCue('snap');
}

/** Gentle double-tap pulse on a missed sculpt stroke or accessory drop. */
export function oops(): boolean {
  return triggerCue('oops');
}

export const haptics = {
  press,
  dragTick,
  sculptStep,
  snap,
  oops,
  isSupported: isHapticsSupported,
} as const;

/** @internal Reset cooldown state for unit tests. */
export function __resetHapticsForTests(): void {
  lastCueAt.clear();
}
