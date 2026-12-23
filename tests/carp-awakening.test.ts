import test from 'node:test';
import assert from 'node:assert/strict';
import type { CarpMark } from '../src/atelier/engine/carpForm';
import {
  CARP_AWAKENING_DURATION,
  CarpAwakeningController,
  CarpTailShadow,
  OPENING_WAG_START,
  TAIL_WAG_DELAY,
  TAIL_WAG_DURATION,
  type CarpAwakeningInput,
} from '../src/game/engine/tohe3d/carpAwakening';

function makeInput(overrides: Partial<CarpAwakeningInput> = {}): CarpAwakeningInput {
  return {
    figureId: 'carp',
    hasCarpForm: true,
    phase: 'style',
    glazed: false,
    reducedMotion: false,
    pointerDown: false,
    isOrbiting: false,
    yaw: 0.14,
    toolBlocked: false,
    contextLost: false,
    timeSec: 0,
    ...overrides,
  };
}

test('starts on false->true glaze for carp with carpForm, runs <= 6s, and returns strictly to neutral', () => {
  const ctrl = new CarpAwakeningController();

  const before = ctrl.update(makeInput({ glazed: false, timeSec: 1.0 }));
  assert.equal(before.active, false);
  assert.equal(before.shadowVisible, false);

  const start = ctrl.update(makeInput({ glazed: true, timeSec: 1.5 }));
  assert.equal(start.active, true);
  assert.equal(start.progress, 0);
  assert.equal(start.shadowVisible, true);

  const mid = ctrl.update(makeInput({ glazed: true, timeSec: 1.5 + CARP_AWAKENING_DURATION * 0.5 }));
  assert.equal(mid.active, true);
  assert.ok(mid.cameraDipY <= -0.08, 'camera should dip gently toward tray');
  assert.ok(mid.lightIntensityBoost > 0.1, 'raking light should boost slightly');
  assert.ok(Math.abs(mid.lightSweepY) > 0.5, 'raking light Y should sweep');

  const end = ctrl.update(makeInput({ glazed: true, timeSec: 1.5 + CARP_AWAKENING_DURATION }));
  assert.equal(end.active, false);
  assert.equal(end.cameraDipY, 0);
  assert.equal(end.cameraLookOffsetY, 0);
  assert.equal(end.lightSweepX, 0);
  assert.equal(end.lightSweepY, 0);
  assert.equal(end.lightSweepZ, 0);
  assert.equal(end.lightIntensityBoost, 0);
  assert.equal(end.wagPhase, 0);
  assert.equal(end.shadowVisible, true);
});

test('does not auto-play when loading a saved glazed keepsake or switching figures', () => {
  const ctrl = new CarpAwakeningController();

  const first = ctrl.update(makeInput({ glazed: true, timeSec: 0 }));
  assert.equal(first.active, false);
  assert.equal(first.shadowVisible, true);
  assert.equal(first.cameraDipY, 0);

  // Switch away to lotus then back to a glazed carp
  ctrl.update(makeInput({ figureId: 'lotus', hasCarpForm: false, glazed: true, timeSec: 1 }));
  const reloaded = ctrl.update(makeInput({ figureId: 'carp', hasCarpForm: true, glazed: true, timeSec: 2 }));
  assert.equal(reloaded.active, false);
  assert.equal(reloaded.cameraDipY, 0);
});

test('replay restarts the 6s awakening cleanly when glazed', () => {
  const ctrl = new CarpAwakeningController();
  ctrl.update(makeInput({ glazed: true, timeSec: 0 }));
  ctrl.replay();
  const replayed = ctrl.update(makeInput({ glazed: true, timeSec: 2.0 }));
  assert.equal(replayed.active, true);
  assert.equal(replayed.progress, 0);
});

test('opening wag plays when idle; hand rotation suppresses wag then triggers exactly one delayed wag', () => {
  const ctrl = new CarpAwakeningController();
  ctrl.update(makeInput({ glazed: false, timeSec: 0 }));
  ctrl.update(makeInput({ glazed: true, timeSec: 0.1 }));

  const idleWag = ctrl.update(makeInput({ glazed: true, timeSec: 0.1 + OPENING_WAG_START + 0.18 }));
  assert.ok(Math.abs(idleWag.wagPhase) > 0.1, 'expected opening wag when player is idle');

  // Player begins dragging skewer
  const dragging = ctrl.update(
    makeInput({ glazed: true, pointerDown: true, isOrbiting: true, yaw: 0.55, timeSec: 2.0 }),
  );
  assert.equal(dragging.wagPhase, 0);

  // Player releases at t=2.4; before TAIL_WAG_DELAY no wag yet
  const justStopped = ctrl.update(
    makeInput({ glazed: true, pointerDown: false, isOrbiting: false, yaw: 0.55, timeSec: 2.4 }),
  );
  assert.equal(justStopped.wagPhase, 0);
  const stillWaiting = ctrl.update(
    makeInput({ glazed: true, yaw: 0.55, timeSec: 2.4 + TAIL_WAG_DELAY * 0.5 }),
  );
  assert.equal(stillWaiting.wagPhase, 0);

  // After TAIL_WAG_DELAY, one delayed wag peaks and settles back to 0
  const delayedPeak = ctrl.update(
    makeInput({ glazed: true, yaw: 0.55, timeSec: 2.4 + TAIL_WAG_DELAY + TAIL_WAG_DURATION * 0.25 }),
  );
  assert.ok(Math.abs(delayedPeak.wagPhase) > 0.2, 'expected delayed wag after hand stops');

  const settled = ctrl.update(
    makeInput({ glazed: true, yaw: 0.55, timeSec: 2.4 + TAIL_WAG_DELAY + TAIL_WAG_DURATION + 0.1 }),
  );
  assert.equal(settled.wagPhase, 0);

  // Does not fire a second wag without another interaction
  const later = ctrl.update(makeInput({ glazed: true, yaw: 0.55, timeSec: 4.9 }));
  assert.equal(later.wagPhase, 0);
});

test('two same-colour carp with different tails produce distinct shadow silhouettes without mutating carpForm', () => {
  const shadow = new CarpTailShadow();
  const shortTail: CarpMark = [26, 26, 26, 26];
  const longAsymTail: CarpMark = [68, 58, 34, 42];
  const shortSnapshot: CarpMark = [...shortTail];
  const longSnapshot: CarpMark = [...longAsymTail];

  const ctrl = new CarpAwakeningController();
  const frame = ctrl.update(makeInput({ glazed: true, reducedMotion: true, timeSec: 0 }));

  shadow.syncTail(shortTail);
  shadow.applyFrame(frame, 0.14, -3.0, 4.4);
  const shortLeft = Float32Array.from(shadow.leftMesh.geometry.attributes.position.array);

  shadow.syncTail(longAsymTail);
  shadow.applyFrame(frame, 0.14, -3.0, 4.4);
  const longLeft = Float32Array.from(shadow.leftMesh.geometry.attributes.position.array);

  assert.deepEqual(shortTail, shortSnapshot);
  assert.deepEqual(longAsymTail, longSnapshot);

  let maxDelta = 0;
  for (let i = 0; i < shortLeft.length; i += 1) {
    maxDelta = Math.max(maxDelta, Math.abs(longLeft[i] - shortLeft[i]));
  }
  assert.ok(maxDelta > 0.25, `expected distinct tail silhouettes, got maxDelta=${maxDelta}`);

  // Root vertices stay anchored near collar (x near 0, z near 0)
  assert.ok(Math.abs(longLeft[2]) < 0.02);
  shadow.dispose();
});

test('reducedMotion disables motion offsets and keeps static shadow visible', () => {
  const ctrl = new CarpAwakeningController();
  ctrl.update(makeInput({ glazed: false, reducedMotion: true, timeSec: 0 }));
  const frame = ctrl.update(makeInput({ glazed: true, reducedMotion: true, timeSec: 0.5 }));
  assert.equal(frame.active, false);
  assert.equal(frame.cameraDipY, 0);
  assert.equal(frame.lightSweepX, 0);
  assert.equal(frame.lightSweepY, 0);
  assert.equal(frame.wagPhase, 0);
  assert.equal(frame.shadowVisible, true);
});

test('early exit on phase change, unglaze, toolBlocked, and contextLost resets cleanly', () => {
  const ctrl = new CarpAwakeningController();
  ctrl.update(makeInput({ glazed: false, timeSec: 0 }));
  assert.equal(ctrl.update(makeInput({ glazed: true, timeSec: 0.2 })).active, true);

  assert.equal(ctrl.update(makeInput({ glazed: true, toolBlocked: true, timeSec: 0.5 })).active, false);
  assert.equal(ctrl.update(makeInput({ glazed: true, timeSec: 0.6 })).active, false);

  // Re-trigger then exit via phase change
  ctrl.replay();
  assert.equal(ctrl.update(makeInput({ glazed: true, timeSec: 1.0 })).active, true);
  const leftStyle = ctrl.update(makeInput({ glazed: true, phase: 'serve', timeSec: 1.2 }));
  assert.equal(leftStyle.active, false);
  assert.equal(leftStyle.shadowVisible, false);

  // Re-trigger via unglaze->glaze then contextLost
  ctrl.update(makeInput({ glazed: false, phase: 'style', timeSec: 2.0 }));
  assert.equal(ctrl.update(makeInput({ glazed: true, phase: 'style', timeSec: 2.1 })).active, true);
  const lost = ctrl.update(makeInput({ glazed: true, contextLost: true, timeSec: 2.2 }));
  assert.equal(lost.active, false);
  assert.equal(lost.shadowVisible, false);
});

test('legacy carp without carpForm and other mascots never activate CarpAwakeningController', () => {
  const ctrl = new CarpAwakeningController();
  for (const id of ['lotus', 'dragon', 'buffalo'] as const) {
    ctrl.update(makeInput({ figureId: id, hasCarpForm: false, glazed: false, timeSec: 0 }));
    const f = ctrl.update(makeInput({ figureId: id, hasCarpForm: false, glazed: true, timeSec: 0.5 }));
    assert.equal(f.active, false);
    assert.equal(f.shadowVisible, false);
  }
  ctrl.update(makeInput({ figureId: 'carp', hasCarpForm: false, glazed: false, timeSec: 2 }));
  const legacyCarp = ctrl.update(makeInput({ figureId: 'carp', hasCarpForm: false, glazed: true, timeSec: 2.5 }));
  assert.equal(legacyCarp.active, false);
  assert.equal(legacyCarp.shadowVisible, false);
});

test('reuses frame object and BufferGeometry/BufferAttribute instances across frames', () => {
  const ctrl = new CarpAwakeningController();
  const shadow = new CarpTailShadow();
  const tail: CarpMark = [48, 44, 38, 36];
  shadow.syncTail(tail);

  const geoLeft = shadow.leftMesh.geometry;
  const attrLeft = geoLeft.attributes.position;
  const f1 = ctrl.update(makeInput({ glazed: false, timeSec: 0 }));
  const f2 = ctrl.update(makeInput({ glazed: true, timeSec: 0.1 }));
  shadow.applyFrame(f2, 0.2, -3.0, 4.4, 5.4);
  const f3 = ctrl.update(makeInput({ glazed: true, timeSec: 1.4 }));
  shadow.applyFrame(f3, 0.2, -3.0, 4.4, 5.4);

  assert.equal(f1, f2);
  assert.equal(f2, f3);
  assert.equal(shadow.leftMesh.geometry, geoLeft);
  assert.equal(shadow.leftMesh.geometry.attributes.position, attrLeft);
  shadow.dispose();
});

test('diagonal 45-degree default tail [42,42,42,42] keeps non-zero shadow width and casts opposite keyLight', () => {
  const shadow = new CarpTailShadow();
  const diag: CarpMark = [42, 42, 42, 42];
  const ctrl = new CarpAwakeningController();
  const frame = ctrl.update(makeInput({ glazed: true, reducedMotion: true, timeSec: 0 }));

  shadow.syncTail(diag);
  // Morning keyLight at (-3.0, 5.4, 4.4) -> shadow must shift toward (+X, -Z).
  shadow.applyFrame(frame, 0, -3.0, 4.4, 5.4);
  const arr = shadow.leftMesh.geometry.attributes.position.array as Float32Array;
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < arr.length; i += 3) {
    minX = Math.min(minX, arr[i]);
    maxX = Math.max(maxX, arr[i]);
    minZ = Math.min(minZ, arr[i + 2]);
    maxZ = Math.max(maxZ, arr[i + 2]);
  }
  assert.ok(maxX - minX > 0.25, `collapsed X width: ${maxX - minX}`);
  assert.ok(maxZ - minZ > 0.25, `collapsed Z span: ${maxZ - minZ}`);
  assert.ok(shadow.group.position.x > 0, 'morning shadow root must offset opposite -X keyLight');
  assert.ok(shadow.group.position.z < 0.15, 'morning shadow root must offset opposite +Z keyLight');

  // Golden side light (-4.4, 3.8, 3.6) casts farther sideways than lantern (-2.4, 4.8, 4.6)
  shadow.applyFrame(frame, 0, -4.4, 3.6, 3.8);
  const goldenTipX = (shadow.rightMesh.geometry.attributes.position.array as Float32Array)[(14 * 8) * 3];
  shadow.applyFrame(frame, 0, -2.4, 4.6, 4.8);
  const lanternTipX = (shadow.rightMesh.geometry.attributes.position.array as Float32Array)[(14 * 8) * 3];
  assert.ok(goldenTipX > lanternTipX, `golden (${goldenTipX}) should cast farther +X than lantern (${lanternTipX})`);
  shadow.dispose();
});

test('backward timeSec jitter does not abort awakening; idle settle drift does not suppress delayed wag', () => {
  const ctrl = new CarpAwakeningController();
  ctrl.update(makeInput({ glazed: false, timeSec: 1.0 }));
  assert.equal(ctrl.update(makeInput({ glazed: true, timeSec: 1.5 })).active, true);
  // Slight backward clock jitter stays active
  const jitter = ctrl.update(makeInput({ glazed: true, timeSec: 1.48 }));
  assert.equal(jitter.active, true);

  // Release after drag, followed by gentle idle settle drift (0.006/frame < threshold 0.025)
  ctrl.update(makeInput({ glazed: true, pointerDown: true, isOrbiting: true, yaw: 0.34, timeSec: 2.0 }));
  ctrl.update(makeInput({ glazed: true, pointerDown: false, isOrbiting: false, yaw: 0.334, timeSec: 2.016 }));
  ctrl.update(makeInput({ glazed: true, yaw: 0.328, timeSec: 2.1 }));
  const wag = ctrl.update(makeInput({ glazed: true, yaw: 0.322, timeSec: 2.016 + TAIL_WAG_DELAY + TAIL_WAG_DURATION * 0.25 }));
  assert.ok(Math.abs(wag.wagPhase) > 0.2, 'idle settle drift must not block delayed wag');
});

test('contextLost clears prevGlazed and toolBlocked preserves static shadow', () => {
  const ctrl = new CarpAwakeningController();
  ctrl.update(makeInput({ glazed: false, timeSec: 0 }));
  ctrl.update(makeInput({ glazed: true, contextLost: true, timeSec: 0.5 }));
  // After context restore with glazed still true, must NOT auto-play
  const restored = ctrl.update(makeInput({ glazed: true, contextLost: false, timeSec: 1.0 }));
  assert.equal(restored.active, false);
  assert.equal(restored.shadowVisible, true);

  const blocked = ctrl.update(makeInput({ glazed: true, toolBlocked: true, timeSec: 1.5 }));
  assert.equal(blocked.active, false);
  assert.equal(blocked.shadowVisible, true);
});
