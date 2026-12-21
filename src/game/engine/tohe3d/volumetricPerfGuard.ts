import type { VolumetricQuality } from './volumetricSdf';

export const SLOW_FRAME_THRESHOLD_MS = 33.3;
export const SLOW_FRAME_STREAK_REQUIRED = 4;
export const DOWNGRADE_COOLDOWN_MS = 3000;
export const VISIBILITY_SPIKE_THRESHOLD_MS = 250;

export interface FramePacingState {
  slowStreak: number;
  lastTriggerTs: number | null;
  visibilityResumed: boolean;
}

export interface RecordRafFrameOptions {
  active?: boolean;
  reducedMotion?: boolean;
}

export function createFramePacingState(): FramePacingState {
  return {
    slowStreak: 0,
    lastTriggerTs: null,
    visibilityResumed: false,
  };
}

export function resetFramePacingState(
  state: FramePacingState,
  options?: { resetCooldown?: boolean },
): void {
  state.slowStreak = 0;
  state.visibilityResumed = false;
  if (options?.resetCooldown) {
    state.lastTriggerTs = null;
  }
}

export function markVisibilityResumed(state: FramePacingState): void {
  state.slowStreak = 0;
  state.visibilityResumed = true;
}

/**
 * Evaluate consecutive `requestAnimationFrame` timestamp deltas (`ts - lastTs`).
 * Returns `true` when 4 consecutive active frames exceed `33.3ms` outside the
 * `3000ms` post-downgrade cooldown window.
 *
 * Skips:
 * - inactive / reduced-motion frames
 * - first frame after wake (`lastTs <= 0`)
 * - post-visibility-resume spikes exceeding `250ms`
 */
export function recordRafFrameDelta(
  state: FramePacingState,
  ts: number,
  lastTs: number,
  options?: RecordRafFrameOptions,
): boolean {
  if (options?.reducedMotion || options?.active === false) {
    state.slowStreak = 0;
    return false;
  }

  if (lastTs <= 0) {
    return false;
  }

  const deltaMs = ts - lastTs;
  if (!Number.isFinite(deltaMs) || deltaMs <= 0) {
    return false;
  }

  if (state.visibilityResumed) {
    state.visibilityResumed = false;
    if (deltaMs > VISIBILITY_SPIKE_THRESHOLD_MS) {
      state.slowStreak = 0;
      return false;
    }
  }

  if (deltaMs > SLOW_FRAME_THRESHOLD_MS) {
    if (state.lastTriggerTs !== null && ts - state.lastTriggerTs < DOWNGRADE_COOLDOWN_MS) {
      state.slowStreak = 0;
      return false;
    }
    state.slowStreak += 1;
    if (state.slowStreak >= SLOW_FRAME_STREAK_REQUIRED) {
      state.slowStreak = 0;
      state.lastTriggerTs = ts;
      return true;
    }
    return false;
  }

  state.slowStreak = 0;
  return false;
}

export interface VolumetricQualityGuardState {
  quality: VolumetricQuality;
  renderFallback: boolean;
  autoDowngraded: boolean;
  pendingBalancedDowngrade: boolean;
}

export type SlowFrameAction = 'none' | 'defer-balanced' | 'apply-balanced' | 'enable-fallback';

export function createVolumetricQualityGuardState(
  quality: VolumetricQuality,
): VolumetricQualityGuardState {
  return {
    quality,
    renderFallback: false,
    autoDowngraded: false,
    pendingBalancedDowngrade: false,
  };
}

/**
 * Decide how Free Sculpt should respond to a confirmed slow-frame trigger:
 * - In `detailed` mode during an active stroke: defer `setQuality('balanced')` until `pointerup` / `pointercancel`.
 * - In `detailed` mode when idle: apply `setQuality('balanced')` immediately.
 * - In `balanced` mode: escalate to the lightweight render fallback (1x DPR, shadows off) instead of no-oping.
 */
export function handleSlowFrameTransition(
  state: VolumetricQualityGuardState,
  isStrokeActive: boolean,
): { nextState: VolumetricQualityGuardState; action: SlowFrameAction } {
  if (state.quality === 'detailed') {
    if (isStrokeActive) {
      return {
        nextState: {
          ...state,
          pendingBalancedDowngrade: true,
        },
        action: 'defer-balanced',
      };
    }
    return {
      nextState: {
        ...state,
        quality: 'balanced',
        autoDowngraded: true,
        pendingBalancedDowngrade: false,
      },
      action: 'apply-balanced',
    };
  }

  if (!state.renderFallback) {
    return {
      nextState: {
        ...state,
        renderFallback: true,
        autoDowngraded: true,
      },
      action: 'enable-fallback',
    };
  }

  return { nextState: state, action: 'none' };
}

/**
 * Flush any deferred `detailed` -> `balanced` downgrade when a stroke commits or cancels.
 */
export function flushPendingQualityDowngrade(
  state: VolumetricQualityGuardState,
): { nextState: VolumetricQualityGuardState; appliedBalanced: boolean } {
  if (state.pendingBalancedDowngrade && state.quality === 'detailed') {
    return {
      nextState: {
        ...state,
        quality: 'balanced',
        autoDowngraded: true,
        pendingBalancedDowngrade: false,
      },
      appliedBalanced: true,
    };
  }
  if (state.pendingBalancedDowngrade) {
    return {
      nextState: {
        ...state,
        pendingBalancedDowngrade: false,
      },
      appliedBalanced: false,
    };
  }
  return { nextState: state, appliedBalanced: false };
}

/**
 * Handle a manual quality toggle in the Clay Studio Drawer.
 * Selecting `detailed` clears `autoDowngraded` and resets the render fallback tier.
 */
export function handleManualQualityTransition(
  state: VolumetricQualityGuardState,
  nextQuality: VolumetricQuality,
): { nextState: VolumetricQualityGuardState; resetFallback: boolean } {
  const resetFallback = nextQuality === 'detailed' && state.renderFallback;
  return {
    nextState: {
      quality: nextQuality,
      renderFallback: nextQuality === 'detailed' ? false : state.renderFallback,
      autoDowngraded: false,
      pendingBalancedDowngrade: false,
    },
    resetFallback,
  };
}
