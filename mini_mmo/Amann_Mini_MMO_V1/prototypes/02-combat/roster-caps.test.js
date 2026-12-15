'use strict';
// Build 73 [OURS - gap-fill]: open-roster caps. Teams (roster.teams), seats (seats.max / AMANN_MAX_SEATS) and battle
// workers (workers.count / AMANN_WORKERS) are settings, not fixed 2s and 8s.
// The worker-count checks run in child processes because circular/scale.js reads AMANN_WORKERS once at start-up.
// They reuse the coordinator recovery pattern of circular/coordinator.test.js (real worker runtimes, real journal and
// coordinator database): a world runs, one worker is killed (replaced by a fresh runtime with no state, as a restarted
// process is), the coordinator recovers, and the next ticks must equal an uninterrupted run.
const test = require('node:test'), assert = require('node:assert/strict');
const path = require('node:path'), { spawnSync } = require('node:child_process');

if (process.env.ROSTER_CAPS_CHILD === '1') {
  child().then(r => { process.stdout.write('RESULT ' + JSON.stringify(r) + '\n'); }, e => { process.stdout.write('ERROR ' + (e.stack || e) + '\n'); process.exitCode = 1; });
} else {
  const S = require('../shared/setting-defaults.js'), STORE = require('./ship-store.js'), { Sim } = require('./sim.js');

  test('roster.teams default 2 gives the old seat & 1 for seats 0-7', () => {
    assert.equal(S.get('roster.teams'), 2);
    const sim = new Sim(4242, { hazardCount: 0 }, null, { mode: 'skirmish' });
    assert.equal(sim.teams, 2);
    for (let seat = 0; seat < 8; seat++) {
      assert.equal(sim.teamOfSeat(seat), seat & 1, 'seat ' + seat);
      assert.equal(STORE.teamOfSeat(seat, 2), seat & 1);
    }
    assert.deepEqual(sim.ctlOf, [[0], [1]]);
    sim.setControllers([0, 1, 2, 3, 4, 5, 6, 7]);
    assert.deepEqual(sim.ctlOf, [[0, 2, 4, 6], [1, 3, 5, 7]]);
  });

  test('roster.teams = 3 deals seats round-robin to three teams; commands follow the team of the seat', () => {
    assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(s => STORE.teamOfSeat(s, 3)), [0, 1, 2, 0, 1, 2, 0]);
    assert.deepEqual(STORE.seatsOfTeam(2, 3, 12), [2, 5, 8, 11]);
    const sim = new Sim(4242, { hazardCount: 0 }, null, { mode: 'skirmish', teams: 3 });
    sim.setControllers([0, 1, 2, 3, 4, 5]);
    assert.deepEqual(sim.ctlOf, [[0, 3], [1, 4], [2, 5]]);
    const blue = sim.units.filter(u => u.team === 0).map(u => u.owner);
    assert.deepEqual(blue.slice(0, 4), [0, 3, 0, 3], "blue's ships are dealt between blue's seats 0 and 3 in turn");
    sim.human = [true, true];
    const mine = sim.units.find(u => u.team === 0 && u.owner === 3);
    sim.command({ type: 'grab', team: 0, ctl: 3, unit: mine.id }); sim.step();
    assert.equal(sim.held[3], mine.id, 'seat 3 plays blue under three teams');
    sim.command({ type: 'grab', team: 0, ctl: 2, unit: sim.units.find(u => u.team === 0 && u.owner === 0).id }); sim.step();
    assert.equal(sim.held[2], -1, 'seat 2 is team 2, so it cannot fly a blue ship');
    // A circular world with seats on three teams runs (team 2 ships use the same rules; their combat side design is open).
    const c = new Sim(7, null, null, { mode: 'circular', dropSeats: [0, 1, 2, 3, 4, 5], teams: 3 });
    assert.deepEqual(c.units.map(u => u.team), [0, 1, 2, 0, 1, 2]);
    for (let i = 0; i < 60; i++) c.step();
    assert.ok(c.units.every(u => Number.isFinite(u.x)));
  });

  test('seatLimit 12 works: twelve seats hold ships and command their own team', () => {
    const sim = new Sim(4242, { hazardCount: 0 }, null, { mode: 'skirmish', seatLimit: 12 });
    assert.equal(sim.held.length, 12); assert.equal(sim.aim.length, 12);
    sim.setControllers([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    assert.deepEqual(sim.ctlOf[1], [1, 3, 5, 7, 9, 11]);
    sim.human = [true, true];
    const u = sim.units.find(v => v.owner === 11);
    assert.ok(u && u.team === 1);
    sim.command({ type: 'grab', team: 1, ctl: 11, unit: u.id }); sim.step();
    assert.equal(sim.held[11], u.id);
    const snap = sim.snapshot([]);
    assert.equal(snap.held.length, 12);
  });

  for (const workers of [1, 3, 2]) {
    test(`workers.count = ${workers}: a world starts, one worker is killed and restored, and the run continues unchanged`, { timeout: 30000 }, () => {
      const started = Date.now();
      const r = spawnSync(process.execPath, [__filename], {
        cwd: __dirname, encoding: 'utf8', timeout: 25000,
        env: { ...process.env, ROSTER_CAPS_CHILD: '1', AMANN_WORKERS: String(workers), AMANN_RECORDER: '', AMANN_PROPOSAL_RING: '' },
      });
      const line = (r.stdout || '').split('\n').find(l => l.startsWith('RESULT ') || l.startsWith('ERROR '));
      assert.ok(line && line.startsWith('RESULT '), (r.stdout || '') + (r.stderr || ''));
      const out = JSON.parse(line.slice(7));
      assert.equal(out.workers, workers);
      for (const run of out.runs) {
        assert.equal(run.restores, workers, run.name + ': every worker restored');
        assert.equal(run.tickAfterRestore, run.killedAt, run.name + ': restored at the last committed tick');
        assert.ok(run.same, run.name + ': ticks after the restore equal the uninterrupted run');
        assert.ok(run.restoreMs < 10000, run.name + ': restore took ' + run.restoreMs + ' ms');
        assert.equal(run.ships, run.expectShips, run.name + ': every ship is in the merged frame');
      }
      assert.ok(Date.now() - started < 25000);
    });
  }

  // Real processes (NATS broker, play conductor, workers, cargo): circular/distributed.test.js's first test, which SIGKILLs
  // the last worker and checks it is replaced and the ticks go on, run with 3 and with 1 worker. Needs CIRCULAR_NATS_SERVER
  // (path to nats-server), like that test.
  for (const workers of [3, 1]) {
    test(`workers.count = ${workers} with real processes: a killed worker is replaced and ticks resume`, { skip: !process.env.CIRCULAR_NATS_SERVER, timeout: 60000 }, () => {
      const r = spawnSync(process.execPath, ['--test-name-pattern=existing conductor', path.join(__dirname, 'circular', 'distributed.test.js')], {
        cwd: __dirname, encoding: 'utf8', timeout: 55000, env: { ...process.env, AMANN_WORKERS: String(workers) },
      });
      assert.equal(r.status, 0, (r.stdout || '') + (r.stderr || ''));
      assert.match(r.stdout, /# pass 1\b/);
    });
  }
}

async function child() {
  const { mkdtempSync, rmSync } = require('node:fs'), { tmpdir } = require('node:os'), { join } = require('node:path');
  const scale = require('./circular/scale');
  const { createCoordinator } = require('./circular/coordinator'), { openJournal } = require('./circular/journal');
  const { createWorkerRuntime } = require('./circular/worker-runtime');
  const cargo = { prepare: async () => { throw Error('unexpected cargo prepare'); }, decide: async () => { throw Error('unexpected cargo decide'); } };
  const seats = [0, 1, 2, 3, 4, 5];
  const base = { mode: 'circular', seed: 4242, dropSeats: seats, radiation: 'uniform-matched-v1', overrides: { tickRate: 30 } };
  const cases = [
    { name: 'fighters', settings: base, expectShips: seats.length },
    { name: 'dropships and rooks', settings: { ...base, deployment: { version: 1, rooksPerPilot: 2, unload: 'sequential' } }, expectShips: seats.length * 3 },
  ];
  const TICKS = 10, KILL_AT = 5;
  async function world(settings, kill) {
    const directory = mkdtempSync(join(tmpdir(), 'roster-caps-'));
    const journal = openJournal(join(directory, 'journal.sqlite'));
    const runtimes = scale.SHARDS.map(shard => createWorkerRuntime({ shard }));
    let restores = 0;
    const requestWorker = async (shard, method, payload) => { if (method === 'restore') restores++; return runtimes[shard][method](payload); };
    const c = createCoordinator({ directory, journal, requestWorker, cargo });
    const frames = [];
    let restoreMs = null, tickAfterRestore = null;
    try {
      await c.start(settings); restores = 0;
      for (let t = 0; t < TICKS; t++) {
        if (kill && t === KILL_AT) {
          const victim = scale.WORKER_COUNT - 1;
          runtimes[victim] = createWorkerRuntime({ shard: victim }); // the killed process comes back empty
          const t0 = Date.now();
          await c.recover();
          restoreMs = Date.now() - t0; tickAfterRestore = c.current().tick;
        }
        const f = await c.step({ seats });
        frames.push(JSON.stringify({ tick: f.tick, units: f.units, held: f.held }));
      }
      return { frames, restores, restoreMs, tickAfterRestore, ships: JSON.parse(frames.at(-1)).units.length };
    } finally { c.close(); journal.close(); rmSync(directory, { recursive: true, force: true }); }
  }
  const runs = [];
  for (const k of cases) {
    const plain = await world(k.settings, false), killed = await world(k.settings, true);
    runs.push({ name: k.name, restores: killed.restores, restoreMs: killed.restoreMs, tickAfterRestore: killed.tickAfterRestore, killedAt: KILL_AT,
      same: plain.frames.join('\n') === killed.frames.join('\n'), ships: killed.ships, expectShips: k.expectShips });
  }
  return { workers: scale.WORKER_COUNT, runs };
}
