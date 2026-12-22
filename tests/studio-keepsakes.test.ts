import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createDefaultDna,
  validateStrictDnaPayload,
} from '@/atelier/engine/figurineDna';
import {
  buildStudioShareUrl,
  decodeStudioSharePayload,
  deleteStudioKeepsake,
  encodeStudioSharePayload,
  loadStudioKeepsakes,
  readStudioShareFromLocation,
  saveStudioKeepsakeWithStatus,
  snapshotFromKeepsake,
  STUDIO_KEEPSAKES_KEY,
  type StudioKeepsake,
  type StudioKeepsakeSnapshot,
} from '@/studio/studioKeepsakes';

function makeMemoryStorage(maxBytes = Infinity): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? (map.get(key) ?? null) : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      if (value.length > maxBytes) {
        throw new Error('QuotaExceededError');
      }
      map.set(key, value);
    },
  };
}

function sampleSnapshot(): StudioKeepsakeSnapshot {
  return {
    v: 1,
    dna: createDefaultDna({
      baseId: 'dragon',
      p1: 'gac',
      p2: 'hoe',
      mix: 100,
      squash: 12,
      faceId: 'proud',
      accId: 'nonla',
      grooves: [[20, 40, 180, 120, 64, 128]],
      lang: 'vi',
      seed: 424242,
    }),
    studioBaseId: 'maneki',
    studioAccId: 'kabuto',
    partColors: { primary: 'gac', accent: 'hoe', cream: 'rice', blush: 'gac', navy: 'cham', charcoal: 'nhonoi' },
    glaze: true,
    light: 'lantern',
    activeFinish: 'festival_gold',
  };
}

test('figurineDna accepts Vietnamese studio language in strict validation', () => {
  const dna = createDefaultDna({ lang: 'vi', baseId: 'lotus', p1: 'cham', p2: 'rice', mix: 100 });
  const check = validateStrictDnaPayload(dna);
  assert.equal(check.ok, true);
  if (check.ok) {
    assert.equal(check.dna.lang, 'vi');
  }
});

test('keepsakes persist full 3D snapshot and reopen identically', () => {
  const storage = makeMemoryStorage();
  const snap = sampleSnapshot();
  const item: StudioKeepsake = {
    id: 'ks-1',
    baseId: snap.studioBaseId,
    createdAt: 1734825600000,
    dataUrl: 'data:image/png;base64,iVBORw0KGgo=',
    snapshot: snap,
  };

  const saved = saveStudioKeepsakeWithStatus(item, storage);
  assert.equal(saved.persisted, true);
  assert.equal(saved.storageError, undefined);
  assert.equal(saved.keepsakes.length, 1);

  const loaded = loadStudioKeepsakes(storage);
  assert.equal(loaded.length, 1);
  assert.deepEqual(snapshotFromKeepsake(loaded[0]), snap);

  const afterDelete = deleteStudioKeepsake('ks-1', storage);
  assert.equal(afterDelete.length, 0);
});

test('legacy v1 keepsake without snapshot gracefully reconstructs a valid 3D snapshot', () => {
  const storage = makeMemoryStorage();
  storage.setItem(
    STUDIO_KEEPSAKES_KEY,
    JSON.stringify([
      {
        id: 'legacy-1',
        baseId: 'phoenix',
        createdAt: 1734825600000,
        dataUrl: 'data:image/png;base64,AAAA',
      },
    ]),
  );

  const loaded = loadStudioKeepsakes(storage);
  assert.equal(loaded.length, 1);
  const snap = snapshotFromKeepsake(loaded[0]);
  assert.equal(snap.studioBaseId, 'phoenix');
  assert.equal(snap.dna.baseId, 'phoenix');
  assert.equal(snap.dna.mix, 100);
});

test('keepsake persistence surfaces explicit quota and unavailable errors instead of failing silently', () => {
  const snap = sampleSnapshot();
  const item: StudioKeepsake = {
    id: 'ks-fail',
    baseId: 'carp',
    createdAt: 1734825600000,
    dataUrl: 'data:image/png;base64,AAAA',
    snapshot: snap,
  };

  const noStorage = saveStudioKeepsakeWithStatus(item, null);
  assert.equal(noStorage.persisted, false);
  assert.equal(noStorage.storageError, 'unavailable');

  const tightStorage = makeMemoryStorage(10);
  const quotaExceeded = saveStudioKeepsakeWithStatus(item, tightStorage);
  assert.equal(quotaExceeded.persisted, false);
  assert.equal(quotaExceeded.storageError, 'quota');
});

test('shareable 3D URL roundtrips snapshot cleanly and rejects tampered or free-text payloads', () => {
  const snap = sampleSnapshot();
  const token = encodeStudioSharePayload(snap);
  assert.ok(token.length > 20 && token.length < 600);

  const decoded = decodeStudioSharePayload(token);
  assert.deepEqual(decoded, snap);

  const url = buildStudioShareUrl(snap, 'https://tohe-ulis.pages.dev/');
  const parsedUrl = new URL(url);
  const fromLocation = readStudioShareFromLocation(parsedUrl.search, parsedUrl.hash);
  assert.deepEqual(fromLocation, snap);

  // Hash fallback also decodes cleanly.
  const fromHash = readStudioShareFromLocation('', `#keepsake=${token}`);
  assert.deepEqual(fromHash, snap);

  // Tampered / injected free-text keys must be rejected.
  const tampered = Buffer.from(
    JSON.stringify({ v: 1, d: snap.dna, b: 'carp', a: 'none', note: '<script>alert(1)</script>' }),
    'utf8',
  ).toString('base64url');
  assert.equal(decodeStudioSharePayload(tampered), null);

  // Invalid base ID must be rejected.
  const badBase = Buffer.from(
    JSON.stringify({ v: 1, d: snap.dna, b: 'not_a_real_base', a: 'none' }),
    'utf8',
  ).toString('base64url');
  assert.equal(decodeStudioSharePayload(badBase), null);

  // Oversized token must be rejected.
  assert.equal(decodeStudioSharePayload('a'.repeat(2000)), null);
});
