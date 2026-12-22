import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createDefaultDna } from '@/atelier/engine/figurineDna';
import { createClayMaterials } from '@/game/engine/tohe3d/clayMaterials';
import { isClayShaderMaterial } from '@/game/engine/tohe3d/clayShader';
import { buildWorldMascot3D } from '@/game/engine/tohe3d/worldMascots3d';
import { buildWorldAccessory3D } from '@/game/engine/tohe3d/worldAccessories3d';
import {
  getStudioAccessoryMeta,
  getStudioFigurineMeta,
  isWorldAccessoryId,
  isWorldBaseId,
  STUDIO_ACCESSORIES,
  STUDIO_FIGURINES,
  WORLD_ACCESSORY_IDS,
  WORLD_BASE_IDS,
} from '@/studio/worldCatalog';

test('worldCatalog exposes 18 multicultural figurines and 17 cultural accessories with bilingual heritage notes', () => {
  assert.equal(STUDIO_FIGURINES.length, 18);
  assert.equal(WORLD_BASE_IDS.length, 8);
  assert.equal(STUDIO_ACCESSORIES.length, 17); // none + 6 classic + 10 expanded
  assert.equal(WORLD_ACCESSORY_IDS.length, 10);

  for (const fig of STUDIO_FIGURINES) {
    assert.ok(fig.nameVi.length > 0 && fig.nameEn.length > 0, `Missing name for ${fig.id}`);
    assert.ok(fig.countryVi.length > 0 && fig.countryEn.length > 0, `Missing country for ${fig.id}`);
    assert.ok(fig.meaningVi.length > 10 && fig.meaningEn.length > 10, `Missing heritage note for ${fig.id}`);
    assert.equal(getStudioFigurineMeta(fig.id).id, fig.id);
    assert.equal(isWorldBaseId(fig.id), fig.isWorld);
  }

  for (const acc of STUDIO_ACCESSORIES) {
    assert.ok(acc.nameVi.length > 0 && acc.nameEn.length > 0, `Missing name for ${acc.id}`);
    assert.ok(acc.cultureVi.length > 0 && acc.cultureEn.length > 0, `Missing culture for ${acc.id}`);
    assert.ok(acc.heritageVi.length > 0 && acc.heritageEn.length > 0, `Missing heritage for ${acc.id}`);
    assert.equal(getStudioAccessoryMeta(acc.id).id, acc.id);
    assert.equal(isWorldAccessoryId(acc.id), acc.isWorld);
  }
});

test('buildWorldMascot3D builds valid 3D clay groups with baked aThickness and rigid eyes for all 8 world figurines', () => {
  const dna = createDefaultDna({ mix: 100 });
  const mats = createClayMaterials(dna, false, 'morning');

  for (const baseId of WORLD_BASE_IDS) {
    const built = buildWorldMascot3D(baseId, 'smile', mats);
    assert.ok(built.group instanceof THREE.Group, `${baseId} should return a THREE.Group`);
    assert.ok(built.sockets.headRadius > 0, `${baseId} should expose positive headRadius`);
    assert.ok(built.rigidEyes.length >= 2, `${baseId} should attach rigid sesame eyes`);

    let meshCount = 0;
    let clayMeshCount = 0;
    built.group.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        meshCount += 1;
        if (!Array.isArray(mesh.material) && isClayShaderMaterial(mesh.material)) {
          clayMeshCount += 1;
          assert.ok(
            mesh.geometry.getAttribute('aThickness'),
            `${baseId} clay mesh should have baked aThickness attribute`,
          );
        }
      }
    });
    assert.ok(meshCount >= 4, `${baseId} should contain sculpted 3D meshes (got ${meshCount})`);
    assert.ok(clayMeshCount >= 3, `${baseId} should contain clay-shader meshes (got ${clayMeshCount})`);
  }

  mats.dispose();
});

test('buildWorldAccessory3D builds valid 3D cultural headwear with baked aThickness for all 10 expanded accessories', () => {
  const dna = createDefaultDna({ mix: 100 });
  const mats = createClayMaterials(dna, false, 'morning');
  const sampleSockets = buildWorldMascot3D('maneki', 'smile', mats).sockets;

  for (const accId of WORLD_ACCESSORY_IDS) {
    const group = buildWorldAccessory3D(accId, sampleSockets, mats);
    assert.ok(group instanceof THREE.Group, `${accId} should build a THREE.Group`);

    let meshCount = 0;
    group.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        meshCount += 1;
        if (!Array.isArray(mesh.material) && isClayShaderMaterial(mesh.material)) {
          assert.ok(
            mesh.geometry.getAttribute('aThickness'),
            `${accId} clay mesh should have baked aThickness attribute`,
          );
        }
      }
    });
    assert.ok(meshCount >= 2, `${accId} should contain sculpted 3D meshes (got ${meshCount})`);
  }

  mats.dispose();
});
