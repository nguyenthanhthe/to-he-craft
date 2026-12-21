import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import './craft-session.test';
import './studio-entry.test';

import {
  FOLK_ORDER_PRESETS,
  GAME_LANG_ORDER,
  GAME_LANG_PROFILES,
  getDailyOrder,
  getMixedWord,
} from '@/game/data/lexicon';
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
import { scoreSpokenMatch } from '@/game/audio/voiceCoach';
import { getCulturalBridge } from '@/game/data/culturalBridges';
import { getUiStrings, UI_STRINGS } from '@/game/data/uiStrings';
import { getUiStringsV6, UI_STRINGS_V6 } from '@/game/data/uiStringsV6';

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
  renderBambooTrayBackdrop,
  renderFigurine,
  renderParticles,
  renderPointerTrail,
} from '@/atelier/engine/figurineRenderer';
import {
  FOLK_MELODY_A,
  FOLK_MELODY_B,
  PENTATONIC_HZ,
} from '@/atelier/engine/folkAudio';
import {
  SPOTLIGHT_TOUR_STEPS,
  clampSpotlightStepIndex,
  computeSpotlightCardPosition,
  computeSpotlightCutout,
  formatSpotlightBadge,
  resolveVisibleTourSteps,
  shouldAutoOpenSpotlight,
} from '@/atelier/lib/spotlightLayout';
import { createSafeWebStorage } from '@/atelier/store/atelier-store';
import { wrapTextByWidth } from '@/atelier/engine/postcardExporter';
import {
  ACCESSORY_IDS,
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
  startFlickLaunch,
  stepClaySim,
  stepFlickLaunch,
  triggerClaySnapPop,
} from '@/atelier/engine/clayPhysics';
import { getSpeechLocale, inferSpeechLang } from '@/lib/speech';
import {
  GUEST_ORDERS,
  evaluateOrderHandover,
} from '@/atelier/data/guestOrders';
import {
  STAGE_POLL_BASE_MS,
  STAGE_POLL_MAX_IDLE_MS,
  STAGE_SETTLE_WINDOW_SEC,
  computeStageCanvasDpr,
  computeStageFigurineSize,
  computeStageTraySlot,
  createWallPollScheduler,
  fetchWallDelta,
  hasWallEntriesChanged,
  isStageAnimationActive,
  mergeWallEntries,
  type WallEntry,
} from '@/atelier/lib/wallChannel';
import {
  createRoom,
  getRoomSnapshot,
  leaveRoom,
} from '@/lib/roomChannel';

// Pure Cloudflare Pages Function validator & handlers (compiled to CJS by run-atelier-tests.mjs)
// eslint-disable-next-line @typescript-eslint/no-require-imports
const wallApi = require('../functions/api/wall.js') as {
  validateWallPostBody: (body: unknown) =>
    | { ok: true; code: string; dna: ReturnType<typeof createDefaultDna>; dnaJson: string; id: string }
    | { ok: false; status: number; error: string };
  onRequestGet: (ctx: {
    request: Request;
    env: { ROOMS?: unknown };
  }) => Promise<Response>;
  onRequestPost: (ctx: {
    request: Request;
    env: { ROOMS?: unknown };
    waitUntil?: (p: Promise<unknown>) => void;
  }) => Promise<Response>;
};
const { validateWallPostBody, onRequestGet: wallGet, onRequestPost: wallPost } = wallApi;

// eslint-disable-next-line @typescript-eslint/no-require-imports
const telemetryApi = require('../functions/api/telemetry.js') as {
  onRequestGet: (ctx: {
    request?: Request;
    env: { ROOMS?: unknown };
  }) => Promise<Response>;
  onRequestPost: (ctx: {
    request: Request;
    env: { ROOMS?: unknown };
  }) => Promise<Response>;
};
const { onRequestGet: telemetryGet, onRequestPost: telemetryPost } = telemetryApi;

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

test('test_speech_vietnamese_locale', async () => {
  assert.equal(inferSpeechLang('vi'), 'vi');
  assert.equal(getSpeechLocale('vi'), 'vi-VN');
  assert.equal(inferSpeechLang('Cá chép Tò He thủ công'), 'vi');
  assert.equal(inferSpeechLang('fr'), 'fr');
  assert.equal(inferSpeechLang('Bonjour, café très bien'), 'en');
  assert.equal(inferSpeechLang('こんにちは'), 'jp');
  assert.equal(inferSpeechLang('안녕하세요'), 'kr');
  assert.equal(inferSpeechLang('你好'), 'cn');
  assert.equal(inferSpeechLang('Привет'), 'ru');

  const ttsMod = await import('../functions/api/tts.js');
  const gec = ttsMod.generateSecMsGecV2(1700000000);
  assert.match(gec, /^[0-9A-F]{16}-[0-9A-F]{64}$/);
  assert.equal(ttsMod.resolveNeuralVoiceCandidates('vi', 'peer')[0].shortName, 'en-US-EmmaMultilingualNeural');
  assert.equal(ttsMod.resolveNeuralVoiceCandidates('vi', 'elder')[0].shortName, 'en-US-BrianMultilingualNeural');
  assert.equal(ttsMod.resolveNeuralVoiceCandidates('kr', 'peer')[0].shortName, 'ko-KR-SunHiNeural');
  assert.equal(ttsMod.resolveNeuralVoiceCandidates('jp', 'elder')[0].shortName, 'ja-JP-KeitaNeural');
  assert.equal(ttsMod.sanitizeTtsText('“Cá chép · Quả gấc + Hoa hòe”'), 'Cá chép, Quả gấc, Hoa hòe');
});

test('test_guest_orders_cover_6_languages_and_registers', () => {
  assert.equal(GUEST_ORDERS.length, 12);

  const langs = ['en', 'kr', 'jp', 'fr', 'cn', 'ru'] as const;
  for (const lang of langs) {
    const forLang = GUEST_ORDERS.filter((o) => o.lang === lang);
    assert.equal(forLang.length, 2, `Expected 2 orders for ${lang}`);
    assert.ok(forLang.some((o) => o.role === 'peer'), `Missing peer guest for ${lang}`);
    assert.ok(forLang.some((o) => o.role === 'elder'), `Missing elder guest for ${lang}`);
  }

  for (const order of GUEST_ORDERS) {
    assert.ok(order.guestName.trim().length > 0);
    assert.ok(order.requestNative.trim().length > 0);
    assert.ok(order.requestRom.trim().length > 0);
    assert.ok(order.requestVi.trim().length > 0);
    assert.ok(order.requestEn.trim().length > 0);
    assert.equal(order.politenessOptions.length, 3);

    const tiers = new Set(order.politenessOptions.map((o) => o.tier));
    assert.deepEqual(tiers, new Set(['blunt', 'friendly', 'respectful']));
    for (const opt of order.politenessOptions) {
      assert.ok(opt.native.trim().length > 0);
      assert.ok(opt.romanization.trim().length > 0);
      assert.ok(opt.glossVi.trim().length > 0);
      assert.ok(opt.glossEn.trim().length > 0);
      assert.ok(opt.feedbackVi.trim().length > 0);
      assert.ok(opt.feedbackEn.trim().length > 0);
    }
  }
});

test('test_evaluate_order_handover', () => {
  const order = GUEST_ORDERS.find((o) => o.lang === 'jp' && o.role === 'elder');
  assert.ok(order);

  // Order-independent pigment match + exact base + exact accessory + exact tier -> 3 stars
  const exactDna = createDefaultDna({
    p1: order.targetP2,
    p2: order.targetP1,
    mix: 100,
    baseId: order.targetBaseId,
    accId: order.targetAccId,
    lang: order.lang,
  });

  const perfect = evaluateOrderHandover(order, exactDna, order.targetTier);
  assert.equal(perfect.registerMatched, true);
  assert.equal(perfect.colorMatched, true);
  assert.equal(perfect.baseMatched, true);
  assert.equal(perfect.accMatched, true);
  assert.equal(perfect.stars, 3);

  // Mismatched tier gives gentle non-empty retry hint
  const wrong = evaluateOrderHandover(order, exactDna, 'blunt');
  assert.equal(wrong.registerMatched, false);
  assert.ok(wrong.hintVi.length > 0);
  assert.ok(wrong.hintEn.length > 0);
});

test('test_wall_validator_and_merge_cap', () => {
  const validDna = createDefaultDna({
    baseId: 'dragon',
    p1: 'gac',
    p2: 'hoe',
    mix: 100,
    accId: 'nonla',
    lang: 'kr',
    grooves: [[20, 40, 210, 190]],
  });

  const okRes = validateWallPostBody({ code: 'ulis26', dna: validDna });
  assert.equal(okRes.ok, true);
  if (okRes.ok) {
    assert.equal(okRes.code, 'ULIS26');
    assert.ok(Buffer.byteLength(okRes.dnaJson, 'utf8') <= MAX_DNA_BYTES);
  }

  // Rejects free-text fields, bad version, oversized string, bad wall code
  assert.equal(validateWallPostBody({ code: 'ULIS26', dna: { ...validDna, username: 'bad-actor' } }).ok, false);
  assert.equal(validateWallPostBody({ code: 'ULIS26', dna: { ...validDna, v: 2 } }).ok, false);
  assert.equal(validateWallPostBody({ code: 'BAD', dna: validDna }).ok, false);
  assert.equal(validateWallPostBody({ code: 'ULIS26', dna: 'a'.repeat(450) }).ok, false);

  // mergeWallEntries deduplicates by id, sorts chronologically, and caps at 60 newest items
  const existing: WallEntry[] = Array.from({ length: 50 }, (_, i) => ({
    id: `fig-${i}`,
    code: 'ULIS26',
    dna: validDna,
    lang: 'en',
    createdAt: 1000 + i * 10,
  }));
  const incoming: WallEntry[] = [
    // Duplicate of fig-49
    { id: 'fig-49', code: 'ULIS26', dna: validDna, lang: 'en', createdAt: 1490 },
    // 25 brand-new entries -> total 75 unique -> capped at 60 newest
    ...Array.from({ length: 25 }, (_, i) => ({
      id: `fig-new-${i}`,
      code: 'ULIS26',
      dna: validDna,
      lang: 'jp' as const,
      createdAt: 2000 + i * 10,
    })),
  ];

  const merged = mergeWallEntries(existing, incoming, 60);
  assert.equal(merged.length, 60);
  assert.equal(merged[0].id, 'fig-15');
  assert.equal(merged[merged.length - 1].id, 'fig-new-24');
  // Strictly non-decreasing timestamps
  for (let i = 1; i < merged.length; i += 1) {
    assert.ok(merged[i].createdAt >= merged[i - 1].createdAt);
  }
});

test('test_wall_http_handlers_atomic_and_readonly_get', async () => {
  // Missing D1 binding degrades cleanly to 503
  const missingDbRes = await wallGet({
    request: new Request('https://tohe-ulis.pages.dev/api/wall?code=ULIS26'),
    env: {},
  });
  assert.equal(missingDbRes.status, 503);

  // Mock D1 enforcing:
  //  - ZERO writes (not even DDL!) on cold-start GET when table does not exist yet
  //  - Inclusive `>=` delta reads so same-ms submissions are never skipped
  //  - `context.waitUntil` invoked for 12h TTL prune on POST
  //  - Per-IP rate-limit 429 after 30 POSTs
  let tableExists = false;
  const rows: Array<{
    id: string;
    wall_code: string;
    dna: string;
    lang: string;
    created_at: number;
  }> = [];
  let anyStatementDuringGet = 0;
  let inGet = false;
  let waitUntilCalls = 0;

  const mockDb = {
    prepare(sql: string) {
      const upper = sql.trim().toUpperCase();
      return {
        args: [] as unknown[],
        bind(...args: unknown[]) {
          this.args = args;
          return this;
        },
        async run() {
          if (inGet) {
            anyStatementDuringGet += 1;
          }
          if (upper.startsWith('CREATE TABLE')) {
            tableExists = true;
          }
          if (upper.startsWith('INSERT OR IGNORE')) {
            const [id, wall_code, dna, lang, created_at] = this.args as [
              string,
              string,
              string,
              string,
              number,
            ];
            const exists = rows.some((r) => r.id === id);
            if (exists) {
              return { success: true, meta: { changes: 0 } };
            }
            rows.push({ id, wall_code, dna, lang, created_at });
            return { success: true, meta: { changes: 1 } };
          }
          return { success: true, meta: { changes: 0 } };
        },
        async all() {
          if (!tableExists) {
            throw new Error('D1_ERROR: no such table: wall_figurines');
          }
          const [code, since, limit] = this.args as [string, number, number];
          const filtered = rows
            .filter((r) => r.wall_code === code && r.created_at >= since)
            .sort((a, b) => b.created_at - a.created_at)
            .slice(0, limit);
          return { results: filtered };
        },
      };
    },
  };

  // 0. Cold-start GET before any POST must succeed with [] and execute ZERO write/DDL statements
  inGet = true;
  const coldGetRes = await wallGet({
    request: new Request('https://tohe-ulis.pages.dev/api/wall?code=ULIS26&since=0'),
    env: { ROOMS: mockDb },
  });
  inGet = false;
  assert.equal(coldGetRes.status, 200);
  assert.equal(anyStatementDuringGet, 0);
  const coldGetJson = (await coldGetRes.json()) as { ok: boolean; entries: unknown[] };
  assert.equal(coldGetJson.ok, true);
  assert.equal(coldGetJson.entries.length, 0);

  const validDna = createDefaultDna({
    baseId: 'lotus',
    p1: 'gac',
    p2: 'rice',
    mix: 100,
    accId: 'nonla',
    lang: 'fr',
  });

  // 1. Reject vandalism text payload with 400
  const badRes = await wallPost({
    request: new Request('https://tohe-ulis.pages.dev/api/wall', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.0.0.1' },
      body: JSON.stringify({ code: 'ULIS26', dna: { ...validDna, chat: 'spam!' } }),
    }),
    env: { ROOMS: mockDb },
  });
  assert.equal(badRes.status, 400);

  // 2. Accept valid enum DNA with 200 and register TTL prune via waitUntil
  const postRes = await wallPost({
    request: new Request('https://tohe-ulis.pages.dev/api/wall', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.0.0.1' },
      body: JSON.stringify({ code: 'ULIS26', id: 'fig_test_1', dna: validDna }),
    }),
    env: { ROOMS: mockDb },
    waitUntil: () => {
      waitUntilCalls += 1;
    },
  });
  assert.equal(postRes.status, 200);
  assert.equal(waitUntilCalls, 1);
  const postJson = (await postRes.json()) as { ok: boolean; id: string; createdAt: number };
  assert.equal(postJson.ok, true);
  assert.equal(postJson.id, 'fig_test_1');

  // Insert a second figurine at the EXACT same millisecond to verify `>=` delta never drops concurrent rows
  rows.push({
    id: 'fig_test_same_ms',
    wall_code: 'ULIS26',
    dna: JSON.stringify(validDna),
    lang: 'jp',
    created_at: postJson.createdAt,
  });

  // 3. GET with since = postJson.createdAt returns BOTH same-ms entries with ZERO writes
  inGet = true;
  const getRes = await wallGet({
    request: new Request(
      `https://tohe-ulis.pages.dev/api/wall?code=ULIS26&since=${postJson.createdAt}`,
    ),
    env: { ROOMS: mockDb },
  });
  inGet = false;
  assert.equal(getRes.status, 200);
  assert.equal(anyStatementDuringGet, 0);
  const getJson = (await getRes.json()) as {
    ok: boolean;
    entries: Array<{ id: string; lang: string }>;
  };
  assert.equal(getJson.ok, true);
  assert.equal(getJson.entries.length, 2);
  assert.ok(getJson.entries.some((e) => e.id === 'fig_test_1'));
  assert.ok(getJson.entries.some((e) => e.id === 'fig_test_same_ms'));

  // 4. Rate limit kicks in with HTTP 429 after 30 POSTs from the same IP within 1 minute
  let lastStatus = 200;
  for (let i = 0; i < 31; i += 1) {
    const r = await wallPost({
      request: new Request('https://tohe-ulis.pages.dev/api/wall', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.9.9.9' },
        body: JSON.stringify({ code: 'ULIS26', id: `fig_rl_${i}`, dna: validDna }),
      }),
      env: { ROOMS: mockDb },
    });
    lastStatus = r.status;
  }
  assert.equal(lastStatus, 429);
});

test('test_wall_post_append_only_blocks_id_overwrite_and_cross_wall_move', async () => {
  let tableExists = false;
  const rows: Array<{
    id: string;
    wall_code: string;
    dna: string;
    lang: string;
    created_at: number;
  }> = [];

  const mockDb = {
    prepare(sql: string) {
      const upper = sql.trim().toUpperCase();
      return {
        args: [] as unknown[],
        bind(...args: unknown[]) {
          this.args = args;
          return this;
        },
        async run() {
          if (upper.startsWith('CREATE TABLE')) {
            tableExists = true;
            return { success: true, meta: { changes: 0 } };
          }
          if (upper.startsWith('INSERT OR IGNORE')) {
            const [id, wall_code, dna, lang, created_at] = this.args as [
              string,
              string,
              string,
              string,
              number,
            ];
            if (rows.some((r) => r.id === id)) {
              return { success: true, meta: { changes: 0 } };
            }
            rows.push({ id, wall_code, dna, lang, created_at });
            return { success: true, meta: { changes: 1 } };
          }
          if (upper.startsWith('DELETE FROM WALL_FIGURINES')) {
            const [cutoff] = this.args as [number];
            const before = rows.length;
            for (let i = rows.length - 1; i >= 0; i -= 1) {
              if (rows[i].created_at < cutoff) rows.splice(i, 1);
            }
            return { success: true, meta: { changes: before - rows.length } };
          }
          return { success: true, meta: { changes: 0 } };
        },
        async all() {
          if (!tableExists) {
            throw new Error('D1_ERROR: no such table: wall_figurines');
          }
          const [code, since, limit] = this.args as [string, number, number];
          const filtered = rows
            .filter((r) => r.wall_code === code && r.created_at >= since)
            .sort((a, b) => b.created_at - a.created_at)
            .slice(0, limit);
          return { results: filtered };
        },
      };
    },
  };

  const victimDna = createDefaultDna({
    baseId: 'carp',
    p1: 'gac',
    p2: 'hoe',
    mix: 100,
    accId: 'nonla',
    lang: 'en',
  });
  const attackerDna = createDefaultDna({
    baseId: 'dragon',
    p1: 'nhonoi',
    p2: 'cham',
    mix: 50,
    accId: 'ushanka',
    lang: 'ru',
  });

  // 1. Victim posts figurine to wall AAAAAA
  const r1 = await wallPost({
    request: new Request('https://tohe-ulis.pages.dev/api/wall', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.10' },
      body: JSON.stringify({ code: 'AAAAAA', id: 'fig_victim_01', dna: victimDna }),
    }),
    env: { ROOMS: mockDb },
  });
  assert.equal(r1.status, 200);
  const r1Json = (await r1.json()) as { ok: boolean; id: string; code: string };
  assert.equal(r1Json.ok, true);
  assert.equal(r1Json.id, 'fig_victim_01');
  assert.equal(r1Json.code, 'AAAAAA');

  // 2. Same-wall overwrite attempt with existing id returns 409 and preserves original DNA
  const r2 = await wallPost({
    request: new Request('https://tohe-ulis.pages.dev/api/wall', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.11' },
      body: JSON.stringify({ code: 'AAAAAA', id: 'fig_victim_01', dna: attackerDna }),
    }),
    env: { ROOMS: mockDb },
  });
  assert.equal(r2.status, 409);
  const r2Json = (await r2.json()) as { ok: boolean; error: string };
  assert.deepEqual(r2Json, { ok: false, error: 'figurine_id_conflict' });

  // 3. Cross-wall overwrite/move attempt with existing id under wall BBBBBB returns 409
  const r3 = await wallPost({
    request: new Request('https://tohe-ulis.pages.dev/api/wall', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.20' },
      body: JSON.stringify({ code: 'BBBBBB', id: 'fig_victim_01', dna: attackerDna }),
    }),
    env: { ROOMS: mockDb },
  });
  assert.equal(r3.status, 409);
  const r3Json = (await r3.json()) as { ok: boolean; error: string };
  assert.deepEqual(r3Json, { ok: false, error: 'figurine_id_conflict' });

  // 4. Verify wall AAAAAA still has intact victim figurine (baseId 'carp')
  const getA = await wallGet({
    request: new Request('https://tohe-ulis.pages.dev/api/wall?code=AAAAAA&since=0'),
    env: { ROOMS: mockDb },
  });
  assert.equal(getA.status, 200);
  const getAJson = (await getA.json()) as {
    ok: boolean;
    entries: Array<{ id: string; code: string; dna: { baseId: string } }>;
  };
  assert.equal(getAJson.ok, true);
  assert.equal(getAJson.entries.length, 1);
  assert.equal(getAJson.entries[0].id, 'fig_victim_01');
  assert.equal(getAJson.entries[0].code, 'AAAAAA');
  assert.equal(getAJson.entries[0].dna.baseId, 'carp');

  // 5. Verify wall BBBBBB has no fig_victim_01
  const getB = await wallGet({
    request: new Request('https://tohe-ulis.pages.dev/api/wall?code=BBBBBB&since=0'),
    env: { ROOMS: mockDb },
  });
  assert.equal(getB.status, 200);
  const getBJson = (await getB.json()) as {
    ok: boolean;
    entries: Array<{ id: string }>;
  };
  assert.equal(getBJson.ok, true);
  assert.equal(getBJson.entries.length, 0);

  // 6. Fresh unique id on wall BBBBBB still succeeds with 200
  const r4 = await wallPost({
    request: new Request('https://tohe-ulis.pages.dev/api/wall', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.20' },
      body: JSON.stringify({ code: 'BBBBBB', id: 'fig_fresh_02', dna: attackerDna }),
    }),
    env: { ROOMS: mockDb },
  });
  assert.equal(r4.status, 200);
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

test('test_stage_golden_angle_spread_adaptive_scale_and_raw_dough_layout', () => {
  // 1. All 6 Festival sectors x 10 slots stay strictly within [0.28, 0.74] and inside sector bounds
  const sectorSpan = (Math.PI * 2) / 6;
  const wave0Radii: number[] = [];
  for (let sector = 0; sector < 6; sector += 1) {
    const start = -Math.PI * 0.5 + sector * sectorSpan;
    const end = start + sectorSpan;
    for (let slot = 0; slot < 10; slot += 1) {
      const pos = computeStageTraySlot(sector, slot, 20260831 + sector * 97 + slot * 13);
      assert.ok(pos.normR >= 0.28 && pos.normR <= 0.74, `normR out of band: ${pos.normR}`);
      assert.ok(pos.angle > start && pos.angle < end, `angle outside sector ${sector}: ${pos.angle}`);
      if (slot === 0) wave0Radii.push(pos.normR);
    }
  }
  // Even a 6-figurine wave spreads broadly across radius instead of clumping near the hub
  const spread = Math.max(...wave0Radii) - Math.min(...wave0Radii);
  assert.ok(spread >= 0.25, `Expected broad radial spread for 6-figurine wave, got ${spread}`);

  // 1b. Verify true 2D R2 dispersion inside every sector (rejects 1D collinear clumping like φ⁻¹ + (1-φ⁻¹) = 1)
  for (let sector = 0; sector < 6; sector += 1) {
    const start = -Math.PI * 0.5 + sector * sectorSpan;
    const pts = Array.from({ length: 10 }, (_, slot) => {
      const p = computeStageTraySlot(sector, slot, 20260831 + sector * 97 + slot * 13);
      return { r: p.normR, a: (p.angle - start) / sectorSpan };
    });
    // Must populate all 4 quadrants of the 2D (inner/outer x left/right) sector space
    const quadrants = new Set(
      pts.map((pt) => `${pt.r < 0.52 ? 'in' : 'out'}-${pt.a < 0.5 ? 'L' : 'R'}`),
    );
    assert.equal(
      quadrants.size,
      4,
      `Sector ${sector} must cover all 4 2D quadrants (got ${Array.from(quadrants).join(',')})`,
    );
  }

  // 2. Adaptive scale boosts <=20 figurines (~1.18x) and compacts smoothly for packed halls
  const sizeSmallHall = computeStageFigurineSize(420, 12);
  const sizeMediumHall = computeStageFigurineSize(420, 30);
  const sizeFullHall = computeStageFigurineSize(420, 55);
  assert.ok(sizeSmallHall >= 140, `Expected bold auditorium scale <=20 figurines, got ${sizeSmallHall}`);
  assert.ok(sizeSmallHall > sizeMediumHall && sizeMediumHall > sizeFullHall);

  // 3. Step 1 Raw Dough layout separates steamed dough mound & tilted bamboo whistle cleanly
  const raw = getRawDoughLayout({ x: 0, y: 0, w: 720, h: 680 });
  assert.ok(raw.stickCx > raw.doughCx + raw.doughR * 0.6, 'skewer sits beside raw dough mound');
  const distDoughToWhistle = Math.hypot(raw.whistleX - raw.doughCx, raw.whistleY - raw.doughCy);
  assert.ok(distDoughToWhistle > raw.doughR * 0.85, 'whistle tap hitbox stays distinct from dough center');
});

test('test_stage_dpr_cap_demand_raf_and_baked_lamp_backdrop', () => {
  // 1. Stage DPR cap: large viewports (>900k area) cap at 1.5; smaller viewports cap at 2
  assert.equal(computeStageCanvasDpr(1440, 900, 2), 1.5);
  assert.equal(computeStageCanvasDpr(1920, 1080, 3), 1.5);
  assert.equal(computeStageCanvasDpr(1440, 900, 1), 1);
  assert.equal(computeStageCanvasDpr(800, 600, 2), 2);
  assert.equal(computeStageCanvasDpr(800, 600, 3), 2);
  assert.equal(computeStageCanvasDpr(1440, 900, 0), 1);
  assert.equal(computeStageCanvasDpr(1440, 900, Number.NaN), 1);

  // 2. Demand-driven stage animation window (0% idle CPU when empty, settled, or reducedMotion)
  assert.equal(isStageAnimationActive([], 5000, false), false);
  assert.equal(isStageAnimationActive([4900], 5000, true), false);
  assert.equal(isStageAnimationActive([4000], 5000, false), true);
  assert.equal(
    isStageAnimationActive([5000 - STAGE_SETTLE_WINDOW_SEC * 1000], 5000, false),
    false,
  );
  // Negative clock skew (arrivedAt slightly ahead of rAF timestamp) still counts as active
  assert.equal(isStageAnimationActive([5008], 5000, false), true);
  // Mixed settled + one brand-new arrival keeps animating until newest settles
  assert.equal(isStageAnimationActive([1000, 2000, 4500], 5000, false), true);
  assert.equal(isStageAnimationActive([1000, 2000, 2500], 5000, false), false);

  // 3. Clay sim activity detector transitions cleanly from idle -> active -> settled
  const sim = createClaySim();
  assert.equal(isClaySimActive(sim), false);
  applyPointerImpulse(sim, 0.3, -0.2, 2.5, 1.0);
  assert.equal(isClaySimActive(sim), true);
  for (let i = 0; i < 180; i += 1) {
    stepClaySim(sim, 0.033);
  }
  assert.equal(isClaySimActive(sim), false);

  // 4. Overhead craft-lamp gradient is baked inside drawStaticBackdrop; timeSec=0 draws 0 motes
  const createMockCtx = () => {
    const radialStops: string[] = [];
    let arcCalls = 0;
    let radialCount = 0;
    const noop = () => {};
    const ctx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'butt',
      save: noop,
      restore: noop,
      translate: noop,
      rotate: noop,
      clip: noop,
      beginPath: noop,
      moveTo: noop,
      lineTo: noop,
      bezierCurveTo: noop,
      fillRect: noop,
      fill: noop,
      stroke: noop,
      drawImage: noop,
      setTransform: noop,
      arc() {
        arcCalls += 1;
      },
      createLinearGradient() {
        return { addColorStop: noop };
      },
      createRadialGradient() {
        radialCount += 1;
        return {
          addColorStop(_offset: number, color: string) {
            radialStops.push(color);
          },
        };
      },
    };
    return {
      ctx: ctx as unknown as CanvasRenderingContext2D,
      getStats: () => ({ radialStops, arcCalls, radialCount }),
    };
  };

  const staticMock = createMockCtx();
  drawStaticBackdrop(staticMock.ctx, 1280, 720, 'table');
  assert.ok(
    staticMock.getStats().radialStops.includes('rgba(255, 253, 245, 0.3)'),
    'drawStaticBackdrop must bake the warm overhead craft-lamp gradient',
  );
  const staticArcCount = staticMock.getStats().arcCalls;
  const staticRadialCount = staticMock.getStats().radialCount;

  // In Node (no document), renderBambooTrayBackdrop calls drawStaticBackdrop directly and adds 0 radial gradients;
  // timeSec = 0 must add 0 mote arcs, while timeSec > 0 adds exactly 14 lightweight mote arcs.
  const idleMock = createMockCtx();
  renderBambooTrayBackdrop(idleMock.ctx, 1280, 720, 0, 'table');
  assert.equal(idleMock.getStats().radialCount, staticRadialCount);
  assert.equal(idleMock.getStats().arcCalls, staticArcCount);

  const animMock = createMockCtx();
  renderBambooTrayBackdrop(animMock.ctx, 1280, 720, 1.25, 'table');
  assert.equal(animMock.getStats().radialCount, staticRadialCount);
  assert.equal(animMock.getStats().arcCalls, staticArcCount + 14);

  // 5. hasWallEntriesChanged prevents redundant 2.5s poll repaints when entries are unchanged
  const dna = createDefaultDna();
  const baseList: WallEntry[] = [
    { id: 'a', code: 'LIVE99', dna, lang: 'en', createdAt: 1000 },
    { id: 'b', code: 'LIVE99', dna, lang: 'jp', createdAt: 1200 },
  ];
  assert.equal(hasWallEntriesChanged(baseList, [...baseList]), false);
  assert.equal(
    hasWallEntriesChanged(baseList, [
      baseList[0],
      { ...baseList[1], createdAt: 1250 },
    ]),
    true,
  );
  assert.equal(
    hasWallEntriesChanged(baseList, [
      ...baseList,
      { id: 'c', code: 'LIVE99', dna, lang: 'kr', createdAt: 1300 },
    ]),
    true,
  );
  assert.equal(hasWallEntriesChanged(baseList, []), true);

  // 6. Flick-to-plant launch animation MUST complete & reset cleanly across mobile, desktop (751px), and 4K (1600px) heights
  for (const h of [320, 751, 1600]) {
    const launch = startFlickLaunch(h);
    let finished = false;
    let steps = 0;
    while (!finished && steps < 60) {
      finished = stepFlickLaunch(launch, 0.016, h);
      steps += 1;
    }
    assert.equal(finished, true, `flick launch stalled for canvas height ${h}`);
    assert.equal(launch.offset, 0);
    assert.equal(launch.vel, 0);
    assert.ok(steps <= 40, `flick launch should finish in <=0.64s, took ${steps} frames for h=${h}`);
  }
});

test('test_spotlight_hydration_gating_stepping_and_viewport_bounds', () => {
  assert.equal(SPOTLIGHT_TOUR_STEPS.length, 4);

  // 1. Hydration gating prevents 1-frame flash for returning users & suppresses ?wall= / ?pin=
  assert.equal(
    shouldAutoOpenSpotlight({
      hasHydrated: false,
      onboardingSeen: false,
      wallCode: '',
      legacyPin: '',
      mode: 'orders',
    }),
    false,
    'Must NEVER open before Zustand persist finishes rehydrating',
  );
  assert.equal(
    shouldAutoOpenSpotlight({
      hasHydrated: true,
      onboardingSeen: true,
      wallCode: '',
      legacyPin: '',
      mode: 'orders',
    }),
    false,
  );
  assert.equal(
    shouldAutoOpenSpotlight({
      hasHydrated: true,
      onboardingSeen: false,
      wallCode: 'LIVE99',
      legacyPin: '',
      mode: 'orders',
    }),
    false,
  );
  assert.equal(
    shouldAutoOpenSpotlight({
      hasHydrated: true,
      onboardingSeen: false,
      wallCode: '',
      legacyPin: '123456',
      mode: 'orders',
    }),
    false,
  );
  assert.equal(
    shouldAutoOpenSpotlight({
      hasHydrated: true,
      onboardingSeen: false,
      wallCode: '',
      legacyPin: '',
      mode: 'free',
    }),
    false,
  );
  assert.equal(
    shouldAutoOpenSpotlight({
      hasHydrated: true,
      onboardingSeen: false,
      wallCode: '',
      legacyPin: '',
      mode: 'orders',
    }),
    true,
  );

  // 2. Step index clamping & dynamic anchor resolution (e.g. Free mode replay omits guest-ticket)
  assert.equal(clampSpotlightStepIndex(-4, 4), 0);
  assert.equal(clampSpotlightStepIndex(99, 4), 3);
  assert.equal(clampSpotlightStepIndex(Number.NaN, 4), 0);
  assert.equal(clampSpotlightStepIndex(2, 0), 0);
  assert.equal(clampSpotlightStepIndex(1.9, 4), 1);

  const freeSteps = resolveVisibleTourSteps(['clay-bench', 'craft-tray', 'top-tools']);
  assert.deepEqual(
    freeSteps.map((s) => s.id),
    ['clay-bench', 'craft-tray', 'top-tools'],
  );
  assert.equal(resolveVisibleTourSteps([]).length, 4);

  // Dynamic step badge numbering must match visible step counter (e.g. 1/3 in Free Atelier -> "Bước 1 · ...")
  assert.equal(formatSpotlightBadge(freeSteps[0], 0, 'vi'), 'Bước 1 · Bàn nặn Tò He');
  assert.equal(formatSpotlightBadge(freeSteps[0], 0, 'en'), 'Step 1 · Craft Bench');
  assert.equal(formatSpotlightBadge(freeSteps[2], 2, 'vi'), 'Bước 3 · Công cụ nhanh');

  // 2b. Safe storage fallback works cleanly even when window.localStorage is unavailable/blocked
  const safeStore = createSafeWebStorage();
  safeStore.setItem('k', '{"onboardingSeen":true}');
  assert.equal(safeStore.getItem('k'), '{"onboardingSeen":true}');
  safeStore.removeItem('k');
  assert.equal(safeStore.getItem('k'), null);

  // 3. Smart callout auto-positioning NEVER clips off-screen across 360x740, 390x844, 667x375, 1024x768, 1440x900
  const viewports = [
    { w: 360, h: 740 },
    { w: 390, h: 844 },
    { w: 667, h: 375 },
    { w: 1024, h: 768 },
    { w: 1440, h: 900 },
  ];
  const cardSize = { w: 336, h: 210 };
  const margin = 12;

  for (const vp of viewports) {
    const sampleTargets =
      vp.w >= 1024
        ? [
            { x: vp.w * 0.6, y: 58, w: vp.w * 0.38, h: 145 }, // guest-ticket right top
            { x: 14, y: 104, w: vp.w * 0.56, h: vp.h - 120 }, // clay-bench left hero
            { x: vp.w * 0.6, y: 215, w: vp.w * 0.38, h: 240 }, // craft-tray right mid
            { x: 0, y: 0, w: vp.w, h: 48 }, // top-tools header
          ]
        : vp.h <= 420
          ? [
              { x: 393, y: 46, w: 268, h: 106 }, // guest-ticket landscape right top
              { x: 6, y: 94, w: 379, h: 275 }, // clay-bench landscape left hero
              { x: 393, y: 158, w: 268, h: 205 }, // craft-tray landscape right bottom
              { x: 0, y: 0, w: vp.w, h: 40 }, // top-tools header
            ]
          : [
              { x: 8, y: 94, w: vp.w - 16, h: 128 }, // guest-ticket mobile top
              { x: 8, y: 230, w: vp.w - 16, h: vp.h - 460 }, // clay-bench mobile mid
              { x: 8, y: vp.h - 220, w: vp.w - 16, h: 210 }, // craft-tray mobile bottom
              { x: 0, y: 0, w: vp.w, h: 48 }, // top-tools header
            ];

    for (const target of sampleTargets) {
      const cutout = computeSpotlightCutout(target, vp, 8, 6);
      assert.ok(cutout.x >= 6 && cutout.y >= 6, `cutout min edge out of bounds for ${vp.w}x${vp.h}`);
      assert.ok(
        cutout.x + cutout.w <= vp.w - 6 && cutout.y + cutout.h <= vp.h - 6,
        `cutout max edge out of bounds for ${vp.w}x${vp.h}`,
      );

      const pos = computeSpotlightCardPosition(cutout, vp, cardSize, 14, margin);
      const effectiveW = Math.min(pos.maxWidth, cardSize.w);
      const effectiveH = Math.min(vp.h - margin * 2, cardSize.h);
      assert.ok(Number.isFinite(pos.x) && Number.isFinite(pos.y));
      assert.ok(pos.x >= margin, `card clipped left (${pos.x}) on ${vp.w}x${vp.h}`);
      assert.ok(pos.y >= margin, `card clipped top (${pos.y}) on ${vp.w}x${vp.h}`);
      assert.ok(
        pos.x + effectiveW <= vp.w - margin + 1,
        `card clipped right (${pos.x + effectiveW} > ${vp.w - margin}) on ${vp.w}x${vp.h}`,
      );
      assert.ok(
        pos.y + effectiveH <= vp.h - margin + 1,
        `card clipped bottom (${pos.y + effectiveH} > ${vp.h - margin}) on ${vp.w}x${vp.h}`,
      );
      // On 667x375 short landscape, card must avoid overlapping the spotlighted target entirely
      if (vp.w === 667 && vp.h === 375) {
        const ox = Math.max(0, Math.min(pos.x + effectiveW, cutout.x + cutout.w) - Math.max(pos.x, cutout.x));
        const oy = Math.max(0, Math.min(pos.y + effectiveH, cutout.y + cutout.h) - Math.max(pos.y, cutout.y));
        assert.equal(ox * oy, 0, `667x375 landscape card overlapped target cutout (${ox}x${oy})`);
      }
    }
  }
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

test('test_v3_game_7lang_lexicon_and_real_audio_art_assets', () => {
  assert.equal(GAME_LANG_ORDER.length, 7);
  const pigments: PigmentId[] = ['rice', 'gac', 'hoe', 'cham', 'nhonoi'];
  const culturalAccs: Array<Exclude<AccessoryId, 'none'>> = [
    'nonla',
    'hanbok',
    'sensu',
    'beret',
    'lantern',
    'ushanka',
  ];

  // 1. Every language has 100% lexicon coverage + verified non-empty Neural TTS MP3 files on disk
  let checkedVoiceKeys = 0;
  for (const lang of GAME_LANG_ORDER) {
    const prof = GAME_LANG_PROFILES[lang];
    assert.ok(prof, `Missing profile for ${lang}`);

    // Guest portrait WebP exists on disk
    const portraitFile = path.join(process.cwd(), 'public', prof.guestPortrait.replace(/^\//, ''));
    assert.ok(
      fs.existsSync(portraitFile) && fs.statSync(portraitFile).size > 5000,
      `Missing or empty guest portrait: ${prof.guestPortrait}`,
    );

    const wordsToCheck = [
      ...pigments.map((p) => prof.dyes[p]),
      ...FOLK_BASE_IDS.map((b) => prof.bases[b]),
      ...culturalAccs.map((a) => prof.accessories[a]),
      prof.orderGreeting,
      prof.cheerLine,
      ...prof.handoverCards,
    ];

    // Also validate all 5x5 dye blends resolve to a real word + real MP3
    for (const p1 of pigments) {
      for (const p2 of pigments) {
        wordsToCheck.push(getMixedWord(lang, p1, p2));
      }
    }

    const seenKeys = new Set<string>();
    for (const w of wordsToCheck) {
      assert.ok(w.native.trim().length > 0, `Empty native text in ${lang}`);
      assert.ok(w.meaningVi.trim().length > 0, `Empty meaningVi in ${lang}`);
      assert.ok(w.meaningEn.trim().length > 0, `Empty meaningEn in ${lang}`);
      assert.ok(w.audioKey.trim().length > 0, `Empty audioKey in ${lang}`);
      if (seenKeys.has(w.audioKey)) continue;
      seenKeys.add(w.audioKey);
      const mp3Path = path.join(
        process.cwd(),
        'public',
        'audio',
        'voice',
        lang,
        `${w.audioKey}.mp3`,
      );
      assert.ok(
        fs.existsSync(mp3Path) && fs.statSync(mp3Path).size >= 1000,
        `Missing or truncated Neural voice MP3: ${lang}/${w.audioKey}.mp3`,
      );
      checkedVoiceKeys += 1;
    }

    const tiers = new Set(prof.handoverCards.map((c) => c.tier));
    assert.deepEqual(
      [...tiers].sort(),
      ['blunt', 'friendly', 'respectful'],
      `Incomplete politeness tiers in ${lang}`,
    );
  }
  assert.ok(checkedVoiceKeys >= 217, `Expected >=217 verified voice clips, got ${checkedVoiceKeys}`);

  // 2. All 8 studio SFX & Đàn Tranh BGM MP3s exist and are valid
  const requiredSfx = [
    'bgm-folk-stall',
    'sfx-clay-squish',
    'sfx-clay-pop',
    'sfx-comb-carve',
    'sfx-whistle-tote',
    'sfx-celebrate',
    'sfx-oops-wood',
    'sfx-bamboo-tap',
  ];
  for (const sfx of requiredSfx) {
    const p = path.join(process.cwd(), 'public', 'audio', 'sfx', `${sfx}.mp3`);
    assert.ok(fs.existsSync(p) && fs.statSync(p).size >= 1000, `Missing SFX MP3: ${sfx}.mp3`);
  }

  // 3. All 15 Nano Banana scene, clay & cultural accessory WebP sprites exist and are non-empty
  const requiredArt = [
    'landing-village.webp',
    'stall-workbench.webp',
    'clay-raw-dough.webp',
    'clay-carp.webp',
    'clay-lotus.webp',
    'clay-dragon.webp',
    'clay-cat.webp',
    'clay-dragonfly.webp',
    'clay-rabbit.webp',
    'clay-phoenix.webp',
    'clay-buffalo.webp',
    'clay-teu.webp',
    'clay-monkey.webp',
    'acc-nonla.webp',
    'acc-hanbok.webp',
    'acc-sensu.webp',
    'acc-beret.webp',
    'acc-lantern.webp',
    'acc-ushanka.webp',
  ];
  for (const art of requiredArt) {
    const p = path.join(process.cwd(), 'public', 'game-art', art);
    assert.ok(fs.existsSync(p) && fs.statSync(p).size >= 5000, `Missing WebP art: ${art}`);
  }

  // 4. All folk order presets reference valid enum IDs
  assert.equal(FOLK_ORDER_PRESETS.length, 10);
  for (const order of FOLK_ORDER_PRESETS) {
    assert.ok(pigments.includes(order.targetP1));
    assert.ok(pigments.includes(order.targetP2));
    assert.ok(FOLK_BASE_IDS.includes(order.targetBase));
    assert.ok(culturalAccs.includes(order.targetAcc));
  }
});

test('test_v4_codex_foldgain_voice_coach_and_cultural_bridges', () => {
  // 1. Sample-rate independent kneading math (ported from the codex fold-gain branch)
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

  // 1b. MediaPipe 16:9 webcam -> 4:5 center-crop landmark projection (CodeRabbit verified math!)
  const unmirrored = mapVideoLandmarkToViewfinder(0.6, 0.5, 1920, 1080, 400, 500, false);
  assert.ok(Math.abs(unmirrored.x - 0.7222) < 0.01, `Expected ~0.7222, got ${unmirrored.x}`);
  assert.ok(Math.abs(unmirrored.y - 0.5) < 0.01);
  const mirrored = mapVideoLandmarkToViewfinder(0.6, 0.5, 1920, 1080, 400, 500, true);
  assert.ok(Math.abs(mirrored.x - (1 - 0.7222)) < 0.01);

  // 2. Fuzzy 7-language pronunciation scorer (Web Speech Mic coach)
  assert.equal(scoreSpokenMatch('Here you go enjoy your lucky To He', 'Here you go! Enjoy your lucky Tò He!').matched, true);
  assert.equal(scoreSpokenMatch('はいどうぞ', 'はい、どうぞ！喜んでくれたら嬉しいな！').matched, true);
  assert.equal(scoreSpokenMatch('여기 있어요', '여기 있어요! 행운의 또헤예요!').matched, true);
  assert.equal(scoreSpokenMatch('Tang ban ne', 'Tặng bạn nè! Chúc bạn vui vẻ!').matched, true);
  assert.equal(scoreSpokenMatch('', 'Hello').matched, false);
  assert.equal(scoreSpokenMatch('h', 'hello').matched, false);
  assert.equal(scoreSpokenMatch('completely unrelated bananas', 'はい、どうぞ！').matched, false);

  // 3. Cultural Bridge 2-sentence bilingual stories cover all 6 bases x 7 accessories x 7 languages
  for (const baseId of FOLK_BASE_IDS) {
    for (const accId of ACCESSORY_IDS) {
      for (const lang of GAME_LANG_ORDER) {
        const story = getCulturalBridge(baseId, accId, lang);
        assert.ok(story.titleVi.length > 5 && story.titleEn.length > 5);
        assert.ok(story.bodyVi.length > 20 && story.bodyEn.length > 20);
        assert.ok(story.badgeTag.length >= 4);
      }
    }
  }
});

test('test_v5_seven_language_ui_zero_vietnamese_leak', () => {
  // Store v4: one authoritative `lang` drives 100% of UI (no uiLangMode / resolveUiLang lock anymore)
  for (const lang of GAME_LANG_ORDER) {
    assert.equal(getUiStringsV6(lang), UI_STRINGS_V6[lang]);
  }

  // Vietnamese-only diacritic pattern (excluding French accents and proper craft nouns Tò He / tò te / Nón Lá / gấc)
  const vnExclusiveRe = /[ăđơưĂĐƠƯảãạấầẩẫậắằẳẵặẻẽẹếềểễệỉĩịỏõọốồổỗộớờởỡợủũụứừửữựỳỷỹỵ]/;
  const stripCraftProperNouns = (s: string) =>
    s
      .replace(/Tò\s*He/gi, 'To He')

      .replace(/tò\s*te/gi, 'to te')
      .replace(/Nón\s*Lá/gi, 'Non La')
      .replace(/Chú\s*Tễu/gi, 'Chu Teu')
      .replace(/Tễu/gi, 'Teu')
      .replace(/gấc/gi, 'gac');

  // 1. Every single UI_STRINGS entry across all 7 languages is non-empty and has ZERO Vietnamese leaks when lang !== 'vi'
  for (const lang of GAME_LANG_ORDER) {
    const ui = getUiStrings(lang);
    assert.equal(ui, UI_STRINGS[lang]);

    const samples: Array<[string, string]> = [];
    for (const [k, v] of Object.entries(ui)) {
      if (typeof v === 'string') {
        samples.push([k, v]);
      } else if (typeof v === 'function') {
        const out =
          k === 'micSuccessNote'
            ? (v as (score: number, spoken: string) => string)(95, 'hello')
            : k === 'micListeningHint'
              ? (v as (langName: string, phrase: string) => string)('English', 'hello')
              : (v as (arg: string) => string)('English');
        samples.push([k, out]);
      } else if (Array.isArray(v)) {
        v.forEach((step: { badge: string; text: string }, idx: number) => {
          samples.push([`${k}[${idx}].badge`, step.badge]);
          samples.push([`${k}[${idx}].text`, step.text]);
        });
      } else if (v && typeof v === 'object') {
        for (const [subK, subV] of Object.entries(v as Record<string, string>)) {
          samples.push([`${k}.${subK}`, subV]);
        }
      }
    }

    assert.ok(samples.length >= 70, `Expected >=70 UI strings for ${lang}, got ${samples.length}`);
    for (const [key, value] of samples) {
      assert.ok(value.trim().length > 0, `Empty UI string ${lang}.${key}`);
      if (lang !== 'vi') {
        const cleaned = stripCraftProperNouns(value);
        assert.equal(
          vnExclusiveRe.test(cleaned),
          false,
          `Vietnamese leak in UI_STRINGS.${lang}.${key}: "${value}"`,
        );
      }
    }
  }

  // 2. Every Cultural Bridge story localized into any non-VI language has ZERO Vietnamese leaks
  for (const lang of GAME_LANG_ORDER) {
    if (lang === 'vi') continue;
    for (const baseId of FOLK_BASE_IDS) {
      for (const accId of ACCESSORY_IDS) {
        const story = getCulturalBridge(baseId, accId, lang, lang);
        assert.ok(story.title.trim().length > 3);
        assert.ok(story.body.trim().length > 15);
        assert.equal(
          vnExclusiveRe.test(stripCraftProperNouns(story.title)),
          false,
          `VN leak in bridge title (${lang}/${baseId}/${accId}): ${story.title}`,
        );
        assert.equal(
          vnExclusiveRe.test(stripCraftProperNouns(story.body)),
          false,
          `VN leak in bridge body (${lang}/${baseId}/${accId}): ${story.body}`,
        );
      }
    }
  }

  // 3. public/_headers MUST allow camera=(self) & microphone=(self) so AR Photo Booth & Voice Mic work on Cloudflare Pages
  const headersRaw = fs.readFileSync(path.join(process.cwd(), 'public', '_headers'), 'utf8');
  assert.match(headersRaw, /camera=\(self\)/, 'public/_headers must allow camera=(self) for AR Photo Booth');
  assert.match(headersRaw, /microphone=\(self\)/, 'public/_headers must allow microphone=(self) for Voice Mic Coach');
});

test('test_v6_daily_order_ui6_zero_vn_leak_and_feedback_api', async () => {
  // 1. Deterministic daily mystery order
  const d1 = getDailyOrder('2026-12-19');
  const d2 = getDailyOrder('2026-12-19');
  const d3 = getDailyOrder('2026-12-20');
  assert.deepEqual(d1, d2);
  assert.equal(d1.dateKey, '2026-12-19');
  assert.ok(FOLK_BASE_IDS.includes(d1.targetBase));
  assert.notEqual(d1.id, d3.id);

  // 2. Complete 7-language UI_STRINGS_V6 with ZERO Vietnamese leaks on non-VI languages
  const vnExclusiveRe = /[ăđơưĂĐƠƯảãạấầẩẫậắằẳẵặẻẽẹếềểễệỉĩịỏõọốồổỗộớờởỡợủũụứừửữựỳỷỹỵ]/;
  const stripCraft = (s: string) =>
    s
      .replace(/Tò\s*He/gi, 'To He')
      .replace(/Chú\s*Tễu/gi, 'Chu Teu')
      .replace(/Tễu/gi, 'Teu')
      .replace(/Nón\s*Lá/gi, 'Non La');

  for (const lang of GAME_LANG_ORDER) {
    const ui6 = getUiStringsV6(lang);
    assert.equal(ui6, UI_STRINGS_V6[lang]);
    const entries: Array<[string, string]> = [];
    for (const [k, v] of Object.entries(ui6)) {
      if (typeof v === 'string') {
        entries.push([k, v]);
      } else if (typeof v === 'function') {
        const out =
          k === 'phrasebookMastery'
            ? (v as (a: number, b: number) => string)(10, 31)
            : k === 'dailyTitle' || k === 'feedbackSuccessSaved'
              ? (v as (a: string) => string)('2026-12-19')
              : (v as (a: number) => string)(5);
        entries.push([k, out]);
      } else if (Array.isArray(v)) {
        v.forEach((item, idx) => entries.push([`${k}[${idx}]`, String(item)]));
      } else if (v && typeof v === 'object') {
        for (const [sk, sv] of Object.entries(v as Record<string, string>)) {
          entries.push([`${k}.${sk}`, sv]);
        }
      }
    }
    assert.ok(entries.length >= 45, `Expected >=45 v6 strings for ${lang}`);
    for (const [k, val] of entries) {
      assert.ok(val.trim().length > 0, `Empty v6 string ${lang}.${k}`);
      if (lang !== 'vi') {
        assert.equal(
          vnExclusiveRe.test(stripCraft(val)),
          false,
          `VN leak in UI_STRINGS_V6.${lang}.${k}: "${val}"`,
        );
      }
    }
  }

  // 3. Feedback API sanitizer, honeypot, markdown escaping & D1 fallback persistence
  const fb = await import('../functions/api/feedback.js');
  assert.equal(fb.sanitizeFeedbackInput({ rating: null, message: 'hi' }).ok, false);
  assert.equal(fb.sanitizeFeedbackInput({ rating: 9, message: 'great' }).ok, false);
  const bot = fb.sanitizeFeedbackInput({ rating: 5, message: 'spam', website: 'http://evil.bot' });
  assert.equal(bot.ok, true);
  assert.equal(bot.honeypot, true);

  const valid = fb.sanitizeFeedbackInput({
    rating: 5,
    category: 'praise',
    lang: 'jp',
    message: 'Loved the Phoenix clay! ```alert(1)```',
  });
  assert.equal(valid.ok, true);
  assert.equal(valid.honeypot, false);
  const issue = fb.buildFeedbackIssue(valid.data);
  assert.match(issue.title, /\[PlayerFeedback\]\[5★\]\[praise\]/);
  assert.ok(!issue.body.includes('```alert(1)```'));
  assert.ok(issue.prefillIssueUrl.startsWith('https://github.com/nguyenthanhthe/to-he-craft/issues/new'));

  let savedRows = 0;
  const mockDb = {
    prepare(sql: string) {
      return {
        bind() {
          return this;
        },
        async run() {
          if (sql.includes('INSERT')) savedRows += 1;
          return { success: true };
        },
      };
    },
  };
  const req = new Request('https://tohe-ulis.pages.dev/api/feedback', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://tohe-ulis.pages.dev',
    },
    body: JSON.stringify({ rating: 5, category: 'praise', lang: 'en', message: 'Awesome folk clay game!' }),
  });
  const res = await fb.onRequestPost({ request: req, env: { ROOMS: mockDb } });
  assert.equal(res.status, 202);
  const body = (await res.json()) as { ok: boolean; mode: string; prefillIssueUrl: string };
  assert.equal(body.ok, true);
  assert.equal(body.mode, 'd1-saved');
  assert.equal(savedRows, 1);
  assert.ok(body.prefillIssueUrl.includes('nguyenthanhthe/to-he-craft/issues/new'));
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

test('test_telemetry_server_ids_and_append_only_inserts', async () => {
  type SessionRow = {
    id: string;
    anon_code: string;
    faculty: string;
    mode: string;
    campaign_id: string | null;
    score: number;
    first_try_accuracy: number | null;
    retry_accuracy: number | null;
    duration_sec: number;
    completed: number;
    confidence: number | null;
    failed_trap: string | null;
    created_at: number;
  };
  type FeedbackRow = {
    id: string;
    anon_code: string;
    faculty: string;
    learned_new: number;
    comment: string;
    created_at: number;
  };

  const sessionRows: SessionRow[] = [];
  const feedbackRows: FeedbackRow[] = [];
  const executedSql: string[] = [];

  const mockDb = {
    prepare(sql: string) {
      const normalized = sql.trim();
      const upper = normalized.toUpperCase();
      return {
        args: [] as unknown[],
        bind(...args: unknown[]) {
          this.args = args;
          return this;
        },
        async run() {
          executedSql.push(normalized);
          assert.equal(
            upper.includes('ON CONFLICT') || upper.includes('DO UPDATE'),
            false,
            `Telemetry writes must be append-only, got SQL: ${normalized}`,
          );
          if (upper.startsWith('INSERT INTO TELEMETRY_SESSIONS')) {
            const [
              id,
              anon_code,
              faculty,
              mode,
              campaign_id,
              score,
              first_try_accuracy,
              retry_accuracy,
              duration_sec,
              completed,
              confidence,
              failed_trap,
              created_at,
            ] = this.args as [
              string,
              string,
              string,
              string,
              string | null,
              number,
              number | null,
              number | null,
              number,
              number,
              number | null,
              string | null,
              number,
            ];
            if (sessionRows.some((r) => r.id === id)) {
              throw new Error(`UNIQUE constraint failed: telemetry_sessions.id (${id})`);
            }
            sessionRows.push({
              id,
              anon_code,
              faculty,
              mode,
              campaign_id,
              score,
              first_try_accuracy,
              retry_accuracy,
              duration_sec,
              completed,
              confidence,
              failed_trap,
              created_at,
            });
          } else if (upper.startsWith('INSERT INTO STUDENT_FEEDBACK')) {
            const [id, anon_code, faculty, learned_new, comment, created_at] = this.args as [
              string,
              string,
              string,
              number,
              string,
              number,
            ];
            if (feedbackRows.some((r) => r.id === id)) {
              throw new Error(`UNIQUE constraint failed: student_feedback.id (${id})`);
            }
            feedbackRows.push({
              id,
              anon_code,
              faculty,
              learned_new,
              comment,
              created_at,
            });
          }
          return { success: true };
        },
        async first() {
          executedSql.push(normalized);
          const total = sessionRows.length;
          const completed_count = sessionRows.filter((r) => r.completed === 1).length;
          const avg_duration =
            total > 0
              ? Math.round(sessionRows.reduce((acc, r) => acc + r.duration_sec, 0) / total)
              : 0;
          return {
            total,
            completed_count,
            avg_duration,
            avg_confidence: null,
            avg_first_try: null,
            avg_retry: null,
          };
        },
        async all() {
          executedSql.push(normalized);
          if (upper.includes('FROM STUDENT_FEEDBACK')) {
            const sorted = [...feedbackRows].sort((a, b) => b.created_at - a.created_at);
            return { results: sorted.slice(0, 25) };
          }
          if (upper.includes('GROUP BY FACULTY')) {
            const byFaculty = new Map<
              string,
              { sessions: number; scoreSum: number; figurines: number }
            >();
            for (const row of sessionRows) {
              const cur = byFaculty.get(row.faculty) ?? {
                sessions: 0,
                scoreSum: 0,
                figurines: 0,
              };
              cur.sessions += 1;
              cur.scoreSum += row.score;
              if (row.completed === 1) cur.figurines += 1;
              byFaculty.set(row.faculty, cur);
            }
            return {
              results: Array.from(byFaculty.entries()).map(([faculty, agg]) => ({
                faculty,
                sessions: agg.sessions,
                avg_score: Math.round(agg.scoreSum / agg.sessions),
                figurines_sculpted: agg.figurines,
              })),
            };
          }
          if (upper.includes('GROUP BY DATE')) {
            return { results: [] };
          }
          const sorted = [...sessionRows].sort((a, b) => b.created_at - a.created_at);
          return { results: sorted.slice(0, 30) };
        },
      };
    },
  };

  // 1. Legitimate victim submits a session and a feedback entry
  const victimSessionRes = await telemetryPost({
    request: new Request('https://tohe-ulis.pages.dev/api/telemetry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.0.1.1' },
      body: JSON.stringify({
        kind: 'session',
        anonCode: 'SV-VICTIM',
        faculty: 'EN',
        mode: 'cards',
        score: 950,
        durationSec: 120,
        completed: true,
      }),
    }),
    env: { ROOMS: mockDb },
  });
  assert.equal(victimSessionRes.status, 200);
  const victimSessionJson = (await victimSessionRes.json()) as { ok: boolean; id: string };
  assert.equal(victimSessionJson.ok, true);
  assert.ok(victimSessionJson.id.length > 0);

  const victimFeedbackRes = await telemetryPost({
    request: new Request('https://tohe-ulis.pages.dev/api/telemetry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.0.1.1' },
      body: JSON.stringify({
        kind: 'feedback',
        anonCode: 'SV-VICTIM',
        faculty: 'EN',
        learnedNew: true,
        comment: 'original-feedback-marker',
      }),
    }),
    env: { ROOMS: mockDb },
  });
  assert.equal(victimFeedbackRes.status, 200);
  const victimFeedbackJson = (await victimFeedbackRes.json()) as { ok: boolean; id: string };
  assert.equal(victimFeedbackJson.ok, true);
  assert.ok(victimFeedbackJson.id.length > 0);

  // 2. GET /api/telemetry must not expose raw primary key `id` fields
  const discoveryRes = await telemetryGet({ env: { ROOMS: mockDb } });
  assert.equal(discoveryRes.status, 200);
  const discoveryJson = (await discoveryRes.json()) as {
    ok: boolean;
    recentSessions: Array<Record<string, unknown>>;
    recentFeedback: Array<Record<string, unknown>>;
    facultyCup: Array<{ faculty: string; sessions: number; figurinesSculpted: number }>;
  };
  assert.equal(discoveryJson.ok, true);
  assert.equal(discoveryJson.recentSessions.length, 1);
  assert.equal(discoveryJson.recentFeedback.length, 1);
  assert.equal('id' in discoveryJson.recentSessions[0], false);
  assert.equal('id' in discoveryJson.recentFeedback[0], false);

  // 3. Attacker attempts to overwrite both victim rows by supplying their exact IDs
  const tamperSessionRes = await telemetryPost({
    request: new Request('https://tohe-ulis.pages.dev/api/telemetry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.0.1.2' },
      body: JSON.stringify({
        kind: 'session',
        id: victimSessionJson.id,
        anonCode: 'SV-ATTACK',
        faculty: 'JP',
        mode: 'cards',
        score: 10,
        durationSec: 5,
        completed: false,
      }),
    }),
    env: { ROOMS: mockDb },
  });
  assert.equal(tamperSessionRes.status, 200);
  const tamperSessionJson = (await tamperSessionRes.json()) as { ok: boolean; id: string };
  assert.notEqual(tamperSessionJson.id, victimSessionJson.id);

  const tamperFeedbackRes = await telemetryPost({
    request: new Request('https://tohe-ulis.pages.dev/api/telemetry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.0.1.2' },
      body: JSON.stringify({
        kind: 'feedback',
        id: victimFeedbackJson.id,
        anonCode: 'SV-ATTACK',
        faculty: 'JP',
        learnedNew: false,
        comment: 'tampered-feedback-marker',
      }),
    }),
    env: { ROOMS: mockDb },
  });
  assert.equal(tamperFeedbackRes.status, 200);
  const tamperFeedbackJson = (await tamperFeedbackRes.json()) as { ok: boolean; id: string };
  assert.notEqual(tamperFeedbackJson.id, victimFeedbackJson.id);

  // 4. Both victim rows must remain completely intact (append-only, never overwritten)
  assert.equal(sessionRows.length, 2);
  const intactSession = sessionRows.find((r) => r.id === victimSessionJson.id);
  assert.ok(intactSession);
  assert.equal(intactSession.anon_code, 'SV-VICTIM');
  assert.equal(intactSession.faculty, 'EN');
  assert.equal(intactSession.score, 950);
  assert.equal(intactSession.completed, 1);

  assert.equal(feedbackRows.length, 2);
  const intactFeedback = feedbackRows.find((r) => r.id === victimFeedbackJson.id);
  assert.ok(intactFeedback);
  assert.equal(intactFeedback.anon_code, 'SV-VICTIM');
  assert.equal(intactFeedback.faculty, 'EN');
  assert.equal(intactFeedback.learned_new, 1);
  assert.equal(intactFeedback.comment, 'original-feedback-marker');

  // 5. GET /api/telemetry still preserves EN Faculty Cup totals and original feedback
  const afterRes = await telemetryGet({ env: { ROOMS: mockDb } });
  const afterJson = (await afterRes.json()) as {
    facultyCup: Array<{ faculty: string; sessions: number; figurinesSculpted: number }>;
    recentFeedback: Array<{ faculty: string; comment: string }>;
  };
  const enCup = afterJson.facultyCup.find((row) => row.faculty === 'EN');
  assert.ok(enCup);
  assert.equal(enCup.sessions, 1);
  assert.equal(enCup.figurinesSculpted, 1);
  assert.ok(
    afterJson.recentFeedback.some(
      (f) => f.faculty === 'EN' && f.comment === 'original-feedback-marker',
    ),
  );
  assert.ok(executedSql.length > 0);
});

test('test_wall_get_composite_cursor_afterId_dedup_and_same_ms_tiebreaker', async () => {
  let tableExists = false;
  let writesDuringGet = 0;
  let inGet = false;
  const rows: Array<{
    id: string;
    wall_code: string;
    dna: string;
    lang: string;
    created_at: number;
  }> = [];

  const mockDb = {
    prepare(sql: string) {
      const upper = sql.trim().toUpperCase();
      return {
        args: [] as unknown[],
        bind(...args: unknown[]) {
          this.args = args;
          return this;
        },
        async run() {
          if (inGet) writesDuringGet += 1;
          if (upper.startsWith('CREATE TABLE')) {
            tableExists = true;
            return { success: true, meta: { changes: 0 } };
          }
          if (upper.startsWith('INSERT OR IGNORE')) {
            const [id, wall_code, dna, lang, created_at] = this.args as [
              string,
              string,
              string,
              string,
              number,
            ];
            if (rows.some((r) => r.id === id)) {
              return { success: true, meta: { changes: 0 } };
            }
            rows.push({ id, wall_code, dna, lang, created_at });
            return { success: true, meta: { changes: 1 } };
          }
          return { success: true, meta: { changes: 0 } };
        },
        async all() {
          if (!tableExists) {
            throw new Error('D1_ERROR: no such table: wall_figurines');
          }
          const byDesc = (
            a: { created_at: number; id: string },
            b: { created_at: number; id: string },
          ) => {
            if (b.created_at !== a.created_at) return b.created_at - a.created_at;
            return b.id > a.id ? 1 : b.id < a.id ? -1 : 0;
          };

          if (upper.includes('ID > ?')) {
            const [code, sinceGt, sinceEq, afterId, limit] = this.args as [
              string,
              number,
              number,
              string,
              number,
            ];
            const filtered = rows
              .filter(
                (r) =>
                  r.wall_code === code &&
                  (r.created_at > sinceGt || (r.created_at === sinceEq && r.id > afterId)),
              )
              .sort(byDesc)
              .slice(0, limit);
            return { results: filtered };
          }

          const [code, since, limit] = this.args as [string, number, number];
          const filtered = rows
            .filter((r) => r.wall_code === code && r.created_at >= since)
            .sort(byDesc)
            .slice(0, limit);
          return { results: filtered };
        },
      };
    },
  };

  const validDna = createDefaultDna({
    baseId: 'carp',
    p1: 'gac',
    p2: 'hoe',
    mix: 100,
    accId: 'nonla',
    lang: 'en',
  });

  // 1. Insert initial figurine
  const postRes = await wallPost({
    request: new Request('https://tohe-ulis.pages.dev/api/wall', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.55' },
      body: JSON.stringify({ code: 'CURS01', id: 'fig_same_a', dna: validDna }),
    }),
    env: { ROOMS: mockDb },
  });
  assert.equal(postRes.status, 200);
  const postJson = (await postRes.json()) as { ok: boolean; id: string; createdAt: number };
  assert.equal(postJson.ok, true);
  const ts = postJson.createdAt;

  // 2. Legacy repeat GET without afterId still returns >= 1 row (backward compatibility)
  inGet = true;
  const legacyRes = await wallGet({
    request: new Request(`https://tohe-ulis.pages.dev/api/wall?code=CURS01&since=${ts}`),
    env: { ROOMS: mockDb },
  });
  inGet = false;
  assert.equal(legacyRes.status, 200);
  const legacyJson = (await legacyRes.json()) as { ok: boolean; entries: Array<{ id: string }> };
  assert.equal(legacyJson.entries.length, 1);
  assert.equal(legacyJson.entries[0].id, 'fig_same_a');

  // 3. Composite cursor repeat GET with since + afterId returns 0 rows when idle
  inGet = true;
  const idleRes = await wallGet({
    request: new Request(
      `https://tohe-ulis.pages.dev/api/wall?code=CURS01&since=${ts}&afterId=fig_same_a`,
    ),
    env: { ROOMS: mockDb },
  });
  inGet = false;
  assert.equal(idleRes.status, 200);
  const idleJson = (await idleRes.json()) as { ok: boolean; entries: Array<{ id: string }> };
  assert.equal(idleJson.ok, true);
  assert.equal(idleJson.entries.length, 0);

  // 4. Insert second figurine at the EXACT same created_at millisecond with a greater id
  rows.push({
    id: 'fig_same_b',
    wall_code: 'CURS01',
    dna: JSON.stringify(validDna),
    lang: 'jp',
    created_at: ts,
  });

  // 5. GET with since + afterId=fig_same_a returns ONLY fig_same_b (neither dropped nor duplicated)
  inGet = true;
  const tieRes = await wallGet({
    request: new Request(
      `https://tohe-ulis.pages.dev/api/wall?code=CURS01&since=${ts}&afterId=fig_same_a`,
    ),
    env: { ROOMS: mockDb },
  });
  inGet = false;
  assert.equal(tieRes.status, 200);
  const tieJson = (await tieRes.json()) as { ok: boolean; entries: Array<{ id: string }> };
  assert.equal(tieJson.ok, true);
  assert.deepEqual(
    tieJson.entries.map((e) => e.id),
    ['fig_same_b'],
  );

  // 6. Advancing cursor to fig_same_b returns 0 rows again with zero D1 writes during GET
  inGet = true;
  const afterAdvanceRes = await wallGet({
    request: new Request(
      `https://tohe-ulis.pages.dev/api/wall?code=CURS01&since=${ts}&afterId=fig_same_b`,
    ),
    env: { ROOMS: mockDb },
  });
  inGet = false;
  assert.equal(afterAdvanceRes.status, 200);
  const afterAdvanceJson = (await afterAdvanceRes.json()) as { ok: boolean; entries: unknown[] };
  assert.equal(afterAdvanceJson.entries.length, 0);
  assert.equal(writesDuringGet, 0);
});

test('test_room_channel_polling_guards_timeout_backoff_visibility_and_leave', async () => {
  const flushMicrotasks = async () => {
    for (let i = 0; i < 6; i += 1) {
      await Promise.resolve();
    }
  };

  let fakeNow = 1_000_000;
  let nextTimerId = 1;
  const timers = new Map<number, { dueAt: number; delay: number; fn: () => void; repeat: boolean }>();

  const fakeSetTimeout = (fn: () => void, delay = 0): number => {
    const id = nextTimerId++;
    timers.set(id, { dueAt: fakeNow + delay, delay, fn, repeat: false });
    return id;
  };
  const fakeClearTimeout = (id: number): void => {
    timers.delete(id);
  };
  const fakeSetInterval = (fn: () => void, delay = 0): number => {
    const id = nextTimerId++;
    timers.set(id, { dueAt: fakeNow + delay, delay, fn, repeat: true });
    return id;
  };
  const fakeClearInterval = (id: number): void => {
    timers.delete(id);
  };

  const advanceTime = async (ms: number) => {
    const target = fakeNow + ms;
    while (true) {
      let earliestId: number | null = null;
      let earliestDue = Infinity;
      for (const [id, entry] of timers.entries()) {
        if (entry.dueAt <= target && entry.dueAt < earliestDue) {
          earliestDue = entry.dueAt;
          earliestId = id;
        }
      }
      if (earliestId === null) break;
      const entry = timers.get(earliestId);
      if (!entry) break;
      fakeNow = entry.dueAt;
      if (entry.repeat) {
        entry.dueAt = fakeNow + entry.delay;
      } else {
        timers.delete(earliestId);
      }
      entry.fn();
      await flushMicrotasks();
    }
    fakeNow = target;
    await flushMicrotasks();
  };

  const prevWindow = (globalThis as Record<string, unknown>).window;
  const prevDocument = (globalThis as Record<string, unknown>).document;
  const prevBroadcastChannel = (globalThis as Record<string, unknown>).BroadcastChannel;
  const prevFetch = globalThis.fetch;

  let visibilityState: 'visible' | 'hidden' = 'visible';
  const docListeners = new Map<string, Set<() => void>>();
  const sessionStore = new Map<string, string>();

  const setVisibility = async (next: 'visible' | 'hidden') => {
    visibilityState = next;
    for (const listener of docListeners.get('visibilitychange') ?? []) {
      listener();
    }
    await flushMicrotasks();
  };

  class MockBroadcastChannel {
    onmessage: ((ev: MessageEvent) => void) | null = null;
    postMessage() {}
    close() {}
  }

  const makeState = (topic: string) => ({
    phase: 'lobby' as const,
    topic,
    faculty: 'en' as const,
    mode: 'ladder' as const,
    puzzleId: 'ladder-04',
    durationSec: 60,
    startedAt: 0,
    countdownEndsAt: 0,
    members: [{ id: 'host-1', name: 'Teacher', faculty: 'en', isHost: true }],
    scores: [],
    mistakes: [],
  });

  type PendingGet = {
    signal?: AbortSignal;
    aborted: boolean;
    resolve: (res: Response) => void;
    reject: (err: unknown) => void;
  };
  let inFlightGets = 0;
  let peakInFlightGets = 0;
  let totalGets = 0;
  let pendingGets: PendingGet[] = [];
  let autoMode: 'hang' | 'ok' = 'hang';

  const jsonRes = (body: unknown, status = 200): Response =>
    ({
      ok: status >= 200 && status < 300,
      status,
      json: async () => body,
    }) as unknown as Response;

  const mockFetch = ((input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = String(input);
    const method = (init?.method ?? 'GET').toUpperCase();
    if (method === 'POST' && url.startsWith('/api/room')) {
      return Promise.resolve(jsonRes({ ok: true, state: makeState('Initial Topic') }));
    }
    if (method === 'GET' && url.startsWith('/api/room')) {
      totalGets += 1;
      if (autoMode === 'ok') {
        return Promise.resolve(jsonRes({ ok: true, state: makeState('Recovered Topic') }));
      }
      inFlightGets += 1;
      peakInFlightGets = Math.max(peakInFlightGets, inFlightGets);
      return new Promise<Response>((resolve, reject) => {
        const entry: PendingGet = {
          signal: init?.signal ?? undefined,
          aborted: false,
          resolve: (res) => {
            inFlightGets -= 1;
            resolve(res);
          },
          reject: (err) => {
            inFlightGets -= 1;
            reject(err);
          },
        };
        pendingGets.push(entry);
        init?.signal?.addEventListener(
          'abort',
          () => {
            entry.aborted = true;
            entry.reject(new DOMException('Aborted', 'AbortError'));
          },
          { once: true },
        );
      });
    }
    return Promise.reject(new Error(`Unexpected fetch ${method} ${url}`));
  }) as typeof fetch;

  try {
    (globalThis as Record<string, unknown>).window = {
      setTimeout: fakeSetTimeout,
      clearTimeout: fakeClearTimeout,
      setInterval: fakeSetInterval,
      clearInterval: fakeClearInterval,
      sessionStorage: {
        getItem: (k: string) => sessionStore.get(k) ?? null,
        setItem: (k: string, v: string) => sessionStore.set(k, v),
        removeItem: (k: string) => sessionStore.delete(k),
      },
      location: { href: 'https://tohe-ulis.pages.dev/' },
    };
    (globalThis as Record<string, unknown>).document = {
      get visibilityState() {
        return visibilityState;
      },
      addEventListener: (event: string, fn: () => void) => {
        if (!docListeners.has(event)) docListeners.set(event, new Set());
        docListeners.get(event)!.add(fn);
      },
      removeEventListener: (event: string, fn: () => void) => {
        docListeners.get(event)?.delete(fn);
      },
    };
    (globalThis as Record<string, unknown>).BroadcastChannel = MockBroadcastChannel;
    globalThis.fetch = mockFetch;

    // Create room -> upgrades to relay and schedules first poll at 1600ms
    createRoom({ id: 'host-1', name: 'Teacher', faculty: 'en' });
    await flushMicrotasks();
    assert.equal(totalGets, 0);

    // 1. Advance 1600ms -> first hung GET starts; advancing another 4900ms must NOT start a second overlapping GET
    await advanceTime(1600);
    assert.equal(totalGets, 1);
    assert.equal(inFlightGets, 1);
    await advanceTime(4900);
    assert.equal(totalGets, 1);
    assert.equal(peakInFlightGets, 1);

    // 2. At 5000ms total latency, timeout aborts hung request and backs off to 3200ms
    await advanceTime(100);
    assert.equal(pendingGets[0].aborted, true);
    assert.equal(inFlightGets, 0);

    // No poll before 3200ms
    await advanceTime(3100);
    assert.equal(totalGets, 1);
    await advanceTime(100);
    assert.equal(totalGets, 2);
    assert.equal(peakInFlightGets, 1);

    // Second consecutive timeout -> backs off to capped 4800ms (< 5000ms)
    await advanceTime(5000);
    assert.equal(pendingGets[1].aborted, true);
    await advanceTime(4700);
    assert.equal(totalGets, 2);
    await advanceTime(100);
    assert.equal(totalGets, 3);

    // 3. Hiding tab aborts pending poll and emits 0 polls while hidden
    assert.equal(inFlightGets, 1);
    await setVisibility('hidden');
    assert.equal(pendingGets[2].aborted, true);
    assert.equal(inFlightGets, 0);

    const getsWhileHiddenStart = totalGets;
    await advanceTime(30_000);
    assert.equal(totalGets, getsWhileHiddenStart);

    // 4. Becoming visible resumes immediately; recovery resets backoff to 1600ms
    autoMode = 'ok';
    await setVisibility('visible');
    assert.equal(totalGets, getsWhileHiddenStart + 1);
    assert.equal(getRoomSnapshot()?.topic, 'Recovered Topic');

    // Verify backoff reset to 1600ms after recovery
    autoMode = 'hang';
    pendingGets = [];
    const getsAfterRecovery = totalGets;
    await advanceTime(1599);
    assert.equal(totalGets, getsAfterRecovery);
    await advanceTime(1);
    assert.equal(totalGets, getsAfterRecovery + 1);
    assert.equal(inFlightGets, 1);

    // 5. leaveRoom() aborts pending poll and blocks stale state writes even if a fetch ignores abort
    let staleResolve!: (res: Response) => void;
    globalThis.fetch = ((_input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const method = (init?.method ?? 'GET').toUpperCase();
      if (method === 'POST') {
        return Promise.resolve(jsonRes({ ok: true, state: makeState('Stale Leave Echo') }));
      }
      return new Promise<Response>((resolve) => {
        staleResolve = resolve;
      });
    }) as typeof fetch;

    leaveRoom();
    await flushMicrotasks();
    assert.equal(pendingGets[0].aborted, true);
    assert.equal(getRoomSnapshot(), null);

    // Start a fresh room, issue a poll whose fetch ignores abort, then leaveRoom() and resolve stale response
    globalThis.fetch = ((_input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const method = (init?.method ?? 'GET').toUpperCase();
      if (method === 'POST') {
        return Promise.resolve(jsonRes({ ok: true, state: makeState('Room 2') }));
      }
      return new Promise<Response>((resolve) => {
        staleResolve = resolve;
      });
    }) as typeof fetch;

    createRoom({ id: 'host-2', name: 'Teacher 2', faculty: 'en' });
    await flushMicrotasks();
    await advanceTime(1600);
    assert.ok(staleResolve);

    leaveRoom();
    await flushMicrotasks();
    assert.equal(getRoomSnapshot(), null);

    // Resolve stale in-flight poll after leaveRoom() — must NOT overwrite state
    staleResolve(jsonRes({ ok: true, state: makeState('Stale Overwrite') }));
    await flushMicrotasks();
    assert.equal(getRoomSnapshot(), null);
    assert.equal(peakInFlightGets, 1);
  } finally {
    leaveRoom();
    if (prevWindow === undefined) {
      delete (globalThis as Record<string, unknown>).window;
    } else {
      (globalThis as Record<string, unknown>).window = prevWindow;
    }
    if (prevDocument === undefined) {
      delete (globalThis as Record<string, unknown>).document;
    } else {
      (globalThis as Record<string, unknown>).document = prevDocument;
    }
    if (prevBroadcastChannel === undefined) {
      delete (globalThis as Record<string, unknown>).BroadcastChannel;
    } else {
      (globalThis as Record<string, unknown>).BroadcastChannel = prevBroadcastChannel;
    }
    globalThis.fetch = prevFetch;
  }
});

test('test_stage_wall_poller_guards_visibility_backoff_and_fetch_delta', async () => {
  const flushMicrotasks = async () => {
    for (let i = 0; i < 6; i += 1) {
      await Promise.resolve();
    }
  };

  const jsonRes = (body: unknown, status = 200): Response =>
    ({
      ok: status >= 200 && status < 300,
      status,
      json: async () => body,
    }) as unknown as Response;

  let fakeNow = 2_000_000;
  let nextTimerId = 1;
  const timers = new Map<number, { dueAt: number; fn: () => void }>();

  const prevSetTimeout = globalThis.setTimeout;
  const prevClearTimeout = globalThis.clearTimeout;
  const prevDocument = (globalThis as Record<string, unknown>).document;
  const prevFetch = globalThis.fetch;

  let visibilityState: 'visible' | 'hidden' = 'visible';
  const docListeners = new Map<string, Set<() => void>>();

  const setVisibility = async (next: 'visible' | 'hidden') => {
    visibilityState = next;
    for (const listener of docListeners.get('visibilitychange') ?? []) {
      listener();
    }
    await flushMicrotasks();
  };

  const advanceTime = async (ms: number) => {
    const target = fakeNow + ms;
    while (true) {
      let earliestId: number | null = null;
      let earliestDue = Infinity;
      for (const [id, entry] of timers.entries()) {
        if (entry.dueAt <= target && entry.dueAt < earliestDue) {
          earliestDue = entry.dueAt;
          earliestId = id;
        }
      }
      if (earliestId === null) break;
      const entry = timers.get(earliestId);
      if (!entry) break;
      fakeNow = entry.dueAt;
      timers.delete(earliestId);
      entry.fn();
      await flushMicrotasks();
    }
    fakeNow = target;
    await flushMicrotasks();
  };

  let inFlight = 0;
  let peakInFlight = 0;
  let requestCount = 0;
  let lastUrl = '';
  let nextEntries: Array<{ id: string; code: string; dna: ReturnType<typeof createDefaultDna>; createdAt: number }> = [];
  let hangMode = true;
  let pendingResolve: ((res: Response) => void) | null = null;
  let lastAborted = false;
  let poller: ReturnType<typeof createWallPollScheduler> | null = null;

  try {
    (globalThis as unknown as Record<string, unknown>).setTimeout = (fn: () => void, delay = 0) => {
      const id = nextTimerId++;
      timers.set(id, { dueAt: fakeNow + delay, fn });
      return id;
    };
    (globalThis as unknown as Record<string, unknown>).clearTimeout = (id: number) => {
      timers.delete(id);
    };
    (globalThis as Record<string, unknown>).document = {
      get visibilityState() {
        return visibilityState;
      },
      addEventListener: (event: string, fn: () => void) => {
        if (!docListeners.has(event)) docListeners.set(event, new Set());
        docListeners.get(event)!.add(fn);
      },
      removeEventListener: (event: string, fn: () => void) => {
        docListeners.get(event)?.delete(fn);
      },
    };

    globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      lastUrl = String(input);
      requestCount += 1;
      inFlight += 1;
      peakInFlight = Math.max(peakInFlight, inFlight);
      lastAborted = false;

      if (!hangMode) {
        inFlight -= 1;
        return Promise.resolve(jsonRes({ ok: true, serverTime: fakeNow, entries: nextEntries }));
      }

      return new Promise<Response>((resolve, reject) => {
        pendingResolve = (res) => {
          inFlight -= 1;
          resolve(res);
        };
        init?.signal?.addEventListener(
          'abort',
          () => {
            lastAborted = true;
            inFlight -= 1;
            reject(new DOMException('Aborted', 'AbortError'));
          },
          { once: true },
        );
      });
    }) as typeof fetch;

    let cursorTs = 0;
    let cursorId = '';
    poller = createWallPollScheduler(
      async (signal) => {
        const res = await fetchWallDelta('ULIS26', cursorTs, {
          signal,
          afterId: cursorId || undefined,
        });
        if (signal.aborted) return false;
        if (res.remoteEntries.length > 0) {
          for (const r of res.remoteEntries) {
            if (r.createdAt > cursorTs || (r.createdAt === cursorTs && r.id > cursorId)) {
              cursorTs = r.createdAt;
              cursorId = r.id;
            }
          }
          return true;
        }
        return false;
      },
      { baseMs: STAGE_POLL_BASE_MS, maxIdleMs: STAGE_POLL_MAX_IDLE_MS },
    );

    // 1. Under 5000ms latency, never exceeds 1 in-flight request
    poller.start();
    await flushMicrotasks();
    assert.equal(requestCount, 1);
    assert.equal(inFlight, 1);
    await advanceTime(5000);
    assert.equal(requestCount, 1);
    assert.equal(peakInFlight, 1);

    // Resolve the slow request with 1 figurine -> advances composite cursor (since, afterId)
    const dna = createDefaultDna({ baseId: 'lotus', lang: 'en' });
    pendingResolve!(
      jsonRes({
        ok: true,
        serverTime: 5000,
        entries: [{ id: 'fig_cursor_1', code: 'ULIS26', dna, createdAt: 5000 }],
      }),
    );
    await flushMicrotasks();
    assert.equal(cursorTs, 5000);
    assert.equal(cursorId, 'fig_cursor_1');
    assert.equal(poller.getCurrentDelayMs(), 2500);

    // 2. Idle polls send afterId and back off from 2500ms -> 3750ms -> 5000ms
    hangMode = false;
    nextEntries = [];
    await advanceTime(2500);
    assert.equal(requestCount, 2);
    assert.match(lastUrl, /since=5000/);
    assert.match(lastUrl, /afterId=fig_cursor_1/);
    assert.equal(poller.getCurrentDelayMs(), 3750);

    await advanceTime(3750);
    assert.equal(requestCount, 3);
    assert.equal(poller.getCurrentDelayMs(), 5000);

    // 3. Local BroadcastChannel activity resets idle backoff immediately to 2500ms
    poller.notifyActivity();
    assert.equal(poller.getCurrentDelayMs(), 2500);
    await advanceTime(2500);
    assert.equal(requestCount, 4);

    // 4. Hiding tab aborts pending request and halts further polls until visible
    hangMode = true;
    await advanceTime(3750);
    assert.equal(requestCount, 5);
    assert.equal(inFlight, 1);

    await setVisibility('hidden');
    assert.equal(lastAborted, true);
    assert.equal(inFlight, 0);

    await advanceTime(30_000);
    assert.equal(requestCount, 5);

    // Becoming visible immediately resumes polling
    hangMode = false;
    nextEntries = [{ id: 'fig_cursor_2', code: 'ULIS26', dna, createdAt: 5000 }];
    await setVisibility('visible');
    assert.equal(requestCount, 6);
    assert.equal(cursorId, 'fig_cursor_2');
    assert.equal(poller.getCurrentDelayMs(), 2500);

    poller.stop();

    // 5. Standalone fetchWallDelta applies 6000ms timeout fallback when no signal is passed
    hangMode = true;
    const timeoutPromise = fetchWallDelta('ULIS26', 5000, { afterId: 'fig_cursor_2' });
    await flushMicrotasks();
    await advanceTime(5999);
    assert.equal(lastAborted, false);
    await advanceTime(1);
    const timeoutRes = await timeoutPromise;
    assert.equal(lastAborted, true);
    assert.equal(timeoutRes.online, false);

    assert.equal(peakInFlight, 1);
  } finally {
    poller?.stop();
    globalThis.setTimeout = prevSetTimeout;
    globalThis.clearTimeout = prevClearTimeout;
    if (prevDocument === undefined) {
      delete (globalThis as Record<string, unknown>).document;
    } else {
      (globalThis as Record<string, unknown>).document = prevDocument;
    }
    globalThis.fetch = prevFetch;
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

test('stage wall reuses one stable sprite-load wake callback across ingests', () => {
  const stageWall = fs.readFileSync(
    path.join(process.cwd(), 'src', 'atelier', 'components', 'StageWallView.tsx'),
    'utf8',
  );
  assert.match(
    stageWall,
    /const wakeRenderOnSpriteLoad = useCallback\(\(\) => \{\s*wakeRenderRef\.current\?\.\(true\);\s*\}, \[\]\);/,
  );
  assert.ok(stageWall.includes('preloadSpriteKeys(spriteKeys, wakeRenderOnSpriteLoad);'));
});

test('root layout stays store-free and each real entry point mounts StoreHydrator once', () => {
  const rootDir = process.cwd();
  const read = (relativePath: string) =>
    fs.readFileSync(path.join(rootDir, ...relativePath.split('/')), 'utf8');

  // 1. Hydration is scoped to the real entry points, never to the app shell:
  //    the root layout must not import or reference the game/telemetry stores.
  const rootLayout = read('src/app/layout.tsx');
  assert.doesNotMatch(rootLayout, /from\s+['"]@\/store/);
  for (const forbidden of [
    'StoreHydrator',
    'useGameStore',
    'useTelemetryStore',
    'game-store',
    'telemetry-store',
  ]) {
    assert.equal(
      rootLayout.includes(forbidden),
      false,
      `root layout must not reference ${forbidden}`,
    );
  }

  // 2. Each real entry point mounts the hydrator exactly once: GameShell is the
  //    /study entry and PlayCampaignClient is the /play/[campaignId] entry.
  for (const entry of [
    'src/components/GameShell.tsx',
    'src/app/play/[campaignId]/PlayCampaignClient.tsx',
  ]) {
    const source = read(entry);
    assert.match(
      source,
      /import\s+\{\s*StoreHydrator\s*\}\s+from\s+['"]@\/store\/StoreHydrator['"]/,
      `${entry} must import StoreHydrator`,
    );
    const mounts = source.match(/<StoreHydrator\s*\/>/g) ?? [];
    assert.equal(mounts.length, 1, `${entry} must mount StoreHydrator exactly once`);
  }

  // 3. /study actually renders GameShell, so it inherits that single mount.
  const studyPage = read('src/app/study/page.tsx');
  assert.match(
    studyPage,
    /import\s+\{\s*GameShell\s*\}\s+from\s+['"]@\/components\/GameShell['"]/,
  );
  assert.match(studyPage, /<GameShell\s*\/>/);

  // 4. No route-level layout may add a second mount on top of the entry point.
  for (const route of ['study', 'play']) {
    const routeLayoutPath = path.join(rootDir, 'src', 'app', route, 'layout.tsx');
    if (!fs.existsSync(routeLayoutPath)) continue;
    assert.equal(
      fs.readFileSync(routeLayoutPath, 'utf8').includes('StoreHydrator'),
      false,
      `src/app/${route}/layout.tsx must not add a second StoreHydrator mount`,
    );
  }
});
