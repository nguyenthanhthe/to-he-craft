'use client';

/**
 * Heritage festival confetti burst powered by open-source `canvas-confetti` (`catdad/canvas-confetti`).
 * Uses Stitch "Lacquer & Lantern" palette (vermilion, honey gold, ivory, jade, lotus pink),
 * runs on a lightweight overlay canvas with `useWorker: false` (100% compatible with hardened
 * obfuscated static bundles & strict CSP without blob: Workers), and respects reduced motion.
 */
import confetti from 'canvas-confetti';

const HERITAGE_COLORS = ['#C93B2B', '#FDBA49', '#FFDDAF', '#2E7D4F', '#F472B6'];

let launcher: confetti.CreateTypes | null = null;
let overlayCanvas: HTMLCanvasElement | null = null;

function getLauncher(): confetti.CreateTypes | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  if (launcher && overlayCanvas && document.body.contains(overlayCanvas)) {
    return launcher;
  }
  const c = document.createElement('canvas');
  c.setAttribute('aria-hidden', 'true');
  c.style.position = 'fixed';
  c.style.inset = '0';
  c.style.width = '100%';
  c.style.height = '100%';
  c.style.pointerEvents = 'none';
  c.style.zIndex = '60';
  document.body.appendChild(c);
  overlayCanvas = c;
  launcher = confetti.create(c, { resize: true, useWorker: false });
  return launcher;
}

export function fireHeritageConfetti(intensity: 'normal' | 'grand' = 'normal'): void {
  if (typeof window === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  try {
    const fire = getLauncher();
    if (!fire) return;
    void fire({
      particleCount: intensity === 'grand' ? 88 : 50,
      spread: intensity === 'grand' ? 84 : 64,
      startVelocity: intensity === 'grand' ? 40 : 32,
      origin: { y: 0.62 },
      colors: HERITAGE_COLORS,
      ticks: 180,
      disableForReducedMotion: true,
    });
    if (intensity === 'grand') {
      window.setTimeout(() => {
        const f = getLauncher();
        if (!f) return;
        void f({
          particleCount: 40,
          angle: 60,
          spread: 55,
          origin: { x: 0.12, y: 0.68 },
          colors: HERITAGE_COLORS,
          disableForReducedMotion: true,
        });
        void f({
          particleCount: 40,
          angle: 120,
          spread: 55,
          origin: { x: 0.88, y: 0.68 },
          colors: HERITAGE_COLORS,
          disableForReducedMotion: true,
        });
      }, 220);
    }
  } catch {
    // Ignore if canvas-confetti cannot initialize in constrained contexts
  }
}
