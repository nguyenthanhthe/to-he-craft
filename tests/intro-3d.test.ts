import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  INTRO_DURATION_SEC,
  INTRO_SHOTS,
  sampleIntroBeat,
} from '../src/game/engine/tohe3d/ToHeIntroScene';

test('3D intro timeline covers 4 contiguous acts ending at INTRO_DURATION_SEC', () => {
  assert.equal(INTRO_SHOTS.length, 4);
  assert.equal(INTRO_SHOTS[0].startSec, 0);
  assert.deepEqual(
    INTRO_SHOTS.map((s) => s.id),
    ['village', 'materials', 'dot-eye', 'settle'],
  );
  for (let i = 0; i < INTRO_SHOTS.length; i += 1) {
    const shot = INTRO_SHOTS[i];
    assert.ok(shot.endSec > shot.startSec);
    assert.ok(shot.subtitleVi.trim().length > 0 && shot.subtitleEn.trim().length > 0);
    if (i > 0) assert.equal(shot.startSec, INTRO_SHOTS[i - 1].endSec);
  }
  assert.equal(INTRO_SHOTS[INTRO_SHOTS.length - 1].endSec, INTRO_DURATION_SEC);
});

test('sampleIntroBeat animates eye-dot, spirit burst, blink, and wag cleanly with zero NaN', () => {
  const act1 = sampleIntroBeat(1.0, false);
  assert.equal(act1.shotId, 'village');
  assert.equal(act1.eyeDotProgress, 0);
  assert.equal(act1.spiritBurst, 0);

  const act2 = sampleIntroBeat(4.5, false);
  assert.equal(act2.shotId, 'materials');

  const climax = sampleIntroBeat(7.82, false);
  assert.equal(climax.shotId, 'dot-eye');
  assert.equal(climax.eyeDotProgress, 1);
  assert.ok(climax.spiritBurst > 0.7, `expected bright climax burst, got ${climax.spiritBurst}`);
  assert.ok(climax.carpBlink > 0.9, `expected eye blink peak, got ${climax.carpBlink}`);

  const end = sampleIntroBeat(INTRO_DURATION_SEC + 5, false);
  assert.equal(end.shotId, 'settle');
  assert.equal(end.progress, 1);
  assert.equal(end.spiritBurst, 0);
  assert.equal(end.carpWag, 0);

  for (const t of [-1, 0, 3.0, 6.2, 7.5, 9.2, INTRO_DURATION_SEC, Number.NaN]) {
    const s = sampleIntroBeat(t, false);
    for (const v of [s.progress, s.shotProgress, s.eyeDotProgress, s.spiritBurst, s.carpBlink, s.carpWag]) {
      assert.ok(Number.isFinite(v), `non-finite value at t=${t}`);
    }
  }
});

test('reducedMotion holds static hero settle frame with zero motion', () => {
  const s = sampleIntroBeat(2.5, true);
  assert.equal(s.shotId, 'settle');
  assert.equal(s.spiritBurst, 0);
  assert.equal(s.carpBlink, 0);
  assert.equal(s.carpWag, 0);
});

test('Booth in-engine 3D fly-in intro exposes playIntro, skipIntro, setMaxDpr and respects reduced motion', () => {
  const sceneSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'studio', 'boothScene.ts'), 'utf8');
  assert.ok(sceneSrc.includes('const INTRO_DURATION = 5.5;'));
  assert.ok(sceneSrc.includes('playIntro('));
  assert.ok(sceneSrc.includes('skipIntro()'));
  assert.ok(sceneSrc.includes('setMaxDpr('));
  assert.ok(sceneSrc.includes('isReducedMotion()'));

  const boothSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'studio', 'Booth.tsx'), 'utf8');
  assert.ok(boothSrc.includes('playIntroOnMount'));
  assert.ok(boothSrc.includes('booth-intro-hud'));
  assert.ok(boothSrc.includes('skipIntro'));
});
