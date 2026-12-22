import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOTANICAL_DYE_RECIPES,
  getCodexUi,
  getStudioFestivalMeta,
  HERITAGE_CHAPTERS,
  isStudioFestivalId,
  loadStudioFestival,
  saveStudioFestival,
  STUDIO_FESTIVAL_IDS,
  STUDIO_FESTIVALS,
} from '../src/studio/culturalCodex';
import { STUDIO_LANGS } from '../src/studio/copy';

test('cultural codex: heritage chapters, 10 botanical dye blends, and 4 seasonal festivals are well-formed', () => {
  assert.ok(HERITAGE_CHAPTERS.length >= 4);
  for (const chapter of HERITAGE_CHAPTERS) {
    assert.ok(chapter.titleVi.length > 0 && chapter.titleEn.length > 0);
    assert.ok(chapter.bodyVi.length > 20 && chapter.bodyEn.length > 20);
  }

  assert.equal(BOTANICAL_DYE_RECIPES.length, 10);
  const seenKeys = new Set<string>();
  for (const recipe of BOTANICAL_DYE_RECIPES) {
    assert.ok(!seenKeys.has(recipe.id), `duplicate dye recipe ${recipe.id}`);
    seenKeys.add(recipe.id);
    assert.match(recipe.blend.hex, /^#[0-9A-Fa-f]{6}$/);
    assert.ok(recipe.blend.nameVi.length > 0 && recipe.blend.nameEn.length > 0);
  }

  assert.equal(STUDIO_FESTIVALS.length, STUDIO_FESTIVAL_IDS.length);
  for (const id of STUDIO_FESTIVAL_IDS) {
    assert.equal(isStudioFestivalId(id), true);
    const meta = getStudioFestivalMeta(id);
    assert.equal(meta.id, id);
    assert.equal(meta.swatches.length, 3);
  }
  assert.equal(isStudioFestivalId('invalid-season'), false);
});

test('cultural codex: festival theme persists safely in storage and falls back on invalid values', () => {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };

  assert.equal(loadStudioFestival(mockStorage), 'default');
  saveStudioFestival('trungthu', mockStorage);
  assert.equal(loadStudioFestival(mockStorage), 'trungthu');

  store.set('tohe_studio_festival_v1', 'unknown-festival');
  assert.equal(loadStudioFestival(mockStorage), 'default');
});

test('cultural codex: UI labels cover all 12 playable Studio languages', () => {
  for (const lang of STUDIO_LANGS) {
    const ui = getCodexUi(lang);
    assert.ok(ui.buttonLabel.length > 0, `missing buttonLabel for ${lang}`);
    assert.ok(ui.title.length > 0, `missing title for ${lang}`);
    assert.ok(ui.tabHeritage.length > 0 && ui.tabDyes.length > 0 && ui.tabFestivals.length > 0);
    assert.ok(ui.blendAppliedToast('Test').includes('Test'));
    assert.ok(ui.festivalAppliedToast('Tết').includes('Tết'));
  }
});
