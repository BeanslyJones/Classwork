'use strict';

// Uses an externally running loopback NATS broker. A random namespace leaves
// the game already running on that broker alone.
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { setTimeout: wait } = require('node:timers/promises');
const { connectBus } = require('../shared/bus-nats.js');
const { ROOT, VERSION, LOCAL_TICK, readInt } = require('../shared/wx/geo/model.js');

async function main() {
  const prefix = 'amann.geotest.' + randomUUID();
  const url = process.env.BUS || 'nats://127.0.0.1:4222';
  const bus = await connectBus(url, { prefix });
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'amann-weather-nats-'));
  const handlers = new Set(), children = new Set(), logs = [];
  const benchmark = process.argv.includes('--benchmark');
  let regional, perf, frame, world, collecting = false;
  const timings = [];
  bus.subscribe(ROOT + '.region.status', message => { regional = message; });
  bus.subscribe('sim.perf', message => {
    perf = message;
    if (collecting && message.timings) timings.push(...message.timings);
  });
  bus.subscribe('state.full', message => { frame = message; });
  bus.subscribe(ROOT + '.world', next => { world = next; });

  function launch(file, ...args) {
    const child = spawn(process.execPath, [path.join(__dirname, file), ...args], {
      env: { ...process.env, BUS: url, NATS_PREFIX: prefix, WX_STATE_DIR: directory, PLAY_MAX_COUNT: '500', PLAY_TIMING: benchmark ? '1' : '0' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    children.add(child);
    for (const stream of [child.stdout, child.stderr]) stream.on('data', bytes => {
      logs.push(bytes.toString().trim());
      if (logs.length > 25) logs.shift();
    });
    return child;
  }
  async function stop(child) {
    if (child.exitCode === null && child.signalCode === null) {
      const exited = once(child, 'exit');
      child.kill('SIGTERM');
      await Promise.race([exited, wait(1500)]);
      if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
    }
    children.delete(child);
  }
  async function until(label, predicate, ms = 10000) {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      const result = predicate();
      if (result) return result;
      await wait(45);
    }
    throw Error('Timed out: ' + label + '\n' + logs.join('\n'));
  }

  async function measure(localWorkers, duration) {
    const priorWorld = world?.id;
    bus.publish('ctl', { type: 'restart', mode: 'stress', count: 500 });
    await until('fresh 1,000-ship workload', () => world?.id !== priorWorld && frame?.units.length === 1000
      && regional?.world === world?.id && regional?.slots === localWorkers);
    if (localWorkers > 0) await until('warm local tiles', () => perf?.weatherWorkers?.every(w => w.geoSamples > 0));
    await wait(1200);
    timings.length = 0;
    collecting = true;
    await wait(duration);
    collecting = false;
    assert(timings.length > 0);
    const p = (column, fraction) => {
      const values = timings.map(row => row[column]).sort((a, b) => a - b);
      return +values[Math.max(0, Math.ceil(values.length * fraction) - 1)].toFixed(2);
    };
    const budgetMs = perf.budgetMs;
    return { localWorkers, ships: frame.units.length, ticks: timings.length, budgetMs,
      tickP50Ms: p(0, 0.50), tickP95Ms: p(0, 0.95), applyP95Ms: p(1, 0.95), calculateP95Ms: p(2, 0.95),
      overBudget: timings.filter(row => row[0] > budgetMs).length };
  }

  const geoFile = 'geographic-weather-service.js';
  try {
    const conductor = launch('play-shard-conductor.js');
    if (benchmark) {
      const duration = 1000 * readInt(process.env.WX_BENCH_SECONDS, 6, 2, 20);
      launch(geoFile, 'planet');
      launch(geoFile, 'region');
      await until('combat and coarse weather', () => frame?.sharded && regional?.regions === 4);
      const results = [await measure(0, duration)];
      launch(geoFile, 'local', '0');
      results.push(await measure(1, duration));
      launch(geoFile, 'local', '1');
      results.push(await measure(2, duration));
      console.log(JSON.stringify({ platform: process.platform, node: process.version,
        workload: 'same seed, 1000 ships, AI off, no browser clients, unmanaged local NATS', results }, null, 2));
      return;
    }
    const legacy = launch('weather-service.js');
    let keyframes = 0, visualFrames = 0;
    handlers.add(bus.subscribe('wx.global.kf', () => { keyframes++; }));
    handlers.add(bus.subscribe(ROOT + '.visual', () => { visualFrames++; }));
    await until('conductor publishes', () => frame?.sharded && perf?.completedTicks >= 4);
    bus.publish('ctl', { type: 'restart', mode: 'stress', count: 500 });
    await until('1000-ships, legacy sampler', () => frame?.units.length === 1000 && keyframes > 2
      && perf?.weatherWorkers?.some(worker => worker.fallbackSamples > 0));
    assert.equal(frame.units.filter(Boolean).length, 1000);

    launch(geoFile, 'planet');
    let region = launch(geoFile, 'region');
    await until('empty local tier and live regional visual stream', () => regional?.regions === 4 && visualFrames > 0);
    assert.equal(regional.slots, 0);
    assert.equal(regional.cached, 0);
    console.log('PASS real NATS, 1000 ships, zero local workers and active regional weather');

    const one = launch(geoFile, 'local', '0');
    await until('one worker and geo samples', () => regional?.slots === 1 && regional.cached > 0
      && perf?.weatherWorkers?.every(worker => worker.geoSamples > 0));
    assert.equal(regional.workers, 2);
    assert(perf.weatherWorkers.every(worker => worker.interests < worker.occupiedShips));
    if (['linux', 'win32'].includes(process.platform)) {
      const duplicate = launch(geoFile, 'local', '0');
      await until('duplicate local authority is rejected', () => duplicate.exitCode === 1, 3000);
      assert(logs.some(line => line.includes('already running in this namespace')));
    }
    console.log('PASS one worker, both ship owners use geographic caches');

    const timing = ROOT + '.timing';
    const original = await bus.request(timing, {}, 750);
    assert.equal(original.ok, true);
    assert.deepEqual(await bus.request(timing, { localTickMs: 15 }, 750), { ok: false });
    assert.deepEqual(await bus.request(timing, {}, 750), original);
    const localPasses = [];
    const observePass = bus.subscribe(ROOT + '.local.0', job => localPasses.push(job.at));
    handlers.add(observePass);
    assert.deepEqual(await bus.request(timing, { localTickMs: LOCAL_TICK.min }, 750),
      { ...original, localTickMs: LOCAL_TICK.min });
    const regionalChange = await bus.request(timing, { regionalTickMs: 4000 }, 750);
    assert.deepEqual(regionalChange, { ...original, localTickMs: LOCAL_TICK.min, regionalTickMs: 4000 });
    assert.deepEqual(await bus.request(timing, { localTickMs: 500, regionalTickMs: 349 }, 750), { ok: false });
    assert.deepEqual(await bus.request(timing, {}, 750), regionalChange);
    await until('faster local compute passes', () => localPasses.length >= 4, 3500);
    const passes = localPasses.slice(-4);
    assert((passes[3] - passes[0]) / 3 < 300, 'the coordinator actually dispatches faster');
    observePass();
    handlers.delete(observePass);
    await bus.request(timing, { localTickMs: original.localTickMs, regionalTickMs: original.regionalTickMs }, 750);
    await bus.request(timing, { localTickMs: 33 }, 750);
    assert.equal((await bus.request(timing, {}, 750)).localTickMs, 33);
    await bus.request(timing, { localTickMs: original.localTickMs }, 750);
    console.log('PASS live interval validation and faster local dispatch without restarting workers');

    const two = launch(geoFile, 'local', '1');
    await until('two workers', () => regional?.slots === 2);
    const stressWorld = await bus.request(ROOT + '.world.get', {}, 750);
    const ids = Array.from({ length: stressWorld.grid.cols * stressWorld.grid.rows }, (_, i) => i);
    const tiles = new Set(), repeats = new Map();
    handlers.add(bus.subscribe(ROOT + '.tile.bulk-test', packet => {
      for (const [id, rev] of packet.updates) {
        tiles.add(id);
        const key = id + ':' + rev;
        repeats.set(key, (repeats.get(key) || 0) + 1);
      }
    }));
    const join = { v: VERSION, world: stressWorld.id, seq: 1, worker: 'bulk-test', full: ids };
    const ack = await bus.request(ROOT + '.interest', join, 750);
    assert.equal(ack.seq, 1);
    // Subscribing to an existing tile uses the manifest + snapshot protocol.
    for (let i = 0; i < ack.versions.length; i += 64) {
      const synced = await bus.request(ROOT + '.snapshot', { v: VERSION, world: stressWorld.id, epoch: ack.epoch,
        worker: join.worker, ids: ack.versions.slice(i, i + 64).filter(([, rev]) => rev > 0).map(([id]) => id) }, 750);
      for (const [id] of synced.samples) tiles.add(id);
    }
    await until('complete globe from separate workers', () => tiles.size === ids.length, 3500);
    assert([...repeats.values()].every(count => count === 1));
    console.log('PASS two workers, 1152 tiles, one commit per revision');

    const epoch = regional.epoch;
    await stop(region);
    region = launch(geoFile, 'region');
    await until('fresh regional epoch plus geographic samples', () => regional?.epoch !== epoch && regional?.cached > 0
      && perf?.weatherWorkers?.every(worker => worker.geoSamples > 0));
    await stop(two);
    await until('reassigned to one local worker', () => regional?.slots === 1 && regional.cached > 0);
    await stop(one);
    await until('legacy fallback after stopping local workers', () => regional?.slots === 0
      && perf?.weatherWorkers?.every(worker => worker.geoSamples === 0 && worker.fallbackSamples > 0));
    assert.equal(conductor.exitCode, null);
    assert.equal(legacy.exitCode, null);
    assert.equal(frame.units.filter(Boolean).length, 1000);
    console.log('PASS coordinator restart, worker reassignment, live fallback, two-phase game still advances');
    launch(geoFile, 'local', '0');
    const priorWorld = world.id;
    bus.publish('ctl', { type: 'restart', mode: 'skirmish' });
    await until('idle battle with playerless coarse weather', () => world.id !== priorWorld
      && regional?.world === world.id && regional?.regions === 4 && regional?.slots === 1);
    assert.equal(regional.tiles, 0);
    console.log('PASS zero seated players, no detailed tiles in the unattended skirmish');
  } finally {
    for (const unsubscribe of handlers) unsubscribe();
    await Promise.all([...children].map(stop));
    await bus.close();
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
