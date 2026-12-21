'use client';

let gameStallModulePromise: Promise<typeof import('./GameStallScreen')> | null = null;

/**
 * Shared dynamic loader for `GameStallScreen` so pointer-enter/focus preloading
 * on `LandingScreen` reuses the exact same in-flight module promise as `next/dynamic`.
 */
export function loadGameStallScreenModule(): Promise<typeof import('./GameStallScreen')> {
  if (!gameStallModulePromise) {
    gameStallModulePromise = import('./GameStallScreen').catch((err) => {
      gameStallModulePromise = null;
      throw err;
    });
  }
  return gameStallModulePromise;
}

/** Fire-and-forget preload helper invoked on play-button hover or focus. */
export function preloadGameStallScreen(): void {
  void loadGameStallScreenModule().catch(() => {
    // Best-effort preload; clicking Play retries via `next/dynamic`.
  });
}
