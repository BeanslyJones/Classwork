'use strict';
// Build 81 (step 4B): HB 10.4 checks 5, 8, 9, 10 and 11, each proven two ways: it PASSes on the real step 3 spine (a crash, a zombie, a gated copy loss), and it FAILs
// with a violation that names the broken thing when the rule is broken on purpose (test-only hooks on a virtual worker, an egress or a lasting log; one setting for check 11).
// Also: the fault injector (seeded, per subject, delay and loss), the build 80 review item H3 (what the bus carried, not only what a worker says) and the keep-ships setting.
// Needs NATS with JetStream; SKIPs when absent. Each run is a real harness run of a few seconds.
const test = require('node:test'), assert = require('node:assert/strict');
const { runScenario, formatReport } = require('./runner.js');
const { usable } = require('./world.js');
const { createFaultInjector, parseRules } = require('./fault-injector.js');
const S = require('../shared/setting-defaults.js');

const MEM = { 'streams.storage': 'memory' };
let natsOk = null;
const skip = async t => { if (natsOk === null) natsOk = (await usable()).ok; if (!natsOk) { t.skip('no NATS with JetStream at 127.0.0.1:4222'); return true; } return false; };
const run = (name, o) => runScenario(name, Object.assign({ settings: MEM }, o));
const failedIds = r => Object.keys(r.report.checks).filter(id => !r.report.checks[id].pass && !r.report.checks[id].na);
const good = r => { assert.equal(r.error, null, r.error); assert.ok(r.report, 'report'); };
const cache = new Map();
const getRun = async name => { if (!cache.has(name)) cache.set(name, await run(name)); return cache.get(name); };
const warm = S.get('test.warmupTicks'), K = warm + S.get('test.fault.firstTick'); // the tick the fault scenarios kill at
const others = ['w1', 'w3', 'w4'];
const onOthers = h => Object.fromEntries(others.map(w => [w, h]));

// ---- check 5 ----
test('check 5 passes on the real spine: w2 is killed, the conductor detects it, the takeover list is copied, its slots are simulated again within test.takeoverResumeTicks and the world loses at most test.takeoverSlowTicks', async t => {
  if (await skip(t)) return;
  const r = await getRun('kill-before-apply'); good(r);
  const c = r.report.checks['5']; assert.equal(c.pass, true, formatReport(r)); assert.equal(c.na, false);
  const e = r.report.evidence; assert.equal(e.takeovers, 1); assert.ok(e.resumedSlots >= 1, 'slots resumed: ' + e.resumedSlots);
  assert.ok(e.resumeWorst <= S.get('test.takeoverResumeTicks'), 'resume ' + e.resumeWorst); assert.ok(e.slowWorst <= S.get('test.takeoverSlowTicks') + S.get('test.timingToleranceTicks'), 'slowdown ' + e.slowWorst);
  assert.equal(r.report.facts.takeovers[0].worker, 'w2');
  for (const id of ['2', '3']) assert.equal(r.report.checks[id].pass, true, 'a crash scenario still passes check ' + id + ': ' + formatReport(r));
  assert.equal(r.pass, true, formatReport(r));
});

test('check 5 broken: the new owners own the taken-over slots but hold them for several ticks, so they resume late; the harness reports FAIL and names the slot and the worker', async t => {
  if (await skip(t)) return;
  const hold = (slot, n, since) => since >= K && n < since + S.get('test.takeoverResumeTicks') + S.get('test.takeoverSlowTicks');
  const r = await run('kill-before-apply', { hooks: onOthers({ holdSlot: hold }) }); good(r);
  // Check 3 fails too, legitimately: a held slot's ships are in no slice past the frozen window, so the ships-lost rule is also broken. Check 5 must be named.
  assert.equal(r.pass, false); assert.ok(failedIds(r).includes('5'), formatReport(r)); assert.deepEqual(failedIds(r).filter(id => id !== '5' && id !== '3'), [], 'only 5 (and 3, held ships) fail');
  const l = r.report.checks['5'].list;
  assert.ok(l.some(x => /resumed on w\d at tick \d+, \d+ ticks after detection/.test(x.what) && /^w[134]$/.test(x.worker)), 'a violation names the slot, the new owner and the delay: ' + JSON.stringify(l.slice(0, 2)));
  assert.match(formatReport(r), /^#5 .*FAIL$/m);
});

test('check 5 broken (not at all): nobody takes the dead worker\'s slots over (an empty takeover list is not enough): a slot never simulated again is a violation', async t => {
  if (await skip(t)) return;
  const r = await run('kill-before-apply', { hooks: onOthers({ holdSlot: (slot, n, since) => since >= K }) }); good(r);
  assert.ok(failedIds(r).includes('5'), formatReport(r));
  assert.ok(r.report.checks['5'].list.some(x => /was never simulated again after the takeover/.test(x.what)), JSON.stringify(r.report.checks['5'].list.slice(0, 2)));
});

// ---- check 8 ----
test('check 8 passes on the real spine across a kill: hit claims (half of them cross-slot) from the last good tick on are applied exactly once by the new owner, none lost, none doubled', async t => {
  if (await skip(t)) return;
  const r = await getRun('kill-before-apply'); good(r);
  const c = r.report.checks['8']; assert.equal(c.pass, true, formatReport(r)); const e = r.report.evidence;
  assert.ok(e.claims >= S.get('test.minClaims'), 'claims ' + e.claims); assert.ok(e.claimsCross > 0, 'cross-slot ' + e.claimsCross); assert.ok(e.claimsAcross >= S.get('test.minClaimsAcross'), 'across the kill ' + e.claimsAcross);
  for (const name of ['drain', 'zombie']) { const x = await getRun(name); good(x); assert.equal(x.report.checks['8'].pass, true, name + ': ' + formatReport(x)); } // across a planned move and across a fence
});

test('check 8 broken (lost): every worker drops the hit claims of the last good ticks, so the ships never take that damage; the harness reports FAIL and names the ship', async t => {
  if (await skip(t)) return;
  const r = await run('kill-before-apply', { hooks: onOthers({ dropClaim: c => c.tick >= K - 1 && c.tick <= K + 1 }) }); good(r);
  assert.equal(r.pass, false); assert.deepEqual(failedIds(r), ['8'], formatReport(r)); // only the claims rule is broken
  assert.ok(r.report.checks['8'].list.some(x => /ship s\d+ took \d+ damage but \d+ was due: a hit claim was lost/.test(x.what)), JSON.stringify(r.report.checks['8'].list.slice(0, 2)));
  assert.match(formatReport(r), /^#8 .*FAIL$/m);
});

test('check 8 broken (applied twice): a worker applies each claim twice and reports it once; the damage on the ship gives it away and the harness names the ship', async t => {
  if (await skip(t)) return;
  const r = await run('kill-before-apply', { hooks: { w1: { applyClaimTwice: () => true } } }); good(r);
  assert.equal(r.pass, false); assert.deepEqual(failedIds(r), ['8'], formatReport(r));
  assert.ok(r.report.checks['8'].list.some(x => /ship s\d+ took \d+ damage but only \d+ was due from valid claims/.test(x.what)), JSON.stringify(r.report.checks['8'].list.slice(0, 2)));
});

// ---- check 9 ----
test('check 9 passes on the real spine: a paused worker is resumed after its shards moved; its late slices reach the bus and are not used by any consumer (frames and worker reports are read from the bus)', async t => {
  if (await skip(t)) return;
  const r = await getRun('zombie'); good(r);
  const c = r.report.checks['9']; assert.equal(c.pass, true, formatReport(r)); assert.equal(c.na, false); const e = r.report.evidence;
  assert.ok(e.lateSlices >= S.get('test.minZombieSlices'), 'late slices of the fenced worker on the bus: ' + e.lateSlices); assert.ok(e.frames > 0 && e.usedReports > 0, 'consumers measured: ' + e.frames + ' frames, ' + e.usedReports + ' reports');
  assert.ok(r.report.facts.faults.some(f => f.kind === 'pause') && r.report.facts.faults.some(f => f.kind === 'resume'));
  assert.equal(r.pass, true, formatReport(r));
});

test('check 9 broken: the egress consumer ignores the fence and shows the zombie\'s late slices; the harness reads the frames from the bus and reports FAIL naming the worker, the tick and its lastGoodTick', async t => {
  if (await skip(t)) return;
  const r = await run('zombie', { egressHooks: { ignoreFence: true } }); good(r);
  assert.equal(r.pass, false); assert.deepEqual(failedIds(r), ['9'], formatReport(r));
  assert.ok(r.report.checks['9'].list.some(x => /egress frame: egress#1 used w2's slice of tick \d+ at tick \d+, but w2 was fenced from tick \d+ with lastGoodTick \d+/.test(x.what)), JSON.stringify(r.report.checks['9'].list.slice(0, 2)));
  assert.match(formatReport(r), /^#9 .*FAIL$/m);
});

// ---- check 10 ----
test('check 10 passes on the real spine: wrecks, custody moves and journal entries are committed only when their tick is at or below the conductor\'s lastGoodTick, also across a kill', async t => {
  if (await skip(t)) return;
  const r = await getRun('kill-before-apply'); good(r);
  const c = r.report.checks['10']; assert.equal(c.pass, true, formatReport(r)); const e = r.report.evidence;
  assert.ok(e.lasting >= S.get('test.minLasting')); for (const k of ['wreck', 'custody', 'journal']) assert.ok(e.lastingKinds.includes(k), 'kind ' + k + ' seen: ' + e.lastingKinds);
});

test('check 10 broken: the worker dies after its slice (events for tick K) but before its ack; the lasting log ignores the fence and commits that unconfirmed tick; the harness reports FAIL naming the entry, the tick and the fenced worker', async t => {
  if (await skip(t)) return;
  const r = await run('kill-after-publish', { lastingHooks: { ignoreFence: true } }); good(r);
  assert.equal(r.pass, false); assert.deepEqual(failedIds(r), ['10'], formatReport(r));
  assert.ok(r.report.checks['10'].list.some(x => x.worker === 'w2' && x.tick === K && /^(wreck|custody|journal) \S+ was committed for tick \d+ by w2, which was fenced above its lastGoodTick, in a tick that was never good/.test(x.what)), JSON.stringify(r.report.checks['10'].list.slice(0, 2)));
  assert.match(formatReport(r), /^#10 .*FAIL$/m);
  const ok = await getRun('kill-after-publish'); assert.equal(ok.report.checks['10'].pass, true, 'the real lasting log holds and drops the dead worker\'s events: ' + formatReport(ok));
  assert.ok(!ok.report.facts.ackers(K).includes('workers/w2'), 'the good-tick test reads the acks on the bus: w2 never acked tick ' + K);
});

test('check 10 broken (hot-log commit, kill-before-apply): the lasting log commits every effect at once (before the tick is confirmed); the harness names the entry and its tick', async t => {
  if (await skip(t)) return;
  const r = await run('kill-before-apply', { lastingHooks: { commitAtOnce: () => true } }); good(r);
  assert.equal(r.pass, false); assert.deepEqual(failedIds(r), ['10'], formatReport(r));
  assert.ok(r.report.checks['10'].list.some(x => /^(wreck|custody|journal) \S+ for tick \d+ was committed at tick \d+ when lastGoodTick was \d+/.test(x.what)), JSON.stringify(r.report.checks['10'].list.slice(0, 2)));
});

test('check 9 broken (worker use): in kill-after-publish the other workers ignore the fence and use the dead worker\'s slice of tick K; their own reports name it (self-reported, read from the bus) and its claims double the damage', async t => {
  if (await skip(t)) return;
  const h = { ignoreFence: true }, r = await run('kill-after-publish', { hooks: { w1: h, w3: h, w4: h } }); good(r);
  // 8 fails too, legitimately: the used slice carried claims that the new owner makes again, so ships take that damage twice. 9 must be named.
  assert.ok(failedIds(r).includes('9'), formatReport(r)); assert.deepEqual(failedIds(r).filter(id => id !== '8' && id !== '9'), [], 'only 9 and its damage (8) fail');
  assert.ok(r.report.checks['9'].list.some(x => /^worker w[134] report: used w2's slice of tick \d+ at tick \d+, but w2 was fenced from tick \d+ with lastGoodTick \d+/.test(x.what)), JSON.stringify(r.report.checks['9'].list.slice(0, 2)));
});

test('HB 3.3 / 7.7 point 1: a worker that does not get the tick\'s map version runs no part of the tick and does not ack it (no fall back to an older map); the conductor\'s dead rule then fences it', async t => {
  if (await skip(t)) return;
  const r = await run('steady', { hooks: { w3: { missMap: n => n === K } } }); good(r);
  assert.equal(r.workers.w3.mapFallbacks, 1, 'one tick missed'); assert.equal(r.workers.w1.mapFallbacks, 0);
  assert.ok(!r.report.facts.ackers(K).includes('workers/w3'), 'no ack of w3 for tick ' + K); assert.ok(r.report.facts.ackers(K).includes('workers/w1'));
  const tk = r.report.facts.takeovers.find(x => x.worker === 'w3'); assert.ok(tk, 'the dead rule fenced w3'); assert.equal(tk.L, K - 1, 'its lastGoodTick is the tick before');
});

// ---- check 11 ----
test('check 11 passes on the real spine: one of two gated copies is killed; the world stretches by at most service.missTicksHandOut ticks (plus test.timingToleranceTicks), the partitions go to the other copy, then it is normal', async t => {
  if (await skip(t)) return;
  const r = await getRun('gated-copy-kill'); good(r);
  const c = r.report.checks['11']; assert.equal(c.pass, true, formatReport(r)); assert.equal(c.na, false); const e = r.report.evidence;
  assert.equal(e.podKills, 1); assert.ok(e.stretch > S.get('test.timingToleranceTicks'), 'the kill did stretch a tick: ' + e.stretch); assert.ok(e.stretch <= S.get('service.missTicksHandOut') + S.get('test.timingToleranceTicks'), 'stretch ' + e.stretch);
  assert.ok(e.partitionsTaken > 0, 'partitions handed to the other copy: ' + e.partitionsTaken); assert.equal(r.pass, true, formatReport(r));
});

// OURS - gap-fill break: this raises test.crashDeadTicks, i.e. it breaks the CONDUCTOR'S DEAD RULE (how long the world waits for a silent member), not a lease hand-out; step 3 has no per-partition ack, so
// the stretch IS the dead rule (about deadTicks - 1). At test.crashDeadTicks 6 check 11 FAILs by design until step 3 gives gated copies their own ack and roster (owner decision).
test('check 11 broken: the world waits for the lost copy for the dead-worker time of a slow rule (test.crashDeadTicks raised), so the stretch is longer than service.missTicksHandOut; the harness reports FAIL', async t => {
  if (await skip(t)) return;
  const r = await run('gated-copy-kill', { settings: Object.assign({}, MEM, { 'test.crashDeadTicks': S.get('service.missTicksHandOut') + S.get('test.crashDeadTicks') + S.get('test.crashDeadTicks') }) }); good(r);
  assert.deepEqual(failedIds(r), ['11'], formatReport(r));
  assert.ok(r.report.checks['11'].list.some(x => /ticks after pod #?v\d+ was killed|ticks after v\d+ was killed|a stretch of/.test(x.what)), JSON.stringify(r.report.checks['11'].list.slice(0, 2)));
  assert.match(formatReport(r), /^#11 .*FAIL$/m);
});

// ---- the fault injector ----
test('fault injector: rules parse, a bad rule is refused, and the delay, jitter and loss of a subject come from the seed (the same seed gives the same numbers)', () => {
  assert.deepEqual(parseRules('combat.slice=6/4/0.1, combat.sync.ack=2/0/0'), [{ prefix: 'combat.slice', delayMs: 6, jitterMs: 4, loss: 0.1 }, { prefix: 'combat.sync.ack', delayMs: 2, jitterMs: 0, loss: 0 }]);
  assert.deepEqual(parseRules(''), []);
  for (const bad of ['nodelay', 'a=1/2', 'a=-1/0/0', 'a=1/0/2']) assert.throws(() => parseRules(bad), /Bad fault/, bad);
  const seen = seed => {
    const get = n => (n === 'test.seed' ? seed : S.get(n)), inj = createFaultInjector({ get, rules: 'x.y=5/5/0.5' }), out = [];
    const bus = { publish: (s, e) => { out.push(['p', s, e]); }, publishDurable: async () => {}, setting: get, subscribe: (s, h) => { out.push(['s', s]); bus.handler = h; return () => {}; } };
    const w = inj.wrap(bus, 'worker#t'); w.subscribe('x.y.>', env => out.push(['got', env]));
    const lost = []; for (let i = 0; i < 40; i++) { const before = out.length; bus.handler(i); lost.push(out.length === before); }
    return lost.join();
  };
  assert.equal(seen(7), seen(7), 'same seed, same losses'); assert.notEqual(seen(7), seen(8), 'another seed, other losses'); assert.ok(seen(7).includes('true') && seen(7).includes('false'), 'about half are lost');
});

test('fault injector: a delay holds a publish back, a subject that no rule names is untouched, and kill and slow hooks fire only at their point and tick', async t => {
  const get = n => S.get(n), inj = createFaultInjector({ get, rules: 'a.b=20/0/0' }), pub = [];
  const bus = { publish: (s, e) => pub.push([s, e, Date.now()]), publishDurable: async () => {}, setting: get, subscribe: () => () => {} };
  const w = inj.wrap(bus, 'x'), t0 = Date.now(); w.publish('a.b.c', 1); w.publish('z', 2);
  assert.deepEqual(pub.map(p => p[1]), [2], 'only the unnamed subject went at once');
  await new Promise(r => setTimeout(r, 60)); assert.deepEqual(pub.map(p => p[1]), [2, 1]); assert.ok(pub[1][2] - t0 >= 15, 'delayed');
  assert.equal(inj.stats().delayed, 1); inj.stop();
  const h = createFaultInjector({ get, rules: '' }), k = h.killHooks('w2', 'mid-calculate', 9, { index: 1 }).w2.killPoint;
  assert.equal(k('mid-calculate', 9, 1), true); assert.equal(k('mid-calculate', 9, 0), false); assert.equal(k('mid-calculate', 8, 1), false); assert.equal(k('after-ack', 9, 1), false);
  assert.throws(() => h.killHooks('w2', 'nowhere', 1), /Unknown kill point/);
  const s = h.slowHooks('w2', 5, 8, 40).w2.slowMs; assert.deepEqual([4, 5, 7, 8].map(s), [0, 40, 40, 0]);
});

// ---- build 80 review item H3 and the keep-ships setting ----
test('H3: check 6 reads the section size from the recovery message the bus carried; a worker that reports another size is caught and named', async t => {
  if (await skip(t)) return;
  const r = await run('drain', { hooks: { w4: { lieSectionBytes: b => b + S.get('test.keepMinShips') + S.get('test.keepMinShips') } } }); good(r);
  assert.equal(r.pass, false); assert.ok(failedIds(r).includes('6'), formatReport(r));
  assert.ok(r.report.checks['6'].list.some(x => x.worker === 'w4' && /reported a \d+ byte section but the bus carried \d+ bytes/.test(x.what)), JSON.stringify(r.report.checks['6'].list.slice(0, 2)));
  const ok = await getRun('drain'); assert.equal(ok.report.checks['6'].pass, true, 'an honest run passes: ' + formatReport(ok));
});

test('the traffic never removes a ship below test.keepMinShips (no hard-coded 2): with a high minimum nothing is removed', async t => {
  if (await skip(t)) return;
  const r = await run('steady', { settings: Object.assign({}, MEM, { 'test.keepMinShips': S.get('test.ships') + S.get('test.ships') }) }); good(r);
  assert.equal(r.traffic.removed, 0, 'removed ' + r.traffic.removed); assert.ok(r.traffic.admitted > 0);
});
