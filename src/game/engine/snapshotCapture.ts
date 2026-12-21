/**
 * Single-encode PNG snapshot helper for PhotoBoothModal.
 *
 * Encodes an offscreen canvas once via asynchronous `toBlob(..., 'image/png')`
 * and creates a `blob:` preview URL via `URL.createObjectURL(blob)`.
 * Falls back safely to `toDataURL('image/png')` when `toBlob` returns `null`,
 * throws, or `URL.createObjectURL` is unavailable (e.g. synthetic test envs).
 */

export interface EncodedSnapshot {
  blob: Blob | null;
  url: string;
}

export interface CanvasSnapshotSource {
  toBlob?: (callback: BlobCallback, type?: string, quality?: number) => void;
  toDataURL: (type?: string, quality?: number) => string;
}

export async function encodeCanvasSnapshotPng(
  canvas: CanvasSnapshotSource,
): Promise<EncodedSnapshot> {
  const canCreateObjectUrl =
    typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function';

  if (typeof canvas.toBlob === 'function' && canCreateObjectUrl) {
    try {
      const blob = await new Promise<Blob | null>((resolve, reject) => {
        try {
          canvas.toBlob?.((result) => resolve(result), 'image/png');
        } catch (err) {
          reject(err);
        }
      });
      if (blob) {
        return {
          blob,
          url: URL.createObjectURL(blob),
        };
      }
    } catch {
      // Fall through to synchronous data URL fallback
    }
  }

  return {
    blob: null,
    url: canvas.toDataURL('image/png'),
  };
}

export function revokeSnapshotObjectUrl(url: string | null | undefined): void {
  if (
    url &&
    url.startsWith('blob:') &&
    typeof URL !== 'undefined' &&
    typeof URL.revokeObjectURL === 'function'
  ) {
    URL.revokeObjectURL(url);
  }
}
