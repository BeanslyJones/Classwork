'use strict';
// Build 78: the connection gateway (spine/gateway.js, spine/memory-transport.js). Run from this folder:  node gateway.test.js
// Needs a NATS server with JetStream at 127.0.0.1:4222; the NATS tests SKIP with a message when none answers. The static test (i) always
// runs. Every test has its own prefix and deletes the streams and buckets it made. Slices are fake: a small helper publishes them.
// Settings are small: 12 slots in 6 shards, 10 ms ticks, 50 frames per second.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { createGateway, sliceSubject } = require('./gateway.js');
const { subjectOf, splitSlice } = require('./slices.js');
const { createMemoryTransport } = require('./memory-transport.js');
const { createMaps } = require('./maps.js');
const I = require('./inputs.js');
const { ensureAll, deleteAll } = require('./streams.js');
const { setup, wait, until } = require('./testkit.js');

const BASE = { 'slices.layout': 'worker', 'streams.storage': 'memory', 'tick.ms': 10, 'shards.count': 6, 'slots.count': 12, 'gateway.frameHz': 50, 'gateway.loadReportMs': 100,
  'validator.ackWaitMs': 500, 'validator.nakDelayMs': 100 };
const skip = t => t.skip('no NATS with JetStream at 127.0.0.1:4222');
const accounts = { verify: async token => (typeof token === 'string' && !token.startsWith('bad') ? { player: token } : null) };

async function world(over) {
  const k = await setup({ settings: Object.assign({}, BASE, over) });
  if (!k) return null;
  await ensureAll(k.bus); await I.ensureIngressStreams(k.bus);
  const maps = createMaps({ bus: k.bus });
  await maps.initMaps(['w1', 'w2']); // shard i -> w1 for even i, w2 for odd i
  const w = { k, bus: k.bus, maps, gateways: [], validators: [] };
  w.gateway = o => {
    const transport = createMemoryTransport();
    const gw = createGateway(Object.assign({ bus: k.bus, id: 'gw' + (w.gateways.length + 1), transport, accounts }, o));
    gw.transport = transport; w.gateways.push(gw); return gw;
  };
  w.validator = o => { const v = I.createValidator(Object.assign({ bus: k.bus, owns: async () => true }, o)); w.validators.push(v); return v; };
  // a player whose slot lives in `shard`; n picks the n-th such player
  w.playerIn = (shard, n, tag) => { let found = 0; for (let i = 0; i < 1000; i++) { const p = (tag || 'p') + i; if (maps.shardOf(maps.slotOf(p)) === shard && found++ === (n || 0)) return p; } throw new Error('no player'); };
  w.slice = (worker, tick, shards, mapVersion) => k.bus.publish(sliceSubject(worker), k.bus.envelope({ id: 'sl.' + worker + '.' + tick + '.' + Math.random(), source: 'worker#' + worker, tick, body: { worker, mapVersion: mapVersion || 0, shards } }));
  w.part = (kind, shard, worker, tick, mapVersion, items, source = 'worker#' + worker) => {
    const id = `${kind}.${shard}.${tick}.${worker}.${mapVersion}`;
    k.bus.publish(subjectOf(kind, shard), k.bus.envelope({ id, source, tick, body: { worker, tick, mapVersion, shard, items } }));
  };
  w.shardSlice = (shard, worker, tick, mapVersion, ships, kinds = ['loc', 'state']) => {
    const parts = splitSlice({ slots: {}, shards: { [shard]: { ships } }, events: [], projectiles: [] }, () => shard);
    for (const kind of kinds) w.part(kind, shard, worker, tick, mapVersion, parts[kind][shard]);
  };
  w.tick = tick => k.bus.publish('combat.sync.tick', k.bus.envelope({ id: 'tk.' + tick, source: 'conductor#1', tick, body: { tick } }));
  w.messages = async (stream, filter, n) => {
    const c = await k.bus.consumer(stream, { durable: 'probe' + Math.random().toString(36).slice(2, 8), filter, ack: 'none' });
    try { return await c.fetch(n || 1000, 1000); } finally { await c.delete().catch(() => {}); }
  };
  w.done = async () => {
    for (const g of w.gateways) await g.stop().catch(() => {});
    for (const v of w.validators) await v.stop().catch(() => {});
    await deleteAll(k.bus); await I.deleteIngressStreams(k.bus); await k.close();
  };
  return w;
}
const frames = c => c.received.filter(x => x.type === 'frame');
const welcomed = c => until(() => c.received.some(x => x.type === 'welcome') || c.closed, 3000);
// connect and wait for the welcome (or the refusal)
async function join(gw, token) { const c = gw.transport.connect({ token }); await welcomed(c); return c; }
// step one frame by hand (gateways in these tests run with manualFrames) and wait until the client has it
async function step(gw, c) { const n = frames(c).length; gw.frameNow(); assert.ok(await until(() => frames(c).length > n, 2000), 'a frame arrived'); return frames(c).at(-1); }
const reached = (gw, tick) => until(() => gw.clock() >= tick, 3000);
const ship = (id, slot, extra) => Object.assign({ id, slot }, extra);

test('(a) a client connects, authenticates, sends an input: a raw input, then (validator) the inputs store at <slot>.<ship>', async t => {
  const w = await world(); if (!w) return skip(t);
  try {
    const gw = w.gateway({ manualFrames: true }); await gw.start();
    const bad = await join(gw, 'bad-token');
    assert.deepEqual(bad.received.map(x => x.type + ':' + x.reason), ['refused:auth']); assert.ok(bad.closed, 'a failed login is closed');
    const alice = await join(gw, 'alice');
    assert.equal(alice.received[0].type, 'welcome'); assert.equal(alice.received[0].player, 'alice');
    const slot = w.maps.slotOf('alice'); assert.equal(alice.received[0].slot, slot);
    alice.send({ type: 'input', ship: 's1', kind: 'controls', payload: { steer: 0.25, throttle: 1 } });
    alice.send({ type: 'input', ship: 's1', kind: 'controls', payload: { steer: -0.5, throttle: 0 } });
    assert.ok(await until(async () => (await w.bus.streamInfo('raw_inputs')).state.messages === 2, 3000), 'both are raw inputs in the stream');
    const raw = await w.messages('raw_inputs');
    assert.deepEqual(raw.map(x => x.env.body.player), ['alice', 'alice']); assert.ok(raw[1].env.body.clientSeq > raw[0].env.body.clientSeq, 'clientSeq rises');
    assert.equal(raw[0].env.slot, slot); assert.equal(raw[0].env.ship, 's1');
    // a message that is not an input is not forwarded; an input without a kind is answered with an error and never reaches the stream
    alice.send({ type: 'hello' }); alice.send({ type: 'input', ship: 's1' });
    assert.ok(await until(() => alice.received.some(x => x.type === 'error'), 2000));
    assert.equal((await w.bus.streamInfo('raw_inputs')).state.messages, 2);
    // with a validator running, the latest input lands at <slot>.<ship>
    const v = w.validator(); await v.start();
    const kv = await I.openInputsStore(w.bus);
    assert.ok(await until(async () => { const r = await I.readInput(kv, slot, 's1'); return r && r.value.controls.throttle === 0; }, 4000), 'latest input is in the store');
    assert.deepEqual(await kv.keys(), [slot + '.s1']); assert.equal((await I.readInput(kv, slot, 's1')).value.player, 'alice');
    // a client that reconnects keeps a rising clientSeq (it starts from the clock, never from 1 again)
    const before = raw[1].env.body.clientSeq; alice.close();
    assert.ok(await until(() => gw.clients().length === 0, 2000));
    const again = await join(gw, 'alice'); again.send({ type: 'input', ship: 's1', kind: 'controls', payload: { steer: 1 } });
    assert.ok(await until(() => v.metrics().accepted === 3, 4000));
    assert.ok((await I.readInput(kv, slot, 's1')).value.seq > before);
    assert.equal(gw.metrics().refusedAuth, 1);
  } finally { await w.done(); }
});

test('(b) a copy full at maxPlayersPerCopy refuses the next connect with a reason and publishes its load', async t => {
  const w = await world({ 'gateway.maxPlayersPerCopy': 3 }); if (!w) return skip(t);
  try {
    const loads = []; w.bus.subscribe('gateway.load.>', env => loads.push(env.body));
    const gw = w.gateway({ manualFrames: true }); await gw.start();
    const first = []; for (const p of ['a', 'b', 'c']) first.push(await join(gw, p));
    assert.ok(first.every(c => c.received[0].type === 'welcome'));
    const over = await join(gw, 'd');
    assert.deepEqual(over.received.map(x => x.type + ':' + x.reason), ['refused:full']); assert.ok(over.closed); assert.equal(over.closeReason, 'full');
    assert.equal(gw.metrics().clients, 3); assert.equal(gw.metrics().refusedFull, 1);
    assert.ok(await until(() => loads.some(l => l.full && l.clients === 3 && l.capacity === 3 && l.copyId === 'gw1'), 3000), 'gateway.load says: full');
    // the periodic report keeps coming; a free place makes the copy take clients again
    first[0].close(); assert.ok(await until(() => gw.metrics().clients === 2, 2000));
    const next = await join(gw, 'e'); assert.equal(next.received[0].type, 'welcome');
    assert.ok(await until(() => { const l = loads.at(-1); return l && l.clients === 3; }, 3000));
    // the same player again replaces the old connection and does not use a second place (with a free place to connect on)
    first[2].close(); assert.ok(await until(() => gw.metrics().clients === 2, 2000));
    const dup = await join(gw, 'b'); assert.equal(dup.received[0].type, 'welcome');
    assert.ok(await until(() => first[1].closed, 2000)); assert.equal(first[1].closeReason, 'replaced'); assert.equal(gw.metrics().clients, 2);
  } finally { await w.done(); }
});

test('(c) 600 simulated clients over 2 copies of 300: every client connected exactly once, none lost, the 601st refused', async t => {
  const w = await world({ 'gateway.maxPlayersPerCopy': 300 }); if (!w) return skip(t);
  try {
    const copies = [w.gateway({ manualFrames: true }), w.gateway({ manualFrames: true })];
    for (const c of copies) await c.start();
    // the "router" (a load balancer in real life): first copy with room, a refusal moves the client to the next copy
    const connect = async token => {
      for (const gw of copies) { const c = await join(gw, token); if (c.received[0].type === 'welcome') return { c, gw }; }
      return { c: null };
    };
    const all = []; for (let i = 0; i < 600; i++) all.push(await connect('bot' + i));
    assert.ok(all.every(x => x.c), 'nobody was left out');
    assert.equal(copies[0].clients().length, 300); assert.equal(copies[1].clients().length, 300);
    const seen = new Set([...copies[0].clients(), ...copies[1].clients()]);
    assert.equal(seen.size, 600, 'every player is on exactly one copy');
    for (const x of all) assert.equal(x.c.received.filter(m => m.type === 'welcome').length, 1);
    const last = await connect('one-too-many'); assert.equal(last.c, null, 'both copies are full');
    assert.equal(copies[0].metrics().refusedFull, 301, 'copy 1 refused clients 301 to 600 (they moved on to copy 2) and the 601st');
    assert.equal(copies[1].metrics().refusedFull, 1, 'copy 2 refused only the 601st');
  } finally { await w.done(); }
});

test('(d) slices flow to the right clients only: own slot by default, the visibility hook when given, and only the workers that hold our shards', async t => {
  const w = await world(); if (!w) return skip(t);
  try {
    const a = w.playerIn(0, 0, 'a'), b = w.playerIn(1, 0, 'b'), c0 = w.playerIn(0, 0, 'c');
    const sa = w.maps.slotOf(a), sb = w.maps.slotOf(b), sc = w.maps.slotOf(c0);
    const gw = w.gateway({ manualFrames: true, nearby: (player, s) => s.id === 'beacon' }); await gw.start();
    const ca = await join(gw, a);
    assert.deepEqual(gw.subscriptions(), ['w1'], 'shard 0 is w1: one subscription');
    const cb = await join(gw, b);
    assert.deepEqual(gw.subscriptions(), ['w1', 'w2'], 'b lives on shard 1, owned by w2');
    const cc = await join(gw, c0);
    const sec = ships => ({ ships });
    const world0 = [ship('a1', sa, { x: 1 }), ship('a2', sa), ship('c1', sc), ship('beacon', 999)];
    // the slot of a and of c0 may be the same (several players hash into one slot); the test only needs "own slot" to be what the hook sees
    w.slice('w1', 1, { 0: sec(world0) }); w.slice('w2', 1, { 1: sec([ship('b1', sb), ship('b2', sb)]) });
    assert.ok(await reached(gw, 1));
    assert.ok(await until(() => gw.metrics().slices === 2, 2000));
    const fa = await step(gw, ca), fb = await step(gw, cb), fc = await step(gw, cc);
    const ids = f => f.ships.map(s => s.id).sort();
    const expectA = world0.filter(s => s.slot === sa || s.id === 'beacon').map(s => s.id).sort();
    assert.deepEqual(ids(fa), expectA); assert.ok(!ids(fa).some(i => i === 'b1' || i === 'b2'), 'a never sees b ships');
    assert.deepEqual(ids(fb), ['b1', 'b2', 'beacon'], 'b sees its own slot and, through the nearby hook, the beacon in the other shard it can read; never a ship');
    const expectC = world0.filter(s => s.slot === sc || s.id === 'beacon').map(s => s.id).sort();
    assert.deepEqual(ids(fc), expectC);
    assert.ok(fa.shards[0] && fa.shards[0].tick === 1 && fa.shards[0].snap === true, 'first frame is a snap');
    assert.equal(fb.shards[1].tick, 1);
    // a custom hook replaces the filter completely; same slices, different eyes
    const gw2 = w.gateway({ manualFrames: true, visibleTo: (player, slice) => slice.ships.filter(s => s.id.startsWith('a')) }); await gw2.start();
    const c2 = await join(gw2, a); w.slice('w1', 2, { 0: sec(world0) });
    assert.ok(await reached(gw2, 2));
    assert.deepEqual(ids(await step(gw2, c2)), ['a1', 'a2']);
    // a disconnect drops the subscription of a worker nobody here needs any more
    cb.close(); assert.ok(await until(() => gw.subscriptions().join() === 'w1', 2000));
  } finally { await w.done(); }
});

test('(e) a missing slice: the last frame is repeated up to the hold limit, then stale; on resume one snap', async t => {
  const w = await world({ 'gateway.missingSliceHoldTicks': 3 }); if (!w) return skip(t);
  try {
    const p = w.playerIn(0, 0), slot = w.maps.slotOf(p);
    const gw = w.gateway({ manualFrames: true }); await gw.start();
    const c = await join(gw, p);
    const withShip = x => ({ 0: { ships: [ship('x1', slot, { x })] } });
    let f;
    for (let tick = 1; tick <= 3; tick++) {
      w.slice('w1', tick, withShip(tick)); assert.ok(await reached(gw, tick));
      f = await step(gw, c);
      assert.equal(f.shards[0].tick, tick); assert.equal(f.shards[0].held, undefined); assert.equal(f.ships[0].x, tick);
      assert.equal(f.shards[0].snap, tick === 1 ? true : undefined, 'only the first frame is a snap');
    }
    // the worker keeps publishing (the clock runs) but the section for our shard is gone
    const seen = [];
    for (let tick = 4; tick <= 8; tick++) {
      w.slice('w1', tick, {}); assert.ok(await reached(gw, tick));
      f = await step(gw, c); seen.push({ tick, held: f.shards[0].held, stale: f.shards[0].stale, ships: f.ships.length, x: f.ships[0] && f.ships[0].x });
    }
    assert.deepEqual(seen, [
      { tick: 4, held: undefined, stale: undefined, ships: 1, x: 3 },   // slice 3 is the newest and slice 4 is not yet due
      { tick: 5, held: 1, stale: undefined, ships: 1, x: 3 },
      { tick: 6, held: 2, stale: undefined, ships: 1, x: 3 },
      { tick: 7, held: 3, stale: undefined, ships: 1, x: 3 },           // the hold limit: still the last frame
      { tick: 8, held: undefined, stale: true, ships: 0, x: undefined }, // over the limit: the marker, no ships
    ]);
    assert.equal(f.shards[0].tick, 3);
    // the slices come back after a gap: one snap with the new state, then normal frames
    w.slice('w1', 9, withShip(90)); assert.ok(await reached(gw, 9));
    f = await step(gw, c);
    assert.equal(f.shards[0].snap, true); assert.equal(f.shards[0].stale, undefined); assert.equal(f.shards[0].held, undefined); assert.equal(f.ships[0].x, 90);
    w.slice('w1', 10, withShip(100)); assert.ok(await reached(gw, 10));
    f = await step(gw, c); assert.equal(f.shards[0].snap, undefined); assert.equal(f.ships[0].x, 100);
    assert.equal(gw.metrics().snaps, 1); assert.ok(gw.metrics().heldFrames >= 3 && gw.metrics().staleFrames === 1);
    // a hold of 0 means no repeat at all: the marker comes at the first missed tick
  } finally { await w.done(); }
  const w0 = await world({ 'gateway.missingSliceHoldTicks': 0 }); if (!w0) return;
  try {
    const p = w0.playerIn(0, 0), slot = w0.maps.slotOf(p), gw = w0.gateway({ manualFrames: true }); await gw.start();
    const c = await join(gw, p);
    w0.slice('w1', 1, { 0: { ships: [ship('x1', slot)] } }); assert.ok(await reached(gw, 1)); await step(gw, c);
    w0.slice('w1', 3, {}); assert.ok(await reached(gw, 3));
    assert.equal((await step(gw, c)).shards[0].stale, true);
  } finally { await w0.done(); }
});

test('(f) a mapVersion change: the gateway follows the new shard owner and loses no client', async t => {
  const w = await world(); if (!w) return skip(t);
  try {
    const p = w.playerIn(0, 0), slot = w.maps.slotOf(p), other = w.playerIn(0, 1, 'q');
    const gw = w.gateway({ manualFrames: true }); await gw.start();
    const c = await join(gw, p), c2 = await join(gw, other);
    assert.deepEqual(gw.subscriptions(), ['w1']);
    const sec = x => ({ 0: { ships: [ship('x1', slot, { x })] } });
    for (let tick = 1; tick <= 3; tick++) { w.slice('w1', tick, sec(tick)); assert.ok(await reached(gw, tick)); }
    let f = await step(gw, c); assert.equal(f.ships[0].x, 3); const v0 = f.mapVersion;
    // the map moves shard 0 to w2 from tick 6 (a planned move); w1 is its previous owner
    const cur = await w.maps.getShardMap(), next = JSON.parse(JSON.stringify(cur.map));
    next.shards[0] = { owner: 'w2', prevOwner: 'w1', handedAt: 6 }; next.fromTick = 6;
    const set = await w.maps.setShardMap(next, { expectRevision: cur.revision });
    assert.equal(set.map.version, v0 + 1);
    assert.ok(await until(() => gw.subscriptions().join() === 'w1,w2', 3000), 'both owners are listened to until fromTick');
    w.slice('w1', 4, sec(4)); w.slice('w1', 5, sec(5)); assert.ok(await reached(gw, 5));
    assert.ok(await until(() => gw.metrics().slices >= 5, 2000));
    f = await step(gw, c); assert.equal(f.ships[0].x, 5, 'the previous owner still counts before fromTick'); assert.equal(f.mapVersion, v0 + 1);
    w.slice('w2', 6, sec(60), v0 + 1); assert.ok(await reached(gw, 6));
    assert.ok(await until(async () => (await step(gw, c)).ships[0].x === 60, 2000), 'the new owner is used from fromTick');
    assert.equal(gw.subscriptions().join(), 'w2', 'the old owner subject is dropped once fromTick has passed');
    f = frames(c).at(-1); assert.equal(f.shards[0].snap, true, 'a new sender is a takeover: one snap');
    w.slice('w2', 7, sec(70), v0 + 1); assert.ok(await reached(gw, 7));
    f = await step(gw, c); assert.equal(f.ships[0].x, 70); assert.equal(f.shards[0].snap, undefined);
    // nobody was lost: same two clients, never closed, and they keep receiving
    assert.deepEqual(gw.clients().sort(), [other, p].sort()); assert.ok(!c.closed && !c2.closed);
    assert.equal(gw.metrics().mapChanges >= 1, true);
  } finally { await w.done(); }
});

test('(g) load: the gateway reports its load and a coord.service heartbeat (starting, live, stopped)', async t => {
  const w = await world(); if (!w) return skip(t);
  try {
    const beats = [], loads = [];
    w.bus.subscribe('coord.service.gateway.>', env => beats.push(env.body.state)); w.bus.subscribe('gateway.load.>', env => loads.push(env.body));
    const gw = w.gateway({ manualFrames: true }); await gw.start(); await join(gw, 'zed');
    assert.ok(await until(() => loads.some(l => l.clients === 1 && l.capacity === 300 && l.full === false), 3000));
    await gw.stop();
    assert.ok(await until(() => beats.includes('stopped'), 2000)); assert.deepEqual([...new Set(beats)], ['starting', 'live', 'stopped']);
  } finally { await w.done(); }
});

test('(h) G2: no slices at all for hold+1 ticks: the conductor\'s tick start runs the clock and the frames go stale', async t => {
  const w = await world({ 'gateway.missingSliceHoldTicks': 3 }); if (!w) return skip(t);
  try {
    const p = w.playerIn(0, 0), slot = w.maps.slotOf(p), gw = w.gateway({ manualFrames: true }); await gw.start();
    const c = await join(gw, p);
    w.slice('w1', 1, { 0: { ships: [ship('x1', slot)] } }); assert.ok(await reached(gw, 1)); await step(gw, c);
    const tickStart = n => w.bus.publish('combat.sync.tick', w.bus.envelope({ id: 'tk.' + n, source: 'conductor#1', tick: n, body: { tick: n, mapVersion: 0, lastGoodTick: 0 } }));
    const seen = [];
    for (let n = 2; n <= 6; n++) { tickStart(n); assert.ok(await reached(gw, n)); const f = await step(gw, c); seen.push(f.shards[0].stale ? 'stale' : f.shards[0].held || 0); }
    assert.deepEqual(seen, [0, 1, 2, 3, 'stale'], 'held 1..3 then stale although not one slice came');
  } finally { await w.done(); }
});

test('(j) G3: a slice from a sender that does not own the shard moves neither the clock nor the map', async t => {
  const w = await world(); if (!w) return skip(t);
  try {
    const p = w.playerIn(0, 0), slot = w.maps.slotOf(p), gw = w.gateway({ manualFrames: true }); await gw.start();
    const c = await join(gw, p);
    const cur = await w.maps.getShardMap(), next = JSON.parse(JSON.stringify(cur.map));
    next.shards[0] = { owner: 'w2', prevOwner: 'w1', handedAt: 6 }; next.fromTick = 6;
    await w.maps.setShardMap(next, { expectRevision: cur.revision });
    assert.ok(await until(() => gw.subscriptions().join() === 'w1,w2', 3000));
    w.slice('w2', 7, { 0: { ships: [ship('x1', slot)] } }); assert.ok(await reached(gw, 7));
    const before = gw.metrics(), reads = [];
    // w1 is the previous owner and the tick is past fromTick: it owns nothing now. It claims tick 99 and a newer map.
    w.slice('w1', 99, { 0: { ships: [ship('evil', slot)] } }, before.mapChanges + 1000);
    assert.ok(await until(() => gw.metrics().rejectedSections > before.rejectedSections, 2000));
    await wait(100);
    const after = gw.metrics();
    assert.equal(gw.clock(), 7, 'the clock did not move'); assert.equal(after.mapChanges, before.mapChanges, 'no map read was triggered'); assert.equal(after.slices, before.slices);
    assert.ok(!(await step(gw, c)).ships.some(x => x.id === 'evil'));
    void reads;
  } finally { await w.done(); }
});

test('(k) G4: stop() during start() leaves no timer, watcher or subscription running', async t => {
  const w = await world({ 'gateway.loadReportMs': 50 }); if (!w) return skip(t);
  try {
    const states = []; w.bus.subscribe('coord.service.gateway.>', env => states.push(env.body.state));
    for (const opts of [{}, { manualFrames: true }]) {
      const gw = w.gateway(opts); const starting = gw.start(); const stopping = gw.stop();
      await Promise.all([starting, stopping]);
      assert.deepEqual(gw.subscriptions(), []);
      const c = gw.transport.connect({ token: 'late' }); await wait(20);
      assert.ok(!c.received.some(x => x.type === 'welcome'), 'nobody is welcomed');
    }
    const seen = states.length; await wait(250);
    assert.equal(states.length, seen, 'no heartbeat or load timer is still running');
  } finally { await w.done(); }
});

const shardSubjects = shard => ['loc', 'state'].map(kind => subjectOf(kind, shard));

test('shard layout switches a moved slot at the planned tick and snaps once when its ship arrives', async t => {
  const w = await world({ 'slices.layout': 'shard' }); if (!w) return skip(t);
  try {
    const gw = w.gateway({ manualFrames: true }); await gw.start();
    assert.deepEqual(gw.subscriptions(), []);
    const player = w.playerIn(0, 0), slot = w.maps.slotOf(player), c = await join(gw, player);
    const state = x => [ship('mover', slot, { x, hull: 10 })];
    const current = await w.maps.getShardMap(), initialVersion = current.map.version;
    assert.deepEqual(gw.subscriptions(), shardSubjects(0));
    w.shardSlice(0, 'w1', 1, initialVersion, state(1));
    assert.ok(await reached(gw, 1));
    let frame = await step(gw, c);
    assert.deepEqual(frame.ships, state(1));
    assert.equal(frame.shards[0].snap, true);

    const before = gw.metrics().mapChanges, slotRec = await w.maps.getSlotMap();
    slotRec.map.moved[slot] = { shard: 1, prevShard: 0, movedAt: 4 };
    const nextSlots = await w.maps.setSlotMap(slotRec.map, { expectRevision: slotRec.revision });
    assert.ok(await until(() => gw.metrics().mapChanges > before, 3000));
    assert.deepEqual(gw.subscriptions(), shardSubjects(0), 'an uncommitted slot record does not switch the subscription');
    const next = await w.maps.setShardMap({ ...current.map, fromTick: 4, slotMapRev: nextSlots.map.revision }, { expectRevision: current.revision });
    const version = next.map.version;
    assert.ok(await until(async () => (await step(gw, c)).mapVersion === version, 3000));
    assert.deepEqual(gw.subscriptions(), shardSubjects(0), 'the source remains subscribed until the planned tick');

    w.shardSlice(0, 'w1', 3, initialVersion, state(3));
    assert.ok(await reached(gw, 3));
    assert.deepEqual((await step(gw, c)).ships, state(3));
    w.tick(4);
    assert.ok(await reached(gw, 4));
    assert.deepEqual(gw.subscriptions(), shardSubjects(1), 'the vacated shard and salvo subjects have no subscriptions');
    assert.deepEqual((await step(gw, c)).ships, state(3), 'the last source frame is held while the destination is in flight');

    w.shardSlice(1, 'w2', 4, version, state(4), ['loc']);
    w.shardSlice(1, 'w2', 4, initialVersion, state(40), ['state']);
    w.shardSlice(0, 'w1', 4, version, state(400));
    await w.bus.nc.flush();
    assert.deepEqual((await step(gw, c)).ships, state(3), 'different map versions and an unwatched shard cannot complete the move');
    w.shardSlice(1, 'w2', 4, version, state(4), ['state']);
    assert.ok(await until(() => gw.metrics().slices === 3, 2000));
    frame = await step(gw, c);
    assert.deepEqual(frame.ships, state(4));
    assert.deepEqual(frame.shards, { 1: { tick: 4, snap: true } });
    assert.deepEqual((await step(gw, c)).shards, { 1: { tick: 4 } });
    w.shardSlice(1, 'w2', 5, version, state(5), ['state', 'loc']);
    assert.ok(await reached(gw, 5));
    frame = await step(gw, c);
    assert.deepEqual(frame.ships, state(5));
    assert.deepEqual(frame.shards, { 1: { tick: 5 } });
    assert.deepEqual(gw.clients(), [player]);
    c.close();
    assert.deepEqual(gw.subscriptions(), []);
  } finally { await w.done(); }
});

test('shard layout rejects non-owners on the shared subjects and snaps once on takeover', async t => {
  const w = await world({ 'slices.layout': 'shard' }); if (!w) return skip(t);
  try {
    const player = w.playerIn(0, 0), slot = w.maps.slotOf(player);
    const gw = w.gateway({ manualFrames: true }); await gw.start();
    const c = await join(gw, player);
    const current = await w.maps.getShardMap(), version = current.map.version;
    const state = x => [ship('same-ship', slot, { x })];
    w.shardSlice(0, 'w1', 1, version, state(1));
    assert.ok(await reached(gw, 1));
    await step(gw, c);

    const shards = { ...current.map.shards, 0: { owner: 'w2', prevOwner: 'w1', handedAt: 3 } };
    const next = await w.maps.setShardMap({ ...current.map, shards, fromTick: 3 }, { expectRevision: current.revision });
    assert.ok(await until(async () => (await step(gw, c)).mapVersion === next.map.version, 3000));
    let before = gw.metrics();
    w.shardSlice(0, 'w2', 2, next.map.version, state(200));
    assert.ok(await until(() => gw.metrics().rejectedSections === before.rejectedSections + 2, 2000));
    assert.equal(gw.clock(), 1);
    w.shardSlice(0, 'w1', 2, version, state(2));
    assert.ok(await reached(gw, 2));
    assert.deepEqual((await step(gw, c)).shards, { 0: { tick: 2 } });

    before = gw.metrics();
    w.shardSlice(0, 'w1', 99, next.map.version + 1, state(99));
    w.part('loc', 0, 'w2', 99, next.map.version + 1, state(99), 'worker#w1');
    assert.ok(await until(() => gw.metrics().rejectedSections === before.rejectedSections + 3, 2000));
    assert.equal(gw.clock(), 2);
    assert.equal(gw.metrics().mapChanges, before.mapChanges);
    w.shardSlice(0, 'w2', 3, next.map.version, state(3));
    assert.ok(await reached(gw, 3));
    const frame = await step(gw, c);
    assert.deepEqual(frame.ships, state(3));
    assert.deepEqual(frame.shards, { 0: { tick: 3, snap: true } });
    assert.deepEqual((await step(gw, c)).shards, { 0: { tick: 3 } });
    assert.equal(gw.metrics().snaps, 1);
    assert.deepEqual(gw.subscriptions(), shardSubjects(0), 'owner changes keep the same shard subscriptions');
  } finally { await w.done(); }
});

// ---- (i) static checks: no weather, no game code (always runs, no NATS) ----
const code = f => fs.readFileSync(path.join(__dirname, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map(l => l.replace(/(^|\s)\/\/.*$/, '')).join('\n');
const requires = f => [...code(f).matchAll(/require\(\s*['"]([^'"]+)['"]\s*\)/g)].map(x => x[1]);
const spineOnly = r => r.startsWith('./') || r === '../shared/setting-defaults.js' || r.startsWith('node:');
test('(i) gateway.js imports no weather and no game code; its code mentions no weather', () => {
  const req = requires('gateway.js');
  assert.deepEqual(req.slice().sort(), ['./inputs.js', './maps.js', './slices.js']);
  for (const r of req) { assert.ok(spineOnly(r), r); assert.ok(!/weather|wx|02-combat|08-weather|sim|game/i.test(r), r); }
  assert.ok(!/weather|\bwx\b/i.test(code('gateway.js')), 'no weather in the gateway code, not even a name');
  for (const r of requires('memory-transport.js')) assert.fail('memory-transport.js requires ' + r);
  assert.equal(require('./gateway.js').SLICE_BASE, 'combat.slice');
  assert.match(code('gateway.js'), /SERVICE_SUBJECT = 'coord\.service'/);
  assert.equal(require('./coordinator.js').SERVICE_SUBJECT, 'coord.service', 'the heartbeat subject is the coordinator\'s');
});
