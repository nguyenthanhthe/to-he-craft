import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  FACE_IDS,
  FOLK_BASE_IDS,
  MAX_DNA_BYTES,
  createDefaultDna,
  isFigurineDnaV2,
  parseFigurineDna,
  serializeFigurineDna,
  validateStrictDnaPayload,
  type GrooveStroke,
} from '@/atelier/engine/figurineDna';
import {
  MAX_COMPRESSED_DELTA_BYTES,
  VERTEX_DELTA_HEADER_BYTES,
  base64ToBytes,
  bytesToBase64,
  decodeVertexDeltas,
  encodeVertexDeltas,
} from '@/atelier/engine/vertexDeltaCodec';
import {
  MASCOT_TOPOLOGY_VERSIONS,
  buildMascot3D,
  getMascotTopologyVersion,
} from '@/game/engine/tohe3d/mascots3d';
import {
  applyMascotVertexDeltas,
  collectMascotSculptMeshes,
  countMascotSculptVertices,
  extractMascotVertexDeltas,
} from '@/game/engine/tohe3d/meshDelta';
import type { ClayMaterialSet } from '@/game/engine/tohe3d/clayMaterials';
import {
  clearMemoryVertexDeltaFallback,
  listVertexDeltaHashes,
  loadVertexDeltaBlob,
  saveVertexDeltaBlob,
  setVertexDeltaStoreAdapter,
  type VertexDeltaBlobStoreAdapter,
} from '@/game/store/vertexDeltaIdb';
import {
  pruneOrphanedVertexDeltas,
  useToHeGameStore,
} from '@/game/store/game-ui-store';
import {
  clearResolvedVertexDeltaCache,
  resolveVertexDeltasForDna,
} from '@/atelier/lib/vertexDeltaResolver';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const wallApi = require('../functions/api/wall.js') as {
  validateWallPostBody: (body: unknown) =>
    | { ok: true; code: string; dna: ReturnType<typeof createDefaultDna>; dnaJson: string; id: string }
    | { ok: false; status: number; error: string };
  validateVertexDeltaBinary: (
    bytes: Uint8Array,
    expectedTopologyVersion?: number,
    expectedDeltaHash?: string,
  ) => Promise<{ ok: true; deltaHash: string; vertexCount: number } | { ok: false; status: number; error: string }>;
  onRequestGet: (ctx: {
    request: Request;
    env: { ROOMS?: unknown; WALL_DELTAS?: unknown };
    waitUntil?: (p: Promise<unknown>) => void;
  }) => Promise<Response>;
  onRequestPost: (ctx: {
    request: Request;
    env: { ROOMS?: unknown; WALL_DELTAS?: unknown };
    waitUntil?: (p: Promise<unknown>) => void;
  }) => Promise<Response>;
};

function createStubClayMaterials(): ClayMaterialSet {
  const mat = new THREE.MeshPhysicalMaterial({ color: '#D94336' });
  return {
    primary: mat,
    accent: mat,
    cream: mat,
    eye: mat,
    blush: mat,
    gold: mat,
    bamboo: mat,
    crimson: mat,
    jade: mat,
    charcoal: mat,
    navy: mat,
    straw: mat,
    wood: mat,
    fur: mat,
    paper: mat,
    dispose: () => mat.dispose(),
  };
}

function createInMemoryIdbAdapter(): {
  adapter: VertexDeltaBlobStoreAdapter;
  map: Map<string, Uint8Array>;
} {
  const map = new Map<string, Uint8Array>();
  return {
    map,
    adapter: {
      save: async (hash, bytes) => {
        map.set(hash, new Uint8Array(bytes));
        return true;
      },
      load: async (hash) => {
        const hit = map.get(hash);
        return hit ? new Uint8Array(hit) : null;
      },
      remove: async (hash) => map.delete(hash),
      listHashes: async () => Array.from(map.keys()),
    },
  };
}

test('v2 DNA: roundtrip, <=400B cap with 64-char deltaHash, strict validation, and v1 compatibility', () => {
  const maxGrooves: GrooveStroke[] = [
    [12, 34, 240, 210],
    [25, 45, 220, 190],
    [35, 55, 200, 175],
    [45, 65, 185, 160],
    [55, 75, 170, 145],
    [100, 110, 255, 255],
  ];
  const sampleHash = 'a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90';
  const v2 = createDefaultDna({
    v: 2,
    baseId: 'dragonfly',
    p1: 'nhonoi',
    p2: 'cham',
    mix: 100,
    squash: -28,
    faceId: 'proud',
    accId: 'ushanka',
    grooves: maxGrooves,
    lang: 'ru',
    tier: 'respectful',
    seed: 4294967295,
    meshTopologyVersion: 1,
    deltaHash: sampleHash,
  });

  assert.equal(isFigurineDnaV2(v2), true);
  if (!isFigurineDnaV2(v2)) throw new Error('expected v2');
  assert.equal(v2.meshTopologyVersion, 1);
  assert.equal(v2.deltaHash, sampleHash);

  const serialized = serializeFigurineDna(v2);
  const byteLen = Buffer.byteLength(serialized, 'utf8');
  assert.ok(
    byteLen <= MAX_DNA_BYTES,
    `Serialized max v2 DNA must be <= ${MAX_DNA_BYTES}B, got ${byteLen}B`,
  );

  const parsed = parseFigurineDna(JSON.parse(serialized));
  assert.deepEqual(parsed, v2);
  assert.equal(validateStrictDnaPayload(v2).ok, true);

  // v2 without deltaHash is also valid
  const v2NoHash = createDefaultDna({ v: 2, baseId: 'lotus', meshTopologyVersion: 1 });
  assert.equal(validateStrictDnaPayload(v2NoHash).ok, true);

  // Strict validation rejects bad deltaHash (non-hex / free text), bad topology, and extra keys
  assert.equal(validateStrictDnaPayload({ ...v2, deltaHash: 'not-a-hex-hash!' }).ok, false);
  assert.equal(validateStrictDnaPayload({ ...v2, deltaHash: 'abc123' }).ok, false);
  assert.equal(validateStrictDnaPayload({ ...v2, meshTopologyVersion: 0 }).ok, false);
  assert.equal(validateStrictDnaPayload({ ...v2, nickname: 'vandal' }).ok, false);

  // Existing v1 DNA remains valid and parses identically
  const v1 = createDefaultDna({ baseId: 'carp', accId: 'nonla' });
  assert.equal(v1.v, 1);
  assert.equal(validateStrictDnaPayload(v1).ok, true);
  assert.deepEqual(parseFigurineDna(JSON.parse(serializeFigurineDna(v1))), v1);
});

test('vertexDeltaCodec: deflate and gzip roundtrip >100 sculpt strokes within 64KB and rejects corrupt binaries', async () => {
  const vertexCount = 1200;
  const deltas = new Float32Array(vertexCount * 3);

  // Simulate 120 localized freeform clay pinch/pull/carve brush strokes across all 360°
  for (let stroke = 0; stroke < 120; stroke += 1) {
    const center = (stroke * 19) % vertexCount;
    const radius = 14;
    const amp = ((stroke % 2 === 0 ? 1 : -1) * (0.04 + (stroke % 7) * 0.015));
    for (let v = Math.max(0, center - radius); v < Math.min(vertexCount, center + radius); v += 1) {
      const dist = Math.abs(v - center) / radius;
      const falloff = Math.exp(-dist * dist * 3.0);
      deltas[v * 3] += amp * falloff;
      deltas[v * 3 + 1] += amp * 0.6 * falloff;
      deltas[v * 3 + 2] -= amp * 0.8 * falloff;
    }
  }

  for (const algo of ['deflate', 'gzip'] as const) {
    const encoded = await encodeVertexDeltas(deltas, 1, algo);
    assert.ok(encoded.bytes.byteLength <= MAX_COMPRESSED_DELTA_BYTES);
    assert.match(encoded.deltaHash, /^[a-f0-9]{64}$/);

    const decoded = await decodeVertexDeltas(encoded.bytes, {
      expectedTopologyVersion: 1,
      expectedDeltaHash: encoded.deltaHash,
    });
    assert.equal(decoded.vertexCount, vertexCount);
    assert.equal(decoded.meshTopologyVersion, 1);
    assert.equal(decoded.algorithm, algo);

    let maxErr = 0;
    for (let i = 0; i < deltas.length; i += 1) {
      const err = Math.abs(decoded.deltas[i] - deltas[i]);
      if (err > maxErr) maxErr = err;
    }
    assert.ok(maxErr < 1e-4, `Quantization error for ${algo} too large: ${maxErr}`);

    // Base64 transport roundtrip
    const b64 = bytesToBase64(encoded.bytes);
    const roundtripped = base64ToBytes(b64);
    assert.deepEqual(roundtripped, encoded.bytes);
  }

  // Corrupt magic bytes rejected
  const valid = await encodeVertexDeltas(deltas, 1, 'deflate');
  const badMagic = new Uint8Array(valid.bytes);
  badMagic[0] = 0x00;
  await assert.rejects(() => decodeVertexDeltas(badMagic), /delta_bad_magic/);

  // Topology version mismatch rejected
  await assert.rejects(
    () => decodeVertexDeltas(valid.bytes, { expectedTopologyVersion: 2 }),
    /delta_topology_mismatch/,
  );

  // Hash mismatch rejected
  await assert.rejects(
    () =>
      decodeVertexDeltas(valid.bytes, {
        expectedDeltaHash: '0'.repeat(64),
      }),
    /delta_hash_mismatch/,
  );

  // Oversized >64KB rejected
  const oversized = new Uint8Array(MAX_COMPRESSED_DELTA_BYTES + 16);
  oversized.set(valid.bytes.subarray(0, VERTEX_DELTA_HEADER_BYTES), 0);
  await assert.rejects(() => decodeVertexDeltas(oversized), /delta_too_large/);
});

test('mascots3d & meshDelta: all 10 mascots have deterministic vertex order across FaceIds and exact delta roundtrip', async () => {
  const mats = createStubClayMaterials();
  try {
    for (const baseId of FOLK_BASE_IDS) {
      const topoVersion = getMascotTopologyVersion(baseId);
      assert.equal(topoVersion, MASCOT_TOPOLOGY_VERSIONS[baseId]);
      assert.ok(Number.isInteger(topoVersion) && topoVersion >= 1);

      const baseline = buildMascot3D(baseId, 'smile', mats);
      assert.equal(baseline.meshTopologyVersion, topoVersion);
      const expectedCount = countMascotSculptVertices(baseline.group);
      assert.ok(expectedCount > 100, `${baseId} should have sculptable vertices, got ${expectedCount}`);

      // Verify identical sculptable vertex count across all 4 FaceId expressions
      for (const faceId of FACE_IDS) {
        const variant = buildMascot3D(baseId, faceId, mats);
        assert.equal(
          countMascotSculptVertices(variant.group),
          expectedCount,
          `${baseId} vertex count must stay deterministic across faceId=${faceId}`,
        );
      }
    }

    // Full multi-pass sculpt -> extract -> compress -> decompress -> apply roundtrip on 'carp'
    const baseCarp = buildMascot3D('carp', 'smile', mats);
    const sculptedCarp = buildMascot3D('carp', 'smile', mats);
    const sculptMeshes = collectMascotSculptMeshes(sculptedCarp.group);

    // Apply 110 simulated 3D brush strokes across front, sides, and back vertices
    const primaryPos = sculptMeshes[0].geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let s = 0; s < 110; s += 1) {
      const idx = (s * 7) % primaryPos.count;
      const sign = s % 2 === 0 ? 1 : -1;
      primaryPos.setXYZ(
        idx,
        primaryPos.getX(idx) + sign * 0.035,
        primaryPos.getY(idx) + sign * 0.022,
        primaryPos.getZ(idx) - sign * 0.028,
      );
    }

    const extracted = extractMascotVertexDeltas(baseCarp.group, sculptedCarp.group);
    const encoded = await encodeVertexDeltas(extracted, baseCarp.meshTopologyVersion, 'deflate');
    assert.ok(encoded.bytes.byteLength <= MAX_COMPRESSED_DELTA_BYTES);

    const decoded = await decodeVertexDeltas(encoded.bytes, {
      expectedTopologyVersion: baseCarp.meshTopologyVersion,
      expectedDeltaHash: encoded.deltaHash,
    });

    // Apply onto a fresh carp (even with a different FaceId!)
    const reloadedCarp = buildMascot3D('carp', 'wink', mats);
    const applied = applyMascotVertexDeltas(
      reloadedCarp.group,
      decoded.deltas,
      baseCarp.meshTopologyVersion,
      reloadedCarp.meshTopologyVersion,
    );
    assert.equal(applied, true);

    const reloadedMeshes = collectMascotSculptMeshes(reloadedCarp.group);
    const reloadedPos = reloadedMeshes[0].geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < primaryPos.count; i += 1) {
      assert.ok(Math.abs(reloadedPos.getX(i) - primaryPos.getX(i)) < 1e-4);
      assert.ok(Math.abs(reloadedPos.getY(i) - primaryPos.getY(i)) < 1e-4);
      assert.ok(Math.abs(reloadedPos.getZ(i) - primaryPos.getZ(i)) < 1e-4);
    }

    // Mismatched topology version safely declines to mutate base geometry
    const mismatched = buildMascot3D('carp', 'smile', mats);
    const declined = applyMascotVertexDeltas(mismatched.group, decoded.deltas, 99, 1);
    assert.equal(declined, false);
  } finally {
    mats.dispose();
  }
});

test('game-ui-store & IndexedDB: saves v2 deltas out of localStorage (<100KB for 30 items) and prunes on remove/evict', async () => {
  const { adapter, map } = createInMemoryIdbAdapter();
  setVertexDeltaStoreAdapter(adapter);
  clearMemoryVertexDeltaFallback();

  // Reset collection state cleanly
  useToHeGameStore.setState({ collection: [], completedKeys: [] });

  try {
    const hashes: string[] = [];
    // Add 31 unique v2 sculpted figurines -> item 0 (oldest) gets evicted past the 30-item cap
    for (let i = 0; i < 31; i += 1) {
      const deltas = new Float32Array(300 * 3);
      deltas[i * 3] = 0.05 * ((i % 5) + 1);
      const encoded = await encodeVertexDeltas(deltas, 1, 'deflate');
      hashes.push(encoded.deltaHash);

      const dna = createDefaultDna({
        v: 2,
        baseId: FOLK_BASE_IDS[i % FOLK_BASE_IDS.length],
        seed: 1000 + i,
        meshTopologyVersion: 1,
        deltaHash: encoded.deltaHash,
      });

      useToHeGameStore.getState().addCollectionItem(
        {
          dna,
          lang: 'en',
          orderId: `ord-sculpt-${i}`,
          stars: 3,
        },
        encoded.bytes,
      );
      // Allow fire-and-forget IDB save/delete microtasks to flush
      await new Promise((r) => setTimeout(r, 0));
    }

    const state = useToHeGameStore.getState();
    assert.equal(state.collection.length, 30);

    // Persisted Zustand collection JSON for 30 v2 figurines stays far under 100 KB
    const persistedJson = JSON.stringify({ collection: state.collection });
    const persistedBytes = Buffer.byteLength(persistedJson, 'utf8');
    assert.ok(
      persistedBytes < 100 * 1024,
      `30-item v2 collection must stay < 100 KB in localStorage, got ${persistedBytes}B`,
    );

    // Oldest evicted figurine's delta blob was pruned from IndexedDB
    assert.equal(map.has(hashes[0]), false, 'Evicted figurine delta blob must be deleted');
    assert.equal(map.size, 30);

    // Explicitly removing a figurine deletes its delta blob
    const newestItem = state.collection[0];
    assert.equal(isFigurineDnaV2(newestItem.dna), true);
    const newestHash = isFigurineDnaV2(newestItem.dna) ? newestItem.dna.deltaHash! : '';
    assert.equal(map.has(newestHash), true);

    useToHeGameStore.getState().removeCollectionItem(newestItem.id);
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(map.has(newestHash), false, 'Removed figurine delta blob must be deleted');
    assert.equal(useToHeGameStore.getState().collection.length, 29);

    // Orphaned blob cleanup helper removes unreferenced hashes
    const orphanHash = 'f'.repeat(64);
    await saveVertexDeltaBlob(orphanHash, new Uint8Array([1, 2, 3, 4]));
    assert.ok((await listVertexDeltaHashes()).includes(orphanHash));
    const prunedCount = await pruneOrphanedVertexDeltas(useToHeGameStore.getState().collection);
    assert.equal(prunedCount, 1);
    assert.equal(await loadVertexDeltaBlob(orphanHash), null);
  } finally {
    setVertexDeltaStoreAdapter(null);
    useToHeGameStore.setState({ collection: [], completedKeys: [] });
  }
});

test('/api/wall v2 + R2: accepts valid binary delta, rejects malformed/oversized with 400, serves GET, and aligns 12h TTL prune', async () => {
  const rows: Array<{
    id: string;
    wall_code: string;
    dna: string;
    lang: string;
    created_at: number;
  }> = [];
  const r2Store = new Map<
    string,
    { bytes: Uint8Array; customMetadata?: Record<string, string> }
  >();

  const mockDb = {
    prepare(sql: string) {
      const upper = sql.trim().toUpperCase();
      return {
        args: [] as unknown[],
        bind(...args: unknown[]) {
          this.args = args;
          return this;
        },
        async run() {
          if (upper.startsWith('INSERT OR IGNORE')) {
            const [id, wall_code, dna, lang, created_at] = this.args as [
              string,
              string,
              string,
              string,
              number,
            ];
            if (rows.some((r) => r.id === id)) {
              return { success: true, meta: { changes: 0 } };
            }
            rows.push({ id, wall_code, dna, lang, created_at });
            return { success: true, meta: { changes: 1 } };
          }
          if (upper.startsWith('DELETE FROM WALL_FIGURINES WHERE CREATED_AT <')) {
            const [cutoff] = this.args as [number];
            for (let i = rows.length - 1; i >= 0; i -= 1) {
              if (rows[i].created_at < cutoff) rows.splice(i, 1);
            }
          }
          return { success: true, meta: { changes: 1 } };
        },
        async all() {
          if (upper.startsWith('SELECT WALL_CODE, DNA FROM WALL_FIGURINES WHERE CREATED_AT <')) {
            const [cutoff] = this.args as [number];
            return { results: rows.filter((r) => r.created_at < cutoff) };
          }
          const [code, since, limit] = this.args as [string, number, number];
          return {
            results: rows
              .filter((r) => r.wall_code === code && r.created_at >= since)
              .sort((a, b) => b.created_at - a.created_at)
              .slice(0, limit),
          };
        },
      };
    },
  };

  const mockR2 = {
    async put(
      key: string,
      value: Uint8Array,
      opts?: { customMetadata?: Record<string, string> },
    ) {
      r2Store.set(key, { bytes: new Uint8Array(value), customMetadata: opts?.customMetadata });
    },
    async get(key: string) {
      const hit = r2Store.get(key);
      if (!hit) return null;
      return {
        body: hit.bytes,
        customMetadata: hit.customMetadata,
        async arrayBuffer() {
          return hit.bytes.buffer.slice(
            hit.bytes.byteOffset,
            hit.bytes.byteOffset + hit.bytes.byteLength,
          );
        },
      };
    },
    async delete(keys: string | string[]) {
      const list = Array.isArray(keys) ? keys : [keys];
      for (const k of list) r2Store.delete(k);
    },
  };

  // Create a valid compressed delta
  const deltas = new Float32Array(120 * 3);
  deltas[0] = 0.12;
  deltas[45] = -0.08;
  const encoded = await encodeVertexDeltas(deltas, 1, 'deflate');
  const v2Dna = createDefaultDna({
    v: 2,
    baseId: 'dragon',
    p1: 'gac',
    p2: 'hoe',
    mix: 60,
    meshTopologyVersion: 1,
    deltaHash: encoded.deltaHash,
  });

  // Seed an expired v2 row (>12h old) + R2 blob to verify aligned TTL pruning
  const oldDeltas = new Float32Array(60 * 3);
  oldDeltas[3] = 0.2;
  const oldEncoded = await encodeVertexDeltas(oldDeltas, 1, 'deflate');
  const oldV2Dna = createDefaultDna({
    v: 2,
    baseId: 'carp',
    meshTopologyVersion: 1,
    deltaHash: oldEncoded.deltaHash,
  });
  const expiredTs = Date.now() - 13 * 60 * 60 * 1000;
  rows.push({
    id: 'fig_expired_1',
    wall_code: 'R2WALL',
    dna: JSON.stringify(oldV2Dna),
    lang: 'en',
    created_at: expiredTs,
  });
  await mockR2.put(`wall/R2WALL/${oldEncoded.deltaHash}.thd2`, oldEncoded.bytes, {
    customMetadata: { expiresAt: String(expiredTs + 12 * 60 * 60 * 1000) },
  });

  // 1. Expired R2 object returns 404 on GET
  const expiredGet = await wallApi.onRequestGet({
    request: new Request(
      `https://tohe-ulis.pages.dev/api/wall?code=R2WALL&delta=${oldEncoded.deltaHash}`,
    ),
    env: { ROOMS: mockDb, WALL_DELTAS: mockR2 },
  });
  assert.equal(expiredGet.status, 404);

  // Re-insert expired R2 key so we verify POST TTL prune removes BOTH D1 row and R2 object
  await mockR2.put(`wall/R2WALL/${oldEncoded.deltaHash}.thd2`, oldEncoded.bytes, {
    customMetadata: { expiresAt: String(expiredTs + 12 * 60 * 60 * 1000) },
  });

  // 2. Reject malformed binary magic with HTTP 400
  const badMagicBytes = new Uint8Array(encoded.bytes);
  badMagicBytes[0] = 0xff;
  const badMagicRes = await wallApi.onRequestPost({
    request: new Request('https://tohe-ulis.pages.dev/api/wall', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.77.0.1' },
      body: JSON.stringify({
        code: 'R2WALL',
        id: 'fig_bad_magic',
        dna: v2Dna,
        deltaBase64: bytesToBase64(badMagicBytes),
      }),
    }),
    env: { ROOMS: mockDb, WALL_DELTAS: mockR2 },
  });
  assert.equal(badMagicRes.status, 400);

  // 3. Reject oversized >64KB binary with HTTP 400
  const oversizedBytes = new Uint8Array(MAX_COMPRESSED_DELTA_BYTES + 64);
  const oversizedRes = await wallApi.onRequestPost({
    request: new Request('https://tohe-ulis.pages.dev/api/wall', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.77.0.1' },
      body: JSON.stringify({
        code: 'R2WALL',
        id: 'fig_oversized',
        dna: v2Dna,
        deltaBase64: bytesToBase64(oversizedBytes),
      }),
    }),
    env: { ROOMS: mockDb, WALL_DELTAS: mockR2 },
  });
  assert.equal(oversizedRes.status, 400);

  // 4. Reject hash mismatch with HTTP 400
  const wrongHashDna = createDefaultDna({
    v: 2,
    baseId: 'dragon',
    meshTopologyVersion: 1,
    deltaHash: '0'.repeat(64),
  });
  const badHashRes = await wallApi.onRequestPost({
    request: new Request('https://tohe-ulis.pages.dev/api/wall', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.77.0.1' },
      body: JSON.stringify({
        code: 'R2WALL',
        id: 'fig_bad_hash',
        dna: wrongHashDna,
        deltaBase64: bytesToBase64(encoded.bytes),
      }),
    }),
    env: { ROOMS: mockDb, WALL_DELTAS: mockR2 },
  });
  assert.equal(badHashRes.status, 400);

  // 5. Accept valid v2 DNA + compressed delta, store in D1 & R2, and prune expired D1+R2 entries
  const waitPromises: Promise<unknown>[] = [];
  const okPost = await wallApi.onRequestPost({
    request: new Request('https://tohe-ulis.pages.dev/api/wall', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.77.0.1' },
      body: JSON.stringify({
        code: 'R2WALL',
        id: 'fig_v2_valid_1',
        dna: v2Dna,
        deltaBase64: bytesToBase64(encoded.bytes),
      }),
    }),
    env: { ROOMS: mockDb, WALL_DELTAS: mockR2 },
    waitUntil: (p) => waitPromises.push(p),
  });
  assert.equal(okPost.status, 200);
  await Promise.all(waitPromises);

  // Expired row and its R2 blob are both pruned
  assert.equal(rows.some((r) => r.id === 'fig_expired_1'), false);
  assert.equal(r2Store.has(`wall/R2WALL/${oldEncoded.deltaHash}.thd2`), false);

  // 6. GET /api/wall?code=R2WALL&delta=<hash> returns exact compressed binary
  const getDeltaRes = await wallApi.onRequestGet({
    request: new Request(
      `https://tohe-ulis.pages.dev/api/wall?code=R2WALL&delta=${encoded.deltaHash}`,
    ),
    env: { ROOMS: mockDb, WALL_DELTAS: mockR2 },
  });
  assert.equal(getDeltaRes.status, 200);
  assert.equal(getDeltaRes.headers.get('Content-Type'), 'application/octet-stream');
  const downloaded = new Uint8Array(await getDeltaRes.arrayBuffer());
  assert.deepEqual(downloaded, encoded.bytes);
});

test('vertexDeltaResolver: resolves from IndexedDB or /api/wall and falls back cleanly to null offline', async () => {
  const { adapter } = createInMemoryIdbAdapter();
  setVertexDeltaStoreAdapter(adapter);
  clearResolvedVertexDeltaCache();

  try {
    const deltas = new Float32Array(30 * 3);
    deltas[0] = 0.25;
    deltas[89] = -0.15;
    const encoded = await encodeVertexDeltas(deltas, 1, 'deflate');
    const v2Dna = createDefaultDna({
      v: 2,
      baseId: 'phoenix',
      meshTopologyVersion: 1,
      deltaHash: encoded.deltaHash,
    });

    // Offline & not in IDB -> returns null (clean base geometry fallback)
    const offlineResult = await resolveVertexDeltasForDna(v2Dna, {
      wallCode: 'R2WALL',
      fetchFn: (async () => {
        throw new Error('network offline');
      }) as unknown as typeof fetch,
    });
    assert.equal(offlineResult, null);

    // Remote /api/wall fetch resolves and caches into IDB
    const remoteResult = await resolveVertexDeltasForDna(v2Dna, {
      wallCode: 'R2WALL',
      fetchFn: (async () =>
        new Response(encoded.bytes as Uint8Array<ArrayBuffer>, {
          status: 200,
          headers: { 'Content-Type': 'application/octet-stream' },
        })) as unknown as typeof fetch,
    });
    assert.ok(remoteResult instanceof Float32Array);
    assert.equal(remoteResult.length, deltas.length);
    assert.ok(Math.abs(remoteResult[0] - 0.25) < 1e-4);

    // Clear in-memory cache -> now resolves directly from IndexedDB even while offline!
    clearResolvedVertexDeltaCache();
    const idbResult = await resolveVertexDeltasForDna(v2Dna, {
      wallCode: 'R2WALL',
      fetchFn: (async () => {
        throw new Error('offline');
      }) as unknown as typeof fetch,
    });
    assert.ok(idbResult instanceof Float32Array);
    assert.ok(Math.abs(idbResult[89] - -0.15) < 1e-4);

    // v1 DNA always returns null immediately
    const v1Dna = createDefaultDna({ baseId: 'phoenix' });
    assert.equal(await resolveVertexDeltasForDna(v1Dna), null);
  } finally {
    clearResolvedVertexDeltaCache();
    setVertexDeltaStoreAdapter(null);
  }
});
