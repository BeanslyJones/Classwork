'use strict';
// Build 79: the worker health watcher (spine/health-watcher.js). Run from this folder:  node health-watcher.test.js
// Tests (a)-(h) need no server: a fake bus (spine/fake-bus.js) delivers at once and the tests hand the watcher its own clock, so every
// colour is exact. Tests (i)-(k) use the NATS server with JetStream at 127.0.0.1:4222 and SKIP with a message when none answers.
// A tick is "tick(n, { w1: ms, w2: ms })": the watcher hears tick n at n x 100 ms on the clock, then each worker's ack that many ms later
// (null = no ack).
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const W = require('./health-watcher.js');
const { createHealthWatcher, percentile, levelOfRatio, LEVELS } = W;
const { createFakeBus } = require('./fake-bus.js');
const { createFakeWorker } = require('./fake-worker.js');
const { createCoordinator } = require('./coordinator.js');
const { ackSubject, TICK_SUBJECT } = require('./conductor.js');
const { setup, wait, until } = require('./testkit.js');

const BASE = { 'tick.ms': 100, 'health.baselineWindowTicks': 60, 'health.windowTicks': 10, 'health.minSamples': 20, 'health.minBaselineMs': 1, 'health.lateAckTicks': 4,
  'health.clearTicks': 12, 'health.confirmTicks': 3, 'health.degradeStepTicks': 5, 'health.publishEveryTicks': 5, 'health.forgetTicks': 200, 'health.ingestQueueDepth': 50 };
const SPACING = 100;
function rig(over) {
  const bus = createFakeBus(Object.assign({}, BASE, over)), events = [];
  const watcher = createHealthWatcher({ bus, onEvent: (t, d) => events.push(Object.assign({ t }, d)) });
  const r = {
    bus, watcher, events, n: 0,
    tick(lat) { const n = ++r.n, at = n * SPACING; watcher.onTick(n, at); for (const [w, ms] of Object.entries(lat)) if (ms !== null) watcher.onAck(w, n, at + ms); return n; },
    ticks(count, lat, ingest) { for (let i = 0; i < count; i++) { if (ingest !== undefined) watcher.onIngest('v1', ingest); r.tick(lat); } },
    level: w => watcher.levels()[w],
    warnings: () => bus.on('coord.warnings'), holds: () => bus.on('coord.hold.workers'), degrades: () => bus.on('health.degrade'),
    health: w => bus.on('health.worker.' + w),
  };
  return r;
}
const fleet = (ms, extra) => Object.assign({ w1: ms, w2: ms, w3: ms }, extra);

test('(a) a worker with no baseline yet is green and "learning"; a steady worker stays green', () => {
  const r = rig();
  r.ticks(25, fleet(10));
  assert.equal(r.level('w1'), 'green'); assert.equal(r.watcher.status().workers.w1.learning, true, '25 samples: fewer than minSamples (20) older than the recent window of 10');
  r.ticks(60, fleet(10));
  assert.equal(r.watcher.status().workers.w1.learning, false); assert.deepEqual(Object.values(r.watcher.levels()), ['green', 'green', 'green']);
  assert.equal(r.warnings().length, 0);
  assert.equal(percentile([5, 1, 9, 3, 7], 0.5), 5); assert.deepEqual([0.5, 1.5, 2, 3, 9].map(x => LEVELS[levelOfRatio(x, [1.5, 2, 3])]), ['green', 'yellow', 'orange', 'red', 'red']);
});

test('(b) each colour from the worker\'s OWN baseline: yellow at 1.5x, orange at 2x, red at 3x', () => {
  const want = { 16: 'yellow', 22: 'orange', 35: 'red', 12: 'green' };
  for (const [slow, colour] of Object.entries(want)) {
    const r = rig(); r.ticks(50, fleet(10));
    r.ticks(8, fleet(10, { w1: +slow }));                  // only w1 slows; the others are the control
    assert.equal(r.level('w1'), colour, 'w1 at ' + slow + ' ms against a 10 ms baseline');
    assert.equal(r.level('w2'), 'green'); assert.equal(r.level('w3'), 'green');
    const row = r.health('w1').pop().env.body; assert.equal(row.level, colour); assert.equal(row.worker, 'w1'); assert.equal(typeof row.medianRatio, 'number');
  }
  const r = rig(); r.ticks(50, { w1: 4 });                  // a slow worker is judged against itself: a steady 4 ms is green, a steady 400 ms would be too
  const q = rig(); q.ticks(50, { w1: 90 }); assert.equal(q.level('w1'), 'orange', 'late acks (90 ms of a 100 ms tick) count even with a steady baseline: 4+ late in the window');
  assert.equal(r.level('w1'), 'green');
});

test('(c) the slow TAIL counts: a worker whose median is fine but whose slowest acks are far above its baseline turns colour', () => {
  const r = rig(); r.ticks(50, fleet(10));
  for (let i = 0; i < 10; i++) r.tick(fleet(10, { w1: i < 4 ? 35 : 10 }));      // 4 of the last 10 acks at 35 ms: median 10, p95 35
  assert.equal(r.level('w1'), 'orange', 'tail ratio 3.5 / tailFactor 1.5 = 2.3');
  assert.equal(r.watcher.status().workers.w1.medianRatio, 1);
});

test('(d) late or missing acks: lateAckTicks late acks make a worker orange; an ack missing for missedBeats ticks makes it red', () => {
  const r = rig(); r.ticks(15, fleet(10));
  r.ticks(3, fleet(10, { w1: 95 })); assert.equal(r.level('w1'), 'green', '3 late acks: below lateAckTicks (4)');
  r.ticks(1, fleet(10, { w1: 95 })); r.ticks(1, fleet(10)); assert.equal(r.level('w1'), 'orange', 'the 4th late ack (seen when the next tick starts)');
  const m = rig(); m.ticks(15, fleet(10));
  m.ticks(1, fleet(10, { w1: null })); assert.equal(m.level('w1'), 'green'); m.ticks(1, fleet(10, { w1: null })); assert.equal(m.watcher.status().workers.w1.missed, 1);
  m.ticks(1, fleet(10, { w1: null })); assert.equal(m.watcher.status().workers.w1.missed, 2); assert.equal(m.level('w1'), 'red', '2 missed beats (HB health.missedBeats)');
  assert.equal(m.level('w2'), 'green');
  m.ticks(2, fleet(10)); assert.notEqual(m.level('w1'), 'red', 'its acks are back: red goes');
});

test('(e) ORANGE sends ONE pre-copy request (coord.warnings), not one per tick, and not again when it turns red', () => {
  const r = rig(); r.ticks(50, fleet(10));
  r.ticks(8, fleet(10, { w1: 22 })); assert.equal(r.level('w1'), 'orange');
  assert.equal(r.warnings().length, 1, 'one request');
  const w = r.warnings()[0]; assert.equal(w.subject, 'coord.warnings'); assert.deepEqual(w.env.body.workers, ['w1']); assert.equal(w.env.body.levels.w1, 'orange'); assert.equal(w.env.body.reason, 'orange');
  r.ticks(30, fleet(10, { w1: 22 })); assert.equal(r.warnings().length, 1, 'still orange for 30 more ticks: nothing new');
  r.ticks(4, fleet(10, { w1: null })); assert.equal(r.level('w1'), 'red'); assert.equal(r.warnings().length, 1, 'red does not ask again');
  // back to green: the warning is withdrawn only after health.clearTicks (12) ticks of green
  r.ticks(10, fleet(10)); r.ticks(5, fleet(10)); assert.notEqual(r.level('w1'), 'red');
  const before = r.warnings().length;
  r.ticks(20, fleet(10)); assert.equal(r.level('w1'), 'green');
  const after = r.warnings(); assert.equal(after.length, before + 1, 'one withdrawal'); assert.deepEqual(after[after.length - 1].env.body.workers, []); assert.equal(after[after.length - 1].env.body.reason, 'cleared');
  const log = r.events.filter(e => e.t === 'warnings'); assert.equal(log.length, 2);
  // a worker that flaps orange/yellow without a long green run is not asked for twice
  const f = rig(); f.ticks(50, fleet(10)); f.ticks(8, fleet(10, { w2: 22 })); f.ticks(8, fleet(10, { w2: 16 })); f.ticks(8, fleet(10, { w2: 22 }));
  assert.equal(f.warnings().length, 1);
});

test('(f) ALL workers slow together is load, not a sick worker: nobody is warned and nobody is pre-copied', () => {
  const r = rig(); r.ticks(50, fleet(10));
  r.ticks(10, fleet(25));                                  // every worker 2.5x its own baseline
  assert.deepEqual(Object.values(r.watcher.levels()), ['orange', 'orange', 'orange']); assert.equal(r.watcher.status().allSlow, true);
  assert.equal(r.warnings().length, 0, 'no coord.warnings: add a worker, do not drain');
  assert.equal(r.holds().length, 0, 'slow but not ingest-bound: no hold, no degrade'); assert.equal(r.degrades().length, 0);
  // two of three is not "all"
  const p = rig(); p.ticks(50, fleet(10)); p.ticks(10, fleet(10, { w1: 25, w2: 25 }));
  assert.equal(p.watcher.status().allSlow, false); assert.deepEqual(p.warnings()[0].env.body.workers, ['w1', 'w2'], 'two sick workers are each warned');
  // one worker alone is never "all slow" (allSlowMinWorkers 2)
  const s = rig(); s.ticks(50, { w1: 10 }); s.watcher.onIngest('v1', 500); s.ticks(10, { w1: 25 }); assert.equal(s.watcher.status().allSlow, false); assert.equal(s.warnings().length, 1);
});

test('(g) ALL slow AND ingest-bound: tell the coordinator to stop at workers.max and ask for degrade steps, as flags only; ends after clearTicks', () => {
  const r = rig({ 'workers.max': 3 }); r.ticks(50, fleet(10));
  r.ticks(10, fleet(25), 500);                             // the validators' queue is deep (they report it every tick)
  assert.equal(r.watcher.status().ingestBound, true); assert.equal(r.warnings().length, 0, 'still nobody is drained');
  assert.equal(r.holds().length, 1, 'one hold message'); const h = r.holds()[0]; assert.equal(h.subject, 'coord.hold.workers');
  assert.equal(h.env.body.active, true); assert.equal(h.env.body.stopAt, 3, 'workers.max'); assert.equal(h.env.body.workers, 3); assert.equal(h.env.body.atMax, true);
  const steps = () => r.degrades().map(x => x.env.body.step);
  assert.equal(r.degrades()[0].subject, 'health.degrade'); assert.equal(steps()[0], 1);
  r.ticks(5, fleet(25), 500); assert.equal(steps().length, 2, 'the next step after health.degradeStepTicks (5)');
  r.ticks(30, fleet(25), 500); assert.deepEqual(steps(), [1, 2, 3], 'never above health.degradeMaxStep');
  assert.equal(r.holds().length, 1, 'the hold is announced once');
  assert.ok(r.degrades().every(x => x.env.body.active === true));
  // the world recovers: nothing happens for clearTicks, then both flags are withdrawn
  r.ticks(8, fleet(10)); assert.equal(r.holds().length, 1, 'not yet');
  r.ticks(20, fleet(10));
  assert.equal(r.holds().length, 2); assert.equal(r.holds()[1].env.body.active, false);
  assert.equal(r.degrades()[r.degrades().length - 1].env.body.active, false); assert.equal(r.degrades()[r.degrades().length - 1].env.body.step, 0);
  // the same slowdown without a deep ingest queue never raises the flags (the deep queue was reported 40 ticks ago and is no longer fresh)
  const q = rig(); q.ticks(50, fleet(10)); q.ticks(30, fleet(25), 5); assert.equal(q.holds().length, 0); assert.equal(q.watcher.status().allSlow, true);
  // not enough ticks in a row: a brief all-slow spell is not confirmed (here health.confirmTicks is 20)
  const b = rig({ 'health.confirmTicks': 20 }); b.ticks(50, fleet(10)); b.ticks(10, fleet(40), 500); b.ticks(30, fleet(10), 500); assert.equal(b.holds().length, 0);
});

test('(h0) S5: a steady slowdown never teaches the baseline that slow is normal: it stays yellow for as long as it lasts', () => {
  const r = rig(); r.ticks(50, fleet(10));
  r.ticks(150, fleet(10, { w1: 16 }));                      // 1.6x: yellow, for fifteen windows (the baseline holds 60 samples)
  assert.equal(r.level('w1'), 'yellow', 'still yellow after 150 slow ticks, not "green again" at the new normal');
  assert.equal(r.watcher.status().workers.w1.medianRatio, 1.6, 'measured against the old 10 ms baseline, not a new normal');
  assert.equal(r.warnings().length, 0, 'yellow asks for nothing');
  r.ticks(30, fleet(10)); assert.equal(r.level('w1'), 'green', 'and back to green when it recovers');
});

test('(h1) S5: the first slow samples before the colour shows are marked bad afterwards, and a duplicate ack adds nothing', () => {
  const r = rig({ 'health.baselineWindowTicks': 15, 'health.minSamples': 10 }); r.ticks(40, fleet(10));
  r.ticks(3, fleet(10, { w1: 16 })); r.ticks(3, fleet(10, { w1: 16 }));
  for (let i = 0; i < 20; i++) { const n = r.n; r.watcher.onAck('w1', n, n * SPACING + 99); }   // the same ack replayed twenty times
  r.ticks(60, fleet(10, { w1: 16 }));
  assert.equal(r.level('w1'), 'yellow'); assert.equal(r.watcher.status().workers.w1.medianRatio, 1.6, 'not even the first slow samples (before yellow) taught the baseline');
  const samples = r.watcher.status().workers.w1.samples; assert.ok(samples <= 15 + 10, 'duplicates did not add samples: ' + samples);
});

test('(h) a worker that stops acking is forgotten after health.forgetTicks (a last "gone" row), and leaves the warned list', () => {
  const r = rig({ 'health.forgetTicks': 40 }); r.ticks(50, fleet(10));
  r.ticks(10, fleet(10, { w1: null })); assert.deepEqual(r.watcher.warned(), ['w1'], 'red counts as warned');
  r.ticks(40, fleet(10, { w1: null }));
  assert.ok(!('w1' in r.watcher.levels())); assert.equal(r.health('w1').pop().env.body.gone, true);
  assert.deepEqual(r.watcher.warned(), []); assert.deepEqual(r.warnings().pop().env.body.workers, []);
});

test('(h2) the watcher publishes only its own subjects and never touches the conductor\'s; its code does not import the conductor', () => {
  const r = rig({ 'workers.max': 3 }); r.ticks(50, fleet(10)); r.ticks(10, fleet(25), 500); r.ticks(10, fleet(10, { w1: 40 }));
  const own = /^(health\.worker\.\w+|health\.degrade|coord\.warnings|coord\.hold\.workers)$/;
  assert.ok(r.bus.sent.length > 5);
  for (const s of r.bus.sent) { assert.match(s.subject, own, s.subject); assert.ok(!s.subject.startsWith('combat.sync'), 'never on the conductor\'s subjects'); }
  const code = fs.readFileSync(path.join(__dirname, 'health-watcher.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map(l => l.replace(/(^|\s)\/\/.*$/, '')).join('\n');
  assert.deepEqual([...code.matchAll(/require\(\s*['"]([^'"]+)['"]\s*\)/g)], [], 'it imports nothing at all');
  assert.ok(!/conductor/i.test(code)); assert.ok(!/publish\([^)]*(TICK_SUBJECT|ACK_WORKER)/.test(code));
  assert.ok(!/maps|takeover|owner|shard/i.test(code.replace(/shard map/g, '')), 'no placement vocabulary in the code');
  assert.equal(W.ACK_WORKER + '.w1', ackSubject('workers', 'w1'), 'it listens where the conductor listens'); assert.equal(W.TICK_SUBJECT, TICK_SUBJECT);
  assert.equal(W.WARN_SUBJECT, require('./coordinator.js').WARN_SUBJECT, 'the coordinator\'s own subject');
});

// ---- NATS tests ----
const skip = t => t.skip('no NATS with JetStream at 127.0.0.1:4222');
const NBASE = { 'streams.storage': 'memory', 'tick.ms': 60, 'health.baselineWindowTicks': 40, 'health.windowTicks': 6, 'health.minSamples': 10, 'health.minBaselineMs': 5,
  'health.clearTicks': 100, 'health.publishEveryTicks': 2, 'coordinator.leaseMs': 400, 'coordinator.renewMs': 60, 'coordinator.reconcileMs': 40, 'coordinator.debounceMs': 10,
  'spares.count': 1, 'spares.perWarning': 1, 'spares.max': 3, 'placement.validator.copies': 0, 'placement.gateway.copies': 0, 'placement.admission.copies': 0 };
async function world(over) {
  const k = await setup({ settings: Object.assign({}, NBASE, over) });
  if (!k) return null;
  const w = { k, bus: k.bus, watchers: [], workers: [], coordinators: [], n: 0 };
  w.tick = () => { const n = ++w.n; k.bus.publish(TICK_SUBJECT, k.bus.envelope({ id: 'tk.' + n, source: 'conductor#1', tick: n, body: { tick: n, mapVersion: 0, lastGoodTick: -1 } })); return n; };
  w.done = async () => {
    for (const x of w.watchers) await x.stop().catch(() => {});
    for (const x of w.workers) x.stop();
    for (const x of w.coordinators) await x.stop().catch(() => {});
    for (const b of ['coordinator', 'shardmap']) { try { if (await k.bus.kvExists(b)) await (await k.bus.kv(b, { bindOnly: true })).destroy(); } catch (_) {} }
    await k.close();
  };
  return w;
}

test('(i) over a real bus: slow acks from one fake worker turn it colour, ONE coord.warnings goes out, and the coordinator\'s warm-spare count rises', async t => {
  const w = await world(); if (!w) return skip(t);
  try {
    const coord = createCoordinator({ bus: w.bus, id: 'c1' }); w.coordinators.push(coord); await coord.start();
    assert.equal(coord.desiredSpares(), 1, 'spares.count before any warning');
    const watcher = createHealthWatcher({ bus: w.bus }); w.watchers.push(watcher); await watcher.start();
    const warnings = [], rows = []; w.bus.subscribe('coord.warnings', env => warnings.push(env.body)); w.bus.subscribe('health.worker.>', (env, subject) => rows.push([subject, env.body.level]));
    const ws = ['w1', 'w2', 'w3'].map(id => createFakeWorker({ bus: w.bus, id })); w.workers.push(...ws);
    for (let i = 0; i < 24; i++) { w.tick(); await wait(15); }
    assert.ok(await until(() => watcher.levels().w1 === 'green' && watcher.levels().w3 === 'green', 2000), 'all green on a quiet fleet'); assert.equal(warnings.length, 0);
    ws[0].setDelay(40);                                                   // w1 now acks 40 ms after the tick: its own baseline was a few ms
    for (let i = 0; i < 14; i++) { w.tick(); await wait(70); }
    assert.ok(await until(() => ['orange', 'red'].includes(watcher.levels().w1), 3000), 'w1 is orange or red: ' + JSON.stringify(watcher.levels()));
    assert.equal(watcher.levels().w2, 'green'); assert.equal(watcher.levels().w3, 'green');
    assert.ok(await until(() => warnings.length >= 1, 2000)); await wait(100);
    assert.equal(warnings.length, 1, 'exactly one pre-copy request'); assert.deepEqual(warnings[0].workers, ['w1']);
    assert.ok(await until(() => coord.desiredSpares() === 2, 2000), 'the coordinator read it: one more warm spare wanted (spares.count 1 + spares.perWarning 1)');
    assert.ok(rows.some(([s, l]) => s === 'health.worker.w1' && l === 'green'), 'rows were published on the way');
  } finally { await w.done(); }
});

test('(j) over a real bus: all workers slow with a deep validator queue -> hold and degrade flags reach the bus', async t => {
  const w = await world({ 'workers.max': 3, 'health.confirmTicks': 2, 'health.ingestQueueDepth': 20 }); if (!w) return skip(t);
  try {
    const watcher = createHealthWatcher({ bus: w.bus }); w.watchers.push(watcher); await watcher.start();
    const holds = [], degrades = [], warnings = [];
    w.bus.subscribe('coord.hold.workers', env => holds.push(env.body)); w.bus.subscribe('health.degrade', env => degrades.push(env.body)); w.bus.subscribe('coord.warnings', env => warnings.push(env.body));
    const ws = ['w1', 'w2', 'w3'].map(id => createFakeWorker({ bus: w.bus, id })); w.workers.push(...ws);
    for (let i = 0; i < 24; i++) { w.tick(); await wait(15); }
    for (const x of ws) x.setDelay(30);
    const report = () => w.bus.publish('service.health.validator.v1', w.bus.envelope({ id: 'sh.v1.' + Math.random(), source: 'validator#v1', body: { service: 'validator', copyId: 'v1', state: 'live', queueDepth: 500 } }));
    for (let i = 0; i < 16; i++) { report(); w.tick(); await wait(70); }
    assert.ok(await until(() => holds.length >= 1, 3000), 'a hold went out');
    assert.equal(holds[0].active, true); assert.equal(holds[0].stopAt, 3); assert.equal(degrades[0].active, true); assert.equal(degrades[0].step, 1);
    assert.equal(warnings.length, 0, 'and nobody was warned');
  } finally { await w.done(); }
});

test('(k) stop() during start() leaves no subscription; a stopped watcher ignores everything', async t => {
  const w = await world(); if (!w) return skip(t);
  try {
    const seen = []; w.bus.subscribe('health.worker.>', (env, s) => seen.push(s));
    for (let i = 0; i < 3; i++) {
      const watcher = createHealthWatcher({ bus: w.bus }); w.watchers.push(watcher);
      const starting = watcher.start(); const stopping = watcher.stop(); await Promise.all([starting, stopping]);
      const fw = createFakeWorker({ bus: w.bus, id: 'x' + i }); w.workers.push(fw);
      for (let n = 0; n < 4; n++) { w.tick(); await wait(10); }
      assert.deepEqual(watcher.levels(), {}, 'it heard nothing'); assert.equal(watcher.metrics().ticks, 0);
    }
    await wait(100); assert.equal(seen.length, 0, 'and said nothing');
    const again = createHealthWatcher({ bus: w.bus }); w.watchers.push(again); await again.start(); w.workers.push(createFakeWorker({ bus: w.bus, id: 'y' }));
    for (let n = 0; n < 4; n++) { w.tick(); await wait(20); }
    assert.ok(await until(() => again.metrics().ticks >= 3 && again.metrics().acks >= 1, 2000), 'a watcher that was not stopped does work');
    await again.stop(); const ticks = again.metrics().ticks; w.tick(); await wait(50); assert.equal(again.metrics().ticks, ticks, 'stopped: deaf');
  } finally { await w.done(); }
});
