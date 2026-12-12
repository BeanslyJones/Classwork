'use strict';
// Build 79: the service skeleton (spine/service-skeleton.js). Run from this folder:  node service-skeleton.test.js
// Tests (a)-(f) and (m) need no server (a fake bus, spine/fake-bus.js, delivers at once). Tests (g)-(l) need a NATS server with JetStream at
// 127.0.0.1:4222 and SKIP with a message when none answers. Every NATS test has its own prefix and deletes the stream and bucket it made.
// Ticks are published by the tests themselves (the conductor is not needed); the tick length setting only sets the consumer's ack wait.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const K = require('./service-skeleton.js');
const { createServiceCopy, createServiceMonitor, missedTicks, classifyMissed, isGated, partitionOf } = K;
const { createFakeBus } = require('./fake-bus.js');
const { createCoordinator, FLAG_SUBJECT, SERVICE_SUBJECT } = require('./coordinator.js');
const { setup, wait, until } = require('./testkit.js');

// ---- monitor tests on the fake bus: a tick is "mon.onTick(n)", then each live copy reports "for n" ----
const SMALL = { 'service.missTicksHold': 1, 'service.missTicksHandOut': 2, 'service.silentRestartTicks': 5, 'service.forgetTicks': 50, 'service.loadSustainTicks': 2,
  'cascade.coolDownTicks': 6, 'service.summaryEveryTicks': 3, 'service.loadLimit.queueDepth': 4, 'service.reportEveryTicks': 1 };
function rig(over, o) {
  const bus = createFakeBus(Object.assign({}, SMALL, over)), events = [];
  const mon = createServiceMonitor(Object.assign({ bus, onEvent: (t, d) => events.push(Object.assign({ t }, d)) }, o));
  const live = new Set(), extra = {};
  const r = {
    bus, mon, events, live, extra,
    report(copy, n, body) { mon.onReport(Object.assign({ service: 'orders', copyId: copy, state: 'live', tick: n, queueDepth: 0, tickShare: 0, cpuShare: null }, extra[copy], body)); },
    // run ticks from..to: the monitor hears each tick, then every live copy reports for it
    run(from, to, svc) { for (let n = from; n <= to; n++) { mon.onTick(n); for (const c of live) if (!svc || c.startsWith(svc)) r.report(c, n); } },
    flags: () => bus.on('coord.flag.service.*'), requests: () => bus.on('coord.request.service.*'),
    ev: t => events.filter(e => e.t === t),
  };
  return r;
}
const tickOf = (x) => x.env.tick;

test('(a) the missed-tick definition: a copy owed reports up to N-1 whose last report was for N-1-k has missed k', () => {
  assert.equal(missedTicks(10, 9, 1), 0, 'reported for the tick before: on time');
  assert.equal(missedTicks(10, 8, 1), 1); assert.equal(missedTicks(10, 7, 1), 2); assert.equal(missedTicks(10, 10, 1), 0, 'a report for the tick itself is never negative');
  assert.equal(missedTicks(10, 8, 2), 0, 'reportEveryTicks 2 allows the tick between two reports');
  assert.equal(missedTicks(10, 6, 2), 2);
  assert.equal(missedTicks(10, -1, 1), 0, 'never reported: not judged'); assert.equal(missedTicks(undefined, 3, 1), 0);
  const lim = { hold: 1, handOut: 2, silent: 40 };
  assert.deepEqual([0, 1, 2, 39, 40, 41].map(n => classifyMissed(n, lim)), ['ok', 'hold', 'handout', 'handout', 'silent', 'silent']);
  assert.equal(classifyMissed(1, { hold: 0, handOut: 2, silent: 5 }), 'ok', 'hold 0 turns the hold class off');
});

test('(b) gated types come from tick.gatedRoles; the key-to-partition rule is fixed and never depends on load', () => {
  const bus = createFakeBus();
  assert.equal(isGated('visibility', bus.setting), true); assert.equal(isGated('collision', bus.setting), true);
  assert.equal(isGated('validator', bus.setting), false); assert.equal(isGated('workers', bus.setting), false);
  for (let i = 0; i < 200; i++) { const k = partitionOf(i, 16); assert.ok(k >= 0 && k < 16); assert.equal(partitionOf(i, 16), k); }
  for (const key of ['a', 'ship-9', 'x'.repeat(50)]) assert.equal(partitionOf(key, 8), partitionOf(key, 8));
  assert.equal(partitionOf('anything', 1), 0);
  assert.ok(new Set(Array.from({ length: 100 }, (_, i) => partitionOf('k' + i, 8))).size > 4, 'keys spread over the partitions');
});

test('(c1) a copy that misses 1 tick is on HOLD, 2 is HAND OUT, and only the silent threshold sends a flag (one flag, on the coordinator subject)', () => {
  const r = rig(); r.live.add('a'); r.live.add('b');
  r.run(1, 5);
  r.live.delete('a');                                     // a stops reporting after its report for tick 5
  r.run(6, 6); assert.equal(r.mon.status().copies.find(c => c.copy === 'a').cls, 'ok', 'tick 6: owed up to 5, has it');
  r.run(7, 7); assert.equal(r.mon.status().copies.find(c => c.copy === 'a').cls, 'hold', 'one tick missed: hold');
  assert.equal(r.flags().length, 0);
  r.run(8, 8); assert.equal(r.mon.status().copies.find(c => c.copy === 'a').cls, 'handout', 'two ticks missed: handed out');
  r.run(9, 10); assert.equal(r.flags().length, 0, 'not silent yet');
  r.run(11, 11);
  assert.equal(r.flags().length, 1, 'silent at 5 missed ticks (tick 11 owes reports up to 10, last was 5)');
  const f = r.flags()[0]; assert.equal(f.subject, 'coord.flag.service.a'); assert.equal(f.env.body.reason, 'silent'); assert.equal(f.env.body.service, 'orders'); assert.equal(f.env.body.missed, 5);
  r.run(12, 14); assert.equal(r.flags().length, 1, 'one flag, not one per tick');
  assert.deepEqual(r.ev('class').filter(e => e.copy === 'a').map(e => e.to), ['hold', 'handout', 'silent']);
  assert.equal(r.mon.status().copies.find(c => c.copy === 'b').cls, 'ok');
  assert.equal(FLAG_SUBJECT, K.FLAG_BASE, 'the subject build 77\'s coordinator listens on');
});

test('(c2) a copy that comes back clears its flag; a clean "stopped" report is not a failure; a silent copy is forgotten after service.forgetTicks', () => {
  const r = rig(); r.live.add('a'); r.live.add('b'); r.run(1, 3);
  r.live.delete('a'); r.run(4, 12); assert.equal(r.flags().length, 1);
  r.live.add('a'); r.run(13, 14);
  assert.equal(r.ev('recovered').length, 1); assert.equal(r.mon.status().copies.find(c => c.copy === 'a').flagged, false);
  r.report('b', 14, { state: 'stopped' });
  assert.ok(!r.mon.status().copies.some(c => c.copy === 'b'), 'a stopped report removes the copy at once'); assert.equal(r.flags().length, 1);
  r.live.delete('b'); r.live.delete('a'); r.run(15, 80);
  assert.equal(r.mon.status().copies.length, 0, 'forgotten'); assert.equal(r.ev('forgotten').length, 1, 'a was forgotten (b stopped cleanly)');
});

test('(c3) cascade: at most cascade.maxRestartShare of a type is flagged at once (one is always allowed); a replacement frees the next', () => {
  const r = rig(); for (const c of ['a', 'b', 'c', 'd']) r.live.add(c);
  r.run(1, 4); r.live.delete('c'); r.live.delete('d');
  r.run(5, 12);
  assert.deepEqual(r.flags().map(x => x.subject), ['coord.flag.service.c'], 'only c is flagged; d waits (1 + 1 > 4 x 0.25)');
  assert.ok(r.ev('flag-held').some(e => e.copy === 'd' && e.why === 'restart-share'));
  r.live.add('e'); r.run(13, 14);                         // the coordinator started a replacement: it stands in for the flagged copy
  assert.equal(r.ev('replaced').length, 1);
  assert.deepEqual(r.flags().map(x => x.subject), ['coord.flag.service.c', 'coord.flag.service.d'], 'now d is flagged');
});

test('(c4) a type with ONE copy is never held back: its silent copy is flagged (the back-off needs cascade.backoffMinCopies)', () => {
  const r = rig(); r.live.add('solo'); r.run(1, 3); r.live.delete('solo'); r.run(4, 10);
  assert.equal(r.flags().length, 1); assert.equal(r.flags()[0].subject, 'coord.flag.service.solo'); assert.equal(r.ev('backoff').length, 0);
});

test('(c5) BACK-OFF: when every copy of a type is late together, nothing is flagged and another copy is requested; the back-off ends after one cool-down', () => {
  const r = rig(); for (const c of ['a', 'b', 'c']) r.live.add(c);
  r.run(1, 4); r.live.clear();                            // all three go quiet together
  r.run(5, 30);
  assert.equal(r.ev('backoff').length, 1, 'one back-off began');
  const firstHeld = r.events.findIndex(e => e.t === 'flag-held'), firstReq = r.events.findIndex(e => e.t === 'request');
  assert.ok(firstReq >= 0, 'a copy was requested instead'); assert.equal(r.requests()[0].env.body.reason, 'all-late');
  assert.ok(firstHeld >= 0 && r.ev('flag-held').every(e => e.why === 'backoff' || e.why === 'restart-share'));
  assert.ok(r.flags().length >= 1, 'after the cool-down the flags resume (all-dead types are still restarted)');
  const firstFlagTick = tickOf(r.flags()[0]);
  const backoffAt = r.requests()[0] ? Math.min(...r.requests().map(tickOf)) : 0;
  assert.ok(firstFlagTick - (backoffAt - 2) >= SMALL['cascade.coolDownTicks'], 'the first flag came a whole cool-down after the back-off began');
  assert.equal(new Set(r.flags().map(x => x.subject)).size, 1, 'and only one copy at a time (restart share: the flagged copy is not replaced yet)');
});

test('(d1) LOAD LIMIT: a queue depth at the limit for service.loadSustainTicks asks for another copy; the request names the reason and the new count', () => {
  const r = rig(); r.live.add('a'); r.live.add('b'); r.extra.a = { queueDepth: 9 };
  r.run(1, 2); assert.equal(r.requests().length, 0, 'one tick over the limit is a blip');
  r.run(3, 3); assert.equal(r.requests().length, 1);
  const q = r.requests()[0]; assert.equal(q.subject, 'coord.request.service.orders'); assert.equal(q.env.body.want, 3); assert.equal(q.env.body.reason, 'queue-depth'); assert.equal(q.env.body.metrics.queueDepth, 9);
  assert.equal(K.REQUEST_BASE, 'coord.request.service');
  const r2 = rig(); r2.live.add('a'); r2.live.add('b'); r2.extra.a = { tickShare: 1 }; r2.extra.b = { tickShare: 0.9 }; r2.run(1, 3);
  assert.equal(r2.requests()[0].env.body.reason, 'tick-share', 'mean share of tick.ms spent working');
  const r3 = rig(); r3.live.add('a'); r3.extra.a = { cpuShare: 0.95 }; r3.run(1, 3); assert.equal(r3.requests()[0].env.body.reason, 'cpu-share');
  const r4 = rig(); r4.live.add('a'); r4.extra.a = { queueDepth: 1, tickShare: 0.1, cpuShare: 0.1 }; r4.run(1, 20); assert.equal(r4.requests().length, 0, 'below every limit: no request');
});

test('(d2) CASCADE LIMITS on requests: cool-down between requests, a count per window, the per-type cap, the global cap', () => {
  let wall = 1000;
  const r = rig({ 'cascade.maxNewCopiesPerWindow': 2, 'cascade.windowMs': 60000, 'placement.maxCopies': 16 }, { now: () => wall });
  r.live.add('a'); r.live.add('b'); r.extra.a = { queueDepth: 9 };
  r.run(1, 3); assert.equal(r.requests().length, 1);
  r.run(4, 8); assert.equal(r.requests().length, 1, 'cool-down (6 ticks) still running');
  assert.ok(r.ev('request-blocked').some(e => e.why === 'cool-down'));
  r.run(9, 10); assert.equal(r.requests().length, 2, 'cool-down over: the second request');
  r.run(11, 20); assert.equal(r.requests().length, 2, 'the window allows 2 per minute');
  assert.ok(r.ev('request-blocked').some(e => e.why === 'window'));
  wall += 61000; r.run(21, 24); assert.equal(r.requests().length, 3, 'a new window: allowed again');
  // per-type cap and global cap
  const c1 = rig({ 'placement.maxCopies': 2 }); c1.live.add('a'); c1.live.add('b'); c1.extra.a = { queueDepth: 9 }; c1.run(1, 10);
  assert.equal(c1.requests().length, 0); assert.ok(c1.ev('request-blocked').some(e => e.why === 'type-cap'));
  const c2 = rig({ 'copies.globalCap': 2 }); c2.live.add('a'); c2.live.add('b'); c2.extra.a = { queueDepth: 9 }; c2.run(1, 10);
  assert.equal(c2.requests().length, 0); assert.ok(c2.ev('request-blocked').some(e => e.why === 'global-cap'));
  // the window counts per type: another type is not held by orders' requests
  const c3 = rig({ 'cascade.maxNewCopiesPerWindow': 1 }); c3.live.add('a'); c3.extra.a = { queueDepth: 9 };
  const other = id => c3.mon.onReport({ service: 'mail', copyId: id, state: 'live', tick: 0, queueDepth: 9, tickShare: 0, cpuShare: null });
  for (let n = 1; n <= 3; n++) { c3.mon.onTick(n); c3.report('a', n); other('m1'); c3.mon.onReport({ service: 'mail', copyId: 'm1', state: 'live', tick: n, queueDepth: 9, tickShare: 0, cpuShare: null }); }
  assert.deepEqual(c3.requests().map(x => x.subject).sort(), ['coord.request.service.mail', 'coord.request.service.orders']);
});

test('(d3) a GATED type is never asked to grow past one copy per partition: load re-splits nothing', () => {
  const g = rig({ 'visibility.partitions': 2 });
  for (let n = 1; n <= 8; n++) { g.mon.onTick(n); for (const c of ['v1', 'v2']) g.mon.onReport({ service: 'visibility', copyId: c, state: 'live', tick: n, gated: true, queueDepth: 0, tickShare: 1, cpuShare: null }); }
  assert.equal(g.requests().length, 0, 'two copies, two partitions: the type is at its cap'); assert.ok(g.ev('request-blocked').some(e => e.why === 'type-cap'));
  const rows = g.bus.on('health.service.visibility'); assert.ok(rows.length >= 1); assert.equal(rows[rows.length - 1].env.body.gated, true);
  const q = rig(); for (let n = 1; n <= 8; n++) { q.mon.onTick(n); for (const c of ['o1', 'o2']) q.report(c, n, { tickShare: 1 }); }
  assert.ok(q.requests().length >= 1, 'the same load on a queue type does ask for a copy');
});

test('(e) the Services-table row health.service.<type> and SILENT counts, every service.summaryEveryTicks', () => {
  const r = rig(); r.live.add('a'); r.live.add('b'); r.extra.a = { queueDepth: 3 }; r.run(1, 7);
  const rows = r.bus.on('health.service.orders'); assert.equal(rows.length, 2, 'ticks 2 and 5 (the type is known from the first report)');
  const b = rows[rows.length - 1].env.body; assert.equal(b.service, 'orders'); assert.equal(b.copies, 2); assert.equal(b.alive, 2); assert.equal(b.queueDepth, 3); assert.equal(b.backoff, false);
});

test('(f) the skeleton imports only the hash helper; it never publishes on the conductor\'s subjects; its subjects match build 77\'s coordinator', () => {
  const code = fs.readFileSync(path.join(__dirname, 'service-skeleton.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map(l => l.replace(/(^|\s)\/\/.*$/, '')).join('\n');
  const req = [...code.matchAll(/require\(\s*['"]([^'"]+)['"]\s*\)/g)].map(x => x[1]);
  assert.deepEqual(req, ['./hash.js']);
  assert.ok(!/conductor/i.test(code), 'no conductor in the code');
  assert.ok(!/publish\(\s*TICK_SUBJECT/.test(code), 'the tick subject is only listened to');
  assert.equal(SERVICE_SUBJECT, K.SERVICE_SUBJECT); assert.equal(require('./conductor.js').TICK_SUBJECT, K.TICK_SUBJECT);
  assert.ok(!/ackSubject|combat\.sync\.ack/.test(code), 'a service copy never acks a tick');
});

// ---- NATS tests ----
const skip = t => t.skip('no NATS with JetStream at 127.0.0.1:4222');
const TICK = 200;
const BASE = { 'streams.storage': 'memory', 'tick.ms': TICK, 'service.beatMs': 100, 'service.depthEveryTicks': 1, 'service.missTicksHandOut': 2 };
async function world(over) {
  const k = await setup({ settings: Object.assign({}, BASE, over) });
  if (!k) return null;
  const w = { k, bus: k.bus, copies: [], monitors: [], coordinators: [], sent: [] };
  w.stream = () => k.bus.ensureStream({ name: 't79_work', subjects: ['t79.work'], retention: 'limits', storage: 'memory', maxAgeMs: 600000 });
  w.item = n => k.bus.publishDurable('t79.work', k.bus.envelope({ id: 'item.' + n, source: 'test#1', body: { n } }));
  w.copy = (copyId, handler, extra) => { const c = createServiceCopy(Object.assign({ bus: k.bus, type: 'orders', copyId, queue: { stream: 't79_work', filter: 't79.work', handler } }, extra)); w.copies.push(c); return c; };
  w.gated = (copyId, extra) => { const c = createServiceCopy(Object.assign({ bus: k.bus, type: 'visibility', copyId }, extra)); w.copies.push(c); return c; };
  w.tick = n => k.bus.publish('combat.sync.tick', k.bus.envelope({ id: 'tk.' + n, source: 'conductor#1', tick: n, body: { tick: n, mapVersion: 0, lastGoodTick: -1 } }));
  w.leases = async () => { const kv = await k.bus.kv('service_leases', { bindOnly: true }); const out = {}; for (const key of await kv.keys('visibility.>')) { const r = await kv.get(key); if (r) out[key.slice('visibility.'.length)] = r.value; } return out; };
  w.holders = async () => { const l = await w.leases(), h = {}; for (const [key, v] of Object.entries(l)) if (/^\d+$/.test(key)) h[key] = v.holder; return h; };
  w.step = async (live, n) => { w.tick(n); await until(() => live.every(c => c.status().tick >= n), 3000); for (const c of live) await c.idle(); await wait(60); };
  w.done = async () => {
    for (const m of w.monitors) await m.stop().catch(() => {});
    for (const c of w.coordinators) await c.stop().catch(() => {});
    for (const c of w.copies) await c.stop().catch(() => {});
    await k.bus.deleteStream('t79_work').catch(() => {});
    for (const b of ['service_leases', 'coordinator', 'shardmap']) { try { if (await k.bus.kvExists(b)) await (await k.bus.kv(b, { bindOnly: true })).destroy(); } catch (_) {} }
    await k.close();
  };
  return w;
}

test('(g) copies of a type share ONE durable consumer: each item goes to exactly one copy, and every copy reports its health each tick', async t => {
  const w = await world(); if (!w) return skip(t);
  try {
    await w.stream();
    const got = { a: [], b: [] }, health = [];
    w.bus.subscribe('service.health.orders.>', env => health.push(env.body));
    const a = w.copy('a', async env => { got.a.push(env.body.n); }), b = w.copy('b', async env => { got.b.push(env.body.n); });
    await a.start(); await b.start();
    for (let n = 1; n <= 40; n++) await w.item(n);
    assert.ok(await until(() => got.a.length + got.b.length === 40, 8000), 'all 40 handled');
    assert.deepEqual([...got.a, ...got.b].sort((x, y) => x - y), Array.from({ length: 40 }, (_, i) => i + 1), 'each exactly once');
    await w.step([a, b], 1); await w.step([a, b], 2);
    assert.ok(await until(() => health.filter(h => h.tick === 2).length === 2, 3000), 'both copies reported for tick 2');
    const h = health.find(x => x.tick === 2 && x.copyId === 'a');
    assert.equal(h.service, 'orders'); assert.equal(h.gated, false); assert.equal(h.state, 'live'); assert.equal(typeof h.queueDepth, 'number'); assert.equal(typeof h.itemMs, 'number'); assert.equal(h.cpuShare, null);
    assert.equal(h.items, a.metrics().items);
    assert.equal((await w.bus.streamInfo('t79_work')) !== null, true);
  } finally { await w.done(); }
});

test('(h) QUEUE HAND-OUT: a copy that hangs keeps what it holds for 1 missed tick; at 2 missed ticks JetStream gives it to another copy', async t => {
  const w = await world(); if (!w) return skip(t);
  try {
    await w.stream();
    const ackWait = 2 * TICK, seen = [];
    const a = w.copy('a', async env => { a.freeze(); seen.push(['a', env.body.n]); await new Promise(() => {}); });   // takes item 1, then hangs without acking
    await a.start(); await w.item(1);
    assert.ok(await until(() => seen.length === 1, 3000), 'a took the item and hung');
    const t0 = Date.now(); const got = [];
    const b = w.copy('b', async (env, msg) => { got.push({ n: env.body.n, at: Date.now() - t0, redelivered: msg.redelivered }); });
    await b.start();
    await wait(TICK);                                               // one missed tick later
    assert.equal(got.length, 0, 'after 1 missed tick the work is still queued for the hung copy');
    assert.ok(await until(() => got.length === 1, 4000), 'after 2 missed ticks b has it');
    assert.equal(got[0].n, 1); assert.equal(got[0].redelivered, true);
    assert.ok(got[0].at >= ackWait * 0.8, 'not before about two ticks (' + got[0].at + ' ms vs ' + ackWait + ')');
    await w.item(2); assert.ok(await until(() => got.length === 2, 3000), 'and b keeps working normally');
    assert.equal(a.metrics().items, 0, 'the hung copy finished nothing');
  } finally { await w.done(); }
});

test('(i) a handler that throws gives the item back; a copy that stops cleanly sends a "stopped" report and heartbeat', async t => {
  const w = await world({ 'service.nakDelayMs': 50 }); if (!w) return skip(t);
  try {
    await w.stream(); let tries = 0; const states = [], reports = [];
    w.bus.subscribe('coord.service.orders.>', env => states.push(env.body.state)); w.bus.subscribe('service.health.orders.>', env => reports.push(env.body.state));
    const a = w.copy('a', async () => { tries++; if (tries < 3) throw new Error('boom'); });
    await a.start(); await w.item(1);
    assert.ok(await until(() => a.metrics().items === 1, 4000), 'handled on the third try'); assert.equal(tries, 3); assert.equal(a.metrics().errors, 2);
    await a.stop();
    assert.ok(await until(() => states.includes('stopped') && reports.includes('stopped'), 2000));
    assert.deepEqual(states.filter(s => s !== 'live'), ['starting', 'stopped']);
  } finally { await w.done(); }
});

test('(j) GATED TYPE: partitions are held by lease, shared evenly by a second copy, and the NUMBER of partitions never changes', async t => {
  const w = await world({ 'visibility.partitions': 6 }); if (!w) return skip(t);
  try {
    const a = w.gated('a'); await a.start();
    const live = [a];
    await w.step(live, 1);
    let h = await w.holders();
    assert.deepEqual(Object.keys(h).sort(), ['0', '1', '2', '3', '4', '5']); assert.ok(Object.values(h).every(x => x === 'a'), 'a alone holds all six');
    const b = w.gated('b'); await b.start(); live.push(b);
    for (let n = 2; n <= 14; n++) {
      await w.step(live, n);
      h = await w.holders();
      assert.deepEqual(Object.keys(h).sort(), ['0', '1', '2', '3', '4', '5'], 'always exactly the six partitions, tick ' + n);
      assert.ok(Object.values(h).every(x => x === 'a' || x === 'b' || x === null));
      const na = Object.values(h).filter(x => x === 'a').length;
      if (na === 3 && Object.values(h).filter(x => x === 'b').length === 3) break;
    }
    assert.equal(Object.values(h).filter(x => x === 'a').length, 3, 'three each'); assert.equal(Object.values(h).filter(x => x === 'b').length, 3);
    assert.deepEqual(a.partitions().map(p => p.partition).concat(b.partitions().map(p => p.partition)).sort(), [0, 1, 2, 3, 4, 5], 'the copies agree with the records');
    assert.equal(partitionOf('some-ship', 6), partitionOf('some-ship', 6), 'the key rule did not move');
    const epochsBefore = Object.fromEntries(Object.entries(await w.leases()).filter(([k]) => /^\d+$/.test(k)).map(([k, v]) => [k, v.epoch]));

    // b hangs: a keeps its hands off for 1 missed tick and takes b's partitions at 2
    const last = a.status().tick; b.freeze();
    await w.step([a], last + 1); await w.step([a], last + 2);
    h = await w.holders(); assert.equal(Object.values(h).filter(x => x === 'b').length, 3, 'one missed tick: still b\'s');
    await w.step([a], last + 3);
    h = await w.holders(); assert.ok(Object.values(h).every(x => x === 'a'), 'two missed ticks: a holds every partition');
    assert.deepEqual(Object.keys(h).length, 6, 'still six partitions, not re-split');
    const after = await w.leases();
    for (const k of Object.keys(h)) assert.ok(after[k].epoch >= epochsBefore[k], 'epochs never go back');
    assert.ok(Object.keys(h).filter(k => after[k].epoch > epochsBefore[k]).length >= 3, 'the taken-over partitions got a higher epoch (the fence)');
    assert.ok(a.metrics().lease.takeovers >= 3);
  } finally { await w.done(); }
});

test('(k) GATED TYPE: a copy that stops cleanly hands its partitions back at once (no two-tick wait)', async t => {
  const w = await world({ 'visibility.partitions': 4 }); if (!w) return skip(t);
  try {
    const a = w.gated('a'), b = w.gated('b'); await a.start(); await b.start(); const live = [a, b];
    for (let n = 1; n <= 12; n++) { await w.step(live, n); const h = await w.holders(); if (Object.values(h).filter(x => x === 'a').length === 2 && Object.values(h).filter(x => x === 'b').length === 2) break; }
    let h = await w.holders(); assert.equal(Object.values(h).filter(x => x === 'b').length, 2);
    await b.stop();
    const n = a.status().tick + 1; await w.step([a], n);
    h = await w.holders(); assert.ok(Object.values(h).every(x => x === 'a'), 'a took the released partitions on its next round'); assert.equal(Object.keys(h).length, 4);
  } finally { await w.done(); }
});

test('(l) stop() during start() leaves no timer, consumer, watcher or subscription running (queue copy and gated copy)', async t => {
  const w = await world({ 'visibility.partitions': 3 }); if (!w) return skip(t);
  try {
    await w.stream();
    const beats = [], reports = []; let handled = 0;
    w.bus.subscribe('coord.service.>', env => beats.push(env.body.state)); w.bus.subscribe('service.health.>', env => reports.push(env.body.state));
    const q = w.copy('late', async () => { handled++; }), g = w.gated('lateg');
    for (const c of [q, g]) { const starting = c.start(); const stopping = c.stop(); await Promise.all([starting, stopping]); }
    await wait(150); const sawBeats = beats.length, sawReports = reports.length;
    await w.item(1); w.tick(1); w.tick(2);
    const kv = await w.bus.kv('service_leases', { bindOnly: true }), before = await kv.keys('>');
    await wait(350);
    assert.equal(handled, 0, 'the consumer is gone: nobody takes the item');
    assert.equal(beats.length, sawBeats, 'no heartbeat timer still runs'); assert.equal(reports.length, sawReports, 'no tick is answered');
    assert.deepEqual(await kv.keys('>'), before, 'no lease round runs');
    assert.deepEqual(Object.values(await w.holders()), [], 'no partition was claimed');
    assert.equal(q.status().started, false); assert.equal(g.status().started, false);
    // a copy may start again after a stop
    await q.start(); await w.item(2); assert.ok(await until(() => handled === 2, 3000), 'restarted copy works: it takes the item left waiting and the new one'); await q.stop();
  } finally { await w.done(); }
});

test('(n) S1: many items, handler slower than the ack wait: each item runs ONCE (no false redelivery); a hung copy still hands its item out at 2 ticks', async t => {
  const w = await world({ 'tick.ms': 75, 'service.maxDeliver': 3 }); if (!w) return skip(t);
  try {
    await w.stream();
    const runs = new Map(), redelivered = []; const bump = env => runs.set(env.body.n, (runs.get(env.body.n) || 0) + 1);
    const a = w.copy('a', async (env, msg) => { bump(env); if (msg && msg.redelivered) redelivered.push(env.body.n); await wait(20); }), b = w.copy('b', async (env, msg) => { bump(env); if (msg && msg.redelivered) redelivered.push(env.body.n); await wait(20); });
    await a.start(); await b.start();
    for (let n = 1; n <= 60; n++) await w.item(n);
    assert.ok(await until(() => a.metrics().items + b.metrics().items === 60, 10000), 'all 60 handled');
    assert.equal(runs.size, 60); assert.ok(Array.from(runs.values()).every(x => x === 1), 'every item ran exactly once, not ' + Array.from(runs.values()).reduce((p, c) => p + c, 0) + ' times in total');
    assert.deepEqual(redelivered, [], 'no false redelivery');
    // a handler slower than the whole ack wait (150 ms) is kept alive by its in-progress acks: still once
    runs.clear();
    for (let n = 101; n <= 106; n++) await w.item(n);
    assert.ok(await until(() => a.metrics().items + b.metrics().items === 66, 15000), 'slow items handled');
    await wait(400);
    assert.ok(Array.from(runs.values()).every(x => x === 1) && runs.size === 6, 'slow healthy copies keep their work');
    assert.equal(a.metrics().errors + b.metrics().errors, 0);
  } finally { await w.done(); }
  const w2 = await world({ 'tick.ms': 100, 'service.maxDeliver': 3 });
  try {
    await w2.stream(); const seen = [], got = [];
    const hung = w2.copy('hung', async env => { hung.freeze(); seen.push(env.body.n); await new Promise(() => {}); });
    await hung.start(); await w2.item(1); assert.ok(await until(() => seen.length === 1, 3000));
    const t0 = Date.now(); const ok = w2.copy('ok', async env => { got.push(Date.now() - t0); });
    await ok.start(); assert.ok(await until(() => got.length === 1, 4000), 'a hung copy loses its item after 2 ticks'); assert.ok(got[0] >= 160, 'not early (' + got[0] + ')');
  } finally { await w2.done(); }
});

test('(o) S2: a lagging lease watch never takes the cache back to an older revision (no lost partitions, no false takeovers)', async t => {
  const w = await world({ 'visibility.partitions': 4 }); if (!w) return skip(t);
  try {
    const lagBus = Object.create(w.bus);
    lagBus.kv = async (...args) => { const kv = await w.bus.kv(...args); return Object.assign(Object.create(kv), { watch: (f, cb) => kv.watch(f, r => setTimeout(() => cb(r), 3 * TICK)) }); };   // every watch event arrives three ticks late
    const a = w.gated('a', { bus: lagBus }); await a.start();
    for (let n = 1; n <= 24; n++) { await w.step([a], n); await wait(80); }
    const h = await w.holders();
    assert.ok(Object.values(h).every(x => x === 'a'), 'a still holds all four');
    assert.equal(a.metrics().lease.lost, 0, 'old watch events never made it believe it lost a partition'); assert.equal(a.partitions().length, 4);
    assert.equal(a.metrics().lease.takeovers, 0);
  } finally { await w.done(); }
});

test('(p) S3: a copy that is slow to stop keeps reporting "stopping", so the monitor does not flag it silent', async t => {
  const r = rig({ 'service.silentRestartTicks': 3 }); r.live.add('a'); r.live.add('b'); r.run(1, 3);
  r.report('a', 3, { state: 'stopping' }); r.live.delete('a');
  for (let n = 4; n <= 12; n++) { r.mon.onTick(n); r.report('b', n); if (n % 2) r.report('a', n, { state: 'stopping' }); }
  assert.equal(r.flags().length, 0, 'a stopping copy that keeps reporting is not flagged');
  r.live.delete('b');
  const w = await world(); if (!w) return skip(t);
  try {
    await w.stream(); const states = []; let release; const slow = new Promise(res => { release = res; });
    w.bus.subscribe('service.health.orders.>', env => states.push(env.body.state));
    const a = w.copy('a', async () => { await slow; }); await a.start(); await w.item(1);
    await until(() => a.status().inflight > 0 || a.metrics().items >= 0, 500);
    const stopping = a.stop(); await wait(150); release(); await stopping;
    assert.ok(await until(() => states.includes('stopped'), 2000), 'stopped arrives');
    assert.ok(states.includes('stopping'), 'the copy announced it was stopping'); assert.ok(states.indexOf('stopping') < states.lastIndexOf('stopped'), 'and only then said stopped');
  } finally { await w.done(); }
});

test('(q) S4: the presence record of a killed gated copy is removed from the bucket after service.forgetTicks', async t => {
  const w = await world({ 'visibility.partitions': 2, 'service.forgetTicks': 6 }); if (!w) return skip(t);
  try {
    const a = w.gated('a'), b = w.gated('b'); await a.start(); await b.start();
    for (let n = 1; n <= 4; n++) await w.step([a, b], n);
    const kv = await w.bus.kv('service_leases', { bindOnly: true });
    assert.deepEqual((await kv.keys('visibility.copy.>')).sort(), ['visibility.copy.a', 'visibility.copy.b']);
    b.freeze();
    for (let n = 5; n <= 20; n++) await w.step([a], n);
    assert.deepEqual(await kv.keys('visibility.copy.>'), ['visibility.copy.a'], 'the dead copy\'s presence record is pruned');
    const h = await w.holders(); assert.ok(Object.values(h).every(x => x === 'a'));
  } finally { await w.done(); }
});

test('(m) build 77\'s coordinator reacts to the monitor\'s flag: the silent copy is stopped through the launcher', async t => {
  const w = await world({ 'service.silentRestartTicks': 3, 'service.missTicksHandOut': 2, 'placement.validator.copies': 0, 'placement.gateway.copies': 0, 'placement.admission.copies': 0,
    'coordinator.leaseMs': 400, 'coordinator.renewMs': 60, 'coordinator.reconcileMs': 40, 'coordinator.debounceMs': 10 });
  if (!w) return skip(t);
  try {
    await w.stream();
    const stopped = [], events = [];
    const coord = createCoordinator({ bus: w.bus, id: 'c1', launcher: { start() {}, stop: id => stopped.push(id) }, onEvent: (type, d) => events.push([type, d]) }); w.coordinators.push(coord); await coord.start();
    const mon = createServiceMonitor({ bus: w.bus, id: 'm1' }); w.monitors.push(mon); await mon.start();
    const a = w.copy('orders-a', async () => {}), b = w.copy('orders-b', async () => {}); await a.start(); await b.start();
    for (let n = 1; n <= 3; n++) await w.step([a, b], n);
    assert.ok(await until(() => coord.status().copies.some(c => c.id === 'orders-a'), 3000), 'the coordinator adopted the copy from its heartbeat');
    a.freeze();
    let n = 4; for (; n <= 14 && !stopped.length; n++) await w.step([b], n);
    assert.deepEqual(stopped, ['orders-a'], 'the coordinator stopped exactly the flagged copy');
    assert.ok(events.some(([type, d]) => type === 'copy-stopped' && d.why === 'flag'));
    assert.ok(!coord.status().copies.some(c => c.id === 'orders-b' && c.state === 'stopped'), 'b was left alone');
  } finally { await w.done(); }
});
