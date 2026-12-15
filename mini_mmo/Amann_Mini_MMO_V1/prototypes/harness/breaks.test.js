'use strict';
// Build 80 (step 4A): the harness FAILS when a rule is broken on purpose. One breaking run per check of HB 10.4 that build 80 covers (1, 2, 3, 4, 6),
// each with a virtual worker that has a test-only break hook (see virtual-worker.js). A broken run must fail the check it breaks (and the exit code
// logic is already shown in harness.test.js); a harness that cannot fail would prove nothing. Needs NATS with JetStream; SKIPs when absent.
const test = require('node:test'), assert = require('node:assert/strict');
const { runScenario, formatReport } = require('./runner.js');
const { usable } = require('./world.js');
const S = require('../shared/setting-defaults.js');

const MEM = { 'streams.storage': 'memory' };
let natsOk = null;
const skip = async t => { if (natsOk === null) natsOk = (await usable()).ok; if (!natsOk) { t.skip('no NATS with JetStream at 127.0.0.1:4222'); return true; } return false; };
const run = (name, o) => runScenario(name, Object.assign({ settings: MEM }, o));
const failedIds = r => Object.keys(r.report.checks).filter(id => !r.report.checks[id].pass && !r.report.checks[id].na);
const good = r => { assert.equal(r.error, null, r.error); assert.ok(r.report, 'report'); };

test('check 1 broken: a worker owns a moved-in slot but never simulates it, so it is in no slice (a gap) and the harness reports FAIL', async t => {
  if (await skip(t)) return;
  const r = await run('drain', { hooks: { w4: { holdSlot: () => true } } });
  good(r); assert.equal(r.pass, false); assert.ok(failedIds(r).includes('1'), formatReport(r));
  assert.ok(r.report.evidence.gapMax > S.get('test.check1.maxGapTicks'), 'longest gap ' + r.report.evidence.gapMax);
  assert.match(formatReport(r), /^#1 .*FAIL$/m);
  const named = r.report.checks['1'].list.filter(x => x.worker === 'w4' && /is not in w4's slice at T=/.test(x.what));
  assert.ok(named.length >= 1, 'a violation names the slot and the broken worker w4: ' + JSON.stringify(r.report.checks['1'].list.slice(0, 2)));
  assert.ok(r.report.checks['1'].list.every(x => x.worker === 'w4'), 'only the held worker is named');
});

test('check 1 reports a one-tick gap as its measured gap and still FAILs (the new owner must be in its slice at T); the gap limit is read from test.check1.maxGapTicks', async t => {
  if (await skip(t)) return;
  const seen = new Map(); // per slot: the new owner skips only its first tick after the first planned move
  const hold = (slot, tick) => { if (tick < S.get('test.moveFirstTick')) return false; if (!seen.has(slot)) seen.set(slot, tick); return seen.get(slot) === tick; };
  const r = await run('drain', { hooks: { w4: { holdSlot: hold } }, settings: Object.assign({}, MEM, { 'test.check1.maxGapTicks': 1 }) }); good(r);
  assert.equal(r.report.evidence.gapMax, 1, 'longest gap'); assert.ok(failedIds(r).includes('1'), formatReport(r));
  assert.match(formatReport(r), /gap <= 1 ticks/, 'the limit shown is the setting');
});

test('check 2 broken: the old owner keeps simulating a slot it gave away, two workers own it in the same tick, and the harness reports FAIL', async t => {
  if (await skip(t)) return;
  const r = await run('drain', { hooks: { w1: { keepSlot: () => true } } });
  good(r); assert.equal(r.pass, false); assert.ok(failedIds(r).includes('2'), formatReport(r));
  assert.ok(r.report.checks['2'].violations > 0); assert.ok(r.report.checks['2'].list.length > 0 && r.report.checks['2'].list.length <= S.get('test.violationListMax'));
  const l2 = r.report.checks['2'].list;
  assert.ok(l2.every(x => /w1/.test(x.worker) && /slot \d+/.test(x.what) && x.what.includes("w1")), "every violation names the slot and w1: " + JSON.stringify(l2.filter(x => !x.what.includes("w1")).slice(0, 2)));
  assert.ok(l2.some(x => /is in the slices of w1 and/.test(x.what)), 'two workers owned one slot in one tick');
});

test('check 3 broken: the new owner drops one admitted ship while loading a slot, the ship count is short, and the harness reports FAIL', async t => {
  if (await skip(t)) return;
  const dropped = new Set();
  const hook = (slot, sec) => {
    const [ship] = Object.keys(sec.ships);
    if (ship) {
      dropped.add(ship); delete sec.ships[ship];
      // Drop its flight list too, as for removal in the stub. Leaving orphan
      // shots with no shooter slot would independently corrupt the fence test.
      sec.projectiles = sec.projectiles.filter(q => q.shooter !== ship);
    }
  };
  const r = await run('drain', { hooks: { w4: { dropShipAtLoad: hook } } });
  good(r); assert.equal(r.pass, false); assert.ok(failedIds(r).includes('3'), formatReport(r));
  assert.ok(r.report.checks['3'].violations > S.get('test.check3.maxViolations'));
  // [OURS - gap-fill] A missing defender also cannot apply a landing shot.
  // Allow only missing applications for the exact ships removed by this hook.
  const hits = r.report.checks['8'];
  if (!hits.pass) {
    assert.equal(hits.evidenceProblem, null);
    assert.ok(hits.list.length && hits.list.every(v =>
      [...dropped].some(id => v.what.startsWith('ship ' + id + ' expected shot ') && v.what.includes('saw 0 applications'))), formatReport(r));
  }
  assert.deepEqual(failedIds(r).filter(id => !['1', '3', '4', '8'].includes(id)), [], 'only ship related checks fail');
});

test('check 4 broken (input lost): a worker never applies the latest input, and the harness reports FAIL', async t => {
  if (await skip(t)) return;
  const r = await run('steady', { hooks: { w2: { dropInput: () => true } } });
  good(r); assert.equal(r.pass, false); assert.deepEqual(failedIds(r), ['4'], formatReport(r));
  assert.ok(r.report.checks['4'].violations > S.get('test.check4.maxViolations'));
});

test('check 4 broken (packet twice): a worker applies each change packet twice, and the harness reports FAIL', async t => {
  if (await skip(t)) return;
  const r = await run('steady', { hooks: { w3: { applyChangeTwice: () => true } } });
  good(r); assert.equal(r.pass, false); assert.deepEqual(failedIds(r), ['4'], formatReport(r));
  assert.match(JSON.stringify(r.report.checks['4'].list), /2 times/);
});

test('check 4 broken (one-off lost): a worker never applies the one-off inputs, and the harness reports FAIL', async t => {
  if (await skip(t)) return;
  const r = await run('steady', { hooks: { w3: { dropOneoff: () => true } } });
  good(r); assert.equal(r.pass, false); assert.deepEqual(failedIds(r), ['4'], formatReport(r));
  assert.match(JSON.stringify(r.report.checks['4'].list), /one-off/i);
});

test('check 6 broken: the old owner stores a slot section bigger than test.handoffMaxBytesPerSlot, and the harness reports FAIL on that check alone', async t => {
  if (await skip(t)) return;
  const plan = [{ at: S.get('test.moveFirstTick'), name: 'move slot 5 to w1', run: async ctx => { const r = await ctx.coordinator.moveSlot(5, 'w1'); await ctx.world.traffic.aroundTick([5], r.fromTick); return r; } }];
  const big = S.get('test.handoffMaxBytesPerSlot') + S.get('test.handoffMaxBytesPerSlot') / S.get('test.workers') / S.get('test.workers');
  const r = await run('moveback', { hooks: { w2: { padBytes: slot => slot === 5 ? big : 0 } }, plan, expectMoves: 1 });
  good(r); assert.equal(r.pass, false); assert.deepEqual(failedIds(r), ['6'], formatReport(r));
  assert.ok(r.report.evidence.bytesMax > S.get('test.handoffMaxBytesPerSlot'));
});

test('check 4 broken (packet lost): a change packet is dropped by its owner and never applied, and the harness reports FAIL on check 4 only, naming the packet', async t => {
  if (await skip(t)) return;
  let dropped = null;
  const r = await run('steady', { hooks: { w3: { dropChange: p => { if (dropped === null && p.change && p.change.kind === 'ammo') dropped = p.id; return p.id === dropped; } } } });
  good(r); assert.equal(r.pass, false); assert.deepEqual(failedIds(r), ['4'], formatReport(r)); assert.ok(dropped, 'a packet was dropped');
  assert.ok(r.report.checks['4'].list.some(x => x.what.includes(dropped) && /never applied/.test(x.what)), 'names ' + dropped + ': ' + JSON.stringify(r.report.checks['4'].list.slice(0, 2)));
});

test('check 4 broken (applied state ignored across a hand-off): a new owner that ignores the loaded applied-change state applies packets twice, and the harness reports FAIL on check 4', async t => {
  if (await skip(t)) return;
  const r = await run('drain', { hooks: { w4: { ignoreLoadedChanges: true } } });
  good(r); assert.equal(r.pass, false); assert.ok(failedIds(r).includes('4'), formatReport(r));
  assert.ok(r.report.checks['4'].list.some(x => x.worker === 'w4' && /applied 2 times/.test(x.what)), JSON.stringify(r.report.checks['4'].list.slice(0, 3)));
  assert.deepEqual(failedIds(r).filter(id => id !== '4'), [], 'only check 4 fails');
});
