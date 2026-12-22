import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateKeepsakeReward,
  calculateOrderReward,
  createDefaultStudioEconomy,
  DAILY_MYSTERY_BONUS_COINS,
  getDailyMysteryOrderIndex,
  isDailyMysteryAvailable,
  isItemUnlocked,
  KEEPSAKE_REWARD_COINS,
  loadStudioEconomy,
  purchaseShopItem,
  recordKeepsakeReward,
  recordOrderCompletion,
  saveStudioEconomy,
  STARTER_COINS,
  STUDIO_ECONOMY_STORAGE_KEY,
  STUDIO_FINISHES,
  type StorageLike,
} from '@/studio/studioEconomy';
import { STUDIO_ACCESSORIES, STUDIO_FIGURINES } from '@/studio/worldCatalog';

function createMemoryStorage(): StorageLike & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
  };
}

test('default studio economy starts with 120 coins, free Vietnamese starters, and locked world items', () => {
  const state = createDefaultStudioEconomy();
  assert.equal(state.coins, STARTER_COINS);
  assert.equal(state.coins, 120);
  assert.equal(state.streak, 0);
  assert.equal(state.orderCursor, 0);

  for (const fig of STUDIO_FIGURINES) {
    if (fig.price === 0) {
      assert.equal(isItemUnlocked(state, 'base', fig.id), true, `starter ${fig.id} should be free`);
    } else {
      assert.equal(isItemUnlocked(state, 'base', fig.id), false, `world ${fig.id} should be locked`);
    }
  }

  for (const acc of STUDIO_ACCESSORIES) {
    if (acc.price === 0) {
      assert.equal(isItemUnlocked(state, 'accessory', acc.id), true, `classic ${acc.id} should be free`);
    } else {
      assert.equal(isItemUnlocked(state, 'accessory', acc.id), false, `world ${acc.id} should be locked`);
    }
  }

  for (const finish of STUDIO_FINISHES) {
    assert.equal(isItemUnlocked(state, 'finish', finish.id), false, `finish ${finish.id} should be locked`);
  }
});

test('order reward calculation scales with stars, caps streak bonus at +40, and adds Daily Mystery bonus', () => {
  const oneStar = calculateOrderReward({ stars: 1, streak: 3, isDailyMystery: false });
  assert.equal(oneStar.base, 20);
  assert.equal(oneStar.streakBonus, 0);
  assert.equal(oneStar.total, 20);

  const twoStar = calculateOrderReward({ stars: 2, streak: 2, isDailyMystery: false });
  assert.equal(twoStar.base, 35);
  assert.equal(twoStar.streakBonus, 20);
  assert.equal(twoStar.total, 55);

  const threeStarCapped = calculateOrderReward({ stars: 3, streak: 9, isDailyMystery: true });
  assert.equal(threeStarCapped.base, 55);
  assert.equal(threeStarCapped.streakBonus, 40);
  assert.equal(threeStarCapped.dailyBonus, DAILY_MYSTERY_BONUS_COINS);
  assert.equal(threeStarCapped.total, 55 + 40 + DAILY_MYSTERY_BONUS_COINS);
});

test('recordOrderCompletion advances orderCursor, updates streak, and claims Daily Mystery once per day', () => {
  const initial = createDefaultStudioEconomy();
  const today = '2026-12-22';
  assert.equal(isDailyMysteryAvailable(initial, today), true);

  const first = recordOrderCompletion(initial, 3, false, today);
  assert.equal(first.reward.total, 55);
  assert.equal(first.state.coins, STARTER_COINS + 55);
  assert.equal(first.state.streak, 1);
  assert.equal(first.state.orderCursor, 1);

  const daily = recordOrderCompletion(first.state, 3, true, today);
  assert.equal(daily.reward.streakBonus, 10);
  assert.equal(daily.reward.dailyBonus, DAILY_MYSTERY_BONUS_COINS);
  assert.equal(daily.state.streak, 2);
  assert.equal(daily.state.orderCursor, 1, 'Daily Mystery does not skip regular order rotation');
  assert.equal(daily.state.dailyMysteryClaimedDate, today);
  assert.equal(isDailyMysteryAvailable(daily.state, today), false);

  const secondDailySameDay = recordOrderCompletion(daily.state, 3, true, today);
  assert.equal(secondDailySameDay.reward.dailyBonus, 0, 'Daily Mystery bonus only claimed once per day');

  const brokenStreak = recordOrderCompletion(secondDailySameDay.state, 1, false, today);
  assert.equal(brokenStreak.state.streak, 0);
  assert.equal(brokenStreak.state.bestStreak, 3);
});

test('purchaseShopItem deducts coins, unlocks item, and guards duplicate or insufficient-fund purchases', () => {
  const initial = createDefaultStudioEconomy();

  const buyManeki = purchaseShopItem(initial, 'base', 'maneki');
  assert.equal(buyManeki.ok, true);
  assert.equal(buyManeki.spent, 45);
  assert.equal(buyManeki.state.coins, 75);
  assert.equal(isItemUnlocked(buyManeki.state, 'base', 'maneki'), true);

  const dup = purchaseShopItem(buyManeki.state, 'base', 'maneki');
  assert.equal(dup.ok, false);
  assert.equal(dup.reason, 'already_owned');
  assert.equal(dup.state.coins, 75);

  const tooExpensive = purchaseShopItem(buyManeki.state, 'base', 'bastet'); // 85 > 75
  assert.equal(tooExpensive.ok, false);
  assert.equal(tooExpensive.reason, 'insufficient_coins');
  assert.equal(tooExpensive.state.coins, 75);

  const buyFinish = purchaseShopItem(buyManeki.state, 'finish', 'lotus_glaze');
  assert.equal(buyFinish.ok, true);
  assert.equal(buyFinish.state.coins, 35);
  assert.equal(isItemUnlocked(buyFinish.state, 'finish', 'lotus_glaze'), true);
});

test('keepsake reward and localStorage persistence roundtrip preserve economy state', () => {
  assert.equal(calculateKeepsakeReward(), KEEPSAKE_REWARD_COINS);
  const storage = createMemoryStorage();

  let state = createDefaultStudioEconomy();
  const kept = recordKeepsakeReward(state);
  assert.equal(kept.earned, KEEPSAKE_REWARD_COINS);
  state = kept.state;

  const bought = purchaseShopItem(state, 'accessory', 'khandong');
  assert.equal(bought.ok, true);
  saveStudioEconomy(bought.state, storage);

  assert.ok(storage.store.has(STUDIO_ECONOMY_STORAGE_KEY));
  const reloaded = loadStudioEconomy(storage);
  assert.deepEqual(reloaded, bought.state);

  const idxA = getDailyMysteryOrderIndex('2026-12-22', 12);
  const idxB = getDailyMysteryOrderIndex('2026-12-22', 12);
  assert.equal(idxA, idxB);
  assert.ok(idxA >= 0 && idxA < 12);
});
