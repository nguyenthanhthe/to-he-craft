'use client';

/**
 * Lightweight idle and pointer/focus intent prefetcher.
 *
 * - Respects the browser Save-Data hint (`navigator.connection.saveData`).
 * - Never blocks first paint (uses `requestIdleCallback` with a safe timeout fallback).
 * - Deduplicates repeated intent triggers and catches network errors silently.
 */

export interface NetworkInformationLike {
  saveData?: boolean;
}

export interface NavigatorConnectionLike {
  connection?: NetworkInformationLike;
}

export interface IdleWindowLike {
  requestIdleCallback?: (
    callback: () => void,
    options?: { timeout?: number },
  ) => number;
  cancelIdleCallback?: (handle: number) => void;
  setTimeout: (callback: () => void, ms: number) => ReturnType<typeof setTimeout>;
  clearTimeout: (handle: ReturnType<typeof setTimeout>) => void;
}

export function isSaveDataEnabled(
  nav: NavigatorConnectionLike | undefined = typeof navigator !== 'undefined'
    ? (navigator as Navigator & NavigatorConnectionLike)
    : undefined,
): boolean {
  return Boolean(nav?.connection?.saveData);
}

export function createSafePrefetcher(
  loader: () => Promise<unknown>,
  options?: { getNavigator?: () => NavigatorConnectionLike | undefined },
): () => void {
  let inflight: Promise<unknown> | null = null;
  let loaded = false;

  return () => {
    if (loaded || inflight) return;
    const nav = options?.getNavigator
      ? options.getNavigator()
      : typeof navigator !== 'undefined'
        ? (navigator as Navigator & NavigatorConnectionLike)
        : undefined;
    if (isSaveDataEnabled(nav)) return;

    try {
      const pending = loader();
      inflight = pending;
      void pending.then(
        () => {
          loaded = true;
          inflight = null;
        },
        () => {
          // Catch network/chunk load errors silently and allow a later retry.
          inflight = null;
        },
      );
    } catch {
      inflight = null;
    }
  };
}

export function scheduleIdlePrefetch(
  trigger: () => void,
  options?: {
    idleTimeoutMs?: number;
    fallbackDelayMs?: number;
    win?: IdleWindowLike | undefined;
    nav?: NavigatorConnectionLike | undefined;
  },
): () => void {
  const win =
    options?.win !== undefined
      ? options.win
      : typeof window !== 'undefined'
        ? (window as unknown as IdleWindowLike)
        : undefined;
  if (!win) return () => {};
  if (isSaveDataEnabled(options?.nav)) return () => {};

  const idleTimeoutMs = options?.idleTimeoutMs ?? 2000;
  const fallbackDelayMs = options?.fallbackDelayMs ?? 1200;

  if (typeof win.requestIdleCallback === 'function') {
    const idleId = win.requestIdleCallback(
      () => {
        trigger();
      },
      { timeout: idleTimeoutMs },
    );
    return () => {
      if (typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleId);
      }
    };
  }

  const timerId = win.setTimeout(() => {
    trigger();
  }, fallbackDelayMs);
  return () => {
    win.clearTimeout(timerId);
  };
}
