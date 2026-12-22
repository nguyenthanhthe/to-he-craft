import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  ACCESSORY_IDS,
  FOLK_BASE_IDS,
  createDefaultDna,
  type FaceId,
  type FigurineDNA,
} from '@/atelier/engine/figurineDna';
import {
  createClayMaterials,
  updateClayMaterials,
  type ClayMaterialSet,
} from '@/game/engine/tohe3d/clayMaterials';
import {
  buildAccessory3D,
  buildBambooSkewerAndWhistle,
  buildCarvedGrooves3D,
  getLanternLightLocalPosition,
} from '@/game/engine/tohe3d/accessories3d';
import { buildClayFace3D, buildMascot3D } from '@/game/engine/tohe3d/mascots3d';
import {
  FigurineSyncController,
  type FigurineSyncBuilders,
} from '@/game/engine/tohe3d/ToHe3DScene';

function withStubbedDocument<T>(fn: () => T): T {
  const g = globalThis as unknown as { document?: unknown };
  const hadDocument = Object.prototype.hasOwnProperty.call(g, 'document');
  const prevDocument = g.document;
  if (!prevDocument) {
    g.document = {
      createElement: () => ({
        width: 256,
        height: 256,
        getContext: () => null,
      }),
    };
  }
  try {
    return fn();
  } finally {
    if (hadDocument) {
      g.document = prevDocument;
    } else {
      delete g.document;
    }
  }
}

function countPointLights(root: THREE.Object3D): number {
  let count = 0;
  root.traverse((obj) => {
    if ((obj as THREE.PointLight).isPointLight) count += 1;
  });
  return count;
}

function collectSharedMaterials(mats: ClayMaterialSet): Set<THREE.Material> {
  return new Set<THREE.Material>([
    mats.primary,
    mats.accent,
    mats.cream,
    mats.blush,
    mats.gold,
    mats.crimson,
    mats.jade,
    mats.navy,
    mats.charcoal,
    mats.eye,
    mats.bamboo,
    mats.straw,
    mats.wood,
    mats.fur,
    mats.paper,
    mats.grooveDark,
    mats.grooveLip,
    mats.whiteGlint,
    mats.lanternSilk,
  ]);
}

function createSpiedBuilders(): {
  builders: FigurineSyncBuilders;
  counts: Record<keyof FigurineSyncBuilders, number>;
  resetCounts: () => void;
} {
  const counts: Record<keyof FigurineSyncBuilders, number> = {
    createClayMaterials: 0,
    updateClayMaterials: 0,
    buildBambooSkewerAndWhistle: 0,
    buildMascot3D: 0,
    buildClayFace3D: 0,
    buildAccessory3D: 0,
    buildCarvedGrooves3D: 0,
  };

  const builders: FigurineSyncBuilders = {
    createClayMaterials: (...args) => {
      counts.createClayMaterials += 1;
      return createClayMaterials(...args);
    },
    updateClayMaterials: (...args) => {
      counts.updateClayMaterials += 1;
      return updateClayMaterials(...args);
    },
    buildBambooSkewerAndWhistle: (...args) => {
      counts.buildBambooSkewerAndWhistle += 1;
      return buildBambooSkewerAndWhistle(...args);
    },
    buildMascot3D: (...args) => {
      counts.buildMascot3D += 1;
      return buildMascot3D(...args);
    },
    buildClayFace3D: (...args) => {
      counts.buildClayFace3D += 1;
      return buildClayFace3D(...args);
    },
    buildAccessory3D: (...args) => {
      counts.buildAccessory3D += 1;
      return buildAccessory3D(...args);
    },
    buildCarvedGrooves3D: (...args) => {
      counts.buildCarvedGrooves3D += 1;
      return buildCarvedGrooves3D(...args);
    },
  };

  const resetCounts = () => {
    for (const k of Object.keys(counts) as Array<keyof FigurineSyncBuilders>) {
      counts[k] = 0;
    }
  };

  return { builders, counts, resetCounts };
}

test('tohe3d incremental sync: pigment, mix, and glaze edits mutate persistent materials in place with zero geometry rebuilds', () => {
  withStubbedDocument(() => {
    const pivot = new THREE.Group();
    const { builders, counts, resetCounts } = createSpiedBuilders();
    const controller = new FigurineSyncController(pivot, builders);

    assert.equal(counts.createClayMaterials, 1);
    assert.equal(counts.buildBambooSkewerAndWhistle, 1);
    assert.equal(countPointLights(pivot), 1);
    assert.equal(controller.lanternLight.visible, true);
    assert.equal(controller.lanternLight.intensity, 0);

    const baseDna: FigurineDNA = {
      ...createDefaultDna(),
      baseId: 'carp',
      p1: 'gac',
      p2: 'hoe',
      mix: 70,
      faceId: 'smile',
      accId: 'nonla',
      grooves: [[40, 80, 120, 160]],
    };

    controller.syncFigurineModel(baseDna, false);
    const bodyRef = controller.mascotBodyGroup;
    const faceRef = controller.mascotFaceGroup;
    const accRef = controller.accessoryGroup;
    const groovesRef = controller.groovesGroup;
    const skewerRef = controller.skewer.group;

    // 1. Toggle glaze -> zero builder calls, in-place roughness/clearcoat mutation
    resetCounts();
    controller.syncFigurineModel(baseDna, true);

    assert.equal(counts.createClayMaterials, 0);
    assert.equal(counts.buildBambooSkewerAndWhistle, 0);
    assert.equal(counts.buildMascot3D, 0);
    assert.equal(counts.buildClayFace3D, 0);
    assert.equal(counts.buildAccessory3D, 0);
    assert.equal(counts.buildCarvedGrooves3D, 0);
    assert.equal(counts.updateClayMaterials, 1);

    assert.equal(controller.mascotBodyGroup, bodyRef);
    assert.equal(controller.mascotFaceGroup, faceRef);
    assert.equal(controller.accessoryGroup, accRef);
    assert.equal(controller.groovesGroup, groovesRef);
    assert.equal(controller.skewer.group, skewerRef);

    // Verify exact parity with fresh glazed materials
    const freshGlazed = createClayMaterials(baseDna, true);
    for (const key of [
      'primary',
      'accent',
      'cream',
      'blush',
      'crimson',
      'jade',
      'navy',
      'charcoal',
      'lanternSilk',
    ] as const) {
      assert.equal(controller.mats[key].roughness, freshGlazed[key].roughness);
      assert.equal(controller.mats[key].clearcoat, freshGlazed[key].clearcoat);
      assert.equal(
        controller.mats[key].clearcoatRoughness,
        freshGlazed[key].clearcoatRoughness,
      );
    }
    freshGlazed.dispose();

    // 2. Change p1, p2, and mix -> zero builder calls, in-place color mutation
    resetCounts();
    const recoloredDna: FigurineDNA = {
      ...baseDna,
      p1: 'cham',
      p2: 'nhonoi',
      mix: 95,
    };
    controller.syncFigurineModel(recoloredDna, true);

    assert.equal(counts.createClayMaterials, 0);
    assert.equal(counts.buildBambooSkewerAndWhistle, 0);
    assert.equal(counts.buildMascot3D, 0);
    assert.equal(counts.buildClayFace3D, 0);
    assert.equal(counts.buildAccessory3D, 0);
    assert.equal(counts.buildCarvedGrooves3D, 0);
    assert.equal(counts.updateClayMaterials, 1);

    const freshRecolored = createClayMaterials(recoloredDna, true);
    assert.equal(controller.mats.primary.color.getHex(), freshRecolored.primary.color.getHex());
    assert.equal(controller.mats.accent.color.getHex(), freshRecolored.accent.color.getHex());
    assert.equal(
      controller.mats.grooveDark.color.getHex(),
      freshRecolored.grooveDark.color.getHex(),
    );
    assert.equal(
      controller.mats.grooveLip.color.getHex(),
      freshRecolored.grooveLip.color.getHex(),
    );
    freshRecolored.dispose();

    controller.dispose();
  });
});

test('tohe3d incremental sync: faceId, accId, grooves, and baseId dirty flags rebuild only their respective sub-groups', () => {
  withStubbedDocument(() => {
    const pivot = new THREE.Group();
    const { builders, counts, resetCounts } = createSpiedBuilders();
    const controller = new FigurineSyncController(pivot, builders);

    const dna: FigurineDNA = {
      ...createDefaultDna(),
      baseId: 'dragon',
      faceId: 'smile',
      accId: 'none',
      grooves: [[20, 40, 100, 120]],
    };
    controller.syncFigurineModel(dna, false);

    const initialSkewer = controller.skewer.group;
    const initialBody = controller.mascotBodyGroup;
    const initialFace = controller.mascotFaceGroup;
    const initialGrooves = controller.groovesGroup;

    // 1. Change faceId -> ONLY buildClayFace3D runs
    resetCounts();
    const faceDna: FigurineDNA = { ...dna, faceId: 'wink' };
    controller.syncFigurineModel(faceDna, false);

    assert.equal(counts.buildClayFace3D, 1);
    assert.equal(counts.buildMascot3D, 0);
    assert.equal(counts.buildAccessory3D, 0);
    assert.equal(counts.buildCarvedGrooves3D, 0);
    assert.equal(counts.buildBambooSkewerAndWhistle, 0);
    assert.equal(counts.createClayMaterials, 0);
    assert.equal(controller.mascotBodyGroup, initialBody);
    assert.notEqual(controller.mascotFaceGroup, initialFace);
    assert.equal(controller.groovesGroup, initialGrooves);
    assert.equal(controller.skewer.group, initialSkewer);

    // 2. Change accId to lantern -> ONLY buildAccessory3D runs; pooled PointLight activates with constant light count
    resetCounts();
    const lanternDna: FigurineDNA = { ...faceDna, accId: 'lantern' };
    controller.syncFigurineModel(lanternDna, false);

    assert.equal(counts.buildAccessory3D, 1);
    assert.equal(counts.buildMascot3D, 0);
    assert.equal(counts.buildClayFace3D, 0);
    assert.equal(counts.buildCarvedGrooves3D, 0);
    assert.equal(countPointLights(pivot), 1);
    assert.equal(controller.lanternLight.visible, true);
    assert.equal(controller.lanternLight.intensity, 1.8);
    assert.ok(controller.sockets);
    const [expectedX, expectedY, expectedZ] = getLanternLightLocalPosition(controller.sockets);
    assert.deepEqual(
      [
        controller.lanternLight.position.x,
        controller.lanternLight.position.y,
        controller.lanternLight.position.z,
      ],
      [expectedX, expectedY, expectedZ],
    );

    // Unequip lantern -> pooled light stays mounted with intensity = 0
    resetCounts();
    const noAccDna: FigurineDNA = { ...lanternDna, accId: 'none' };
    controller.syncFigurineModel(noAccDna, false);
    assert.equal(counts.buildAccessory3D, 1);
    assert.equal(countPointLights(pivot), 1);
    assert.equal(controller.lanternLight.visible, true);
    assert.equal(controller.lanternLight.intensity, 0);

    // 3. Change grooves -> ONLY buildCarvedGrooves3D runs
    resetCounts();
    const groovesDna: FigurineDNA = {
      ...noAccDna,
      grooves: [
        [20, 40, 100, 120],
        [50, 60, 160, 180],
      ],
    };
    controller.syncFigurineModel(groovesDna, false);

    assert.equal(counts.buildCarvedGrooves3D, 1);
    assert.equal(counts.buildMascot3D, 0);
    assert.equal(counts.buildClayFace3D, 0);
    assert.equal(counts.buildAccessory3D, 0);
    assert.equal(controller.mascotBodyGroup, initialBody);
    assert.notEqual(controller.groovesGroup, initialGrooves);

    // 4. Change baseId -> rebuilds body, face, accessory, and grooves, updates sockets, keeps skewer & materials
    resetCounts();
    const newBaseDna: FigurineDNA = { ...groovesDna, baseId: 'cat', accId: 'lantern' };
    controller.syncFigurineModel(newBaseDna, false);

    assert.equal(counts.buildMascot3D, 1);
    assert.equal(counts.buildAccessory3D, 1);
    assert.equal(counts.buildCarvedGrooves3D, 1);
    assert.equal(counts.buildBambooSkewerAndWhistle, 0);
    assert.equal(counts.createClayMaterials, 0);
    assert.equal(controller.skewer.group, initialSkewer);
    assert.notEqual(controller.mascotBodyGroup, initialBody);
    assert.equal(countPointLights(pivot), 1);
    assert.equal(controller.lanternLight.intensity, 1.8);
    assert.ok(controller.sockets);
    const [catX, catY, catZ] = getLanternLightLocalPosition(controller.sockets);
    assert.deepEqual(
      [
        controller.lanternLight.position.x,
        controller.lanternLight.position.y,
        controller.lanternLight.position.z,
      ],
      [catX, catY, catZ],
    );

    controller.dispose();
  });
});

test('tohe3d drag preview: decoupled from non-base edits, adds zero PointLights, and disposes cloned preview materials safely', () => {
  withStubbedDocument(() => {
    const pivot = new THREE.Group();
    const { builders, counts, resetCounts } = createSpiedBuilders();
    const controller = new FigurineSyncController(pivot, builders);

    const dna: FigurineDNA = {
      ...createDefaultDna(),
      baseId: 'carp',
      accId: 'none',
    };
    controller.syncFigurineModel(dna, false);

    resetCounts();
    controller.syncDragPreview({ accId: 'lantern', nx: 0.3, ny: 0.4, snapped: false }, dna.baseId);
    assert.equal(counts.buildAccessory3D, 1);
    assert.equal(countPointLights(pivot), 1);
    const previewRef = controller.activePreviewGroup;
    assert.ok(previewRef);

    // Mutate pigment, glaze, faceId, and grooves while dragging -> preview must NOT rebuild
    resetCounts();
    const editedDna: FigurineDNA = {
      ...dna,
      p1: 'cham',
      faceId: 'proud',
      grooves: [[10, 20, 90, 100]],
    };
    controller.syncFigurineModel(editedDna, true);
    controller.syncDragPreview({ accId: 'lantern', nx: 0.5, ny: 0.3, snapped: true }, editedDna.baseId);
    assert.equal(counts.buildAccessory3D, 0);
    assert.equal(controller.activePreviewGroup, previewRef);
    assert.equal(countPointLights(pivot), 1);

    // Track dispose calls on cloned preview materials and shared ClayMaterialSet
    const sharedMats = collectSharedMaterials(controller.mats);
    let sharedDisposeCalls = 0;
    for (const m of sharedMats) {
      const orig = m.dispose.bind(m);
      m.dispose = () => {
        sharedDisposeCalls += 1;
        orig();
      };
    }
    let clonedDisposeCalls = 0;
    previewRef.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh && mesh.material && !Array.isArray(mesh.material)) {
        assert.equal(sharedMats.has(mesh.material), false);
        const orig = mesh.material.dispose.bind(mesh.material);
        mesh.material.dispose = () => {
          clonedDisposeCalls += 1;
          orig();
        };
      }
    });

    // End drag -> cloned preview materials disposed, shared materials untouched
    controller.syncDragPreview(null, editedDna.baseId);
    assert.equal(controller.activePreviewGroup, null);
    assert.ok(clonedDisposeCalls > 0);
    assert.equal(sharedDisposeCalls, 0);
    assert.equal(countPointLights(pivot), 1);

    controller.dispose();
    assert.ok(sharedDisposeCalls >= sharedMats.size);
  });
});

test('tohe3d shared material invariants: all 10 mascots, 4 faces, 6 accessories, and grooves allocate zero per-mesh materials and zero accessory PointLights', () => {
  withStubbedDocument(() => {
    const dna = createDefaultDna();
    const mats = createClayMaterials(dna, false);
    const sharedMats = collectSharedMaterials(mats);
    const faces: FaceId[] = ['smile', 'wink', 'proud', 'awe'];

    for (const baseId of FOLK_BASE_IDS) {
      const built = buildMascot3D(baseId, 'smile', mats);
      assert.ok(built.faceConfig);
      assert.ok(built.faceGroup);

      built.group.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh && mesh.material && !Array.isArray(mesh.material)) {
          assert.equal(
            sharedMats.has(mesh.material),
            true,
            `Mascot ${baseId} allocated an unshared material`,
          );
        }
      });

      for (const faceId of faces) {
        const fg = buildClayFace3D(faceId, mats, built.faceConfig);
        fg.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (mesh.isMesh && mesh.material && !Array.isArray(mesh.material)) {
            assert.equal(
              sharedMats.has(mesh.material),
              true,
              `Face ${faceId} on ${baseId} allocated an unshared material`,
            );
          }
        });
      }

      for (const accId of ACCESSORY_IDS) {
        const acc = buildAccessory3D(accId, built.sockets, mats);
        if (!acc) continue;
        assert.equal(
          countPointLights(acc),
          0,
          `Accessory ${accId} on ${baseId} must not create a PointLight`,
        );
        acc.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (mesh.isMesh && mesh.material && !Array.isArray(mesh.material)) {
            assert.equal(
              sharedMats.has(mesh.material),
              true,
              `Accessory ${accId} on ${baseId} allocated an unshared material`,
            );
          }
        });
      }

      const grooves = buildCarvedGrooves3D([[30, 50, 140, 170]], built.sockets, mats);
      grooves.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh && mesh.material && !Array.isArray(mesh.material)) {
          assert.equal(
            mesh.material === mats.grooveDark || mesh.material === mats.grooveLip,
            true,
            `Grooves on ${baseId} must reuse shared grooveDark/grooveLip materials`,
          );
        }
      });
    }

    mats.dispose();
  });
});
