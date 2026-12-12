'use strict';
// Build 76: change packets (spine/changes.js). Run from this folder:  node changes.test.js
// The core tests need no server; the NATS tests need JetStream at 127.0.0.1:4222 and SKIP with a message when none answers.
const test = require('node:test'), assert = require('node:assert/strict');
const { ensureAll, deleteAll } = require('./streams.js');
const { publishChange, createChangeCore, createChangeReader } = require('./changes.js');
const { setup, until, wait } = require('./testkit.js');

const skip = t => t.skip('no NATS with JetStream at 127.0.0.1:4222');
const pkt = (id, applyAtTick, o) => Object.assign({ id, source: 'damage#1', schema: 1, applyAtTick, slot: 3, ship: 's1', body: { change: { id }, seq: 0 } }, o);

test('core: out-of-order arrival, the same deterministic order (applyAtTick, source, seq, id)', () => {
  const list = [pkt('e', 7), pkt('b', 5, { source: 'crew#1' }), pkt('a', 5), pkt('d', 5, { body: { change: {}, seq: 2 } }), pkt('c', 5, { body: { change: {}, seq: 1 } }), pkt('f', 9)];
  // tick 5: source text order puts crew#1 (b) before damage#1; within damage#1 by seq (a 0, c 1, d 2); then tick 7 (e)
  const run = order => { const c = createChangeCore({ appliedMemoryTicks: 50 }); for (const i of order) c.ingest(list[i]); return c.takeDue(8).map(p => p.id); };
  const a = run([0, 1, 2, 3, 4, 5]), b = run([5, 4, 3, 2, 1, 0]), c2 = run([2, 0, 4, 1, 5, 3]);
  assert.deepEqual(a, ['b', 'a', 'c', 'd', 'e']); assert.deepEqual(a, b); assert.deepEqual(a, c2);
  const c = createChangeCore({ appliedMemoryTicks: 50 }); c.ingest(list[5]);
  assert.deepEqual(c.takeDue(8), [], 'not due yet'); assert.equal(c.pendingCount(), 1); assert.deepEqual(c.takeDue(9).map(p => p.id), ['f']);
});
test('core: a late packet is applied on arrival and counted; a repeat applies once; the set is bounded', () => {
  const c = createChangeCore({ appliedMemoryTicks: 10 });
  c.ingest(pkt('x', 2)); assert.deepEqual(c.takeDue(5).map(p => p.id), ['x']);
  const late = c.ingest(pkt('y', 3)); assert.equal(late.lateBy, 3, 'tick 5 was taken, y was due at 3');
  assert.deepEqual(c.takeDue(6).map(p => [p.id, p.applyAtTick]), [['y', 3]], 'keeps its original applyAtTick');
  assert.deepEqual(c.lateness(), { late: 1, ticksTotal: 3, ticksMax: 3 });
  assert.equal(c.ingest(pkt('x', 2)), null); assert.equal(c.ingest(pkt('x', 2)), null);
  c.ingest(pkt('z', 8)); c.ingest(pkt('z', 8)); assert.equal(c.pendingCount(), 1, 'a repeat while pending is dropped');
  assert.deepEqual(c.takeDue(8).map(p => p.id), ['z']); assert.deepEqual(c.takeDue(9), []);
  assert.equal(c.stats().duplicates, 3); assert.equal(c.stats().applied, 3);
  c.takeDue(30); assert.ok(!c.hasApplied('x') && !c.hasApplied('z'), 'forgotten after appliedMemoryTicks'); assert.equal(c.appliedCount(), 0);
  assert.equal(c.ingest(pkt('old', 5)), null, 'older than the memory on arrival: dropped as expired'); assert.equal(c.stats().expired, 1);
  assert.equal(c.ingest({ id: 'bad' }), null); assert.equal(c.stats().invalid, 1);
});
test('core: applied state carries over (JSON-safe) and stops a repeat in the next owner', () => {
  const a = createChangeCore({ appliedMemoryTicks: 50 });
  a.ingest(pkt('p1', 4)); a.ingest(pkt('p2', 6)); a.takeDue(5);
  const state = JSON.parse(JSON.stringify(a.appliedState()));
  const b = createChangeCore({ appliedMemoryTicks: 50, appliedState: state });
  assert.equal(b.ingest(pkt('p1', 4)), null, 'applied by the old owner'); b.ingest(pkt('p2', 6));
  assert.deepEqual(b.takeDue(9).map(p => p.id), ['p2']);
  const fresh = createChangeCore({ appliedMemoryTicks: 50 }); fresh.ingest(pkt('p1', 4)); fresh.ingest(pkt('p2', 6));
  assert.deepEqual(fresh.takeDue(9).map(p => p.id), ['p1', 'p2'], 'a fresh state re-applies what the old owner had applied (see the header of changes.js)');
  assert.throws(() => createChangeCore({}), e => e.code === 'BAD_ARGUMENT');
});

async function world() {
  const k = await setup({ settings: { 'streams.storage': 'memory', 'changes.maxAgeTicks': 4000, 'changes.appliedMemoryTicks': 4000, 'changes.ackWaitMs': 500 } });
  if (!k) return null;
  await ensureAll(k.bus);
  const readers = [];
  return { k, bus: k.bus, reader: async o => { const r = await createChangeReader(Object.assign({ bus: k.bus }, o)); readers.push(r); return r; },
    done: async () => { for (const r of readers) await r.stop().catch(() => {}); await deleteAll(k.bus); await k.close(); } };
}
const send = (bus, id, applyAtTick, o) => publishChange(bus, Object.assign({ slot: 3, ship: 's1', applyAtTick, change: { op: 'add-ammo', n: 200, id }, id, source: 'resupply#1' }, o));

test('(g1) published out of order: takeDue returns the packets due in the deterministic order; other slots are never read', async t => {
  const w = await world(); if (!w) return skip(t);
  try {
    const r = await w.reader({ slots: [3, 4], owner: 'w1' });
    await send(w.bus, 'c3', 12); await send(w.bus, 'a1', 10); await send(w.bus, 'b2', 10, { source: 'crew#1', slot: 4 }); await send(w.bus, 'z9', 10, { slot: 5 }); await send(w.bus, 'late', 99);
    assert.ok(await until(() => r.pendingCount() === 4, 3000), 'three due plus one far ahead; slot 5 not read');
    const due = r.takeDue(12);
    assert.deepEqual(due.map(p => p.id), ['b2', 'a1', 'c3']); // tick 10: crew#1 before resupply#1; then tick 12
    assert.deepEqual(due.map(p => p.slot), [4, 3, 3]); assert.deepEqual(due[1].change, { op: 'add-ammo', n: 200, id: 'a1' });
    assert.equal(r.pendingCount(), 1); assert.ok(r.stats().lastStreamSeq > 0);
    assert.equal(r.takeDue(12).length, 0);
  } finally { await w.done(); }
});

test('(g2) a late packet is applied on arrival and counted; the same id delivered twice applies once', async t => {
  const w = await world(); if (!w) return skip(t);
  try {
    const r = await w.reader({ slots: [3], owner: 'w1' });
    await send(w.bus, 'on-time', 5); assert.ok(await until(() => r.pendingCount() === 1, 3000));
    assert.deepEqual(r.takeDue(8).map(p => p.id), ['on-time']);
    await send(w.bus, 'tardy', 6); assert.ok(await until(() => r.pendingCount() === 1, 3000));
    const out = r.takeDue(9); assert.deepEqual(out.map(p => [p.id, p.applyAtTick, p.lateBy]), [['tardy', 6, 3]]);
    assert.deepEqual(r.lateness(), { late: 1, ticksTotal: 3, ticksMax: 3 });
    // the same id again, as a replay (a different msgId, so the stream does not drop it: only the reader's applied set can)
    await w.bus.publishDurable('change.3', w.bus.envelope({ id: 'tardy', source: 'resupply#1', applyAtTick: 6, slot: 3, ship: 's1', body: { change: { again: true }, seq: 0 } }), { msgId: 'replay-1' });
    await send(w.bus, 'next', 10); assert.ok(await until(() => r.stats().duplicates === 1 && r.pendingCount() === 1, 3000));
    assert.deepEqual(r.takeDue(10).map(p => p.id), ['next']); assert.equal(r.stats().applied, 3);
    const again = await send(w.bus, 'next', 10); assert.equal(again.duplicate, true, 'same id inside the window: the stream drops it too');
  } finally { await w.done(); }
});

test('(g3) takeover: a second reader with the first one\'s applied state applies nothing twice; replay from the start with a fresh state applies each id once', async t => {
  const w = await world(); if (!w) return skip(t);
  try {
    const first = await w.reader({ slots: [3, 4], owner: 'w1' });
    const seqs = {};
    for (const [id, tick, slot] of [['p1', 5, 3], ['p2', 6, 4], ['p3', 7, 3]]) seqs[id] = (await send(w.bus, id, tick, { slot })).seq;
    assert.ok(await until(() => first.pendingCount() === 3, 3000));
    assert.deepEqual(first.takeDue(6).map(p => p.id), ['p1', 'p2']); // w1 applies p1 and p2, then dies holding p3; its slice stored the applied state
    const loaded = JSON.parse(JSON.stringify(first.appliedState()));
    await first.stop();
    await send(w.bus, 'p4', 8, { slot: 4 }); // sent while the owner is dead
    const heir = await w.reader({ slots: [3, 4], owner: 'w2', appliedState: loaded });  // replays the stream from the start
    assert.ok(await until(() => heir.stats().received === 4, 3000), 'the whole stream was replayed to the new owner');
    assert.equal(heir.stats().duplicates, 2, 'p1 and p2 are in the loaded state');
    assert.deepEqual(heir.takeDue(9).map(p => p.id), ['p3', 'p4'], 'exactly the packets the loaded slice lacks, once each');
    // a fresh state: every packet once within its own run (it re-applies what the old owner did; the harness must pass the loaded state)
    const fresh = await w.reader({ slots: [3, 4], owner: 'w3' });
    assert.ok(await until(() => fresh.stats().received === 4, 3000));
    assert.deepEqual(fresh.takeDue(9).map(p => p.id), ['p1', 'p2', 'p3', 'p4']); assert.equal(fresh.stats().duplicates, 0);
    // a takeover that starts at the stream sequence after the loaded slice reads only what is newer
    const resumed = await w.reader({ slots: [3, 4], owner: 'w4', start: { seq: seqs.p3 } });
    assert.ok(await until(() => resumed.stats().received === 2, 3000));
    assert.deepEqual(resumed.takeDue(9).map(p => p.id), ['p3', 'p4']);
    const timed = await w.reader({ slots: [4], owner: 'w5', start: { timeMs: Date.now() + 60000 } }); // a start in the future: nothing old
    await wait(300); assert.equal(timed.stats().received, 0);
  } finally { await w.done(); }
});

test('(h) publishChange without an id throws, and so does a missing slot, tick, ship or change', async t => {
  const k = await setup(); if (!k) return skip(t);
  try {
    const ok = { slot: 3, ship: 's1', applyAtTick: 5, change: { x: 1 }, id: 'i1' };
    for (const bad of [{ id: undefined }, { id: '' }, { id: 7 }]) await assert.rejects(publishChange(k.bus, Object.assign({}, ok, bad)), e => e.code === 'NO_ID');
    for (const bad of [{ slot: -1 }, { slot: undefined }, { applyAtTick: 1.5 }, { applyAtTick: undefined }, { ship: undefined }, { change: undefined }]) await assert.rejects(publishChange(k.bus, Object.assign({}, ok, bad)), e => e.code === 'BAD_ARGUMENT');
    await assert.rejects(publishChange(k.bus, null), e => e.code === 'NO_ID');
  } finally { await k.close(); }
});
