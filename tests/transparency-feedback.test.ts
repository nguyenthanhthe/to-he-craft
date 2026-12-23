import test from 'node:test';
import assert from 'node:assert/strict';
import { CULTURAL_GLOSSARY } from '../src/studio/culturalGlossary';
import {
  ASSET_DISCLOSURES,
  HERITAGE_VS_FICTION,
  VERIFIED_SOURCES,
} from '../src/studio/transparencyData';
import {
  FEEDBACK_QUESTIONS,
  FEEDBACK_STORAGE_KEY,
  loadFeedbackEntries,
  saveFeedbackEntry,
  serializeFeedbackReport,
} from '../src/studio/feedbackStore';

test('cultural glossary provides complete VI-EN meaning explanations for core craft terms', () => {
  assert.ok(CULTURAL_GLOSSARY.length >= 10);
  const ids = new Set<string>();
  for (const item of CULTURAL_GLOSSARY) {
    assert.ok(!ids.has(item.id), `duplicate glossary id ${item.id}`);
    ids.add(item.id);
    assert.ok(item.termVi && item.termEn && item.pronunciation);
    assert.ok(item.meaningVi.length > 15 && item.meaningEn.length > 15);
  }
});

test('transparency data separates verified heritage from game fiction and cites HTTPS sources', () => {
  assert.ok(VERIFIED_SOURCES.length >= 6);
  for (const s of VERIFIED_SOURCES) {
    assert.match(s.url, /^https:\/\//);
    assert.ok(s.publisherVi && s.publisherEn && s.title && s.scopeVi && s.scopeEn);
  }
  assert.ok(HERITAGE_VS_FICTION.some((r) => r.kind === 'heritage'));
  assert.ok(HERITAGE_VS_FICTION.some((r) => r.kind === 'fiction'));
  assert.ok(ASSET_DISCLOSURES.some((a) => a.id === 'ai' && a.detailEn.includes('AGPL-3.0')));
});

test('feedbackStore validates, persists locally, handles errors, and exports summary JSON', () => {
  const map = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };

  assert.ok(FEEDBACK_QUESTIONS.q1.vi && FEEDBACK_QUESTIONS.q1.en);
  assert.ok(FEEDBACK_QUESTIONS.q2.vi && FEEDBACK_QUESTIONS.q2.en);

  // Rejects completely blank feedback
  const blank = saveFeedbackEntry(
    { lang: 'en', role: 'international', recalledTwoDetails: true, surpriseAnswer: '   ', giftAnswer: '' },
    mockStorage,
  );
  assert.equal(blank.ok, false);
  assert.equal(loadFeedbackEntries(mockStorage).length, 0);

  // Saves valid feedback locally
  const saved = saveFeedbackEntry(
    {
      lang: 'en',
      role: 'international',
      recalledTwoDetails: true,
      surpriseAnswer: 'Boiled rice dough dyed with plants!',
      giftAnswer: 'A carp for my sister.',
    },
    mockStorage,
  );
  assert.equal(saved.ok, true);
  assert.equal(loadFeedbackEntries(mockStorage).length, 1);

  const report = JSON.parse(serializeFeedbackReport(saved.entries));
  assert.equal(report.summary.totalResponses, 1);
  assert.equal(report.summary.internationalRespondents, 1);
  assert.equal(report.summary.recalledTwoDetailsRate, 1);

  // Gracefully handles corrupt JSON in storage
  map.set(FEEDBACK_STORAGE_KEY, '{bad-json');
  assert.deepEqual(loadFeedbackEntries(mockStorage), []);
});
