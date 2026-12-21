import assert from 'node:assert/strict';
import test from 'node:test';
import { createDefaultDna, serializeFigurineDna } from '@/atelier/engine/figurineDna';
import { mixPigments } from '@/atelier/engine/pigmentRecipes';
import { FESTIVAL_ORDERS, evaluateCraftDelivery } from '@/game/engine/craftLoopEngine';
import {
  advanceCraftSession,
  countdownMs,
  createChallengeSession,
  createFreeSession,
  type CraftSessionEvent,
} from '@/game/engine/craftSession';

const order = FESTIVAL_ORDERS[0];
const work = createDefaultDna({
  baseId: order.targetBase,
  p1: order.targetP2,
  p2: order.targetP1,
  mix: 100,
  accId: order.targetAcc,
  grooves: [[80, 90, 140, 120]],
});
const delivery = {
  pickedTier: order.targetTier,
  kneadQuality: 'silky',
  sculptQuality: 'great',
  voiceBadge: false,
  currentStreak: 2,
  completedOrderCount: 2,
  currentCoins: 100,
} as const;

test('craft session: all festival targets show the actual two-dye recipe before Ready', () => {
  for (const target of FESTIVAL_ORDERS) {
    const session = createChallengeSession(target, work);
    assert.equal(session.status, 'briefing');
    assert.equal(session.elapsedMs, 0);
    assert.equal(countdownMs(session), null);
    assert.equal(session.order.targetBase, target.targetBase);
    assert.equal(session.order.targetAcc, target.targetAcc);
    assert.equal(session.hint.first.id, target.targetP1);
    assert.equal(session.hint.second.id, target.targetP2);
    assert.deepEqual(session.hint.blend, mixPigments(target.targetP1, target.targetP2));
    assert.equal(advanceCraftSession(session, { type: 'tick', nowMs: 300_000 }), session);
    assert.equal(advanceCraftSession(session, { type: 'deliver', nowMs: 300_000, delivery }), session);
  }
});

test('craft session: only active time counts for delivery, including a final partial second', () => {
  const briefing = createChallengeSession(order, work);
  const ready = advanceCraftSession(briefing, { type: 'ready', nowMs: 300_000 });
  assert.equal(countdownMs(ready), 60_000);
  assert.equal(advanceCraftSession(ready, { type: 'tick', nowMs: NaN }), ready);
  assert.equal(advanceCraftSession(ready, { type: 'ready', nowMs: 309_000 }), ready);
  const paused = advanceCraftSession(ready, { type: 'pause', nowMs: 310_000 });
  assert.equal(countdownMs(paused), 50_000);
  assert.equal(advanceCraftSession(paused, { type: 'tick', nowMs: 600_000 }), paused);
  assert.equal(advanceCraftSession(paused, { type: 'deliver', nowMs: 600_000, delivery }), paused);
  const resumed = advanceCraftSession(paused, { type: 'resume', nowMs: 600_000 });
  const ticked = advanceCraftSession(resumed, { type: 'tick', nowMs: 615_000 });
  assert.equal(countdownMs(ticked), 35_000);
  assert.equal(advanceCraftSession(ticked, { type: 'tick', nowMs: 610_000 }), ticked);
  const submit = { type: 'deliver', nowMs: 615_001, delivery } as const;
  const finished = advanceCraftSession(ticked, submit);
  assert.equal(finished.mode, 'orders');
  assert.equal(finished.status, 'delivered');
  assert.equal(finished.elapsedMs, 25_001);
  assert.deepEqual(finished, advanceCraftSession(resumed, submit));
  assert.deepEqual(finished.result, evaluateCraftDelivery({ ...delivery, order, dna: work, elapsedSec: 25.001 }));
  assert.equal(finished.result?.speedTipCoins, 10);
  assert.equal(finished.result?.stars, 3);
  assert.equal(advanceCraftSession(finished, submit), finished);
  assert.equal(advanceCraftSession(finished, { type: 'tick', nowMs: 900_000 }), finished);
});

test('craft session: a wrong greeting can be corrected without resetting the clock', () => {
  const ready = advanceCraftSession(createChallengeSession(order, work), { type: 'ready', nowMs: 0 });
  const missed = advanceCraftSession(ready, {
    type: 'deliver', nowMs: 20_000, delivery: { ...delivery, pickedTier: 'blunt' },
  });
  assert.equal(missed.result, null);
  assert.equal(countdownMs(missed), 40_000);
  const corrected = advanceCraftSession(missed, { type: 'deliver', nowMs: 26_000, delivery });
  assert.equal(corrected.result?.speedTipCoins, 10);
});

test('craft session: fractional animation ticks cannot move the deadline', () => {
  const briefing = createChallengeSession(order, work, 1_500);
  const ready = advanceCraftSession(briefing, { type: 'ready', nowMs: 0.1 });
  const ticked = advanceCraftSession(ready, { type: 'tick', nowMs: 10.2 });
  const submit = { type: 'deliver', nowMs: 1_500.1, delivery } as const;
  const expired = advanceCraftSession(ticked, submit);
  assert.equal(expired.mode, 'orders');
  assert.equal(expired.status, 'expired');
  assert.deepEqual(expired, advanceCraftSession(ready, submit));
});

test('craft session: timeout wins over a simultaneous serve or pause, retry keeps v1 work', () => {
  const draft = createDefaultDna({ ...work, mix: 42, faceId: 'wink' });
  const before = serializeFigurineDna(draft);
  const briefing = createChallengeSession(order, work, 1_500);
  const ready = advanceCraftSession(briefing, { type: 'ready', nowMs: 0 });
  const edited = { ...ready, dna: draft };
  const last = advanceCraftSession(edited, { type: 'tick', nowMs: 1_499 });
  assert.equal(countdownMs(last), 1);
  const expired = advanceCraftSession(last, { type: 'deliver', nowMs: 1_500, delivery });
  assert.equal(expired.mode, 'orders');
  assert.equal(expired.status, 'expired');
  assert.equal(expired.elapsedMs, 1_500);
  assert.equal(countdownMs(expired), 0);
  assert.equal(expired.result, null);
  assert.deepEqual(expired, advanceCraftSession(edited, { type: 'pause', nowMs: 1_500 }));
  assert.deepEqual(expired, advanceCraftSession(edited, { type: 'tick', nowMs: 30_000 }));
  assert.equal(advanceCraftSession(expired, { type: 'deliver', nowMs: 30_000, delivery }), expired);
  const retry = advanceCraftSession(expired, { type: 'retry' });
  assert.deepEqual(retry, { ...briefing, dna: draft });
  assert.equal(serializeFigurineDna(retry.dna), before);
  assert.equal(countdownMs(advanceCraftSession(retry, { type: 'ready', nowMs: 40_000 })), 1_500);
});

test('craft session: identical events score Orders but leave Free untimed and ungraded', () => {
  const before = serializeFigurineDna(work);
  const events: CraftSessionEvent[] = [
    { type: 'ready', nowMs: 10 },
    { type: 'tick', nowMs: 500 },
    { type: 'pause', nowMs: 600 },
    { type: 'resume', nowMs: 700 },
    { type: 'deliver', nowMs: 2_000, delivery },
    { type: 'tick', nowMs: 1_000_000 },
    { type: 'retry' },
  ];
  const free = createFreeSession(work);
  let challenge = createChallengeSession(order, work);
  for (const event of events) {
    const next = advanceCraftSession(challenge, event);
    assert.equal(next.mode, 'orders');
    challenge = next;
    assert.equal(advanceCraftSession(free, event), free);
    assert.equal(countdownMs(free), null);
    assert.equal(free.result, null);
  }
  assert.ok(challenge.result);
  assert.equal('order' in free, false);
  assert.equal(serializeFigurineDna(free.dna), before);
});
