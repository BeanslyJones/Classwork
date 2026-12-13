'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const { setTimeout: wait } = require('node:timers/promises');
const { createWorld } = require('./world');
const { KINDS, wildcard, joinShard } = require('../spine/slices');
const normalize = a => a.slice().sort((x,y) => x.id.localeCompare(y.id));
for (const layout of ['both','shard']) test('M2 live slices: ' + layout, async () => {
  const w = await createWorld({ settings: { 'slices.layout': layout } });
  assert.ok(w);
  try {
    await w.start();
    const seen = new Map(), legacy = [], stops = [];
    stops.push(w.tickBus.subscribe('combat.slice.*', ({body}) => legacy.push(body)));
    for (const kind of KINDS) stops.push(w.tickBus.subscribe(wildcard(kind), ({body:b}) => {
      const key = [b.tick,b.worker,b.shard].join('/');
      if (!seen.has(key)) seen.set(key, { b });
      seen.get(key)[kind] = b.items;
    }));
    await w.tickBus.nc.flush();
    await w.startConductors();
    const until = async tick => {
      const deadline = Date.now() + w.get('test.estimateOverheadMs') + tick * w.get('tick.ms') * w.get('test.timeoutFactor');
      while (w.currentTick() < tick && Date.now() < deadline) await wait(w.get('test.loadRetryMs'));
      assert.ok(w.currentTick() >= tick);
    };
    await until(w.get('test.warmupTicks'));
    await w.traffic.start(w.currentTick());
    await until(20);
    const map = (await w.maps.getShardMap()).map;
    const owner = map.shards[w.maps.shardOf(0)].owner;
    const destination = Object.values(map.shards).find(sh => !sh.orphaned && sh.owner && sh.owner !== owner);
    assert.ok(destination, 'need two live owners for the planned move');
    const move = await w.coordinator.moveSlot(0, destination.owner);
    assert.ok(move.moved, JSON.stringify(move));
    assert.ok(move.fromTick > 0 && move.fromTick < 50);
    // The clock can run ahead of unacknowledged slices. Wait on the
    // actual publication barrier within the same test budget.
    const end = Date.now() + w.get('test.estimateOverheadMs') + 52 * w.get('tick.ms') * w.get('test.timeoutFactor');
    const received = () => new Set([...seen.values()].filter(p => p.b.tick < 50 &&
      KINDS.every(k => p[k]) && p.state[0].slots[0]).map(p => p.b.tick)).size;
    while (received() < 50 && Date.now() < end) await wait(w.get('test.loadRetryMs'));
    assert.equal(received(), 50);
    await w.stopConductors();
    await w.tickBus.nc.flush();
    stops.forEach(f => f());
    const complete = new Map();
    for (const parts of seen.values()) {
      const { tick,worker,shard } = parts.b;
      if (tick >= 50) continue;
      const j = joinShard(parts);
      if (j.slots[0]) assert.equal(shard, tick < move.fromTick ? move.fromShard : move.toShard);
      if (!complete.has(tick)) complete.set(tick, []);
      complete.get(tick).push(j);
    }
    assert.equal(complete.size, 50);
    for (const [tick, groups] of complete) {
      assert.equal(groups.filter(j=>j.slots[0]).length, 1);
      if (layout === 'shard') continue;
      const old = legacy.filter(s=>s.tick===tick);
      assert.ok(old.length);
      for (const s of old) {
        const list = groups.filter(j=>j.worker===s.worker);
        const merge = fn => Object.assign({}, ...list.map(fn));
        const joined = { ...list[0], slots:merge(j=>j.slots), shards:merge(j=>j.shards),
          audit:{slots:merge(j=>j.audit.slots)}, events:normalize(list.flatMap(j=>j.events)),
          projectiles:normalize(list.flatMap(j=>j.projectiles)) };
        assert.deepEqual(joined, {...s,events:normalize(s.events),projectiles:normalize(s.projectiles)});
      }
    }
    if (layout==='shard') assert.equal(legacy.length,0);
  } finally { await w.close(); }
});
