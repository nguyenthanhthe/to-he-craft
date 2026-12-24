import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  getStudioUi,
  isVisibleStudioLang,
  resolveUiLang,
  STUDIO_UI,
  TTS_LOCALE_MAP,
  VISIBLE_STUDIO_LANGS,
  VOICE_DIR_MAP,
} from '../src/studio/studioI18n';
import { getStudioLangDir, STUDIO_LANG_META } from '../src/studio/copy';
import {
  getLocalizedAccessory,
  getLocalizedFigurine,
  STUDIO_ACCESSORIES,
  STUDIO_FIGURINES,
} from '../src/studio/worldCatalog';
import { wrapWishLines } from '../src/studio/CarpGift';
import { loadFeedbackEntries, saveFeedbackEntry } from '../src/studio/feedbackStore';

const EXPECTED_14_LANGS = [
  'vi',
  'en',
  'ja',
  'ko',
  'zh',
  'zh-TW',
  'fr',
  'ru',
  'de',
  'ar',
  'es',
  'th',
  'id',
  'pt',
] as const;

test('14 supported languages map cleanly to MP3 voice packs or BCP-47 TTS fallback', () => {
  assert.deepEqual([...VISIBLE_STUDIO_LANGS], [...EXPECTED_14_LANGS]);
  const repoRoot = process.cwd();
  const mp3Langs = ['vi', 'en', 'ja', 'ko', 'zh', 'zh-TW', 'fr', 'ru'];
  for (const lang of VISIBLE_STUDIO_LANGS) {
    assert.equal(isVisibleStudioLang(lang), true);
    assert.equal(resolveUiLang(lang), lang);
    assert.ok(TTS_LOCALE_MAP[lang].includes('-'), `invalid BCP-47 locale for ${lang}`);
    assert.ok(STUDIO_LANG_META[lang].nativeLabel.length > 0);
    if (mp3Langs.includes(lang)) {
      const dir = VOICE_DIR_MAP[lang];
      assert.ok(dir && fs.existsSync(path.join(repoRoot, 'public', 'audio', 'voice', dir)), `missing voice dir for ${lang}: ${dir}`);
    } else {
      assert.equal(VOICE_DIR_MAP[lang], undefined, `${lang} should use direct TTS fallback`);
    }
  }
  assert.equal(getStudioLangDir('ar'), 'rtl');
  assert.equal(getStudioLangDir('zh-TW'), 'ltr');
  assert.equal(getStudioLangDir('ru'), 'ltr');
  assert.equal(resolveUiLang('xx-unknown'), 'en');
});

test('studioI18n covers every section across all 14 languages with zero empty strings', () => {
  for (const lang of VISIBLE_STUDIO_LANGS) {
    const ui = STUDIO_UI[lang];
    assert.ok(ui.booth.title.trim().length > 0);
    assert.ok(ui.booth.ctaChallenge.trim().length > 0);
    assert.ok(ui.topBar.sources.trim().length > 0);
    assert.ok(ui.topBar.settings.trim().length > 0);
    assert.ok(ui.topBar.replayIntro.trim().length > 0);
    assert.equal(ui.carp.titles.length, 5);
    assert.equal(ui.carp.craftNotes.length, 5);
    assert.equal(ui.transparency.tabs.length, 4);
    assert.equal(ui.onboarding.steps.length, 3);
    assert.ok(ui.workshop.elderBriefing !== ui.workshop.peerBriefing);
    assert.ok(ui.workshop.elderServePrompt !== ui.workshop.peerServePrompt);
    assert.ok(ui.carp.formatRecipient('Anna').includes('Anna'));
    assert.ok(ui.feedback.exportBtn(3).includes('3'));
    assert.equal(getStudioUi(lang), ui);
  }
});

test('all 22 figurines and 21 accessories are localized across all 14 languages', () => {
  assert.equal(STUDIO_FIGURINES.length, 22);
  assert.equal(STUDIO_ACCESSORIES.length, 21);
  for (const lang of VISIBLE_STUDIO_LANGS) {
    for (const fig of STUDIO_FIGURINES) {
      const loc = getLocalizedFigurine(fig, lang);
      assert.ok(loc.name.trim().length > 0, `missing figurine name for ${lang}/${fig.id}`);
      assert.ok(loc.country.trim().length > 0, `missing figurine country for ${lang}/${fig.id}`);
      assert.ok(loc.meaning.trim().length > 0, `missing figurine meaning for ${lang}/${fig.id}`);
      if (lang !== 'en' && lang !== 'vi') {
        assert.notEqual(loc.meaning, fig.meaningEn, `figurine ${lang}/${fig.id} fell back to EN`);
      }
    }
    for (const acc of STUDIO_ACCESSORIES) {
      const loc = getLocalizedAccessory(acc, lang);
      assert.ok(loc.name.trim().length > 0, `missing acc name for ${lang}/${acc.id}`);
      assert.ok(loc.culture.trim().length > 0, `missing acc culture for ${lang}/${acc.id}`);
      assert.ok(loc.heritage.trim().length > 0, `missing acc heritage for ${lang}/${acc.id}`);
      if (lang !== 'en' && lang !== 'vi') {
        assert.notEqual(loc.heritage, acc.heritageEn, `accessory ${lang}/${acc.id} fell back to EN`);
      }
    }
  }
});

test('wrapWishLines wraps spaceless CJK strings without squishing onto one line', () => {
  const ja = '村祭りから、幸せを運ぶ米粉の鯉をお届けします。';
  const lines = wrapWishLines(ja, 34);
  assert.equal(lines.length, 2);
  assert.ok(lines[0].length <= 18 && lines[1].length <= 18);

  const zh = '送你一只来自庙会的米粉鲤鱼，愿你天天开心。';
  const zhLines = wrapWishLines(zh, 34);
  assert.equal(zhLines.length, 2);
});

test('feedbackStore accepts all 14 visible language codes', () => {
  const store = new Map<string, string>();
  const mock = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v); },
  };
  for (const lang of VISIBLE_STUDIO_LANGS) {
    const res = saveFeedbackEntry({
      lang,
      role: 'international',
      recalledTwoDetails: false,
      surpriseAnswer: `Note in ${lang}`,
      giftAnswer: '',
    }, mock);
    assert.equal(res.ok, true);
  }
  const loaded = loadFeedbackEntries(mock);
  assert.equal(loaded.length, 14);
  assert.deepEqual(new Set(loaded.map((e) => e.lang)), new Set(VISIBLE_STUDIO_LANGS));
});

test('StudioApp opens straight into Living 3D Booth and keeps carp mode unified across all 14 languages', () => {
  const src = fs.readFileSync(path.join(process.cwd(), 'src', 'studio', 'StudioApp.tsx'), 'utf8');
  assert.ok(src.includes('useState(true)'));
  assert.ok(src.includes('tohe_intro_seen_v1'));
  assert.ok(src.includes('/sw.js'));
  assert.equal(src.includes("lang === 'vi' || lang === 'en' ? 'carp' : 'orders'"), false);
  assert.equal(src.includes("lang !== 'vi' && lang !== 'en'"), false);
});
