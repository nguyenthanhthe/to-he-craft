import type { FolkBaseId } from '@/atelier/engine/figurineDna';

export interface StudioKeepsake {
  id: string;
  baseId: FolkBaseId;
  createdAt: number;
  dataUrl: string;
}

export const STUDIO_KEEPSAKES_KEY = 'tohe_studio_keepsakes_v1';
export const MAX_STUDIO_KEEPSAKES = 8;

function getStorage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadStudioKeepsakes(storage?: Storage | null): StudioKeepsake[] {
  const store = storage === undefined ? getStorage() : storage;
  if (!store) return [];
  try {
    const raw = store.getItem(STUDIO_KEEPSAKES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is StudioKeepsake =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.baseId === 'string' &&
          typeof item.createdAt === 'number' &&
          typeof item.dataUrl === 'string' &&
          item.dataUrl.startsWith('data:image/'),
      )
      .slice(0, MAX_STUDIO_KEEPSAKES);
  } catch {
    return [];
  }
}

export function saveStudioKeepsake(
  keepsake: StudioKeepsake,
  storage?: Storage | null,
): StudioKeepsake[] {
  const store = storage === undefined ? getStorage() : storage;
  const existing = loadStudioKeepsakes(store).filter((item) => item.id !== keepsake.id);
  const next = [keepsake, ...existing].slice(0, MAX_STUDIO_KEEPSAKES);
  if (store) {
    // Drop oldest entries if storage quota is tight.
    for (let cap = next.length; cap >= 1; cap -= 1) {
      const slice = next.slice(0, cap);
      try {
        store.setItem(STUDIO_KEEPSAKES_KEY, JSON.stringify(slice));
        return slice;
      } catch {
        // Retry with fewer entries.
      }
    }
  }
  return next;
}

export function deleteStudioKeepsake(
  id: string,
  storage?: Storage | null,
): StudioKeepsake[] {
  const store = storage === undefined ? getStorage() : storage;
  const next = loadStudioKeepsakes(store).filter((item) => item.id !== id);
  if (store) {
    try {
      store.setItem(STUDIO_KEEPSAKES_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage write errors.
    }
  }
  return next;
}
