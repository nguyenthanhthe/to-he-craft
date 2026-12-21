/**
 * Pure multi-pointer gesture math & coalesced sampling helpers for Volumetric Free Sculpt.
 *
 * Framework-free so pinch zoom, two-finger orbit clamping, and coalesced event fallback
 * can be unit-tested deterministically without DOM or React mocks.
 */

export interface PointerPoint {
  x: number;
  y: number;
}

export interface TwoPointerMetrics {
  dist: number;
  midX: number;
  midY: number;
}

export interface CoalescablePointerEventLike {
  clientX: number;
  clientY: number;
  getCoalescedEvents?: () => ReadonlyArray<{ clientX: number; clientY: number }>;
}

export const VOLUMETRIC_ZOOM_MIN = 3.1;
export const VOLUMETRIC_ZOOM_MAX = 7.6;
export const VOLUMETRIC_PITCH_MIN = -0.28;
export const VOLUMETRIC_PITCH_MAX = 0.28;

export function clampVolumetricZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return 5.15;
  return Math.max(VOLUMETRIC_ZOOM_MIN, Math.min(VOLUMETRIC_ZOOM_MAX, zoom));
}

export function clampVolumetricPitch(pitch: number): number {
  if (!Number.isFinite(pitch)) return 0;
  return Math.max(VOLUMETRIC_PITCH_MIN, Math.min(VOLUMETRIC_PITCH_MAX, pitch));
}

export function computeTwoPointerMetrics(p1: PointerPoint, p2: PointerPoint): TwoPointerMetrics {
  return {
    dist: Math.hypot(p2.x - p1.x, p2.y - p1.y),
    midX: (p1.x + p2.x) * 0.5,
    midY: (p1.y + p2.y) * 0.5,
  };
}

/**
 * Updates camera zoom distance from a two-finger pinch delta.
 * Spreading fingers apart (`nextDist > prevDist`) zooms in (reduces camera distance toward 3.1).
 * Pinching fingers together (`nextDist < prevDist`) zooms out (increases camera distance toward 7.6).
 */
export function computePinchZoom(
  currentZoom: number,
  prevDist: number,
  nextDist: number,
  viewportMinDim: number,
): number {
  if (!Number.isFinite(prevDist) || !Number.isFinite(nextDist)) {
    return clampVolumetricZoom(currentZoom);
  }
  const distDelta = nextDist - prevDist;
  const normScale = Math.max(180, viewportMinDim);
  const zoomDelta = -(distDelta / normScale) * 6.5;
  return clampVolumetricZoom(currentZoom + zoomDelta);
}

/**
 * Updates turntable yaw, yawVel, and clamped pitch from a two-finger midpoint translation.
 * Matches single-finger orbit sensitivity in GameBenchCanvas.tsx.
 */
export function computeTwoFingerOrbit(
  prevMidX: number,
  prevMidY: number,
  nextMidX: number,
  nextMidY: number,
  width: number,
  height: number,
  currentYaw: number,
  currentPitch: number,
): { yaw: number; yawVel: number; pitch: number } {
  const dx = nextMidX - prevMidX;
  const dy = nextMidY - prevMidY;
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  return {
    yaw: currentYaw + (dx / safeW) * 5.2,
    yawVel: (dx / safeW) * 18,
    pitch: clampVolumetricPitch(currentPitch + (dy / safeH) * 1.4),
  };
}

/**
 * Extracts high-frequency coalesced pointer samples when supported and non-empty,
 * safely falling back to `[nativeEvent]` when absent or empty.
 */
export function extractCoalescedPointerSamples<T extends CoalescablePointerEventLike>(
  nativeEvent: T,
): ReadonlyArray<{ clientX: number; clientY: number }> {
  if (typeof nativeEvent.getCoalescedEvents === 'function') {
    const coalesced = nativeEvent.getCoalescedEvents();
    if (coalesced && coalesced.length > 0) {
      return coalesced;
    }
  }
  return [nativeEvent];
}
