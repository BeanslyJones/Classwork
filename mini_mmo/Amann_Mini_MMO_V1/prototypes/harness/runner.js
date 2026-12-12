// AMANN ASSAULT - build 80 (step 4A): the hand-off harness, the RUNNER.  [OURS - gap-fill] A TEST TOOL: never shipped.
//
// Starts N virtual workers, the real step 3 conductor and coordinator, the auditor and the traffic on a real NATS server with JetStream, runs one scenario
// for test.ticks ticks, and prints a PASS/FAIL table for the checks of HB 10.4 that build 80 covers: 1 (planned move within one tick boundary), 2 (no slot
// owned twice), 3 (no ship lost), 4 (no input or packet lost), 6 (bytes per hand-off). Checks 5, 7 to 11 need the fault injector, the virtual players and
// the ladder: builds 81 to 83. Every threshold is a setting (test.check*.*, test.handoffMaxBytesPerSlot).
//
//   node runner.js [steady|balance|drain|moveback|all] [--set name=value ...] [--owner-approved] [--list]
//   exit code 0 = every check PASS, 1 = a FAIL, an error, a run refused for its length, or an unknown scenario, 2 = no NATS server with JetStream
// A run expected to take longer than test.ownerApprovalOverMin minutes is NOT started (owner rule, HB 10.2): the runner prints the command and the time instead.
'use strict';
const { createWorld, usable, URL } = require('./world.js');
const { SCENARIOS } = require('./scenarios.js');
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

// o: { settings, workers, hooks, expectMoves, plan }. Returns null when there is no NATS with JetStream.
async function runScenario(name, o) {
  o = o || {};
  const sc = SCENARIOS[name]; if (!sc) throw new Error('Unknown scenario: ' + name + ' (known: ' + Object.keys(SCENARIOS).join(', ') + ')');
  const settings = Object.assign({}, sc.settings(baseOf(o.settings)), o.settings || {});
  const bad = settleProblem(baseOf(settings));
  if (bad) return { scenario: name, description: sc.description, error: bad, actions: [], report: null, pass: false };
  const world = await createWorld({ settings, workers: o.workers, hooks: o.hooks, expectMoves: o.expectMoves === undefined ? sc.expectMoves : o.expectMoves });
  if (!world) return null;
  const startedAt = Date.now();
  const result = { scenario: name, description: sc.description, error: null, actions: [], report: null };
  try {
    await world.start();
    const g = world.get, warm = g('test.warmupTicks'), stopAt = warm + g('test.ticks'), endAt = stopAt + g('test.settleTicks');
    const actions = (o.plan || sc.plan(g)).map(a => Object.assign({ fired: false }, a, { tick: warm + a.at }));
    const ctx = { world, coordinator: world.coordinator, state: {} };
    let finish, failed = null; const done = new Promise(r => { finish = r; });
    const note = (what, tick, p) => p.then(r => result.actions.push({ name: what, tick, result: r }), e => { result.actions.push({ name: what, tick, error: e.message }); });
    const sub = world.tickBus.subscribe(TICK_SUBJECT, env => {
      const n = env.body && env.body.tick; if (!Number.isInteger(n)) return;
      if (n === warm) world.traffic.start(n).catch(e => { failed = e; finish(); });
      for (const a of actions) if (!a.fired && n >= a.tick) { a.fired = true; note(a.name, n, Promise.resolve().then(() => a.run(ctx))); }
      if (n === stopAt) world.traffic.stop().catch(() => {});
      if (n >= endAt) finish();
    });
    await world.conductor.start();
    const limit = endAt * g('tick.ms') * g('test.timeoutFactor') + g('test.estimateOverheadMs');
    const timer = setTimeout(() => { failed = new Error('the run did not reach tick ' + endAt + ' within ' + limit + ' ms (conductor at tick ' + world.conductor.currentTick() + ')'); finish(); }, limit);
    await done; clearTimeout(timer); sub();
    await world.conductor.stop();
    await wait(g('tick.ms') * g('tick.ack.deadTicks')); // the last slices and hand-off events still on their way
    if (failed) throw failed;
    result.report = world.auditor.finish();
    result.workers = {}; for (const [id, w] of world.workers) result.workers[id] = w.metrics();
    result.traffic = world.traffic.stats(); result.coordinator = world.coordinator.metrics(); result.conductor = world.conductor.metrics();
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
  const rows = Object.values(r.report.checks).map(c => ({ id: '#' + c.id, check: CHECK_NAMES[c.id], threshold: c.threshold, observed: c.observed + (c.evidenceProblem ? '  [' + c.evidenceProblem + ']' : ''), result: c.na ? 'n/a' : c.pass ? 'PASS' : 'FAIL' }));
  const cols = [['id', ''], ['check', 'Check'], ['threshold', 'Threshold'], ['observed', 'Observed'], ['result', 'Result']];
  const width = {}; for (const [k, h] of cols) width[k] = Math.max(h.length, ...rows.map(x => String(x[k]).length));
  const row = x => cols.map(([k]) => String(x[k]).padEnd(width[k])).join('  ').trimEnd();
  lines.push(row(Object.fromEntries(cols))); lines.push(cols.map(([k]) => '-'.repeat(width[k])).join('  '));
  for (const x of rows) lines.push(row(x));
  for (const c of Object.values(r.report.checks)) if (!c.pass && !c.na) for (const v of c.list) lines.push('  FAIL #' + c.id + ' tick ' + v.tick + (v.worker ? ' worker ' + v.worker : '') + ': ' + v.what);
  for (const c of Object.values(r.report.checks)) if (!c.pass && !c.na && c.evidenceProblem) lines.push('  FAIL #' + c.id + ' evidence: ' + c.evidenceProblem);
  const e = r.report.evidence;
  lines.push('  audited ' + e.ticks + ' ticks, ' + e.ships + ' ships admitted, ' + e.packets + ' change packets, ' + e.inputs + ' level inputs, ' + e.oneoffs + ' one-offs, ' + e.moves + ' planned slot moves (' + e.handoffs + ' hand-offs)');
  lines.push('  RESULT: ' + (r.pass ? 'PASS' : 'FAIL') + '   (checks 5 and 7 to 11 are builds 81 to 83)');
  return lines.join('\n');
}

// ---- command line ----
function parseArgs(argv) {
  const out = { scenarios: [], settings: {}, approved: false, list: false, errors: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--owner-approved') out.approved = true;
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
  if (args.list) { for (const [n, sc] of Object.entries(SCENARIOS)) console.log(n.padEnd(Math.max(...Object.keys(SCENARIOS).map(k => k.length))) + '  ' + sc.description); return 0; }
  const names = !args.scenarios.length || args.scenarios.includes('all') ? Object.keys(SCENARIOS) : args.scenarios;
  for (const n of names) if (!SCENARIOS[n]) { console.error('Unknown scenario: ' + n + ' (known: ' + Object.keys(SCENARIOS).join(', ') + ', all)'); return 1; }
  const u = await usable();
  if (!u.ok) { console.error('ERROR: ' + u.why + '. Start NATS with JetStream (nats-server -js) and run again.'); return 2; }
  const g = baseOf(args.settings), settle = settleProblem(g);
  if (settle) { console.error('NOT STARTED: ' + settle); return 1; }
  const limitMs = g('test.ownerApprovalOverMin') * g('test.msPerMinute');
  const total = names.reduce((sum, n) => sum + estimateMs(n, args.settings), 0);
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

if (require.main === module) main(process.argv.slice(2)).then(code => { process.exitCode = code; setTimeout(() => process.exit(code), 0); }, e => { console.error(e); process.exit(1); });
module.exports = { settleProblem, runScenario, formatReport, estimateMs, parseArgs, main };
