/**
 * Client IndexedDB Binary Store for Compressed v2 Figurine Vertex Deltas (`tohe-vertex-deltas-v1`).
 *
 * Keeps binary geometry blobs completely out of Zustand `localStorage` (`tohe-game-v4`),
 * while providing safe save, load, delete, and orphan-pruning operations alongside the
 * 30-item figurine collection. Gracefully falls back to an in-memory Map in SSR, Node
 * tests, or restricted private-browsing environments where `indexedDB` is unavailable.
 */
import { DELTA_HASH_REGEX } from '@/atelier/engine/figurineDna';
import { MAX_COMPRESSED_DELTA_BYTES } from '@/atelier/engine/vertexDeltaCodec';

export const VERTEX_DELTA_IDB_NAME = 'tohe-vertex-deltas-v1';
export const VERTEX_DELTA_IDB_VERSION = 1;
export const VERTEX_DELTA_STORE_NAME = 'deltas';

export interface VertexDeltaBlobStoreAdapter {
  save: (hash: string, bytes: Uint8Array) => Promise<boolean>;
  load: (hash: string) => Promise<Uint8Array | null>;
  remove: (hash: string) => Promise<boolean>;
  listHashes: () => Promise<string[]>;
}

interface StoredDeltaRecord {
  hash: string;
  bytes: Uint8Array;
  updatedAt: number;
}

const memoryFallback = new Map<string, Uint8Array>();
let customAdapter: VertexDeltaBlobStoreAdapter | null = null;
let cachedDbPromise: Promise<IDBDatabase | null> | null = null;

/** Inject a custom storage adapter (primarily for deterministic unit tests). Pass `null` to restore default. */
export function setVertexDeltaStoreAdapter(adapter: VertexDeltaBlobStoreAdapter | null): void {
  customAdapter = adapter;
}

/** Clear the in-memory fallback store (for tests). */
export function clearMemoryVertexDeltaFallback(): void {
  memoryFallback.clear();
}

function isValidHash(hash: string): boolean {
  return typeof hash === 'string' && DELTA_HASH_REGEX.test(hash);
}

function openDeltaDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (cachedDbPromise) return cachedDbPromise;

  cachedDbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const req = indexedDB.open(VERTEX_DELTA_IDB_NAME, VERTEX_DELTA_IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(VERTEX_DELTA_STORE_NAME)) {
          db.createObjectStore(VERTEX_DELTA_STORE_NAME, { keyPath: 'hash' });
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onversionchange = () => {
          db.close();
          cachedDbPromise = null;
        };
        resolve(db);
      };
      req.onerror = () => {
        cachedDbPromise = null;
        resolve(null);
      };
      req.onblocked = () => {
        cachedDbPromise = null;
        resolve(null);
      };
    } catch {
      cachedDbPromise = null;
      resolve(null);
    }
  });

  return cachedDbPromise;
}

/** Save a compressed vertex delta blob keyed by its lowercase hex `deltaHash`. */
export async function saveVertexDeltaBlob(hash: string, bytes: Uint8Array): Promise<boolean> {
  if (!isValidHash(hash)) return false;
  if (!(bytes instanceof Uint8Array) || bytes.byteLength === 0 || bytes.byteLength > MAX_COMPRESSED_DELTA_BYTES) {
    return false;
  }

  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);

  if (customAdapter) {
    return customAdapter.save(hash, copy);
  }

  const db = await openDeltaDb();
  if (!db) {
    memoryFallback.set(hash, copy);
    return true;
  }

  return new Promise<boolean>((resolve) => {
    try {
      const tx = db.transaction(VERTEX_DELTA_STORE_NAME, 'readwrite');
      const store = tx.objectStore(VERTEX_DELTA_STORE_NAME);
      const record: StoredDeltaRecord = {
        hash,
        bytes: copy,
        updatedAt: Date.now(),
      };
      store.put(record);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => {
        memoryFallback.set(hash, copy);
        resolve(false);
      };
      tx.onabort = () => {
        memoryFallback.set(hash, copy);
        resolve(false);
      };
    } catch {
      memoryFallback.set(hash, copy);
      resolve(false);
    }
  });
}

/** Load a compressed vertex delta blob by its `deltaHash`, or `null` if missing. */
export async function loadVertexDeltaBlob(hash: string): Promise<Uint8Array | null> {
  if (!isValidHash(hash)) return null;

  if (customAdapter) {
    return customAdapter.load(hash);
  }

  const db = await openDeltaDb();
  if (!db) {
    const cached = memoryFallback.get(hash);
    return cached ? new Uint8Array(cached) : null;
  }

  return new Promise<Uint8Array | null>((resolve) => {
    try {
      const tx = db.transaction(VERTEX_DELTA_STORE_NAME, 'readonly');
      const store = tx.objectStore(VERTEX_DELTA_STORE_NAME);
      const req = store.get(hash);
      req.onsuccess = () => {
        const rec = req.result as StoredDeltaRecord | undefined;
        if (rec?.bytes instanceof Uint8Array) {
          resolve(new Uint8Array(rec.bytes));
          return;
        }
        if (rec?.bytes && ArrayBuffer.isView(rec.bytes)) {
          const view = rec.bytes as ArrayBufferView;
          resolve(new Uint8Array(view.buffer.slice(view.byteOffset, view.byteOffset + view.byteLength)));
          return;
        }
        const mem = memoryFallback.get(hash);
        resolve(mem ? new Uint8Array(mem) : null);
      };
      req.onerror = () => {
        const mem = memoryFallback.get(hash);
        resolve(mem ? new Uint8Array(mem) : null);
      };
    } catch {
      const mem = memoryFallback.get(hash);
      resolve(mem ? new Uint8Array(mem) : null);
    }
  });
}

/** Delete a single compressed vertex delta blob by its `deltaHash`. */
export async function deleteVertexDeltaBlob(hash: string): Promise<boolean> {
  if (!isValidHash(hash)) return false;

  memoryFallback.delete(hash);
  if (customAdapter) {
    return customAdapter.remove(hash);
  }

  const db = await openDeltaDb();
  if (!db) return true;

  return new Promise<boolean>((resolve) => {
    try {
      const tx = db.transaction(VERTEX_DELTA_STORE_NAME, 'readwrite');
      const store = tx.objectStore(VERTEX_DELTA_STORE_NAME);
      store.delete(hash);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

/** List all stored `deltaHash` keys in IndexedDB (or fallback store). */
export async function listVertexDeltaHashes(): Promise<string[]> {
  if (customAdapter) {
    return customAdapter.listHashes();
  }

  const db = await openDeltaDb();
  if (!db) {
    return Array.from(memoryFallback.keys());
  }

  return new Promise<string[]>((resolve) => {
    try {
      const tx = db.transaction(VERTEX_DELTA_STORE_NAME, 'readonly');
      const store = tx.objectStore(VERTEX_DELTA_STORE_NAME);
      const req = store.getAllKeys();
      req.onsuccess = () => {
        const keys = Array.isArray(req.result)
          ? req.result.filter((k): k is string => typeof k === 'string')
          : [];
        resolve(keys);
      };
      req.onerror = () => resolve(Array.from(memoryFallback.keys()));
    } catch {
      resolve(Array.from(memoryFallback.keys()));
    }
  });
}

/**
 * Delete every stored vertex delta blob whose hash is NOT present in `keepHashes`.
 * Returns the number of orphaned blobs deleted.
 */
export async function pruneVertexDeltaBlobs(keepHashes: ReadonlySet<string>): Promise<number> {
  const existing = await listVertexDeltaHashes();
  let deleted = 0;
  for (const hash of existing) {
    if (!keepHashes.has(hash)) {
      const ok = await deleteVertexDeltaBlob(hash);
      if (ok) deleted += 1;
    }
  }
  return deleted;
}
