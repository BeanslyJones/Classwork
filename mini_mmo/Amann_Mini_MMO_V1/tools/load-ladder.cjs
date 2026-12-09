'use strict';
// Build 60: durable load ladder. How many ships can the server core take?
// Runs the REAL coordinator, journal and worker runtimes in this one process, in a throwaway folder,
// once per step, with more pilots each step. Never touches the game's data folder.
//
//   node tools\load-ladder.cjs                       (defaults below)
//   node tools\load-ladder.cjs --pilots 8,32,112 --rooks 8 --seconds 60 --behaviour cruise
//
// Options
//   --pilots LIST     pilots per step, comma separated                         [8,16,32,64,112]
//   --rooks N         Rooks per pilot (1-8); ships per pilot = N + 1 dropship  [8]  (112 pilots x 9 = 1008 ships)
//   --seconds S       seconds per step                                         [60]
//   --tick-ms MS      tick budget; ticks are paced like the game (0 = run flat out)  [75]
//   --behaviour B     stationary | cruise | mixed                              [cruise]
//                       stationary: no commands (pure server cost, most repeatable)
//                       cruise:     every pilot orders one of its ships to a new heading every --order-every ticks
//                       mixed:      half the pilots cruise, half stay still
//   --order-every N   ticks between one pilot's orders                         [10]
//   --budget MS       a step "fails" when its p95 tick goes over this           [same as --tick-ms, or 75]
//   --keep-going      run every step even after one fails                     [stop at the first failed step]
//   --seed N          world seed                                              [4242]
//   --json FILE       also write the full result as JSON                      [load-ladder-<time>.json]
//
// Workers: AMANN_WORKERS (default 2). Seats: raised automatically to fit the largest step.
// Limits of this tool: the workers run in this process, one after another, so worker time adds up instead of
// overlapping as it does in the real game (separate processes). The network, gateway and screens are not in it;
// tools\sim-players.cjs covers those. The ships do not fight: durable mode has no AI.
const path = require('node:path'), fs = require('node:fs'), os = require('node:os');
const arg = (name, def) => { const i = process.argv.indexOf('--' + name); return i > 0 && process.argv[i + 1] !== undefined ? process.argv[i + 1] : def; };
const flag = name => process.argv.includes('--' + name);
const PILOTS = String(arg('pilots', '8,16,32,64,112')).split(',').map(Number);
if (!PILOTS.length || PILOTS.some(n => !Number.isInteger(n) || n < 1 || n > 256)) { console.error('--pilots must be whole numbers from 1 to 256'); process.exit(2); }
const ROOKS = +arg('rooks', 8), SECONDS = +arg('seconds', 60), TICK_MS = +arg('tick-ms', 75);
const BEHAVIOUR = arg('behaviour', 'cruise'), ORDER_EVERY = Math.max(1, +arg('order-every', 10));
const BUDGET = +arg('budget', TICK_MS || 75), KEEP_GOING = flag('keep-going'), SEED = +arg('seed', 4242);
if (!['stationary', 'cruise', 'mixed'].includes(BEHAVIOUR)) { console.error('--behaviour must be stationary, cruise or mixed'); process.exit(2); }
if (!(Number.isInteger(ROOKS) && ROOKS >= 1 && ROOKS <= 8)) { console.error('--rooks must be 1-8'); process.exit(2); }
// Seats must be known before the game modules load (they read AMANN_MAX_SEATS once).
const need = Math.max(...PILOTS), even = need + (need & 1);
if (!process.env.AMANN_MAX_SEATS || +process.env.AMANN_MAX_SEATS < need) process.env.AMANN_MAX_SEATS = String(Math.max(8, even));
// Builds 62-63: the newest tick (AMANN_RECORDER=on, R3) unless set otherwise; AMANN_RECORDER=r2 gives the build 62 tick.
// The recorder itself is not in this tool (in the game it runs in its own process). AMANN_RECORDER=off measures the old tick.
if (!process.env.AMANN_RECORDER) process.env.AMANN_RECORDER = 'on';
// M1: AMANN_TICK is recorded with the results. This tool drives the coordinator in this process with no bus, so it always
// measures the conductor tick; use tools/virtual-lan.cjs to measure AMANN_TICK=clock.
const TICK_MODE = process.env.AMANN_TICK || 'conductor';
// Build 66: the journal runs in this process here (openJournal below, no bus), so there is no separate service table: the ladder records the
// in-process services instead (the conductor, the workers and the journal all share this process; there is no cargo or recorder process).
const SERVICES = () => [{role: 'conductor', n: 0, inProcess: true}, ...SHARDS.map(n => ({role: 'worker', n, inProcess: true})), {role: 'journal', n: 0, inProcess: true, mode: 'inline'}];
const circ = path.join(__dirname, '..', 'prototypes', '02-combat', 'circular');
const {createCoordinator} = require(path.join(circ, 'coordinator'));
const {openJournal} = require(path.join(circ, 'journal'));
const {createWorkerRuntime} = require(path.join(circ, 'worker-runtime'));
const {SHARDS, SEAT_LIMIT, WORKER_COUNT} = require(path.join(circ, 'scale'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const q = (a, p) => { a = a.filter(Number.isFinite).sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.floor(p * a.length))] : NaN; };
const r2 = v => Number.isFinite(v) ? +v.toFixed(2) : null;

async function runStep(pilots) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'amann-ladder-'));
  const journal = openJournal(path.join(dir, 'journal.sqlite'));
  const rt = SHARDS.map(shard => createWorkerRuntime({shard}));
  const cargo = {prepare: async () => { throw Error('no cargo in the load ladder'); }, decide: async () => { throw Error('no cargo in the load ladder'); }};
  const c = createCoordinator({directory: dir, journal, requestWorker: async (s, m, p) => rt[s][m](p), cargo});
  const seats = Array.from({length: pilots}, (_, i) => i), perPilot = ROOKS + 1;
  try {
    await c.start({mode: 'circular', seed: SEED, dropSeats: seats, radiation: 'uniform-matched-v1', deployment: {version: 1, rooksPerPilot: ROOKS, unload: 'sequential'}});
    const ticks = [], stages = [], end = performance.now() + SECONDS * 1000;
    let next = performance.now(), behind = 0, rejected = 0;
    while (performance.now() < end) {
      const tick = c.currentTick();
      if (BEHAVIOUR !== 'stationary') for (const seat of seats) {
        if (BEHAVIOUR === 'mixed' && seat % 2) continue;
        if ((tick + seat) % ORDER_EVERY) continue;
        const unit = seat * perPilot + ((tick / ORDER_EVERY | 0) % perPilot);
        try { c.enqueue({type: 'order', unit, angle: ((tick * 7919 + seat * 104729) % 6283) / 1000, ctl: seat, team: seat & 1}); } catch { rejected++; }
      }
      const t0 = performance.now();
      await c.step({seats});
      ticks.push(performance.now() - t0);
      const m = c.lastStepMetrics && c.lastStepMetrics(); if (m) stages.push(m);
      if (c.maintenance) c.maintenance();
      if (TICK_MS > 0) { next += TICK_MS; const wait = next - performance.now(); if (wait > 0) await sleep(wait); else { behind++; if (-wait > TICK_MS * 3) next = performance.now(); } }
    }
    const med = k => r2(q(stages.map(s => s[k]), 0.5));
    const keys = stages.length ? Object.keys(stages[0]).filter(k => k.endsWith('Ms') && k !== 'totalMs') : [];
    const top = keys.map(k => [k, med(k)]).filter(([, v]) => v !== null).sort((a, b) => b[1] - a[1]).slice(0, 8);
    return {pilots, ships: pilots * perPilot, alive: stages.length ? stages[stages.length - 1].alive : null, ticks: ticks.length,
      ticksPerSec: r2(ticks.length / SECONDS), tickMedianMs: r2(q(ticks, 0.5)), tickP95Ms: r2(q(ticks, 0.95)), tickMaxMs: r2(Math.max(...ticks)),
      lateTicks: behind, rejectedOrders: rejected, proposalBytes: med('proposalBytes'), checkpointChars: med('vCheckpointChars'),
      topStagesMedianMs: Object.fromEntries(top), stagesMedianMs: Object.fromEntries(keys.map(k => [k, med(k)]))};
  } finally {
    try { c.close(); } catch {} try { journal.close(); } catch {}
    fs.rmSync(dir, {recursive: true, force: true});
  }
}

(async () => {
  console.log(`Load ladder: pilots ${PILOTS.join(' > ')}, ${ROOKS + 1} ships each, ${SECONDS} s per step, behaviour ${BEHAVIOUR}, ` +
    `tick ${TICK_MS || 'flat out'} ms, budget ${BUDGET} ms, ${WORKER_COUNT} workers (in this process), up to ${SEAT_LIMIT} seats, recorder mode ${process.env.AMANN_RECORDER}, tick ${TICK_MODE}${TICK_MODE === 'conductor' ? '' : ' (not run here: this tool always measures the conductor tick)'}.`);
  const steps = [];
  for (const pilots of PILOTS) {
    process.stdout.write(`  ${String(pilots).padStart(3)} pilots / ${String(pilots * (ROOKS + 1)).padStart(4)} ships ... `);
    let s;
    try { s = await runStep(pilots); } catch (e) { s = {pilots, ships: pilots * (ROOKS + 1), error: e.code || e.message}; }
    steps.push(s);
    if (s.error) { console.log('ERROR ' + s.error); if (!KEEP_GOING) break; continue; }
    const ok = s.tickP95Ms <= BUDGET;
    console.log(`tick median ${s.tickMedianMs} ms, p95 ${s.tickP95Ms} ms, ${s.ticksPerSec} ticks/s, proposal ${Math.round((s.proposalBytes || 0) / 1024)} KB` + (ok ? '' : '  << OVER BUDGET'));
    console.log('        biggest stages (median ms): ' + Object.entries(s.topStagesMedianMs).map(([k, v]) => k.replace(/Ms$/, '') + ' ' + v).join(', '));
    if (!ok && !KEEP_GOING) { console.log('  Stopped: p95 tick over budget. Use --keep-going to run the remaining steps.'); break; }
  }
  const out = arg('json', `load-ladder-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  fs.writeFileSync(out, JSON.stringify({format: 'amann-load-ladder-v1', at: new Date().toISOString(), node: process.version, platform: process.platform,
    cpus: os.cpus().length, options: {pilots: PILOTS, rooks: ROOKS, seconds: SECONDS, tickMs: TICK_MS, behaviour: BEHAVIOUR, orderEvery: ORDER_EVERY, budget: BUDGET, workers: WORKER_COUNT, seed: SEED, recorder: process.env.AMANN_RECORDER, tick: TICK_MODE, tickMeasured: 'conductor', settle: (process.env.AMANN_SETTLE || 'point').toLowerCase(), journal: 'inline', services: SERVICES()}, steps}, null, 2));
  console.log('Saved ' + path.resolve(out));
})().catch(e => { console.error(e); process.exit(1); });
