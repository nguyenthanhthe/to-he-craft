/**
 * Deterministic offline scoring engine — master spec §3, verbatim.
 * No APIs. Pure functions. Unit-testable.
 */

import type { InputMode, TurnOutcome } from '@/types';

/** Countdown length per turn (seconds). */
export const TURN_SECONDS = 20;

export const MODE_MULTIPLIER: Record<InputMode, number> = {
  cards: 1.0,
  phrase: 1.5,
  'ai-parry': 1.5,
};

/**
 * speedBonus = totalVibeDelta > 0 ? round(500 * ((20 - elapsed) / 20)) : 0
 * Hint toggle costs 30% of the speed bonus.
 */
export function calcSpeedBonus(
  vibeDelta: number,
  elapsedSeconds: number,
  hintPenalty = false,
): number {
  if (vibeDelta <= 0) return 0;
  const remaining = Math.max(0, TURN_SECONDS - elapsedSeconds);
  const raw = Math.round(500 * (remaining / TURN_SECONDS));
  return hintPenalty ? Math.round(raw * 0.7) : raw;
}

/**
 * streak counts the current consecutive-positive run INCLUDING this turn:
 * 0/1 → 1.0x, 2 → 1.2x, 3 → 1.5x, 4+ → 2.0x ("ON FIRE!").
 */
export function calcStreakMultiplier(streak: number): number {
  if (streak >= 4) return 2.0;
  if (streak === 3) return 1.5;
  if (streak === 2) return 1.2;
  return 1.0;
}

/**
 * turnScore = max(0, round(((clarity*12) + (vibe*18) + speedBonus)
 *              * streakMultiplier * modeMultiplier))
 */
export function calcTurnScore(input: {
  clarityDelta: number;
  vibeDelta: number;
  speedBonus: number;
  streakMultiplier: number;
  modeMultiplier: number;
}): number {
  const impact = input.clarityDelta * 12 + input.vibeDelta * 18;
  const raw =
    (impact + input.speedBonus) *
    input.streakMultiplier *
    input.modeMultiplier;
  return Math.max(0, Math.round(raw));
}

/** Resolve a full turn outcome from deltas. */
export function resolveTurn(input: {
  clarityDelta: number;
  vibeDelta: number;
  elapsedSeconds: number;
  /** Streak BEFORE this turn (consecutive positive turns). */
  previousStreak: number;
  mode: InputMode;
  hintPenalty?: boolean;
}): TurnOutcome & { nextStreak: number } {
  const positive = input.vibeDelta > 0;
  const nextStreak = positive ? input.previousStreak + 1 : 0;
  const streakMultiplier = calcStreakMultiplier(nextStreak);
  const modeMultiplier = MODE_MULTIPLIER[input.mode];
  const speedBonus = calcSpeedBonus(
    input.vibeDelta,
    input.elapsedSeconds,
    input.hintPenalty ?? false,
  );
  const turnPoints = calcTurnScore({
    clarityDelta: input.clarityDelta,
    vibeDelta: input.vibeDelta,
    speedBonus,
    streakMultiplier,
    modeMultiplier,
  });
  return {
    clarityDelta: input.clarityDelta,
    vibeDelta: input.vibeDelta,
    speedBonus,
    impactScore: Math.max(0, input.clarityDelta * 12 + input.vibeDelta * 18),
    streakMultiplier,
    modeMultiplier,
    turnPoints,
    nextStreak,
  };
}
