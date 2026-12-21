/**
 * WebGL renderer lifecycle for the craft bench.
 *
 * Owns the WebGL context-lost/restored listeners and studio disposal so the
 * React component can cleanly stop its animation loop, surface explicit state,
 * and remount a fresh canvas when the player retries.
 */
export type BenchRendererState = 'initializing' | 'active' | 'unavailable' | 'context-lost';

export function usesIllustratedBench(require3D: boolean, state: BenchRendererState): boolean {
  return !require3D && (state === 'unavailable' || state === 'context-lost');
}

export interface RendererEventTarget {
  addEventListener(type: 'webglcontextlost' | 'webglcontextrestored', listener: (event: Event) => void): void;
  removeEventListener(type: 'webglcontextlost' | 'webglcontextrestored', listener: (event: Event) => void): void;
}

export interface DisposableStudio {
  dispose(): void;
}

export interface BenchRendererSessionOptions<T extends DisposableStudio> {
  canvas: RendererEventTarget;
  require3D: boolean;
  createStudio: () => T;
  onState: (state: BenchRendererState) => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
  onFallback?: () => void;
}

export interface BenchRendererSession<T> {
  getStudio(): T | null;
  getState(): BenchRendererState;
  dispose(): void;
}

export function createBenchRendererSession<T extends DisposableStudio>(
  options: BenchRendererSessionOptions<T>,
): BenchRendererSession<T> {
  const {
    canvas,
    require3D,
    createStudio,
    onState,
    onContextLost,
    onContextRestored,
    onFallback,
  } = options;
  let studio: T | null = null;
  let state: BenchRendererState = 'initializing';
  let disposed = false;

  const handleContextLost = (event: Event) => {
    if (disposed || !studio || state !== 'active') return;
    // Required by the WebGL spec so the browser may later restore the context.
    event.preventDefault?.();
    state = 'context-lost';
    onState(state);
    onContextLost?.();
    if (usesIllustratedBench(require3D, state)) onFallback?.();
  };

  const handleContextRestored = () => {
    if (disposed || !studio || state !== 'context-lost') return;
    state = 'active';
    onState(state);
    onContextRestored?.();
  };

  try {
    studio = createStudio();
    // Three.js owns its context lifecycle. Register after its renderer so
    // its restore callback runs before consumers re-enable the bench.
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);
    if (!disposed) {
      state = 'active';
      onState(state);
    }
  } catch {
    studio = null;
    if (!disposed) {
      state = 'unavailable';
      onState(state);
      // Legacy routes may keep their illustrated fallback. Studio sets
      // require3D so an unavailable context is an explicit error, never success.
      if (usesIllustratedBench(require3D, state)) onFallback?.();
    }
  }

  return {
    getStudio: () => studio,
    getState: () => state,
    dispose() {
      if (disposed) return;
      disposed = true;
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      const active = studio;
      studio = null;
      active?.dispose();
    },
  };
}
