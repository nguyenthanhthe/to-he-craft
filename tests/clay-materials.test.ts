import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import * as THREE from 'three';
import { createDefaultDna } from '@/atelier/engine/figurineDna';
import { mixPigments } from '@/atelier/engine/pigmentRecipes';
import {
  createClayMaterials,
  createMarbledClayTexture,
  getClayNormalTexture,
  getClayRoughnessTexture,
} from '@/game/engine/tohe3d/clayMaterials';

interface FakeImageData {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

interface FakeCanvas {
  width: number;
  height: number;
  ops: string[];
  lastImageData: FakeImageData | null;
  getContext: (type: string) => unknown;
}

function createFakeCanvas(): FakeCanvas {
  const ops: string[] = [];
  const canvas: FakeCanvas = {
    width: 0,
    height: 0,
    ops,
    lastImageData: null,
    getContext: (type: string) => {
      if (type !== '2d') return null;
      return {
        fillStyle: '',
        strokeStyle: '',
        globalAlpha: 1,
        lineWidth: 1,
        lineCap: 'butt',
        lineJoin: 'miter',
        save: () => ops.push('save'),
        restore: () => ops.push('restore'),
        translate: (x: number, y: number) => ops.push(`tr:${x.toFixed(1)},${y.toFixed(1)}`),
        rotate: (a: number) => ops.push(`rot:${a.toFixed(3)}`),
        beginPath: () => ops.push('bp'),
        moveTo: (x: number, y: number) => ops.push(`m:${x.toFixed(1)},${y.toFixed(1)}`),
        lineTo: (x: number, y: number) => ops.push(`l:${x.toFixed(1)},${y.toFixed(1)}`),
        arc: (x: number, y: number, r: number) => ops.push(`a:${x.toFixed(1)},${y.toFixed(1)},${r.toFixed(1)}`),
        fillRect: (x: number, y: number, w: number, h: number) =>
          ops.push(`fr:${x.toFixed(1)},${y.toFixed(1)},${w.toFixed(1)},${h.toFixed(1)}`),
        strokeRect: () => ops.push('sr'),
        fill: () => ops.push('f'),
        stroke: () => ops.push('s'),
        createLinearGradient: (x0: number, y0: number, x1: number, y1: number) => {
          const stops: string[] = [];
          ops.push(`lg:${x0.toFixed(0)},${y0.toFixed(0)},${x1.toFixed(0)},${y1.toFixed(0)}`);
          return {
            addColorStop: (o: number, c: string) => {
              stops.push(`${o}:${c}`);
              ops.push(`cs:${o.toFixed(2)},${c}`);
            },
          };
        },
        createRadialGradient: () => ({
          addColorStop: () => {},
        }),
        createImageData: (w: number, h: number): FakeImageData => ({
          width: w,
          height: h,
          data: new Uint8ClampedArray(w * h * 4),
        }),
        putImageData: (img: FakeImageData) => {
          canvas.lastImageData = img;
          ops.push(`pid:${img.width}x${img.height}`);
        },
      };
    },
  };
  return canvas;
}

function withFakeDocument<T>(fn: () => T): T {
  const prevDoc = (globalThis as { document?: unknown }).document;
  (globalThis as { document?: unknown }).document = {
    createElement: (tag: string) => {
      if (tag === 'canvas') return createFakeCanvas();
      return {};
    },
  };
  try {
    return fn();
  } finally {
    if (prevDoc === undefined) {
      delete (globalThis as { document?: unknown }).document;
    } else {
      (globalThis as { document?: unknown }).document = prevDoc;
    }
  }
}

test('clay PBR: cached 512x512 normal and roughness maps have non-uniform tactile relief', () => {
  withFakeDocument(() => {
    const n1 = getClayNormalTexture();
    const n2 = getClayNormalTexture();
    assert.equal(n1, n2, 'normalMap should be cached at module scope');
    const nCanvas = n1.image as unknown as FakeCanvas;
    assert.equal(nCanvas.width, 512);
    assert.equal(nCanvas.height, 512);
    assert.equal(n1.wrapS, THREE.RepeatWrapping);
    assert.equal(n1.wrapT, THREE.RepeatWrapping);
    assert.equal(n1.colorSpace, THREE.NoColorSpace);

    assert.ok(nCanvas.lastImageData, 'normalMap should populate ImageData');
    let minNx = 255;
    let maxNx = 0;
    let minNz = 255;
    const nd = nCanvas.lastImageData.data;
    for (let i = 0; i < nd.length; i += 4) {
      if (nd[i] < minNx) minNx = nd[i];
      if (nd[i] > maxNx) maxNx = nd[i];
      if (nd[i + 2] < minNz) minNz = nd[i + 2];
    }
    assert.ok(maxNx - minNx > 10, 'normalMap X channel should vary across tactile clay relief');
    assert.ok(minNz > 128, 'normalMap Z channel should point outward (+Z)');

    const r1 = getClayRoughnessTexture();
    const r2 = getClayRoughnessTexture();
    assert.equal(r1, r2, 'roughnessMap should be cached at module scope');
    const rCanvas = r1.image as unknown as FakeCanvas;
    assert.equal(rCanvas.width, 512);
    assert.equal(rCanvas.height, 512);
    assert.equal(r1.wrapS, THREE.RepeatWrapping);
    assert.equal(r1.wrapT, THREE.RepeatWrapping);
    assert.equal(r1.colorSpace, THREE.NoColorSpace);

    assert.ok(rCanvas.lastImageData, 'roughnessMap should populate ImageData');
    let minR = 255;
    let maxR = 0;
    const rd = rCanvas.lastImageData.data;
    for (let i = 0; i < rd.length; i += 4) {
      if (rd[i] < minR) minR = rd[i];
      if (rd[i] > maxR) maxR = rd[i];
    }
    assert.ok(minR >= 180 && maxR <= 255, 'roughnessMap should stay in realistic clay range [0.72..1.0]');
    assert.ok(maxR - minR > 25, 'roughnessMap should provide non-uniform specular breakup');
  });
});

test('clay PBR: marbled 512x512 albedo texture is deterministic from p1, p2, mix, and seed', () => {
  withFakeDocument(() => {
    const dnaA = createDefaultDna({ p1: 'gac', p2: 'hoe', mix: 35, seed: 123456 });
    const dnaSame = createDefaultDna({ p1: 'gac', p2: 'hoe', mix: 35, seed: 123456 });
    const dnaDiffSeed = createDefaultDna({ p1: 'gac', p2: 'hoe', mix: 35, seed: 987654 });
    const dnaDiffMix = createDefaultDna({ p1: 'gac', p2: 'hoe', mix: 90, seed: 123456 });

    const tA = createMarbledClayTexture(dnaA);
    const tSame = createMarbledClayTexture(dnaSame);
    const tDiffSeed = createMarbledClayTexture(dnaDiffSeed);
    const tDiffMix = createMarbledClayTexture(dnaDiffMix);

    const cA = tA.image as unknown as FakeCanvas;
    const cSame = tSame.image as unknown as FakeCanvas;
    const cDiffSeed = tDiffSeed.image as unknown as FakeCanvas;
    const cDiffMix = tDiffMix.image as unknown as FakeCanvas;

    assert.equal(cA.width, 512);
    assert.equal(cA.height, 512);
    assert.equal(tA.colorSpace, THREE.SRGBColorSpace);
    assert.deepEqual(cA.ops, cSame.ops, 'identical DNA should produce identical marbled albedo draws');
    assert.notDeepEqual(cA.ops, cDiffSeed.ops, 'different seed should produce distinct marbling');
    assert.notDeepEqual(cA.ops, cDiffMix.ops, 'different mix should produce distinct marbling');

    tA.dispose();
    tSame.dispose();
    tDiffSeed.dispose();
    tDiffMix.dispose();
  });
});

test('clay PBR: createClayMaterials removes 0.65 clamp, configures softness, toggles transmission, and disposes marbled map', () => {
  withFakeDocument(() => {
    const dna = createDefaultDna({ p1: 'gac', p2: 'cham', mix: 15, seed: 777 });
    const expectedLowMix = mixPigments('gac', 'cham', 0.15);
    const clampedMix = mixPigments('gac', 'cham', 0.65);

    const mats = createClayMaterials(dna, false);
    const normalMap = getClayNormalTexture();
    const roughnessMap = getClayRoughnessTexture();

    // Primary uses 512x512 marbled albedo map with white scalar tint
    assert.ok(mats.primary.map, 'primary clay should have a marbled albedo map');
    assert.equal(mats.primary.color.getHexString(), 'ffffff');
    assert.equal((mats.primary.map.image as unknown as FakeCanvas).width, 512);

    // Sheen and attenuation reflect unclamped 0.15 mix (not clamped 0.65)
    assert.equal(
      `#${mats.primary.sheenColor.getHexString().toUpperCase()}`,
      expectedLowMix.rimHex.toUpperCase(),
    );
    assert.notEqual(
      `#${mats.primary.sheenColor.getHexString().toUpperCase()}`,
      clampedMix.rimHex.toUpperCase(),
    );
    assert.equal(
      `#${mats.primary.attenuationColor.getHexString().toUpperCase()}`,
      expectedLowMix.shadowHex.toUpperCase(),
    );

    // All 8 clay swatches share cached normalMap and roughnessMap + native softness
    const swatches = [
      mats.primary,
      mats.accent,
      mats.cream,
      mats.blush,
      mats.crimson,
      mats.jade,
      mats.navy,
      mats.charcoal,
    ];
    for (const s of swatches) {
      assert.equal(s.normalMap, normalMap);
      assert.equal(s.roughnessMap, roughnessMap);
      assert.ok(s.thickness > 0);
      assert.ok(s.transmission > 0 && s.transmission <= 0.2);
      assert.ok(s.sheen > 0);
    }

    // Disabling transmission for transparentBg cutouts zeroes transmission while preserving sheen & roughnessMap
    mats.setTransmissionEnabled(false);
    for (const s of swatches) {
      assert.equal(s.transmission, 0);
      assert.ok(s.sheen > 0);
      assert.equal(s.roughnessMap, roughnessMap);
    }

    mats.setTransmissionEnabled(true);
    for (const s of swatches) {
      assert.ok(s.transmission > 0);
    }

    // Disposing ClayMaterialSet disposes per-DNA marbled texture without disposing module-cached maps
    let marbledDisposed = 0;
    let normalDisposed = 0;
    let roughDisposed = 0;
    const origMarbledDispose = mats.primary.map.dispose.bind(mats.primary.map);
    mats.primary.map.dispose = () => {
      marbledDisposed += 1;
      origMarbledDispose();
    };
    const origNormalDispose = normalMap.dispose.bind(normalMap);
    normalMap.dispose = () => {
      normalDisposed += 1;
      origNormalDispose();
    };
    const origRoughDispose = roughnessMap.dispose.bind(roughnessMap);
    roughnessMap.dispose = () => {
      roughDisposed += 1;
      origRoughDispose();
    };

    try {
      mats.dispose();
      assert.equal(marbledDisposed, 1, 'per-DNA marbled albedo texture must be disposed');
      assert.equal(normalDisposed, 0, 'cached normalMap must not be disposed by material set');
      assert.equal(roughDisposed, 0, 'cached roughnessMap must not be disposed by material set');
    } finally {
      normalMap.dispose = origNormalDispose;
      roughnessMap.dispose = origRoughDispose;
    }
  });
});

test('clay PBR: zero custom onBeforeCompile GLSL hooks and RoomEnvironment IBL wired in ToHe3DScene', () => {
  const claySrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/game/engine/tohe3d/clayMaterials.ts'),
    'utf8',
  );
  assert.equal(
    claySrc.includes('onBeforeCompile'),
    false,
    'clayMaterials.ts must use only standard Three.js APIs with zero onBeforeCompile GLSL hooks',
  );

  const sceneSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/game/engine/tohe3d/ToHe3DScene.ts'),
    'utf8',
  );
  assert.ok(sceneSrc.includes('RoomEnvironment'), 'ToHe3DScene.ts must import RoomEnvironment');
  assert.ok(sceneSrc.includes('PMREMGenerator'), 'ToHe3DScene.ts must build PMREMGenerator IBL');
  assert.ok(sceneSrc.includes('this.scene.environment ='), 'ToHe3DScene.ts must assign scene.environment');
  assert.ok(sceneSrc.includes('this.scene.environmentIntensity ='), 'ToHe3DScene.ts must tune scene.environmentIntensity');
  assert.ok(sceneSrc.includes('getClayNormalTexture()'), 'ToHe3DScene.ts must apply 512x512 normalMap to doughMat');
  assert.ok(sceneSrc.includes('getClayRoughnessTexture()'), 'ToHe3DScene.ts must apply 512x512 roughnessMap to doughMat');
});
