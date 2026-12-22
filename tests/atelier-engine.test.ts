import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as THREE from 'three';
import './craft-session.test';
import './studio-entry.test';
import './clay-shader.test';
import './tactile-audio-haptics.test';

import {
  FESTIVAL_ORDERS,
  KNEAD_READY_THRESHOLD,
  RUSH_FEVER_THRESHOLD,
  SCULPT_MIN_ACCURACY,
  SCULPT_TAP_ASSIST_ACCURACY,
  STARTER_MASCOTS,
  createInitialKneadMetrics,
  createSculptChallenge,
  evaluateCraftDelivery,
  evaluateKneadQuality,
  evaluateRushOrder,
  getArtisanRank,
  getTimeOfDayForOrder,
  recordSculptStroke,
} from '@/game/engine/craftLoopEngine';
import {
  collectFigurineSpriteKeys,
  ensureGameSpritesReady,
  preloadSpriteKeys,
} from '@/game/engine/claySpriteRenderer';
import {
  ACCESSORY_SPRITE_BOUNDS,
  ANCHORED_ACCESSORY_IDS,
  MASCOT_ACCESSORY_ANCHORS,
  MASCOT_SILHOUETTES,
  accessoryLocalToBox,
  computeAccessorySocketCanvasPos,
  getAccessoryAnchor,
  type AnchoredAccessoryId,
} from '@/game/engine/accessoryAnchors';
import { foldGain, mapVideoLandmarkToViewfinder } from '@/game/engine/foldMath';
import {
  applyPlasticDoughStamp,
  MAX_PLASTIC_XZ_OFFSET,
  MAX_PLASTIC_Y_BULGE,
  MAX_PLASTIC_Y_DEPRESS,
  MIN_UPPER_VERTEX_Y,
} from '@/game/engine/tohe3d/doughPlasticity';
import {
  MOBILE_VIEWPORT_MAX_WIDTH,
  clampStudioDpr,
  detectWebGLQualityTier,
  resolveWebGLQualityProfile,
} from '@/game/engine/tohe3d/webglQuality';
import {
  computeCombOrientationBasis,
  computeTangentStrokeOffsets,
  resolveBenchCursorClass,
  shouldPerformSurfaceRaycast,
} from '@/game/engine/tohe3d/surfaceCursorMath';

import {
  FOLK_PIGMENTS,
  isDarkClayHex,
  mixPigments,
  type PigmentId,
} from '@/atelier/engine/pigmentRecipes';
import {
  drawStaticBackdrop,
  getFigurineAccessoryBounds,
  getFigurineLayout,
  getRawDoughLayout,
  renderFigurine,
  renderParticles,
  renderPointerTrail,
} from '@/atelier/engine/figurineRenderer';
import {
  FOLK_MELODY_A,
  FOLK_MELODY_B,
  PENTATONIC_HZ,
} from '@/atelier/engine/folkAudio';
import { wrapTextByWidth } from '@/atelier/engine/postcardExporter';
import {
  buildCarvedGrooves3D,
  computeClayBodyScale,
  computeScaledAccessoryOffset,
  computeScaledAnchorPosition,
  computeScaledSocketRingPosition,
  getCarveableClayMeshes,
  type MascotSockets,
} from '@/game/engine/tohe3d/accessories3d';
import { createClayMaterials } from '@/game/engine/tohe3d/clayMaterials';
import { buildMascot3D } from '@/game/engine/tohe3d/mascots3d';
import {
  ACCESSORY_IDS,
  FACE_IDS,
  FOLK_BASE_IDS,
  MAX_DNA_BYTES,
  MAX_GROOVE_PITCH,
  createDefaultDna,
  decodeGroovePitch,
  decodeGrooveYaw,
  encodeGroovePitch,
  encodeGrooveYaw,
  mulberry32,
  normalizeGrooveStroke,
  parseFigurineDna,
  serializeFigurineDna,
  validateStrictDnaPayload,
  type AccessoryId,
  type GrooveStroke,
} from '@/atelier/engine/figurineDna';
import {
  CLAY_NODE_COUNT,
  PARTICLE_POOL_SIZE,
  TRAIL_POINT_COUNT,
  applyAutoKneadBurst,
  applyPointerImpulse,
  createClaySim,
  isClaySimActive,
  pushPointerTrail,
  resetClaySim,
  spawnCelebrationBurst,
  stepClaySim,
  triggerClaySnapPop,
} from '@/atelier/engine/clayPhysics';

const HEX_RE = /^#[0-9A-Fa-f]{6}$/;


test('test_pigment_mixing_recipes', () => {
  assert.equal(FOLK_PIGMENTS.length, 5);

  const gacHoe = mixPigments('gac', 'hoe');
  const hoeGac = mixPigments('hoe', 'gac');
  assert.equal(gacHoe.hex.toUpperCase(), '#F97316');
  assert.deepEqual(hoeGac, gacHoe);

  assert.equal(mixPigments('gac', 'rice').hex.toUpperCase(), '#F472B6');
  assert.equal(mixPigments('cham', 'hoe').hex.toUpperCase(), '#65A30D');
  assert.equal(mixPigments('gac', 'cham').hex.toUpperCase(), '#7C3AED');
  assert.equal(mixPigments('gac', 'gac').hex.toUpperCase(), '#E11D48');

  const ids: PigmentId[] = ['rice', 'gac', 'hoe', 'cham', 'nhonoi'];
  for (const pig of FOLK_PIGMENTS) {
    assert.ok(pig.shortVi.length >= 3 && pig.shortVi !== 'Nồi', `bad shortVi: ${pig.shortVi}`);
    assert.ok(
      pig.shortEn.length >= 3 && !['Hoe', 'Fruit', 'Leaf'].includes(pig.shortEn),
      `bad shortEn: ${pig.shortEn}`,
    );
  }
  assert.equal(isDarkClayHex('#1E293B'), true);
  assert.equal(isDarkClayHex('#9F1239'), true);
  assert.equal(isDarkClayHex('#F8F4EA'), false);
  assert.equal(isDarkClayHex('#F97316'), false);

  for (const a of ids) {
    for (const b of ids) {
      const res = mixPigments(a, b);
      assert.match(res.hex, HEX_RE, `base hex for ${a}+${b}`);
      assert.match(res.highlightHex, HEX_RE, `highlight hex for ${a}+${b}`);
      assert.match(res.shadowHex, HEX_RE, `shadow hex for ${a}+${b}`);
      assert.ok(res.nameVi.length > 0);
      assert.ok(res.nameEn.length > 0);
      assert.ok(res.recipeKey.length > 0);
    }
  }
});

test('test_dna_roundtrip_size_and_fallback', () => {
  const maxGrooves: GrooveStroke[] = [
    [12, 34, 240, 210],
    [25, 45, 220, 190],
    [35, 55, 200, 175],
    [45, 65, 185, 160],
    [55, 75, 170, 145],
    [100, 110, 255, 255],
  ];
  const full = createDefaultDna({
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
  });

  const serialized = serializeFigurineDna(full);
  const byteLen = Buffer.byteLength(serialized, 'utf8');
  assert.ok(
    byteLen <= MAX_DNA_BYTES,
    `Serialized max DNA must be <= ${MAX_DNA_BYTES}B, got ${byteLen}B`,
  );

  const parsed = parseFigurineDna(JSON.parse(serialized));
  assert.deepEqual(parsed, full);

  // Malformed / future version / invalid enums / extra string must degrade safely
  const fallback = parseFigurineDna({
    v: 99,
    baseId: 'invalid-base',
    p1: 'evil',
    p2: 123,
    extra: 'hacked-text',
    grooves: [[999, -5, 'bad', 10]],
  });
  assert.equal(fallback.v, 1);
  assert.equal(fallback.baseId, 'carp');
  assert.equal(fallback.p1, 'gac');

  // Strict payload validation rejects unknown keys, future versions, free text, and >400B
  assert.equal(validateStrictDnaPayload({ ...full, nickname: 'vandal' }).ok, false);
  assert.equal(validateStrictDnaPayload({ ...full, v: 99 }).ok, false);
  assert.equal(validateStrictDnaPayload({ ...full, grooves: [...maxGrooves, [1, 2, 3, 4]] }).ok, false);
  assert.equal(validateStrictDnaPayload({ ...full, grooves: [[0, 0, 300, 10]] }).ok, false);
  assert.equal(validateStrictDnaPayload('x'.repeat(MAX_DNA_BYTES + 10)).ok, false);
  assert.equal(validateStrictDnaPayload(full).ok, true);

  // Groove stroke quantization clamps safely to 0..255 ints
  assert.deepEqual(normalizeGrooveStroke(-0.4, 0.5, 1.8, 0.251), [0, 128, 255, 64]);
});

test('test_mulberry32_determinism', () => {
  const a = mulberry32(20260831);
  const b = mulberry32(20260831);
  const c = mulberry32(123456);
  const seqA = Array.from({ length: 8 }, () => a());
  const seqB = Array.from({ length: 8 }, () => b());
  const seqC = Array.from({ length: 8 }, () => c());
  assert.deepEqual(seqA, seqB);
  assert.notDeepEqual(seqA, seqC);
  for (const val of seqA) {
    assert.ok(val >= 0 && val < 1);
  }
});

test('test_clay_physics_dt_clamp_and_autoknead', () => {
  const sim = createClaySim();
  assert.equal(sim.nodes.length, CLAY_NODE_COUNT);
  assert.equal(sim.particles.length, PARTICLE_POOL_SIZE);

  // Zero-velocity tap & massive tab-wakeup dt spike must remain finite & positive
  applyPointerImpulse(sim, 0, 0, 0, 0);
  stepClaySim(sim, 2.5);
  for (const node of sim.nodes) {
    assert.ok(Number.isFinite(node.radius) && node.radius > 0.2, `invalid node radius ${node.radius}`);
    assert.ok(Number.isFinite(node.radialVel), `invalid radialVel ${node.radialVel}`);
  }
  assert.ok(Number.isFinite(sim.swirlAngle));
  assert.ok(Number.isFinite(sim.kneadProgress));

  // 6 Auto-Knead bursts + simulation steps converge kneadProgress to 1.0
  for (let i = 0; i < 6; i += 1) {
    applyAutoKneadBurst(sim);
    for (let f = 0; f < 10; f += 1) {
      stepClaySim(sim, 0.016);
    }
  }
  assert.equal(sim.kneadProgress, 1);

  // Particle burst reuses fixed pool without reallocating length
  spawnCelebrationBurst(sim, '#E11D48', '#EAB308');
  assert.equal(sim.particles.length, PARTICLE_POOL_SIZE);
  const activeCount = sim.particles.filter((p) => p.life > 0).length;
  assert.ok(activeCount >= 12);
});


test('test_postcard_text_wrapping_cjk_and_layout_whistle', () => {
  // Constant-width glyph meter (10px per char) for deterministic pure-unit testing
  const monoMeasure = (s: string) => Array.from(s).length * 10;

  // English multi-line must keep ALL words that fit on line 2 (never drop words after line-2's first word!)
  const enLines = wrapTextByWidth('One two three four five six', 120, 2, monoMeasure);
  assert.equal(enLines.length, 2);
  assert.equal(enLines[0], 'One two');
  assert.equal(enLines[1], 'three four…');

  // Exact fit across 2 lines must NOT add ellipsis or drop trailing words
  const exactFit = wrapTextByWidth('Here you go, Liam! Enjoy!', 150, 2, monoMeasure);
  assert.deepEqual(exactFit, ['Here you go,', 'Liam! Enjoy!']);

  // Spaceless Chinese/Japanese text must wrap cleanly within maxWidth instead of overflowing line 1
  const cjk = '陈老师，请您收下这条春龙，祝您身体健康！';
  const cjkLines = wrapTextByWidth(cjk, 120, 2, monoMeasure);
  assert.equal(cjkLines.length, 2);
  assert.ok(monoMeasure(cjkLines[0]) <= 120);
  assert.ok(monoMeasure(cjkLines[1]) <= 120);
  assert.ok(cjkLines[1].length >= 5);

  // Shared figurine layout keeps crimson whistle strictly below carp tail and inside bamboo shaft
  const layout = getFigurineLayout({ x: 0, y: 0, w: 600, h: 520 });
  const carpTailBottom = layout.bodyCy + layout.unit * 0.6;
  assert.ok(layout.whistleY - layout.unit * 0.082 > carpTailBottom, 'whistle must sit visibly below carp tail');
  assert.ok(layout.whistleY < layout.stickBottomY, 'whistle must stay above stick base');
});

test('test_snappop_pointer_trail_and_celebration_physics_stability', () => {
  const sim = createClaySim();
  assert.equal(sim.trail.length, TRAIL_POINT_COUNT);
  assert.equal(TRAIL_POINT_COUNT, 16);

  // 1. Pre-allocated 16-point trail mutates in place (zero GC allocations) & ignores NaN safely
  const firstTrailRef = sim.trail[0];
  pushPointerTrail(sim, Number.NaN, 0.5, '#E11D48');
  assert.equal(sim.trail[0].life, 0);

  for (let i = 0; i < 24; i += 1) {
    pushPointerTrail(sim, (i - 2) / 20, 1.5 - i / 18, '#F59E0B', 6.5, 0.32);
  }
  assert.equal(sim.trail.length, TRAIL_POINT_COUNT);
  assert.equal(sim.trail[0], firstTrailRef, 'trail buffer must reuse pre-allocated objects');
  for (const pt of sim.trail) {
    assert.ok(pt.x >= 0 && pt.x <= 1, `trail x out of 0..1: ${pt.x}`);
    assert.ok(pt.y >= 0 && pt.y <= 1, `trail y out of 0..1: ${pt.y}`);
    assert.ok(Number.isFinite(pt.life) && pt.life > 0);
  }
  assert.equal(isClaySimActive(sim), true);

  // 2. Elastic snapPop impulse stability under extreme inputs & dt spike
  triggerClaySnapPop(sim, 999);
  triggerClaySnapPop(sim, Number.NaN);
  assert.equal(isClaySimActive(sim), true);

  for (let i = 0; i < 160; i += 1) {
    stepClaySim(sim, i === 0 ? 2.5 : 0.016);
    assert.ok(
      Number.isFinite(sim.snapScale) && sim.snapScale >= -0.32 && sim.snapScale <= 0.35,
      `snapScale out of safe bounds: ${sim.snapScale}`,
    );
    assert.ok(Number.isFinite(sim.snapVel), `snapVel non-finite: ${sim.snapVel}`);
  }
  assert.equal(isClaySimActive(sim), false, 'snapPop & pointer trail must settle back to idle');

  // 3. Step 4 celebration burst populates petals, golden ribbons, sparkles & rising whistle notes
  spawnCelebrationBurst(sim, '#E11D48', '#EAB308');
  assert.equal(sim.particles.length, PARTICLE_POOL_SIZE);
  const activeKinds = new Set(sim.particles.filter((p) => p.life > 0).map((p) => p.kind));
  assert.ok(activeKinds.has('petal'), 'celebration must include lotus petals');
  assert.ok(activeKinds.has('ribbon'), 'celebration must include golden ribbons');
  assert.ok(activeKinds.has('sparkle'), 'celebration must include sparkles');
  assert.ok(activeKinds.has('note'), 'celebration must include rising whistle musical notes');

  const risingNotes = sim.particles.filter((p) => p.life > 0 && p.kind === 'note');
  assert.ok(risingNotes.length >= 4);
  for (const note of risingNotes) {
    assert.ok(note.vy < 0, `musical notes must float upward (vy=${note.vy})`);
    assert.ok(note.y >= 0.74 && note.y <= 0.86, `musical notes must originate near whistleY (y=${note.y})`);
    assert.ok(Math.abs(note.x) >= 0.2, `musical notes must flank whistle cleanly outside belly center (x=${note.x})`);
  }

  for (let i = 0; i < 140; i += 1) {
    stepClaySim(sim, 0.016);
  }
  for (const p of sim.particles) {
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.rotation));
  }

  resetClaySim(sim);
  assert.equal(sim.snapScale, 0);
  assert.equal(sim.snapVel, 0);
  assert.equal(isClaySimActive(sim), false);
});

test('test_all_36_base_accessory_bounds_render_and_folk_melody_indices', () => {
  const culturalAccessories: AccessoryId[] = ACCESSORY_IDS.filter((id) => id !== 'none');
  assert.equal(FOLK_BASE_IDS.length, 10);
  assert.equal(culturalAccessories.length, 6);

  const rects = [
    { x: 0, y: 0, w: 320, h: 320 },
    { x: 0, y: 0, w: 360, h: 280 },
    { x: 0, y: 0, w: 760, h: 700 },
  ];

  // Spy Canvas2D context that throws immediately if any numeric drawing coord is NaN/Infinity
  const createFiniteSpyCtx = () => {
    const assertNums = (fn: string, args: unknown[]) => {
      for (const a of args) {
        if (typeof a === 'number' && !Number.isFinite(a)) {
          throw new Error(`Non-finite numeric arg in ctx.${fn}: ${a}`);
        }
      }
    };
    const grad = { addColorStop: () => {} };
    const spy = new Proxy(
      {
        fillStyle: '',
        strokeStyle: '',
        lineWidth: 1,
        lineCap: 'butt',
        lineJoin: 'miter',
        globalAlpha: 1,
        createLinearGradient: (...args: unknown[]) => {
          assertNums('createLinearGradient', args);
          return grad;
        },
        createRadialGradient: (...args: unknown[]) => {
          assertNums('createRadialGradient', args);
          return grad;
        },
      } as Record<string, unknown>,
      {
        get(target, prop: string) {
          if (prop in target) return target[prop];
          return (...args: unknown[]) => assertNums(prop, args);
        },
      },
    );
    return spy as unknown as CanvasRenderingContext2D;
  };

  const spyCtx = createFiniteSpyCtx();
  const sim = createClaySim();
  pushPointerTrail(sim, 0.4, 0.5, '#EAB308', 6);
  spawnCelebrationBurst(sim, '#E11D48', '#EAB308');

  let comboCount = 0;
  for (const baseId of FOLK_BASE_IDS) {
    for (const accId of culturalAccessories) {
      comboCount += 1;
      for (const rect of rects) {
        const b = getFigurineAccessoryBounds(baseId, accId, rect);
        assert.ok(
          Number.isFinite(b.minX) &&
            Number.isFinite(b.maxX) &&
            Number.isFinite(b.minY) &&
            Number.isFinite(b.maxY),
          `Non-finite bounds for ${baseId}+${accId}`,
        );
        assert.ok(b.maxX > b.minX && b.maxY > b.minY, `Degenerate bounds for ${baseId}+${accId}`);
        assert.ok(
          b.minX >= rect.x && b.maxX <= rect.x + rect.w,
          `Horizontal clipping for ${baseId}+${accId} on ${rect.w}x${rect.h}: [${b.minX.toFixed(1)}, ${b.maxX.toFixed(1)}]`,
        );
        assert.ok(
          b.minY >= rect.y && b.maxY <= rect.y + rect.h,
          `Vertical clipping for ${baseId}+${accId} on ${rect.w}x${rect.h}: [${b.minY.toFixed(1)}, ${b.maxY.toFixed(1)}]`,
        );
      }

      // Full render pass with snapPop + whistlePulse + particles + trail must produce 0 NaNs
      const dna = createDefaultDna({
        baseId,
        accId,
        mix: 100,
        grooves: [[64, 140, 190, 180]],
      });
      renderFigurine(spyCtx, dna, rects[0], {
        timeSec: 0.75,
        bounce: 0.4,
        wobble: 0.25,
        whistlePulse: 0.7,
        snapPop: 0.14,
      });
    }
  }
  assert.equal(comboCount, 60);

  // Workbench backdrop with corner ceramic pigment dishes + pointer trail + celebration particles
  drawStaticBackdrop(spyCtx, 760, 700, 'workbench');
  renderPointerTrail(spyCtx, sim, 760, 700);
  renderParticles(spyCtx, sim, 380, 310, 210);

  // Verify two-phrase Northern pentatonic folk loop indices stay strictly inside PENTATONIC_HZ
  for (const idx of [...FOLK_MELODY_A, ...FOLK_MELODY_B]) {
    assert.ok(
      idx === -1 || (idx >= 0 && idx < PENTATONIC_HZ.length),
      `Invalid pentatonic melody index: ${idx}`,
    );
  }
});

test('test_fold_gain_viewfinder_projection_and_raw_dough_layout', () => {
  const sweepPath = (samples: number) => {
    let total = 0;
    for (let i = 0; i < samples; i += 1) {
      const a0 = (2 * Math.PI * i) / samples;
      const a1 = (2 * Math.PI * (i + 1)) / samples;
      total += foldGain(Math.cos(a0) * 0.6, Math.sin(a0) * 0.6, Math.cos(a1) * 0.6, Math.sin(a1) * 0.6);
    }
    return total;
  };
  assert.ok(Math.abs(sweepPath(30) - sweepPath(120)) < 0.03, 'foldGain must be sample-rate invariant');
  assert.ok(sweepPath(60) > 0.2 && sweepPath(60) < 0.8);
  assert.equal(foldGain(1.5, 1.5, 2, 2), 0);
  assert.equal(foldGain(0.2, 0.2, 0.2, 0.2), 0);
  assert.equal(foldGain(Number.NaN, 0, 1, 1), 0);

  const unmirrored = mapVideoLandmarkToViewfinder(0.6, 0.5, 1920, 1080, 400, 500, false);
  assert.ok(Math.abs(unmirrored.x - 0.7222) < 0.01, `Expected ~0.7222, got ${unmirrored.x}`);
  assert.ok(Math.abs(unmirrored.y - 0.5) < 0.01);
  const mirrored = mapVideoLandmarkToViewfinder(0.6, 0.5, 1920, 1080, 400, 500, true);
  assert.ok(Math.abs(mirrored.x - (1 - 0.7222)) < 0.01);

  const raw = getRawDoughLayout({ x: 0, y: 0, w: 720, h: 680 });
  assert.ok(raw.stickCx > raw.doughCx + raw.doughR * 0.6, 'skewer sits beside raw dough mound');
  const distDoughToWhistle = Math.hypot(raw.whistleX - raw.doughCx, raw.whistleY - raw.doughCy);
  assert.ok(distDoughToWhistle > raw.doughR * 0.85, 'whistle tap hitbox stays distinct from dough center');
});

test('test_guard_zero_legacy_village_name_repo_wide', () => {
  // Guard: the legacy village name must never return to shipped code, assets, or build scripts
  // (all 7 scripts: Latin with/without diacritics, JP katakana, KR hangul, CN simplified/traditional, RU cyrillic).
  const bannedRe =
    /xu[aâầấẩẫậ]n[\s_-]*la|xuanla|スアンラ|쑤언라|春罗|春羅|Суан\s*Ла|Суанла|ph[uúùủũụ][\s_-]*xuy[eêềếểễệ]n|phu\s*xuyen/iu;
  const textExt = new Set([
    '.ts', '.tsx', '.js', '.mjs', '.cjs', '.jsx', '.py', '.json', '.css', '.md', '.html', '.svg', '.txt',
  ]);
  const skipDirs = new Set(['node_modules', '__pycache__', '.next', 'out']);
  const offenders: string[] = [];

  const scanFile = (full: string) => {
    const rel = path.relative(process.cwd(), full).replace(/\\/g, '/');
    if (bannedRe.test(path.basename(full))) offenders.push(`${rel} (filename)`);
    if (!textExt.has(path.extname(full).toLowerCase())) return;
    const lines = fs.readFileSync(full, 'utf8').split(/\r?\n/);
    lines.forEach((line, idx) => {
      if (bannedRe.test(line)) offenders.push(`${rel}:${idx + 1}`);
    });
  };

  const walk = (dir: string) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (bannedRe.test(entry.name)) {
          offenders.push(`${path.relative(process.cwd(), full).replace(/\\/g, '/')}/ (dirname)`);
        }
        if (!skipDirs.has(entry.name)) walk(full);
      } else if (entry.isFile()) {
        scanFile(full);
      }
    }
  };

  walk(path.join(process.cwd(), 'src'));
  walk(path.join(process.cwd(), 'scripts'));
  const manifestPath = path.join(process.cwd(), 'public', 'audio', 'manifest.json');
  assert.ok(fs.existsSync(manifestPath), 'public/audio/manifest.json must exist');
  scanFile(manifestPath);
  // Audio assets on disk must use the neutral BGM name too
  for (const entry of fs.readdirSync(path.join(process.cwd(), 'public', 'audio'), { recursive: true }) as string[]) {
    if (bannedRe.test(path.basename(String(entry)))) offenders.push(`public/audio/${String(entry).replace(/\\/g, '/')} (filename)`);
  }

  assert.deepEqual(offenders, [], `Legacy village name found in:\n  ${offenders.join('\n  ')}`);
});

test('test_craft_loop_engine_progression_and_scoring', () => {
  // 1. Kneading smoothness quality & ready threshold
  const initMetrics = createInitialKneadMetrics();
  assert.equal(evaluateKneadQuality(initMetrics, KNEAD_READY_THRESHOLD - 1).readyToSculpt, false);
  const autoRes = evaluateKneadQuality({ ...initMetrics, usedAutoAssist: true }, 100);
  assert.equal(autoRes.readyToSculpt, true);
  assert.equal(autoRes.quality, 'good');
  assert.equal(autoRes.bonusCoins, 0);
  const silkyRes = evaluateKneadQuality(
    { totalArc: 0.6, smoothArc: 0.45, reversals: 1, usedAutoAssist: false },
    KNEAD_READY_THRESHOLD,
  );
  assert.equal(silkyRes.readyToSculpt, true);
  assert.equal(silkyRes.quality, 'silky');
  assert.equal(silkyRes.bonusCoins, 10);
  const masterRes = evaluateKneadQuality(
    { totalArc: 1.0, smoothArc: 0.94, reversals: 1, usedAutoAssist: false },
    100,
  );
  assert.equal(masterRes.quality, 'master');
  assert.equal(masterRes.bonusCoins, 20);

  // 2. 2-step sculpt challenge + minimum accuracy guard + tap-assist
  const ch0 = createSculptChallenge('carp');
  const rejected = recordSculptStroke(ch0, SCULPT_MIN_ACCURACY - 0.1);
  assert.equal(rejected.stepJustCompleted, false);
  assert.equal(rejected.next.stepIndex, 0);
  const s1 = recordSculptStroke(ch0, SCULPT_TAP_ASSIST_ACCURACY);
  assert.equal(s1.stepJustCompleted, true);
  assert.equal(s1.finishedNow, false);
  assert.equal(s1.next.stepIndex, 1);
  const s2 = recordSculptStroke(s1.next, SCULPT_TAP_ASSIST_ACCURACY);
  assert.equal(s2.finishedNow, true);
  assert.equal(s2.next.completed, true);
  assert.equal(s2.next.quality, 'great');
  assert.equal(s2.bonusCoins, 10);
  // Masterpiece threshold (>= 0.85 avg)
  const m1 = recordSculptStroke(createSculptChallenge('dragon'), 0.92);
  const m2 = recordSculptStroke(m1.next, 0.9);
  assert.equal(m2.next.quality, 'masterpiece');
  assert.equal(m2.bonusCoins, 20);

  // 3. evaluateCraftDelivery: register mismatch vs 3-star delivery with coins & unlocks
  const order0 = FESTIVAL_ORDERS[0];
  const perfectDna = createDefaultDna({
    baseId: order0.targetBase,
    p1: order0.targetP1,
    p2: order0.targetP2,
    accId: order0.targetAcc,
    mix: 100,
    grooves: [[80, 90, 140, 120]],
  });
  const wrongReg = evaluateCraftDelivery({
    order: order0,
    dna: perfectDna,
    pickedTier: 'blunt',
    kneadQuality: 'master',
    sculptQuality: 'masterpiece',
    voiceBadge: true,
    currentStreak: 2,
    completedOrderCount: 0,
    currentCoins: 0,
    elapsedSec: 18,
    existingUnlockedMascots: STARTER_MASCOTS,
  });
  assert.equal(wrongReg.registerMatched, false);
  assert.equal(wrongReg.totalCoinsEarned, 0);
  assert.equal(wrongReg.nextStreak, 0);

  const win = evaluateCraftDelivery({
    order: order0,
    dna: perfectDna,
    pickedTier: order0.targetTier,
    kneadQuality: 'master',
    sculptQuality: 'masterpiece',
    voiceBadge: true,
    currentStreak: 1,
    completedOrderCount: 0,
    currentCoins: 0,
    elapsedSec: 20,
    existingUnlockedMascots: STARTER_MASCOTS,
  });
  assert.equal(win.registerMatched, true);
  assert.equal(win.stars, 3);
  assert.equal(win.carveBonus, 10);
  assert.equal(win.kneadBonusCoins, 20);
  assert.equal(win.sculptBonusCoins, 20);
  assert.equal(win.voiceBonusCoins, 15);
  assert.equal(win.speedTipCoins, 15);
  assert.equal(win.nextStreak, 2);
  assert.ok(win.totalCoinsEarned >= 120, `expected >=120 coins, got ${win.totalCoinsEarned}`);
  assert.equal(win.rankedUp, true);
  assert.equal(win.newRank, 'crafter');
  assert.ok(win.newlyUnlockedMascots.includes('phoenix'), '1st order unlocks phoenix');

  // 4. evaluateRushOrder: combo, Fever threshold & time bonus
  const rushMiss = evaluateRushOrder({
    order: order0,
    dna: createDefaultDna({ baseId: 'lotus', p1: 'cham', p2: 'rice', accId: 'beret' }),
    combo: 2,
  });
  assert.equal(rushMiss.nextCombo, 0);
  assert.equal(rushMiss.feverActive, false);
  assert.equal(rushMiss.timeBonusSec, 0);

  const rushNormal = evaluateRushOrder({ order: order0, dna: perfectDna, combo: 0 });
  assert.equal(rushNormal.perfect, true);
  assert.equal(rushNormal.nextCombo, 1);
  assert.equal(rushNormal.feverActive, false);
  assert.equal(rushNormal.timeBonusSec, 4);

  const rushFever = evaluateRushOrder({
    order: order0,
    dna: perfectDna,
    combo: RUSH_FEVER_THRESHOLD - 1,
  });
  assert.equal(rushFever.nextCombo, RUSH_FEVER_THRESHOLD);
  assert.equal(rushFever.feverActive, true);
  assert.equal(rushFever.timeBonusSec, 5);
  assert.ok(rushFever.points > rushNormal.points);

  // 5. Time of day schedule & artisan rank ladder
  assert.equal(FESTIVAL_ORDERS.length, 12);
  assert.equal(getTimeOfDayForOrder(0), 'morning');
  assert.equal(getTimeOfDayForOrder(4), 'golden');
  assert.equal(getTimeOfDayForOrder(8), 'lantern');
  assert.equal(getTimeOfDayForOrder(0, 'lantern'), 'lantern');
  assert.equal(getArtisanRank(0), 'apprentice');
  assert.equal(getArtisanRank(120), 'crafter');
  assert.equal(getArtisanRank(300), 'artisan');
  assert.equal(getArtisanRank(600), 'grandmaster');
});

test('test_mascot_accessory_anchors_60_grid_and_hat_invariants', () => {
  assert.equal(FOLK_BASE_IDS.length, 10);
  assert.equal(ANCHORED_ACCESSORY_IDS.length, 6);
  const hatIds: readonly AnchoredAccessoryId[] = ['nonla', 'beret', 'hanbok', 'ushanka'];
  let totalChecked = 0;

  for (const baseId of FOLK_BASE_IDS) {
    const sil = MASCOT_SILHOUETTES[baseId];
    assert.ok(sil, `missing silhouette for ${baseId}`);
    assert.equal(getAccessoryAnchor(baseId, 'none'), null);

    for (const accId of ANCHORED_ACCESSORY_IDS) {
      const spec = MASCOT_ACCESSORY_ANCHORS[baseId]?.[accId];
      assert.ok(spec, `missing anchor for ${baseId}/${accId}`);
      assert.strictEqual(getAccessoryAnchor(baseId, accId), spec);
      for (const n of [spec.x, spec.y, spec.scale, spec.rotation, spec.pivotX, spec.pivotY, spec.shadow, spec.glow]) {
        assert.ok(Number.isFinite(n), `non-finite value in ${baseId}/${accId}`);
      }
      assert.ok(spec.scale > 0 && spec.scale < 1, `unexpected scale ${spec.scale} for ${baseId}/${accId}`);
      assert.equal(spec.layer, accId === 'sensu' ? 'behind' : 'front');

      const socket = computeAccessorySocketCanvasPos(
        { x: 0, y: 0, w: 400, h: 400 },
        baseId,
        accId,
        { accId, squash: 0 },
      );
      assert.ok(socket && Number.isFinite(socket.x) && Number.isFinite(socket.y) && socket.snapRadius >= 30);

      if (hatIds.includes(accId)) {
        // Dual hat invariants:
        // (1) Worn snugly ON skull (rim sits below skullTop with positive overlap, no floating air gap)
        const skullOverlap = spec.y - sil.skullTop;
        assert.ok(
          skullOverlap >= 0.015,
          `${baseId}/${accId} hat floats above skull (overlap=${skullOverlap.toFixed(4)})`,
        );
        // (2) Crown extends above the skull and front rim stays cleanly above eyes
        const sb = ACCESSORY_SPRITE_BOUNDS[accId];
        const hatTop = accessoryLocalToBox(spec, 0.5, sb.minY).y;
        assert.ok(hatTop < sil.skullTop, `${baseId}/${accId} hat top must rise above skullTop`);
        const eyeClearance = sil.eyeY - spec.y;
        assert.ok(
          eyeClearance >= 0.03,
          `${baseId}/${accId} hat rim crowds eyes (eyeClearance=${eyeClearance.toFixed(4)})`,
        );
      }
      totalChecked += 1;
    }
  }
  assert.equal(totalChecked, 60);
});

test('test_harden_out_secret_scan_and_no_obfuscation', () => {
  const repoRoot = process.cwd();
  const hardenScript = path.join(repoRoot, 'scripts', 'harden-out.mjs');
  const pkg = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8')) as {
    scripts?: Record<string, string>;
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };

  assert.equal(pkg.dependencies?.['javascript-obfuscator'], undefined);
  assert.equal(pkg.devDependencies?.['javascript-obfuscator'], undefined);
  assert.equal(pkg.scripts?.build, 'next build && node scripts/harden-out.mjs');
  assert.equal(pkg.scripts?.['build:plain'], 'next build');

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'tohe-harden-test-'));
  try {
    const chunksDir = path.join(tmpRoot, 'out', '_next', 'static', 'chunks');
    fs.mkdirSync(chunksDir, { recursive: true });
    const cleanFile = path.join(chunksDir, 'clean-chunk.js');
    const cleanSource = 'export const greeting = "Xin chao To He";\n';
    fs.writeFileSync(cleanFile, cleanSource, 'utf8');

    const cleanRun = spawnSync(process.execPath, [hardenScript], {
      cwd: tmpRoot,
      encoding: 'utf8',
    });
    assert.equal(cleanRun.status, 0, `Expected clean harden-out to pass, stderr: ${cleanRun.stderr}`);
    assert.match(cleanRun.stdout, /scanned 1 JS files/i);
    assert.match(cleanRun.stdout, /secret scan clean/i);
    assert.doesNotMatch(cleanRun.stdout, /obfuscated/i);
    assert.equal(
      fs.readFileSync(cleanFile, 'utf8'),
      cleanSource,
      'harden-out must not rewrite or obfuscate JS chunks',
    );

    const leakFile = path.join(chunksDir, 'leak-chunk.js');
    const syntheticKey = ['AIza', 'SyDummyTestKey0123456789abcd'].join('');
    fs.writeFileSync(leakFile, `export const key = "${syntheticKey}";\n`, 'utf8');

    const leakRun = spawnSync(process.execPath, [hardenScript], {
      cwd: tmpRoot,
      encoding: 'utf8',
    });
    assert.notEqual(leakRun.status, 0, 'Expected harden-out to fail when a secret is present');
    assert.match(leakRun.stderr, /SECRET VALUE FOUND/i);
    assert.match(leakRun.stderr, /leak-chunk\.js/);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});


test('test_stage_sprite_key_collection_and_scoped_preload', () => {
  const carpNonla = createDefaultDna({ baseId: 'carp', accId: 'nonla' });
  const carpPlain = createDefaultDna({ baseId: 'carp', accId: 'none' });
  const dragonNonla = createDefaultDna({ baseId: 'dragon', accId: 'nonla' });
  const lotusLantern = createDefaultDna({ baseId: 'lotus', accId: 'lantern' });

  // Single DNA with accessory resolves mascot + accessory only (no workbench or raw-dough)
  assert.deepEqual(collectFigurineSpriteKeys(carpNonla), ['carp', 'acc-nonla']);
  assert.deepEqual(collectFigurineSpriteKeys(carpPlain), ['carp']);

  // Multiple DNAs deduplicate repeated mascot & accessory keys and exclude workbench / raw-dough
  const multiKeys = collectFigurineSpriteKeys([carpNonla, carpPlain, dragonNonla, lotusLantern]);
  assert.deepEqual(multiKeys, ['carp', 'acc-nonla', 'dragon', 'lotus', 'acc-lantern']);
  assert.equal(multiKeys.includes('workbench'), false);
  assert.equal(multiKeys.includes('raw-dough'), false);
  assert.deepEqual(collectFigurineSpriteKeys([]), []);

  // Key-scoped preload creates only requested images, skips loaded ones, and notifies on in-flight load
  class MockImage {
    src = '';
    decoding = '';
    complete = false;
    naturalWidth = 0;
    private listeners = new Map<string, Array<{ fn: () => void; once: boolean }>>();

    addEventListener(type: string, fn: () => void, opts?: { once?: boolean }) {
      const list = this.listeners.get(type) ?? [];
      list.push({ fn, once: Boolean(opts?.once) });
      this.listeners.set(type, list);
    }

    emitLoad() {
      this.complete = true;
      this.naturalWidth = 512;
      const list = this.listeners.get('load') ?? [];
      this.listeners.set(
        'load',
        list.filter((entry) => !entry.once),
      );
      for (const entry of list) {
        entry.fn();
      }
    }
  }

  const created: MockImage[] = [];
  const TrackingImage = class extends MockImage {
    constructor() {
      super();
      created.push(this);
    }
  };

  const g = globalThis as unknown as { window?: unknown; Image?: unknown };
  const prevWindow = g.window;
  const prevImage = g.Image;
  g.window = {};
  g.Image = TrackingImage;

  try {
    let firstCallbackCount = 0;
    let secondCallbackCount = 0;

    preloadSpriteKeys(['carp', 'acc-nonla', 'carp'], () => {
      firstCallbackCount += 1;
    });

    assert.deepEqual(
      created.map((img) => img.src),
      ['/game-art/clay-carp.webp', '/game-art/acc-nonla.webp'],
    );
    assert.equal(
      created.some((img) => img.src.includes('stall-workbench.webp')),
      false,
    );

    // Second caller requesting an already in-flight image must NOT create a duplicate Image
    // and must receive a one-time load callback when the in-flight image resolves
    preloadSpriteKeys(['carp'], () => {
      secondCallbackCount += 1;
    });
    assert.equal(created.length, 2);

    created[0].emitLoad();
    assert.equal(firstCallbackCount, 1);
    assert.equal(secondCallbackCount, 1);

    // Already-loaded image is skipped without creating a new Image or firing callbacks
    let loadedCallbackCount = 0;
    preloadSpriteKeys(['carp'], () => {
      loadedCallbackCount += 1;
    });
    assert.equal(created.length, 2);
    assert.equal(loadedCallbackCount, 0);

    // Completing the second in-flight sprite invokes only the first caller's callback
    created[1].emitLoad();
    assert.equal(firstCallbackCount, 2);
    assert.equal(secondCallbackCount, 1);
  } finally {
    if (prevWindow === undefined) {
      delete g.window;
    } else {
      g.window = prevWindow;
    }
    if (prevImage === undefined) {
      delete g.Image;
    } else {
      g.Image = prevImage;
    }
  }
});

test('clay sim preserves saved progress when re-seeded, but explicit reset still starts at zero', () => {
  const sim = createClaySim(0.14);
  assert.equal(sim.kneadProgress, 0.14, 'small saved mix must not be rounded away on bench mount');
  sim.swirlVel = 2;
  resetClaySim(sim, 0.64);
  assert.equal(sim.kneadProgress, 0.64, 'restoring a nonzero generation keeps its saved mix');
  assert.equal(sim.swirlVel, 0, 'transient gesture state still resets');
  resetClaySim(sim);
  assert.equal(sim.kneadProgress, 0, 'legacy zero reset remains the default');
});

class MockSpriteImage {
  src = '';
  decoding = '';
  complete = false;
  naturalWidth = 0;
  private listeners = new Map<string, Array<{ fn: () => void; once: boolean }>>();

  addEventListener(type: string, fn: () => void, opts?: { once?: boolean }) {
    const list = this.listeners.get(type) ?? [];
    list.push({ fn, once: Boolean(opts?.once) });
    this.listeners.set(type, list);
  }

  emitLoad() {
    this.complete = true;
    this.naturalWidth = 512;
    this.emit('load');
  }

  emitError() {
    this.complete = true;
    this.naturalWidth = 0;
    this.emit('error');
  }

  private emit(type: string) {
    const list = this.listeners.get(type) ?? [];
    this.listeners.set(
      type,
      list.filter((entry) => !entry.once),
    );
    for (const entry of list) {
      entry.fn();
    }
  }
}

function installMockSpriteImages() {
  const created: MockSpriteImage[] = [];
  class TrackingImage extends MockSpriteImage {
    constructor() {
      super();
      created.push(this);
    }
  }

  const g = globalThis as unknown as { window?: unknown; Image?: unknown };
  const prevWindow = g.window;
  const prevImage = g.Image;
  g.window = { setTimeout: () => 0 };
  g.Image = TrackingImage;

  return {
    created,
    restore() {
      if (prevWindow === undefined) {
        delete g.window;
      } else {
        g.window = prevWindow;
      }
      if (prevImage === undefined) {
        delete g.Image;
      } else {
        g.Image = prevImage;
      }
    },
  };
}

test('stage sprite preload deduplicates repeated in-flight callback subscriptions', () => {
  const mock = installMockSpriteImages();
  try {
    let repeatedCount = 0;
    const repeatedSubscriber = () => {
      repeatedCount += 1;
    };

    preloadSpriteKeys(['teu'], repeatedSubscriber);
    assert.equal(mock.created.length, 1);

    // Repeated polls while the same sprite is in flight must not stack callbacks.
    preloadSpriteKeys(['teu'], repeatedSubscriber);
    preloadSpriteKeys(['teu'], repeatedSubscriber);
    assert.equal(mock.created.length, 1, 'in-flight sprite must stay cached');

    mock.created[0].emitLoad();
    assert.equal(repeatedCount, 1, 'same callback must be notified once per image load');

    // Distinct subscribers for another in-flight sprite each keep one notification.
    let sharedCount = 0;
    let otherCount = 0;
    const sharedSubscriber = () => {
      sharedCount += 1;
    };
    const otherSubscriber = () => {
      otherCount += 1;
    };
    preloadSpriteKeys(['buffalo'], sharedSubscriber);
    preloadSpriteKeys(['buffalo'], sharedSubscriber);
    preloadSpriteKeys(['buffalo'], otherSubscriber);
    assert.equal(mock.created.length, 2, 'second in-flight sprite must stay cached');
    mock.created[1].emitLoad();
    assert.equal(sharedCount, 1);
    assert.equal(otherCount, 1);
  } finally {
    mock.restore();
  }
});

test('stage sprite preload evicts failed images and retries with a fresh image', async () => {
  const mock = installMockSpriteImages();
  try {
    let loadCount = 0;
    preloadSpriteKeys(['cat'], () => {
      loadCount += 1;
    });
    assert.equal(mock.created.length, 1);
    mock.created[0].emitError();
    assert.equal(loadCount, 0, 'failed image must not fire the load callback');

    // The next preload must retry instead of reusing the failed cache entry.
    let retryCount = 0;
    const retrySubscriber = () => {
      retryCount += 1;
    };
    preloadSpriteKeys(['cat'], retrySubscriber);
    assert.equal(mock.created.length, 2, 'failed image must be evicted and recreated');
    assert.equal(mock.created[1].src, '/game-art/clay-cat.webp');
    mock.created[1].emitError();
    assert.equal(retryCount, 0);

    // A failed retry is evicted again; a later retry can still succeed.
    preloadSpriteKeys(['cat'], retrySubscriber);
    assert.equal(mock.created.length, 3);
    mock.created[2].emitLoad();
    assert.equal(retryCount, 1, 'retry callback fires once when the fresh image loads');

    // Failed images cached by another readiness path are also replaced on preload.
    const pending = ensureGameSpritesReady(['lotus'], 1200);
    assert.equal(mock.created.length, 4);
    mock.created[3].emitError();
    await pending;
    assert.equal(mock.created[3].complete, true);
    assert.equal(mock.created[3].naturalWidth, 0);
    preloadSpriteKeys(['lotus']);
    assert.equal(mock.created.length, 5, 'already-failed cache entry must be replaced');
    assert.equal(mock.created[4].src, '/game-art/clay-lotus.webp');
    mock.created[4].emitLoad();
  } finally {
    mock.restore();
  }
});

test('tohe3d clay scaling decouples rigid props and sesame eyes across squash and morph', () => {
  const approx = (actual: number, expected: number, label: string, eps = 1e-6) => {
    assert.ok(
      Math.abs(actual - expected) <= eps,
      `${label}: expected ${expected}, got ${actual}`,
    );
  };

  // 1. Clay body scale math across Plumpness range (-25, 0, +25) + Phase 2 morphing
  const scaleTall = computeClayBodyScale({ squash: -25 });
  const scaleNeutral = computeClayBodyScale({ squash: 0 });
  const scalePlump = computeClayBodyScale({ squash: 25 });

  approx(scaleTall[0], 0.91, 'squash -25 sx');
  approx(scaleTall[1], 1 / Math.sqrt(0.91), 'squash -25 sy');
  approx(scaleTall[2], 0.91, 'squash -25 sz');

  assert.deepEqual(scaleNeutral, [1, 1, 1]);

  approx(scalePlump[0], 1.09, 'squash +25 sx');
  approx(scalePlump[1], 1 / Math.sqrt(1.09), 'squash +25 sy');
  approx(scalePlump[2], 1.09, 'squash +25 sz');

  const scaleMorph = computeClayBodyScale({
    squash: 25,
    bounce: 0.5,
    morphSX: 1.18,
    morphSY: 0.66,
  });
  approx(scaleMorph[0], 1.09 * 1.07 * 1.18, 'morph sx');
  approx(scaleMorph[1], (1 / Math.sqrt(1.09)) * 0.95 * 0.66, 'morph sy');
  approx(scaleMorph[2], scaleMorph[0], 'morph sz');

  // 2. Accessory offset & socket ring math for headwear, sensu, and skewer-clamped lantern
  const sockets: MascotSockets = {
    headPos: [0, 0.92, 0.04],
    headRadius: 0.4,
    headTiltX: -0.15,
    fanPos: [0.56, 0.24, 0.06],
    fanRot: [0.06, -0.14, -0.36],
    lanternStickY: -0.96,
    lanternSideX: 0.78,
    bodyCenter: [0, 0.06, 0],
    bodyRadius: [0.47, 0.44, 0.41],
  };

  for (const [label, clayScale] of [
    ['squash -25', scaleTall],
    ['squash 0', scaleNeutral],
    ['squash +25', scalePlump],
    ['phase2 morph', scaleMorph],
  ] as const) {
    const [sx, sy, sz] = clayScale;

    // Headwear tracks scaled headPos
    for (const hatId of ['nonla', 'hanbok', 'beret', 'ushanka'] as const) {
      const off = computeScaledAccessoryOffset(hatId, sockets, clayScale);
      approx(off[0], sockets.headPos[0] * (sx - 1), `${label} ${hatId} ox`);
      approx(off[1], sockets.headPos[1] * (sy - 1), `${label} ${hatId} oy`);
      approx(off[2], sockets.headPos[2] * (sz - 1), `${label} ${hatId} oz`);

      const ring = computeScaledSocketRingPosition(hatId, sockets, clayScale);
      approx(ring[0], sockets.headPos[0] * sx, `${label} ${hatId} ring x`);
      approx(ring[1], sockets.headPos[1] * sy + 0.04, `${label} ${hatId} ring y`);
      approx(ring[2], sockets.headPos[2] * sz, `${label} ${hatId} ring z`);
    }

    // Sensu fan tracks scaled fanPos
    const fanOff = computeScaledAccessoryOffset('sensu', sockets, clayScale);
    approx(fanOff[0], sockets.fanPos[0] * (sx - 1), `${label} sensu ox`);
    approx(fanOff[1], sockets.fanPos[1] * (sy - 1), `${label} sensu oy`);
    approx(fanOff[2], sockets.fanPos[2] * (sz - 1), `${label} sensu oz`);

    const fanRing = computeScaledSocketRingPosition('sensu', sockets, clayScale);
    approx(fanRing[0], sockets.fanPos[0] * sx, `${label} sensu ring x`);
    approx(fanRing[1], sockets.fanPos[1] * sy, `${label} sensu ring y`);
    approx(fanRing[2], sockets.fanPos[2] * sz, `${label} sensu ring z`);

    // Lantern stays clamped to the unscaled bamboo skewer at (0, clampY, 0)
    assert.deepEqual(
      computeScaledAccessoryOffset('lantern', sockets, clayScale),
      [0, 0, 0],
      `${label} lantern offset must stay zero`,
    );
    assert.deepEqual(
      computeScaledSocketRingPosition('lantern', sockets, clayScale),
      [sockets.lanternSideX, sockets.lanternStickY + 0.34, 0.08],
      `${label} lantern socket ring must stay unscaled on skewer`,
    );
    assert.deepEqual(computeScaledAccessoryOffset('none', sockets, clayScale), [0, 0, 0]);
  }

  // 3. Rigid sesame eyes separated from clay body across all 10 mascots and 4 faces
  const mockMats = createClayMaterials(createDefaultDna());

  try {
    for (const baseId of FOLK_BASE_IDS) {
      for (const faceId of FACE_IDS) {
        const built = buildMascot3D(baseId, faceId, mockMats);
        const expectedEyeCount = faceId === 'wink' ? 1 : 2;
        assert.equal(
          built.rigidEyes.length,
          expectedEyeCount,
          `${baseId}/${faceId} should expose ${expectedEyeCount} rigid sesame eye node(s)`,
        );
        for (const eyeNode of built.rigidEyes) {
          assert.equal(eyeNode.group.parent, null, `${baseId}/${faceId} eye must be detached from clay group`);
          assert.deepEqual(
            [eyeNode.group.scale.x, eyeNode.group.scale.y, eyeNode.group.scale.z],
            [1, 1, 1],
            `${baseId}/${faceId} eye group must keep unit scale`,
          );
          assert.equal(
            eyeNode.group.children.length,
            5,
            `${baseId}/${faceId} eye group has glossy bead, iris glow, dual catchlights, and upper lid`,
          );
          approx(eyeNode.group.position.x, eyeNode.anchor[0], `${baseId}/${faceId} initial eye x`);
          approx(eyeNode.group.position.y, eyeNode.anchor[1], `${baseId}/${faceId} initial eye y`);
          approx(eyeNode.group.position.z, eyeNode.anchor[2], `${baseId}/${faceId} initial eye z`);

          // Eye anchor tracks non-uniform clay scaling (squash +25 and Phase 2 morph)
          const plumpEye = computeScaledAnchorPosition(eyeNode.anchor, scalePlump);
          approx(plumpEye[0], eyeNode.anchor[0] * scalePlump[0], `${baseId}/${faceId} plump eye x`);
          approx(plumpEye[1], eyeNode.anchor[1] * scalePlump[1], `${baseId}/${faceId} plump eye y`);
          approx(plumpEye[2], eyeNode.anchor[2] * scalePlump[2], `${baseId}/${faceId} plump eye z`);

          const morphEye = computeScaledAnchorPosition(eyeNode.anchor, scaleMorph);
          approx(morphEye[0], eyeNode.anchor[0] * scaleMorph[0], `${baseId}/${faceId} morph eye x`);
          approx(morphEye[1], eyeNode.anchor[1] * scaleMorph[1], `${baseId}/${faceId} morph eye y`);
          approx(morphEye[2], eyeNode.anchor[2] * scaleMorph[2], `${baseId}/${faceId} morph eye z`);
        }
      }
    }
  } finally {
    mockMats.dispose();
  }
});

test('test_plastic_dough_stamp_accumulation_bounds_and_reset', () => {
  const verts: number[] = [
    -0.35, 0.58, 0.0,
    0.35, 0.58, 0.1,
    -0.35, 0.52, 0.48,
    0.2, 0.05, 0.2,
    -0.35, -0.22, 0.0,
    0.0, 0.0, 0.0,
    0.35, -0.45, 0.1,
  ];
  const basePos = new Float32Array(verts);
  const plasticPos = new Float32Array(basePos);

  const okA = applyPlasticDoughStamp(basePos, plasticPos, { x: -0.35, y: 0.58, z: 0.0 }, 0.7, 0.42);
  assert.equal(okA, true);
  const yAfterA = plasticPos[1];
  assert.ok(yAfterA < basePos[1] - 0.05, `site A should depress downward (got ${yAfterA})`);
  assert.ok(plasticPos[7] > basePos[7], `ring vertex around site A should bulge upward (got ${plasticPos[7]})`);

  const okB = applyPlasticDoughStamp(basePos, plasticPos, { x: 0.35, y: 0.58, z: 0.1 }, 0.7, 0.42);
  assert.equal(okB, true);
  assert.ok(plasticPos[4] < basePos[4] - 0.05, `site B should depress downward (got ${plasticPos[4]})`);
  assert.ok(
    plasticPos[1] < basePos[1] - 0.04,
    `site A dimple must persist after stamping site B (got ${plasticPos[1]})`,
  );

  for (const bottomIdx of [4, 5, 6]) {
    assert.equal(plasticPos[bottomIdx * 3], basePos[bottomIdx * 3]);
    assert.equal(plasticPos[bottomIdx * 3 + 1], basePos[bottomIdx * 3 + 1]);
    assert.equal(plasticPos[bottomIdx * 3 + 2], basePos[bottomIdx * 3 + 2]);
  }

  assert.equal(applyPlasticDoughStamp(basePos, plasticPos, { x: Number.NaN, y: 0.5, z: 0 }, 1.0), false);
  assert.equal(applyPlasticDoughStamp(basePos, plasticPos, { x: 0, y: 0.5, z: 0 }, -5), false);
  for (let i = 0; i < 40; i += 1) {
    applyPlasticDoughStamp(basePos, plasticPos, { x: 0.2, y: 0.05, z: 0.2 }, 999, 0.42);
    applyPlasticDoughStamp(basePos, plasticPos, { x: -0.35, y: 0.58, z: 0.0 }, 999, 0.42);
  }
  for (let i = 0; i < basePos.length / 3; i += 1) {
    const idx = i * 3;
    const bx = basePos[idx];
    const by = basePos[idx + 1];
    const bz = basePos[idx + 2];
    const px = plasticPos[idx];
    const py = plasticPos[idx + 1];
    const pz = plasticPos[idx + 2];
    assert.ok(Number.isFinite(px) && Number.isFinite(py) && Number.isFinite(pz));
    if (by <= 0) {
      assert.equal(px, bx);
      assert.equal(py, by);
      assert.equal(pz, bz);
    } else {
      assert.ok(py >= MIN_UPPER_VERTEX_Y - 1e-6, `upper vertex ${i} clipped toward tray: ${py}`);
      assert.ok(py >= by - MAX_PLASTIC_Y_DEPRESS - 1e-6, `upper vertex ${i} depressed past clamp: ${py}`);
      assert.ok(py <= by + MAX_PLASTIC_Y_BULGE + 1e-6, `upper vertex ${i} bulged past clamp: ${py}`);
      const xzOff = Math.hypot(px - bx, pz - bz);
      assert.ok(xzOff <= MAX_PLASTIC_XZ_OFFSET + 1e-5, `upper vertex ${i} XZ offset exceeded clamp: ${xzOff}`);
    }
  }

  plasticPos.set(basePos);
  for (let i = 0; i < basePos.length; i += 1) {
    assert.equal(plasticPos[i], basePos[i]);
  }
});

test('test_clay_physics_plastic_yield_settles_and_resets', () => {
  const sim = createClaySim();
  for (const node of sim.nodes) {
    assert.equal(node.restRadius, 1);
  }

  applyPointerImpulse(sim, 0.72, 0.05, -4.5, 0.8);
  applyPointerImpulse(sim, 0.72, 0.05, -4.5, 0.8);
  assert.equal(isClaySimActive(sim), true);

  for (let i = 0; i < 180; i += 1) {
    stepClaySim(sim, 0.033);
  }

  assert.equal(isClaySimActive(sim), false, 'plastically deformed clay sim must settle to idle');
  const maxRestDeviation = Math.max(...sim.nodes.map((n) => Math.abs(n.restRadius - 1)));
  assert.ok(
    maxRestDeviation > 0.015,
    `expected plastic restRadius shift after strong kneading (got maxDeviation=${maxRestDeviation.toFixed(4)})`,
  );
  for (const node of sim.nodes) {
    assert.ok(Number.isFinite(node.restRadius) && node.restRadius >= 0.72 && node.restRadius <= 1.28);
    assert.ok(Math.abs(node.radius - node.restRadius) <= 0.005);
  }

  resetClaySim(sim);
  for (const node of sim.nodes) {
    assert.equal(node.restRadius, 1);
    assert.equal(node.radius, 1);
    assert.equal(node.radialVel, 0);
  }
  assert.equal(isClaySimActive(sim), false);
});

test('test_adaptive_mobile_webgl_quality_tier_and_dpr_cap', () => {
  assert.equal(detectWebGLQualityTier({ innerWidth: 390, coarsePointer: false }), 'mobile');
  assert.equal(detectWebGLQualityTier({ innerWidth: 360, coarsePointer: true }), 'mobile');
  assert.equal(
    detectWebGLQualityTier({ innerWidth: MOBILE_VIEWPORT_MAX_WIDTH, coarsePointer: false }),
    'mobile',
  );
  assert.equal(detectWebGLQualityTier({ innerWidth: 1024, coarsePointer: true }), 'mobile');
  assert.equal(detectWebGLQualityTier({ innerWidth: 1280, coarsePointer: false }), 'desktop');
  assert.equal(detectWebGLQualityTier({ innerWidth: 1440, coarsePointer: false }), 'desktop');

  const mobile = resolveWebGLQualityProfile('mobile');
  const desktop = resolveWebGLQualityProfile('desktop');

  assert.equal(desktop.maxDpr, 2);
  assert.equal(desktop.shadowMapSize, 2048);
  assert.equal(desktop.shadowFilter, 'pcf-soft');
  assert.equal(desktop.antialias, true);

  assert.ok(mobile.maxDpr <= 1.5 && mobile.maxDpr >= 1);
  assert.equal(mobile.shadowMapSize, 1024);
  assert.equal(mobile.shadowFilter, 'pcf');
  assert.equal(
    (mobile.shadowMapSize * mobile.shadowMapSize) / (desktop.shadowMapSize * desktop.shadowMapSize),
    0.25,
  );

  for (const dpr of [2, 3]) {
    const baselineDpr = clampStudioDpr(dpr, desktop);
    const mobileDpr = clampStudioDpr(dpr, mobile);
    const baselinePixels = Math.round(374 * baselineDpr) * Math.round(305 * baselineDpr);
    const mobilePixels = Math.round(374 * mobileDpr) * Math.round(305 * mobileDpr);
    const reduction = 1 - mobilePixels / baselinePixels;
    assert.ok(
      reduction >= 0.4,
      `expected >= 40% mobile pixel reduction at DPR ${dpr}, got ${(reduction * 100).toFixed(1)}%`,
    );
  }

  assert.equal(clampStudioDpr(0, mobile), 1);
  assert.equal(clampStudioDpr(Number.NaN, desktop), 1);
  assert.equal(clampStudioDpr(3, desktop), 2);
  assert.equal(clampStudioDpr(3, mobile), mobile.maxDpr);
});

test('test_webgl_snapshot_and_context_recovery_contracts', () => {
  const sceneSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/game/engine/tohe3d/ToHe3DScene.ts'),
    'utf8',
  );
  const benchSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/game/components/GameBenchCanvas.tsx'),
    'utf8',
  );
  const rendererSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/game/engine/benchRenderer.ts'),
    'utf8',
  );

  assert.match(sceneSrc, /alpha:\s*options\.alpha\s*\?\?\s*false/);
  assert.match(sceneSrc, /preserveDrawingBuffer:\s*options\.preserveDrawingBuffer\s*\?\?\s*false/);
  assert.match(sceneSrc, /sharedOffscreenStudio\s*=\s*new ToHe3DStudio\(sharedOffscreenCanvas,\s*\{[\s\S]*?alpha:\s*true/);

  const snapIdx = sceneSrc.indexOf('captureSnapshotDataUrl(');
  assert.ok(snapIdx > 0, 'captureSnapshotDataUrl must exist on ToHe3DStudio');
  const snapBody = sceneSrc.slice(snapIdx, snapIdx + 900);
  const renderIdx = snapBody.indexOf('this.renderer.render(this.scene, this.camera)');
  const drawIdx = snapBody.indexOf('ctx.drawImage(');
  assert.ok(renderIdx > 0 && drawIdx > renderIdx, 'captureSnapshotDataUrl must render before drawImage');

  assert.match(benchSrc, /createBenchRendererSession\(/);
  assert.match(benchSrc, /qualityTier:\s*detectWebGLQualityTier\(\)/);
  assert.match(benchSrc, /clampStudioDpr\(/);

  assert.match(rendererSrc, /addEventListener\(['"]webglcontextlost['"]/);
  assert.match(rendererSrc, /addEventListener\(['"]webglcontextrestored['"]/);
  assert.match(rendererSrc, /removeEventListener\(['"]webglcontextlost['"]/);
  assert.match(rendererSrc, /removeEventListener\(['"]webglcontextrestored['"]/);
  assert.match(rendererSrc, /event\.preventDefault\?\.\(\)/);
});

test('public/_headers defines valid single-line HSTS and CSP security headers under /*', () => {
  const headersRaw = fs.readFileSync(path.join(process.cwd(), 'public', '_headers'), 'utf8');
  const globalBlockMatch = headersRaw.match(/^\/\*\r?\n((?:[ \t]+[^\r\n]+\r?\n?)+)/m);
  assert.ok(globalBlockMatch, 'public/_headers must contain a /* rule block');

  const globalLines = globalBlockMatch[1]
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const headerMap = new Map<string, string>();
  for (const line of globalLines) {
    const colonIdx = line.indexOf(':');
    assert.ok(colonIdx > 0, `Each header under /* must be a single Name: Value line, got: ${line}`);
    headerMap.set(line.slice(0, colonIdx).trim(), line.slice(colonIdx + 1).trim());
  }

  const hsts = headerMap.get('Strict-Transport-Security');
  assert.ok(hsts, '/* rule must include Strict-Transport-Security');
  assert.match(hsts, /max-age=31536000/);
  assert.match(hsts, /includeSubDomains/);
  assert.doesNotMatch(hsts, /preload/i, 'HSTS must omit preload until all subdomains are verified');

  const csp = headerMap.get('Content-Security-Policy');
  assert.ok(csp, '/* rule must include Content-Security-Policy');

  const directives = new Map<string, string[]>();
  for (const part of csp.split(';').map((s) => s.trim()).filter(Boolean)) {
    const [name, ...values] = part.split(/\s+/);
    directives.set(name, values);
  }

  assert.deepEqual(directives.get('default-src'), ["'self'"]);
  assert.deepEqual(directives.get('object-src'), ["'none'"]);
  assert.deepEqual(directives.get('base-uri'), ["'self'"]);
  assert.deepEqual(directives.get('frame-ancestors'), ["'none'"]);
  assert.deepEqual(directives.get('form-action'), ["'self'"]);
  assert.deepEqual(directives.get('font-src'), ["'self'"]);
  assert.deepEqual(directives.get('style-src'), ["'self'", "'unsafe-inline'"]);
  assert.deepEqual(directives.get('img-src'), ["'self'", 'data:', 'blob:']);
  assert.deepEqual(directives.get('media-src'), ["'self'", 'data:', 'blob:']);
  assert.deepEqual(directives.get('worker-src'), ["'self'", 'blob:']);
  assert.deepEqual(directives.get('script-src'), [
    "'self'",
    "'unsafe-inline'",
    "'wasm-unsafe-eval'",
    'https://cdn.jsdelivr.net',
  ]);
  assert.deepEqual(directives.get('connect-src'), [
    "'self'",
    'https://cdn.jsdelivr.net',
    'https://storage.googleapis.com',
  ]);
});

test('test_groove_stroke_6tuple_schema_angles_and_byte_budget', () => {
  assert.equal(encodeGrooveYaw(0), 0);
  assert.equal(decodeGrooveYaw(0), 0);
  assert.ok(Math.abs(decodeGrooveYaw(encodeGrooveYaw(Math.PI)) - Math.PI) < 0.03);
  assert.ok(Math.abs(decodeGrooveYaw(encodeGrooveYaw(-Math.PI / 2)) - 1.5 * Math.PI) < 0.03);
  assert.equal(encodeGroovePitch(0), 128);
  assert.equal(decodeGroovePitch(128), 0);
  assert.ok(Math.abs(decodeGroovePitch(encodeGroovePitch(0.28)) - 0.28) < 0.01);
  assert.ok(Math.abs(decodeGroovePitch(encodeGroovePitch(-0.28)) - -0.28) < 0.01);
  assert.equal(decodeGroovePitch(encodeGroovePitch(5.0)), MAX_GROOVE_PITCH);
  assert.equal(decodeGroovePitch(encodeGroovePitch(-5.0)), -MAX_GROOVE_PITCH);

  assert.deepEqual(normalizeGrooveStroke(0.2, 0.3, 0.8, 0.7), [51, 77, 204, 179]);
  const stroke6 = normalizeGrooveStroke(0.2, 0.3, 0.8, 0.7, Math.PI, -0.2);
  assert.equal(stroke6.length, 6);
  assert.equal(stroke6[0], 51);
  assert.equal(stroke6[4], 128);
  assert.ok(stroke6[5] < 128 && stroke6[5] >= 0);

  const worstCaseGrooves: GrooveStroke[] = Array.from({ length: 6 }, () => [
    255, 255, 255, 255, 255, 255,
  ]);
  const full6 = createDefaultDna({
    baseId: 'dragonfly',
    p1: 'nhonoi',
    p2: 'nhonoi',
    mix: 100,
    squash: -30,
    faceId: 'proud',
    accId: 'lantern',
    grooves: worstCaseGrooves,
    lang: 'ru',
    tier: 'respectful',
    seed: 4294967295,
  });
  const serialized = serializeFigurineDna(full6);
  const byteLen = Buffer.byteLength(serialized, 'utf8');
  assert.ok(
    byteLen <= MAX_DNA_BYTES,
    `Worst-case 6-tuple DNA must be <= ${MAX_DNA_BYTES}B, got ${byteLen}B`,
  );

  const mixedGrooves: GrooveStroke[] = [
    [54, 130, 112, 154],
    [100, 120, 180, 160, 128, 128],
  ];
  const mixedDna = createDefaultDna({ grooves: mixedGrooves });
  assert.deepEqual(parseFigurineDna(mixedDna).grooves, mixedGrooves);
  assert.equal(validateStrictDnaPayload(mixedDna).ok, true);

  assert.equal(validateStrictDnaPayload({ ...mixedDna, grooves: [[1, 2, 3, 4, 5]] }).ok, false);
  assert.equal(validateStrictDnaPayload({ ...mixedDna, grooves: [[1, 2, 3, 4, 5, 6, 7]] }).ok, false);
  assert.equal(validateStrictDnaPayload({ ...mixedDna, grooves: [[1, 2, 3, 4, 256, 128]] }).ok, false);
});

test('test_3d_raycast_comb_indentation_rotated_and_thin_mesh_clamping', () => {
  const mats = createClayMaterials(createDefaultDna({ baseId: 'carp' }), false, 'morning');
  const carp = buildMascot3D('carp', 'smile', mats);
  const eyeMeshes: THREE.Mesh[] = [];
  carp.group.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (m.isMesh && obj.userData?.nonCarveable) eyeMeshes.push(m);
  });
  assert.ok(eyeMeshes.length > 0, 'carp must tag facial/eye meshes as nonCarveable');
  const carveable = getCarveableClayMeshes(carp.group);
  for (const em of eyeMeshes) {
    assert.equal(carveable.includes(em), false, 'eye/face meshes must be excluded from carving');
  }

  const bodyMesh = carveable[0];
  const beforePos = new Float32Array((bodyMesh.geometry.attributes.position as THREE.BufferAttribute).array);

  const backStroke = normalizeGrooveStroke(0.42, 0.42, 0.58, 0.48, Math.PI, 0);
  const backRes = buildCarvedGrooves3D([backStroke], carp.group);
  assert.ok(backRes.totalHits > 0, 'rotated back-side stroke must raycast-hit the carp');
  assert.ok(backRes.carvedVertices > 0, 'rotated back-side stroke must displace clay vertices');

  const afterPos = bodyMesh.geometry.attributes.position as THREE.BufferAttribute;
  const colorAttr = bodyMesh.geometry.attributes.color as THREE.BufferAttribute;
  assert.ok(colorAttr, 'carved mesh must receive vertex color attribute for trough shading');
  assert.equal((bodyMesh.material as THREE.MeshPhysicalMaterial).vertexColors, true);

  let rearMovedInward = 0;
  let darkenedVerts = 0;
  for (let i = 0; i < afterPos.count; i += 1) {
    const bx = beforePos[i * 3];
    const by = beforePos[i * 3 + 1];
    const bz = beforePos[i * 3 + 2];
    const ax = afterPos.getX(i);
    const ay = afterPos.getY(i);
    const az = afterPos.getZ(i);
    const moveDist = Math.hypot(ax - bx, ay - by, az - bz);
    if (moveDist > 1e-4) {
      const rBefore = Math.hypot(bx, bz);
      const rAfter = Math.hypot(ax, az);
      assert.ok(bz < 0, `back-side stroke at yaw=PI should indent rear (z<0), got z=${bz.toFixed(3)}`);
      assert.ok(rAfter < rBefore, 'carved clay vertex must move inward toward body interior');
      rearMovedInward += 1;
    }
    if (colorAttr.getX(i) < 0.99) darkenedVerts += 1;
  }
  assert.ok(rearMovedInward > 10, `expected >10 rear vertices indented, got ${rearMovedInward}`);
  assert.ok(darkenedVerts > 10, `expected >10 trough vertices darkened, got ${darkenedVerts}`);

  const thinGroup = new THREE.Group();
  const thinGeo = new THREE.SphereGeometry(0.45, 44, 32);
  const thinMesh = new THREE.Mesh(thinGeo, new THREE.MeshPhysicalMaterial({ color: '#E11D48' }));
  thinMesh.scale.set(1.0, 1.0, 0.02 / 0.45);
  thinGroup.add(thinMesh);

  const thinBefore = new Float32Array((thinGeo.attributes.position as THREE.BufferAttribute).array);
  const sixOverlapping: GrooveStroke[] = Array.from({ length: 6 }, () =>
    normalizeGrooveStroke(0.42, 0.42, 0.58, 0.42, 0, 0),
  );
  const thinRes = buildCarvedGrooves3D(sixOverlapping, thinGroup);
  assert.ok(thinRes.carvedVertices > 0, 'thin mesh must still receive visible indentation');
  assert.ok(
    thinRes.maxAppliedDepth <= 0.02 * 0.45 + 1e-5,
    `thin mesh depth (${thinRes.maxAppliedDepth.toFixed(5)}) must stay strictly clamped <= 45% of half-thickness (0.009)`,
  );

  const thinAfter = thinGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < thinAfter.count; i += 1) {
    if (thinBefore[i * 3 + 2] < -0.05) {
      const dz = Math.abs(thinAfter.getZ(i) - thinBefore[i * 3 + 2]);
      assert.ok(dz < 1e-5, `back-face vertex on thin mesh must not be pulled by front carving (dz=${dz})`);
    }
  }

  const dragonfly = buildMascot3D('dragonfly', 'smile', mats);
  const wingStroke = normalizeGrooveStroke(0.62, 0.34, 0.78, 0.32, 0, 0);
  const wingRes = buildCarvedGrooves3D([wingStroke], dragonfly.group);
  assert.ok(wingRes.totalHits > 0 && wingRes.carvedVertices > 0, 'dragonfly wing stroke must raycast & indent wing mesh');
  mats.dispose();
});

test('3D surface cursor: raycast gating, phase-aware cursors, tangent fallback strokes, and comb basis', () => {
  assert.equal(shouldPerformSurfaceRaycast('dye', false, true, false), true);
  assert.equal(shouldPerformSurfaceRaycast('sculpt', false, true, false), true);
  assert.equal(shouldPerformSurfaceRaycast('style', true, true, false), true);
  assert.equal(shouldPerformSurfaceRaycast('style', false, true, false), false);
  assert.equal(shouldPerformSurfaceRaycast('serve', false, true, false), false);
  assert.equal(shouldPerformSurfaceRaycast('serve', true, true, false), false);
  assert.equal(shouldPerformSurfaceRaycast('dye', false, false, false), false);
  assert.equal(shouldPerformSurfaceRaycast('style', true, true, true), false);

  assert.equal(resolveBenchCursorClass(false, 'dye', false, true), 'pointer-events-none cursor-default');
  assert.equal(resolveBenchCursorClass(true, 'serve', false, false), 'cursor-grab active:cursor-grabbing');
  assert.equal(resolveBenchCursorClass(true, 'style', false, false), 'cursor-grab active:cursor-grabbing');
  assert.equal(resolveBenchCursorClass(true, 'dye', false, false), 'cursor-crosshair');
  assert.equal(resolveBenchCursorClass(true, 'dye', false, true), 'cursor-none');
  assert.equal(resolveBenchCursorClass(true, 'sculpt', false, true), 'cursor-none');
  assert.equal(resolveBenchCursorClass(true, 'style', true, false), 'cursor-crosshair');
  assert.equal(resolveBenchCursorClass(true, 'style', true, true), 'cursor-none');

  const horiz = computeTangentStrokeOffsets(100, 100, 180, 100, [-4, 0, 4]);
  assert.equal(horiz.length, 3);
  assert.ok(Math.abs(horiz[0].y1 - 96) < 1e-6 && Math.abs(horiz[2].y1 - 104) < 1e-6);
  assert.ok(Math.abs(horiz[0].x1 - 100) < 1e-6 && Math.abs(horiz[2].x1 - 100) < 1e-6);

  const vert = computeTangentStrokeOffsets(100, 100, 100, 180, [-4, 0, 4]);
  assert.ok(Math.abs(vert[0].x1 - 104) < 1e-6 && Math.abs(vert[2].x1 - 96) < 1e-6);
  assert.ok(Math.abs(vert[0].y1 - 100) < 1e-6 && Math.abs(vert[2].y1 - 100) < 1e-6);

  const diag = computeTangentStrokeOffsets(100, 100, 160, 160, [-4, 0, 4]);
  const diagSep = Math.hypot(diag[2].x1 - diag[0].x1, diag[2].y1 - diag[0].y1);
  assert.ok(Math.abs(diagSep - 8) < 1e-6, `Expected 8px perpendicular separation, got ${diagSep}`);

  const camRight = new THREE.Vector3(1, 0, 0);
  const camUp = new THREE.Vector3(0, 1, 0);
  const outX = new THREE.Vector3();
  const outY = new THREE.Vector3();
  const outZ = new THREE.Vector3();
  const frontNormal = new THREE.Vector3(0, 0, 1);

  for (const [dx, dy, label] of [
    [1, 0, 'horizontal'],
    [0, 1, 'vertical'],
    [0.707, 0.707, 'diagonal'],
  ] as const) {
    computeCombOrientationBasis(frontNormal, dx, dy, camRight, camUp, outX, outY, outZ);
    assert.ok(Math.abs(outX.length() - 1) < 1e-5, `${label}: X unit length`);
    assert.ok(Math.abs(outY.length() - 1) < 1e-5, `${label}: Y unit length`);
    assert.ok(Math.abs(outZ.length() - 1) < 1e-5, `${label}: Z unit length`);
    assert.ok(Math.abs(outX.dot(outY)) < 1e-5, `${label}: X perpendicular to Y`);
    assert.ok(Math.abs(outX.dot(outZ)) < 1e-5, `${label}: teeth spine X perpendicular to stroke Z`);
    assert.ok(Math.abs(outY.dot(outZ)) < 1e-5, `${label}: Y perpendicular to Z`);
    const cross = new THREE.Vector3().crossVectors(outX, outY);
    assert.ok(cross.dot(outZ) > 0.999, `${label}: right-handed basis`);
  }

  computeCombOrientationBasis(frontNormal, 1, 0, camRight, camUp, outX, outY, outZ);
  assert.ok(Math.abs(outX.y) > 0.999 && Math.abs(outX.x) < 1e-5);

  computeCombOrientationBasis(frontNormal, 0, 1, camRight, camUp, outX, outY, outZ);
  assert.ok(Math.abs(outX.x) > 0.999 && Math.abs(outX.y) < 1e-5);

  const curvedNormal = new THREE.Vector3(0.6, 0.3, 0.74).normalize();
  computeCombOrientationBasis(curvedNormal, 1, 0.5, camRight, camUp, outX, outY, outZ);
  assert.ok(outY.distanceTo(curvedNormal) < 1e-5);
  assert.ok(Math.abs(outX.dot(outZ)) < 1e-5);
});
