import assert from 'node:assert/strict';
import test from 'node:test';
import { createDefaultDna, serializeFigurineDna } from '@/atelier/engine/figurineDna';
import { mixPigments } from '@/atelier/engine/pigmentRecipes';
import { FESTIVAL_ORDERS, evaluateCraftDelivery } from '@/game/engine/craftLoopEngine';
import {
  advanceCraftSession,
  applyCraftRendererState,
  editCraftGrooves,
  retryCraftPhase,
  prepareCraftChallenge,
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

test('craft session: batched groove edits compose and timeout during serve returns to finishing', () => {
  const initial = createFreeSession(work);
  const first = editCraftGrooves(initial, { type: 'add', stroke: [11, 12, 13, 14] });
  const second = editCraftGrooves(first, { type: 'add', stroke: [21, 22, 23, 24] });
  assert.equal(second.dna.grooves.length, work.grooves.length + 2);
  assert.deepEqual(editCraftGrooves(second, { type: 'undo' }).dna.grooves, first.dna.grooves);
  assert.equal(initial.dna.grooves.length, 1);
  assert.equal(retryCraftPhase('serve'), 'style');
  assert.equal(retryCraftPhase('dye'), 'dye');
  assert.equal(retryCraftPhase('sculpt'), 'sculpt');
});

test('craft session: queued renderer loss and restore preserve the same elapsed time and DNA', () => {
  const briefing = createChallengeSession(order, work);
  assert.equal(applyCraftRendererState(briefing, 'active', 900), briefing);
  const running = advanceCraftSession(briefing, { type: 'ready', nowMs: 1000 });
  const paused = applyCraftRendererState(running, 'context-lost', 1500);
  assert.equal(paused.mode === 'orders' && paused.status, 'paused');
  assert.equal(applyCraftRendererState(paused, 'initializing', 5000), paused);
  const resumed = applyCraftRendererState(paused, 'active', 5001);
  assert.equal(countdownMs(resumed), 59500);
  assert.equal(resumed.dna, work);
});

test('craft session: Ready waits for first live renderer before spending attempt time', () => {
  const briefing = createChallengeSession(order, work);
  const preparing = prepareCraftChallenge(briefing, 1000);
  assert.equal(preparing.mode === 'orders' && preparing.status, 'paused');
  assert.equal(countdownMs(advanceCraftSession(preparing, { type: 'tick', nowMs: 90000 })), 60000);
  assert.equal(applyCraftRendererState(preparing, 'unavailable', 90000), preparing);
  const running = applyCraftRendererState(preparing, 'active', 91000);
  assert.equal(countdownMs(running), 60000);
  assert.equal(prepareCraftChallenge(running, 91100), running);
  assert.equal(countdownMs(advanceCraftSession(running, { type: 'tick', nowMs: 91500 })), 59500);
});
