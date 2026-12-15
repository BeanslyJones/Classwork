'use strict';
// Build 74: the shard map and slot map (spine/maps.js). Run from this folder:  node maps.test.js
// The NATS parts need a server with JetStream at 127.0.0.1:4222; they SKIP with a message when none answers.
const test = require('node:test'), assert = require('node:assert/strict');
const S = require('../shared/setting-defaults.js');
const { createMaps } = require('./maps.js');
const { fnv1a } = require('./hash.js');
const { ensureAll, deleteAll } = require('./streams.js');
const { setup } = require('./testkit.js');

const fakeBus = (over) => ({ setting: n => (over && n in over) ? over[n] : S.get(n) });

test('slotOf is stable, within range, and spreads players over the slots', () => {
  const m = createMaps({ bus: fakeBus() });
  assert.equal(m.slotOf('player-1'), m.slotOf('player-1')); assert.equal(m.slotOf(42), m.slotOf('42'));
  const seen = new Set();
  for (let i = 0; i < 20000; i++) { const s = m.slotOf('player-' + i); assert.ok(Number.isInteger(s) && s >= 0 && s < 4096); seen.add(s); }
  assert.ok(seen.size > 4000, 'most of the 4096 slots are used: ' + seen.size);
  // FNV-1a 32-bit reference values (the published test vectors)
  assert.equal(fnv1a('', S.get('slots.hashOffset'), S.get('slots.hashPrime')), 0x811c9dc5);
  assert.equal(fnv1a('a', S.get('slots.hashOffset'), S.get('slots.hashPrime')), 0xe40c292c);
  assert.equal(fnv1a('foobar', S.get('slots.hashOffset'), S.get('slots.hashPrime')), 0xbf9cf968);
  // slots.count is honoured, and a different prime reshuffles players
  const small = createMaps({ bus: fakeBus({ 'slots.count': 10 }) });
  for (let i = 0; i < 200; i++) assert.ok(small.slotOf('p' + i) < 10);
  const other = createMaps({ bus: fakeBus({ 'slots.hashPrime': 31 }) });
  assert.ok(Array.from({ length: 50 }, (_, i) => i).some(i => other.slotOf('p' + i) !== m.slotOf('p' + i)));
});

test('shardOf follows HB 3.1: floor(slot / slotsPerShard), every slot lands in 0..shards-1; moved slots override', () => {
  const m = createMaps({ bus: fakeBus() });
  assert.equal(m.slotsPerShard(), 57); // ceil(4096 / 72)
  assert.equal(m.defaultShardOf(0), 0); assert.equal(m.defaultShardOf(56), 0); assert.equal(m.defaultShardOf(57), 1);
  for (let s = 0; s < 4096; s++) { const sh = m.shardOf(s); assert.ok(sh >= 0 && sh < 72); }
  assert.equal(m.shardOf(4095), 71);
  assert.throws(() => m.defaultShardOf(4096), e => e.code === 'BAD_ARGUMENT'); assert.throws(() => m.defaultShardOf(-1), e => e.code === 'BAD_ARGUMENT');
  const tiny = createMaps({ bus: fakeBus({ 'slots.count': 10, 'shards.count': 3 }) });
  assert.deepEqual(Array.from({ length: 10 }, (_, s) => tiny.shardOf(s)), [0, 0, 0, 0, 1, 1, 1, 1, 2, 2]);
  assert.deepEqual(tiny.slotsOfShard(2), [8, 9]);
});

test('initial shard map: shards go round-robin to the worker list (no server needed)', () => {
  const m = createMaps({ bus: fakeBus() });
  const map = m.initialShardMap(['w-a', 'w-b', 'w-c']);
  assert.equal(Object.keys(map.shards).length, 72);
  for (let i = 0; i < 72; i++) assert.equal(map.shards[i].owner, ['w-a', 'w-b', 'w-c'][i % 3]);
  assert.equal(map.shards[5].prevOwner, null); assert.deepEqual(map.workers['w-b'], { state: 'live' });
  const two = createMaps({ bus: fakeBus() }).initialShardMap(['w1', 'w2']);
  assert.equal(Object.values(two.shards).filter(s => s.owner === 'w1').length, 36);
  assert.throws(() => m.initialShardMap([]), e => e.code === 'BAD_ARGUMENT');
});

test('NATS: maps are created once, version counts up by one per successful change, a stale revision is rejected', async t => {
  const k = await setup({ settings: { 'streams.storage': 'memory' } }); if (!k) return t.skip('no NATS with JetStream at 127.0.0.1:4222');
  try {
    await ensureAll(k.bus);
    const m = createMaps({ bus: k.bus });
    assert.equal(await m.getShardMap(), null); assert.equal(await m.getMapVersion(), 0);
    const init = await m.initMaps(['w1', 'w2']);
    assert.equal(init.shards.map.version, 1); assert.equal(init.slots.map.revision, 1); assert.equal(init.shards.map.shards[3].owner, 'w2');
    const again = await m.initMaps(['x', 'y']); // already there: nothing changes
    assert.equal(again.shards.revision, init.shards.revision); assert.equal(again.shards.map.shards[3].owner, 'w2');

    const a = await m.getShardMap(), b = await m.getShardMap(); // two writers read the same revision
    const next = JSON.parse(JSON.stringify(a.map)); next.shards[0] = { owner: 'w2', prevOwner: 'w1', handedAt: 40 };
    const done = await m.setShardMap(next, { expectRevision: a.revision });
    assert.equal(done.map.version, 2); assert.ok(done.revision > a.revision);
    const mine = JSON.parse(JSON.stringify(b.map)); mine.shards[0] = { owner: 'w1', prevOwner: 'w2', handedAt: 41 }; mine.version = 99; // the caller's own number is ignored
    await assert.rejects(m.setShardMap(mine, { expectRevision: b.revision }), e => e.code === 'STALE_REVISION');
    const now = await m.getShardMap();
    assert.equal(now.map.version, 2, 'the rejected write changed nothing'); assert.equal(now.map.shards[0].owner, 'w2');
    const third = await m.setShardMap(now.map, { expectRevision: now.revision });
    assert.equal(third.map.version, 3); assert.equal(await m.getMapVersion(), 3);
    await assert.rejects(m.setShardMap(now.map, {}), e => e.code === 'BAD_ARGUMENT', 'no blind overwrite');
    await assert.rejects(m.setShardMap(now.map, { expectRevision: 0 }), e => e.code === 'STALE_REVISION', 'create fails when the record exists');
  } finally { await deleteAll(k.bus); await k.close(); }
});

test('NATS: the slot map has its own revision and a planned move changes shardOf', async t => {
  const k = await setup({ settings: { 'streams.storage': 'memory' } }); if (!k) return t.skip('no NATS with JetStream at 127.0.0.1:4222');
  try {
    await ensureAll(k.bus);
    const m = createMaps({ bus: k.bus });
    const { slots } = await m.initMaps(['w1']);
    assert.equal(m.shardOf(100), 1); // 100 / 57
    const next = JSON.parse(JSON.stringify(slots.map)); next.moved[100] = { shard: 40, prevShard: 1, movedAt: 500 };
    const r = await m.setSlotMap(next, { expectRevision: slots.revision });
    assert.equal(r.map.revision, 2); assert.equal(m.shardOf(100), 40); assert.equal(m.shardOf(101), 1);
    await assert.rejects(m.setSlotMap(next, { expectRevision: slots.revision }), e => e.code === 'STALE_REVISION');
    // a second process reading the map sees the move
    const m2 = createMaps({ bus: k.bus }); await m2.getSlotMap(); assert.equal(m2.shardOf(100), 40);
    assert.ok(m2.slotsOfShard(40).includes(100) && !m2.slotsOfShard(1).includes(100));
  } finally { await deleteAll(k.bus); await k.close(); }
});
