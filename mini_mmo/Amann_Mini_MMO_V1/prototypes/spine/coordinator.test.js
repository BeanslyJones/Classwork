'use strict';
// Build 77: the new coordinator (spine/coordinator.js). Run from this folder:  node coordinator.test.js
// Needs a NATS server with JetStream at 127.0.0.1:4222; the NATS tests SKIP with a message when none answers. The pure tests (i) and (j)
// always run. Every test has its own prefix and deletes the streams and buckets it made. Tick length is 10 ms (the setting's minimum);
// lease and heartbeat times are a few hundred ms. Fake workers (spine/fake-worker.js) and a fake launcher stand in for real processes.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { createCoordinator, desiredSpares, planInitialPlacement, computeTakeover, SERVICE_SUBJECT, FLAG_SUBJECT } = require('./coordinator.js');
const { createConductor } = require('./conductor.js');
const { createFakeWorker } = require('./fake-worker.js');
const { createMaps } = require('./maps.js');
const { ensureAll, deleteAll } = require('./streams.js');
const { setup, wait, until } = require('./testkit.js');

const TICK = 10;
const BASE = {
  'streams.storage': 'memory', 'tick.ms': TICK, 'shards.count': 6, 'slots.count': 12, 'tick.ack.deadTicks': 3, 'conductor.leaseMs': 100,
  'coordinator.leaseMs': 400, 'coordinator.renewMs': 60, 'coordinator.reconcileMs': 40, 'coordinator.debounceMs': 10,
  'placement.workerStaleMs': 500, 'placement.minWorkers': 3, 'placement.copyStaleMs': 300,
  'placement.upgradeTimeoutMs': 3000, 'placement.leadTicks': 2, 'spares.count': 0,
  'placement.gateway.copies': 0, 'placement.admission.copies': 0, 'placement.validator.copies': 0,
};
const BEAT = 50;

async function world(over) {
  const k = await setup({ settings: Object.assign({}, BASE, over) });
  if (!k) return null;
  await ensureAll(k.bus);
  const maps = createMaps({ bus: k.bus });
  const out = { k, bus: k.bus, maps, workers: {}, conductors: [], coordinators: [], launchers: [] };
  out.worker = (id, o) => { const w = createFakeWorker(Object.assign({ bus: k.bus, id, beat: { everyMs: BEAT } }, o)); out.workers[id] = w; return w; };
  out.conductor = o => { const c = createConductor(Object.assign({ bus: k.bus, maps }, o)); out.conductors.push(c); return c; };
  out.coordinator = o => { const c = createCoordinator(Object.assign({ bus: k.bus }, o)); out.coordinators.push(c); return c; };
  out.map = async () => (await maps.getShardMap()).map;
  out.owners = async () => Object.fromEntries(Object.entries((await out.map()).shards).map(([i, s]) => [i, s.owner]));
  out.countBy = owners => { const c = {}; for (const w of Object.values(owners)) c[w] = (c[w] || 0) + 1; return c; };
  out.hasMap = () => until(async () => !!(await maps.getShardMap()), 5000);
  out.done = async () => {
    for (const c of out.conductors) await c.stop().catch(() => {});
    for (const c of out.coordinators) await c.stop().catch(() => {});
    for (const w of Object.values(out.workers)) w.stop();
    for (const l of out.launchers) l.shutdown();
    for (const b of ['conductor', 'coordinator']) { try { if (await k.bus.kvExists(b)) await (await k.bus.kv(b, { bindOnly: true })).destroy(); } catch (_) {} }
    await deleteAll(k.bus); await k.close();
  };
  return out;
}
const skip = t => t.skip('no NATS with JetStream at 127.0.0.1:4222');
const ids = (...n) => n.map(i => 'w' + i);

// A fake process launcher: a started copy reports live after liveDelayMs and then beats; kill() makes it vanish without a stop call.
function fakeLauncher(bus, o) {
  o = o || {};
  const L = { log: [], running: new Map(), maxRunning: 0, liveDelayMs: o.liveDelayMs === undefined ? 80 : o.liveDelayMs };
  const beat = (service, copyId, host, state) => bus.publish(SERVICE_SUBJECT + '.' + service + '.' + copyId, bus.envelope({ id: 'sb.' + copyId + '.' + Math.random(), source: copyId, body: { service, copyId, host, state } }));
  L.start = (service, copyId, host, extra) => {
    L.log.push('start:' + copyId); L.hosts = (L.hosts || []).concat(host); L.lastCores = extra && extra.cores;
    const p = { service, host, timers: [] }; L.running.set(copyId, p);
    L.maxRunning = Math.max(L.maxRunning, L.running.size);
    p.timers.push(setTimeout(() => { L.log.push('live:' + copyId); beat(service, copyId, host, 'live'); p.iv = setInterval(() => beat(service, copyId, host, 'live'), BEAT); }, L.liveDelayMs));
  };
  const clear = copyId => { const p = L.running.get(copyId); if (!p) return false; p.timers.forEach(clearTimeout); if (p.iv) clearInterval(p.iv); L.running.delete(copyId); return true; };
  L.stop = copyId => { if (clear(copyId)) L.log.push('stop:' + copyId); };
  L.kill = copyId => { if (clear(copyId)) L.log.push('kill:' + copyId); };
  L.flag = copyId => bus.publish(FLAG_SUBJECT + '.' + copyId, bus.envelope({ id: 'fl.' + copyId + Math.random(), source: 'healthwatcher#1', body: { reason: 'test' } }));
  L.shutdown = () => { for (const id of Array.from(L.running.keys())) clear(id); };
  L.liveIds = () => Array.from(L.running.keys());
  return L;
}

// ---------------------------------------------------------------------------------------------------------------------------------
test('(a) initial placement spreads shards evenly over the live workers, round-robin when no load is known', async t => {
  const w = await world({ 'shards.count': 7, 'slots.count': 14 }); if (!w) return skip(t);
  try {
    for (const id of ids(1, 2, 3)) w.worker(id);
    const c = w.coordinator({ id: 'c1' }); await c.start();
    assert.ok(await w.hasMap(), 'the first map is written once three workers are heard');
    const map = await w.map(), counts = w.countBy(await w.owners());
    assert.deepEqual(Object.values(counts).sort(), [2, 2, 3], JSON.stringify(counts));
    assert.equal(map.version, 1); assert.equal(map.coordEpoch, 1); assert.equal(Object.keys(map.shards).length, 7);
    for (const id of ids(1, 2, 3)) assert.equal(map.workers[id].state, 'live');
    for (const s of Object.values(map.shards)) { assert.equal(s.prevOwner, null); assert.equal(s.handedAt, 0); }
    assert.ok((await w.maps.getSlotMap()).map.coordEpoch === 1, 'the slot map is stamped with the epoch too');
    await wait(150); assert.equal((await w.map()).version, 1, 'a stable roster writes nothing more');
  } finally { await w.done(); }
});

test('(a2) with measured load the heavy shards are spread first (pure planInitialPlacement)', () => {
  assert.deepEqual(planInitialPlacement([0, 1, 2, 3], ['a', 'b']), { 0: 'a', 1: 'b', 2: 'a', 3: 'b' });
  const o = planInitialPlacement([0, 1, 2, 3], ['a', 'b'], { 0: 10, 1: 1, 2: 1, 3: 1 });
  assert.equal(o[0], 'a'); assert.deepEqual([o[1], o[2], o[3]], ['b', 'b', 'b'], JSON.stringify(o));
  assert.throws(() => planInitialPlacement([0], []), /needs workers/);
});

test('(b) takeover lists never hold the owner and put the live spare first; length follows placement.takeoverListLength', async t => {
  const w = await world({ 'spares.count': 1, 'placement.minWorkers': 4 }); if (!w) return skip(t);
  try {
    for (const id of ids(1, 2, 3, 4)) w.worker(id);
    const c = w.coordinator({ id: 'c1' }); await c.start();
    assert.ok(await w.hasMap());
    const map = await w.map(), spare = Object.keys(map.workers).filter(x => map.workers[x].state === 'spare');
    assert.deepEqual(spare, ['w4']);
    assert.ok(!Object.values(map.shards).some(s => s.owner === 'w4'), 'the spare holds no shard');
    for (const [sid, s] of Object.entries(map.shards)) {
      const list = map.takeover[sid];
      assert.equal(list.length, 3); assert.ok(!list.includes(s.owner), 'owner not in its own list');
      assert.equal(list[0], 'w4', 'spare first'); assert.equal(new Set(list).size, list.length);
    }
    // the pure function, with and without spares, and the spreading of one owner's shards
    const lists = computeTakeover({ owners: { 0: 'a', 1: 'a', 2: 'b' }, targets: [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }], load: () => 0, weight: () => 1, length: 2 });
    assert.notEqual(lists[0][0], lists[1][0], 'a dead owner\'s two shards do not both go to the same first target: ' + JSON.stringify(lists));
    for (const [sid, l] of Object.entries(lists)) assert.ok(!l.includes({ 0: 'a', 1: 'a', 2: 'b' }[sid]));
  } finally { await w.done(); }
});

test('(c) real conductor + fake workers: kill a worker, the conductor moves its shards by the coordinator-written lists (spare first, then spread)', async t => {
  const w = await world({ 'spares.count': 1, 'placement.minWorkers': 4 }); if (!w) return skip(t);
  try {
    for (const id of ids(1, 2, 3, 4)) w.worker(id);
    const c = w.coordinator({ id: 'c1' }); await c.start();
    assert.ok(await w.hasMap());
    const before = await w.owners(), lists = (await w.map()).takeover, v0 = (await w.map()).version;
    const cd = w.conductor({ id: 'cd1' }); await cd.start();
    assert.ok(await until(() => cd.lastGoodTick() >= 5, 3000));
    w.workers.w1.stop(); // a kill: no more acks, no more heartbeats
    assert.ok(await until(async () => { const m = await w.map(); return m.workers.w1 && m.workers.w1.state === 'fenced'; }, 4000), 'the conductor fenced w1');
    const after = await w.owners();
    for (const sid of Object.keys(before)) if (before[sid] === 'w1') assert.equal(after[sid], lists[sid][0], 'shard ' + sid + ' went to the first live entry of its list (the spare)');
    assert.ok(Object.keys(before).some(s => before[s] === 'w1'));
    assert.ok(await until(async () => (await w.map()).workers.w4.state === 'live', 3000), 'the spare that took shards is promoted');
    assert.ok((await w.map()).version > v0);
    const m = await w.map();
    for (const [sid, l] of Object.entries(m.takeover)) { assert.ok(!l.includes('w1'), 'no list names the dead worker'); assert.ok(!l.includes(m.shards[sid].owner)); }
  } finally { await w.done(); }
});

test('(c2) no spare: a dead worker\'s shards spread over the survivors', async t => {
  const w = await world(); if (!w) return skip(t);
  try {
    for (const id of ids(1, 2, 3)) w.worker(id);
    const c = w.coordinator({ id: 'c1' }); await c.start(); assert.ok(await w.hasMap());
    const before = await w.owners();
    const cd = w.conductor({ id: 'cd1' }); await cd.start();
    assert.ok(await until(() => cd.lastGoodTick() >= 3, 3000));
    w.workers.w2.stop();
    assert.ok(await until(async () => (await w.map()).workers.w2.state === 'fenced', 4000));
    const after = await w.owners(), moved = Object.keys(before).filter(s => before[s] === 'w2');
    assert.equal(moved.length, 2);
    assert.deepEqual(moved.map(s => after[s]).sort(), ['w1', 'w3'], 'one shard each, not both on one survivor');
  } finally { await w.done(); }
});

test('(d) all-dead list: the conductor marks orphaned, the coordinator places it on a live worker; none live -> unplaceable, then placed when one appears', async t => {
  const w = await world({ 'placement.minWorkers': 4, 'placement.takeoverListLength': 1 }); if (!w) return skip(t);
  try {
    for (const id of ids(1, 2, 3, 4)) w.worker(id);
    const events = [];
    const c = w.coordinator({ id: 'c1', onEvent: (type, d) => events.push([type, d]) }); await c.start(); assert.ok(await w.hasMap());
    const m0 = await w.map(), owned = x => Object.keys(m0.shards).filter(s => m0.shards[s].owner === x);
    const targets = new Set(owned('w1').map(s => m0.takeover[s][0]));
    assert.ok(targets.size >= 1 && !targets.has('w1'));
    const cd = w.conductor({ id: 'cd1' }); await cd.start();
    assert.ok(await until(() => cd.lastGoodTick() >= 3, 3000));
    const killed = ['w1', ...targets]; for (const k of killed) w.workers[k].stop();
    const survivor = ids(1, 2, 3, 4).filter(x => !killed.includes(x));
    assert.ok(survivor.length >= 1, 'a survivor exists: ' + survivor);
    assert.ok(await until(() => c.metrics().orphansPlaced >= 1, 5000), 'the coordinator placed orphaned shards');
    assert.ok(await until(async () => { const m = await w.map(); return Object.values(m.shards).every(s => !s.orphaned && survivor.includes(s.owner)); }, 5000), 'every shard ends on a live worker');
    const m1 = await w.map();
    for (const sid of owned('w1')) assert.ok(m1.shards[sid].prevOwner === 'w1' && m1.shards[sid].handedAt >= 0);
    // now kill every survivor: nothing live -> unplaceable
    for (const s of survivor) w.workers[s].stop();
    assert.ok(await until(() => c.status().unplaceable.length > 0, 5000), 'unplaceable is reported: ' + JSON.stringify(c.status()));
    assert.ok(events.some(e => e[0] === 'unplaceable'));
    const shardsLeft = c.status().unplaceable.length;
    w.worker('w9');
    assert.ok(await until(async () => { const m = await w.map(); return Object.values(m.shards).every(s => !s.orphaned && s.owner === 'w9'); }, 5000), 'a new live worker takes them: ' + shardsLeft);
    assert.equal(c.status().unplaceable.length, 0);
  } finally { await w.done(); }
});

test('(e) two coordinator copies: one writes; kill the active, the other promotes within the lease, the epoch rises, an old-epoch write is refused', async t => {
  const w = await world(); if (!w) return skip(t);
  try {
    for (const id of ids(1, 2, 3)) w.worker(id);
    const a = w.coordinator({ id: 'ca' }); await a.start();
    const b = w.coordinator({ id: 'cb' }); await b.start();
    assert.ok(await w.hasMap());
    assert.ok(a.isActive() && !b.isActive()); assert.equal(a.epoch(), 1);
    await wait(200);
    assert.equal(b.metrics().writes, 0, 'the passive copy writes nothing'); assert.ok(a.metrics().writes >= 1);
    assert.equal((await w.map()).coordEpoch, 1);
    const stale = await w.maps.getShardMap(), v1 = stale.map.version;
    const t0 = Date.now(); await a.stop(); // a crash: the lease is left as it is
    assert.ok(await until(() => b.isActive(), 2000), 'B promoted');
    assert.ok(Date.now() - t0 < BASE['coordinator.leaseMs'] + 400, 'within about the lease time: ' + (Date.now() - t0));
    assert.equal(b.epoch(), 2);
    assert.ok(await until(async () => (await w.map()).coordEpoch === 2, 2000), 'the fence write stamped epoch 2');
    assert.ok(await until(async () => (await w.maps.getSlotMap()).map.coordEpoch === 2, 2000), 'and the slot map');
    const cur = await w.maps.getShardMap();
    assert.ok(cur.map.version > v1, 'the fence write is one version');
    // a deposed copy writes with its old epoch: refused by the epoch even though it holds the newest revision
    await assert.rejects(() => w.maps.setShardMap(cur.map, { expectRevision: cur.revision, epoch: 1 }), e => e.code === 'STALE_EPOCH');
    const slotsNow = await w.maps.getSlotMap();
    await assert.rejects(() => w.maps.setSlotMap(slotsNow.map, { expectRevision: slotsNow.revision, epoch: 1 }), e => e.code === 'STALE_EPOCH');
    assert.equal((await w.maps.getShardMap()).map.version, cur.map.version, 'refused write changed nothing');
    // the stopped copy cannot place anything either
    await assert.rejects(() => a.moveSlot(0, 'w2'), e => e.code === 'NOT_ACTIVE');
    // a write without an epoch (the conductor) and with a higher one still work
    const w2 = await w.maps.setShardMap(cur.map, { expectRevision: cur.revision }); assert.equal(w2.map.coordEpoch, 2);
    const w3 = await w.maps.setShardMap(w2.map, { expectRevision: w2.revision, epoch: 3 }); assert.equal(w3.map.coordEpoch, 3);
    // B moves things normally
    assert.ok(await until(() => b.isActive(), 1000));
  } finally { await w.done(); }
});

test('(e2) a copy that lost the lease while it slept steps down and its write is refused', async t => {
  const w = await world({ 'coordinator.leaseMs': 300, 'coordinator.renewMs': 40 }); if (!w) return skip(t);
  try {
    for (const id of ids(1, 2, 3)) w.worker(id);
    let release = null; const gate = new Promise(r => { release = r; });
    let armed = false;
    const a = w.coordinator({ id: 'ca', hooks: { beforeMapWrite: async () => { if (armed) { armed = false; await gate; } } } }); await a.start();
    assert.ok(await w.hasMap());
    const b = w.coordinator({ id: 'cb' }); await b.start();
    await wait(100);
    armed = true;
    const pending = a.moveSlot(0, 'w2').then(r => ({ r }), e => ({ e })); // A reads the map, then sleeps right before its write
    await wait(80);
    assert.ok(armed === false, 'A reached its write and sleeps there');
    // A's lease renewals keep running, so make it look dead: stop its renewals the way a frozen process would (it just cannot renew)
    // by letting B take the lease with a higher epoch directly in the lease bucket
    const lk = await w.bus.kv('coordinator', { bindOnly: true }), rec = await lk.get('lease');
    await lk.update('lease', { holder: 'cb', epoch: rec.value.epoch + 1, renewedAt: Date.now() }, rec.revision);
    await wait(150); // A's next renewal is refused (stale revision): A steps down
    release();
    const out = await pending;
    assert.ok(out.e, 'A\'s move did not go through: ' + JSON.stringify(out));
    assert.ok(['NOT_ACTIVE', 'DEPOSED', 'CAS_EXHAUSTED'].includes(out.e.code), out.e.code);
    assert.ok(!a.isActive());
  } finally { await w.done(); }
});

test('(f) drain moves shards off before the worker leaves; planned moves carry fromTick >= tick + leadTicks; mapVersion +1 per move', async t => {
  const w = await world({ 'placement.leadTicks': 5 }); if (!w) return skip(t);
  try {
    for (const id of ids(1, 2, 3)) w.worker(id);
    const c = w.coordinator({ id: 'c1' }); await c.start(); assert.ok(await w.hasMap());
    const cd = w.conductor({ id: 'cd1' }); await cd.start();
    assert.ok(await until(() => cd.lastGoodTick() >= 10, 3000));
    // one slot
    let v = (await w.map()).version, now = c.currentTick();
    const r = await c.moveSlot(0, 'w3');
    assert.equal(r.moved, true); assert.equal(r.mapVersion, v + 1, 'one version for one slot move'); assert.ok(r.fromTick >= now + 5, r.fromTick + ' vs ' + now);
    const sl = (await w.maps.getSlotMap()).map, m1 = await w.map();
    assert.equal(sl.moved[0].shard, r.toShard); assert.equal(m1.shards[r.toShard].owner, 'w3');
    assert.equal(m1.slotMapRev, sl.revision, 'the shard map version names the slot revision'); assert.equal(m1.fromTick, r.fromTick);
    assert.equal((await c.moveSlot(0, 'w3')).reason, 'ALREADY');
    assert.equal((await c.moveSlot(0, 'nobody')).reason, 'NOT_ELIGIBLE');
    // drain
    const owned = Object.keys(m1.shards).filter(s => m1.shards[s].owner === 'w1');
    assert.ok(owned.length >= 1);
    v = m1.version; now = c.currentTick();
    const d = await c.drain('w1');
    assert.deepEqual(d.moved.sort(), owned.map(Number).sort()); assert.equal(d.versions.length, 1, 'one batch, one version'); assert.equal(d.versions[0], v + 1);
    assert.ok(d.fromTicks[0] >= now + 5);
    const m2 = await w.map();
    assert.equal(m2.workers.w1.state, 'draining');
    assert.ok(!Object.values(m2.shards).some(s => s.owner === 'w1'), 'w1 holds nothing');
    for (const s of owned) assert.equal(m2.shards[s].prevOwner, 'w1');
    for (const l of Object.values(m2.takeover)) assert.ok(!l.includes('w1'), 'a draining worker is nobody\'s target');
    // it leaves; nothing moves, nothing orphaned
    const vLeave = m2.version; w.workers.w1.stop();
    assert.ok(await until(async () => (await w.map()).workers.w1.state === 'fenced', 4000));
    const m3 = await w.map();
    assert.ok(!Object.values(m3.shards).some(s => s.orphaned)); for (const s of owned) assert.equal(m3.shards[s].owner, m2.shards[s].owner);
    assert.ok(m3.version >= vLeave);
  } finally { await w.done(); }
});

test('(f2) a drain is cut into batches of at most placement.maxSlotsPerMove slots, one version and one tick apart each', async t => {
  const w = await world({ 'placement.maxSlotsPerMove': 2, 'shards.count': 6, 'slots.count': 12, 'placement.minWorkers': 2 }); if (!w) return skip(t);
  try {
    for (const id of ids(1, 2)) w.worker(id);
    const c = w.coordinator({ id: 'c1' }); await c.start(); assert.ok(await w.hasMap());
    const v = (await w.map()).version;
    const d = await c.drain('w1');
    assert.equal(d.moved.length, 3); assert.equal(d.versions.length, 3, 'two slots per shard, cap 2: one shard per batch');
    assert.deepEqual(d.versions, [v + 1, v + 2, v + 3]); assert.ok(d.fromTicks[1] > d.fromTicks[0] && d.fromTicks[2] > d.fromTicks[1], JSON.stringify(d.fromTicks));
  } finally { await w.done(); }
});

test('(g) move-back only after BOTH moveBack.minTicks and moveBack.minMs, and only when the first worker is live again', async t => {
  const w = await world({ 'moveBack.minTicks': 60, 'moveBack.minMs': 2000, 'moveBack.auto': 0 }); if (!w) return skip(t);
  try {
    for (const id of ids(1, 2, 3)) w.worker(id);
    const c = w.coordinator({ id: 'c1' }); await c.start(); assert.ok(await w.hasMap());
    const before = await w.owners(), mine = Object.keys(before).filter(s => before[s] === 'w1');
    const cd = w.conductor({ id: 'cd1' }); await cd.start();
    assert.ok(await until(() => cd.lastGoodTick() >= 3, 3000));
    w.workers.w1.stop();
    assert.ok(await until(async () => (await w.map()).workers.w1.state === 'fenced', 4000));
    const t0 = Date.now(), sid = mine[0];
    assert.ok(await until(() => c.status().displaced.includes(sid), 2000), 'the takeover is remembered');
    assert.equal((await c.moveBack(sid)).reason, 'FIRST_WORKER_NOT_LIVE', 'w1 is still gone');
    const w1 = w.worker('w1', { beat: { everyMs: BEAT, state: 'warming' } }); // it comes back and registers
    assert.ok(await until(async () => (await w.map()).workers.w1.state === 'warming', 3000));
    w1.setState('live');
    assert.ok(await until(async () => (await w.map()).workers.w1.state === 'live', 3000));
    assert.equal((await c.moveBack(sid)).reason, 'TOO_EARLY_TICKS');
    const landed = (await w.map()).shards[sid].handedAt;
    assert.ok(await until(() => c.currentTick() - landed >= 60, 3000));
    assert.ok(Date.now() - t0 < 2000, 'still inside the minimum time: ' + (Date.now() - t0));
    assert.equal((await c.moveBack(sid)).reason, 'TOO_EARLY_MS', 'ticks passed, time did not');
    await wait(Math.max(0, 2100 - (Date.now() - t0)));
    const v = (await w.map()).version, now = c.currentTick();
    const r = await c.moveBack(sid);
    assert.equal(r.moved, true, JSON.stringify(r)); assert.equal(r.to, 'w1'); assert.equal(r.mapVersion, v + 1); assert.ok(r.fromTick >= now + 2);
    assert.equal((await w.map()).shards[sid].owner, 'w1');
    assert.equal((await c.moveBack(sid)).reason, 'NOT_DISPLACED');
  } finally { await w.done(); }
});

test('(g2) automatic move-back after both minimums; a promoted spare keeps what it took', async t => {
  const w = await world({ 'moveBack.minTicks': 20, 'moveBack.minMs': 400, 'moveBack.auto': 1 }); if (!w) return skip(t);
  try {
    for (const id of ids(1, 2, 3)) w.worker(id);
    const c = w.coordinator({ id: 'c1' }); await c.start(); assert.ok(await w.hasMap());
    const before = await w.owners();
    const cd = w.conductor({ id: 'cd1' }); await cd.start();
    assert.ok(await until(() => cd.lastGoodTick() >= 3, 3000));
    w.workers.w1.stop();
    assert.ok(await until(async () => (await w.map()).workers.w1.state === 'fenced', 4000));
    const w1 = w.worker('w1', { beat: { everyMs: BEAT, state: 'warming' } }); await wait(150); w1.setState('live');
    assert.ok(await until(async () => { const o = await w.owners(); return Object.keys(before).filter(s => before[s] === 'w1').every(s => o[s] === 'w1'); }, 5000), 'w1 got its shards back');
    assert.ok(c.metrics().moveBacks >= 1);
  } finally { await w.done(); }
  const w2 = await world({ 'moveBack.minTicks': 20, 'moveBack.minMs': 300, 'moveBack.auto': 1, 'spares.count': 1, 'placement.minWorkers': 4 }); if (!w2) return;
  try {
    for (const id of ids(1, 2, 3, 4)) w2.worker(id);
    const c = w2.coordinator({ id: 'c1' }); await c.start(); assert.ok(await w2.hasMap());
    const cd = w2.conductor({ id: 'cd1' }); await cd.start();
    assert.ok(await until(() => cd.lastGoodTick() >= 3, 3000));
    w2.workers.w1.stop();
    assert.ok(await until(async () => (await w2.map()).workers.w1.state === 'fenced', 4000));
    const w1 = w2.worker('w1', { beat: { everyMs: BEAT, state: 'warming' } }); await wait(150); w1.setState('live');
    await wait(1200);
    const o = await w2.owners();
    assert.ok(Object.values(o).includes('w4') && !Object.values(o).includes('w1'), 'the promoted spare w4 keeps the shards: ' + JSON.stringify(o));
    assert.equal(c.metrics().moveBacks, 0);
  } finally { await w2.done(); }
});

test('(g3) balance by measured slot time: heavy worker for the whole window, one slot moves to the lightest; no reports, nothing moves', async t => {
  const w = await world({ 'balance.windowTicks': 0, 'balance.enabled': 0 }); if (!w) return skip(t);
  try {
    for (const id of ids(1, 2, 3)) w.worker(id);
    const c = w.coordinator({ id: 'c1' }); await c.start(); assert.ok(await w.hasMap());
    assert.equal((await c.balance()).reason, 'NO_LOAD');
    w.workers.w1.report({ total: 9, slots: { 0: 4, 1: 3, 6: 2 } }); w.workers.w2.report({ total: 1, slots: {} }); w.workers.w3.report({ total: 1, slots: {} });
    await wait(100);
    const v = (await w.map()).version;
    const r = await c.balance();
    assert.equal(r.moved, true, JSON.stringify(r)); assert.equal(r.slot, 0); assert.equal(r.toWorker, 'w3'); assert.equal(r.mapVersion, v + 1);
    assert.ok(c.metrics().balanceMoves === 1);
    w.workers.w1.report({ total: 3, slots: { 1: 3 } }); await wait(80);
    assert.equal((await c.balance()).reason, 'NOT_HEAVY');
  } finally { await w.done(); }
});

test('(h) service copies: kept at `copies` over hosts, restarted when one stops, restart rate limited, maxCopies respected', async t => {
  const w = await world({ 'placement.validator.copies': 2, 'placement.validator.hosts': 'h1, h2', 'placement.validator.cores': 3, 'placement.restartMaxPerMin': 2, 'placement.maxCopies': 3 }); if (!w) return skip(t);
  try {
    const L = fakeLauncher(w.bus); w.launchers.push(L);
    const c = w.coordinator({ id: 'c1', launcher: L }); await c.start();
    const live = () => c.status().copies.filter(x => x.state === 'live');
    assert.ok(await until(() => live().length === 2, 5000), 'two live copies: ' + JSON.stringify(c.status().copies));
    assert.deepEqual(L.hosts.slice().sort(), ['h1', 'h2'], 'spread over the hosts'); assert.equal(L.lastCores, 3);
    await wait(300); assert.equal(L.log.filter(x => x.startsWith('start:')).length, 2, 'steady state starts nothing');
    // restart 1 and 2 are allowed
    for (let i = 1; i <= 2; i++) {
      const victim = L.liveIds()[0]; L.kill(victim); await wait(600);
      assert.equal(L.log.filter(x => x.startsWith('start:')).length, 2 + i - 1, 'silence alone restarts nothing');
      L.flag(victim);
      assert.ok(await until(() => L.log.filter(x => x.startsWith('start:')).length === 2 + i && live().length === 2, 5000), 'restart ' + i + ': ' + JSON.stringify(L.log));
    }
    // the third inside the window is held back
    L.flag((() => { const v = L.liveIds()[0]; L.kill(v); return v; })());
    assert.ok(await until(() => c.metrics().restartsBlocked >= 1, 5000), 'restart limit reached');
    await wait(500);
    assert.equal(L.log.filter(x => x.startsWith('start:')).length, 4, 'no start beyond the limit: ' + JSON.stringify(L.log));
    assert.equal(live().length, 1); assert.equal(c.metrics().restarts, 2);
  } finally { await w.done(); }
  const w2 = await world({ 'placement.validator.copies': 6, 'placement.maxCopies': 3 }); if (!w2) return;
  try {
    const L = fakeLauncher(w2.bus); w2.launchers.push(L);
    const c = w2.coordinator({ id: 'c1', launcher: L }); await c.start();
    assert.ok(await until(() => c.status().copies.filter(x => x.state === 'live').length === 3, 5000));
    await wait(400); assert.equal(L.log.filter(x => x.startsWith('start:')).length, 3, 'never more than placement.maxCopies');
  } finally { await w2.done(); }
});

test('(h2) upgrade replaces the copies one at a time, each new copy live before the old one stops', async t => {
  const w = await world({ 'placement.validator.copies': 2, 'placement.maxCopies': 4 }); if (!w) return skip(t);
  try {
    const L = fakeLauncher(w.bus, { liveDelayMs: 120 }); w.launchers.push(L);
    const c = w.coordinator({ id: 'c1', launcher: L }); await c.start();
    assert.ok(await until(() => c.status().copies.filter(x => x.state === 'live').length === 2, 5000));
    const olds = L.liveIds(), mark = L.log.length;
    const r = await c.upgrade('validator');
    assert.equal(r.replaced.length, 2); assert.deepEqual(r.replaced.map(x => x.old).sort(), olds.slice().sort());
    const ev = L.log.slice(mark);
    // per pair: start(new) < live(new) < stop(old); and the second pair starts after the first old one stopped (one at a time)
    const at = s => ev.indexOf(s);
    for (const p of r.replaced) { assert.ok(at('start:' + p.new) >= 0 && at('start:' + p.new) < at('live:' + p.new) && at('live:' + p.new) < at('stop:' + p.old), JSON.stringify(ev)); }
    assert.ok(at('stop:' + r.replaced[0].old) < at('start:' + r.replaced[1].new), 'the next copy waits for the previous replacement: ' + JSON.stringify(ev));
    assert.ok(L.maxRunning <= 3, 'at most copies + 1 running: ' + L.maxRunning);
    assert.deepEqual(L.liveIds().sort(), r.replaced.map(x => x.new).sort());
    await wait(400); assert.equal(c.status().copies.filter(x => x.state === 'live').length, 2); assert.equal(L.log.filter(x => x.startsWith('start:')).length, 4, 'nothing extra started afterwards');
    await assert.rejects(() => c.upgrade('nonsense'), e => e.code === 'UNKNOWN_SERVICE');
  } finally { await w.done(); }
});

test('(h3) a copy that never reports live fails the upgrade and the old copies keep running', async t => {
  const w = await world({ 'placement.validator.copies': 1, 'placement.upgradeTimeoutMs': 300 }); if (!w) return skip(t);
  try {
    const L = fakeLauncher(w.bus); w.launchers.push(L);
    const c = w.coordinator({ id: 'c1', launcher: L }); await c.start();
    assert.ok(await until(() => c.status().copies.filter(x => x.state === 'live').length === 1, 5000));
    const old = L.liveIds()[0]; L.liveDelayMs = 100000; // new copies never go live
    await assert.rejects(() => c.upgrade('validator'), e => e.code === 'UPGRADE_TIMEOUT');
    assert.deepEqual(L.liveIds(), [old], 'the old copy still runs, the new one was stopped');
  } finally { await w.done(); }
});

// ---------------------------------------------------------------------------------------------------------------------------------
test('(i) desiredSpares: spares.count plus one per warned worker, never above spares.max', () => {
  const o = { count: 1, max: 3, perWarning: 1 };
  assert.equal(desiredSpares([], o), 1); assert.equal(desiredSpares(['w1'], o), 2); assert.equal(desiredSpares(['w1', 'w2'], o), 3);
  assert.equal(desiredSpares(['w1', 'w2', 'w3', 'w4'], o), 3, 'capped by spares.max');
  assert.equal(desiredSpares(['w1', 'w1'], o), 2, 'the same worker twice counts once');
  assert.equal(desiredSpares(2, o), 3, 'a plain number of warnings');
  assert.equal(desiredSpares([], { count: 0, max: 3, perWarning: 1 }), 0);
  assert.equal(desiredSpares(['w1'], { count: 0, max: 3, perWarning: 1 }), 1);
  assert.equal(desiredSpares(['w1'], { count: 5, max: 3, perWarning: 1 }), 3, 'count above max is cut to max');
  assert.equal(desiredSpares(['w1', 'w2'], { count: 1, max: 5, perWarning: 2 }), 5);
  assert.equal(desiredSpares(['w1'], { count: 1, max: 0, perWarning: 1 }), 0);
  assert.equal(desiredSpares([]), 1, 'defaults come from the settings: spares.count 1'); assert.equal(desiredSpares(['a']), 2);
});

test('(i2) a worker warning raises the number of spares the coordinator keeps', async t => {
  const w = await world({ 'spares.count': 1, 'spares.max': 2, 'placement.minWorkers': 4 }); if (!w) return skip(t);
  try {
    for (const id of ids(1, 2, 3, 4)) w.worker(id);
    const c = w.coordinator({ id: 'c1' }); await c.start(); assert.ok(await w.hasMap());
    const count = async () => { const m = await w.map(); return Object.values(m.workers).filter(x => x.state === 'spare').length; };
    assert.equal(await count(), 1);
    // all four hold shards after a spare is promoted; here w4 is shardless, w3 owns shards, so a second spare needs a shardless worker: none -> stays 1
    c.setWarnings(['w1']); await wait(200); assert.equal(await count(), 1, 'no shardless worker free for a second spare');
    assert.equal(c.desiredSpares(), 2);
  } finally { await w.done(); }
});

test('(j) static check: coordinator.js imports no game code (only spine/maps.js and the settings defaults)', () => {
  const src = fs.readFileSync(path.join(__dirname, 'coordinator.js'), 'utf8');
  const reqs = Array.from(src.matchAll(/require\(\s*['"]([^'"]+)['"]\s*\)/g)).map(m => m[1]);
  assert.deepEqual(reqs.sort(), ['../shared/setting-defaults.js', './maps.js']);
  assert.ok(!/\bimport\s.+from\b/.test(src));
  for (const banned of ['02-combat', 'circular', 'sim.js', 'nats', 'conductor']) assert.ok(!reqs.some(r => r.includes(banned)), banned);
});

test('(k) a copy that reports itself stopped is replaced; silence is never judged (no stop, no restart)', async t => {
  const w = await world({ 'placement.validator.copies': 1 }); if (!w) return skip(t);
  try {
    const L = fakeLauncher(w.bus); w.launchers.push(L);
    const c = w.coordinator({ id: 'c1', launcher: L }); await c.start();
    assert.ok(await until(() => c.status().copies.filter(x => x.state === 'live').length === 1, 5000));
    const first = L.liveIds()[0];
    L.kill(first); await wait(1200); // far beyond any old stale limit: still counted, nothing stopped, nothing started
    assert.equal(L.log.filter(x => x.startsWith('start:')).length, 1); assert.ok(!L.log.includes('stop:' + first));
    // the copy now reports itself draining on its own subject
    w.bus.publish(SERVICE_SUBJECT + '.validator.' + first, w.bus.envelope({ id: 'self' + Math.random(), source: first, body: { service: 'validator', copyId: first, host: 'local', state: 'draining' } }));
    assert.ok(await until(() => L.log.filter(x => x.startsWith('start:')).length === 2, 5000), 'self-reported draining: replaced');
  } finally { await w.done(); }
});

test('(l) stop() during a promotion in flight leaves a stopped copy, never an active one renewing the lease', async t => {
  const w = await world(); if (!w) return skip(t);
  try {
    let release; const gate = new Promise(r => { release = r; });
    const slowBus = Object.create(w.bus);
    slowBus.kv = async (...a) => { const h = await w.bus.kv(...a); return a[0] === 'coordinator' ? Object.assign({}, h, { create: async (...x) => { await gate; return h.create(...x); } }) : h; };
    const c = createCoordinator({ bus: slowBus, id: 'slow' }); w.coordinators.push(c);
    const starting = c.start(); await wait(100);       // blocked inside the lease create: a promotion in flight
    await c.stop(); release(); await starting;
    assert.equal(c.status().mode, 'stopped'); assert.equal(c.isActive(), false); assert.equal(c.metrics().promotions, 0);
    const lk = await w.bus.kv('coordinator', { bindOnly: true }), r1 = await lk.get('lease');
    await wait(4 * BASE['coordinator.renewMs']);
    const r2 = await lk.get('lease');
    assert.equal(r2.revision, r1.revision, 'nobody renews the lease');
    // a normal second copy next to a running one stays passive
    const a = w.coordinator({ id: 'ca' }); await a.start();
    const b = createCoordinator({ bus: slowBus, id: 'cb' }); w.coordinators.push(b);
    await b.start(); assert.equal(b.isActive(), false);
  } finally { await w.done(); }
});
