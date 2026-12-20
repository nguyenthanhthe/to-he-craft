/**
 * Pure geometry helpers for Tò He v4:
 *  1. `foldGain` (ported from the codex fold-gain branch): sample-rate independent kneading chord length.
 *  2. `computeCoverDrawRect` & `mapVideoLandmarkToViewfinder`: exact center-crop mapping between
 *     MediaPipe HandLandmarker source-video coordinates and the 4:5 AR Photo Booth viewfinder.
 */
export function foldGain(ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy);
  if (!Number.isFinite(len) || len < 1e-6) return 0;

  const closest = -(ax * dx + ay * dy) / len;
  const distance = (ax * dy - ay * dx) / len;
  const half = Math.sqrt(Math.max(0, 1 - distance * distance));
  const clippedLen = Math.max(0, Math.min(len, closest + half) - Math.max(0, closest - half));
  return clippedLen / 9;
}

export function computeCoverDrawRect(
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
): { dx: number; dy: number; dw: number; dh: number } {
  const sr = srcW / Math.max(1, srcH);
  const dr = dstW / Math.max(1, dstH);
  if (sr > dr) {
    const dh = dstH;
    const dw = dstH * sr;
    return { dx: (dstW - dw) * 0.5, dy: 0, dw, dh };
  }
  const dw = dstW;
  const dh = dstW / Math.max(0.01, sr);
  return { dx: 0, dy: (dstH - dh) * 0.5, dw, dh };
}

export function mapVideoLandmarkToViewfinder(
  lx: number,
  ly: number,
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
  mirrorX: boolean,
): { x: number; y: number } {
  const { dx, dy, dw, dh } = computeCoverDrawRect(srcW, srcH, dstW, dstH);
  const mappedX = (dx + lx * dw) / Math.max(1, dstW);
  const mappedY = (dy + ly * dh) / Math.max(1, dstH);
  return {
    x: Math.max(0.14, Math.min(0.86, mirrorX ? 1 - mappedX : mappedX)),
    y: Math.max(0.18, Math.min(0.82, mappedY)),
  };
}
