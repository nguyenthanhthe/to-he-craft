import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CHALLENGE_MODES,
  CHALLENGE_MODE_IDS,
  calculateChallengeModeBonus,
  getChallengeModeMeta,
  getChallengeModeUi,
  type ChallengeModeId,
} from '@/studio/challengeModes';
import { STUDIO_LANGS } from '@/studio/copy';
import { applyBonusCoins, createDefaultStudioEconomy } from '@/studio/studioEconomy';

test('challengeModes exposes 4 distinct playable trials with positive durations and 12-language UI', () => {
  assert.equal(CHALLENGE_MODES.length, 4);
  const ids = new Set(CHALLENGE_MODES.map((m) => m.id));
  assert.equal(ids.size, CHALLENGE_MODE_IDS.length);

  for (const mode of CHALLENGE_MODES) {
    assert.ok(mode.durationMs >= 45_000 && mode.durationMs <= 90_000);
    assert.ok(mode.coinMultiplier >= 1.0);
    assert.ok(mode.masteryBonusCoins >= 0);
    assert.ok(mode.nameVi.length > 0 && mode.nameEn.length > 0);
    assert.ok(mode.taglineVi.length > 0 && mode.taglineEn.length > 0);
  }

  for (const lang of STUDIO_LANGS) {
    const ui = getChallengeModeUi(lang);
    assert.ok(ui.selectorLabel.length > 0);
    assert.ok(ui.modeBonusLabel(25).includes('25'));
    for (const id of CHALLENGE_MODE_IDS) {
      assert.ok(ui.modeNames[id].length > 0);
    }
  }
});

test('calculateChallengeModeBonus awards exact mastery bonuses for each trial variant', () => {
  const classic = calculateChallengeModeBonus({
    modeId: 'classic',
    stars: 3,
    baseRewardTotal: 55,
    sculptQuality: 0.95,
    grooveCount: 3,
    elapsedSec: 18,
    pigmentMatched: true,
  });
  assert.equal(classic.extraCoins, 0);
  assert.equal(classic.total, 55);

  const rush = calculateChallengeModeBonus({
    modeId: 'festival_rush',
    stars: 3,
    baseRewardTotal: 60,
    sculptQuality: 0.7,
    grooveCount: 0,
    elapsedSec: 50,
    pigmentMatched: true,
  });
  assert.equal(rush.multiplierBonus, 30);
  assert.equal(rush.masteryBonus, 10);
  assert.equal(rush.total, 100);

  const precision = calculateChallengeModeBonus({
    modeId: 'precision_trial',
    stars: 2,
    baseRewardTotal: 40,
    sculptQuality: 0.9,
    grooveCount: 2,
    elapsedSec: 40,
    pigmentMatched: false,
  });
  assert.equal(precision.masteryBonus, 20);
  assert.equal(precision.total, 40 + Math.round(40 * 0.35) + 20);

  const alchemy = calculateChallengeModeBonus({
    modeId: 'alchemy_sprint',
    stars: 2,
    baseRewardTotal: 40,
    sculptQuality: 0.5,
    grooveCount: 0,
    elapsedSec: 22,
    pigmentMatched: true,
  });
  assert.equal(alchemy.multiplierBonus, 10);
  assert.equal(alchemy.masteryBonus, 15);
  assert.equal(alchemy.total, 65);
});

test('pstack-style property sweep: challenge mode bonus & applyBonusCoins preserve monotonic non-negative coin invariants', () => {
  let seed = 0x51a7c3;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };

  let state = createDefaultStudioEconomy();
  for (let i = 0; i < 120; i += 1) {
    const modeId: ChallengeModeId = CHALLENGE_MODE_IDS[i % CHALLENGE_MODE_IDS.length];
    const stars = Math.floor(nextRand() * 4); // 0..3
    const baseRewardTotal = i % 15 === 0 ? -10 : Math.floor(nextRand() * 120);
    const result = calculateChallengeModeBonus({
      modeId,
      stars,
      baseRewardTotal,
      sculptQuality: nextRand(),
      grooveCount: Math.floor(nextRand() * 6),
      elapsedSec: nextRand() * 90,
      pigmentMatched: nextRand() > 0.4,
    });

    assert.ok(Number.isInteger(result.total) && result.total >= 0);
    assert.ok(Number.isInteger(result.extraCoins) && result.extraCoins >= 0);
    assert.equal(result.extraCoins, result.multiplierBonus + result.masteryBonus);
    if (stars === 0) {
      assert.equal(result.extraCoins, 0);
    }

    const beforeCoins = state.coins;
    state = applyBonusCoins(state, result.extraCoins);
    assert.ok(state.coins >= beforeCoins);
    assert.equal(state.coins, beforeCoins + result.extraCoins);
  }

  // Negative / NaN bonus inputs are no-ops
  const unchanged = applyBonusCoins(state, -50);
  assert.equal(unchanged.coins, state.coins);
  assert.equal(applyBonusCoins(state, Number.NaN).coins, state.coins);
  assert.equal(getChallengeModeMeta('classic').durationMs, 60_000);
});
