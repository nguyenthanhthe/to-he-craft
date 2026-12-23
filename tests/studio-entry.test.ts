import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import sharp from 'sharp';
import { Scene } from 'three';
import { travelPose } from '@/studio/boothTravel';
import { signatures, traceSignature, SPARKS } from '@/game/engine/tohe3d/awakeningArt';
import { awakeningAccent, awakeningNotes, awakeningPose } from '@/game/engine/awakening';
import { FOLK_BASE_IDS } from '@/atelier/engine/figurineDna';
import { WORLD_BASE_IDS } from '@/studio/worldCatalog';
import { modelKit, soulShot } from '@/studio/soulShot';
import { resolveStudioEntry } from '@/studio/entry';
import {
  getStudioLangDir,
  isStudioLang,
  STUDIO_COPY,
  STUDIO_LANG_META,
  STUDIO_LANGS,
  type StudioCopy,
} from '@/studio/copy';
import {
  createBenchRendererSession,
  usesIllustratedBench,
  type BenchRendererState,
} from '@/game/engine/benchRenderer';
import { CLAY_FACES, CULTURAL_ACCESSORIES, FOLK_BASES } from '@/atelier/data/atelierCatalog';
import { FOLK_PIGMENTS } from '@/atelier/engine/pigmentRecipes';
import { FESTIVAL_ORDERS } from '@/game/engine/craftLoopEngine';

const ORIGIN = 'https://tohe.example';

type StitchManifestAsset = {
  shot: string;
  orientation: '16x9' | '9x16';
  source: { path: string; sha256: string; bytes: number; width: number; height: number };
  derivative: {
    path: string;
    url: string;
    sha256: string;
    bytes: number;
    width: number;
    height: number;
    format: string;
    fidelity: { psnrDb: number; mae: number; maxChannelDiff: number };
  };
};

type StitchManifest = {
  schema: number;
  recipe: {
    encoder: string;
    format: string;
    options: { quality: number; effort: number };
    resize: string;
    crop: string;
    color: string;
  };
  budgets: {
    maxTotalDerivativeBytes: number;
    maxOrientationDerivativeBytes: number;
    minPsnrDb: number;
    maxAvgMae: number;
  };
  totals: {
    sourceBytes: Record<'16x9' | '9x16' | 'all', number>;
    derivativeBytes: Record<'16x9' | '9x16' | 'all', number>;
    reductionPercent: Record<'16x9' | '9x16' | 'all', number>;
    minPsnrDb: number;
    avgMae: number;
  };
  assets: StitchManifestAsset[];
};

const repoRoot = process.cwd();

function readStitchManifest(): StitchManifest {
  return JSON.parse(
    fs.readFileSync(path.join(repoRoot, 'assets', 'stitch', 'manifest.json'), 'utf8'),
  ) as StitchManifest;
}

function sha256(buffer: Buffer): string {
  return createHash('sha256').update(buffer).digest('hex');
}

async function decodedRgb(buffer: Buffer) {
  const { data, info } = await sharp(buffer).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height, channels: info.channels };
}

test('stitch delivery: manifest pins provenance and only optimized AVIF derivatives ship in public', async () => {
  const manifest = readStitchManifest();
  assert.equal(manifest.schema, 1);
  assert.equal(manifest.recipe.encoder, 'sharp');
  assert.equal(manifest.recipe.format, 'avif');
  assert.deepEqual(manifest.recipe.options, { quality: 70, effort: 6 });
  assert.equal(manifest.recipe.resize, 'none');
  assert.equal(manifest.recipe.crop, 'none');
  assert.equal(manifest.recipe.color, 'unchanged');
  assert.equal(manifest.assets.length, 8);

  const publicDir = path.join(repoRoot, 'public', 'stitch');
  const shipped = fs.readdirSync(publicDir).sort();
  const expected = manifest.assets.map((asset) => path.basename(asset.derivative.path)).sort();
  assert.deepEqual(shipped, expected);
  assert.equal(shipped.some((name) => /\.(jpe?g|png)$/i.test(name)), false);

  for (const asset of manifest.assets) {
    assert.match(asset.source.path, /^assets\/stitch\/.+\.jpg$/);
    assert.match(asset.derivative.path, /^public\/stitch\/.+\.avif$/);
    assert.equal(asset.derivative.url, `/stitch/${path.basename(asset.derivative.path)}`);
    assert.equal(asset.derivative.format, 'avif');

    const source = fs.readFileSync(path.join(repoRoot, asset.source.path));
    assert.equal(source.length, asset.source.bytes, `${asset.source.path} bytes`);
    assert.equal(sha256(source), asset.source.sha256, `${asset.source.path} sha256`);
    const sourceMeta = await sharp(source).metadata();
    assert.equal(sourceMeta.width, asset.source.width);
    assert.equal(sourceMeta.height, asset.source.height);

    const derivative = fs.readFileSync(path.join(repoRoot, asset.derivative.path));
    assert.equal(derivative.length, asset.derivative.bytes, `${asset.derivative.path} bytes`);
    assert.equal(sha256(derivative), asset.derivative.sha256, `${asset.derivative.path} sha256`);
    const derivativeMeta = await sharp(derivative).metadata();
    assert.equal(derivativeMeta.mediaType, 'image/avif');
    assert.equal(derivativeMeta.width, asset.derivative.width);
    assert.equal(derivativeMeta.height, asset.derivative.height);
    assert.equal(derivativeMeta.width, asset.source.width);
    assert.equal(derivativeMeta.height, asset.source.height);
  }
});

test('stitch delivery: offline decoded fidelity and byte budgets hold', async () => {
  const manifest = readStitchManifest();
  const { budgets } = manifest;
  const derivativeBytes = { '16x9': 0, '9x16': 0, all: 0 };
  const sourceBytes = { '16x9': 0, '9x16': 0, all: 0 };
  const psnrs: number[] = [];
  const maes: number[] = [];

  for (const asset of manifest.assets) {
    const sourceBuffer = fs.readFileSync(path.join(repoRoot, asset.source.path));
    const derivativeBuffer = fs.readFileSync(path.join(repoRoot, asset.derivative.path));
    const source = await decodedRgb(sourceBuffer);
    const derivative = await decodedRgb(derivativeBuffer);
    assert.equal(source.channels, 3);
    assert.equal(derivative.channels, 3);
    assert.equal(derivative.width, source.width);
    assert.equal(derivative.height, source.height);

    let squaredError = 0;
    let absoluteError = 0;
    let maxChannelDiff = 0;
    for (let i = 0; i < source.data.length; i += 1) {
      const diff = source.data[i] - derivative.data[i];
      const abs = Math.abs(diff);
      squaredError += diff * diff;
      absoluteError += abs;
      if (abs > maxChannelDiff) maxChannelDiff = abs;
    }
    const mse = squaredError / source.data.length;
    const psnr = 10 * Math.log10((255 * 255) / mse);
    const mae = absoluteError / source.data.length;
    assert.ok(Math.abs(psnr - asset.derivative.fidelity.psnrDb) < 0.01, `${asset.shot} PSNR`);
    assert.ok(Math.abs(mae - asset.derivative.fidelity.mae) < 0.001, `${asset.shot} MAE`);
    assert.equal(maxChannelDiff, asset.derivative.fidelity.maxChannelDiff);
    assert.ok(psnr >= budgets.minPsnrDb, `${asset.shot} ${asset.orientation} PSNR ${psnr}`);

    psnrs.push(psnr);
    maes.push(mae);
    sourceBytes[asset.orientation] += sourceBuffer.length;
    sourceBytes.all += sourceBuffer.length;
    derivativeBytes[asset.orientation] += derivativeBuffer.length;
    derivativeBytes.all += derivativeBuffer.length;
  }

  const avgMae = maes.reduce((sum, value) => sum + value, 0) / maes.length;
  assert.ok(avgMae <= budgets.maxAvgMae);
  assert.deepEqual(manifest.totals.sourceBytes, sourceBytes);
  assert.deepEqual(manifest.totals.derivativeBytes, derivativeBytes);
  assert.ok(manifest.totals.minPsnrDb >= budgets.minPsnrDb);
  assert.ok(manifest.totals.avgMae <= budgets.maxAvgMae);
  for (const orientation of ['16x9', '9x16'] as const) {
    assert.ok(derivativeBytes[orientation] <= budgets.maxOrientationDerivativeBytes);
    assert.ok(derivativeBytes[orientation] < sourceBytes[orientation]);
  }
  assert.ok(derivativeBytes.all <= budgets.maxTotalDerivativeBytes);
  assert.ok(derivativeBytes.all < sourceBytes.all);
});

test('stitch delivery: CraftFilm animates four Stitch paintings across eight shots with Motion and no WebGL', async () => {
  const source = fs.readFileSync(path.join(repoRoot, 'src', 'studio', 'CraftFilm.tsx'), 'utf8');
  for (const frame of ['village', 'trays', 'hands', 'artisan']) {
    assert.ok(source.includes(`file: '${frame}'`));
    const file = path.join(repoRoot, 'public', 'art', `stitch-${frame}.avif`);
    const meta = await sharp(file).metadata();
    assert.equal(meta.width, 1376);
    assert.equal(meta.height, 768);
    assert.ok(fs.statSync(file).size < 200000);
  }
  assert.equal(source.match(/file: 'artisan'/g)?.length, 4);
  assert.ok(source.includes('image.decode()'));
  assert.ok(source.includes('toheSpiritGrad'), 'CraftFilm must render the swirling golden light stream');
  assert.ok(source.includes('toheLifeHalo'), 'CraftFilm must render the breath-of-life bloom halo');
  assert.ok(source.includes('unlockAndStartBgm'), 'CraftFilm skip gesture must unlock mobile Web Audio');
  assert.equal(/from ['"]three['"]|ToHe3DScene|WebGLRenderer/i.test(source), false, 'CraftFilm must remain WebGL-free');
  assert.equal(source.includes('/stitch/shot_'), false);
  assert.equal(/image-rendering:\s*pixelated/i.test(source), false, 'CraftFilm must not use pixel-art');
  const manifest = readStitchManifest();
  for (const asset of manifest.assets) {
    assert.ok(
      fs.existsSync(path.join(repoRoot, asset.derivative.path)),
      `${asset.derivative.path} missing`,
    );
  }
});

function createFakeCanvas() {
  const listeners: Record<
    'webglcontextlost' | 'webglcontextrestored',
    Set<(event: Event) => void>
  > = {
    webglcontextlost: new Set(),
    webglcontextrestored: new Set(),
  };
  return {
    addEventListener(
      type: 'webglcontextlost' | 'webglcontextrestored',
      listener: (event: Event) => void,
    ) {
      listeners[type].add(listener);
    },
    removeEventListener(
      type: 'webglcontextlost' | 'webglcontextrestored',
      listener: (event: Event) => void,
    ) {
      listeners[type].delete(listener);
    },
    listenerCount(type: 'webglcontextlost' | 'webglcontextrestored') {
      return listeners[type].size;
    },
    fire(type: 'webglcontextlost' | 'webglcontextrestored', event: Event) {
      for (const listener of [...listeners[type]]) listener(event);
    },
  };
}

test('bench renderer: real 3D session handles context loss/restore and disposes cleanly once', () => {
  const canvas = createFakeCanvas();
  const states: BenchRendererState[] = [];
  let created = 0;
  let disposed = 0;
  let lost = 0;
  let restored = 0;
  let fallbacks = 0;
  const session = createBenchRendererSession({
    canvas,
    require3D: true,
    createStudio: () => {
      created += 1;
      return {
        dispose: () => {
          disposed += 1;
        },
      };
    },
    onState: (state) => states.push(state),
    onContextLost: () => {
      lost += 1;
    },
    onContextRestored: () => {
      restored += 1;
    },
    onFallback: () => {
      fallbacks += 1;
    },
  });

  assert.equal(created, 1);
  assert.deepEqual(states, ['active']);
  assert.equal(session.getState(), 'active');
  assert.ok(session.getStudio());
  assert.equal(canvas.listenerCount('webglcontextlost'), 1);
  assert.equal(canvas.listenerCount('webglcontextrestored'), 1);

  let prevented = false;
  canvas.fire('webglcontextlost', {
    preventDefault: () => {
      prevented = true;
    },
  } as unknown as Event);
  assert.equal(prevented, true, 'context-lost must call preventDefault so restore is possible');
  assert.deepEqual(states, ['active', 'context-lost']);
  assert.equal(session.getState(), 'context-lost');
  assert.equal(lost, 1);

  canvas.fire('webglcontextrestored', { preventDefault() {} } as unknown as Event);
  assert.deepEqual(states, ['active', 'context-lost', 'active']);
  assert.equal(session.getState(), 'active');
  assert.equal(restored, 1);
  assert.equal(fallbacks, 0);

  session.dispose();
  assert.equal(disposed, 1);
  assert.equal(session.getStudio(), null);
  assert.equal(canvas.listenerCount('webglcontextlost'), 0);
  assert.equal(canvas.listenerCount('webglcontextrestored'), 0);
  session.dispose();
  assert.equal(disposed, 1, 'dispose must be idempotent');
});

test('bench renderer: Studio require3D fails explicitly instead of reporting 2D fallback success', () => {
  const canvas = createFakeCanvas();
  const states: BenchRendererState[] = [];
  let fallbacks = 0;
  const session = createBenchRendererSession({
    canvas,
    require3D: true,
    createStudio: () => {
      throw new Error('WebGL unavailable');
    },
    onState: (state) => states.push(state),
    onFallback: () => {
      fallbacks += 1;
    },
  });

  assert.deepEqual(states, ['unavailable']);
  assert.equal(session.getState(), 'unavailable');
  assert.equal(session.getStudio(), null);
  assert.equal(fallbacks, 0, 'Studio must never enter the 2D fallback path');
  session.dispose();
  assert.equal(canvas.listenerCount('webglcontextlost'), 0);
  assert.equal(canvas.listenerCount('webglcontextrestored'), 0);
});

test('bench renderer: legacy routes keep their illustrated 2D fallback callback', () => {
  const canvas = createFakeCanvas();
  const states: BenchRendererState[] = [];
  let fallbacks = 0;
  const session = createBenchRendererSession({
    canvas,
    require3D: false,
    createStudio: () => {
      throw new Error('WebGL unavailable');
    },
    onState: (state) => states.push(state),
    onFallback: () => {
      fallbacks += 1;
    },
  });

  assert.deepEqual(states, ['unavailable']);
  assert.equal(fallbacks, 1);
  session.dispose();
});

test('studio 3D contract: both modes require Three.js, surface recovery outside the film, and pause the clock', () => {
  const bench = fs.readFileSync(
    path.join(repoRoot, 'src', 'game', 'components', 'GameBenchCanvas.tsx'),
    'utf8',
  );
  assert.ok(bench.includes('createBenchRendererSession('));
  assert.ok(bench.includes('require3D = false'));
  assert.ok(bench.includes('usesIllustratedBench(require3DRef.current, rendererStateRef.current)'));
  assert.match(bench, /onFallback: \(\) => \{[^}]*wakeRef\.current\?\.\(\);[^}]*preloadGameSprites/);
  assert.equal(bench.includes('webglFailedRef'), false);
  assert.ok(bench.includes('key={rendererRetryTick}'));
  assert.ok(
    bench.includes("if (require3DRef.current && rendererStateRef.current !== 'active') return;"),
  );
  assert.ok(bench.includes('stopLoopRef.current = stop'));
  assert.ok(bench.includes('window.cancelAnimationFrame(rafId)'));
  assert.ok(bench.includes('createClaySim(require3D ? dna.mix / 100 : 0)'));
  assert.ok(bench.includes('resetClaySim(simRef.current, resetMix / 100)'));
  assert.ok(bench.includes('lastReportedMixRef.current = resetMix'));

  const workshop = fs.readFileSync(
    path.join(repoRoot, 'src', 'studio', 'StudioWorkshop.tsx'),
    'utf8',
  );
  assert.match(workshop, /\n\s+require3D\r?\n/);
  assert.ok(workshop.includes('rendererRetryTick={rendererRetryTick}'));
  assert.ok(workshop.includes('onRendererStateChange={handleRendererState}'));
  assert.ok(workshop.includes('disabled={!rendererReady}'));
  assert.ok(workshop.includes("role={rendererState === 'unavailable' ? 'alert' : 'status'}"));
  assert.ok(workshop.includes('setRendererRetryTick((n) => n + 1)'));
  assert.ok(workshop.includes('setSession((s) => applyCraftRendererState(s, next, nowMs))'));
  assert.ok(workshop.includes('setPhase(retryCraftPhase)'));
  assert.ok(workshop.includes("session.status !== 'paused'"));
  assert.ok(workshop.includes('clockRunning = running && rendererReady'));
  assert.ok(workshop.includes('setSession((s) => prepareCraftChallenge(s, nowMs))'));
  assert.equal(workshop.includes('stitch-film'), false);

  const film = fs.readFileSync(path.join(repoRoot, 'src', 'studio', 'CraftFilm.tsx'), 'utf8');
  assert.equal(film.includes('renderer'), false);
  assert.equal(film.includes('webgl'), false);
  assert.equal(film.includes('webglRetry'), false);
  assert.equal(film.includes('stitch-renderer-state'), false);
});

test('studio entry: all queries including former legacy params open Studio directly', () => {
  assert.deepEqual(resolveStudioEntry('', ORIGIN), { kind: 'studio' });
  assert.deepEqual(resolveStudioEntry('?foo=bar', ORIGIN), { kind: 'studio' });
  assert.deepEqual(resolveStudioEntry('?pin=123456', ORIGIN), { kind: 'studio' });
  assert.deepEqual(resolveStudioEntry('?wall=AB12CD', ORIGIN), { kind: 'studio' });
});

function leafKeys(value: object, prefix = ''): string[] {
  return Object.entries(value).flatMap(([key, child]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    if (child && typeof child === 'object') return leafKeys(child, path);
    return [path];
  });
}

function allCopyStrings(copy: StudioCopy): string[] {
  const parts = {
    first: 'First',
    second: 'Second',
    blend: 'Blend',
    base: 'Base',
    acc: 'Accessory',
  };
  return [
    copy.title, copy.studioBadge, copy.tagline, copy.languageLabel,
    copy.challenge, copy.challengeDesc, copy.free, copy.freeDesc,
    copy.skipFilm, copy.soundOn, copy.soundOff, copy.soundOnShort, copy.soundOffShort,
    copy.loadingWorkshop, copy.backToModes, copy.timerLabel,
    copy.briefingTitle, copy.briefingInstructions(parts), copy.briefingDuration(60),
    copy.ready, copy.deliveredTitle, copy.expiredTitle, copy.stars(3),
    copy.perfectMatch, copy.partialMatch('Recipe', 'Blend'), copy.tryAgain,
    copy.challengeBenchTitle, copy.freeBenchTitle, copy.pigmentLabel(1),
    copy.pickPigments(80), copy.shapeDough, copy.shapeLabel, copy.faceLabel,
    copy.traceHint, copy.strokeButton(1), copy.accessoryLabel, copy.lightLabel,
    copy.lights.morning, copy.lights.golden, copy.lights.lantern,
    copy.plumpnessLabel, copy.carve, copy.rotate, copy.glaze,
    copy.carveHint(1, 6), copy.rotateHint, copy.undoCarve, copy.handOver,
    copy.greetingPrompt, copy.greetingRetry,
    ...copy.greetingCards.map((card) => card.label),
    copy.bench.doughReadyHint, copy.bench.kneadSwirlCta, copy.bench.quickKneadBtn,
    copy.bench.dyePrompt, copy.bench.sculptPickMascotFirst,
    copy.bench.sculptStepProgress(1, 2), ...Object.values(copy.bench.sculptGestureHints),
    copy.bench.dropAccHere, copy.bench.flickUpHint,
    copy.webglUnavailableTitle, copy.webglUnavailableBody,
    copy.webglLostTitle, copy.webglLostBody, copy.webglRetry,
    copy.paintPartsTitle, ...Object.values(copy.paintPartChannels), copy.paintReset,
    copy.saveKeepsake, copy.keepsakeSaved, copy.keepsakesTitle, copy.deleteKeepsake,
    copy.toggleToolsShow, copy.toggleToolsHide,
  ];
}

test('studio copy: all 12 playable languages share every key, RTL metadata, and carry no legacy links', () => {
  const viKeys = leafKeys(STUDIO_COPY.vi).sort();
  assert.deepEqual(STUDIO_LANGS, ['vi', 'en', 'ja', 'ko', 'zh', 'fr', 'es', 'de', 'th', 'id', 'pt', 'ar']);
  assert.equal(Object.keys(STUDIO_LANG_META).length, 12);
  assert.equal(isStudioLang('ja'), true);
  assert.equal(isStudioLang('ar'), true);
  assert.equal(isStudioLang('xx'), false);
  assert.equal(getStudioLangDir('ar'), 'rtl');
  for (const lang of STUDIO_LANGS) {
    assert.deepEqual(leafKeys(STUDIO_COPY[lang]).sort(), viKeys, `${lang} copy keys must match vi`);
    assert.equal(getStudioLangDir(lang), lang === 'ar' ? 'rtl' : 'ltr');
    assert.equal(STUDIO_COPY[lang].title, 'Tò He');
  }
  assert.notEqual(STUDIO_COPY.vi.skipFilm, STUDIO_COPY.en.skipFilm);
  assert.notEqual(STUDIO_COPY.ja.skipFilm, STUDIO_COPY.en.skipFilm);
  assert.notEqual(STUDIO_COPY.ar.skipFilm, STUDIO_COPY.en.skipFilm);
  assert.equal(STUDIO_COPY.vi.studioBadge, 'Studio');
  assert.equal(STUDIO_COPY.en.studioBadge, 'Studio');

  const forbidden = ['/study', '/play', '/stage', '/account', '/profiles', '/review', '?wall=', '?pin='];
  for (const lang of STUDIO_LANGS) {
    const strings = allCopyStrings(STUDIO_COPY[lang]);
    assert.ok(strings.length > 20);
    for (const text of strings) {
      assert.ok(text.trim().length > 0, `${lang} copy has an empty string`);
      for (const needle of forbidden) {
        assert.equal(text.includes(needle), false, `${lang} copy leaks legacy link ${needle}: ${text}`);
      }
    }
  }
});

test('studio catalog: all 10 shapes, faces, accessories, pigments and VI/EN greeting cards are bilingual', () => {
  assert.equal(FOLK_BASES.length, 10);
  for (const item of FOLK_BASES) {
    assert.ok(item.nameVi.trim() && item.nameEn.trim(), `shape ${item.id} needs VI and EN names`);
  }
  for (const item of [...CLAY_FACES, ...CULTURAL_ACCESSORIES, ...FOLK_PIGMENTS]) {
    assert.ok(item.nameVi.trim() && item.nameEn.trim(), `catalog item ${item.id} needs VI and EN names`);
  }
  for (const pigment of FOLK_PIGMENTS) {
    assert.ok(pigment.shortVi.trim() && pigment.shortEn.trim());
  }
  const challenge = FESTIVAL_ORDERS[0];
  for (const lang of STUDIO_LANGS) {
    const cards = STUDIO_COPY[lang].greetingCards;
    assert.equal(cards.length, 3);
    assert.ok(cards.some((card) => card.tier === challenge.targetTier));
    for (const card of cards) {
      assert.ok(card.label.trim());
    }
  }
});

test('bench renderer: restore signal cannot claim a failed WebGL constructor is active', () => {
  const canvas = createFakeCanvas();
  const states: BenchRendererState[] = [];
  const session = createBenchRendererSession({
    canvas,
    require3D: true,
    createStudio() { throw new Error('no context'); },
    onState: (state) => states.push(state),
  });
  canvas.fire('webglcontextrestored', {} as Event);
  assert.equal(session.getStudio(), null);
  assert.deepEqual(states, ['unavailable']);
  session.dispose();
});

test('bench renderer: legacy live context loss wakes illustration without accepting it for Studio', () => {
  const canvas = createFakeCanvas();
  const states: BenchRendererState[] = [];
  const events: string[] = [];
  const session = createBenchRendererSession({
    canvas,
    require3D: false,
    createStudio: () => ({ dispose() {} }),
    onState: (state) => states.push(state),
    onContextLost: () => events.push('stop WebGL'),
    onFallback: () => events.push('wake illustration'),
  });
  canvas.fire('webglcontextlost', { preventDefault() {} } as unknown as Event);
  assert.deepEqual(events, ['stop WebGL', 'wake illustration']);
  assert.equal(usesIllustratedBench(false, session.getState()), true);
  assert.equal(usesIllustratedBench(true, session.getState()), false);
  canvas.fire('webglcontextrestored', {} as Event);
  assert.deepEqual(states, ['active', 'context-lost', 'active']);
  assert.equal(usesIllustratedBench(false, session.getState()), false);
  session.dispose();
});

test('stitch delivery: fixed-name derivatives are revalidated instead of immutable', () => {
  const headers = fs.readFileSync(path.join(repoRoot, 'public', '_headers'), 'utf8');
  const stitch = headers.match(/^\/stitch\/\*\r?\n[ \t]+Cache-Control:([^\r\n]+)/m)?.[1];
  assert.ok(stitch?.includes('max-age=0') && stitch.includes('must-revalidate'));
  assert.ok(!stitch?.includes('immutable'));
});

test('studio motion & audio: CraftFilm uses AnimatePresence with hydration-safe reduced motion and unlocks BGM', () => {
  const film = fs.readFileSync(path.join(repoRoot, 'src', 'studio', 'CraftFilm.tsx'), 'utf8');
  assert.ok(film.includes('AnimatePresence'));
  assert.ok(film.includes('useReducedMotion'));
  assert.ok(film.includes('unlockAndStartBgm'));

  const workshop = fs.readFileSync(path.join(repoRoot, 'src', 'studio', 'StudioWorkshop.tsx'), 'utf8');
  assert.equal(workshop.includes('sounds={null}'), false, 'StudioWorkshop must wire real sound engine callbacks');
  assert.ok(workshop.includes('StudioAudioToggle'));
});


test('cinematic hand places the dough eye before withdrawing and the rooster blinks', () => {
  const pose = soulShot(new Scene(), modelKit());
  const before = pose(7.199);
  assert.equal(before.eye.visible, false);
  assert.ok(before.touch.distanceTo(before.target) < 0.001);
  const contact = pose(7.2);
  assert.equal(contact.eye.visible, true);
  assert.ok(contact.touch.distanceTo(contact.target) < 0.00001);
  const released = pose(9);
  assert.ok(released.touch.distanceTo(released.target) > 0.4);
  assert.ok(pose(12.05).eye.scale.y < 0.1);
  assert.ok(Math.abs(pose(13).eye.scale.y - 1) < 1e-6);
});

test('counter camera follows a reversible monotonic path with stable endpoints', () => {
  let last = travelPose(0, false);
  assert.equal(last.approach, 0);
  assert.equal(last.opacity, 1);
  for (let i = 1; i <= 64; i++) {
    const next = travelPose(i / 64, false);
    assert.deepEqual(next, travelPose(1 - i / 64, true));
    assert.ok(next.approach >= last.approach && next.opacity <= last.opacity && next.zoom >= last.zoom);
    last = next;
  }
  assert.equal(last.approach, 1);
  assert.equal(last.opacity, 0);
  assert.equal(last.zoom, 1);
});

test('all figurines have distinct five-note awakenings that settle without changing the saved pose', () => {
  const ids = [...FOLK_BASE_IDS, ...WORLD_BASE_IDS];
  const notes = new Set<string>();
  for (const id of ids) {
    const phrase = awakeningNotes(id);
    assert.equal(phrase.length, 5);
    assert.ok(phrase.every(([delay, hz]) => delay >= 0 && delay < 1 && hz > 0));
    notes.add(JSON.stringify(phrase));
    const rest = { turn: 0, lift: 0, lean: 0 };
    assert.deepEqual(awakeningPose(id, 0), rest);
    assert.ok(awakeningPose(id, .5).lift > 0);
    assert.deepEqual(awakeningPose(id, 1), rest);
  }
  assert.equal(notes.size, ids.length);
});

test('every studio figure has a distinct bounded ribbon, tint and skewer gesture', () => {
  const ids = [...FOLK_BASE_IDS, ...WORLD_BASE_IDS];
  const paths = new Set<string>(), colours = new Set<number>(), gestures = new Set<string>();
  assert.equal(ids.length, 22);
  for (const id of ids) {
    const points = traceSignature(id);
    assert.equal(points.length, SPARKS * 3);
    assert.ok(points.every(x => Number.isFinite(x) && Math.abs(x) < 1.9), id);
    paths.add(JSON.stringify(points));
    colours.add(signatures[id].colour);
    gestures.add(JSON.stringify([.21,.43,.65,.86].map(t => awakeningAccent(id,t))));
    for (const t of [0,1,NaN]) assert.deepEqual(awakeningAccent(id,t), { slide: 0, pitch: 0 });
  }
  for (const set of [paths,colours,gestures]) assert.equal(set.size, ids.length);
});
