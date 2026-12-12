// AMANN ASSAULT - build 80 (step 4A) and 81 (step 4B): the hand-off harness, the RUNNER.  [OURS - gap-fill] A TEST TOOL: never shipped.
//
// Starts N virtual workers, the real step 3 conductor and coordinator, the auditor and the traffic on a real NATS server with JetStream, runs one scenario
// for test.ticks ticks, and prints a PASS/FAIL table for the checks of HB 10.4 that builds 80 and 81 cover: 1 (planned move within one tick boundary), 2 (no slot
// owned twice), 3 (no ship lost), 4 (no input or packet lost), 5 (crash takeover resumes quickly), 6 (bytes per hand-off), 7 (ladder budgets), 8 (defender hits), 9 (a fenced
// worker is never used), 10 (nothing lasting from an unconfirmed tick), 11 (a lost gated copy). Check 7 runs on the virtual-player ladder.
// Scenarios of build 81 add rows F1 to F5 that are NOT HB checks ([OURS - gap-fill]: conductor and coordinator failover, orphan placement, the real moveBack, bus faults).
// Every threshold is a setting (test.check*.*, test.handoffMaxBytesPerSlot).
//
//   node runner.js [<scenario>...|all] [--set name=value ...] [--owner-approved] [--list]      (--list prints the scenario names)
//   exit code 0 = every check PASS, 1 = a FAIL, an error, a run refused for its length, or an unknown scenario, 2 = no NATS server with JetStream
// A run expected to take longer than test.ownerApprovalOverMin minutes is NOT started (owner rule, HB 10.2): the runner prints the command and the time instead.
'use strict';
const { createWorld, usable, URL } = require('./world.js');
const { automatic, SCENARIOS, EXPERIMENTS } = require('./scenarios.js');
const { CHECK_NAMES } = require('./auditor.js');
const { TICK_SUBJECT } = require('../spine/conductor.js');
const S = require('../shared/setting-defaults.js');

const wait = ms => new Promise(r => setTimeout(r, ms));
const baseOf = overrides => n => (overrides && n in overrides) ? overrides[n] : S.get(n);

// Planned length of a run in ms: warm-up + traffic + settle ticks, plus the set-up allowance (what the owner rule is measured against).
function estimateMs(name, overrides) {
  const sc = SCENARIOS[name]; if (!sc) throw new Error('Unknown scenario: ' + name);
  const g = baseOf(Object.assign({}, sc.settings(baseOf(overrides)), overrides || {}));
  return (g('test.warmupTicks') + g('test.ticks') + g('test.settleTicks')) * g('test.tickMs') + g('test.estimateOverheadMs');
}

// test.settleTicks must leave the auditor time to reach the deadline of the last packet (admit lead) and input; below that a lost packet could never be counted. Refused, not clamped.
function settleProblem(g) {
  const need = g('test.auditDeadlineTicks') + g('test.admitLeadTicks');
  return g('test.settleTicks') < need ? 'test.settleTicks (' + g('test.settleTicks') + ') must be at least test.auditDeadlineTicks + test.admitLeadTicks (' + need + '): the last packets could not be audited. Run refused.' : null;
}

const mergeHooks = (...lists) => { const out = {}; for (const l of lists) for (const [w, h] of Object.entries(l || {})) out[w] = Object.assign(out[w] || {}, h); return out; };

// o: { settings, workers, hooks, expectMoves, expect, plan, egressHooks, lastingHooks }. Returns null when there is no NATS with JetStream.
async function runScenario(name, o) {
  o = o || {};
  if (EXPERIMENTS[name] && !o.players) throw Error('Use experimentPlan and experimentRow for ' + name);
  const sc = EXPERIMENTS[name] || (o.players ? { description: o.players.count + ' ' + o.players.mode + ' players', expectMoves: 1,
    settings: () => ({ 'test.tickMs': S.get('tick.ms') }), plan: () => [] } : SCENARIOS[name]);
  if (!sc) throw new Error('Unknown scenario: ' + name + ' (known: ' + Object.keys(SCENARIOS).join(', ') + ')');
  const settings = Object.assign({}, sc.settings(baseOf(o.settings)), o.settings || {});
  const bad = settleProblem(baseOf(settings));
  if (bad) return { scenario: name, description: sc.description, error: bad, actions: [], report: null, pass: false };
  const shared = {}, gs = baseOf(settings);
  const hooks = mergeHooks(sc.hooks ? sc.hooks(gs, shared) : {}, o.hooks);
  const worldOpts = typeof sc.world === 'function' ? sc.world(gs) : (sc.world || {});
  const world = await createWorld({ settings, players: o.players, workers: o.workers, hooks, world: worldOpts, egressHooks: o.egressHooks, lastingHooks: o.lastingHooks,
    expectMoves: o.expectMoves === undefined ? sc.expectMoves : o.expectMoves, expect: Object.assign({}, sc.expect || {}, o.expect || {}) });
  if (!world) return null;
  const startedAt = Date.now();
  const result = { scenario: name, description: sc.description, error: null, actions: [], report: null };
  try {
    await world.start();
    const g = world.get, warm = g('test.warmupTicks'), stopAt = warm + g('test.ticks'), endAt = stopAt + g('test.settleTicks');
    const actions = (o.plan || sc.plan(g, shared)).map(a => Object.assign({ fired: false }, a, { tick: warm + a.at }));
    const ctx = { world, coordinator: world.coordinator, state: {}, shared };
    let finish, failed = null; const done = new Promise(r => { finish = r; });
    const note = (what, tick, p) => p.then(r => result.actions.push({ name: what, tick, result: r }), e => { result.actions.push({ name: what, tick, error: e.message }); });
    const move = world.players && name !== 'slots-per-move' ? playerPlan(world, warm, stopAt) : null;
    const sub = world.tickBus.subscribe(TICK_SUBJECT, env => {
      const n = env.body && env.body.tick; if (!Number.isInteger(n)) return;
      if (world.players && n >= warm && n < stopAt) {
        try { world.players.tick(n); move?.tick(n, note); }
        catch (e) { failed = e; finish(); }
      }
      if (world.traffic && n === warm) world.traffic.start(n).catch(e => { failed = e; finish(); });
      for (const a of actions) if (!a.fired && n >= a.tick) { a.fired = true; note(a.name, n, Promise.resolve().then(() => a.run(ctx))); }
      if (world.traffic && n === stopAt) world.traffic.stop().catch(() => {});
      if (n >= endAt) finish();
    });
    await world.startConductors();
    const limit = endAt * g('tick.ms') * g('test.timeoutFactor') + g('test.estimateOverheadMs');
    const timer = setTimeout(() => { failed = new Error('the run did not reach tick ' + endAt + ' within ' + limit + ' ms (conductor at tick ' + world.currentTick() + ')'); finish(); }, limit);
    await done; clearTimeout(timer); sub(); move?.unsubscribe();
    await world.stopConductors();
    await wait(g('tick.ms') * g('tick.ack.deadTicks')); // the last slices and hand-off events still on their way
    if (failed) throw failed;
    result.report = world.auditor.finish();
    if (world.metrics) {
      await world.players.settled();
      const { check, metrics } = await world.metrics.finish();
      metrics.scaling = world.players.scaling;
      metrics.preStartCopies = !!g('test.preStartCopies');
      const affinity = [...Object.values(metrics.workerMs.placement),
        ...Object.values(metrics.ingest).filter(c => c.placement).map(c => c.placement)];
      metrics.cpuPinning = { requested: !!g('test.cpuPinning'), pinned: affinity.filter(c => c.pinned).length,
        threads: affinity.length, complete: affinity.length > 0 && affinity.every(c => c.pinned) };
      result.metrics = result.report.metrics = metrics;
      result.report.evidence.unvalidated = metrics.inputs.unvalidated;
      result.report.checks['7'] = check;
      result.report.pass = result.report.pass && check.pass;
    }
    if (sc.rows) { for (const x of sc.rows(ctx, result.report, g)) result.report.checks[x.id] = x; const cs = Object.values(result.report.checks); result.report.pass = cs.every(c => c.na || c.pass) && cs.some(c => !c.na); }
    result.faults = world.faults.slice(); result.injector = world.injector.stats();
    result.workers = {}; for (const [id, w] of world.workers) result.workers[id] = await w.metrics();
    result.traffic = (world.players || world.traffic).stats(); result.coordinator = world.coordinator.metrics(); result.conductor = world.conductor.metrics();
    result.settings = { workers: world.ids.length, slots: g('slots.count'), shards: g('shards.count'), tickMs: g('tick.ms'), ticks: endAt, trafficTicks: g('test.ticks') };
    result.log = world.log;
  } catch (e) { result.error = e.stack || String(e); }
  result.ms = Date.now() - startedAt;
  await world.close();
  result.pass = !result.error && !!(result.report && result.report.pass);
  return result;
}

// ---- the report ----
function formatReport(r) {
  const lines = [];
  const s = r.settings || {};
  lines.push('HAND-OFF HARNESS  scenario ' + r.scenario + (s.workers ? '  (' + s.workers + ' workers, ' + s.slots + ' slots, ' + s.shards + ' shards, tick ' + s.tickMs + ' ms, ' + s.ticks + ' ticks, ' + r.ms + ' ms wall)' : ''));
  lines.push('  ' + r.description);
  if (r.error) { lines.push('  ERROR: ' + r.error.split('\n')[0]); return lines.join('\n'); }
  const rows = Object.values(r.report.checks).map(c => ({ id: /^\d+$/.test(c.id) ? '#' + c.id : c.id, check: c.name || CHECK_NAMES[c.id], threshold: c.threshold, observed: c.observed + (c.evidenceProblem ? '  [' + c.evidenceProblem + ']' : ''), result: c.na ? 'n/a' : c.pass ? 'PASS' : 'FAIL' }));
  const cols = [['id', ''], ['check', 'Check'], ['threshold', 'Threshold'], ['observed', 'Observed'], ['result', 'Result']];
  const width = {}; for (const [k, h] of cols) width[k] = Math.max(h.length, ...rows.map(x => String(x[k]).length));
  const row = x => cols.map(([k]) => String(x[k]).padEnd(width[k])).join('  ').trimEnd();
  lines.push(row(Object.fromEntries(cols))); lines.push(cols.map(([k]) => '-'.repeat(width[k])).join('  '));
  for (const x of rows) lines.push(row(x));
  for (const c of Object.values(r.report.checks)) if (!c.pass && !c.na) for (const v of c.list) lines.push('  FAIL #' + c.id + ' tick ' + v.tick + (v.worker ? ' worker ' + v.worker : '') + ': ' + v.what);
  for (const c of Object.values(r.report.checks)) if (!c.pass && !c.na && c.evidenceProblem) lines.push('  FAIL #' + c.id + ' evidence: ' + c.evidenceProblem);
  const e = r.report.evidence;
  lines.push('  audited ' + e.ticks + ' ticks, ' + e.ships + ' ships admitted, ' + e.packets + ' change packets, ' + e.inputs + ' level inputs, ' + e.oneoffs + ' one-offs, ' + e.moves + ' planned slot moves (' + e.handoffs + ' hand-offs)');
  lines.push('  RESULT: ' + (r.pass ? 'PASS' : 'FAIL'));
  return lines.join('\n');
}

// Build 82 [OURS - gap-fill]. Pick an occupied slot from real slices midway
// through the run. Prefer a shot in flight that will land just before APPLY
// changes hands, so the incoming owner must read another worker's slice.
function playerPlan(world, warm, stopAt) {
  const view = world.auditor.view, lead = world.get('placement.leadTicks');
  const mid = Math.floor((warm + stopAt) / 2), latest = new Map();
  let requested = false;
  const unsubscribe = world.tickBus.subscribe('combat.slice.*', env => latest.set(env.body.worker, env.body));
  return {
    unsubscribe,
    tick(n, note) {
      if (requested || n < mid - lead) return;
      const slices = [...latest.values()];
      const occupied = new Set(slices.flatMap(s => Object.entries(s.slots)
        .filter(([, state]) => state.ships.length).map(([slot]) => Number(slot))));
      const shot = slices.flatMap(s => s.projectiles).find(q => q.landsAt === n + lead - 1 && occupied.has(q.target?.slot));
      if (!shot && n < mid + world.get('test.projectile.ttlTicks')) return;
      const slot = shot ? shot.target.slot : occupied.values().next().value;
      if (slot === undefined) return;
      const version = view.versionAt(n), from = view.ownerOf(version, slot);
      const to = world.ids.find(w => w !== from && view.slotsOwnedBy(version, w).length);
      if (!to) return;
      requested = true;
      note('move occupied slot ' + slot + ' from ' + from + ' to ' + to, n, world.coordinator.moveSlot(slot, to));
    }
  };
}

function runPlayers(count, mode, opts = {}) {
  return runScenario('ladder', { ...opts, players: { count, mode, hooks: opts.playerHooks } });
}

const checkIds = Object.keys({ ...CHECK_NAMES, '7': 'Tick and input budgets' });
const status = c => c.na ? 'n/a' : c.pass ? 'PASS' : 'FAIL';
function ladderRow(players, mode, r) {
  const checks = {};
  for (const id of checkIds) {
    const c = r.report?.checks[id] || { id, pass: false, observed: r.error || 'no result' };
    checks[id] = { ...c, status: status(c) };
  }
  const evidence = r.report?.evidence;
  const pass = !!(r.pass && evidence?.oneoffs && r.traffic.every(p => !p.refused && p.ships.length));
  return { players, mode, pinned: r.metrics?.cpuPinning.complete ?? false, preStartCopies: r.metrics?.preStartCopies ?? false, pass, error: r.error || (!pass && r.pass ? 'incomplete roster or no one-offs' : null),
    checks, metrics: r.metrics, evidence, playerStats: r.traffic, ms: r.ms };
}

// Recheck the saved observations as well as the verdict. Never start a world here.
function verified(row) {
  if (row?.pass !== true || row.error || !(row.evidence?.oneoffs > 0) || !(row.evidence.moves > 0) ||
      !(row.evidence.handoffs > 0) || row.evidence.hits !== row.evidence.hitsApplied ||
      row.playerStats?.length !== row.players || !row.playerStats.every(p =>
        !p.refused && p.ships.length && p.sent === p.accepted + p.rejected)) return false;
  if (!checkIds.every(id => {
    const c = row.checks?.[id];
    return c && c.status === status(c) && (c.na ? ['5', '9', '11'].includes(id) && !!c.observed : c.pass === true && !c.evidenceProblem);
  })) return false;
  const { workerMs, auditorMs, inputMs, inputs, limits } = row.metrics;
  const within = (value, max) => Number.isFinite(value) && value >= 0 && value <= max;
  const sum = key => row.playerStats.reduce((n, p) => n + p[key], 0);
  return ['sent', 'accepted', 'rejected'].every(k => inputs[k] === sum(k)) &&
    inputs.sent === inputs.accepted + inputs.rejected && !inputs.missing && !inputs.unvalidated &&
    inputs.rejected <= inputs.sent * limits.maxRejectShare &&
    inputs.workerCommands === inputs.applied + inputs.superseded &&
    (inputs.traceShare !== 1 || inputMs.endToEnd.count === inputs.workerCommands) &&
    !!auditorMs && Object.values(auditorMs.byWorker).every(w => within(w.all.p99, limits.workerP99Ms)) &&
    within(auditorMs.handoff.max, limits.handoffMaxMs) &&
    Object.values(workerMs.byWorker).every(w => within(w.all.p99, limits.workerP99Ms)) &&
    within(workerMs.all.p99, limits.workerP99Ms) && within(workerMs.handoff.max, limits.handoffMaxMs) &&
    within(inputMs.endToEnd.p99, limits.inputPathP99Ms);
}

function verify(file) {
  try {
    const lines = require('node:fs').readFileSync(file, 'utf8').split(/\r?\n/).filter(s => s.trim());
    if (!lines.length) throw Error('empty results file');
    let failures = 0;
    for (const [i, line] of lines.entries()) if (!verified(JSON.parse(line))) { console.error('FAIL row ' + (i + 1)); failures++; }
    console.log(lines.length + ' rows, ' + failures + ' failed');
    return failures ? 1 : 0;
  } catch (e) { console.error('Cannot verify results: ' + e.message); return 1; }
}

async function ladder(args) {
  const g = baseOf(args.settings);
  const steps = args.steps || g('test.playerSteps'), modes = args.modes || g('test.modes');
  if (args.scenarios.length || !Array.isArray(steps) || !Array.isArray(modes) ||
      !steps.length || !modes.length || steps.some(x => !Number.isSafeInteger(x) || x < 1 || x > S.defaults['test.playerSteps'].max) ||
      modes.some(m => !S.defaults['test.modes'].choices.includes(m))) {
    console.error('Invalid ladder steps or modes'); return 1;
  }
  const ms = args.settings['tick.ms'] ?? args.settings['test.tickMs'] ?? S.get('tick.ms');
  const ticks = g('test.warmupTicks') + g('test.ticks') + g('test.settleTicks');
  const runs = steps.length * modes.length;
  // Budget for joins at the configured admission rate even if the setup burst covers them.
  const joins = steps.reduce((total, count) => total + count, 0) * modes.length * g('test.shipsPerPlayer');
  const admissionMs = joins * g('admission.rateWindowMs') / (g('admission.maxJoinsPerSec') * g('test.admissionCopies'));
  const minutes = (runs * (ticks * ms + g('test.estimateOverheadMs')) + admissionMs) / g('test.msPerMinute');
  console.error('PLANNED: ' + runs + ' runs, about ' + minutes.toFixed(2) + ' minutes');
  if (!Number.isFinite(minutes) || minutes <= 0 || (minutes > g('test.ownerApprovalOverMin') && !args.approved)) {
    console.error('NOT STARTED: over test.ownerApprovalOverMin, requires --owner-approved'); return 1;
  }
  const summary = ['Players  Mode      Result  One-offs  Failed checks'];
  let failed = false;
  for (const count of steps) for (const mode of modes) {
    let r;
    try { r = await runPlayers(count, mode, { settings: args.settings }); }
    catch (e) { r = { error: e.message }; }
    if (!r) { console.error('No NATS with JetStream at ' + URL); return 2; }
    const row = ladderRow(count, mode, r);
    if (!row.pass) failed = true;
    console.log(JSON.stringify(row));
    const failures = checkIds.filter(id => row.checks[id].status === 'FAIL');
    if (!row.pass) {
      if (row.error) console.error(count, mode, row.error);
      for (const id of failures) {
        const c = row.checks[id];
        console.error(count, mode, '#' + id, c.observed, c.threshold || '', c.evidenceProblem || '');
        for (const v of c.list || []) console.error('  ', v.what);
      }
    }
    summary.push([count, mode, row.pass ? 'PASS' : 'FAIL', row.evidence?.oneoffs || 0, failures.join(',') || '-'].join('\t'));
  }
  console.error(summary.join('\n'));
  return failed ? 1 : 0;
}

// [OURS - gap-fill] Expand only the named experiments. Store and drain comparisons
// use the same scripted pilots throughout. Keep stdout machine-readable.
function experimentPlan(names, settings) {
  const g = baseOf(settings), runs = [];
  for (const name of names) {
    const sc = EXPERIMENTS[name];
    const add = (extra = {}, count = g('test.battlePlayers'), mode = 'scripted') =>
      runs.push({ name, count, mode, settings: { ...sc.settings(g), ...settings, ...extra } });
    if (name === 'ackAfterStore') {
      for (const count of g('test.storeSteps')) for (const on of [1, 0]) add({ 'recovery.ackAfterStore': on }, count);
    } else if (name === 'slots-per-move') {
      // One slot per shard. A drain of one worker can then actually fill even
      // the largest batch. A single moveSlot call would never exercise the cap.
      const size = Math.max(...g('test.moveCaps')) * g('test.workers');
      for (const cap of g('test.moveCaps')) add({ 'placement.maxSlotsPerMove': cap, 'test.slotsCount': size, 'test.shardsCount': size });
    } else if (name === 'big-battle' || name === 'one-target') {
      for (const mode of g('test.modes')) add({}, g('test.battlePlayers'), mode);
    } else add();
  }
  return runs;
}

async function experimentRow({ name, count, mode, settings }, opts = {}) {
  const result = await runScenario(name, { ...opts, settings, players: { count, mode, hooks: opts.playerHooks } });
  if (!result) throw Error('NATS with JetStream is required');
  const row = ladderRow(count, mode, result);
  row.scenario = name;
  if (!row.metrics) return row;
  const { workerMs, auditorMs, limits, streams } = row.metrics;
  const clocks = [workerMs, auditorMs];
  row.measurement = {
    ackAfterStore: baseOf(settings)('recovery.ackAfterStore'),
    workerP99Ms: Math.max(...clocks.flatMap(c => Object.values(c.byWorker).map(w => w.all.p99))),
    handoffMaxMs: Math.max(...clocks.map(c => c.handoff.max)),
    streamsNeedingReview: Object.keys(streams).filter(key => streams[key].needsPartitions === true)
  };
  if (name === 'one-target' && (row.evidence.distinctTargets !== 1 || row.evidence.distinctShooters !== count * baseOf(settings)('test.shipsPerPlayer'))) {
    row.error = 'Expected one distinct target and every ship firing';
    row.pass = false;
  }
  if (name === 'slots-per-move') {
    const drain = result.actions.find(a => a.name === 'drain occupied shards');
    const cap = settings['placement.maxSlotsPerMove'];
    const moved = drain?.result?.moved.length ?? 0, batches = drain?.result?.fromTicks.length ?? 0;
    const exercised = moved >= cap && batches === Math.ceil(moved / cap) && row.evidence.handoffs >= moved;
    Object.assign(row.measurement, { cap, moved, batches, exercised, withinLimit: exercised &&
      clocks.every(c => c.handoff.count > 0) && row.measurement.handoffMaxMs <= limits.handoffMaxMs });
    if (!exercised) { row.pass = false; row.error = drain?.error || 'Incomplete drain or batch size not exercised'; }
  }
  return row;
}

// Start only a private child, keep its store across the restart, and never
// signal another process. The child runner gets its own URL before world loads.
async function restartExperiment(run) {
  const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
  const { fork, spawn } = require('node:child_process'), { once } = require('node:events');
  const g = baseOf(run.settings), port = String(g('test.restartPort'));
  const store = fs.mkdtempSync(path.join(os.tmpdir(), 'step4-nats-'));
  let server, child, restarted = false;
  async function start() {
    server = spawn(g('test.natsBin'), ['-a', '127.0.0.1', '-p', port, '-js', '-sd', store], { stdio: ['ignore', 'ignore', 'pipe'] });
    const proc = server;
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('Private NATS startup timed out')), g('test.estimateOverheadMs'));
      const finish = e => { clearTimeout(timer); e ? reject(e) : resolve(); };
      let log = '';
      proc.once('error', finish);
      proc.once('exit', () => finish(Error('Private NATS exited before readiness')));
      proc.stderr.on('data', data => { log += data; if (log.includes('Server is ready')) finish(); });
    });
  }
  async function stop(proc) {
    if (!proc?.pid || proc.exitCode !== null || proc.signalCode) return;
    const exit = once(proc, 'exit');
    proc.kill();
    const timer = setTimeout(() => proc.kill('SIGKILL'), g('test.estimateOverheadMs'));
    try { await exit; } finally { clearTimeout(timer); }
  }
  try {
    await start();
    child = fork(__filename, [], { env: { ...process.env, SPINE_TEST_NATS: 'nats://127.0.0.1:' + port } });
    let change;
    const answer = await new Promise((resolve, reject) => {
      child.once('error', reject);
      child.once('exit', () => reject(Error('Restart runner terminated without a result')));
      child.on('message', m => {
        if (m.restart && !change) {
          change = stop(server).then(start).then(() => { restarted = true; });
          change.catch(reject);
        } else if (m.row) resolve(m.row);
        else if (m.error) reject(Error(m.error));
      });
      child.send({ run });
    });
    await change;
    return { ...answer, restarted, pass: answer.pass && restarted };
  } finally {
    await stop(child); await stop(server);
    fs.rmSync(store, { recursive: true, force: true });
  }
}

async function experiments(args) {
  const g = baseOf(args.settings), runs = experimentPlan(args.scenarios, args.settings);
  const minutes = runs.reduce((sum, r) => sum + estimateMs(r.name, r.settings) +
    r.count * g('test.shipsPerPlayer') * g('admission.rateWindowMs') / (g('admission.maxJoinsPerSec') * g('test.admissionCopies')), 0) / g('test.msPerMinute');
  console.error('PLANNED: ' + runs.length + ' runs, about ' + minutes.toFixed(2) + ' minutes');
  if (!Number.isFinite(minutes) || minutes <= 0 || (!args.approved && (minutes > g('test.ownerApprovalOverMin') || runs.some(r => EXPERIMENTS[r.name].ownerOnly)))) {
    console.error('NOT STARTED. Owner command: node harness/runner.js ' + args.scenarios.join(' ') +
      Object.entries(args.settings).map(([key, value]) => ' --set ' + key + '=' + value).join('') + ' --owner-approved');
    return 1;
  }
  let bad = false, best = null;
  for (const r of runs) {
    const row = r.name === 'nats-restart' ? await restartExperiment(r) : await experimentRow(r);
    if (!row.pass) bad = true;
    if (row.measurement?.withinLimit && row.pass) best = Math.max(best ?? 0, row.measurement.cap);
    console.log(JSON.stringify(row));
    console.error(r.name, r.count, r.mode, row.pass ? 'PASS' : 'FAIL', row.error || '',
      Object.values(row.checks).filter(c => !c.pass && !c.na).map(c => '#' + c.id + ' ' + c.observed).join(' '));
  }
  if (args.scenarios.includes('slots-per-move')) console.log(JSON.stringify({ largestSafeSlotsPerMove: best }));
  return bad ? 1 : 0;
}

// ---- command line ----
function parseArgs(argv) {
  const out = { scenarios: [], settings: {}, approved: false, list: false, errors: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!i && (a === 'ladder' || a === 'verify')) out.command = a;
    else if (out.command === 'ladder' && (a === '--steps' || a === '--modes')) {
      const values = (argv[++i] || '').split(',');
      if (a === '--steps') out.steps = values.map(Number); else out.modes = values;
    }
    else if (a === '--owner-approved') out.approved = true;
    else if (a === '--list') out.list = true;
    else if (a === '--set') { const kv = String(argv[++i] || ''), at = kv.indexOf('='); if (at < 1) out.errors.push('--set needs name=value'); else { const raw = kv.slice(at + 1); out.settings[kv.slice(0, at)] = raw !== '' && Number.isFinite(Number(raw)) ? Number(raw) : raw; } }
    else if (a.startsWith('--')) out.errors.push('Unknown option ' + a);
    else out.scenarios.push(a);
  }
  return out;
}
async function main(argv) {
  const args = parseArgs(argv);
  if (args.errors.length) { console.error(args.errors.join('\n')); return 1; }
  if (args.command === 'verify') return args.scenarios.length === 1 ? verify(args.scenarios[0]) : 1;
  if (args.command === 'ladder') return ladder(args);
  if (args.list) { for (const [n, sc] of Object.entries(SCENARIOS)) console.log(n.padEnd(Math.max(...Object.keys(SCENARIOS).map(k => k.length))) + '  ' + sc.description); return 0; }
  if (args.scenarios.some(n => Object.hasOwn(EXPERIMENTS, n))) {
    if (!args.scenarios.every(n => Object.hasOwn(EXPERIMENTS, n))) {
      console.error('Run player experiments separately from the automatic scenario suite'); return 1;
    }
    return experiments(args);
  }
  const names = !args.scenarios.length || args.scenarios.includes('all') ? automatic : args.scenarios;
  for (const n of names) if (!SCENARIOS[n]) { console.error('Unknown scenario: ' + n + ' (known: ' + Object.keys(SCENARIOS).join(', ') + ', all)'); return 1; }
  const u = await usable();
  if (!u.ok) { console.error('ERROR: ' + u.why + '. Start NATS with JetStream (nats-server -js) and run again.'); return 2; }
  const g = baseOf(args.settings), settle = settleProblem(g);
  if (settle) { console.error('NOT STARTED: ' + settle); return 1; }
  const limitMs = g('test.ownerApprovalOverMin') * g('test.msPerMinute');
  const total = names.reduce((sum, n) => sum + estimateMs(n, args.settings), 0);
  console.log('PLANNED: ' + names.length + ' scenarios, about ' + (total / g('test.msPerMinute')).toFixed(1) + ' minutes (owner approval needed over ' + g('test.ownerApprovalOverMin') + ' minutes)');
  if (total > limitMs && !args.approved) {
    console.error('NOT STARTED: expected ' + (total / g('test.msPerMinute')).toFixed(1) + ' minutes, over test.ownerApprovalOverMin (' + g('test.ownerApprovalOverMin') + '). The owner runs it:');
    console.error('  node prototypes/harness/runner.js ' + names.join(' ') + Object.entries(args.settings).map(([k, v]) => ' --set ' + k + '=' + v).join('') + ' --owner-approved');
    return 1;
  }
  let bad = 0;
  for (const n of names) {
    const r = await runScenario(n, { settings: args.settings });
    if (!r) { console.error('ERROR: no NATS server with JetStream at ' + URL); return 2; }
    console.log(formatReport(r) + '\n');
    if (!r.pass) bad++;
  }
  console.log(bad ? 'OVERALL: FAIL (' + bad + ' of ' + names.length + ' scenarios)' : 'OVERALL: PASS (' + names.length + ' scenarios)');
  return bad ? 1 : 0;
}

if (require.main === module && process.send && process.argv.length === 2) {
  process.once('message', async ({ run }) => {
    try {
      const plan = [{ at: Math.floor(baseOf(run.settings)('test.ticks') / 2), name: 'restart private NATS', run: async () => { process.send({ restart: true }); } }];
      process.send({ row: await experimentRow(run, { plan }) });
    } catch (e) { process.send({ error: e.message }); }
  });
} else if (require.main === module) main(process.argv.slice(2)).then(code => { process.exitCode = code; process.stdout.write('', () => process.stderr.write('', () => process.exit(code))); }, e => { console.error(e); process.exit(1); });
module.exports = { experimentPlan, experimentRow, runPlayers, settleProblem, runScenario, formatReport, estimateMs, parseArgs, main };
