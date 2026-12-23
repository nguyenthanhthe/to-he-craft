// The counter and the workshop use independent WebGL contexts. Keep their
// coordinates and progress in sync without re-rendering React on each frame.
export type Destination = 'tray' | 'chest' | 'orders' | 'shelf';
export type Travel = { target: Destination; returning: boolean };

export const counters = new WeakMap<HTMLCanvasElement, (target: Destination) => { x: number; y: number }>();

function ramp(t: number, from: number, to: number) {
  const x = Math.max(0, Math.min(1, (t - from) / (to - from)));
  return x * x * (3 - 2 * x);
}

export function travelPose(t: number, returning: boolean) {
  const p = returning ? 1 - t : t;
  return {
    approach: ramp(p, 0, .84),
    opacity: 1 - ramp(p, .26, .82),
    labels: 1 - ramp(p, 0, .29),
    zoom: .92 + .08 * ramp(p, .27, 1),
  };
}

export function moveBetweenScenes(root: HTMLElement, trip: Travel, done: () => void) {
  const layerEl = root.querySelector<HTMLElement>('.booth-layer');
  if (!layerEl) {
    done();
    return () => {};
  }
  const layer = layerEl;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const animations: Animation[] = [];
  const duration = trip.returning ? 690 : 840;
  let frame = 0;
  let stable = 0;
  let lastFrame = 0;
  const requested = performance.now();
  let stopped = false;
  function cleanup() {
    stopped = true;
    clearTimeout(deadline);
    cancelAnimationFrame(frame);
    reduced.removeEventListener('change', finish);
    for (const animation of animations) animation.cancel();
  }
  function finish() {
    if (stopped) return;
    cleanup();
    done();
  }
  function prepare(now: number) {
    if (stopped) return;
    if (reduced.matches || document.hidden) return finish();
    const canvas = layer.querySelector('canvas');
    const project = canvas && counters.get(canvas);
    const ready = root.querySelector('.stitch-tray canvas[data-painted], .stitch-ticket, .stitch-renderer-state');
    // Let shader compilation drain before starting the timed dissolve.
    stable = ready && now - lastFrame <= 48 ? stable + 1 : 0;
    lastFrame = now;
    if ((!project && !layer.querySelector('[data-fallback=true]')) || !ready ||
      (stable < 3 && now - requested < 2100)) {
      frame = requestAnimationFrame(prepare);
      return;
    }

    // A pan and zoom of an orthographic camera has the same screen transform
    // at every depth. Composite that projection, including the wooden counter,
    // rather than submitting both WebGL scenes during a dissolve on Android.
    const booth = layer.querySelector<HTMLElement>('.craft-booth');
    if (!booth) return finish();
    const bench = root.querySelector<HTMLElement>('.stitch-bench, .stitch-ticket');
    const bounds = booth.getBoundingClientRect();
    const cx = bounds.left + bounds.width / 2;
    const cy = bounds.top + bounds.height / 2;
    const source = project?.(trip.target) ?? { x: cx, y: cy };
    const destination = root.querySelector('.stitch-tray, .stitch-ticket')?.getBoundingClientRect();
    const dx = destination ? destination.left + destination.width / 2 - source.x : 0;
    const dy = destination ? destination.top + destination.height / 2 - source.y : 0;
    const poses = Array.from({ length: 33 }, (_, i) => travelPose(i / 32, trip.returning));
    const options: KeyframeAnimationOptions = { duration, fill: 'both' };
    const fade = layer.animate(poses.map(p => ({ opacity: p.opacity })), options);
    animations.push(fade, booth.animate(poses.map(({ approach: a }) => {
      const x = a * (dx + (cx - source.x) * 1.18);
      const y = a * (dy + (cy - source.y) * 1.18);
      return { transform: 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + (1 + 1.18 * a) + ')' };
    }), options));
    if (bench) animations.push(bench.animate(poses.map(p => ({ transform: 'scale(' + p.zoom + ')' })), options));
    for (const label of booth.querySelectorAll('button span, h1, p, footer')) {
      animations.push(label.animate(poses.map(p => ({ opacity: p.labels })), options));
    }
    fade.onfinish = finish;
  }
  const deadline = window.setTimeout(finish, 4200);
  reduced.addEventListener('change', finish);
  frame = requestAnimationFrame(prepare);
  return cleanup;
}
