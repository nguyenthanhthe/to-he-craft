import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import './craft-session.test';
import './studio-entry.test';
import './clay-shader.test';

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
  computeClayBodyScale,
  computeScaledAccessoryOffset,
  computeScaledAnchorPosition,
  computeScaledSocketRingPosition,
  type MascotSockets,
} from '@/game/engine/tohe3d/accessories3d';
import { createClayMaterials } from '@/game/engine/tohe3d/clayMaterials';
import { buildMascot3D } from '@/game/engine/tohe3d/mascots3d';
import {
  ACCESSORY_IDS,
  FACE_IDS,
  FOLK_BASE_IDS,
  MAX_DNA_BYTES,
  createDefaultDna,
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
          assert.equal(eyeNode.group.children.length, 2, `${baseId}/${faceId} eye group has bead + catchlight`);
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
