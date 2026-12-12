'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { admissionBus, gatewayBus } = require('./gateway-adapter');

test('one admission retains identity, timing and ownership through stub creation', async () => {
  const sends = [];
  const adapter = admissionBus(Object.freeze({ publishDurable: (...args) => sends.push(args) }));
  const change = { op: 'add-ship', player: 'p', spec: { x: 4, y: 3, heading: 2, player: 'spoof' } };
  const env = { id: 'join', slot: 2, ship: 's', applyAtTick: 5, body: { change } };
  await adapter.publishDurable('change.2', env, { msgId: 'join' });
  assert.equal(sends.length, 1);
  const [subject, sent, options] = sends[0];
  assert.equal(subject, 'change.2');
  assert.equal(options.msgId, env.id);
  assert.deepEqual(sent, { ...env, body: { change: { ...change, kind: 'add-ship', x: 4, y: 3, heading: 2 } } });
  assert.equal(change.kind, undefined);
});

test('gateway groups by the named map and rejects incomplete shards', () => {
  let emit;
  const frames = [];
  const bus = gatewayBus(Object.freeze({ subscribe(s, fn) { emit = fn; } }),
    { shardOf: (version, slot) => version === 2 && slot === 1 ? null : 0 });
  bus.subscribe('combat.slice.w1', (env, source) => frames.push([env.body.shards, source]));
  const slots = { 0: { ships: [{ id: 'a' }] }, 1: { ships: [{ id: 'b' }] } };
  for (const mapVersion of [1, 2]) emit({ body: { slots, mapVersion } }, 'combat.slice.w1');
  assert.deepEqual(frames, [[{ 0: { ships: [{ id: 'a', slot: 0 }, { id: 'b', slot: 1 }] } }, 'combat.slice.w1']]);
  assert.equal(slots[0].ships[0].slot, undefined);
});
