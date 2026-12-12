'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { evaluateTicks, observeStreams } = require('./metrics.js');
const settings = require('../shared/setting-defaults.js');

function fixture() {
  const ids = ['a', 'b'], ticks = new Map([[1, 1], [2, 2]]);
  const acks = ids.flatMap(worker => [...ticks.keys()].map(tick => ({ tick, worker, ms: 10 })));
  return { firstTick: 1, lastTick: 2, ids, ticks, acks, pickups: [{ worker: 'b', slot: 3, tick: 2, ms: 2 }],
    view: { record: () => true, expectedToAck: () => true }, budgetMs: 10, overrunShare: 0, tail: 0.99 };
}

test('the limit is inclusive, both owners count, concurrent slot loads do not inflate timings', () => {
  const f = fixture();
  f.pickups.push({ ...f.pickups[0], slot: 4 });
  const { check7, timingMs } = evaluateTicks(f);
  assert.equal(check7.pass, true);
  assert.deepEqual(timingMs.overall.handoff, { count: 2, p50: 10, p99: 10, max: 10 });
  assert.equal(timingMs.workers.a.normal.count, 1);
  assert.equal(timingMs.loads.length, 2);
});

test('missing, duplicate or corrupt evidence fails closed', () => {
  for (const corrupt of [f => f.acks.pop(), f => f.acks.push(f.acks[0]), f => f.pickups.pop(),
    f => f.ticks.delete(1), f => f.acks[0].ms = NaN, f => f.view.record = () => null]) {
    const f = fixture();
    corrupt(f);
    const { check7 } = evaluateTicks(f);
    assert.equal(check7.pass, false);
    assert.ok(check7.evidenceProblem);
  }
});

test('a single worker over budget fails even if the pooled p99 passes', () => {
  const f = fixture();
  for (let tick = 3; tick <= 60; tick++) {
    f.ticks.set(tick, 2);
    f.lastTick = tick;
    for (const worker of f.ids) f.acks.push({ tick, worker, ms: 1 });
  }
  f.acks[0].ms++;
  const { check7, timingMs } = evaluateTicks(f);
  assert.equal(timingMs.overall.all.p99, 10);
  assert.equal(check7.pass, false);
  assert.equal(check7.list[0].worker, 'a');
});

test('a rare hand-off overrun still fails with p99 under budget', () => {
  const f = fixture();
  for (let tick = 3; tick <= 150; tick++) {
    f.ticks.set(tick, 2);
    f.lastTick = tick;
    for (const worker of f.ids) f.acks.push({ tick, worker, ms: 1 });
  }
  f.acks[1].ms = 11;
  assert.equal(evaluateTicks(f).check7.pass, false);
  f.overrunShare = 0.1;
  assert.equal(evaluateTicks(f).check7.pass, true);
});

test('sequence deltas, pending and unacked messages, no synthetic consumer lag', async () => {
  let seq = 10;
  const manager = {
    streams: { info: async () => ({ state: { last_seq: seq, messages: 1 } }) },
    consumers: { list(name) {
      let done = false;
      return { next() {
        if (done || name !== 'raw_inputs') return [];
        done = true;
        return [{ num_pending: 7, num_ack_pending: 2 }];
      } };
    } }
  };
  const end = await observeStreams({ setting: settings.get, streamName: n => n, nc: { jetstreamManager: () => manager } });
  seq += 12;
  const result = await end();
  assert.equal(result.raw_inputs.maxConsumerLagMessages, 9);
  assert.equal(result.combat_recovery.maxConsumerLagMessages, null);
  for (const name of ['raw_inputs', 'inputs', 'inputs_oneoff', 'combat_recovery', 'changes', 'shardmap']) {
    assert.equal(result[name].writes, 12);
    assert.ok(result[name].writesPerSecond > 0);
  }
});
