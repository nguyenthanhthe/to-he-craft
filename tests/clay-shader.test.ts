import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

import {
  ACCESSORY_IDS,
  FOLK_BASE_IDS,
  createDefaultDna,
} from '@/atelier/engine/figurineDna';
import { mixPigments } from '@/atelier/engine/pigmentRecipes';
import {
  CLAY_PART_CHANNELS,
  createClayMaterials,
  createDoughClayMaterial,
  getContactShadowTexture,
  isClayPartChannel,
  syncClayMaterials,
  syncDoughClayMaterial,
} from '@/game/engine/tohe3d/clayMaterials';
import {
  MAX_STUDIO_KEEPSAKES,
  deleteStudioKeepsake,
  loadStudioKeepsakes,
  saveStudioKeepsake,
} from '@/studio/studioKeepsakes';
import { getClayFinishProfile, isClayShaderMaterial } from '@/game/engine/tohe3d/clayShader';
import {
  projectCanvasToCanonicalUv,
  resolveBenchCursorClass,
  shouldPerformSurfaceRaycast,
} from '@/game/engine/tohe3d/surfaceCursorMath';
import {
  collectClayMaterialSet,
  disposeObjectTree,
  serializePartColorsKey,
} from '@/game/engine/tohe3d/ToHe3DScene';
import {
  initDoughThickness,
  updateDoughThickness,
} from '@/game/engine/tohe3d/clayThickness';
import { buildMascot3D } from '@/game/engine/tohe3d/mascots3d';
import { buildWorldMascot3D } from '@/game/engine/tohe3d/worldMascots3d';
import { buildWorldAccessory3D } from '@/game/engine/tohe3d/worldAccessories3d';
import { WORLD_ACCESSORY_IDS, WORLD_BASE_IDS } from '@/studio/worldCatalog';
import { STUDIO_FINISHES, STUDIO_FINISH_IDS } from '@/studio/studioEconomy';
import {
  buildAccessory3D,
  buildBambooSkewerAndWhistle,
  buildCarvedGrooves3D,
} from '@/game/engine/tohe3d/accessories3d';

function meanAttribute(attr: THREE.BufferAttribute): number {
  let sum = 0;
  for (let i = 0; i < attr.count; i += 1) {
    sum += attr.getX(i);
  }
  return attr.count > 0 ? sum / attr.count : 0;
}

function assertAllClayMeshesHaveValidThickness(root: THREE.Object3D, label: string): number {
  let clayMeshCount = 0;
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    const mat = mesh.material;
    const isClay = Array.isArray(mat)
      ? mat.some((m) => isClayShaderMaterial(m))
      : isClayShaderMaterial(mat);
    if (!isClay) return;

    clayMeshCount += 1;
    const pos = mesh.geometry.getAttribute('position') as THREE.BufferAttribute | undefined;
    const thick = mesh.geometry.getAttribute('aThickness') as THREE.BufferAttribute | undefined;
    assert.ok(pos && pos.count > 0, `${label}: clay mesh missing position attribute`);
    assert.ok(thick, `${label}: clay mesh missing aThickness attribute`);
    assert.equal(thick.itemSize, 1, `${label}: aThickness itemSize must be 1`);
    assert.equal(thick.count, pos.count, `${label}: aThickness count must match vertex count`);
    for (let i = 0; i < thick.count; i += 1) {
      const v = thick.getX(i);
      assert.ok(Number.isFinite(v) && v >= 0.05 && v <= 1.0, `${label}: invalid aThickness ${v}`);
    }
  });
  return clayMeshCount;
}

test('clay shader: all 10 mascots and clay accessories carry valid aThickness attributes', () => {
  const dna = createDefaultDna({ p1: 'gac', p2: 'hoe', mix: 35, seed: 1337 });
  const mats = createClayMaterials(dna, false, 'morning');

  try {
    for (const baseId of FOLK_BASE_IDS) {
      const built = buildMascot3D(baseId, 'smile', mats);
      const count = assertAllClayMeshesHaveValidThickness(built.group, `mascot:${baseId}`);
      assert.ok(count >= 4, `mascot:${baseId} should have multiple clay meshes, got ${count}`);

      for (const accId of ACCESSORY_IDS) {
        if (accId === 'none') continue;
        const acc = buildAccessory3D(accId, built.sockets, mats);
        assert.ok(acc, `accessory:${accId} should build`);
        const accClayCount = assertAllClayMeshesHaveValidThickness(acc, `acc:${baseId}:${accId}`);
        assert.ok(accClayCount >= 1, `accessory:${accId} should have at least 1 clay mesh`);
      }

      const grooves = buildCarvedGrooves3D([[40, 60, 180, 160]], built.group);
      assert.ok(
        grooves.totalHits > 0 && grooves.carvedVertices > 0,
        `carved grooves should indent ${baseId}`,
      );
      assertAllClayMeshesHaveValidThickness(built.group, `mascot-carved:${baseId}`);
    }

    const skewer = buildBambooSkewerAndWhistle(mats);
    const whistleClayCount = assertAllClayMeshesHaveValidThickness(skewer.group, 'skewer-whistle');
    assert.ok(whistleClayCount >= 2, 'whistle bulb and mouthpiece should carry aThickness');
  } finally {
    mats.dispose();
  }
});

test('clay thickness: thin sculpted features encode lower aThickness than solid torsos', () => {
  const dna = createDefaultDna({ p1: 'gac', p2: 'rice', mix: 50 });
  const mats = createClayMaterials(dna, false, 'golden');

  try {
    // Carp: solid lathe body (mats.primary) vs thin cone fins/tail (mats.accent)
    const carp = buildMascot3D('carp', 'smile', mats);
    let carpBodyThickness = 0;
    const carpFinThicknesses: number[] = [];
    carp.group.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (!m.isMesh || !m.geometry) return;
      const thick = m.geometry.getAttribute('aThickness') as THREE.BufferAttribute | undefined;
      if (!thick) return;
      if (m.material === mats.primary && m.geometry.type === 'LatheGeometry') {
        carpBodyThickness = meanAttribute(thick);
      } else if (m.material === mats.accent && (m.geometry.type === 'LatheGeometry' || m.geometry.type === 'ConeGeometry')) {
        carpFinThicknesses.push(meanAttribute(thick));
      }
    });
    const avgFinThickness =
      carpFinThicknesses.reduce((a, b) => a + b, 0) / carpFinThicknesses.length;
    assert.ok(
      carpBodyThickness > 0.65 && avgFinThickness < 0.35 && carpBodyThickness - avgFinThickness > 0.35,
      `expected carp body (${carpBodyThickness.toFixed(3)}) >> fins (${avgFinThickness.toFixed(3)})`,
    );

    // Lotus: thick cream heart pod vs thin petals
    const lotus = buildMascot3D('lotus', 'smile', mats);
    let podThickness = 0;
    const petalThicknesses: number[] = [];
    lotus.group.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (!m.isMesh || !m.geometry) return;
      const thick = m.geometry.getAttribute('aThickness') as THREE.BufferAttribute | undefined;
      if (!thick) return;
      if (m.material === mats.cream) {
        podThickness = meanAttribute(thick);
      } else if (m.material === mats.primary || m.material === mats.accent) {
        petalThicknesses.push(meanAttribute(thick));
      }
    });
    const avgPetalThickness =
      petalThicknesses.reduce((a, b) => a + b, 0) / petalThicknesses.length;
    assert.ok(
      podThickness > 0.65 && avgPetalThickness < 0.35,
      `expected lotus pod (${podThickness.toFixed(3)}) >> petals (${avgPetalThickness.toFixed(3)})`,
    );
  } finally {
    mats.dispose();
  }
});

test('clay shader: custom ShaderMaterial swatches, unclamped mix, glaze, shadows, and atmosphere', () => {
  const dnaLowMix = createDefaultDna({ p1: 'gac', p2: 'hoe', mix: 15, seed: 424242 });
  const unglazed = createClayMaterials(dnaLowMix, false, 'morning');
  const glazed = createClayMaterials(dnaLowMix, true, 'lantern');

  try {
    // 8 clay swatches are custom ShaderMaterials; non-clay materials stay on standard materials
    const clayKeys = [
      'primary',
      'accent',
      'cream',
      'blush',
      'crimson',
      'jade',
      'navy',
      'charcoal',
    ] as const;
    for (const key of clayKeys) {
      const mat = unglazed[key];
      assert.ok(mat instanceof THREE.ShaderMaterial, `${key} should be THREE.ShaderMaterial`);
      assert.equal(isClayShaderMaterial(mat), true, `${key} should be tagged isClayShader`);
      assert.equal(mat.lights, true, `${key} must enable Three.js lights`);
      assert.equal(mat.toneMapped, true, `${key} must enable ACESFilmic tone mapping`);
      assert.ok(
        mat.fragmentShader.includes('#include <tonemapping_fragment>') &&
          mat.fragmentShader.includes('#include <colorspace_fragment>') &&
          mat.fragmentShader.includes('directionalShadowMap'),
        `${key} shader must integrate tone mapping, sRGB colorspace, and directional shadows`,
      );
    }

    assert.ok(unglazed.gold instanceof THREE.MeshStandardMaterial);
    assert.ok(unglazed.eye instanceof THREE.MeshPhysicalMaterial);
    assert.ok(unglazed.bamboo instanceof THREE.MeshStandardMaterial);
    assert.ok(unglazed.straw instanceof THREE.MeshStandardMaterial);
    assert.ok(unglazed.wood instanceof THREE.MeshStandardMaterial);
    assert.ok(unglazed.fur instanceof THREE.MeshStandardMaterial);
    assert.ok(unglazed.paper instanceof THREE.MeshStandardMaterial);

    // Unclamped mix (0.15, NOT clamped up to 0.65) and seed
    assert.ok(Math.abs(unglazed.primary.uniforms.uMix.value - 0.15) < 1e-6);
    assert.equal(unglazed.primary.uniforms.uSeed.value, 424242);

    // shadowHex & rimHex from mixPigments wired into subsurface tint uniforms
    const expectedBlend = mixPigments('gac', 'hoe', 0.15);
    const expectedShadow = new THREE.Color(expectedBlend.shadowHex);
    const expectedRim = new THREE.Color(expectedBlend.rimHex);
    const actualShadow = unglazed.primary.uniforms.uShadowColor.value as THREE.Color;
    const actualRim = unglazed.primary.uniforms.uRimColor.value as THREE.Color;
    assert.ok(Math.abs(actualShadow.r - expectedShadow.r) < 1e-4);
    assert.ok(Math.abs(actualRim.r - expectedRim.r) < 1e-4);

    // Glaze toggle drives roughness and clearcoat
    assert.equal(unglazed.primary.uniforms.uGlaze.value, 0.0);
    assert.equal(glazed.primary.uniforms.uGlaze.value, 1.0);
    assert.ok(
      glazed.primary.uniforms.uClearcoat.value > unglazed.primary.uniforms.uClearcoat.value + 0.5,
    );
    assert.ok(
      glazed.primary.uniforms.uRoughness.value < unglazed.primary.uniforms.uRoughness.value - 0.15,
    );

    // Atmosphere updates boost SSS warmth under golden & lantern vs morning
    const morningWarmth = unglazed.primary.uniforms.uSssWarmth.value as number;
    unglazed.applyAtmosphere('golden');
    const goldenWarmth = unglazed.primary.uniforms.uSssWarmth.value as number;
    unglazed.applyAtmosphere('lantern');
    const lanternWarmth = unglazed.primary.uniforms.uSssWarmth.value as number;
    assert.ok(goldenWarmth > morningWarmth);
    assert.ok(lanternWarmth > morningWarmth);
  } finally {
    unglazed.dispose();
    glazed.dispose();
  }
});

test('phase 1 dough: custom clay shader & dynamic vertex thickness update during kneading', () => {
  const dna = createDefaultDna({ p1: 'cham', p2: 'hoe', mix: 25, seed: 99 });
  const doughMat = createDoughClayMaterial(dna, 'morning', false);
  const geo = new THREE.SphereGeometry(0.95, 24, 16);
  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i += 1) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    posAttr.setXYZ(i, x * 1.12, y < 0 ? y * 0.48 : y * 0.72, z * 1.04);
  }
  const basePos = new Float32Array(posAttr.array);
  const baseThickness = initDoughThickness(geo);

  try {
    assert.equal(isClayShaderMaterial(doughMat), true);
    syncDoughClayMaterial(doughMat, { ...dna, mix: 62 }, 1.8, true);
    assert.ok(Math.abs(doughMat.uniforms.uMix.value - 0.62) < 1e-6);
    assert.ok(Math.abs(doughMat.uniforms.uSwirlAngle.value - 1.8) < 1e-6);
    assert.equal(doughMat.uniforms.uGlaze.value, 1.0);

    // Find top-center vertex directly under the fingertip dent (dentX=0, dentY=0)
    let topIdx = 0;
    let maxY = -Infinity;
    for (let i = 0; i < posAttr.count; i += 1) {
      if (basePos[i * 3 + 1] > maxY) {
        maxY = basePos[i * 3 + 1];
        topIdx = i;
      }
    }

    const before = (geo.getAttribute('aThickness') as THREE.BufferAttribute).getX(topIdx);
    updateDoughThickness(geo, basePos, baseThickness, 0, 0, 0.9);
    const after = (geo.getAttribute('aThickness') as THREE.BufferAttribute).getX(topIdx);

    assert.ok(
      after < before - 0.2,
      `expected fingertip dent to reduce vertex thickness (${before.toFixed(3)} -> ${after.toFixed(3)})`,
    );
  } finally {
    geo.dispose();
    doughMat.dispose();
  }
});

test('clay materials: syncClayMaterials updates part colors and glaze in-place without rebuilding shaders', () => {
  const dna = createDefaultDna({ p1: 'gac', p2: 'hoe', mix: 80, seed: 7 });
  const mats = createClayMaterials(dna, false, 'morning');
  const primaryRef = mats.primary;
  const accentRef = mats.accent;

  try {
    syncClayMaterials(mats, dna, true, { primary: 'cham', accent: 'hoe' });
    assert.equal(mats.primary, primaryRef, 'primary ShaderMaterial instance must be reused in-place');
    assert.equal(mats.accent, accentRef, 'accent ShaderMaterial instance must be reused in-place');
    assert.equal(mats.primary.uniforms.uGlaze.value, 1.0);

    const actualPrimary = mats.primary.uniforms.uSwatchColor.value as THREE.Color;
    const actualAccent = mats.accent.uniforms.uSwatchColor.value as THREE.Color;
    assert.ok(actualPrimary.b > actualPrimary.r, 'cham indigo primary should be blue-dominant');
    assert.ok(actualAccent.r > actualAccent.b && actualAccent.g > actualAccent.b, 'hoe turmeric accent should be warm yellow');

    const contactTex = getContactShadowTexture();
    assert.ok(contactTex === null || contactTex instanceof THREE.Texture);
  } finally {
    mats.dispose();
  }
});

test('studio keepsakes: saves, caps at MAX_STUDIO_KEEPSAKES, and deletes cleanly', () => {
  const map = new Map<string, string>();
  const fakeStorage = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
    clear: () => map.clear(),
    key: (i: number) => Array.from(map.keys())[i] ?? null,
    get length() {
      return map.size;
    },
  } as Storage;

  assert.deepEqual(loadStudioKeepsakes(fakeStorage), []);
  for (let i = 0; i < MAX_STUDIO_KEEPSAKES + 3; i += 1) {
    saveStudioKeepsake(
      { id: `k-${i}`, baseId: 'carp', createdAt: 1000 + i, dataUrl: `data:image/webp;base64,AA${i}` },
      fakeStorage,
    );
  }
  const loaded = loadStudioKeepsakes(fakeStorage);
  assert.equal(loaded.length, MAX_STUDIO_KEEPSAKES);
  assert.equal(loaded[0].id, `k-${MAX_STUDIO_KEEPSAKES + 2}`);

  const afterDelete = deleteStudioKeepsake(loaded[0].id, fakeStorage);
  assert.equal(afterDelete.length, MAX_STUDIO_KEEPSAKES - 1);
  assert.equal(afterDelete.some((item) => item.id === loaded[0].id), false);
});

test('clay finishes: lotus_glaze and festival_gold drive clayShader uniforms in-place with swirlAngle', () => {
  const matteProfile = getClayFinishProfile(false, null);
  const glazedProfile = getClayFinishProfile(true, null);
  const lotusProfile = getClayFinishProfile(true, 'lotus_glaze');
  const goldProfile = getClayFinishProfile(true, 'festival_gold');

  assert.equal(matteProfile.finishSheen, 0);
  assert.equal(glazedProfile.finishSheen, 0);
  assert.ok(lotusProfile.finishSheen > 0.2 && lotusProfile.clearcoat > 0.9);
  assert.ok(goldProfile.finishSheen > lotusProfile.finishSheen && goldProfile.clearcoat > 0.9);
  assert.notEqual(lotusProfile.finishTint, goldProfile.finishTint);

  const dna = createDefaultDna({ p1: 'gac', p2: 'hoe', mix: 35, seed: 2026 });
  const mats = createClayMaterials(dna, true, 'golden', undefined, 'lotus_glaze', 1.25);
  const primaryRef = mats.primary;
  const doughMat = createDoughClayMaterial(dna, 'golden', true, 'lotus_glaze');

  try {
    assert.ok(mats.primary.fragmentShader.includes('uFinishTint'));
    assert.ok(mats.primary.fragmentShader.includes('uFinishSheen'));
    assert.ok((mats.primary.uniforms.uFinishSheen.value as number) > 0.2);
    assert.ok(Math.abs((mats.primary.uniforms.uSwirlAngle.value as number) - 1.25) < 1e-6);
    assert.ok((doughMat.uniforms.uFinishSheen.value as number) > 0.2);

    syncClayMaterials(mats, dna, true, undefined, 'festival_gold', 3.14);
    assert.equal(mats.primary, primaryRef, 'finish swap must update ShaderMaterial in-place');
    assert.ok((mats.primary.uniforms.uFinishSheen.value as number) > 0.4);
    assert.ok(Math.abs((mats.primary.uniforms.uSwirlAngle.value as number) - 3.14) < 1e-6);

    syncDoughClayMaterial(doughMat, dna, 2.5, true, 'festival_gold');
    assert.ok((doughMat.uniforms.uFinishSheen.value as number) > 0.4);
    assert.ok(Math.abs((doughMat.uniforms.uSwirlAngle.value as number) - 2.5) < 1e-6);

    // Turning glaze off clears studio finish sheen back to matte clay
    syncClayMaterials(mats, dna, false, undefined, null, 0);
    assert.equal(mats.primary.uniforms.uGlaze.value, 0.0);
    assert.equal(mats.primary.uniforms.uFinishSheen.value, 0.0);
    assert.equal(mats.primary.uniforms.uSwirlAngle.value, 0.0);
  } finally {
    mats.dispose();
    doughMat.dispose();
  }
});

test('comb carving UV projection: compensates for camera zoom and clamps cleanly to [0..1]', () => {
  const width = 800;
  const height = 600;

  // Center always maps to (0.5, 0.5) regardless of zoom
  for (const zoom of [0.78, 1.0, 1.18, 1.35]) {
    const center = projectCanvasToCanonicalUv(width / 2, height / 2, width, height, zoom);
    assert.ok(Math.abs(center.u - 0.5) < 1e-6);
    assert.ok(Math.abs(center.v - 0.5) < 1e-6);
  }

  // Zooming in (zoom > 1) narrows the canonical UV offset from center proportionally
  const offsetX = width / 2 + 120;
  const offsetY = height / 2 - 90;
  const uv1x = projectCanvasToCanonicalUv(offsetX, offsetY, width, height, 1.0);
  const uv135x = projectCanvasToCanonicalUv(offsetX, offsetY, width, height, 1.35);
  assert.ok(
    Math.abs((uv135x.u - 0.5) * 1.35 - (uv1x.u - 0.5)) < 1e-6,
    'u offset must scale inversely with zoom',
  );
  assert.ok(
    Math.abs((uv135x.v - 0.5) * 1.35 - (uv1x.v - 0.5)) < 1e-6,
    'v offset must scale inversely with zoom',
  );

  // Extreme pointer coordinates clamp safely to [0, 1]
  const clampedLow = projectCanvasToCanonicalUv(-500, -500, width, height, 0.5);
  const clampedHigh = projectCanvasToCanonicalUv(5000, 5000, width, height, 0.5);
  assert.deepEqual(clampedLow, { u: 0, v: 0 });
  assert.deepEqual(clampedHigh, { u: 1, v: 1 });
});

test('direct 3D part painting: all 8 clay channels carry userData.clayChannel, support overrides, and preserve marbling unless solidPrimary is set', () => {
  assert.equal(CLAY_PART_CHANNELS.length, 8);
  assert.equal(isClayPartChannel('cream'), true);
  assert.equal(isClayPartChannel('blush'), true);
  assert.equal(isClayPartChannel('navy'), true);
  assert.equal(isClayPartChannel('charcoal'), true);
  assert.equal(isClayPartChannel('gold'), false);

  const dna = createDefaultDna({ p1: 'gac', p2: 'hoe', mix: 45, seed: 2027 });
  const allEight = {
    primary: 'cham',
    accent: 'hoe',
    cream: 'nhonoi',
    blush: 'gac',
    crimson: 'hoe',
    jade: 'cham',
    navy: 'gac',
    charcoal: 'rice',
  } as const;

  const mats = createClayMaterials(dna, false, 'morning', allEight, null, 0, false);
  try {
    // All 8 clay materials are tagged with their exact clayChannel; non-clay materials are untagged
    for (const ch of CLAY_PART_CHANNELS) {
      assert.equal(mats[ch].userData.clayChannel, ch);
    }
    assert.equal(mats.gold.userData.clayChannel, undefined);
    assert.equal(mats.eye.userData.clayChannel, undefined);
    assert.equal(mats.bamboo.userData.clayChannel, undefined);

    // Primary override preserves kneaded 3D marbling by default (uMarbleStrength >= 0.7)
    assert.ok(
      (mats.primary.uniforms.uMarbleStrength.value as number) >= 0.7,
      `expected marbled primary paint (>= 0.7), got ${mats.primary.uniforms.uMarbleStrength.value}`,
    );

    // Secondary channels reflect their overridden pigment swatch colors
    const creamColor = mats.cream.uniforms.uSwatchColor.value as THREE.Color;
    assert.ok(creamColor.r < 0.3 && creamColor.g < 0.3, 'nhonoi charcoal cream override should be dark');
    const charcoalColor = mats.charcoal.uniforms.uSwatchColor.value as THREE.Color;
    assert.ok(charcoalColor.r > 0.7 && charcoalColor.g > 0.7, 'rice charcoal override should be bright cream');

    // Enabling solidPrimary flattens primary marbling in-place without rebuilding ShaderMaterials
    const primaryRef = mats.primary;
    syncClayMaterials(mats, dna, false, allEight, null, 0, true);
    assert.equal(mats.primary, primaryRef);
    assert.ok(
      (mats.primary.uniforms.uMarbleStrength.value as number) < 0.25,
      `expected solidPrimary to flatten marbling (< 0.25), got ${mats.primary.uniforms.uMarbleStrength.value}`,
    );

    // serializePartColorsKey captures all 8 channels and solidPrimary flag deterministically
    const marbledKey = serializePartColorsKey(allEight, false);
    const solidKey = serializePartColorsKey(allEight, true);
    assert.notEqual(marbledKey, solidKey);
    assert.equal(marbledKey, 'cham,hoe,nhonoi,gac,hoe,cham,gac,rice|0');
    assert.equal(solidKey, 'cham,hoe,nhonoi,gac,hoe,cham,gac,rice|1');

    // Paint mode enables surface raycasting and crosshair/none cursor in Style phase
    assert.equal(shouldPerformSurfaceRaycast('style', false, true, false, false), false);
    assert.equal(shouldPerformSurfaceRaycast('style', false, true, false, true), true);
    assert.equal(shouldPerformSurfaceRaycast('style', false, true, true, true), false);
    assert.equal(resolveBenchCursorClass(true, 'style', false, false, true), 'cursor-crosshair');
    assert.equal(resolveBenchCursorClass(true, 'style', false, true, true), 'cursor-none');
  } finally {
    mats.dispose();
  }
});

test('milestone 10: soulful layered addClayFace eyes, eyelids, brows & clayShader cavity sharpness', () => {
  const dna = createDefaultDna({ p1: 'gac', p2: 'hoe', mix: 45, seed: 2026 });
  const mats = createClayMaterials(dna, false, 'morning');
  try {
    // Fragment shader includes screen-space curvature cavity shading for crisp sculpted contours
    assert.ok(
      mats.primary.fragmentShader.includes('cavityShade') &&
        mats.primary.fragmentShader.includes('curvatureMag'),
      'clay shader must include screen-space contour cavity contrast',
    );

    const faces = ['smile', 'proud', 'wink', 'awe'] as const;
    for (const faceId of faces) {
      const built = buildMascot3D('dragon', faceId, mats);
      const expectedOpenEyes = faceId === 'wink' ? 1 : 2;
      assert.equal(
        built.rigidEyes.length,
        expectedOpenEyes,
        `face ${faceId} should expose ${expectedOpenEyes} rigid eye node(s)`,
      );

      for (const eyeNode of built.rigidEyes) {
        assert.ok(eyeNode.group.getObjectByName('eye-iris-glow'), `${faceId} eye missing warm iris glow`);
        assert.ok(
          eyeNode.group.getObjectByName('eye-catchlight-primary'),
          `${faceId} eye missing primary catchlight`,
        );
        assert.ok(
          eyeNode.group.getObjectByName('eye-catchlight-secondary'),
          `${faceId} eye missing secondary bounce catchlight`,
        );
        assert.ok(eyeNode.group.getObjectByName('eye-upper-lid'), `${faceId} eye missing sculpted upper lid`);
      }

      const faceGroup = built.group.getObjectByName('clay-face');
      assert.ok(faceGroup, `${faceId} missing clay-face group`);
      assert.ok(faceGroup.getObjectByName('clay-brow-left'), `${faceId} missing left brow`);
      assert.ok(faceGroup.getObjectByName('clay-brow-right'), `${faceId} missing right brow`);
      if (faceId === 'wink') {
        assert.ok(faceGroup.getObjectByName('clay-wink-arc'), 'wink face missing clay-wink-arc');
      }
    }
  } finally {
    mats.dispose();
  }
});

test('milestone 11: all 10 Vietnamese folk figurines carry smooth clay-neck-fillet joints and signature anatomical sculpt details', () => {
  const dna = createDefaultDna({ p1: 'gac', p2: 'hoe', mix: 40, seed: 2026 });
  const mats = createClayMaterials(dna, false, 'morning');
  const expectedDetails: Record<(typeof FOLK_BASE_IDS)[number], string[]> = {
    carp: ['carp-gill', 'carp-forehead-pearl', 'carp-tail-band'],
    lotus: ['clay-neck-fillet', 'lotus-stamen'],
    dragon: ['clay-neck-fillet', 'dragon-nostril', 'dragon-mane'],
    cat: ['clay-neck-fillet', 'cat-forehead-mark', 'cat-paw-pad'],
    dragonfly: ['clay-neck-fillet', 'dragonfly-antenna', 'dragonfly-wing-rib'],
    rabbit: ['clay-neck-fillet', 'rabbit-collar', 'rabbit-foot'],
    phoenix: ['clay-neck-fillet', 'phoenix-ruffle', 'phoenix-wing-secondary'],
    buffalo: ['clay-neck-fillet', 'buffalo-hoof', 'buffalo-nostril', 'buffalo-tail'],
    teu: ['clay-neck-fillet', 'teu-collar', 'teu-foot'],
    monkey: ['clay-neck-fillet', 'monkey-pauldron', 'monkey-tail', 'monkey-circlet-ribbon'],
  };

  try {
    for (const baseId of FOLK_BASE_IDS) {
      const built = buildMascot3D(baseId, 'smile', mats);
      assertAllClayMeshesHaveValidThickness(built.group, `m11:${baseId}`);
      for (const partName of expectedDetails[baseId]) {
        assert.ok(
          built.group.getObjectByName(partName),
          `milestone 11 figurine ${baseId} missing signature sculpted detail '${partName}'`,
        );
      }
    }
  } finally {
    mats.dispose();
  }
});

test('milestone 12: all 12 world & legendary figurines carry valid aThickness, smooth neck fillets, and signature cultural sculpt details', () => {
  const dna = createDefaultDna({ p1: 'gac', p2: 'hoe', mix: 40, seed: 2026 });
  const mats = createClayMaterials(dna, false, 'morning');
  const expectedDetails: Record<(typeof WORLD_BASE_IDS)[number], string[]> = {
    maneki: ['clay-neck-fillet', 'maneki-koban-emboss', 'maneki-paw-pad', 'maneki-tail'],
    haetae: ['clay-neck-fillet', 'haetae-brow-tuft', 'haetae-tail'],
    panda: ['clay-neck-fillet', 'panda-foot', 'panda-bamboo-leaf'],
    rooster: ['clay-neck-fillet', 'rooster-ruff', 'rooster-spur'],
    matryoshka: ['matryoshka-shawl-trim', 'matryoshka-hem'],
    elephant: ['clay-neck-fillet', 'elephant-blanket-trim', 'elephant-foot'],
    axolotl: ['clay-neck-fillet', 'axolotl-tail-fin', 'axolotl-dorsal-crest'],
    bastet: ['clay-neck-fillet', 'bastet-paw', 'bastet-anklet'],
    giong: ['clay-neck-fillet', 'giong-pauldron', 'giong-boot'],
    turtle: ['clay-neck-fillet', 'turtle-tail'],
    daruma: ['daruma-gold-stripe', 'daruma-collar-trim'],
    llama: ['clay-neck-fillet', 'llama-leg', 'llama-tail'],
  };

  try {
    for (const baseId of WORLD_BASE_IDS) {
      const built = buildWorldMascot3D(baseId, 'smile', mats);
      const clayCount = assertAllClayMeshesHaveValidThickness(built.group, `m12:${baseId}`);
      assert.ok(clayCount >= 4, `m12:${baseId} should have multiple clay meshes, got ${clayCount}`);
      for (const partName of expectedDetails[baseId]) {
        assert.ok(
          built.group.getObjectByName(partName),
          `milestone 12 figurine ${baseId} missing signature sculpted detail '${partName}'`,
        );
      }
    }
  } finally {
    mats.dispose();
  }
});

test('milestone 12: celadon_porcelain and lacquer_vermilion finishes register in studioEconomy and sync clayShader uniforms in-place', () => {
  assert.equal(STUDIO_FINISH_IDS.length, 4);
  assert.equal(STUDIO_FINISHES.length, 4);
  assert.ok(STUDIO_FINISH_IDS.includes('celadon_porcelain'));
  assert.ok(STUDIO_FINISH_IDS.includes('lacquer_vermilion'));

  const celadonProfile = getClayFinishProfile(true, 'celadon_porcelain');
  const lacquerProfile = getClayFinishProfile(true, 'lacquer_vermilion');

  assert.ok(celadonProfile.clearcoat >= 0.95 && celadonProfile.roughness <= 0.22);
  assert.ok(celadonProfile.finishSheen > 0.25);
  assert.ok(lacquerProfile.clearcoat >= 0.98 && lacquerProfile.roughness <= 0.16);
  assert.ok(lacquerProfile.finishSheen > celadonProfile.finishSheen);
  assert.notEqual(celadonProfile.finishTint, lacquerProfile.finishTint);

  const dna = createDefaultDna({ p1: 'gac', p2: 'hoe', mix: 35, seed: 2026 });
  const mats = createClayMaterials(dna, true, 'lantern', undefined, 'celadon_porcelain', 0.75);
  const doughMat = createDoughClayMaterial(dna, 'lantern', true, 'celadon_porcelain');
  const primaryRef = mats.primary;

  try {
    assert.ok(Math.abs((mats.primary.uniforms.uFinishSheen.value as number) - celadonProfile.finishSheen) < 1e-6);
    assert.ok(Math.abs((doughMat.uniforms.uFinishSheen.value as number) - celadonProfile.finishSheen) < 1e-6);

    syncClayMaterials(mats, dna, true, undefined, 'lacquer_vermilion', 1.5);
    assert.equal(mats.primary, primaryRef, 'lacquer_vermilion swap must reuse ShaderMaterial in-place');
    assert.ok(Math.abs((mats.primary.uniforms.uFinishSheen.value as number) - lacquerProfile.finishSheen) < 1e-6);
    assert.ok((mats.primary.uniforms.uRoughness.value as number) <= 0.16);

    syncDoughClayMaterial(doughMat, dna, 1.5, true, 'lacquer_vermilion');
    assert.ok(Math.abs((doughMat.uniforms.uFinishSheen.value as number) - lacquerProfile.finishSheen) < 1e-6);
  } finally {
    mats.dispose();
    doughMat.dispose();
  }
});

test('milestone 13: all 20 headwear & festival accessories carry valid aThickness and signature cultural sculpt details', () => {
  const dna = createDefaultDna({ p1: 'gac', p2: 'hoe', mix: 45, seed: 2026 });
  const mats = createClayMaterials(dna, false, 'morning');
  const host = buildMascot3D('carp', 'smile', mats);

  const expectedCore: Record<Exclude<(typeof ACCESSORY_IDS)[number], 'none'>, string[]> = {
    nonla: ['nonla-spoke', 'nonla-crown-ring'],
    hanbok: ['hanbok-binyeo', 'hanbok-pearl-trim'],
    beret: ['beret-badge', 'beret-welt'],
    ushanka: ['ushanka-seam', 'ushanka-cord'],
    sensu: ['sensu-rim', 'sensu-tassel'],
    lantern: ['lantern-hook-ring', 'lantern-knot'],
  };

  const expectedWorld: Record<(typeof WORLD_ACCESSORY_IDS)[number], string[]> = {
    khandong: ['khandong-crest-rim', 'khandong-pleat'],
    quaithao: ['quaithao-ring', 'quaithao-bead'],
    canhchuon: ['canhchuon-trim', 'canhchuon-pin'],
    mulan: ['mulan-pom', 'mulan-brow'],
    lotushalo: ['lotushalo-ray', 'lotushalo-pearl'],
    gat: ['gat-top-rim', 'gat-tassel'],
    kabuto: ['kabuto-mabizashi', 'kabuto-rivet'],
    sombrero: ['sombrero-cord', 'sombrero-stitch'],
    nemes: ['nemes-cobra-hood', 'nemes-tail'],
    marigold: ['marigold-stamen', 'marigold-ribbon'],
    kimco: ['kimco-plume'],
    drum: ['drum-center', 'drum-cord'],
    flute: ['flute-node', 'flute-embouchure'],
    feathered: ['feathered-ray', 'feathered-gem'],
  };

  try {
    for (const accId of ACCESSORY_IDS) {
      if (accId === 'none') continue;
      const acc = buildAccessory3D(accId, host.sockets, mats);
      assert.ok(acc, `core accessory ${accId} should build`);
      assertAllClayMeshesHaveValidThickness(acc, `m13-core:${accId}`);
      for (const partName of expectedCore[accId]) {
        assert.ok(
          acc.getObjectByName(partName),
          `milestone 13 core accessory ${accId} missing signature detail '${partName}'`,
        );
      }
    }

    for (const accId of WORLD_ACCESSORY_IDS) {
      const acc = buildWorldAccessory3D(accId, host.sockets, mats);
      assert.ok(acc, `world accessory ${accId} should build`);
      assertAllClayMeshesHaveValidThickness(acc, `m13-world:${accId}`);
      for (const partName of expectedWorld[accId]) {
        assert.ok(
          acc.getObjectByName(partName),
          `milestone 13 world accessory ${accId} missing signature detail '${partName}'`,
        );
      }
    }
  } finally {
    mats.dispose();
  }
});

test('milestone 13: disposeObjectTree preserves shared ClayMaterialSet instances while disposing owned geometries and cloned materials', () => {
  const dna = createDefaultDna({ p1: 'gac', p2: 'hoe', mix: 40, seed: 2026 });
  const mats = createClayMaterials(dna, false, 'morning');
  const sharedSet = collectClayMaterialSet(mats);

  let sharedDisposed = 0;
  let clonedDisposed = 0;
  let geometriesDisposed = 0;

  const origPrimaryDispose = mats.primary.dispose.bind(mats.primary);
  mats.primary.dispose = () => {
    sharedDisposed += 1;
    origPrimaryDispose();
  };
  const origGoldDispose = mats.gold.dispose.bind(mats.gold);
  mats.gold.dispose = () => {
    sharedDisposed += 1;
    origGoldDispose();
  };

  const clonedMat = mats.primary.clone();
  const origClonedDispose = clonedMat.dispose.bind(clonedMat);
  clonedMat.dispose = () => {
    clonedDisposed += 1;
    origClonedDispose();
  };

  const g1 = new THREE.SphereGeometry(0.2, 8, 6);
  const g2 = new THREE.BoxGeometry(0.2, 0.2, 0.2);
  const origG1Dispose = g1.dispose.bind(g1);
  g1.dispose = () => {
    geometriesDisposed += 1;
    origG1Dispose();
  };
  const origG2Dispose = g2.dispose.bind(g2);
  g2.dispose = () => {
    geometriesDisposed += 1;
    origG2Dispose();
  };

  const tree = new THREE.Group();
  tree.add(new THREE.Mesh(g1, mats.primary));
  tree.add(new THREE.Mesh(g2, [mats.gold, clonedMat]));

  try {
    disposeObjectTree(tree, sharedSet);
    assert.equal(sharedDisposed, 0, 'shared ClayMaterialSet materials must NOT be disposed during rebuild');
    assert.equal(clonedDisposed, 1, 'cloned/unshared materials must still be disposed');
    assert.equal(geometriesDisposed, 2, 'owned geometries must still be disposed');
  } finally {
    mats.primary.dispose = origPrimaryDispose;
    mats.gold.dispose = origGoldDispose;
    mats.dispose();
  }
});
