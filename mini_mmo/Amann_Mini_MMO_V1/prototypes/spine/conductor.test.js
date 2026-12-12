'use strict';
// Build 75: the new conductor (spine/conductor.js). Run from this folder:  node conductor.test.js
// Needs a NATS server with JetStream at 127.0.0.1:4222; the NATS tests SKIP with a message when none answers.
// Every test has its own prefix and deletes the streams and buckets it made. Tick length is 10 ms (the setting's minimum).
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { createConductor, ackSubject } = require('./conductor.js');
const { createFakeWorker } = require('./fake-worker.js');
const { createMaps } = require('./maps.js');
const { ensureAll, deleteAll } = require('./streams.js');
const { setup, wait, until } = require('./testkit.js');

const TICK = 10;
const BASE = { 'streams.storage': 'memory', 'tick.ms': TICK, 'shards.count': 6, 'slots.count': 12, 'tick.ack.deadTicks': 3, 'conductor.leaseMs': 100 };

// Shards 0..5 round-robin over w1, w2, w3. Takeover lists as the coordinator would write them (the test writes them here).
async function world(over, lists) {
  const k = await setup({ settings: Object.assign({}, BASE, over) });
  if (!k) return null;
  await ensureAll(k.bus);
  const maps = createMaps({ bus: k.bus });
  const init = await maps.initMaps(['w1', 'w2', 'w3']);
  const map = JSON.parse(JSON.stringify(init.shards.map));
  map.takeover = lists || { 0: ['w2', 'w3'], 1: ['w3', 'w1'], 2: ['w1', 'w2'], 3: ['w2', 'w3'], 4: ['w1', 'w3'], 5: ['w1', 'w2'] };
  const set = await maps.setShardMap(map, { expectRevision: init.shards.revision });
  const out = { k, bus: k.bus, maps, version: set.map.version, workers: [], conductors: [] };
  out.worker = (id, o) => { const w = createFakeWorker(Object.assign({ bus: k.bus, id }, o)); out.workers.push(w); return w; };
  out.conductor = (o) => { const c = createConductor(Object.assign({ bus: k.bus, maps }, o)); out.conductors.push(c); return c; };
  out.owners = async () => { const r = await maps.getShardMap(); return Object.fromEntries(Object.entries(r.map.shards).map(([i, s]) => [i, s.owner])); };
  out.done = async () => {
    for (const c of out.conductors) await c.stop().catch(() => {});
    for (const w of out.workers) w.stop();
    try { if (await k.bus.kvExists('conductor')) await (await k.bus.kv('conductor', { bindOnly: true })).destroy(); } catch (_) {}
    await deleteAll(k.bus); await k.close();
  };
  return out;
}
const consecutive = list => list.every((n, i) => i === 0 || n === list[i - 1] + 1);
const skip = t => t.skip('no NATS with JetStream at 127.0.0.1:4222');

test('(a) three workers, 50 ticks, all acked: lastGoodTick reaches 49, mapVersion unchanged, nothing dead', async t => {
  const w = await world(); if (!w) return skip(t);
  try {
    const ws = ['w1', 'w2', 'w3'].map(id => w.worker(id));
    const c = w.conductor({ id: 'c1' }); await c.start();
    assert.ok(await until(() => c.lastGoodTick() >= 49, 5000), 'reached tick 49: ' + JSON.stringify(c.status()));
    assert.equal(c.status().mapVersion, w.version); assert.equal((await w.maps.getMapVersion()), w.version);
    assert.equal(c.metrics().deadMembers, 0); assert.equal(c.metrics().shardsMoved, 0);
    for (const x of ws) { assert.ok(consecutive(x.seen), 'consecutive ticks'); assert.equal(x.seen[0], 0); }
  } finally { await w.done(); }
});

test('(b) one worker stops acking: ticks stay consecutive, after deadTicks its shards go to the first live target, mapVersion +1 once', async t => {
  const w = await world(); if (!w) return skip(t);
  try {
    const [w1, w2] = ['w1', 'w2', 'w3'].map(id => w.worker(id));
    const before = await w.owners();
    const c = w.conductor({ id: 'c1' }); await c.start();
    assert.ok(await until(() => c.lastGoodTick() >= 5, 3000));
    w2.stopAcking();
    assert.ok(await until(async () => (await w.maps.getMapVersion()) > w.version, 3000), 'takeover happened');
    const after = await w.owners();
    assert.equal(after[1], 'w3'); assert.equal(after[4], 'w1');                       // w2's shards: first live entry of each list
    for (const s of [0, 2, 3, 5]) assert.equal(after[s], before[s], 'shard ' + s + ' untouched');
    const rec = (await w.maps.getShardMap()).map;
    assert.equal(rec.version, w.version + 1); assert.equal(rec.workers.w2.state, 'fenced'); assert.ok(rec.workers.w2.lastGoodTick >= 5);
    assert.equal(rec.shards[1].prevOwner, 'w2'); assert.ok(rec.fromTick > 0);
    const at = c.currentTick(); assert.ok(await until(() => c.lastGoodTick() >= at + 8, 3000), 'the world carries on and lastGoodTick moves past the closed tick');
    assert.equal((await w.maps.getMapVersion()), w.version + 1, 'no second move');
    assert.ok(consecutive(w1.seen), 'tick numbers are consecutive, none skipped'); assert.equal(c.metrics().deadMembers, 1);
  } finally { await w.done(); }
});

test('(c) every target on a list is dead: the shard is marked orphaned, the conductor picks nobody and moves nothing more', async t => {
  const lists = { 0: ['w2'], 1: ['w1'], 2: ['w1', 'w2'], 3: ['w1'], 4: ['w2'], 5: ['w2', 'w1'] };
  const w = await world({}, lists); if (!w) return skip(t);
  try {
    const [w1, w2] = ['w1', 'w2', 'w3'].map(id => w.worker(id));
    const before = await w.owners();
    const c = w.conductor({ id: 'c1' }); await c.start();
    assert.ok(await until(() => c.lastGoodTick() >= 3, 3000));
    w1.stopAcking(); w2.stopAcking();
    assert.ok(await until(async () => (await w.maps.getMapVersion()) > w.version, 3000));
    const rec = (await w.maps.getShardMap()).map;
    for (const s of [0, 1, 3, 4]) { assert.equal(rec.shards[s].orphaned, true, 'shard ' + s + ' orphaned'); assert.equal(rec.shards[s].owner, before[s], 'owner not changed to a guess'); }
    assert.equal(rec.shards[2].orphaned, undefined); assert.equal(rec.shards[5].orphaned, undefined);
    assert.equal(rec.shards[2].owner, before[2]); // shard 2 is w3's own, alive
    assert.equal(c.metrics().shardsOrphaned, 4); assert.equal(c.metrics().shardsMoved, 0);
    const v = rec.version, at = c.currentTick();
    assert.ok(await until(() => c.currentTick() >= at + 15, 3000)); // keeps ticking the rest of the world
    assert.equal((await w.maps.getMapVersion()), v, 'no further write');
  } finally { await w.done(); }
});

test('(d) stale revision: another writer changes the map first; the conductor re-reads and keeps their change', async t => {
  let w = null, injected = false;
  w = await world(); if (!w) return skip(t);
  try {
    const [, w2] = ['w1', 'w2', 'w3'].map(id => w.worker(id));
    const hooks = { beforeMapWrite: async () => { // the coordinator moves shard 0 to w3 between the conductor's read and write
      if (injected) return; injected = true;
      const r = await w.maps.getShardMap(), m = JSON.parse(JSON.stringify(r.map));
      m.shards[0] = { owner: 'w3', prevOwner: 'w1', handedAt: 99 };
      await w.maps.setShardMap(m, { expectRevision: r.revision });
    } };
    const c = w.conductor({ id: 'c1', hooks }); await c.start();
    assert.ok(await until(() => c.lastGoodTick() >= 3, 3000));
    w2.stopAcking();
    assert.ok(await until(() => c.metrics().shardsMoved > 0, 3000), 'the conductor moved w2 shards after re-reading');
    assert.ok(injected); assert.equal(c.metrics().staleRetries, 1);
    const rec = (await w.maps.getShardMap()).map;
    assert.equal(rec.version, w.version + 2, 'their write plus one conductor write');
    assert.equal(rec.shards[0].owner, 'w3', 'the other writer\'s change is still there');
    assert.equal(rec.shards[1].owner, 'w3'); assert.equal(rec.shards[4].owner, 'w1'); assert.equal(rec.workers.w2.state, 'fenced');
  } finally { await w.done(); }
});

test('(e) a worker that acks late but inside deadTicks is not declared dead; the world slows instead', async t => {
  const w = await world({ 'tick.ack.deadTicks': 6 }); if (!w) return skip(t);
  try {
    const [w1, w2] = ['w1', 'w2', 'w3'].map(id => w.worker(id));
    w2.setDelay(TICK * 2);
    const c = w.conductor({ id: 'c1' }); const t0 = Date.now(); await c.start();
    assert.ok(await until(() => c.lastGoodTick() >= 10, 5000));
    const ms = Date.now() - t0;
    assert.equal(c.metrics().deadMembers, 0); assert.equal((await w.maps.getMapVersion()), w.version);
    assert.ok(ms >= 10 * TICK * 2 * 0.8, 'ticks ran at the late worker\'s pace, not skipped: ' + ms + ' ms');
    assert.ok(consecutive(w1.seen));
  } finally { await w.done(); }
});

test('(f) standby promotion: the active conductor stops, the standby takes the lease within leaseMs and ticks carry on without going back', async t => {
  const w = await world(); if (!w) return skip(t);
  try {
    const ws = ['w1', 'w2', 'w3'].map(id => w.worker(id));
    const a = w.conductor({ id: 'c1' }); await a.start();
    const s = w.conductor({ id: 'c2', role: 'standby' }); await s.start();
    assert.equal(s.status().mode, 'standby');
    assert.ok(await until(() => a.lastGoodTick() >= 10, 3000));
    await wait(TICK * 4); assert.equal(s.status().mode, 'standby', 'a live active conductor keeps the standby passive'); assert.equal(s.currentTick(), -1, 'the standby ran no ticks');
    const lastA = a.currentTick(); await a.stop(); const stoppedAt = Date.now();
    assert.ok(await until(() => s.status().mode === 'active', 3000), 'standby promoted');
    assert.ok(Date.now() - stoppedAt < 100 * 3, 'within a few leaseMs: ' + (Date.now() - stoppedAt));
    assert.ok(await until(() => s.lastGoodTick() > lastA + 5, 3000));
    for (const x of ws) { assert.ok(consecutive(x.seen), 'no repeat, no step back, no gap: ' + JSON.stringify(x.seen.slice(lastA - 2, lastA + 4))); }
    assert.ok(s.currentTick() > lastA); assert.equal(s.metrics().promotions, 1);
    const lease = await (await w.bus.kv('conductor', { bindOnly: true })).get('lease');
    assert.equal(lease.value.holder, 'c2');
  } finally { await w.done(); }
});

test('(g) the conductor imports no game code: only spine files, shared settings and node builtins', () => {
  const dir = __dirname;
  for (const file of ['conductor.js', 'fake-worker.js']) {
    const src = fs.readFileSync(path.join(dir, file), 'utf8');
    const reqs = [...src.matchAll(/require\(\s*['"]([^'"]+)['"]\s*\)/g)].map(m => m[1]);
    for (const r of reqs) {
      const ok = r.startsWith('node:') || /^\.\/[a-z-]+\.js$/.test(r) || /^\.\.\/shared\/(settings[a-z-]*|setting-defaults)\.js$/.test(r);
      assert.ok(ok, file + ' requires ' + r);
      if (r.startsWith('./')) assert.ok(fs.existsSync(path.join(dir, r)), r + ' is in spine/');
    }
    assert.ok(!/require\(\s*['"]nats['"]/.test(src), file + ' must not import nats (only bus.js does)');
  }
  assert.ok(typeof ackSubject('workers', 'w1') === 'string' && ackSubject('workers', 'w1') === 'combat.sync.ack.worker.w1');
  assert.throws(() => ackSubject('workers', 'a.b'), e => e.code === 'BAD_MEMBER');
});

// Build 83 (PRC-017) [OURS - gap-fill]. The wire subject and body have to agree.
// A late ack alone cannot restore a dead copy. A fresh live beat can.
test('G.5 gated roster ignores unrelated heartbeats and stale acks, then readmits a live copy', async t => {
  const w = await world({ 'tick.gatedRoles': 'visibility, collision' }); if (!w) return skip(t);
  const dead = [], revived = [];
  const c = w.conductor({ onEvent(type, data) {
    if (type === 'dead') dead.push(data);
    if (type === 'revived') revived.push(data);
  } });
  const beat = (service, copyId, state, subject = service) => w.bus.publish('coord.service.' + subject + '.' + copyId,
    w.bus.envelope({ id: 'beat.' + service + '.' + state, body: { service, copyId, state } }));
  try {
    await c.start();
    beat('visibility', 'v1', 'starting');
    beat('validator', 'other', 'live');
    beat('collision', 'mismatch', 'live', 'visibility');
    assert.ok(await until(() => c.lastGoodTick() >= 2));
    assert.equal(dead.length, 0);
    beat('visibility', 'v1', 'live');
    assert.ok(await until(() => dead.length === 1));
    assert.deepEqual(dead[0].expected, ['v1']);
    assert.equal(dead[0].role, 'visibility');
    w.bus.publish(ackSubject('visibility', 'v1'), w.bus.envelope({ id: 'late', tick: dead[0].tick, body: {} }));
    assert.ok(await until(() => c.lastGoodTick() > dead[0].tick + 2));
    assert.equal(revived.length, 0);
    beat('visibility', 'v1', 'live');
    assert.ok(await until(() => dead.length === 2));
    assert.deepEqual(revived, [{ role: 'visibility', member: 'v1' }]);
    assert.equal(await w.maps.getMapVersion(), w.version, 'a gated loss cannot change worker placement');
  } finally { await w.done(); }
});

test('G.5 explicit roster overrides only its own role', async t => {
  const w = await world({ 'tick.gatedRoles': 'collision, visibility' }); if (!w) return skip(t);
  const c = w.conductor({ roster: { collision: [] } });
  try {
    await c.start();
    for (const service of ['collision', 'visibility'])
      w.bus.publish('coord.service.' + service + '.one', w.bus.envelope({ id: service, body: { service, copyId: 'one', state: 'live' } }));
    assert.ok(await until(() => c.lastGoodTick() >= 3));
    assert.deepEqual(c.status().dead, ['visibility/one']);
  } finally { await w.done(); }
});
