'use strict';
// Build 60: virtual LAN players, ramped. For each step this starts a FRESH throwaway Mini MMO (its own NATS broker,
// conductor + workers and gateway, on separate ports, in a temporary data folder), joins N virtual pilots through the
// real lobby with tools\sim-players.cjs, measures, then shuts everything down and deletes the folder.
// It never touches the game's own data folder or ports (game 8083 / NATS 4423).
//
//   node tools\virtual-lan.cjs                                (defaults below)
//   node tools\virtual-lan.cjs --steps 8,16,32,64 --step-seconds 60 --lag 40 --jitter 20
//
// Options
//   --steps LIST        pilots per step                                  [8,16,32,64]
//   --step-seconds S    measuring time per step                          [60]
//   --behaviour B       fight | random (see sim-players)                 [fight]
//   --cmd-rate R        commands per second per pilot                    [5]
//   --lag, --jitter, --kbps, --reset-every   slow-network options, passed to sim-players
//   --game-port P       gateway port for the test game                   [8093]
//   --nats-port P       NATS port for the test game                      [4433]
//   --keep-going        run every step even after one fails               [stop at the first failed step]
//   --out FILE          result file                                       [virtual-lan-<time>.json]
// Workers: AMANN_WORKERS (default 2). Seats are raised automatically to fit the largest step.
// The first quarter of each step (at most 10 s) is warm-up and is not measured on the server side.
// A step "fails" if pilots get under 10 frames per second on average, or the server's p95 tick goes over its budget.
const path = require('node:path'), fs = require('node:fs'), os = require('node:os'), http = require('node:http');
const {spawn} = require('node:child_process');
const arg = (name, def) => { const i = process.argv.indexOf('--' + name); return i > 0 && process.argv[i + 1] !== undefined ? process.argv[i + 1] : def; };
const ROOT = path.join(__dirname, '..');
const STEPS = String(arg('steps', '8,16,32,64')).split(',').map(Number);
if (!STEPS.length || STEPS.some(n => !Number.isInteger(n) || n < 1 || n > 256)) { console.error('--steps must be whole numbers from 1 to 256'); process.exit(2); }
const STEP_SECONDS = +arg('step-seconds', 60), GAME_PORT = +arg('game-port', 8093), NATS_PORT = +arg('nats-port', 4433);
const KEEP_GOING = process.argv.includes('--keep-going');
const PASS = ['behaviour', 'cmd-rate', 'lag', 'jitter', 'kbps', 'reset-every'].flatMap(k => arg(k, null) === null ? [] : ['--' + k, arg(k)]);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const q = (a, p) => { a = a.filter(Number.isFinite).sort((x, y) => x - y); return a.length ? +a[Math.min(a.length - 1, Math.floor(p * a.length))].toFixed(2) : null; };
const NATS_EXE = process.platform === 'win32' ? path.join(ROOT, 'nats-server.exe') : 'nats-server';
const PREFIX = 'amann.virtual.lan';

function get(port, p) {
  return new Promise(resolve => { const req = http.get({host: '127.0.0.1', port, path: p}, res => { res.resume(); resolve(res.statusCode); }); req.on('error', () => resolve(0)); req.setTimeout(2000, () => { req.destroy(); resolve(0); }); });
}
function run(cmd, args, env, label, logs) {
  const child = spawn(cmd, args, {cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true});
  const keep = d => { logs.push(`[${label}] ` + d.toString().trimEnd()); if (logs.length > 400) logs.splice(0, logs.length - 400); };
  child.stdout.on('data', keep); child.stderr.on('data', keep);
  return child;
}
function stop(child) { return new Promise(resolve => { if (!child || child.exitCode !== null || child.signalCode) return resolve(); child.once('exit', resolve); child.kill(); setTimeout(() => { try { child.kill('SIGKILL'); } catch {} resolve(); }, 5000); }); }

async function runStep(pilots, seatLimit) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'amann-vlan-')), logs = [], kids = [];
  const env = {...process.env, CIRCULAR_DATA_DIR: path.join(dir, 'world'), NATS_PREFIX: PREFIX, AMANN_MINI_MMO: '1', AMANN_MMO_RESERVE_BYTES: '268435456',
    BUS: `nats://127.0.0.1:${NATS_PORT}`, CIRCULAR_DROP: '1', CIRCULAR_DURABLE: '1', CIRCULAR_DEPLOYMENT: 'manifest-v1', CIRCULAR_MINING: 'rook-v1',
    CIRCULAR_RADIATION: 'uniform-matched-v1', WEATHER: '', PORT: String(GAME_PORT), GAME_PORT: String(GAME_PORT), AMANN_BIND: '127.0.0.1', PLAY_TICK_MS: '75',
    AMANN_PROPOSAL_RING: '5', AMANN_IDLE_MAINTENANCE: '1', AMANN_BUFFERED_INTAKE: '1', AMANN_INTAKE_LIMITS: '1', AMANN_MAX_SEATS: String(seatLimit), SEATS: String(seatLimit), AMANN_RECORDER: process.env.AMANN_RECORDER || 'on', AMANN_TICK: process.env.AMANN_TICK || 'conductor', AMANN_SETTLE: process.env.AMANN_SETTLE || 'point', AMANN_JOURNAL: process.env.AMANN_JOURNAL || 'process'};
  const perf = [];
  let bus = null;
  try {
    kids.push(run(NATS_EXE, ['-a', '127.0.0.1', '-p', String(NATS_PORT)], env, 'nats', logs));
    await sleep(1500);
    kids.push(run(process.execPath, [path.join('prototypes', '02-combat', 'play-shard-conductor.js')], env, 'conductor', logs));
    kids.push(run(process.execPath, [path.join('prototypes', '02-combat', 'gateway.js')], env, 'gateway', logs));
    let up = false; for (let i = 0; i < 60 && !up; i++) { up = (await get(GAME_PORT, '/drop/state')) > 0; if (!up) await sleep(500); }
    if (!up) throw Error('the test game did not start (gateway not answering)');
    // Server-side numbers: the same sim.perf the browser's performance export records.
    const {connectBus} = require(path.join(ROOT, 'prototypes', 'shared', 'bus-nats.js'));
    bus = await connectBus(env.BUS, {prefix: PREFIX});
    let measuring = false; bus.subscribe('sim.perf', m => { if (measuring && m && m.durableStages) perf.push(m); });
    const out = path.join(dir, 'players.json');
    const players = run(process.execPath, [path.join('tools', 'sim-players.cjs'), '--url', `http://127.0.0.1:${GAME_PORT}`, '--pilots', String(pilots), '--seconds', String(STEP_SECONDS), '--json', out, ...PASS], env, 'players', logs);
    // The round starts when every pilot is ready; measure the server while the players measure.
    // Skip the first seconds: the first ticks of a new world are slow (code warming up, empty caches).
    const warm = setTimeout(() => { measuring = true; }, Math.min(10, STEP_SECONDS / 4) * 1000);
    const code = await new Promise(resolve => players.once('exit', resolve));
    clearTimeout(warm); measuring = false;
    if (code !== 0 || !fs.existsSync(out)) throw Error('sim-players failed (exit ' + code + '): ' + logs.filter(l => l.startsWith('[players]')).slice(-3).join(' | '));
    const client = JSON.parse(fs.readFileSync(out, 'utf8'));
    const stage = k => q(perf.map(m => m.durableStagesMean && m.durableStagesMean[k]), 0.5);
    const keys = perf.length ? Object.keys(perf[perf.length - 1].durableStagesMean || {}).filter(k => k.endsWith('Ms') && k !== 'totalMs') : [];
    const server = {samples: perf.length, ships: perf.length ? perf[perf.length - 1].ships : null, tickMedianMs: q(perf.map(m => m.stepMs), 0.5), tickP95Ms: q(perf.map(m => m.stepMs), 0.95),
      ticksPerSec: q(perf.map(m => m.ticksPerSec), 0.5), budgetMs: perf.length ? perf[0].budgetMs : 75, gatewaySnapKB: q(perf.map(m => m.snapKB), 0.5),
      // Build 61 (R1): the recorder's own report (it runs in its own process; its cost is not in the tick).
      recorder: (() => { const r = perf.length ? perf[perf.length - 1].recorder : null, s = r && r.status; return r ? {mode: r.mode, send: r.send, statusAgeMs: r.statusAgeMs,
        ...(s ? {verified: s.verified, failed: s.failed, missing: s.missing, lastError: s.lastError, pointAgeTicks: s.pointAgeTicks, points: s.points, every: s.every,
          verifyMsMax: s.verifyMsMax, flushMsMax: s.flushMsMax, pendingTicks: s.pendingTicks, slicesUnmatched: s.slicesUnmatched} : {})} : null; })(),
      // Build 65 (section 8.2): the value path as the conductor measured it (cargo transactions per second, ms per transaction, ...); the last report of the step.
      value: perf.length ? perf[perf.length - 1].value || null : null,
      // Build 66 (section 9.2, 9.3): the value queue, clock failures, and the service table (the last one of the step, and every role that was ever missing).
      valueQueue: perf.length ? perf[perf.length - 1].valueQueue ?? null : null, valueQueueMaxAgeMs: perf.length ? perf[perf.length - 1].valueQueueMaxAgeMs ?? null : null,
      clockFailures: perf.length ? perf[perf.length - 1].clockFailures ?? null : null, journal: perf.length ? perf[perf.length - 1].journal ?? null : null,
      services: perf.length ? perf[perf.length - 1].services || null : null,
      missingRoles: [...new Set(perf.flatMap(m => (m.services || []).filter(r => r.missing).map(r => r.role + '.' + r.n)))],
      topStagesMedianMs: Object.fromEntries(keys.map(k => [k, stage(k)]).filter(([, v]) => v !== null).sort((a, b) => b[1] - a[1]).slice(0, 8))};
    return {pilots, seatLimit, client: client.total, server};
  } finally {
    try { if (bus && bus.close) await bus.close(); } catch {}
    for (const k of kids.reverse()) await stop(k);
    try { fs.rmSync(dir, {recursive: true, force: true}); } catch {}
  }
}

(async () => {
  const seatLimit = Math.max(8, ...STEPS.map(n => n + (n & 1)));
  console.log(`Virtual LAN: steps ${STEPS.join(' > ')} pilots, ${STEP_SECONDS} s each, test game on port ${GAME_PORT} (NATS ${NATS_PORT}), up to ${seatLimit} seats.`);
  if (process.platform === 'win32' && !fs.existsSync(NATS_EXE)) { console.error('nats-server.exe is missing from the game folder.'); process.exit(1); }
  const results = [];
  for (const n of STEPS) {
    process.stdout.write(`  ${String(n).padStart(3)} pilots ... `);
    let r; try { r = await runStep(n, seatLimit); } catch (e) { r = {pilots: n, error: e.message}; }
    results.push(r);
    if (r.error) { console.log('ERROR ' + r.error); if (!KEEP_GOING) break; continue; }
    const c = r.client || {}, s = r.server;
    const fps = c.framesPerSecAvg || 0, over = s.tickP95Ms !== null && s.tickP95Ms > s.budgetMs, ok = fps >= 10 && !over;
    console.log(`${(fps).toFixed(1)} frames/s per pilot, ${(c.wireKBsTotal || 0).toFixed(0)} KB/s total, worst cmd p95 ${Math.round(c.cmdMsP95Worst || 0)} ms | ` +
      `server ${s.ships} ships, tick median ${s.tickMedianMs} ms p95 ${s.tickP95Ms} ms, ${s.ticksPerSec} ticks/s` + (ok ? '' : '  << FAILED'));
    if (s.recorder) { const r = s.recorder; console.log(`        recorder (${r.mode}): ${r.verified ?? '?'} restore points checked, ${r.failed ?? '?'} failed, ${r.missing ?? '?'} missing, newest is ${r.pointAgeTicks ?? '?'} ticks old, ` +
      `check max ${r.verifyMsMax ?? '?'} ms, write max ${r.flushMsMax ?? '?'} ms, sent ${r.send.sent} (${r.send.refused} refused, ${r.send.failed} lost)`); }
    if (s.services) console.log('        services: ' + s.services.map(x => x.role + (x.role === 'worker' || x.n ? '.' + x.n : '') + (x.missing ? ' MISSING' : ' ' + (x.cpuPct ?? '?') + '%')).join(', ') + (s.missingRoles.length ? '  << MISSING at some point: ' + s.missingRoles.join(', ') : '') +
      (s.value ? ' | value: ' + s.value.txPerSec + ' tx/s, queue ' + s.valueQueue + ' (oldest ' + s.valueQueueMaxAgeMs + ' ms), effects/s ' + s.value.effectsSeen : '') + (s.clockFailures ? ' | clock failures ' + s.clockFailures : ''));
    if (Object.keys(s.topStagesMedianMs).length) console.log('        biggest stages (median ms): ' + Object.entries(s.topStagesMedianMs).map(([k, v]) => k.replace(/Ms$/, '') + ' ' + v).join(', '));
    if (!ok && !KEEP_GOING) { console.log('  Stopped at the first failed step. Use --keep-going to run the rest.'); break; }
  }
  const file = arg('out', `virtual-lan-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  fs.writeFileSync(file, JSON.stringify({format: 'amann-virtual-lan-v1', at: new Date().toISOString(), platform: process.platform, cpus: os.cpus().length,
    options: {steps: STEPS, stepSeconds: STEP_SECONDS, passed: PASS, workers: process.env.AMANN_WORKERS || '2', tick: process.env.AMANN_TICK || 'conductor', settle: process.env.AMANN_SETTLE || 'point', journal: process.env.AMANN_JOURNAL || 'process'}, results}, null, 2));
  console.log('Saved ' + path.resolve(file));
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
