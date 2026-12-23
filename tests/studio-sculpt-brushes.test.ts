import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import * as THREE from 'three';
import {
  CLAY_BRUSH_TOOLS,
  MAX_SCULPT_OPS,
  applyClayBrushToMeshes,
  computeMeshHalfThicknessMap,
  computePhase2SculptEmergence,
  decodeClaySculptOp,
  encodeClaySculptOp,
  isValidClaySculptOp,
  replayClaySculptOps,
  sanitizeClaySculptOps,
  type ClaySculptOp,
} from '../src/game/engine/tohe3d/clayBrushEngine';
import { canIncrementallyCarveGrooves } from '../src/game/engine/tohe3d/ToHe3DScene';
import { applyPlasticDoughStamp, doughContact } from '../src/game/engine/tohe3d/doughPlasticity';
import { GlazeLight } from '../src/game/engine/tohe3d/glazeLight';
import {
  MAX_DNA_V2_BYTES,
  createDefaultDna,
  parseFigurineDna,
  serializeFigurineDna,
  validateStrictDnaPayload,
  type GrooveStroke,
} from '../src/atelier/engine/figurineDna';
import {
  decodeStudioSharePayload,
  encodeStudioSharePayload,
  sanitizeKeepsakeSnapshot,
  type StudioKeepsakeSnapshot,
} from '../src/studio/studioKeepsakes';
import {
  resolveBenchCursorClass,
  shouldPerformSurfaceRaycast,
} from '../src/game/engine/tohe3d/surfaceCursorMath';
import { SCULPT_BRUSH_COPY } from '../src/studio/sculptBrushCopy';
import { STUDIO_LANGS } from '../src/studio/copy';

function makeTestMascotGroup(radius = 0.5): { group: THREE.Group; mesh: THREE.Mesh } {
  const group = new THREE.Group();
  const geo = new THREE.SphereGeometry(radius, 18, 14);
  const mat = new THREE.MeshStandardMaterial();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.carveableClay = true;
  group.add(mesh);
  group.updateMatrixWorld(true);
  return { group, mesh };
}

test('encodeClaySculptOp & decodeClaySculptOp round-trip and clamp ranges', () => {
  for (const tool of CLAY_BRUSH_TOOLS) {
    const encoded = encodeClaySculptOp({
      tool,
      x: 0.35,
      y: -0.42,
      z: 0.18,
      radius: 0.3,
      strength: 0.12,
      symmetry: true,
    });
    assert.ok(isValidClaySculptOp(encoded), `encoded op for ${tool} should be valid`);
    const decoded = decodeClaySculptOp(encoded);
    assert.equal(decoded.tool, tool);
    assert.ok(Math.abs(decoded.x - 0.35) < 0.02);
    assert.ok(Math.abs(decoded.y - -0.42) < 0.02);
    assert.ok(Math.abs(decoded.z - 0.18) < 0.02);
    assert.ok(Math.abs(decoded.radius - 0.3) < 0.01);
    assert.ok(Math.abs(decoded.strength - 0.12) < 0.01);
    assert.equal(decoded.symmetry, true);
  }

  // Strict validation rejects malformed tuples
  assert.equal(isValidClaySculptOp([99, 0, 0, 0, 200, 100, 0]), false);
  assert.equal(isValidClaySculptOp([0, 0, 0, 0, 200, 100, 2]), false);
  assert.equal(isValidClaySculptOp([0, 1.5, 0, 0, 200, 100, 0]), false);
  assert.equal(isValidClaySculptOp([0, 0, 0]), false);
  assert.equal(isValidClaySculptOp('bad'), false);
});

test('applyClayBrushToMeshes deforms vertices for push, inflate, pinch, smooth with X-symmetry and thin-mesh clamping', () => {
  const tools = ['push', 'inflate', 'pinch', 'smooth'] as const;
  for (const tool of tools) {
    const { group, mesh } = makeTestMascotGroup(0.5);
    const before = Float32Array.from(mesh.geometry.attributes.position.array as Float32Array);
    const thickness = computeMeshHalfThicknessMap([mesh], group);
    const op = encodeClaySculptOp({
      tool,
      x: 0.28,
      y: 0.1,
      z: 0.4,
      radius: 0.35,
      strength: 0.16,
      symmetry: true,
    });
    const res = applyClayBrushToMeshes(group, op, thickness);
    assert.ok(res.displacedVertices > 0, `${tool} should modify vertices`);
    assert.equal(res.modifiedMeshes, 1, `${tool} should modify 1 mesh`);

    const after = mesh.geometry.attributes.position.array as Float32Array;
    let movedLeft = 0;
    let movedRight = 0;
    let maxDelta = 0;
    for (let i = 0; i < after.length; i += 3) {
      const d = Math.hypot(after[i] - before[i], after[i + 1] - before[i + 1], after[i + 2] - before[i + 2]);
      if (d > 1e-4) {
        if (before[i] > 0.05) movedRight += 1;
        if (before[i] < -0.05) movedLeft += 1;
      }
      if (d > maxDelta) maxDelta = d;
    }
    assert.ok(movedRight > 0, `${tool} should deform positive-X side`);
    assert.ok(movedLeft > 0, `${tool} with symmetry=true should mirror to negative-X side`);
    const halfT = thickness.get(mesh) ?? 0.5;
    assert.ok(maxDelta <= halfT * 0.48 + 0.01, `${tool} should respect thin-mesh halfThickness clamp`);
    mesh.geometry.dispose();
  }
});

test('replayClaySculptOps is deterministic across fresh mesh builds', () => {
  const ops: ClaySculptOp[] = [
    encodeClaySculptOp({ tool: 'inflate', x: 0.2, y: 0.15, z: 0.42, radius: 0.32, strength: 0.12, symmetry: true }),
    encodeClaySculptOp({ tool: 'push', x: 0.0, y: -0.1, z: 0.48, radius: 0.26, strength: 0.1, symmetry: false }),
    encodeClaySculptOp({ tool: 'smooth', x: 0.1, y: 0.05, z: 0.45, radius: 0.34, strength: 0.14, symmetry: true }),
  ];

  const a = makeTestMascotGroup(0.5);
  const b = makeTestMascotGroup(0.5);
  const r1 = replayClaySculptOps(a.group, ops);
  const r2 = replayClaySculptOps(b.group, ops);
  assert.equal(r1.appliedOps, ops.length);
  assert.equal(r2.appliedOps, ops.length);

  const a1 = a.mesh.geometry.attributes.position.array as Float32Array;
  const a2 = b.mesh.geometry.attributes.position.array as Float32Array;
  assert.equal(a1.length, a2.length);
  for (let i = 0; i < a1.length; i += 1) {
    assert.ok(Math.abs(a1[i] - a2[i]) < 1e-6, `vertex component ${i} should replay deterministically`);
  }
  a.mesh.geometry.dispose();
  b.mesh.geometry.dispose();
});

test('computePhase2SculptEmergence dissolves clay blank as core and detail features emerge', () => {
  const start = computePhase2SculptEmergence(0, 0);
  const mid = computePhase2SculptEmergence(1, 0.5);
  const done = computePhase2SculptEmergence(2, 0);

  assert.equal(start.progress, 0);
  assert.ok(start.blankOpacity > 0.85);
  assert.ok(start.coreEmergence < 0.35);

  assert.ok(mid.progress > 0.6 && mid.progress < 0.85);
  assert.ok(mid.coreEmergence > mid.detailEmergence, 'core body should emerge ahead of fine details');
  assert.ok(mid.blankOpacity < start.blankOpacity);

  assert.equal(done.progress, 1);
  assert.equal(done.blankOpacity, 0);
  assert.equal(done.coreEmergence, 1);
  assert.equal(done.detailEmergence, 1);
  assert.equal(done.eyeScale, 1);
  assert.equal(done.complete, true);
});

test('FigurineDNA v2 preserves v1 backward compatibility and strictly validates ops', () => {
  // v1 payload remains valid and parses cleanly
  const v1 = createDefaultDna({ baseId: 'dragon', p1: 'gac', p2: 'hoe', mix: 85 });
  const v1Json = serializeFigurineDna(v1);
  const parsedV1 = parseFigurineDna(v1Json);
  assert.equal(parsedV1.v, 1);
  assert.equal(parsedV1.baseId, 'dragon');

  // v2 payload with sculpt ops round-trips within MAX_DNA_V2_BYTES
  const ops: ClaySculptOp[] = [
    encodeClaySculptOp({ tool: 'inflate', x: 0.15, y: 0.2, z: 0.35, radius: 0.28, strength: 0.1, symmetry: true }),
    encodeClaySculptOp({ tool: 'pinch', x: -0.1, y: 0.05, z: 0.4, radius: 0.22, strength: 0.09, symmetry: false }),
  ];
  const v2 = { ...v1, v: 2 as const, ops };
  const v2Json = serializeFigurineDna(v2);
  assert.ok(v2Json.length <= MAX_DNA_V2_BYTES);
  const parsedV2 = parseFigurineDna(v2Json);
  assert.equal(parsedV2.v, 2);
  assert.deepEqual(parsedV2.ops, ops);

  // Strict validator accepts valid v2 and rejects tampered ops / unknown fields
  const strictOk = validateStrictDnaPayload(v2);
  assert.equal(strictOk.ok, true);

  const strictBadOp = validateStrictDnaPayload({ ...v2, ops: [[9, 0, 0, 0, 200, 100, 0]] });
  assert.equal(strictBadOp.ok, false);

  const strictTooManyOps = validateStrictDnaPayload({
    ...v2,
    ops: Array.from({ length: MAX_SCULPT_OPS + 1 }, () => ops[0]),
  });
  assert.equal(strictTooManyOps.ok, false);

  const strictUnknownKey = validateStrictDnaPayload({ ...v2, __proto_evil: true });
  assert.equal(strictUnknownKey.ok, false);
});

test('Studio keepsake snapshot and share token round-trip sculptOps and reject invalid ops', () => {
  const ops: ClaySculptOp[] = [
    encodeClaySculptOp({ tool: 'push', x: 0.12, y: -0.18, z: 0.36, radius: 0.25, strength: 0.08, symmetry: true }),
    encodeClaySculptOp({ tool: 'smooth', x: 0.0, y: 0.1, z: 0.42, radius: 0.3, strength: 0.12, symmetry: false }),
  ];
  const snapshot: StudioKeepsakeSnapshot = {
    v: 1,
    dna: { ...createDefaultDna({ baseId: 'carp', mix: 90 }), v: 2, ops },
    studioBaseId: 'carp',
    studioAccId: 'lantern',
    partColors: { accent: 'gac' },
    glaze: true,
    light: 'lantern',
    activeFinish: 'lotus_glaze',
    sculptOps: ops,
  };

  const sanitized = sanitizeKeepsakeSnapshot(snapshot);
  assert.ok(sanitized);
  assert.deepEqual(sanitized.sculptOps, ops);

  const token = encodeStudioSharePayload(snapshot);
  const decoded = decodeStudioSharePayload(token);
  assert.ok(decoded);
  assert.deepEqual(decoded.sculptOps, ops);
  assert.equal(decoded.dna.v, 2);
  assert.deepEqual(decoded.dna.ops, ops);

  // Tampered wire payload with invalid op tuple must be rejected
  assert.equal(sanitizeClaySculptOps([[99, 0, 0, 0, 200, 100, 0]]).length, 0);
});

test('glaze light: only a fresh glaze animates and the trail is bounded', () => {
  const light = new GlazeLight();
  light.update(true, true, 0, 1);
  assert.equal(light.points.visible, false, 'opening an already glazed figurine');
  light.update(false, true, 1, 1);
  light.update(true, true, 2, 1);
  assert.equal(light.points.visible, true);
  light.update(true, true, 3.5, 1);
  assert.equal(light.points.visible, false);
  light.replay();
  light.update(true, true, 3.6, 1);
  assert.equal(light.points.visible, true);
  light.replay();
  light.update(true, false, 3.7, 1);
  assert.equal(light.points.visible, false);
  light.update(false, false, 4, 1);
  light.update(true, false, 5, 1);
  assert.equal(light.points.visible, false, 'reduced motion');
  light.points.geometry.dispose();
  (light.points.material as THREE.Material).dispose();
});

test('share links preserve all 64 brush ops, solid colour and marbling angle', () => {
  const ops: ClaySculptOp[] = Array.from({ length: MAX_SCULPT_OPS }, (_, i) =>
    [i % 4, 255, i, 0, 210, 254, i % 2]);
  const snapshot: StudioKeepsakeSnapshot = {
    v: 1, dna: { ...createDefaultDna(), v: 2, ops }, studioBaseId: 'carp',
    studioAccId: 'none', glaze: true, partColors: { primary: 'gac' },
    light: 'lantern', activeFinish: null, solidPrimary: true, swirlAngle: 4.75,
    sculptOps: ops,
  };
  const restored = decodeStudioSharePayload(encodeStudioSharePayload(snapshot));
  assert.deepEqual(restored?.sculptOps, ops);
  assert.deepEqual(restored?.dna.ops, ops);
  assert.equal(restored?.swirlAngle, 4.75);
  assert.equal(restored?.solidPrimary, true);
  const legacy = { v: 1, d: createDefaultDna(), b: 'carp', a: 'none', o: [ops[0]] };
  const decode = (obj: unknown) => decodeStudioSharePayload(Buffer.from(JSON.stringify(obj)).toString('base64url'));
  assert.deepEqual(decode(legacy)?.sculptOps, legacy.o);
  assert.equal(decode({ ...legacy, w: 9 }), null);
  assert.equal(decode({ ...legacy, o: 'AQ==' }), null);
});

test('surfaceCursorMath and 12-language sculptBrushCopy support brushActive mode', () => {
  assert.equal(shouldPerformSurfaceRaycast('style', false, true, false, false, true), true);
  assert.equal(resolveBenchCursorClass(true, 'style', false, true, false, true), 'cursor-none');
  assert.equal(resolveBenchCursorClass(true, 'style', false, false, false, true), 'cursor-crosshair');

  for (const lang of STUDIO_LANGS) {
    const copy = SCULPT_BRUSH_COPY[lang];
    assert.ok(copy, `missing sculpt brush copy for ${lang}`);
    assert.ok(copy.toggleOn.length > 0);
    for (const tool of CLAY_BRUSH_TOOLS) {
      assert.ok(copy.tools[tool].length > 0);
    }
    assert.ok(copy.hint(4, MAX_SCULPT_OPS).includes('4'));
  }
});

test('milestone 14: clayBrushEngine bounding-sphere culling skips out-of-range meshes and batches replay deterministically', () => {
  const group = new THREE.Group();
  const nearMesh = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), new THREE.MeshStandardMaterial());
  nearMesh.position.set(0, 0, 0);
  nearMesh.userData.carveableClay = true;

  const farMesh = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), new THREE.MeshStandardMaterial());
  farMesh.position.set(0, 1.45, 0);
  farMesh.userData.carveableClay = true;

  group.add(nearMesh, farMesh);
  group.updateMatrixWorld(true);

  const farBefore = Float32Array.from(farMesh.geometry.attributes.position.array as Float32Array);
  const thickness = computeMeshHalfThicknessMap([nearMesh, farMesh], group);

  // Brush placed at (0, 0, 0.3) with radius 0.25 must only touch nearMesh, culling farMesh
  const localOp = encodeClaySculptOp({
    tool: 'inflate',
    x: 0,
    y: 0,
    z: 0.3,
    radius: 0.25,
    strength: 0.1,
    symmetry: false,
  });
  const step = applyClayBrushToMeshes(group, localOp, thickness);
  assert.equal(step.modifiedMeshes, 1, 'farMesh should be spatially culled');
  assert.ok(step.displacedVertices > 0, 'nearMesh should be deformed');
  const farAfter = farMesh.geometry.attributes.position.array as Float32Array;
  assert.deepEqual(farAfter, farBefore, 'culled farMesh vertices must remain untouched');

  // Brush placed far from both meshes returns 0 modified meshes
  const missOp = encodeClaySculptOp({
    tool: 'push',
    x: 1.8,
    y: -1.8,
    z: 1.8,
    radius: 0.15,
    strength: 0.1,
    symmetry: false,
  });
  const miss = applyClayBrushToMeshes(group, missOp, thickness);
  assert.equal(miss.modifiedMeshes, 0);
  assert.equal(miss.displacedVertices, 0);

  // Batched replay across 16 ops produces deterministic output and accurate modifiedMeshes count
  const batchOps: ClaySculptOp[] = Array.from({ length: 16 }, (_, idx) =>
    encodeClaySculptOp({
      tool: idx % 2 === 0 ? 'inflate' : 'push',
      x: (idx % 3 - 1) * 0.08,
      y: 0.02 * (idx % 4),
      z: 0.3,
      radius: 0.24,
      strength: 0.06,
      symmetry: idx % 2 === 0,
    }),
  );
  const gA = makeTestMascotGroup(0.45);
  const gB = makeTestMascotGroup(0.45);
  const repA = replayClaySculptOps(gA.group, batchOps);
  const repB = replayClaySculptOps(gB.group, batchOps);
  assert.equal(repA.appliedOps, 16);
  assert.equal(repA.modifiedMeshes, 1);
  assert.equal(repA.displacedVertices, repB.displacedVertices);
  assert.deepEqual(
    gA.mesh.geometry.attributes.position.array,
    gB.mesh.geometry.attributes.position.array,
  );

  nearMesh.geometry.dispose();
  farMesh.geometry.dispose();
  gA.mesh.geometry.dispose();
  gB.mesh.geometry.dispose();
});

test('milestone 14: canIncrementallyCarveGrooves allows strict prefix appends and rejects undo/squash changes', () => {
  const g1: GrooveStroke = [40, 45, 58, 52];
  const g2: GrooveStroke = [52, 60, 66, 68, 15, 0];
  const g3: GrooveStroke = [30, 35, 42, 48];

  // Appending first groove onto clean mascot
  assert.equal(canIncrementallyCarveGrooves([], [g1], 0, 12), 0);
  // Appending second groove with matching squash
  assert.equal(canIncrementallyCarveGrooves([g1], [g1, g2], 12, 12), 1);
  // Appending multiple grooves at once
  assert.equal(canIncrementallyCarveGrooves([g1], [g1, g2, g3], 12, 12), 1);
  // Same list -> no incremental carve needed
  assert.equal(canIncrementallyCarveGrooves([g1, g2], [g1, g2], 12, 12), -1);
  // Undo / shrink -> requires full rebuild
  assert.equal(canIncrementallyCarveGrooves([g1, g2], [g1], 12, 12), -1);
  // Squash changed while grooves already exist -> requires full rebuild
  assert.equal(canIncrementallyCarveGrooves([g1], [g1, g2], 12, 18), -1);
  // Prefix altered -> requires full rebuild
  assert.equal(canIncrementallyCarveGrooves([g1], [g3, g2], 12, 12), -1);
});

test('milestone 14: landing bundle decoupling guards keep Three.js, Zod, and Buffer out of lightweight DNA/keepsake modules', () => {
  const root = process.cwd();
  const clayTypesSrc = fs.readFileSync(path.join(root, 'src/game/engine/tohe3d/clayTypes.ts'), 'utf8');
  const dnaSrc = fs.readFileSync(path.join(root, 'src/atelier/engine/figurineDna.ts'), 'utf8');
  const keepsakeSrc = fs.readFileSync(path.join(root, 'src/studio/studioKeepsakes.ts'), 'utf8');

  assert.equal(/from\s+['"]three['"]/.test(clayTypesSrc), false, 'clayTypes.ts must stay zero-Three.js');
  assert.equal(/from\s+['"]zod['"]/.test(dnaSrc), false, 'figurineDna.ts must stay zero-Zod');
  assert.equal(
    /from\s+['"]@\/game\/engine\/tohe3d\/(clayMaterials|clayBrushEngine)['"]/.test(keepsakeSrc),
    false,
    'studioKeepsakes.ts must import pure types/validators from clayTypes instead of Three.js modules',
  );
  assert.equal(/\bBuffer\.from\b/.test(keepsakeSrc), false, 'studioKeepsakes.ts must use Web TextEncoder/btoa instead of Buffer');
});

test('guided release accepts a short pull and rejects reverse, sideways and stationary traces', async () => {
  const { canReleaseStroke } = await import('../src/game/engine/accessoryAnchors');
  const score = { complete: true, coverage: 1, progress: 1, accuracy: 1 };
  const a = { x: 50, y: 30 }, b = { x: 50, y: 62 };
  const guide = [a,b];
  assert.ok(canReleaseStroke(score, [a,b], guide));
  for (const samples of [[b,a], [a,a], [a], [a,{x:90,y:30}]]) {
    assert.equal(canReleaseStroke(score, samples, guide), false);
  }
});

test('kneading follows pressure and creates a leading fold without pulling the tray surface', () => {
  assert.deepEqual(doughContact(0, 0), doughContact(.5, 0));
  assert.deepEqual(doughContact(NaN, NaN), doughContact(.5, 0));
  assert.ok(doughContact(.9, 0).force > doughContact(.2, 0).force);
  assert.ok(doughContact(.5, 0).radius > doughContact(.5, 1).radius);
  const base = new Float32Array([-.21,.5,0, 0,.6,0, .21,.5,0, 0,-.1,0]);
  for (const sign of [-1,1]) {
    const shape = base.slice();
    const press = () => applyPlasticDoughStamp(base,shape,{x:0,y:.6,z:0},.8,.42,sign,0);
    press();
    assert.ok(shape[3]*sign > 0);
    assert.ok((shape[7]-shape[1])*sign > 0);
    for (let i=0; i<300; i++) press();
    assert.ok(Math.abs(shape[3]) <= .221);
    assert.deepEqual(shape.slice(-3),base.slice(-3));
  }
});

test('switching models stops the previous trail and a replay targets the new model', () => {
  const light = new GlazeLight();
  light.update(false,true,0,1,'carp');
  light.update(true,true,.1,1,'carp');
  assert.ok(light.points.visible);
  const attr = light.points.geometry.getAttribute('destination');
  const first = attr.array.slice();
  light.update(true,true,.3,1,'lotus');
  assert.equal(light.points.visible,false);
  light.replay();
  light.update(true,true,.4,1,'lotus');
  assert.notDeepEqual(attr.array, first);
  assert.ok(light.points.visible);
  light.points.geometry.dispose();
  (light.points.material as THREE.Material).dispose();
});

import { guidedTail, pullTail, readCarpForm, stampScale, SCALE_LIMIT, type CarpForm } from '../src/atelier/engine/carpForm';
import { carveScales, scaleRelief, shapeLeaf } from '../src/game/engine/tohe3d/carpRelief';

test('carp: roots stay pinned and either leaf replays independently of event rate', () => {
  const start = guidedTail(0,.16);
  const left = pullTail(start,-1,-.31,-.2);
  assert.deepEqual(left.slice(2),start.slice(2));
  assert.deepEqual(pullTail(start,1,42,-9),[42,35,76,66]);
  const geo = new THREE.SphereGeometry(1,32,24);
  const vertices = () => [...geo.attributes.position.array];
  shapeLeaf(geo,-1,start);
  const before=vertices();
  for (let i=1; i<=60; i++) shapeLeaf(geo,-1,pullTail(start,-1,-.31*i/60,-.2*i/60));
  const dense=vertices();
  assert.deepEqual(before.slice(0,3),dense.slice(0,3));
  assert.notDeepEqual(before,dense);
  shapeLeaf(geo,-1,left);
  assert.deepEqual(vertices(),dense);
  shapeLeaf(geo,-1,start);
  assert.deepEqual(vertices(),before);
  geo.dispose();
});

test('carp: relief is recessed with raised edges, contiguous around the spine', () => {
  const mark = stampScale([[40,40,40,40]],Math.PI,0,.1,0)[1];
  const cut = scaleRelief(Math.PI,-.038,mark);
  assert.ok(cut < -.03);
  assert.ok(scaleRelief(Math.PI,0,mark) > 0);
  assert.equal(scaleRelief(0,0,mark),0);
  assert.ok(Math.abs(cut-scaleRelief(-Math.PI,-.038,mark)) < 1e-6);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,1,96,64),new THREE.MeshStandardMaterial());
  const before = [...mesh.geometry.attributes.position.array];
  carveScales(mesh,[[40,40,40,40],mark]);
  assert.notDeepEqual([...mesh.geometry.attributes.position.array],before);
  assert.ok(mesh.geometry.attributes.normal.array.every(Number.isFinite));
  mesh.geometry.dispose();
  mesh.material.dispose();
});

test('carp: twelve marks survive keepsake, canonical DNA and share. Reject bad bounds, versions and extra data', () => {
  let form: CarpForm = [guidedTail(.04,.13)];
  for (let i=0; i<SCALE_LIMIT; i++) form=stampScale(form,-3+i*.5,.06,.09,.1);
  assert.equal(form.length,13);
  assert.equal(stampScale(form,1,.23,.1,0),form);
  const dna = createDefaultDna({baseId:'carp', v:2, carpForm:form});
  const snapshot: StudioKeepsakeSnapshot = {v:1,dna,studioBaseId:'carp',studioAccId:'nonla',
    light:'golden',partColors:{},glaze:true,activeFinish:null};
  assert.deepEqual(sanitizeKeepsakeSnapshot(snapshot)?.dna.carpForm,form);
  assert.deepEqual(parseFigurineDna(serializeFigurineDna(dna)).carpForm,form);
  assert.deepEqual(decodeStudioSharePayload(encodeStudioSharePayload(snapshot))?.dna.carpForm,form);
  for (const bad of [[],[...form,form[1]],[[40,40,40,0]],[form[0],[999,5,7,50]],[form[0],['x',5,7,50]]]) {
    assert.equal(readCarpForm(bad),undefined);
    assert.equal(validateStrictDnaPayload({...dna,carpForm:bad}).ok,false);
  }
  assert.equal(validateStrictDnaPayload({...dna,v:1}).ok,false);
  assert.equal(validateStrictDnaPayload({...dna,baseId:'lotus'}).ok,false);
  assert.equal(parseFigurineDna({...dna,v:1}).carpForm,undefined);
});

test('carp: duplicate, off-body and nonfinite presses leave the same history entry', () => {
  const form = stampScale([guidedTail(0,.16)],Math.PI,0,.12,.3);
  assert.equal(stampScale(form,-Math.PI,0,.1,0),form);
  assert.equal(stampScale(form,0,.75,.1,0),form);
  assert.equal(stampScale(form,0,NaN,.1,0),form);
});
