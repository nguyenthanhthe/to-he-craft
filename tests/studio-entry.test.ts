import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveStudioEntry } from '@/studio/entry';
import { STUDIO_COPY, STUDIO_LANGS, type StudioCopy } from '@/studio/copy';
import { CLAY_FACES, CULTURAL_ACCESSORIES, FOLK_BASES } from '@/atelier/data/atelierCatalog';
import { FOLK_PIGMENTS } from '@/atelier/engine/pigmentRecipes';
import { FESTIVAL_ORDERS } from '@/game/engine/craftLoopEngine';
import { GAME_LANG_PROFILES } from '@/game/data/lexicon';

const ORIGIN = 'https://tohe.example';

test('studio entry: default and unknown queries open Studio', () => {
  assert.deepEqual(resolveStudioEntry('', ORIGIN), { kind: 'studio' });
  assert.deepEqual(resolveStudioEntry('?foo=bar', ORIGIN), { kind: 'studio' });
  assert.deepEqual(resolveStudioEntry('?pin=12345', ORIGIN), { kind: 'studio' });
  assert.deepEqual(resolveStudioEntry('?wall=abc', ORIGIN), { kind: 'studio' });
});

test('studio entry: classroom pin keeps the /study handoff', () => {
  assert.deepEqual(resolveStudioEntry('?pin=123456', ORIGIN), {
    kind: 'pin',
    href: 'https://tohe.example/study?pin=123456',
  });
  assert.deepEqual(resolveStudioEntry('?pin=12-34-56', `${ORIGIN}/`), {
    kind: 'pin',
    href: 'https://tohe.example/study?pin=123456',
  });
  assert.deepEqual(resolveStudioEntry('?pin=123456&wall=ABCDEF', ORIGIN), {
    kind: 'pin',
    href: 'https://tohe.example/study?pin=123456',
  });
});

test('studio entry: wall code keeps the lazy Stage Express join', () => {
  assert.deepEqual(resolveStudioEntry('?wall=ab12cd', ORIGIN), { kind: 'wall', wallCode: 'AB12CD' });
  assert.deepEqual(resolveStudioEntry('?wall=ab-12-cd', ORIGIN), { kind: 'wall', wallCode: 'AB12CD' });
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
    copy.skipFilm, copy.loadingWorkshop, copy.backToModes, copy.timerLabel,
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
  ];
}

test('studio copy: VI and EN share every key and carry no legacy links', () => {
  const viKeys = leafKeys(STUDIO_COPY.vi).sort();
  const enKeys = leafKeys(STUDIO_COPY.en).sort();
  assert.deepEqual(viKeys, enKeys);
  assert.deepEqual(STUDIO_LANGS, ['vi', 'en']);
  assert.notEqual(STUDIO_COPY.vi.skipFilm, STUDIO_COPY.en.skipFilm);
  assert.equal(STUDIO_COPY.vi.title, 'Tò He');
  assert.equal(STUDIO_COPY.en.title, 'Tò He');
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
    const profile = GAME_LANG_PROFILES[lang];
    assert.equal(profile.handoverCards.length, 3);
    assert.ok(profile.handoverCards.some((card) => card.tier === challenge.targetTier));
    for (const card of profile.handoverCards) {
      assert.ok(card.native.trim());
    }
  }
});
