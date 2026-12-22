/**
 * Quantized & Compressed Vertex Displacement Delta Codec (THD2).
 *
 * Binary wire format (20-byte header + deflate/gzip compressed Int16 LE stream):
 *   - Bytes 0..3:   Magic bytes `"THD2"` (0x54, 0x48, 0x44, 0x32)
 *   - Byte  4:      Codec version = 1
 *   - Byte  5:      Compression algorithm flag (1 = 'deflate', 2 = 'gzip')
 *   - Bytes 6..7:   uint16 LE `meshTopologyVersion` (1..65535)
 *   - Bytes 8..11:  uint32 LE `vertexCount` (1..65535)
 *   - Bytes 12..15: uint32 LE `uncompressedByteLength` (=== vertexCount * 3 * 2, <= 512 KB)
 *   - Bytes 16..19: float32 LE `quantScale` (world units per 32767 int16 steps, (0, 2.0])
 *   - Bytes 20..N:  `CompressionStream('deflate' | 'gzip')` bytes of Int16 LE displacements
 *
 * Total compressed blob is strictly capped at 64 KB (65,536 bytes) per figurine.
 */

export const VERTEX_DELTA_MAGIC = [0x54, 0x48, 0x44, 0x32] as const; // "THD2"
export const VERTEX_DELTA_HEADER_BYTES = 20;
export const VERTEX_DELTA_CODEC_VERSION = 1;
export const MAX_COMPRESSED_DELTA_BYTES = 64 * 1024; // 64 KB
export const MAX_UNCOMPRESSED_DELTA_BYTES = 512 * 1024; // 512 KB
export const MAX_DELTA_VERTEX_COUNT = 65535;
export const MAX_DELTA_DISPLACEMENT = 2.0; // world units

export type DeltaCompressionAlgo = 'deflate' | 'gzip';

const ALGO_TO_FLAG: Record<DeltaCompressionAlgo, number> = {
  deflate: 1,
  gzip: 2,
};

const FLAG_TO_ALGO: Record<number, DeltaCompressionAlgo> = {
  1: 'deflate',
  2: 'gzip',
};

export interface EncodedVertexDelta {
  bytes: Uint8Array;
  deltaHash: string;
  meshTopologyVersion: number;
  vertexCount: number;
  quantScale: number;
  algorithm: DeltaCompressionAlgo;
}

export interface DecodedVertexDelta {
  deltas: Float32Array;
  meshTopologyVersion: number;
  vertexCount: number;
  quantScale: number;
  algorithm: DeltaCompressionAlgo;
}

function concatChunks(chunks: Uint8Array[], totalLength: number): Uint8Array {
  const out = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

async function compressWithWebStream(
  raw: Uint8Array,
  algorithm: DeltaCompressionAlgo,
): Promise<Uint8Array> {
  if (typeof CompressionStream === 'undefined') {
    throw new Error('compression_stream_unavailable');
  }
  const cs = new CompressionStream(algorithm);
  const writer = cs.writable.getWriter();
  const writePromise = writer
    .write(raw as Uint8Array<ArrayBuffer>)
    .then(() => writer.close());

  const reader = cs.readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      total += value.byteLength;
    }
  }
  await writePromise;
  return concatChunks(chunks, total);
}

async function decompressWithWebStream(
  compressed: Uint8Array,
  algorithm: DeltaCompressionAlgo,
  maxBytes: number,
): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('decompression_stream_unavailable');
  }
  const ds = new DecompressionStream(algorithm);
  const writer = ds.writable.getWriter();
  const writePromise = writer
    .write(compressed as Uint8Array<ArrayBuffer>)
    .then(() => writer.close())
    .catch(() => {
      // Handled when reader fails or cancels
    });

  const reader = ds.readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > maxBytes) {
          await reader.cancel();
          throw new Error('delta_uncompressed_too_large');
        }
        chunks.push(value);
      }
    }
    await writePromise;
  } catch (err) {
    await reader.cancel().catch(() => {});
    throw err;
  }

  return concatChunks(chunks, total);
}

/** Compute lowercase SHA-256 hex digest of a binary buffer using Web Crypto API. */
export async function computeDeltaHash(bytes: Uint8Array): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('web_crypto_unavailable');
  }
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const digest = await crypto.subtle.digest('SHA-256', copy.buffer);
  const view = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < view.length; i += 1) {
    hex += view[i].toString(16).padStart(2, '0');
  }
  return hex;
}

/**
 * Quantize float32 vertex displacements `(dx, dy, dz) * vertexCount` to Int16 LE,
 * compress with `CompressionStream('deflate' | 'gzip')`, frame with THD2 header,
 * enforce the 64 KB cap, and return the compressed bytes + SHA-256 `deltaHash`.
 */
export async function encodeVertexDeltas(
  deltas: Float32Array,
  meshTopologyVersion: number,
  algorithm: DeltaCompressionAlgo = 'deflate',
): Promise<EncodedVertexDelta> {
  if (
    !Number.isInteger(meshTopologyVersion) ||
    meshTopologyVersion < 1 ||
    meshTopologyVersion > 65535
  ) {
    throw new Error('delta_bad_topology_version');
  }
  if (deltas.length === 0 || deltas.length % 3 !== 0) {
    throw new Error('delta_invalid_length');
  }
  const vertexCount = deltas.length / 3;
  if (vertexCount < 1 || vertexCount > MAX_DELTA_VERTEX_COUNT) {
    throw new Error('delta_vertex_count_out_of_bounds');
  }
  const uncompressedByteLength = vertexCount * 3 * 2;
  if (uncompressedByteLength > MAX_UNCOMPRESSED_DELTA_BYTES) {
    throw new Error('delta_uncompressed_too_large');
  }

  let maxAbs = 0;
  for (let i = 0; i < deltas.length; i += 1) {
    const v = deltas[i];
    if (!Number.isFinite(v)) continue;
    const clamped = Math.min(MAX_DELTA_DISPLACEMENT, Math.abs(v));
    if (clamped > maxAbs) maxAbs = clamped;
  }
  const quantScale = maxAbs > 1e-6 ? maxAbs : 1.0;

  // Quantize to little-endian Int16 array
  const rawBuffer = new ArrayBuffer(uncompressedByteLength);
  const rawView = new DataView(rawBuffer);
  const invScale = 32767 / quantScale;
  for (let i = 0; i < deltas.length; i += 1) {
    const rawVal = Number.isFinite(deltas[i]) ? deltas[i] : 0;
    const clamped = Math.max(-quantScale, Math.min(quantScale, rawVal));
    const q = Math.max(-32767, Math.min(32767, Math.round(clamped * invScale)));
    rawView.setInt16(i * 2, q, true);
  }

  const compressed = await compressWithWebStream(new Uint8Array(rawBuffer), algorithm);
  const totalBytes = VERTEX_DELTA_HEADER_BYTES + compressed.byteLength;
  if (totalBytes > MAX_COMPRESSED_DELTA_BYTES) {
    throw new Error('delta_too_large');
  }

  const framed = new Uint8Array(totalBytes);
  framed[0] = VERTEX_DELTA_MAGIC[0];
  framed[1] = VERTEX_DELTA_MAGIC[1];
  framed[2] = VERTEX_DELTA_MAGIC[2];
  framed[3] = VERTEX_DELTA_MAGIC[3];
  framed[4] = VERTEX_DELTA_CODEC_VERSION;
  framed[5] = ALGO_TO_FLAG[algorithm];

  const headerView = new DataView(framed.buffer, framed.byteOffset, VERTEX_DELTA_HEADER_BYTES);
  headerView.setUint16(6, meshTopologyVersion, true);
  headerView.setUint32(8, vertexCount, true);
  headerView.setUint32(12, uncompressedByteLength, true);
  headerView.setFloat32(16, quantScale, true);

  framed.set(compressed, VERTEX_DELTA_HEADER_BYTES);

  const deltaHash = await computeDeltaHash(framed);
  return {
    bytes: framed,
    deltaHash,
    meshTopologyVersion,
    vertexCount,
    quantScale: headerView.getFloat32(16, true),
    algorithm,
  };
}

/**
 * Validate THD2 header, magic bytes, bounds, and optional topology version / SHA-256 hash,
 * then decompress and dequantize back into a `Float32Array` of vertex displacements.
 */
export async function decodeVertexDeltas(
  bytes: Uint8Array,
  options?: {
    expectedTopologyVersion?: number;
    expectedDeltaHash?: string;
  },
): Promise<DecodedVertexDelta> {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength < VERTEX_DELTA_HEADER_BYTES) {
    throw new Error('delta_too_short');
  }
  if (bytes.byteLength > MAX_COMPRESSED_DELTA_BYTES) {
    throw new Error('delta_too_large');
  }
  if (
    bytes[0] !== VERTEX_DELTA_MAGIC[0] ||
    bytes[1] !== VERTEX_DELTA_MAGIC[1] ||
    bytes[2] !== VERTEX_DELTA_MAGIC[2] ||
    bytes[3] !== VERTEX_DELTA_MAGIC[3]
  ) {
    throw new Error('delta_bad_magic');
  }
  if (bytes[4] !== VERTEX_DELTA_CODEC_VERSION) {
    throw new Error('delta_bad_version');
  }
  const algorithm = FLAG_TO_ALGO[bytes[5]];
  if (!algorithm) {
    throw new Error('delta_bad_compression');
  }

  const headerView = new DataView(bytes.buffer, bytes.byteOffset, VERTEX_DELTA_HEADER_BYTES);
  const meshTopologyVersion = headerView.getUint16(6, true);
  const vertexCount = headerView.getUint32(8, true);
  const uncompressedByteLength = headerView.getUint32(12, true);
  const quantScale = headerView.getFloat32(16, true);

  if (meshTopologyVersion < 1) {
    throw new Error('delta_bad_topology_version');
  }
  if (
    options?.expectedTopologyVersion !== undefined &&
    meshTopologyVersion !== options.expectedTopologyVersion
  ) {
    throw new Error('delta_topology_mismatch');
  }
  if (vertexCount < 1 || vertexCount > MAX_DELTA_VERTEX_COUNT) {
    throw new Error('delta_vertex_count_out_of_bounds');
  }
  if (
    uncompressedByteLength !== vertexCount * 3 * 2 ||
    uncompressedByteLength > MAX_UNCOMPRESSED_DELTA_BYTES
  ) {
    throw new Error('delta_uncompressed_size_invalid');
  }
  if (!Number.isFinite(quantScale) || quantScale <= 0 || quantScale > MAX_DELTA_DISPLACEMENT) {
    throw new Error('delta_bad_quant_scale');
  }

  if (options?.expectedDeltaHash) {
    const actualHash = await computeDeltaHash(bytes);
    if (actualHash !== options.expectedDeltaHash) {
      throw new Error('delta_hash_mismatch');
    }
  }

  const payload = bytes.subarray(VERTEX_DELTA_HEADER_BYTES);
  if (payload.byteLength === 0) {
    throw new Error('delta_empty_payload');
  }

  const decompressed = await decompressWithWebStream(payload, algorithm, uncompressedByteLength);
  if (decompressed.byteLength !== uncompressedByteLength) {
    throw new Error('delta_uncompressed_size_mismatch');
  }

  const count = vertexCount * 3;
  const deltas = new Float32Array(count);
  const rawView = new DataView(
    decompressed.buffer,
    decompressed.byteOffset,
    decompressed.byteLength,
  );
  const step = quantScale / 32767;
  for (let i = 0; i < count; i += 1) {
    deltas[i] = rawView.getInt16(i * 2, true) * step;
  }

  return {
    deltas,
    meshTopologyVersion,
    vertexCount,
    quantScale,
    algorithm,
  };
}

/** Chunk-safe binary Uint8Array -> standard Base64 string encoding. */
export function bytesToBase64(bytes: Uint8Array): string {
  const CHUNK = 0x2000;
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += CHUNK) {
    const slice = bytes.subarray(i, Math.min(i + CHUNK, bytes.byteLength));
    let part = '';
    for (let j = 0; j < slice.length; j += 1) {
      part += String.fromCharCode(slice[j]);
    }
    binary += part;
  }
  return btoa(binary);
}

/** Standard Base64 string -> Uint8Array decoding with strict size cap. */
export function base64ToBytes(b64: string, maxBytes = MAX_COMPRESSED_DELTA_BYTES): Uint8Array {
  if (typeof b64 !== 'string' || b64.length === 0) {
    throw new Error('delta_empty_base64');
  }
  const maxB64Len = Math.ceil(maxBytes / 3) * 4 + 4;
  if (b64.length > maxB64Len) {
    throw new Error('delta_too_large');
  }
  const binary = atob(b64);
  if (binary.length > maxBytes) {
    throw new Error('delta_too_large');
  }
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}
