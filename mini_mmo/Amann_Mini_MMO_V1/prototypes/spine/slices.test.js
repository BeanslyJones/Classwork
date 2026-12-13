'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const { KINDS, subjectOf, wildcard, parse, splitSlice, joinShard } = require('./slices');
const { createMaps } = require('./maps');
test('M1 canonical subjects', () => {
  for (const kind of KINDS) {
    assert.deepEqual(parse(subjectOf(kind, 42)), { kind, shard: 42 });
    assert.equal(wildcard(kind), 'combat.' + kind + '.shard.*');
  }
  for (const bad of [null, 'combat.loc.shard.01', 'combat.loc.shard.*', 'combat.bad.shard.2', 'combat.state.shard.1.more']) assert.equal(parse(bad), null);
  assert.throws(() => subjectOf('loc', -1));
});
test('M1 per-shard wire roundtrip including empty slots and a moved slot', async () => {
  const maps = createMaps({ bus: { setting: require('../shared/setting-defaults').get,
    kv: async () => ({ get: async () => ({ value: { moved: { 0: { shard: 1 } } }, revision: 1 }) }) } });
  assert.equal(maps.shardOf(0), 0);
  await maps.getSlotMap();
  const ship = { id: 's', slot: 0, x: 2, y: 4, vx: 0, vy: 1, heading: 3, hull: 9, ammo: 7 };
  const slice = { worker: 'w', tick: 4, mapVersion: 1, slots: { 0: { ships: [{ id:'s', dmg:1 }] } },
    shards: { 0: { ships: [ship] } }, events: [{ slot:0, id:'join' }], projectiles: [{ id:'p', shooter:'s' }], audit:{slots:{0:{count:1}}} };
  const parts = splitSlice(slice, maps.shardOf);
  assert.deepEqual(Object.keys(parts.loc), ['1']);
  assert.equal(parts.salvo[1][0].slot, 0);
  const joined = joinShard(JSON.parse(JSON.stringify(Object.fromEntries(KINDS.map(k => [k, parts[k][1]])))));
  assert.deepEqual(joined, { ...slice, shards: { 1: slice.shards[0] } });
  slice.slots[2] = { ships:[] };
  const both = splitSlice(slice, maps.shardOf);
  assert.deepEqual(both.loc[0], []);
  assert.deepEqual(both.state[0][0].slots, {2:{ships:[]}});
});
