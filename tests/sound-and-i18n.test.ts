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
import { wrapWishLines } from '../src/studio/CarpGift';
import { loadFeedbackEntries, saveFeedbackEntry } from '../src/studio/feedbackStore';

test('6 core ULIS languages all exist on disk with matching MP3 voice packs', () => {
  assert.deepEqual([...VISIBLE_STUDIO_LANGS], ['vi', 'en', 'ja', 'ko', 'zh', 'fr']);
  const repoRoot = process.cwd();
  for (const lang of VISIBLE_STUDIO_LANGS) {
    assert.equal(isVisibleStudioLang(lang), true);
    assert.equal(resolveUiLang(lang), lang);
    const dir = VOICE_DIR_MAP[lang];
    assert.ok(dir && fs.existsSync(path.join(repoRoot, 'public', 'audio', 'voice', dir)), `missing voice dir for ${lang}: ${dir}`);
    assert.ok(TTS_LOCALE_MAP[lang].includes('-'), `invalid BCP-47 locale for ${lang}`);
  }
  assert.equal(resolveUiLang('ar'), 'en');
  assert.equal(resolveUiLang('es'), 'en');
});

test('studioI18n covers every section across all 6 languages with zero empty strings', () => {
  for (const lang of VISIBLE_STUDIO_LANGS) {
    const ui = STUDIO_UI[lang];
    assert.ok(ui.booth.title.trim().length > 0);
    assert.ok(ui.booth.ctaChallenge.trim().length > 0);
    assert.ok(ui.topBar.sources.trim().length > 0);
    assert.ok(ui.topBar.settings.trim().length > 0);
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

test('wrapWishLines wraps spaceless CJK strings without squishing onto one line', () => {
  const ja = '村祭りから、幸せを運ぶ米粉の鯉をお届けします。';
  const lines = wrapWishLines(ja, 34);
  assert.equal(lines.length, 2);
  assert.ok(lines[0].length <= 18 && lines[1].length <= 18);

  const zh = '送你一只来自庙会的米粉鲤鱼，愿你天天开心。';
  const zhLines = wrapWishLines(zh, 34);
  assert.equal(zhLines.length, 2);
});

test('feedbackStore accepts all 6 ULIS language codes', () => {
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
  assert.equal(loaded.length, 6);
  assert.deepEqual(new Set(loaded.map((e) => e.lang)), new Set(VISIBLE_STUDIO_LANGS));
});

test('StudioApp opens straight into Living 3D Booth and keeps carp mode unified across all 6 languages', () => {
  const src = fs.readFileSync(path.join(process.cwd(), 'src', 'studio', 'StudioApp.tsx'), 'utf8');
  assert.ok(src.includes('useState(true)'));
  assert.equal(src.includes("lang === 'vi' || lang === 'en' ? 'carp' : 'orders'"), false);
  assert.equal(src.includes("lang !== 'vi' && lang !== 'en'"), false);
});
