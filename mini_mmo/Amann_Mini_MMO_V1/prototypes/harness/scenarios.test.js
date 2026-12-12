'use strict';
// Build 81 (step 4B): every fault scenario runs on the real step 3 spine and every check that applies PASSes, with real evidence. A scenario that expects a crash, a zombie,
// a gated copy loss or an orphan FAILs for lack of evidence when it did not happen (auditor.js), so a PASS here means the fault really was injected.
// The scenarios kill-before-apply, zombie, gated-copy-kill are run by faults.test.js. Needs NATS with JetStream; SKIPs when absent.
const test = require('node:test'), assert = require('node:assert/strict');
const { runScenario, formatReport, estimateMs, main } = require('./runner.js');
const { SCENARIOS, automatic } = require('./scenarios.js');
const { usable } = require('./world.js');
const S = require('../shared/setting-defaults.js');

const MEM = { 'streams.storage': 'memory' };
let natsOk = null;
const skip = async t => { if (natsOk === null) natsOk = (await usable()).ok; if (!natsOk) { t.skip('no NATS with JetStream at 127.0.0.1:4222'); return true; } return false; };
const run = (name, o) => runScenario(name, Object.assign({ settings: MEM }, o));
const good = r => { assert.equal(r.error, null, r.error); assert.ok(r.report, 'report'); };
const rowOf = (r, id) => { const c = r.report.checks[id]; assert.ok(c, 'row ' + id); return c; };

test('the scenario list: every build 80 scenario and every build 81 scenario is there, each with a description, and "all" stays under the owner-approval limit', () => {
  const want = ['steady', 'balance', 'drain', 'moveback', 'kill-before-apply', 'kill-mid-calculate', 'kill-after-publish', 'kill-after-ack', 'slow-worker', 'zombie', 'conductor-kill', 'coordinator-kill',
    'gated-copy-kill', 'delay-jitter-loss', 'orphan', 'move-old-owner-dies', 'move-new-owner-dies', 'moveback-crash'];
  const extra = ['big-battle', 'one-target', 'nats-restart', 'stream-partitions', 'slots-per-move', 'ackAfterStore'];
  assert.deepEqual(Object.keys(SCENARIOS).sort(), [...want, ...extra].sort());
  assert.deepEqual([...automatic].sort(), want.slice().sort());
  for (const name of extra) assert.ok(SCENARIOS[name].description.length > 20 && SCENARIOS[name].experiment);
  for (const n of want) assert.ok(SCENARIOS[n].description.length > 20, n);
  let total = 0; for (const n of want) { const ms = estimateMs(n); assert.ok(ms < S.get('test.ownerApprovalOverMin') * S.get('test.msPerMinute'), n + ' alone ' + ms); total += ms; }
  assert.ok(total < S.get('test.ownerApprovalOverMin') * S.get('test.msPerMinute'), 'all ' + total + ' ms is under test.ownerApprovalOverMin (' + S.get('test.ownerApprovalOverMin') + ' min)');
});

test('"all" is refused without --owner-approved when the owner limit is lowered, and never includes owner-only NATS restart', async t => {
  if (await skip(t)) return;
  const lines = [], err = console.error, log = console.log; console.error = (...a) => lines.push(a.join(' ')); console.log = () => {};
  let code; try { code = await main(['all', '--set', 'test.ownerApprovalOverMin=1']); } finally { console.error = err; console.log = log; }
  assert.equal(code, 1); assert.match(lines.join('\n'), /NOT STARTED: expected [\d.]+ minutes, over test.ownerApprovalOverMin/); assert.match(lines.join('\n'), /--owner-approved/);
  assert.equal(SCENARIOS['nats-restart'].ownerOnly, true);
  assert.ok(!automatic.includes('nats-restart'));
  assert.doesNotMatch(lines.join('\n'), /nats-restart/);
});

for (const name of ['kill-mid-calculate', 'kill-after-publish', 'kill-after-ack']) {
  test(name + ': one worker dies at that point of HB 10.1; the takeover resumes it, no slot is owned twice, no ship is lost, no hit is lost or doubled, nothing lasting comes from an unconfirmed tick', async t => {
    if (await skip(t)) return;
    const r = await run(name); good(r);
    for (const id of ['2', '3', '4', '5', '8', '9', '10']) assert.equal(rowOf(r, id).pass, true, id + ': ' + formatReport(r));
    assert.equal(r.report.evidence.takeovers, 1); assert.ok(r.report.facts.kills.length === 1 && r.report.facts.kills[0].worker === 'w2', JSON.stringify(r.report.facts.kills));
    assert.equal(r.report.facts.kills[0].point, { 'kill-mid-calculate': 'mid-calculate', 'kill-after-publish': 'after-publish', 'kill-after-ack': 'after-ack' }[name]);
    assert.equal(r.pass, true, formatReport(r));
  });
}

test('slow-worker: one worker is slow for a while (below the dead-worker time), the world waits for it, nothing is declared dead and every check passes', async t => {
  if (await skip(t)) return;
  const r = await run('slow-worker'); good(r);
  assert.equal(r.report.evidence.takeovers, 0, 'a slow worker is not a dead one'); assert.equal(r.report.evidence.fences, 0);
  assert.equal(r.pass, true, formatReport(r));
});

test('conductor-kill: the standby takes the lease and the tick on after the active conductor dies; no tick is announced twice or skipped; row F1 (OURS) PASSes', async t => {
  if (await skip(t)) return;
  const r = await run('conductor-kill'); good(r);
  const f1 = rowOf(r, 'F1'); assert.equal(f1.pass, true, formatReport(r)); assert.match(f1.name, /OURS - gap-fill/);
  assert.ok(r.report.facts.faults.some(f => f.kind === 'conductor-kill')); assert.equal(r.pass, true, formatReport(r));
});

test('coordinator-kill: the standby coordinator takes the lease (epoch + 1) and places a planned move; checks 1 to 4 and 6 hold for that move; row F2 (OURS) PASSes', async t => {
  if (await skip(t)) return;
  const r = await run('coordinator-kill'); good(r);
  assert.equal(rowOf(r, 'F2').pass, true, formatReport(r)); for (const id of ['1', '2', '3', '4', '6', '8']) assert.equal(rowOf(r, id).pass, true, id + ': ' + formatReport(r));
  assert.equal(r.report.evidence.moves, 1); assert.equal(r.pass, true, formatReport(r));
});

test('delay-jitter-loss: delay and jitter on slices and acks and lost slices at the workers (they read the projectiles from the recovery stream); every check passes and the faults really happened (row F5, OURS)', async t => {
  if (await skip(t)) return;
  const r = await run('delay-jitter-loss'); good(r);
  assert.equal(rowOf(r, 'F5').pass, true, formatReport(r)); assert.ok(r.injector.lost > 0 && r.injector.delayed > 0, JSON.stringify(r.injector));
  assert.equal(r.pass, true, formatReport(r));
});

test('delay-jitter-loss is deterministic: the same seed loses the same number of slices at the same workers; another seed does not', async t => {
  if (await skip(t)) return;
  const a = await run('delay-jitter-loss'), b = await run('delay-jitter-loss', { settings: Object.assign({}, MEM, { 'test.seed': S.get('test.seed') + 1 }) }); good(a); good(b);
  assert.ok(a.injector.bySubject['combat.slice'].lost > 0 && b.injector.bySubject['combat.slice'].lost > 0);
  assert.notEqual(a.injector.bySubject['combat.slice'].lost, b.injector.bySubject['combat.slice'].lost, 'two seeds, two loss counts');
});

test('orphan: a worker and the only takeover target of one of its shards die together; the shard is orphaned, the real coordinator places it and its slots are simulated again; row F3 (OURS) PASSes', async t => {
  if (await skip(t)) return;
  const r = await run('orphan'); good(r);
  assert.ok(r.report.evidence.orphans > 0, 'orphaned slots ' + r.report.evidence.orphans); assert.equal(rowOf(r, 'F3').pass, true, formatReport(r));
  for (const id of ['2', '3', '4', '8']) assert.equal(rowOf(r, id).pass, true, id + ': ' + formatReport(r));
  assert.equal(r.pass, true, formatReport(r));
});

for (const [name, who] of [['move-old-owner-dies', 'old'], ['move-new-owner-dies', 'new']]) {
  test(name + ': the ' + who + ' owner of a planned move dies at the hand-off; the move becomes a crash takeover (not judged as a planned move), no slot is owned twice, no ship, packet or hit is lost', async t => {
    if (await skip(t)) return;
    const r = await run(name); good(r);
    assert.equal(r.report.evidence.converted, 1, 'the planned move was converted: ' + JSON.stringify(r.report.facts.converted)); assert.match(r.report.facts.converted[0].why, new RegExp(who + ' owner'));
    for (const id of ['2', '3', '4', '5', '8']) assert.equal(rowOf(r, id).pass, true, id + ': ' + formatReport(r));
    assert.equal(r.pass, true, formatReport(r));
  });
}

test('moveback-crash: after a crash takeover the dead worker returns (warming, then live) and the REAL coordinator.moveBack(shard) gives a shard back; the slots hand over within one tick boundary (check 1) with no loss; row F4 PASSes', async t => {
  if (await skip(t)) return;
  const r = await run('moveback-crash'); good(r);
  assert.equal(rowOf(r, 'F4').pass, true, formatReport(r)); assert.ok(r.coordinator.moveBacks >= 1, 'the coordinator counted a move-back');
  assert.ok(r.report.evidence.moves >= 1 && rowOf(r, '1').pass === true, formatReport(r)); for (const id of ['2', '3', '4', '5', '6', '8']) assert.equal(rowOf(r, id).pass, true, id + ': ' + formatReport(r));
  assert.equal(r.pass, true, formatReport(r));
});
