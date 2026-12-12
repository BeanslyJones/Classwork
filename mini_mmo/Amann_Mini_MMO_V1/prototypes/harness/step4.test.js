// Build 83. [OURS - gap-fill] Real sequential worlds. Breaks, faults, players and
// gated suites also run separately in section 9. Keep the combined test below 5 min.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { spawnSync } = require('node:child_process');
const { experimentPlan, experimentRow, runScenario, runPlayers } = require('./runner.js');
const S = require('../shared/setting-defaults.js');
const docs = path.resolve(__dirname, '../../../../docs');
const run = args => spawnSync(process.execPath, args, { cwd: __dirname, encoding: 'utf8',
  timeout: S.get('test.msPerMinute') * S.get('test.ownerApprovalOverMin'), maxBuffer: 16 * 1024 * 1024 });
const lines = text => text.trim().split(/\r?\n/).filter(Boolean).map(s => JSON.parse(s));

test('83.1 big-battle and one-target, all modes at 100 players', async t => {
  const rows = [];
  for (const plan of experimentPlan(['big-battle','one-target'], {})) {
    const r = await experimentRow(plan);
    rows.push(r);
    t.diagnostic(JSON.stringify([r.scenario, r.mode, r.pass, r.error, r.checks[7].observed]));
  }
  assert.equal(rows.length, 6);
  for (const r of rows) {
    assert.equal(r.players, 100);
    assert.equal(r.pass, true, r.scenario + ' ' + r.mode + ' ' + (r.error || r.checks[7].observed));
    for (let id = 1; id <= 11; id++) {
      const c = r.checks[id];
      if (c.na) assert.match(c.observed, /n\/a \(.+\)/);
      else assert.ok(c.pass, c.observed);
    }
    if (r.scenario === 'one-target') assert.equal(r.evidence.distinctTargets, 1);
  }
});

test('83.2 each check has a recorded negative control and the new break tests detect their faults', t => {
  // The longer negative controls run in their own suites. Check their saved
  // diagnostics here, and rerun the three new adversarial cases directly.
  for (const [name, pattern] of [['players', '^82\\.(1b|7b) '], ['gated', '^G\\.4 ']]) {
    const result = run(['--test', '--test-reporter=spec', '--test-name-pattern=' + pattern, name + '.test.js']);
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.match(result.stdout, name === 'players' ? /pass 2\b/ : /pass 1\b/);
    t.diagnostic(result.stdout.split('\n').filter(x => /auditor clock|writer or worker|not waited/.test(x)).join('\n'));
  }
  const report = fs.readFileSync(path.join(docs, 'STEP4_REPORT_2026-12-12.md'), 'utf8');
  const saved = evidence(report);
  for (let i = 1; i <= 11; i++) assert.ok(saved.some(r => r.check === i && r.violation?.length), 'Missing check ' + i);
});

test('83.3 recovery store costs at 25 and 100 players', async t => {
  const keys = [];
  for (const plan of experimentPlan(['ackAfterStore'], {})) {
    const row = await experimentRow(plan);
    assert.ok(row.measurement, row.error);
    const m = row.measurement;
    assert.ok(m.workerP99Ms > 0 && m.handoffMaxMs > 0);
    keys.push([row.players, m.ackAfterStore]);
    t.diagnostic(JSON.stringify({ players: row.players, ...m }));
  }
  assert.deepEqual(keys, [[25,1],[25,0],[100,1],[100,0]]);
});

test('83.4 gated death, actual expected member and lease transfer with six worker ticks', async () => {
  const r = await runScenario('gated-copy-kill');
  assert.equal(r.error, null);
  const e = r.report.evidence;
  assert.equal(e.workerDeadTicks, 6);
  assert.ok(e.partitionsTaken && r.report.checks[11].pass, r.report.checks[11].observed);
  const [dead] = e.gatedDeaths;
  assert.ok(dead.expected.includes(dead.member));
});

test('83.5 fast ramp anticipates saturation, slow ramp crosses share, idle drains', async t => {
  // Accelerated test windows. Keep the same actual services, clients and coordinator.
  for (const fast of [true, false]) {
    const activeCount = step => step >= 55 ? 0 : !fast ? Math.min(100, 1 + step * 3) : step < 8 ? 10 : step < 22 ? 60 : 100;
    const result = await runPlayers(100, 'scripted', { playerHooks: { activeCount }, settings: {
      'test.scaleSampleTicks': 2, 'scale.rateWindowSec': 0.3, 'service.loadSustainTicks': 1,
      'scale.downSeconds': 1.5, 'scale.safetyFactor': fast ? 1000 : 0.01, 'scale.maxCopies': 3,
      'test.gatewayInputsPerSec': 750, 'test.validatorInputsPerSec': 750 } });
    assert.equal(result.error, null);
    const events = result.metrics.scaling.filter(e => e.tick >= 0);
    t.diagnostic('scale ' + JSON.stringify({ fast, events }));
    assert.ok(result.traffic.every(p => p.sent === p.accepted && p.ships.length === 3));
    for (const type of ['gateway','validator']) {
      const copies = events.filter(e => e.type === type);
      assert.ok(copies.every(e => e.to <= 3 && e.to >= 1 && Math.abs(e.to - e.from) === 1));
      const grow = copies.find(e => e.to > e.from);
      assert.ok(grow && grow.loadShare >= 0.4, JSON.stringify(copies));
      assert.equal(grow.reason, fast ? 'time-to-full' : 'share');
      if (fast) assert.ok(grow.loadShare < 0.8 && grow.timeToFull < grow.leadSeconds);
      else assert.ok(grow.loadShare >= 0.8);
      assert.ok(copies.some(e => e.tick > grow.tick && e.reason === 'down'), JSON.stringify(copies));
    }
    assert.ok(new Set(result.traffic.map(p => p.gateway)).size <= 2);
  }
});

test('83.6 pinned default ladder, reactive startup and an unpinned comparison', async t => {
  const compare = await runPlayers(100, 'scripted', { settings: { 'test.cpuPinning': 0 } });
  assert.equal(compare.error, null);
  assert.equal(compare.metrics.cpuPinning.pinned, 0);
  t.diagnostic('unpinned ' + JSON.stringify({ pass: compare.pass, timing: compare.report.checks[7].observed }));
  const p = run(['runner.js','ladder','--steps','5,25,50,100']);
  t.diagnostic(p.stderr.trim());
  const rows = lines(p.stdout);
  assert.equal(rows.length, 12);
  for (const row of rows) {
    assert.equal(row.preStartCopies, false);
    assert.equal(row.pinned, true);
    assert.equal(row.metrics.inputMs.endToEnd.count, row.metrics.inputs.workerCommands);
  }
  assert.equal(p.status, 0, p.stderr);
  assert.ok(rows.every(r => r.pass));
});

function evidence(report) {
  const block = report.match(/```jsonl\n([\s\S]*?)\n```/);
  assert.ok(block, 'missing saved run records');
  return lines(block[1]);
}

test('83.7 step 4 report tables reproduce the saved JSON lines', () => {
  const report = fs.readFileSync(path.join(docs, 'STEP4_REPORT_2026-12-12.md'), 'utf8');
  const records = evidence(report);
  const rows = records.filter(r => r.values).map(r => '| ' + r.values.join(' | ') + ' |');
  assert.deepEqual(report.split('\n').filter((s, i, all) => s.startsWith('| ') && !all[i + 1]?.startsWith('|---')), rows);
  for (const key of ['ladder','big-battle','one-target','ackAfterStore','slots-per-move','stream','scaling'])
    assert.ok(records.some(r => r.source === key), 'Missing run ' + key);
});

test('83.8 restart prints estimate and owner command, and is refused', () => {
  const p = run(['runner.js','nats-restart']);
  assert.equal(p.status, 1);
  assert.match(p.stderr, /PLANNED: .* minutes/);
  assert.match(p.stderr, /NOT STARTED.*nats-restart --owner-approved/);
  assert.equal(p.stdout, '');
});
