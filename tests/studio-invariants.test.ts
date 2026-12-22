import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultDna } from '../src/atelier/engine/figurineDna';
import { PIGMENT_IDS } from '../src/atelier/engine/pigmentRecipes';
import {
  FESTIVAL_ORDERS,
  type FestivalTimeOfDay,
} from '../src/game/engine/craftLoopEngine';
import {
  advanceCraftSession,
  applyCraftRendererState,
  countdownMs,
  createChallengeSession,
  prepareCraftChallenge,
  type CraftSession,
} from '../src/game/engine/craftSession';
import {
  createDefaultStudioEconomy,
  isItemUnlocked,
  purchaseShopItem,
  recordKeepsakeReward,
  recordOrderCompletion,
  STUDIO_FINISHES,
} from '../src/studio/studioEconomy';
import {
  decodeStudioSharePayload,
  encodeStudioSharePayload,
  type StudioKeepsakeSnapshot,
} from '../src/studio/studioKeepsakes';
import { STUDIO_ACCESSORIES, STUDIO_FIGURINES } from '../src/studio/worldCatalog';

/** Deterministic PRNG (Mulberry32) so property sweeps are 100% reproducible. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('property sweep: studioEconomy invariants hold across 120 seeded state transitions', () => {
  const rand = mulberry32(20261222);
  let state = createDefaultStudioEconomy();

  const paidBases = STUDIO_FIGURINES.filter((f) => f.price > 0);
  const paidAccs = STUDIO_ACCESSORIES.filter((a) => a.price > 0);
  for (const b of STUDIO_FIGURINES) assert.ok(b.price >= 0);
  for (const a of STUDIO_ACCESSORIES) assert.ok(a.price >= 0);
  for (const f of STUDIO_FINISHES) assert.ok(f.price >= 0);

  let prevCompleted = 0;

  for (let step = 0; step < 120; step += 1) {
    const roll = rand();
    if (roll < 0.4) {
      const stars = (Math.floor(rand() * 3) + 1) as 1 | 2 | 3;
      const isDaily = rand() < 0.25;
      const day = `2026-12-${String((step % 28) + 1).padStart(2, '0')}`;
      const beforeCoins = state.coins;
      const outcome = recordOrderCompletion(state, stars, isDaily, day);
      state = outcome.state;
      assert.ok(outcome.reward.total > 0);
      assert.equal(state.coins, beforeCoins + outcome.reward.total);
      assert.ok(state.completedOrders > prevCompleted);
      prevCompleted = state.completedOrders;
    } else if (roll < 0.6) {
      const beforeCoins = state.coins;
      const next = recordKeepsakeReward(state);
      assert.ok(next.earned > 0);
      assert.equal(next.state.coins, beforeCoins + next.earned);
      state = next.state;
    } else {
      const pickKind = rand();
      const [kind, item] =
        pickKind < 0.45
          ? (['base', paidBases[Math.floor(rand() * paidBases.length)]] as const)
          : pickKind < 0.85
            ? (['accessory', paidAccs[Math.floor(rand() * paidAccs.length)]] as const)
            : (['finish', STUDIO_FINISHES[Math.floor(rand() * STUDIO_FINISHES.length)]] as const);
      const wasUnlocked = isItemUnlocked(state, kind, item.id);
      const beforeCoins = state.coins;
      const res = purchaseShopItem(state, kind, item.id, item.price);
      state = res.state;
      if (wasUnlocked) {
        assert.equal(res.ok, false);
        assert.equal(res.reason, 'already_owned');
        assert.equal(state.coins, beforeCoins);
      } else if (beforeCoins < item.price) {
        assert.equal(res.ok, false);
        assert.equal(res.reason, 'insufficient_coins');
        assert.equal(state.coins, beforeCoins);
      } else {
        assert.equal(res.ok, true);
        assert.equal(state.coins, beforeCoins - item.price);
        assert.equal(isItemUnlocked(state, kind, item.id), true);
      }
    }

    assert.ok(state.coins >= 0, `coins went negative at step ${step}`);
    assert.ok(state.streak >= 0, `streak went negative at step ${step}`);
    assert.ok(Number.isInteger(state.coins));
  }
});

test('property sweep: ?keepsake= share URL codec round-trips across all 18 figurines, 16 accessories, and lighting', () => {
  const rand = mulberry32(99123);
  const lights: readonly FestivalTimeOfDay[] = ['morning', 'golden', 'lantern'];

  for (let i = 0; i < STUDIO_FIGURINES.length; i += 1) {
    const fig = STUDIO_FIGURINES[i];
    const acc = STUDIO_ACCESSORIES[i % STUDIO_ACCESSORIES.length];
    const p1 = PIGMENT_IDS[Math.floor(rand() * PIGMENT_IDS.length)];
    const p2 = PIGMENT_IDS[Math.floor(rand() * PIGMENT_IDS.length)];
    const light = lights[i % lights.length];

    const snapshot: StudioKeepsakeSnapshot = {
      v: 1,
      dna: createDefaultDna({
        p1,
        p2,
        mix: Math.round(rand() * 100),
        grooves: [[0.25, 0.5, 0.4, 4]],
      }),
      studioBaseId: fig.id,
      studioAccId: acc.id,
      partColors: i % 2 === 0 ? { primary: 'gac', accent: 'hoe' } : {},
      light,
      glaze: i % 3 === 0,
      activeFinish: i % 4 === 0 ? 'festival_gold' : null,
    };

    const encoded = encodeStudioSharePayload(snapshot);
    assert.ok(encoded.length > 10 && encoded.length < 2048);
    assert.match(encoded, /^[A-Za-z0-9_-]+$/);

    const decoded = decodeStudioSharePayload(encoded);
    assert.ok(decoded !== null, `failed to decode figurine ${fig.id}`);
    assert.equal(decoded.studioBaseId, snapshot.studioBaseId);
    assert.equal(decoded.studioAccId, snapshot.studioAccId);
    assert.equal(decoded.light, snapshot.light);
    assert.equal(decoded.glaze, snapshot.glaze);
    assert.equal(decoded.activeFinish, snapshot.activeFinish);
    assert.equal(decoded.dna.p1, snapshot.dna.p1);
    assert.equal(decoded.dna.p2, snapshot.dna.p2);
  }

  // Malformed or oversized payloads must always fail closed to null.
  assert.equal(decodeStudioSharePayload(''), null);
  assert.equal(decodeStudioSharePayload('!!!not-base64url!!!'), null);
  assert.equal(decodeStudioSharePayload('a'.repeat(5000)), null);
});

test('property sweep: craftSession clock never goes negative and renderer context loss pauses countdown', () => {
  for (const order of FESTIVAL_ORDERS) {
    let session: CraftSession = createChallengeSession(
      order,
      createDefaultDna({ p1: 'rice', p2: 'rice' }),
    );
    session = prepareCraftChallenge(session, 1000);
    session = applyCraftRendererState(session, 'active', 1000);

    const remStart = countdownMs(session);
    assert.ok(remStart !== null && remStart > 0);

    // Tick forward 5s, then lose WebGL context
    session = advanceCraftSession(session, { type: 'tick', nowMs: 6000 });
    session = applyCraftRendererState(session, 'context-lost', 6000);
    const remAtPause = countdownMs(session);
    // Tick while paused must not drain the clock
    session = advanceCraftSession(session, { type: 'tick', nowMs: 999999 });
    assert.equal(countdownMs(session), remAtPause);

    // Resume and advance past deadline
    session = applyCraftRendererState(session, 'active', 10000);
    const deadlineMs = session.mode === 'orders' ? session.durationMs : 60_000;
    session = advanceCraftSession(session, { type: 'tick', nowMs: 10000 + deadlineMs + 5000 });
    assert.equal(session.mode === 'orders' ? session.status : null, 'expired');
    const remExpired = countdownMs(session);
    assert.ok(remExpired === null || remExpired >= 0);
  }
});
