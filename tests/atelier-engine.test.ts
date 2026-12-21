import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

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
  STAGE_SETTLE_WINDOW_SEC,
  computeStageCanvasDpr,
  computeStageFigurineSize,
  computeStageTraySlot,
  hasWallEntriesChanged,
  isStageAnimationActive,
  mergeWallEntries,
  type WallEntry,
} from '@/atelier/lib/wallChannel';
import {
  buildTelemetryPayload,
  extractReferrerDomain,
  extractUtmParams,
  getViewportCategory,
  installGlobalErrorTelemetry,
  resetTelemetryClientStateForTests,
  sanitizeErrorSignature,
  trackGameEvent,
} from '@/game/telemetry/clientTelemetry';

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
  ALLOWED_GAME_EVENTS: Set<string>;
  MAX_PAYLOAD_BYTES: number;
  RATE_LIMIT_MAX: number;
  RETENTION_DAYS: number;
  isSameOrigin: (request: Request) => boolean;
  isAuthorizedAdmin: (
    request: Request,
    env: { TELEMETRY_ADMIN_TOKEN?: string },
  ) => { attempted: boolean; authorized: boolean };
  validateGameEventPayload: (body: unknown) =>
    | {
        ok: true;
        data: {
          eventName: string;
          sessionId: string;
          lang: string;
          glossLang: string;
          playMode: string;
          referrerDomain: string;
          utmSource: string;
          utmMedium: string;
          utmCampaign: string;
          viewportCategory: string;
          detail: string;
        };
      }
    | { ok: false; error: string };
  resetTelemetryRateLimitForTests: () => void;
  onRequestGet: (ctx: {
    request?: Request;
    env: { ROOMS?: unknown; TELEMETRY_ADMIN_TOKEN?: string };
  }) => Promise<Response>;
  onRequestPost: (ctx: {
    request: Request;
    env: { ROOMS?: unknown; TELEMETRY_ADMIN_TOKEN?: string };
    waitUntil?: (p: Promise<unknown>) => void;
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

test('test_client_telemetry_helpers_and_error_dedup', async () => {
  resetTelemetryClientStateForTests();

  // Referrer domain strips paths/queries and ignores same-origin or invalid URLs
  assert.equal(
    extractReferrerDomain('https://www.google.com/search?q=secret+email@example.com', 'tohe-ulis.pages.dev'),
    'www.google.com',
  );
  assert.equal(
    extractReferrerDomain('https://tohe-ulis.pages.dev/stage?wall=ABC123', 'tohe-ulis.pages.dev'),
    '',
  );
  assert.equal(extractReferrerDomain('javascript:alert(1)', 'tohe-ulis.pages.dev'), '');

  // UTM extraction sanitizes values cleanly
  assert.deepEqual(extractUtmParams('?utm_source=Reddit!&utm_medium=Social_Post&utm_campaign=Launch-2026'), {
    utmSource: 'reddit',
    utmMedium: 'social_post',
    utmCampaign: 'launch-2026',
  });

  // Viewport categories
  assert.equal(getViewportCategory(390), 'mobile');
  assert.equal(getViewportCategory(820), 'tablet');
  assert.equal(getViewportCategory(1440), 'desktop');

  // Error signature sanitization strips PII (emails, URLs, paths, long IDs)
  const sig = sanitizeErrorSignature(
    new TypeError('Failed for user@example.com at https://tohe-ulis.pages.dev/secret/path?token=987654321 in /Users/dev/app.js:12:4'),
  );
  assert.ok(!sig.includes('user@example.com'), `email leaked in ${sig}`);
  assert.ok(!sig.includes('987654321'), `token leaked in ${sig}`);
  assert.ok(sig.includes('<email>'));
  assert.ok(sig.includes('<url>'));
  assert.ok(sig.length <= 140);

  // Payload builder produces zero-PII shape
  const payload = buildTelemetryPayload(
    'mode_start',
    { lang: 'jp', glossLang: 'en', playMode: 'rush' },
    {
      sessionId: 'tab-session-1234',
      referrer: 'https://news.ycombinator.com/item?id=12345',
      currentHost: 'tohe-ulis.pages.dev',
      search: '?utm_source=hn&utm_medium=link',
      innerWidth: 412,
    },
  );
  assert.deepEqual(payload, {
    kind: 'event',
    event: 'mode_start',
    sessionId: 'tab-session-1234',
    lang: 'jp',
    glossLang: 'en',
    playMode: 'rush',
    referrerDomain: 'news.ycombinator.com',
    utmSource: 'hn',
    utmMedium: 'link',
    utmCampaign: '',
    viewportCategory: 'mobile',
  });

  // Transport: sendBeacon primary, fetch keepalive fallback, silent on failure, plus error deduplication
  const listeners = new Map<string, Array<(ev: unknown) => void>>();
  const sessionStore = new Map<string, string>();
  const beaconCalls: Array<{ url: string; body: string }> = [];
  const fetchCalls: Array<{ url: string; init: RequestInit }> = [];
  let beaconReturn = true;

  const origWindow = (globalThis as Record<string, unknown>).window;
  const origDocument = (globalThis as Record<string, unknown>).document;
  const origNavigator = (globalThis as Record<string, unknown>).navigator;
  const origFetch = globalThis.fetch;

  try {
    (globalThis as Record<string, unknown>).window = {
      innerWidth: 1280,
      location: { host: 'tohe-ulis.pages.dev', search: '?utm_source=github' },
      sessionStorage: {
        getItem: (k: string) => sessionStore.get(k) ?? null,
        setItem: (k: string, v: string) => sessionStore.set(k, v),
      },
      addEventListener: (type: string, fn: (ev: unknown) => void) => {
        const arr = listeners.get(type) ?? [];
        arr.push(fn);
        listeners.set(type, arr);
      },
      removeEventListener: (type: string, fn: (ev: unknown) => void) => {
        const arr = listeners.get(type) ?? [];
        listeners.set(
          type,
          arr.filter((f) => f !== fn),
        );
      },
    };
    (globalThis as Record<string, unknown>).document = {
      referrer: 'https://github.com/nguyenthanhthe/to-he-craft',
    };
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: {
        sendBeacon: (url: string, data: Blob) => {
          if (beaconReturn) {
            void data.text().then((text) => beaconCalls.push({ url, body: text }));
          }
          return beaconReturn;
        },
      },
    });
    globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
      fetchCalls.push({ url: String(url), init: init ?? {} });
      return new Response(null, { status: 202 });
    }) as typeof fetch;

    // 1. sendBeacon succeeds
    assert.equal(trackGameEvent('page_view', { lang: 'en', glossLang: 'off', playMode: 'landing' }), true);
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(beaconCalls.length, 1);
    assert.equal(beaconCalls[0].url, '/api/telemetry');
    const parsedBeacon = JSON.parse(beaconCalls[0].body) as Record<string, unknown>;
    assert.equal(parsedBeacon.event, 'page_view');
    assert.equal(parsedBeacon.referrerDomain, 'github.com');
    assert.equal(parsedBeacon.utmSource, 'github');

    // 2. Fallback to fetch(..., { keepalive: true }) when sendBeacon returns false
    beaconReturn = false;
    assert.equal(trackGameEvent('lang_change', { lang: 'kr', glossLang: 'vi', playMode: 'orders', meta: { prevLang: 'en' } }), true);
    assert.equal(fetchCalls.length, 1);
    assert.equal(fetchCalls[0].url, '/api/telemetry');
    assert.equal(fetchCalls[0].init.keepalive, true);
    assert.equal(fetchCalls[0].init.credentials, 'omit');

    // 3. Global error handler deduplicates identical errors per tab session
    beaconReturn = true;
    const cleanup = installGlobalErrorTelemetry(() => ({
      lang: 'fr',
      glossLang: 'off',
      playMode: 'daily',
    }));
    const onErrorList = listeners.get('error') ?? [];
    const onRejList = listeners.get('unhandledrejection') ?? [];
    assert.equal(onErrorList.length, 1);
    assert.equal(onRejList.length, 1);

    const beforeCount = beaconCalls.length;
    onErrorList[0]({ error: new Error('Canvas context lost'), message: 'Canvas context lost' });
    onErrorList[0]({ error: new Error('Canvas context lost'), message: 'Canvas context lost' });
    onRejList[0]({ reason: 'Audio decode failed' });
    onRejList[0]({ reason: 'Audio decode failed' });
    await new Promise((r) => setTimeout(r, 10));
    // Only 2 unique events emitted (1 error + 1 unhandledrejection)
    assert.equal(beaconCalls.length - beforeCount, 2);
    const errPayload = JSON.parse(beaconCalls[beforeCount].body) as {
      event: string;
      lang: string;
      playMode: string;
      meta: { errorSignature: string; source: string };
    };
    assert.equal(errPayload.event, 'client_error');
    assert.equal(errPayload.lang, 'fr');
    assert.equal(errPayload.playMode, 'daily');
    assert.equal(errPayload.meta.source, 'error');
    assert.ok(errPayload.meta.errorSignature.includes('Canvas context lost'));
    cleanup();
  } finally {
    (globalThis as Record<string, unknown>).window = origWindow;
    (globalThis as Record<string, unknown>).document = origDocument;
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: origNavigator });
    globalThis.fetch = origFetch;
    resetTelemetryClientStateForTests();
  }
});

interface MockGameEventRow {
  id: string;
  event_date: string;
  event_name: string;
  session_id: string;
  lang: string;
  gloss_lang: string;
  play_mode: string;
  country: string;
  referrer_domain: string;
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  viewport_category: string;
  detail: string;
  created_at: number;
}

interface MockLegacySessionRow {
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
}

interface MockStudentFeedbackRow {
  id: string;
  anon_code: string;
  faculty: string;
  learned_new: number;
  comment: string;
  created_at: number;
}

function createMockTelemetryDb() {
  const gameEvents: MockGameEventRow[] = [];
  const sessions: MockLegacySessionRow[] = [];
  const feedbacks: MockStudentFeedbackRow[] = [];

  const db = {
    gameEvents,
    sessions,
    feedbacks,
    prepare(sql: string) {
      const normalized = sql.replace(/\s+/g, ' ').trim();
      return {
        args: [] as unknown[],
        bind(...args: unknown[]) {
          this.args = args;
          return this;
        },
        async run() {
          if (normalized.startsWith('INSERT INTO game_telemetry_events')) {
            const [
              id,
              event_date,
              event_name,
              session_id,
              lang,
              gloss_lang,
              play_mode,
              country,
              referrer_domain,
              utm_source,
              utm_medium,
              utm_campaign,
              viewport_category,
              detail,
              created_at,
            ] = this.args as [
              string,
              string,
              string,
              string,
              string,
              string,
              string,
              string,
              string,
              string,
              string,
              string,
              string,
              string,
              number,
            ];
            gameEvents.push({
              id,
              event_date,
              event_name,
              session_id,
              lang,
              gloss_lang,
              play_mode,
              country,
              referrer_domain,
              utm_source,
              utm_medium,
              utm_campaign,
              viewport_category,
              detail,
              created_at,
            });
          } else if (normalized.startsWith('DELETE FROM game_telemetry_events WHERE created_at < ?1')) {
            const cutoff = Number(this.args[0]);
            for (let i = gameEvents.length - 1; i >= 0; i -= 1) {
              if (gameEvents[i].created_at < cutoff) gameEvents.splice(i, 1);
            }
          } else if (normalized.startsWith('INSERT INTO telemetry_sessions')) {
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
            sessions.push({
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
          } else if (normalized.startsWith('INSERT INTO student_feedback')) {
            const [id, anon_code, faculty, learned_new, comment, created_at] = this.args as [
              string,
              string,
              string,
              number,
              string,
              number,
            ];
            feedbacks.push({ id, anon_code, faculty, learned_new, comment, created_at });
          }
          return { success: true };
        },
        async first() {
          if (normalized.includes('FROM telemetry_sessions') && normalized.includes('COUNT(*) AS total')) {
            const total = sessions.length;
            const completed_count = sessions.filter((s) => s.completed === 1).length;
            const avg_duration =
              total > 0 ? Math.round(sessions.reduce((a, b) => a + b.duration_sec, 0) / total) : 0;
            return {
              total,
              completed_count,
              avg_duration,
              avg_confidence: null,
              avg_first_try: null,
              avg_retry: null,
            };
          }
          if (normalized.includes('AS total_feedback FROM student_feedback')) {
            return { total_feedback: feedbacks.length };
          }
          if (normalized.includes('AS total_events') && normalized.includes('FROM game_telemetry_events')) {
            const since = Number(this.args[0] ?? 0);
            const rows = gameEvents.filter((e) => e.created_at >= since);
            return {
              total_events: rows.length,
              unique_sessions: new Set(rows.map((r) => r.session_id)).size,
              page_views: rows.filter((r) => r.event_name === 'page_view').length,
              lang_changes: rows.filter((r) => r.event_name === 'lang_change').length,
              mode_starts: rows.filter((r) => r.event_name === 'mode_start').length,
              mode_completes: rows.filter((r) => r.event_name === 'mode_complete').length,
              share_actions: rows.filter((r) => r.event_name === 'share_action').length,
              client_errors: rows.filter((r) => r.event_name === 'client_error').length,
            };
          }
          return null;
        },
        async all() {
          const since = Number(this.args[0] ?? 0);
          const filteredGame = gameEvents.filter((e) => e.created_at >= since);

          if (normalized.includes('GROUP BY faculty')) {
            const byFac = new Map<string, { sessions: number; scoreSum: number; sculpted: number }>();
            for (const s of sessions) {
              const cur = byFac.get(s.faculty) ?? { sessions: 0, scoreSum: 0, sculpted: 0 };
              cur.sessions += 1;
              cur.scoreSum += s.score;
              cur.sculpted += s.completed === 1 ? 1 : 0;
              byFac.set(s.faculty, cur);
            }
            return {
              results: Array.from(byFac.entries()).map(([faculty, v]) => ({
                faculty,
                sessions: v.sessions,
                avg_score: Math.round(v.scoreSum / v.sessions),
                figurines_sculpted: v.sculpted,
              })),
            };
          }
          if (normalized.includes("FROM telemetry_sessions GROUP BY date")) {
            return { results: [] };
          }
          if (normalized.includes('FROM student_feedback ORDER BY')) {
            return { results: [...feedbacks].sort((a, b) => b.created_at - a.created_at) };
          }
          if (normalized.includes('FROM telemetry_sessions ORDER BY')) {
            return { results: [...sessions].sort((a, b) => b.created_at - a.created_at) };
          }
          if (normalized.includes('GROUP BY event_date, country, lang, referrer_domain, play_mode')) {
            const map = new Map<string, MockGameEventRow[]>();
            for (const r of filteredGame) {
              const k = `${r.event_date}|${r.country}|${r.lang}|${r.referrer_domain}|${r.play_mode}`;
              const list = map.get(k) ?? [];
              list.push(r);
              map.set(k, list);
            }
            return {
              results: Array.from(map.values()).map((rows) => ({
                date: rows[0].event_date,
                country: rows[0].country,
                lang: rows[0].lang,
                referrerDomain: rows[0].referrer_domain,
                playMode: rows[0].play_mode,
                events: rows.length,
                unique_sessions: new Set(rows.map((r) => r.session_id)).size,
                page_views: rows.filter((r) => r.event_name === 'page_view').length,
                mode_starts: rows.filter((r) => r.event_name === 'mode_start').length,
                mode_completes: rows.filter((r) => r.event_name === 'mode_complete').length,
                share_actions: rows.filter((r) => r.event_name === 'share_action').length,
                client_errors: rows.filter((r) => r.event_name === 'client_error').length,
              })),
            };
          }
          if (normalized.includes('GROUP BY event_date ORDER BY event_date DESC')) {
            const map = new Map<string, MockGameEventRow[]>();
            for (const r of filteredGame) {
              const list = map.get(r.event_date) ?? [];
              list.push(r);
              map.set(r.event_date, list);
            }
            return {
              results: Array.from(map.entries()).map(([date, rows]) => ({
                date,
                unique_sessions: new Set(rows.map((r) => r.session_id)).size,
                page_views: rows.filter((r) => r.event_name === 'page_view').length,
                lang_changes: rows.filter((r) => r.event_name === 'lang_change').length,
                mode_starts: rows.filter((r) => r.event_name === 'mode_start').length,
                mode_completes: rows.filter((r) => r.event_name === 'mode_complete').length,
                share_actions: rows.filter((r) => r.event_name === 'share_action').length,
                client_errors: rows.filter((r) => r.event_name === 'client_error').length,
              })),
            };
          }
          if (normalized.includes('GROUP BY country')) {
            const map = new Map<string, MockGameEventRow[]>();
            for (const r of filteredGame) {
              const list = map.get(r.country) ?? [];
              list.push(r);
              map.set(r.country, list);
            }
            return {
              results: Array.from(map.entries()).map(([country, rows]) => ({
                country,
                unique_sessions: new Set(rows.map((r) => r.session_id)).size,
                page_views: rows.filter((r) => r.event_name === 'page_view').length,
                mode_starts: rows.filter((r) => r.event_name === 'mode_start').length,
                mode_completes: rows.filter((r) => r.event_name === 'mode_complete').length,
                share_actions: rows.filter((r) => r.event_name === 'share_action').length,
              })),
            };
          }
          if (normalized.includes('GROUP BY lang')) {
            const map = new Map<string, MockGameEventRow[]>();
            for (const r of filteredGame) {
              const list = map.get(r.lang) ?? [];
              list.push(r);
              map.set(r.lang, list);
            }
            return {
              results: Array.from(map.entries()).map(([lang, rows]) => ({
                lang,
                unique_sessions: new Set(rows.map((r) => r.session_id)).size,
                page_views: rows.filter((r) => r.event_name === 'page_view').length,
                lang_changes: rows.filter((r) => r.event_name === 'lang_change').length,
                mode_starts: rows.filter((r) => r.event_name === 'mode_start').length,
                mode_completes: rows.filter((r) => r.event_name === 'mode_complete').length,
                share_actions: rows.filter((r) => r.event_name === 'share_action').length,
              })),
            };
          }
          if (normalized.includes('GROUP BY referrer_domain')) {
            const map = new Map<string, MockGameEventRow[]>();
            for (const r of filteredGame) {
              const list = map.get(r.referrer_domain) ?? [];
              list.push(r);
              map.set(r.referrer_domain, list);
            }
            return {
              results: Array.from(map.entries()).map(([referrerDomain, rows]) => ({
                referrerDomain,
                unique_sessions: new Set(rows.map((r) => r.session_id)).size,
                page_views: rows.filter((r) => r.event_name === 'page_view').length,
                mode_starts: rows.filter((r) => r.event_name === 'mode_start').length,
                mode_completes: rows.filter((r) => r.event_name === 'mode_complete').length,
              })),
            };
          }
          if (normalized.includes('GROUP BY utm_source')) {
            const map = new Map<string, MockGameEventRow[]>();
            for (const r of filteredGame.filter((e) => e.utm_source !== '')) {
              const k = `${r.utm_source}|${r.utm_medium}|${r.utm_campaign}`;
              const list = map.get(k) ?? [];
              list.push(r);
              map.set(k, list);
            }
            return {
              results: Array.from(map.values()).map((rows) => ({
                utmSource: rows[0].utm_source,
                utmMedium: rows[0].utm_medium,
                utmCampaign: rows[0].utm_campaign,
                unique_sessions: new Set(rows.map((r) => r.session_id)).size,
                page_views: rows.filter((r) => r.event_name === 'page_view').length,
                mode_completes: rows.filter((r) => r.event_name === 'mode_complete').length,
              })),
            };
          }
          if (normalized.includes('GROUP BY play_mode')) {
            const map = new Map<string, MockGameEventRow[]>();
            for (const r of filteredGame) {
              const list = map.get(r.play_mode) ?? [];
              list.push(r);
              map.set(r.play_mode, list);
            }
            return {
              results: Array.from(map.entries()).map(([playMode, rows]) => ({
                playMode,
                unique_sessions: new Set(rows.map((r) => r.session_id)).size,
                mode_starts: rows.filter((r) => r.event_name === 'mode_start').length,
                mode_completes: rows.filter((r) => r.event_name === 'mode_complete').length,
                share_actions: rows.filter((r) => r.event_name === 'share_action').length,
                client_errors: rows.filter((r) => r.event_name === 'client_error').length,
              })),
            };
          }
          if (normalized.includes("event_name = 'client_error'")) {
            const errs = filteredGame.filter((r) => r.event_name === 'client_error');
            return {
              results: errs.map((r) => ({
                date: r.event_date,
                lang: r.lang,
                playMode: r.play_mode,
                detail: r.detail,
                occurrences: 1,
              })),
            };
          }
          return { results: [] };
        },
      };
    },
  };
  return db;
}

test('test_telemetry_post_validation_security_and_retention', async () => {
  telemetryApi.resetTelemetryRateLimitForTests();
  const db = createMockTelemetryDb();

  // Seed one expired row (>90 days old) to verify retention pruning
  db.gameEvents.push({
    id: 'expired-row',
    event_date: '2025-01-01',
    event_name: 'page_view',
    session_id: 'old-session-1',
    lang: 'en',
    gloss_lang: 'off',
    play_mode: 'landing',
    country: 'US',
    referrer_domain: '',
    utm_source: '',
    utm_medium: '',
    utm_campaign: '',
    viewport_category: 'desktop',
    detail: '',
    created_at: Date.now() - (telemetryApi.RETENTION_DAYS + 5) * 24 * 60 * 60 * 1000,
  });

  // 1. Cross-origin Origin header rejected with 403
  const crossOriginRes = await telemetryApi.onRequestPost({
    request: new Request('https://tohe-ulis.pages.dev/api/telemetry', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://evil.example',
      },
      body: JSON.stringify({ kind: 'event', event: 'page_view', lang: 'en' }),
    }),
    env: { ROOMS: db },
  });
  assert.equal(crossOriginRes.status, 403);

  // 2. Cross-site Sec-Fetch-Site rejected with 403
  const crossSiteRes = await telemetryApi.onRequestPost({
    request: new Request('https://tohe-ulis.pages.dev/api/telemetry', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Sec-Fetch-Site': 'cross-site',
      },
      body: JSON.stringify({ kind: 'event', event: 'page_view', lang: 'en' }),
    }),
    env: { ROOMS: db },
  });
  assert.equal(crossSiteRes.status, 403);

  // 3. Oversized payload rejected with 400
  const oversizedRes = await telemetryApi.onRequestPost({
    request: new Request('https://tohe-ulis.pages.dev/api/telemetry', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://tohe-ulis.pages.dev',
      },
      body: JSON.stringify({
        kind: 'event',
        event: 'page_view',
        meta: { padding: 'x'.repeat(telemetryApi.MAX_PAYLOAD_BYTES + 200) },
      }),
    }),
    env: { ROOMS: db },
  });
  assert.equal(oversizedRes.status, 400);

  // 4. Unknown event name rejected with 400
  const unknownEvRes = await telemetryApi.onRequestPost({
    request: new Request('https://tohe-ulis.pages.dev/api/telemetry', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://tohe-ulis.pages.dev',
      },
      body: JSON.stringify({ kind: 'event', event: 'arbitrary_custom_event', lang: 'en' }),
    }),
    env: { ROOMS: db },
  });
  assert.equal(unknownEvRes.status, 400);

  // 5. All 6 allowlisted events succeed (202), capture cf.country, and trigger 90-day retention prune
  const waitUntilPromises: Array<Promise<unknown>> = [];
  const validEvents = [
    { event: 'page_view', lang: 'en', glossLang: 'off', playMode: 'landing' },
    { event: 'lang_change', lang: 'jp', glossLang: 'en', playMode: 'landing', meta: { prevLang: 'en' } },
    { event: 'mode_start', lang: 'jp', glossLang: 'en', playMode: 'orders' },
    { event: 'mode_complete', lang: 'jp', glossLang: 'en', playMode: 'orders', meta: { stars: 3, orderId: 'ord-1', durationSec: 42 } },
    { event: 'share_action', lang: 'jp', glossLang: 'en', playMode: 'orders', meta: { channel: 'postcard', outcome: 'shared' } },
    { event: 'client_error', lang: 'jp', glossLang: 'en', playMode: 'rush', meta: { errorSignature: 'TypeError: oops for user@example.com', source: 'error' } },
  ];

  for (const ev of validEvents) {
    const req = new Request('https://tohe-ulis.pages.dev/api/telemetry', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://tohe-ulis.pages.dev',
        'CF-Connecting-IP': '203.0.113.10',
        'User-Agent': 'SecretAgent/9.9',
      },
      body: JSON.stringify({
        kind: 'event',
        sessionId: 'sess_abcdef1234',
        referrerDomain: 'https://reddit.com/r/webgames/comments/123',
        utmSource: 'reddit',
        viewportCategory: 'mobile',
        ...ev,
      }),
    });
    (req as Request & { cf?: { country?: string } }).cf = { country: 'jp' };

    const res = await telemetryApi.onRequestPost({
      request: req,
      env: { ROOMS: db },
      waitUntil: (p) => waitUntilPromises.push(p),
    });
    assert.equal(res.status, 202, `expected 202 for ${ev.event}`);
  }

  await Promise.all(waitUntilPromises);
  assert.equal(waitUntilPromises.length, 1, 'retention prune should run once per interval');
  assert.equal(
    db.gameEvents.some((r) => r.id === 'expired-row'),
    false,
    'expired >90d row must be pruned',
  );
  assert.equal(db.gameEvents.length, 6);
  // Verify zero PII stored (country uppercased, referrer stripped to domain, email stripped in error detail)
  assert.equal(db.gameEvents[0].country, 'JP');
  assert.equal(db.gameEvents[0].referrer_domain, 'reddit.com');
  const errRow = db.gameEvents.find((r) => r.event_name === 'client_error');
  assert.ok(errRow);
  assert.ok(!errRow.detail.includes('user@example.com'));
  assert.ok(!JSON.stringify(db.gameEvents).includes('203.0.113.10'));
  assert.ok(!JSON.stringify(db.gameEvents).includes('SecretAgent'));

  // 6. Legacy /study session & feedback writes remain functional
  const legacyRes = await telemetryApi.onRequestPost({
    request: new Request('https://tohe-ulis.pages.dev/api/telemetry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://tohe-ulis.pages.dev' },
      body: JSON.stringify({
        kind: 'session',
        faculty: 'EN',
        mode: 'ladder',
        score: 90,
        durationSec: 30,
        completed: true,
      }),
    }),
    env: { ROOMS: db },
  });
  assert.equal(legacyRes.status, 200);
  assert.equal(db.sessions.length, 1);

  // 7. Per-IP rate limiting returns 429
  telemetryApi.resetTelemetryRateLimitForTests();
  let got429 = false;
  for (let i = 0; i < telemetryApi.RATE_LIMIT_MAX + 2; i += 1) {
    const r = await telemetryApi.onRequestPost({
      request: new Request('https://tohe-ulis.pages.dev/api/telemetry', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://tohe-ulis.pages.dev',
          'CF-Connecting-IP': '198.51.100.77',
        },
        body: JSON.stringify({ kind: 'event', event: 'page_view', lang: 'en' }),
      }),
      env: { ROOMS: db },
    });
    if (r.status === 429) {
      got429 = true;
      assert.ok(r.headers.get('Retry-After'));
      break;
    }
  }
  assert.equal(got429, true, 'expected 429 after exceeding per-IP rate limit');
});

test('test_telemetry_get_auth_privacy_and_funnel_reports', async () => {
  const db = createMockTelemetryDb();
  const now = Date.now();
  const today = new Date(now).toISOString().slice(0, 10);

  // Seed legacy /study session & sensitive free-text student feedback
  db.sessions.push({
    id: 'legacy-1',
    anon_code: 'SV-1234',
    faculty: 'EN',
    mode: 'ladder',
    campaign_id: 'c1',
    score: 95,
    first_try_accuracy: 90,
    retry_accuracy: 100,
    duration_sec: 45,
    completed: 1,
    confidence: 5,
    failed_trap: 'trap-x',
    created_at: now,
  });
  db.feedbacks.push({
    id: 'fb-1',
    anon_code: 'SV-1234',
    faculty: 'EN',
    learned_new: 1,
    comment: 'Private classroom note that must never leak publicly',
    created_at: now,
  });

  // Seed main game events across countries, languages, referrers, UTMs, and modes
  db.gameEvents.push(
    {
      id: 'ev-1',
      event_date: today,
      event_name: 'page_view',
      session_id: 's-1',
      lang: 'en',
      gloss_lang: 'off',
      play_mode: 'landing',
      country: 'US',
      referrer_domain: 'google.com',
      utm_source: 'launch',
      utm_medium: 'social',
      utm_campaign: 'v6',
      viewport_category: 'desktop',
      detail: '',
      created_at: now,
    },
    {
      id: 'ev-2',
      event_date: today,
      event_name: 'mode_start',
      session_id: 's-1',
      lang: 'en',
      gloss_lang: 'off',
      play_mode: 'orders',
      country: 'US',
      referrer_domain: 'google.com',
      utm_source: 'launch',
      utm_medium: 'social',
      utm_campaign: 'v6',
      viewport_category: 'desktop',
      detail: '',
      created_at: now,
    },
    {
      id: 'ev-3',
      event_date: today,
      event_name: 'mode_complete',
      session_id: 's-1',
      lang: 'en',
      gloss_lang: 'off',
      play_mode: 'orders',
      country: 'US',
      referrer_domain: 'google.com',
      utm_source: 'launch',
      utm_medium: 'social',
      utm_campaign: 'v6',
      viewport_category: 'desktop',
      detail: '{"stars":3}',
      created_at: now,
    },
    {
      id: 'ev-4',
      event_date: today,
      event_name: 'share_action',
      session_id: 's-2',
      lang: 'vi',
      gloss_lang: 'vi',
      play_mode: 'stage-express',
      country: 'VN',
      referrer_domain: '',
      utm_source: '',
      utm_medium: '',
      utm_campaign: '',
      viewport_category: 'mobile',
      detail: '{"channel":"photo_booth","outcome":"shared"}',
      created_at: now,
    },
  );

  const secret = 'super-secret-telemetry-token-2026';

  // 1. Unauthenticated GET returns public aggregates ONLY (zero raw sessions, zero feedback comments)
  const publicRes = await telemetryApi.onRequestGet({
    request: new Request('https://tohe-ulis.pages.dev/api/telemetry'),
    env: { ROOMS: db, TELEMETRY_ADMIN_TOKEN: secret },
  });
  assert.equal(publicRes.status, 200);
  const publicJson = (await publicRes.json()) as Record<string, unknown>;
  assert.equal(publicJson.ok, true);
  assert.equal(publicJson.authenticated, false);
  assert.equal(publicJson.totalLiveSessions, 1);
  assert.equal(publicJson.totalFeedback, 1);
  assert.ok(Array.isArray(publicJson.facultyCup));
  assert.equal(publicJson.recentSessions, undefined, 'unauthenticated GET must omit recentSessions');
  assert.equal(publicJson.recentFeedback, undefined, 'unauthenticated GET must omit recentFeedback');
  assert.equal(publicJson.gameReport, undefined, 'unauthenticated GET must omit gameReport');
  assert.ok(!JSON.stringify(publicJson).includes('Private classroom note'));
  assert.ok(!JSON.stringify(publicJson).includes('SV-1234'));

  // 2. Wrong bearer token or explicit ?scope=admin without token returns 401
  const badAuthRes = await telemetryApi.onRequestGet({
    request: new Request('https://tohe-ulis.pages.dev/api/telemetry', {
      headers: { Authorization: 'Bearer wrong-token' },
    }),
    env: { ROOMS: db, TELEMETRY_ADMIN_TOKEN: secret },
  });
  assert.equal(badAuthRes.status, 401);

  const unauthAdminScopeRes = await telemetryApi.onRequestGet({
    request: new Request('https://tohe-ulis.pages.dev/api/telemetry?scope=admin'),
    env: { ROOMS: db, TELEMETRY_ADMIN_TOKEN: secret },
  });
  assert.equal(unauthAdminScopeRes.status, 401);

  // 3. Authenticated GET returns full gameReport rollups + legacy detailed rows
  const authRes = await telemetryApi.onRequestGet({
    request: new Request('https://tohe-ulis.pages.dev/api/telemetry?days=14', {
      headers: { Authorization: `Bearer ${secret}` },
    }),
    env: { ROOMS: db, TELEMETRY_ADMIN_TOKEN: secret },
  });
  assert.equal(authRes.status, 200);
  const authJson = (await authRes.json()) as {
    ok: boolean;
    authenticated: boolean;
    recentSessions: unknown[];
    recentFeedback: unknown[];
    gameReport: {
      windowDays: number;
      retentionDays: number;
      totals: {
        totalEvents: number;
        uniqueSessions: number;
        pageViews: number;
        modeStarts: number;
        modeCompletes: number;
        shareActions: number;
      };
      dailyFunnel: Array<{ date: string; pageViews: number }>;
      byCountry: Array<{ country: string; pageViews: number }>;
      byLang: Array<{ lang: string; uniqueSessions: number }>;
      byReferrer: Array<{ referrerDomain: string; pageViews: number }>;
      byUtmSource: Array<{ utmSource: string; pageViews: number }>;
      byPlayMode: Array<{ playMode: string; modeStarts: number; modeCompletes: number }>;
      dailyBreakdown: Array<{
        date: string;
        country: string;
        lang: string;
        referrerDomain: string;
        playMode: string;
      }>;
    };
  };
  assert.equal(authJson.ok, true);
  assert.equal(authJson.authenticated, true);
  assert.equal(authJson.recentSessions.length, 1);
  assert.equal(authJson.recentFeedback.length, 1);
  assert.equal(authJson.gameReport.windowDays, 14);
  assert.equal(authJson.gameReport.retentionDays, 90);
  assert.equal(authJson.gameReport.totals.totalEvents, 4);
  assert.equal(authJson.gameReport.totals.uniqueSessions, 2);
  assert.equal(authJson.gameReport.totals.pageViews, 1);
  assert.equal(authJson.gameReport.totals.modeStarts, 1);
  assert.equal(authJson.gameReport.totals.modeCompletes, 1);
  assert.equal(authJson.gameReport.totals.shareActions, 1);
  assert.equal(authJson.gameReport.dailyFunnel.length, 1);
  assert.ok(authJson.gameReport.byCountry.some((c) => c.country === 'US' && c.pageViews === 1));
  assert.ok(authJson.gameReport.byLang.some((l) => l.lang === 'en' && l.uniqueSessions === 1));
  assert.ok(authJson.gameReport.byReferrer.some((r) => r.referrerDomain === 'google.com'));
  assert.ok(authJson.gameReport.byUtmSource.some((u) => u.utmSource === 'launch'));
  assert.ok(authJson.gameReport.byPlayMode.some((m) => m.playMode === 'orders' && m.modeCompletes === 1));
  assert.ok(authJson.gameReport.dailyBreakdown.length >= 2);
});

test('test_telemetry_server_ids_and_append_only_inserts', async () => {
  telemetryApi.resetTelemetryRateLimitForTests();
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
          if (upper.includes('AS TOTAL_FEEDBACK FROM STUDENT_FEEDBACK')) {
            return { total_feedback: feedbackRows.length };
          }
          if (upper.includes('FROM GAME_TELEMETRY_EVENTS')) {
            return {
              total_events: 0,
              unique_sessions: 0,
              page_views: 0,
              lang_changes: 0,
              mode_starts: 0,
              mode_completes: 0,
              share_actions: 0,
              client_errors: 0,
            };
          }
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
          if (upper.includes('FROM GAME_TELEMETRY_EVENTS')) {
            return { results: [] };
          }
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

  const adminToken = 'append-only-test-admin-token';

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

  // 2. GET /api/telemetry (even when admin-authenticated) must not expose raw primary key `id` fields
  const discoveryRes = await telemetryGet({
    request: new Request('https://tohe-ulis.pages.dev/api/telemetry', {
      headers: { Authorization: `Bearer ${adminToken}` },
    }),
    env: { ROOMS: mockDb, TELEMETRY_ADMIN_TOKEN: adminToken },
  });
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
  const afterRes = await telemetryGet({
    request: new Request('https://tohe-ulis.pages.dev/api/telemetry', {
      headers: { Authorization: `Bearer ${adminToken}` },
    }),
    env: { ROOMS: mockDb, TELEMETRY_ADMIN_TOKEN: adminToken },
  });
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
