/**
 * Asynchronous Vertex Displacement Delta Resolver for v2 FigurineDNA.
 *
 * Resolves compressed THD2 binary blobs from:
 *  1. In-memory decoded LRU cache (instant hits for repeated renders)
 *  2. Local IndexedDB (`tohe-vertex-deltas-v1`)
 *  3. Stage Wall R2 endpoint (`GET /api/wall?code=XXXXXX&delta=<hash>`) when `wallCode` is given
 *
 * Always fails safely to `null` when offline, missing, expired, or topology-mismatched so
 * postcards, AR Photo Booth, and the Stage Wall cleanly fall back to base mascot geometry.
 */
import { isFigurineDnaV2, type FigurineDNA } from '@/atelier/engine/figurineDna';
import { decodeVertexDeltas } from '@/atelier/engine/vertexDeltaCodec';
import { loadVertexDeltaBlob, saveVertexDeltaBlob } from '@/game/store/vertexDeltaIdb';
import { normalizeWallCode } from '@/lib/routes';

const MAX_DECODED_CACHE = 64;
const decodedCache = new Map<string, Float32Array>();

function cacheKeyFor(dna: FigurineDNA): string | null {
  if (!isFigurineDnaV2(dna) || !dna.deltaHash) return null;
  return `${dna.baseId}:${dna.meshTopologyVersion}:${dna.deltaHash}`;
}

function setCachedDeltas(key: string, deltas: Float32Array): void {
  if (decodedCache.has(key)) {
    decodedCache.delete(key);
  }
  decodedCache.set(key, deltas);
  if (decodedCache.size > MAX_DECODED_CACHE) {
    const oldest = decodedCache.keys().next().value;
    if (oldest !== undefined) decodedCache.delete(oldest);
  }
}

/** Clear the in-memory decoded delta cache (for tests). */
export function clearResolvedVertexDeltaCache(): void {
  decodedCache.clear();
}

export interface ResolveVertexDeltasOptions {
  /** Optional 6-character Stage Wall code to fetch remote deltas from `/api/wall` if not in IDB. */
  wallCode?: string;
  /** Optional preloaded compressed THD2 binary bytes to decode directly. */
  preloadedBytes?: Uint8Array | null;
  /** Optional custom fetch implementation (useful for unit tests). */
  fetchFn?: typeof fetch;
}

/**
 * Resolve and decode vertex displacement deltas for a `FigurineDNA`.
 * Returns `null` for v1 DNA, v2 DNA without `deltaHash`, or any offline/missing/corrupt fallback.
 */
export async function resolveVertexDeltasForDna(
  dna: FigurineDNA,
  options: ResolveVertexDeltasOptions = {},
): Promise<Float32Array | null> {
  if (!isFigurineDnaV2(dna) || !dna.deltaHash) {
    return null;
  }

  const key = cacheKeyFor(dna);
  if (key) {
    const cached = decodedCache.get(key);
    if (cached) return cached;
  }

  let bytes: Uint8Array | null = options.preloadedBytes ?? null;

  if (!bytes) {
    try {
      bytes = await loadVertexDeltaBlob(dna.deltaHash);
    } catch {
      bytes = null;
    }
  }

  if (!bytes && options.wallCode) {
    const code = normalizeWallCode(options.wallCode);
    const activeFetch = options.fetchFn ?? (typeof fetch !== 'undefined' ? fetch : undefined);
    if (code.length === 6 && activeFetch) {
      try {
        const res = await activeFetch(
          `/api/wall?code=${encodeURIComponent(code)}&delta=${encodeURIComponent(dna.deltaHash)}`,
          { cache: 'force-cache' },
        );
        if (res.ok) {
          const buf = await res.arrayBuffer();
          bytes = new Uint8Array(buf);
          // Cache remotely fetched delta in IndexedDB best-effort for offline reuse
          void saveVertexDeltaBlob(dna.deltaHash, bytes).catch(() => {});
        }
      } catch {
        // Offline or network error -> fall back cleanly to base geometry
        bytes = null;
      }
    }
  }

  if (!bytes) return null;

  try {
    const decoded = await decodeVertexDeltas(bytes, {
      expectedTopologyVersion: dna.meshTopologyVersion,
      expectedDeltaHash: dna.deltaHash,
    });
    if (key) {
      setCachedDeltas(key, decoded.deltas);
    }
    return decoded.deltas;
  } catch {
    return null;
  }
}
