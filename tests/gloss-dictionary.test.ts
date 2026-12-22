import test from 'node:test';
import assert from 'node:assert/strict';

import {
  GAME_LANG_ORDER,
  GAME_LANG_PROFILES,
  type GameLangId,
} from '@/game/data/lexicon';
import {
  CANONICAL_AUDIO_KEYS,
  POLITENESS_TIERS,
} from '@/game/data/glossDictionaries/types';
import {
  _resetGlossDictionaryLoaderForTest,
  getCachedGlossDictionary,
  loadGlossDictionary,
  resolveGlossEntry,
  resolveHandoverNote,
} from '@/game/data/glossDictionaries/loader';
import {
  GLOSS_ONBOARDING_COPY,
  mapBrowserLocaleToGlossLang,
} from '@/game/data/glossLocale';
import {
  LEGACY_V3_STORAGE_KEY,
  STORE_STORAGE_KEY,
  VALID_GLOSS_LANGS,
  migrateLegacyV3,
  useToHeGameStore,
} from '@/game/store/game-ui-store';
import { createDefaultDna } from '@/atelier/engine/figurineDna';
import { resolvePostcardLabels } from '@/atelier/engine/postcardExporter';

test('gloss dictionaries: all 7 bundles have 31 canonical audioKeys and 7x3 handover notes', async () => {
  _resetGlossDictionaryLoaderForTest();

  // Verify CANONICAL_AUDIO_KEYS matches all 31 keys in lexicon.ts
  const enProf = GAME_LANG_PROFILES.en;
  const lexiconKeys = [
    enProf.orderGreeting.audioKey,
    enProf.cheerLine.audioKey,
    ...enProf.handoverCards.map((c) => c.audioKey),
    ...Object.values(enProf.dyes).map((w) => w.audioKey),
    ...Object.values(enProf.mixes).map((w) => w.audioKey),
    ...Object.values(enProf.bases).map((w) => w.audioKey),
    ...Object.values(enProf.accessories).map((w) => w.audioKey),
  ];
  assert.equal(new Set(lexiconKeys).size, 31);
  assert.equal(CANONICAL_AUDIO_KEYS.length, 31);

  for (const lang of GAME_LANG_ORDER) {
    const dict = await loadGlossDictionary(lang);
    assert.ok(dict, `Expected dictionary to load for ${lang}`);
    assert.equal(dict.lang, lang);

    for (const key of CANONICAL_AUDIO_KEYS) {
      assert.ok(
        typeof dict.entries[key] === 'string' && dict.entries[key].trim().length > 0,
        `Missing gloss entry ${lang}.${key}`,
      );
    }

    for (const targetLang of GAME_LANG_ORDER) {
      for (const tier of POLITENESS_TIERS) {
        const note = dict.handoverNotes[targetLang]?.[tier];
        assert.ok(
          typeof note === 'string' && note.trim().length > 0,
          `Missing handoverNote ${lang} -> ${targetLang}.${tier}`,
        );
      }
    }

    // Verify Japanese editorial note for Vietnamese elder politeness explains "cháu ... ạ"
    if (lang === 'jp') {
      assert.match(dict.handoverNotes.vi.respectful, /cháu.*ạ/);
      assert.match(dict.handoverNotes.jp.respectful, /敬語|Keigo/);
    }
    if (lang === 'en') {
      assert.match(dict.handoverNotes.jp.respectful, /Keigo/);
      assert.match(dict.handoverNotes.kr.respectful, /합니다체|hamnidache/);
      assert.match(dict.handoverNotes.fr.respectful, /vous/);
      assert.match(dict.handoverNotes.cn.blunt, /Mianzi/);
      assert.match(dict.handoverNotes.ru.respectful, /Вы/);
      assert.match(dict.handoverNotes.vi.respectful, /cháu.*ạ/);
    }
  }
});

test('gloss loader: caches active chunk and degrades gracefully when offline chunk fails', async () => {
  let loadCalls = 0;
  _resetGlossDictionaryLoaderForTest(async () => {
    loadCalls += 1;
    throw new Error('ChunkLoadError: offline');
  });

  // Must not throw when dynamic import rejects offline
  const failed = await loadGlossDictionary('jp');
  assert.equal(failed, null);
  assert.equal(getCachedGlossDictionary('jp'), null);
  assert.equal(loadCalls, 1);

  // Degrades gracefully to canonical lexicon native text in jp
  const fallbackWord = resolveGlossEntry(null, 'jp', 'vi', 'dye_gac');
  assert.equal(fallbackWord, GAME_LANG_PROFILES.jp.dyes.gac.native);

  // Off or same-language returns empty string
  assert.equal(resolveGlossEntry(null, 'off', 'vi', 'dye_gac'), '');
  assert.equal(resolveGlossEntry(null, 'vi', 'vi', 'dye_gac'), '');

  // Handover note degrades gracefully when dictionary is null
  const fallbackNote = resolveHandoverNote(null, 'jp', 'vi', 'respectful', 'fallback');
  assert.ok(fallbackNote.trim().length > 0);

  // Restore default importer and verify caching
  _resetGlossDictionaryLoaderForTest();
  const d1 = await loadGlossDictionary('fr');
  const d2 = await loadGlossDictionary('fr');
  assert.ok(d1);
  assert.equal(d1, d2);
  assert.equal(getCachedGlossDictionary('fr'), d1);
});

test('gloss locale mapper and onboarding copy cover all 7 languages', () => {
  assert.equal(mapBrowserLocaleToGlossLang('ja'), 'jp');
  assert.equal(mapBrowserLocaleToGlossLang('ja-JP'), 'jp');
  assert.equal(mapBrowserLocaleToGlossLang('ko-KR'), 'kr');
  assert.equal(mapBrowserLocaleToGlossLang('zh-CN'), 'cn');
  assert.equal(mapBrowserLocaleToGlossLang('zh-Hant-TW'), 'cn');
  assert.equal(mapBrowserLocaleToGlossLang('fr-CA'), 'fr');
  assert.equal(mapBrowserLocaleToGlossLang('ru-RU'), 'ru');
  assert.equal(mapBrowserLocaleToGlossLang('vi-VN'), 'vi');
  assert.equal(mapBrowserLocaleToGlossLang('en-US'), 'en');
  assert.equal(mapBrowserLocaleToGlossLang('de-DE'), null);
  assert.equal(mapBrowserLocaleToGlossLang(''), null);
  assert.equal(mapBrowserLocaleToGlossLang(null), null);

  for (const lang of GAME_LANG_ORDER) {
    const copy = GLOSS_ONBOARDING_COPY[lang];
    assert.ok(copy.prompt.trim().length > 0);
    assert.ok(copy.acceptBtn.trim().length > 0);
    assert.ok(copy.dismissBtn.trim().length > 0);
    assert.ok(copy.offOption.trim().length > 0);
    assert.ok(copy.menuTitle.trim().length > 0);
  }
});

test('game-ui-store: accepts all 7 gloss languages, glossOnboarded, greetingAudioKey, and legacy migration', () => {
  assert.deepEqual([...VALID_GLOSS_LANGS], ['off', ...GAME_LANG_ORDER]);

  const store = useToHeGameStore.getState();
  for (const lang of GAME_LANG_ORDER) {
    store.setGlossLang(lang);
    assert.equal(useToHeGameStore.getState().glossLang, lang);
  }
  store.setGlossLang('off');
  assert.equal(useToHeGameStore.getState().glossLang, 'off');

  store.markGlossOnboarded();
  assert.equal(useToHeGameStore.getState().glossOnboarded, true);

  store.addCollectionItem({
    dna: createDefaultDna({ baseId: 'carp', accId: 'nonla' }),
    lang: 'vi',
    orderId: 'ord-carp-sunset',
    stars: 3,
    greetingAudioKey: 'greet_respectful',
    nativeLine: GAME_LANG_PROFILES.vi.handoverCards[2].native,
    phonetic: GAME_LANG_PROFILES.vi.handoverCards[2].phonetic,
  });
  const saved = useToHeGameStore.getState().collection[0];
  assert.equal(saved.greetingAudioKey, 'greet_respectful');

  // Legacy v3 migration stays backward-compatible
  const mem = new Map<string, string>();
  mem.set(
    LEGACY_V3_STORAGE_KEY,
    JSON.stringify({
      state: {
        bestRushScore: 42,
        collection: [
          {
            id: 'legacy-1',
            dna: createDefaultDna({ baseId: 'lotus' }),
            lang: 'jp',
            orderId: 'ord-lotus-pink',
            stars: 3,
          },
        ],
      },
    }),
  );
  const migrated = migrateLegacyV3({
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => {
      mem.set(k, v);
    },
    removeItem: (k) => {
      mem.delete(k);
    },
  });
  assert.ok(migrated);
  assert.equal(migrated.bestRushScore, 42);
  assert.equal(migrated.glossLang, 'off');
  const v4Raw = mem.get(STORE_STORAGE_KEY);
  assert.ok(v4Raw);
  const v4Parsed = JSON.parse(v4Raw) as { state: { glossOnboarded: boolean } };
  assert.equal(v4Parsed.state.glossOnboarded, false);
});

test('postcardExporter: resolvePostcardLabels supports all 7 editorial gloss languages', async () => {
  _resetGlossDictionaryLoaderForTest();
  const dna = createDefaultDna({ baseId: 'carp', accId: 'nonla', p1: 'gac', p2: 'hoe' });
  const basePayload = {
    dna,
    titleVi: 'Cá Chép · Nón Lá',
    titleEn: 'Lucky Carp · Conical Hat',
    greetingAudioKey: 'greet_respectful',
    nativeLine: GAME_LANG_PROFILES.vi.handoverCards[2].native,
    romanization: GAME_LANG_PROFILES.vi.handoverCards[2].phonetic,
    glossVi: GAME_LANG_PROFILES.vi.handoverCards[2].meaningVi,
    glossEn: GAME_LANG_PROFILES.vi.handoverCards[2].meaningEn,
    culturalNote: 'Cultural Bridge',
    locale: 'en' as const,
    lang: 'vi' as GameLangId,
  };

  // Off -> empty gloss, subtitle stays culturalNote
  const offLabels = resolvePostcardLabels({ ...basePayload, glossLang: 'off' }, null);
  assert.equal(offLabels.gloss, '');
  assert.equal(offLabels.subtitle, 'Cultural Bridge');

  // Japanese gloss on Vietnamese postcard
  const jpDict = await loadGlossDictionary('jp');
  const jpLabels = resolvePostcardLabels({ ...basePayload, glossLang: 'jp' }, jpDict);
  assert.equal(jpLabels.gloss, jpDict!.entries.greet_respectful);
  assert.equal(
    jpLabels.subtitle,
    `${jpDict!.entries.base_carp} · ${jpDict!.entries.acc_nonla}`,
  );

  // French gloss on Russian postcard
  const frDict = await loadGlossDictionary('fr');
  const frLabels = resolvePostcardLabels(
    { ...basePayload, lang: 'ru', glossLang: 'fr' },
    frDict,
  );
  assert.equal(frLabels.gloss, frDict!.entries.greet_respectful);
  assert.equal(
    frLabels.subtitle,
    `${frDict!.entries.base_carp} · ${frDict!.entries.acc_nonla}`,
  );
});
