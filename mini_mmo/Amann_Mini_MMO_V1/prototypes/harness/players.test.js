// Build 82 (4C) [OURS - gap-fill]. These integration tests require the real NATS and JetStream spine.
// Reuse the first scripted run for its independent input, timing and hit observations.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { createRequire } = require('node:module');
const { spawnSync } = require('node:child_process');
const { setTimeout: wait } = require('node:timers/promises');
const { runPlayers, runScenario, formatReport } = require('./runner.js');
const { createWorld } = require('./world.js');
const { SLICE_SUBJECT } = require('./virtual-worker.js');
const S = require('../shared/setting-defaults.js');

const small = 5, modes = ['static', 'scripted', 'bots'], steps = [small, 25, 50, 100];
const limitMs = S.get('test.msPerMinute') * S.get('test.ownerApprovalOverMin');
const memory = { 'streams.storage': 'memory' };
const run = async (mode, opts) => {
  const r = await runPlayers(small, mode, { settings: memory, ...opts });
  assert.ok(r, 'NATS with JetStream required');
  assert.equal(r.error, null, r.error);
  return r;
};
// Build 83 [OURS - gap-fill] Gateway client sequences start at a clock-derived value.
// Compare accepted commands in protocol order within each player, independent of
// interleaved validator callbacks across connections. Preserve gaps and payloads.
const repeatSettings = { ...memory, 'test.scalingEnabled': 0, 'test.preStartCopies': 0 };
const scripted = async (settings = repeatSettings) => {
  const sends = [], accepted = [];
  const result = await run('scripted', { settings, playerHooks: {
    onSend: input => sends.push(input), onAccepted: input => accepted.push(input)
  } });
  const base = new Map();
  accepted.sort((a, b) => a.player.localeCompare(b.player) || a.clientSeq - b.clientSeq);
  return { result, sends, accepted: accepted.map(({ player, clientSeq, ...command }) => {
    if (!base.has(player)) base.set(player, clientSeq);
    return { player, seq: clientSeq - base.get(player), ...command };
  }) };
};
let first;
const initial = () => first || (first = scripted());

// [OURS - gap-fill] A4: the client may cross into world.js only at the named
// service lifecycle boundary. Walk all other literal CommonJS imports without
// executing them. Reject dynamic access rather than silently skipping an edge.
function checkPlayerGraph(entry) {
  const world = require.resolve('./world.js');
  const allowed = new Set(['launchGateway', 'launchAdmission', 'launchValidator',
    'preparePlayerStreams', 'cleanupPlayerStreams', 'joinedSubject']);
  const visited = new Set();
  function visit(file) {
    if (visited.has(file)) return;
    visited.add(file);
    const src = fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
    assert.doesNotMatch(src, /\b(openInputsStore|publishChange|publishRawInput|createVirtualWorker)\b/, 'writer or worker in ' + file);
    const resolve = createRequire(file).resolve;
    const rest = src.replace(/\brequire\s*\(\s*(['"])([^'"]+)\1\s*\)/g, (match, quote, name, offset) => {
      const dep = resolve(name);
      if (dep === world) {
        const bindings = src.slice(0, offset).match(/\bconst\s*\{([^{}]+)\}\s*=\s*$/);
        assert.ok(bindings, 'world imports must be explicitly destructured in ' + file);
        for (const key of bindings[1].split(',').map(k => k.trim()).filter(Boolean))
          assert.ok(allowed.has(key), 'forbidden world export ' + key);
      } else {
        assert.ok(path.isAbsolute(dep), 'unexpected player dependency ' + dep);
        visit(dep);
      }
      return '';
    });
    assert.doesNotMatch(rest, /\b(?:require|import)\b/, 'unresolved dependency in ' + file);
  }
  visit(entry);
}

test('82.1 inputs only through the gateway, every applied input has a validator record', async () => {
  checkPlayerGraph(require.resolve('./players.js'));
  const { result: r } = await initial();
  assert.ok(r.report.evidence.appliedInputTicks > 0);
  assert.ok(r.metrics.inputs.applied > 0);
  assert.equal(r.metrics.inputs.unvalidated, 0);
});

test('82.1b indirect access to the change writer fails the player graph check', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'build83-graph-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const entry = path.join(dir, 'entry.js'), helper = path.join(dir, 'fixture.js');
  fs.writeFileSync(entry, "module.exports = require('./fixture.js');\n");
  fs.writeFileSync(helper, "module.exports = {};\n");
  checkPlayerGraph(entry);
  const modulePath = require.resolve('../spine/changes.js');
  fs.writeFileSync(helper, 'module.exports = require(' + JSON.stringify(modulePath) + ');\n');
  assert.throws(() => checkPlayerGraph(entry), e => {
    t.diagnostic(e.message.split('\n')[0]);
    return /writer or worker in .*changes\.js/.test(e.message);
  });
});

// Observe the entire roster on a single post-admission tick. A refused player could
// have an empty local ship list even if a bad join packet had escaped to a worker.
async function roster(count, settings, hooks) {
  const w = await createWorld({ settings: { ...memory, ...settings }, players: { count, mode: 'static', hooks } });
  assert.ok(w, 'NATS with JetStream required');
  try {
    await w.start();
    const seen = new Map(), tick = w.get('test.warmupTicks');
    const unsubscribe = w.tickBus.subscribe(SLICE_SUBJECT + '.>', ({ body }) => {
      if (body.tick === tick) seen.set(body.worker, body.slots);
    });
    await w.startConductors();
    const deadline = Date.now() + w.get('test.estimateOverheadMs');
    while (seen.size < w.ids.length && Date.now() < deadline) await wait(w.get('test.loadRetryMs'));
    unsubscribe();
    assert.equal(seen.size, w.ids.length, 'missing worker slices at tick ' + tick);
    const ships = [];
    for (const slots of seen.values()) for (const [slot, state] of Object.entries(slots)) {
      for (const ship of state.ships) ships.push({ player: ship.player, slot: String(slot), id: ship.id });
    }
    const players = w.players.stats();
    const expected = players.flatMap(p => p.ships.map(id => ({ player: p.id, slot: String(p.slot), id })));
    const byId = (a, b) => String(a.id).localeCompare(String(b.id));
    assert.deepEqual(ships.sort(byId), expected.sort(byId));
    return players;
  } finally { await w.close(); }
}

test('82.2 both a bad token and a full gateway leave the refused player with zero ships', async () => {
  // [OURS - gap-fill] An immediate second copy at admission requires predictive startup.
  const spread = await roster(2, { 'gateway.maxPlayersPerCopy': 1, 'test.gatewayCopies': 1, 'test.preStartCopies': 1 }, {});
  assert.equal(new Set(spread.map(p => p.gateway)).size, 2);
  assert.ok(spread.every(p => p.ships.length === S.get('test.shipsPerPlayer')));
  for (const reason of ['auth', 'full']) {
    const players = reason === 'auth'
      ? await roster(2, {}, { badToken: index => index === 0 })
      : await roster(2, { 'gateway.maxPlayersPerCopy': 1, 'test.gatewayCopies': 1, 'test.validatorCopies': 1, 'placement.maxCopies': 1 }, {});
    assert.equal(players.length, 2);
    const refused = players.find(p => p.refused === reason);
    assert.ok(refused, JSON.stringify(players));
    assert.deepEqual(refused.ships, []);
    assert.equal(players.find(p => !p.refused).ships.length, S.get('test.shipsPerPlayer'));
  }
});

test('82.3 three distinct ships for one player, all three in the right slice slot', async () => {
  const players = await roster(1, {}, {});
  assert.equal(players.length, 1);
  assert.equal(players[0].ships.length, 3);
  assert.equal(new Set(players[0].ships).size, 3);
});

test('82.4 five players in all three modes, checks 1 to 11 and one-off evidence', async () => {
  for (const mode of modes) {
    const controls = [];
    const playerHooks = { onSend: msg => { if (msg.kind === 'controls') controls.push(msg.payload); } };
    const r = mode === 'scripted' ? (await initial()).result : await run(mode, { playerHooks });
    if (mode === 'static') assert.ok(controls.every(c => !c.steer && !c.throttle));
    if (mode === 'bots') assert.ok(controls.some(c => c.fire && c.steer), 'no bot steered toward a visible target');
    assert.equal(r.pass, true, formatReport(r));
    for (let id = 1; id <= 11; id++) {
      const c = r.report.checks[id];
      if (c.na) assert.match(c.observed, /n\/a \(.+\)/);
      else assert.equal(c.pass, true, mode + ' check ' + id);
    }
    assert.ok(r.report.checks[4].pass && r.report.checks[7].pass);
    assert.ok(r.report.evidence.oneoffs >= 10, mode + ': ' + r.report.evidence.oneoffs + ' one-offs');
    const { workerMs, inputMs, streams, ingest } = r.metrics;
    const placements = Object.values(workerMs.placement);
    assert.equal(placements.length, S.get('test.workers'));
    const all = placements.concat(Object.values(ingest).filter(c => c.placement).map(c => c.placement));
    const pinned = all.filter(p => p.pinned);
    assert.equal(r.metrics.cpuPinning.requested, true);
    assert.equal(r.metrics.cpuPinning.pinned, pinned.length);
    assert.ok(all.every(p => p.pinned || p.reason));
    if (process.platform === 'linux' && os.availableParallelism() >= all.length &&
        require('node:child_process').spawnSync('taskset', ['-pc', String(process.pid)]).status === 0 &&
        all.every(p => p.pinned || p.reason === 'No distinct Linux CPU available'))
      assert.equal(pinned.length, all.length);
    assert.equal(new Set(pinned.map(p => p.cpu)).size, pinned.length);
    assert.equal(new Set(pinned.map(p => p.tid)).size, pinned.length);
    for (const sample of [workerMs.normal, workerMs.handoff, inputMs.gatewayToValidator, inputMs.validatorToWorker, inputMs.endToEnd]) {
      assert.ok(sample.count > 0 && sample.p50 >= 0 && sample.p50 <= sample.p99 && sample.p99 <= sample.max, JSON.stringify(sample));
    }
    for (const key of ['raw_inputs', 'inputs', 'inputs_oneoff', 'combat_recovery', 'changes', 'shardmap']) {
      const stream = streams[key];
      assert.ok(stream.samples > 2 && stream.writesPerSecond > 0 && stream.lag >= 0, key + ' ' + JSON.stringify(stream));
    }
    for (const [role, setting] of [['worker', 'workers'], ['gateway', 'gatewayCopies'], ['validator', 'validatorCopies']]) {
      const copies = Object.keys(ingest).filter(k => k.startsWith(role + '#'));
      assert.equal(copies.length, S.get('test.' + setting));
      assert.ok(copies.every(k => ingest[k].messagesPerSecond >= 0) && copies.some(k => ingest[k].messagesPerSecond > 0));
    }
    assert.equal(r.traffic.length, small);
    for (const p of r.traffic) {
      assert.ok(p.sent > 0 && p.oneoffs > 0 && p.frames > 0 && p.lastFrameTick >= 0, JSON.stringify(p));
      assert.equal(p.sent, p.accepted + p.rejected);
    }
  }
});

test('82.5 repeated scripted runs without scaling or pre-start send and accept identical inputs', async () => {
  const a = await initial(), b = await scripted();
  for (const { sends, accepted, result } of [a, b]) {
    assert.equal(result.pass, true, formatReport(result));
    assert.ok(result.metrics.scaling.every(event => event.reason === 'startup'));
    assert.ok(sends.some(i => i.kind === 'controls' && i.payload.steer), 'no scripted steering');
    assert.equal(accepted.length, sends.length);
    assert.ok(accepted.some(i => i.kind === 'controls' && i.payload.steer), 'no accepted steering');
  }
  assert.deepEqual(b.sends, a.sends);
  assert.deepEqual(b.accepted, a.accepted);
});

test('82.5b scripted sends remain stable as live gateway and validator copies grow', async () => {
  const a = await initial(), b = await scripted({ ...memory,
    'test.gatewayInputsPerSec': 40, 'test.validatorInputsPerSec': 40, 'scale.rateWindowSec': 1,
    'service.loadSustainTicks': 1, 'test.scaleSampleTicks': 13, 'scale.maxCopies': 3 });
  // [OURS - gap-fill] Five players exceed 80% of two 40-input/s copies at the battle tick.
  for (const type of ['gateway', 'validator']) {
    assert.ok(b.result.metrics.scaling.some(e => e.type === type && e.tick >= 0 && e.from === 2 && e.to === 3));
    const copies = Object.entries(b.result.metrics.ingest).filter(([k]) => k.startsWith(type + '#'));
    assert.equal(copies.length, 3);
    assert.ok(copies.every(([, v]) => v.messages > 0));
  }
  assert.equal(new Set(b.result.traffic.map(p => p.gateway)).size, 3);
  assert.ok(b.result.traffic.every(p => p.sent === p.accepted));
  assert.ok(a.sends.some(i => i.kind === 'controls' && i.payload.steer), 'no scripted steering');
  assert.deepEqual(b.sends, a.sends);
});

function broken(r, id) {
  assert.equal(r.pass, false, formatReport(r));
  const c = r.report.checks[id];
  assert.equal(c.na, false);
  assert.equal(c.pass, false, formatReport(r));
  assert.ok(c.list.length, formatReport(r));
  return c.list;
}

test('82.6 stalled validators fail check 7 and name the unaccepted input count', async t => {
  const r = await run('scripted', { playerHooks: { stallValidators: true } });
  const missing = r.traffic.reduce((sum, p) => sum + p.sent - p.accepted - p.rejected, 0);
  assert.ok(missing > 0);
  const v = broken(r, 7).find(v => v.what.startsWith(missing + ' inputs never accepted'));
  assert.ok(v, formatReport(r));
  t.diagnostic(v.what);
});

test('82.7 slow worker fails check 7, naming the worker and a slowed tick', async t => {
  const from = S.get('test.warmupTicks'), until = from + S.get('test.slowTicks');
  const slowed = n => n >= from && n < until;
  const r = await run('static', { hooks: { w1: { slowMs: n => slowed(n) ? S.get('tick.ms') + S.get('test.slowMs') : 0 } } });
  const v = broken(r, 7).find(v => v.worker === 'w1' && slowed(v.tick));
  assert.ok(v, formatReport(r));
  t.diagnostic('worker ' + v.worker + ' tick ' + v.tick + ': ' + v.what);
});

test('82.7b check 7 catches an under-reporting worker using the independent auditor clock', async t => {
  const from = S.get('test.warmupTicks'), until = from + S.get('test.slowTicks');
  const slowed = n => n >= from && n < until;
  const r = await run('static', { hooks: { w1: {
    underreportMs: true, slowMs: n => slowed(n) ? S.get('tick.ms') + S.get('test.slowMs') : 0
  } } });
  const v = broken(r, 7).find(v => v.worker === 'w1' && slowed(v.tick) && v.what.includes('auditor clock'));
  assert.ok(v, formatReport(r));
  assert.equal(r.metrics.workerMs.byWorker.w1.all.max, 0);
  assert.ok(r.metrics.auditorMs.byWorker.w1.all.p99 > r.metrics.limits.workerP99Ms);
  t.diagnostic(v.what);
});

function hits(r) {
  assert.equal(r.error, null, r.error);
  assert.equal(r.report.checks[8].pass, true, formatReport(r));
  const e = r.report.evidence;
  assert.ok(e.hitsCross > 0 && e.hits >= S.get('test.minHits'));
  assert.equal(e.hitsApplied, e.hits);
}
test('82.8 defender applies every hit once with cross-worker fire', async () => {
  hits((await initial()).result);
});

test('82.8b check 8 reports a projectile whose shooter is absent from the slice', async t => {
  // [OURS - gap-fill] Corrupt only the shooter reference at pickup, leaving all
  // ships and application counters intact. Neither the shot nor its target is removed.
  let shot;
  const corrupt = (slot, section) => {
    const q = section.projectiles.find(p => p.target && p.landsAt > section.tick);
    if (shot || !q) return;
    shot = q.id;
    q.shooter = 'absent-shooter';
  };
  const r = await runScenario('drain', { settings: memory, hooks: { w4: { dropShipAtLoad: corrupt } } });
  assert.equal(r.error, null, r.error);
  assert.ok(shot, 'no in-flight shot at hand-off');
  const v = broken(r, 8).find(v => v.what.includes('hit could not be checked') && v.what.includes(shot));
  assert.ok(v, formatReport(r));
  assert.deepEqual(Object.values(r.report.checks).filter(c => !c.na && !c.pass).map(c => c.id), ['8']);
  t.diagnostic(v.what);
});

test('82.9 defender applies every hit once across deaths before apply and after publish', async () => {
  for (const name of ['kill-before-apply', 'kill-after-publish']) {
    const r = await runScenario(name, { settings: memory });
    hits(r);
    assert.equal(r.report.facts.kills[0].point, name.slice('kill-'.length));
    assert.ok(r.report.evidence.takeovers > 0 && r.report.evidence.hitsAcross > 0);
  }
});

for (const [number, hook] of [['82.10', 'skipHit'], ['82.11', 'applyHitTwice']]) {
  test(number + ' ' + hook + ' on one hit fails only check 8 and identifies the shot and ship', async t => {
    let brokenHit;
    const once = hit => {
      if (brokenHit) return false;
      brokenHit = { ...hit };
      return true;
    };
    const r = await runScenario('steady', { settings: memory, hooks: { w1: { [hook]: once } } });
    assert.equal(r.error, null, r.error);
    assert.ok(brokenHit, 'hit hook was never called');
    const v = broken(r, 8).find(v => v.what.includes(brokenHit.shot) && v.what.includes(brokenHit.ship));
    assert.ok(v, JSON.stringify(brokenHit) + '\n' + formatReport(r));
    assert.deepEqual(Object.values(r.report.checks).filter(c => !c.na && !c.pass).map(c => c.id), ['8']);
    t.diagnostic(v.what);
  });
}

const cli = (...args) => {
  const p = spawnSync(process.execPath, [path.join(__dirname, 'runner.js'), ...args], { encoding: 'utf8', timeout: limitMs });
  assert.ifError(p.error);
  return p;
};
const estimate = p => {
  const match = p.stderr.match(/([\d.]+) minutes/);
  assert.ok(match, p.stderr);
  return Number(match[1]);
};
const rowsOf = p => {
  assert.equal(p.status, 0, p.stderr);
  return p.stdout.trim().split(/\r?\n/).map(line => JSON.parse(line));
};
function verify(t, rows, status) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'build82-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'results.jsonl');
  fs.writeFileSync(file, rows.map(r => JSON.stringify(r)).join('\n') + '\n');
  const p = cli('verify', file);
  assert.equal(p.status, status, p.stderr);
}

test('82.12 default ladder estimates above the owner limit and refuses before starting', () => {
  const p = cli('ladder');
  assert.equal(p.status, 1, p.stderr);
  assert.ok(estimate(p) > S.get('test.ownerApprovalOverMin'));
  assert.match(p.stderr, /NOT STARTED/);
  assert.equal(p.stdout.trim(), '');
});

test('82.13 verify accepts saved pass rows and rejects one failed row', t => {
  const rows = rowsOf(cli('ladder', '--steps', String(small), '--modes', 'static'));
  assert.equal(rows.length, 1);
  verify(t, rows, 0);
  const bad = JSON.parse(JSON.stringify(rows[0]));
  bad.pass = false;
  Object.assign(bad.checks[7], { pass: false, status: 'FAIL' });
  verify(t, [...rows, bad], 1);
});

test('82.14 ladder 5 to 100 passes all twelve runs within the owner budget and verifies offline', t => {
  const p = cli('ladder', '--steps', steps.join(','));
  assert.ok(estimate(p) < S.get('test.ownerApprovalOverMin'));
  const rows = rowsOf(p);
  assert.equal(rows.length, steps.length * modes.length);
  for (const count of steps) for (const mode of modes) {
    const row = rows.find(r => r.players === count && r.mode === mode);
    assert.ok(row && row.pass, count + ' ' + mode + '\n' + p.stderr);
    assert.ok(row.evidence.oneoffs > 0 && row.evidence.handoffs > 0);
    assert.equal(row.checks[7].status, 'PASS');
    assert.equal(row.preStartCopies, false);
    assert.equal(row.metrics.cpuPinning.requested, true);
    assert.equal(row.pinned, row.metrics.cpuPinning.complete);
    if (!row.pinned) assert.match(p.stderr, /CPU pinning unavailable/);
    if (count === 100) {
      for (const type of ['gateway', 'validator']) {
        const copies = Object.entries(row.metrics.ingest).filter(([k]) => k.startsWith(type + '#'));
        assert.ok(copies.length > S.get('test.' + type + 'Copies'));
        assert.ok(copies.every(([, v]) => v.messages > 0));
      }
      assert.ok(new Set(row.playerStats.map(p => p.gateway)).size > S.get('test.gatewayCopies'));
    }
  }
  verify(t, rows, 0);
  t.diagnostic(p.stderr.trim());
});
