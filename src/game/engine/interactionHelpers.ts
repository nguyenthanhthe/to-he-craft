/**
 * Pure interaction & state-transition helpers shared by leaf UI components
 * (`RushStatusBar`, `KneadMeters`, `GameBenchCanvas`, `GameStallScreen`)
 * and deterministic Node regression tests (`npm test`).
 */
import type { KneadEvaluation, KneadQuality } from './craftLoopEngine';

export interface RectBounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface RushTickSnapshot {
  rushSecs: number;
  patiencePct: number;
  lowPatience: boolean;
  patienceExpired: boolean;
  timeUp: boolean;
}

export const RUSH_LOW_PATIENCE_THRESHOLD = 0.35;
export const ACC_SNAP_RADIUS = 0.26;
export const ACC_INSIDE_MARGIN = 0.05;

/** Compute Rush countdown, patience fraction, and discrete transition flags. */
export function computeRushTickState(
  now: number,
  rushDeadline: number,
  guestStartAt: number,
  patienceDurationSec: number,
): RushTickSnapshot {
  const safeDurationMs = Math.max(1, patienceDurationSec * 1000);
  const remainingMs = rushDeadline - now;
  const rushSecs = Math.max(0, Math.ceil(remainingMs / 1000));
  const elapsedMs = Math.max(0, now - guestStartAt);
  const patiencePct = Math.max(0, Math.min(1, 1 - elapsedMs / safeDurationMs));
  return {
    rushSecs,
    patiencePct,
    lowPatience: patiencePct < RUSH_LOW_PATIENCE_THRESHOLD,
    patienceExpired: patiencePct <= 0,
    timeUp: rushDeadline > 0 && now >= rushDeadline,
  };
}

export interface KneadCommitCursor {
  ready: boolean;
  quality: KneadQuality;
}

/**
 * Determine whether a live kneading update should commit to `GameStallScreen`.
 * Commits only on discrete readiness or quality-tier transitions, or when forced
 * (pointer release, cancel, or Quick Knead).
 */
export function shouldCommitKneadUpdate(
  prev: KneadCommitCursor,
  nextEval: KneadEvaluation,
  forceCommit = false,
): boolean {
  if (forceCommit) return true;
  return prev.ready !== nextEval.readyToSculpt || prev.quality !== nextEval.quality;
}

/** Check whether a viewport pointer coordinate falls inside a cached element rect. */
export function isPointInsideRect(
  rect: RectBounds | null,
  clientX: number,
  clientY: number,
): boolean {
  if (!rect) return false;
  return (
    clientX >= rect.left &&
    clientX <= rect.right &&
    clientY >= rect.top &&
    clientY <= rect.bottom
  );
}

export interface AccDragResolution {
  nx: number;
  ny: number;
  inside: boolean;
  snapped: boolean;
}

/**
 * Resolve normalized overlay coordinates and magnetic socket snap from cached
 * overlay bounds without triggering a layout read (`getBoundingClientRect`).
 */
export function resolveAccDragTarget(
  bounds: RectBounds,
  clientX: number,
  clientY: number,
  socket: { nx: number; ny: number },
): AccDragResolution {
  const cx = clientX - bounds.left;
  const cy = clientY - bounds.top;
  const nx = bounds.width > 0 ? cx / bounds.width : 0.5;
  const ny = bounds.height > 0 ? cy / bounds.height : 0.5;
  const inside =
    nx >= -ACC_INSIDE_MARGIN &&
    nx <= 1 + ACC_INSIDE_MARGIN &&
    ny >= -ACC_INSIDE_MARGIN &&
    ny <= 1 + ACC_INSIDE_MARGIN;
  const snapped = inside && Math.hypot(nx - socket.nx, ny - socket.ny) <= ACC_SNAP_RADIUS;
  return { nx, ny, inside, snapped };
}
