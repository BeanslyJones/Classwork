'use strict';
// Build 80 (step 4A): the hand-off harness PASSES on the step 3 spine. Run from this folder:  node harness.test.js
// Needs a NATS server with JetStream at 127.0.0.1:4222; every NATS test SKIPs with a message when none answers. Each run builds its own world on its
// own prefix and deletes it. The step 3 conductor, coordinator, maps, streams, change packets and inputs store are used unchanged; the workers are the
// harness's virtual workers. One test per check of HB 10.4 that build 80 covers (1, 2, 3, 4, 6); the matching tests that BREAK each rule on purpose and
// must see a FAIL are in breaks.test.js. Streams use memory storage here to keep runs short (the command line default is file storage, test (h)).
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { runScenario, formatReport, estimateMs, parseArgs, main } = require('./runner.js');
const { usable } = require('./world.js');
const S = require('../shared/setting-defaults.js');

const MEM = { 'streams.storage': 'memory' };
const runs = new Map();
const getRun = (name, o) => { const key = name + JSON.stringify(o || {}); if (!runs.has(key)) runs.set(key, runScenario(name, Object.assign({ settings: MEM }, o))); return runs.get(key); };
let natsOk = null;
const skip = async t => { if (natsOk === null) natsOk = (await usable()).ok; if (!natsOk) { t.skip('no NATS with JetStream at 127.0.0.1:4222'); return true; } return false; };
const MOVERS = ['balance', 'drain', 'moveback'];

test('(a) steady run: all five checks PASS with real evidence, no worker declared dead, no worker error', async t => {
  if (await skip(t)) return;
  const r = await getRun('steady');
  assert.equal(r.error, null, r.error); assert.equal(r.pass, true, formatReport(r));
  for (const id of ['2', '3', '4']) assert.equal(r.report.checks[id].pass, true, id + ' ' + JSON.stringify(r.report.checks[id].list));
  for (const id of ['1', '6']) { const c = r.report.checks[id]; assert.equal(c.na, true, id + ' is n/a without a planned move'); assert.equal(c.pass, false, 'n/a is not a pass'); assert.equal(c.violations, 0); }
  assert.match(formatReport(r), /^#1 .*n\/a$/m); assert.match(formatReport(r), /^#6 .*n\/a$/m); assert.doesNotMatch(formatReport(r), /^#[16] .*PASS$/m);
  const e = r.report.evidence;
  assert.ok(e.ticks >= S.get('test.ticks'), 'audited ' + e.ticks + ' ticks'); assert.ok(e.ships >= S.get('test.ships'), 'ships ' + e.ships);
  assert.ok(e.packets > 0 && e.inputs > 0 && e.oneoffs > 0, JSON.stringify(e)); assert.equal(e.moves, 0);
  assert.equal(r.conductor.deadMembers, 0, 'the real conductor never declared a worker dead');
  for (const [id, m] of Object.entries(r.workers)) { assert.equal(m.errors, 0, id + ' errors'); assert.equal(m.hashMismatch, 0, id + ' hash'); assert.equal(m.mapFallbacks, 0, id + ' map fallbacks'); }
});

test('(b) check 1: every planned move (balance, drain to the spare, move-back) is in the old owner\'s slice at T-1 and the new owner\'s at T, never in neither', async t => {
  if (await skip(t)) return;
  for (const name of MOVERS) {
    const r = await getRun(name), c = r.report.checks['1'];
    assert.equal(r.error, null, name + ': ' + r.error);
    assert.equal(c.pass, true, name + ' ' + JSON.stringify(c.list));
    assert.ok(r.report.evidence.moves >= S.get('test.workers') / S.get('test.workers'), name + ' had a planned move'); // at least one
    assert.equal(r.report.evidence.gapMax, 0, name + ' longest gap');
    assert.equal(c.violations, 0);
  }
  assert.ok((await getRun('drain')).report.evidence.moves >= 2, 'a drain moves whole shards: several slots');
  assert.equal((await getRun('moveback')).report.evidence.moves, 2, 'away and back');
  const bal = await getRun('balance'); assert.ok(bal.coordinator.balanceMoves >= 1, 'the real coordinator balanced by the reported slot time');
  assert.ok(bal.actions.some(a => a.result && a.result.moved), JSON.stringify(bal.actions));
  assert.ok((await getRun('drain')).actions.some(a => a.result && a.result.moved && a.result.moved.length), 'the drain moved shards');
});

test('(c) check 2: no slot is in two workers\' slices in any tick, and no worker simulates a slot its tick\'s map version gives away', async t => {
  if (await skip(t)) return;
  for (const name of ['steady'].concat(MOVERS)) {
    const r = await getRun(name), c = r.report.checks['2'];
    assert.equal(c.pass, true, name + ' ' + JSON.stringify(c.list)); assert.equal(c.violations, 0);
    assert.ok(r.report.evidence.ticks >= S.get('test.ticks'), name + ' audited ticks');
  }
});

test('(d) check 3: the ships in the slices equal admission\'s adds minus removes in every tick, including joins and leaves during hand-offs', async t => {
  if (await skip(t)) return;
  for (const name of ['steady'].concat(MOVERS)) {
    const r = await getRun(name), c = r.report.checks['3'];
    assert.equal(c.pass, true, name + ' ' + JSON.stringify(c.list)); assert.equal(c.violations, 0);
    assert.ok(r.report.evidence.ships > S.get('test.ships'), name + ': ships joined during the run');
    assert.ok(r.traffic.removed > 0, name + ': ships left during the run');
  }
});

test('(e) check 4: every accepted change packet and one-off applied exactly once, every latest level input applied, also across hand-offs', async t => {
  if (await skip(t)) return;
  for (const name of ['steady'].concat(MOVERS)) {
    const r = await getRun(name), c = r.report.checks['4'];
    assert.equal(c.pass, true, name + ' ' + JSON.stringify(c.list)); assert.equal(c.violations, 0);
    const e = r.report.evidence;
    assert.ok(e.packets > 0 && e.oneoffs > 0 && e.inputs > 0 && e.appliedInputTicks > 0, name + ' ' + JSON.stringify(e));
    if (name !== 'steady') assert.ok(e.acrossMoves >= 1, name + ': packets and one-offs were due at the hand-off tick itself (' + e.acrossMoves + ')');
  }
});

test('(f) check 6: each planned move records the bytes the new owner pulled, within test.handoffMaxBytesPerSlot', async t => {
  if (await skip(t)) return;
  for (const name of MOVERS) {
    const r = await getRun(name), c = r.report.checks['6'], e = r.report.evidence;
    assert.equal(c.pass, true, name + ' ' + JSON.stringify(c.list));
    assert.ok(e.handoffs >= e.moves && e.moves > 0, name + ' hand-offs ' + e.handoffs + ' moves ' + e.moves);
    assert.ok(e.bytesMax > 0 && e.bytesMax <= S.get('test.handoffMaxBytesPerSlot'), name + ' bytes ' + e.bytesMax);
    for (const h of r.report.handoffs) { assert.ok(h.bytes >= h.sectionBytes && h.sectionBytes > 0, JSON.stringify(h)); assert.ok(h.worker && Number.isInteger(h.tick) && Number.isInteger(h.slot)); }
  }
});

test('(a2) H1: a mover scenario whose planned moves produced no hand-off evidence FAILS checks 1 and 6 (n/a is only for a scenario that plans no move)', async t => {
  if (await skip(t)) return;
  const r = await runScenario('moveback', { settings: MEM, plan: [] });  // two moves are expected, none is asked for
  assert.equal(r.error, null, r.error); assert.equal(r.pass, false);
  for (const id of ['1', '6']) { const c = r.report.checks[id]; assert.equal(c.na, false, id); assert.equal(c.pass, false, id); assert.ok(c.evidenceProblem, id + ' names its evidence problem'); }
  assert.match(formatReport(r), /^#1 .*FAIL$/m); assert.match(formatReport(r), /^#6 .*FAIL$/m); assert.doesNotMatch(formatReport(r), /^#[16] .*n\/a/m);
  assert.equal(r.report.checks['2'].pass, true);
});

test('(a3) H2: a mover scenario with no packet, one-off or input due at the hand-off tick FAILS check 4 for lack of evidence; the minimum is the setting test.minAcrossMoves', async t => {
  if (await skip(t)) return;
  const quiet = { 'test.ships': 3, 'test.admitEveryTicks': 100000, 'test.removeEveryTicks': 100000 };
  const plan = [{ at: S.get('test.moveFirstTick'), name: 'move an empty slot', run: ctx => {   // a slot without ships, and no aroundTick traffic
    const view = ctx.world.auditor.view, used = new Set(Array.from(ctx.world.traffic.ships.values()).map(x => x.slot));
    const slot = view.slotsOwnedBy(view.latestVersion(), 'w1').find(x => !used.has(x)); return ctx.coordinator.moveSlot(slot, 'w2'); } }];
  const r = await runScenario('moveback', { settings: Object.assign({}, MEM, quiet), plan, expectMoves: 1 });
  assert.equal(r.error, null, r.error); assert.equal(r.report.evidence.moves, 1); assert.equal(r.report.evidence.acrossMoves, 0);
  const c = r.report.checks['4']; assert.equal(c.pass, false, formatReport(r)); assert.match(c.evidenceProblem, /due at a hand-off tick/); assert.equal(c.violations, 0, 'a lack of evidence, not a violation');
  assert.equal(r.pass, false);
  const ok = await getRun('drain', { settings: Object.assign({}, MEM, { 'test.minAcrossMoves': 0 }) }); assert.equal(ok.pass, true);
  const high = await runScenario('drain', { settings: Object.assign({}, MEM, { 'test.minAcrossMoves': 100000 }) });
  assert.equal(high.report.checks['4'].pass, false); assert.match(high.report.checks['4'].evidenceProblem, /test\.minAcrossMoves 100000/);
});

test('(a4) H5: test.settleTicks below test.auditDeadlineTicks + test.admitLeadTicks is refused with a clear message, so it cannot hide a lost packet', async t => {
  if (await skip(t)) return;
  const r = await runScenario('steady', { settings: Object.assign({}, MEM, { 'test.settleTicks': 0 }), hooks: { w3: { dropChange: () => true } } });
  assert.equal(r.pass, false); assert.match(r.error, /test\.settleTicks \(0\) must be at least test\.auditDeadlineTicks \+ test\.admitLeadTicks \(9\)/);
  const lines = [], err = console.error; console.error = (...a) => lines.push(a.join(' '));
  let code; try { code = await main(['steady', '--set', 'test.settleTicks=0']); } finally { console.error = err; }
  assert.equal(code, 1); assert.match(lines.join('\n'), /NOT STARTED: test\.settleTicks/);
  assert.match(formatReport(r), /ERROR: test\.settleTicks/);
  // and the lost packet IS counted when the settle time is allowed (breaks.test.js has the dropChange break itself)
});

test('(g) the report prints a PASS/FAIL row for checks 1, 2, 3, 4, 6, 8 and 10, n/a for 5, 9 and 11 (no crash, no fence, no gated copy), and no check 7', async t => {
  if (await skip(t)) return;
  const text = formatReport(await getRun('drain'));
  for (const id of ['#1', '#2', '#3', '#4', '#6', '#8', '#10']) assert.match(text, new RegExp('^' + id + ' .*PASS$', 'm'), id);
  for (const id of ['#5', '#9', '#11']) assert.match(text, new RegExp('^' + id + ' .*n/a$', 'm'), id);
  assert.doesNotMatch(text, /^#7 /m); assert.match(text, /RESULT: PASS/);
  assert.match(formatReport({ scenario: 'x', description: 'y', error: 'boom\nmore', report: null }), /ERROR: boom/);
});

test('(h) command line: a PASS run exits 0 (file storage, the default); a FAIL run exits non-zero; a threshold comes from a setting; an over-length run is refused', async t => {
  if (await skip(t)) return;
  const lines = [], log = console.log, err = console.error;
  console.log = (...a) => lines.push(a.join(' ')); console.error = (...a) => lines.push(a.join(' '));
  let pass, fail, refused, unknown;
  try {
    pass = await main(['steady']);                                                          // the default settings: JetStream file storage
    fail = await main(['drain', '--set', 'test.handoffMaxBytesPerSlot=10', '--set', 'streams.storage=memory']);  // a 10-byte limit: no hand-off can fit
    refused = await main(['steady', '--set', 'test.ticks=1000000']);
    unknown = await main(['nosuch']);
  } finally { console.log = log; console.error = err; }
  const out = lines.join('\n');
  assert.equal(pass, 0, out); assert.equal(fail, 1, out); assert.equal(refused, 1); assert.equal(unknown, 1);
  assert.match(out, /OVERALL: PASS \(1 scenarios\)/); assert.match(out, /OVERALL: FAIL \(1 of 1 scenarios\)/);
  assert.match(out, /FAIL #6 .*bytes \(limit 10\)/); assert.match(out, /NOT STARTED: expected .* minutes, over test\.ownerApprovalOverMin \(5\)/);
  assert.match(out, /node prototypes\/harness\/runner\.js steady --set test\.ticks=1000000 --owner-approved/);
  assert.ok(estimateMs('steady') < S.get('test.ownerApprovalOverMin') * S.get('test.msPerMinute'), 'the default runs are well under the owner limit');
  assert.deepEqual(parseArgs(['drain', '--set', 'a.b=3', '--set', 'c=x', '--owner-approved']).settings, { 'a.b': 3, c: 'x' });
});

test('(i) recovery.ackAfterStore is honoured: on it waits for the stored recovery messages, off it does not; a planned move is safe either way', async t => {
  if (await skip(t)) return;
  const on = await getRun('drain'), off = await getRun('drain', { settings: Object.assign({}, MEM, { 'recovery.ackAfterStore': 0 }) });
  assert.equal(on.error, null, on.error); assert.equal(off.error, null, off.error);
  assert.equal(on.pass, true, formatReport(on)); assert.equal(off.pass, true, formatReport(off));
  const p50 = r => Object.values(r.workers).map(w => w.ackAfterStoreMsP50).reduce((a, b) => Math.max(a, b), 0);
  assert.ok(p50(on) > p50(off), 'waiting for the store takes time: ' + p50(on) + ' ms against ' + p50(off) + ' ms');
});

test('(j) the harness is a test tool: it imports only spine files, shared settings, its own files and node built-ins, and spine files are not wrapped or patched', () => {
  const dir = __dirname, files = fs.readdirSync(dir).filter(f => f.endsWith('.js'));
  const allowed = /^(?:node:|\.\/|\.\.\/spine\/|\.\.\/shared\/(?:setting-defaults|settings-registry|bus-nats|constants)\.js$)/;
  for (const f of files) {
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    for (const m of src.matchAll(/require\('([^']+)'\)/g)) assert.match(m[1], allowed, f + ' requires ' + m[1]);
    if (!f.endsWith('.test.js')) assert.doesNotMatch(src, /\bprocess\.env\.(?!SPINE_TEST_NATS)/, f + ' reads an environment variable');
  }
  const spine = fs.readdirSync(path.join(dir, '..', 'spine')).filter(f => f.endsWith('.js') && !f.endsWith('.test.js'));
  for (const f of files) { const src = fs.readFileSync(path.join(dir, f), 'utf8'); for (const s of spine) assert.ok(!new RegExp('writeFileSync\\([^)]*' + s).test(src), f + ' writes ' + s); }
});
