'use client';

/**
 * Safe, reduced-motion-aware haptic feedback helper (`haptics.ts`).
 *
 * Feature-detects `navigator.vibrate`, honors `prefers-reduced-motion: reduce`,
 * throttles repeated drag ticks, and wraps every vibration call in a try-catch
 * so unsupported browsers (iOS Safari, desktop browsers) fail silently.
 */

export type HapticPatternName =
  | 'press'
  | 'kneadPulse'
  | 'sculptStep'
  | 'carveTick'
  | 'snap'
  | 'oops';

export const HAPTIC_PATTERNS: Readonly<Record<HapticPatternName, number | readonly number[]>> = {
  press: 10,
  kneadPulse: 12,
  sculptStep: [14, 24, 18],
  carveTick: 8,
  snap: [12, 18, 22],
  oops: [24, 30, 24],
};

export const HAPTIC_THROTTLE_MS: Readonly<Record<HapticPatternName, number>> = {
  press: 45,
  kneadPulse: 140,
  sculptStep: 80,
  carveTick: 95,
  snap: 80,
  oops: 120,
};

const lastHapticAt = new Map<HapticPatternName, number>();

export function isHapticsSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

export function isReducedMotionPreferred(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  try {
    return Boolean(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch {
    return false;
  }
}

export function resetHapticThrottles(): void {
  lastHapticAt.clear();
}

function getNowMs(overrideMs?: number): number {
  if (typeof overrideMs === 'number' && Number.isFinite(overrideMs)) {
    return overrideMs;
  }
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

/**
 * Trigger a bounded, named haptic cue if supported and not throttled.
 * Returns `true` when `navigator.vibrate` was invoked and returned truthy.
 */
export function triggerHaptic(pattern: HapticPatternName, nowMs?: number): boolean {
  if (!isHapticsSupported()) return false;
  if (isReducedMotionPreferred()) return false;

  const now = getNowMs(nowMs);
  const minGap = HAPTIC_THROTTLE_MS[pattern];
  const prev = lastHapticAt.get(pattern);
  if (prev !== undefined && now - prev < minGap) {
    return false;
  }
  lastHapticAt.set(pattern, now);

  const spec = HAPTIC_PATTERNS[pattern];
  try {
    const vibrateArg: VibratePattern = typeof spec === 'number' ? spec : [...spec];
    return Boolean(navigator.vibrate(vibrateArg));
  } catch {
    return false;
  }
}
