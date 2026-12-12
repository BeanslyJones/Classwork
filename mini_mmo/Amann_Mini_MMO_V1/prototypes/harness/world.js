// AMANN ASSAULT - build 80 (step 4A): the hand-off harness, the WORLD.  [OURS - gap-fill] A TEST TOOL: never shipped.
//
// Builds one isolated harness world on a real NATS server with JetStream: its own subject prefix (so it never meets the game or another run), its own
// settings registry, one spine bus per component (as separate processes would have), the step 3 streams and buckets, N virtual workers, the REAL step 3
// conductor and coordinator, the auditor and the traffic. Nothing in the spine is changed; the harness only starts what the spine already has.
//
//   const world = await createWorld({ settings: { 'test.ships': 10 }, hooks: { w2: { keepSlot: () => true } } });   // null when there is no NATS with JetStream
// Build 81 (step 4B): also the fault injector (every bus is wrapped by test.fault.rules), a standby conductor and coordinator copy, gated stub pods, the egress probe, the
// lasting-effects log, and the whole-world faults (kill a worker, pause one, kill the conductor or the coordinator, kill a pod, restart a worker). Each one is told to the auditor.
//   opts.world = { standbyConductor, standbyCoordinator, pods: { type, count } }   opts.expect = what the scenario expects (see auditor.js)
//   await world.start();      // streams, workers, coordinator (waits for the first map), then the conductor is ready to start()
//   ... world.conductor.start() ...;   await world.close();
// Settings: test.* names set what a run looks like; PROFILE turns a few of them into the spine settings they steer (tick.ms from test.tickMs, ...).
// Anything in opts.settings wins over the profile. The numbers all live in shared/setting-defaults.js (CR-14).
'use strict';
const crypto = require('node:crypto');
const { connectBus } = require('../shared/bus-nats.js');
const { createSpineBus } = require('../spine/bus.js');
const { createRegistry } = require('../shared/settings-registry.js');
const S = require('../shared/setting-defaults.js');
const { createMaps } = require('../spine/maps.js');
const { ensureAll, deleteAll } = require('../spine/streams.js');
const { createConductor } = require('../spine/conductor.js');
const { createCoordinator } = require('../spine/coordinator.js');
const { createVirtualWorker } = require('./virtual-worker.js');
const { createAuditor } = require('./auditor.js');
const { createTraffic } = require('./traffic.js');
const { createFaultInjector } = require('./fault-injector.js');
const { createEgress, createLastingLog, createGatedPod } = require('./services.js');

const URL = process.env.SPINE_TEST_NATS || 'nats://127.0.0.1:4222';
// spine setting <- the test setting that steers it
const PROFILE = [['tick.ms', 'test.tickMs'], ['tick.ack.deadTicks', 'test.deadTicks'], ['slots.count', 'test.slotsCount'], ['shards.count', 'test.shardsCount'],
  ['placement.minWorkers', 'test.workers'], ['placement.leadTicks', 'test.leadTicks']];
// fixed choices of the harness: no spare, no automatic balance or move-back (the scenarios ask the coordinator for moves), a quiet service list
const FIXED = { 'spares.count': 0, 'balance.enabled': 0, 'moveBack.auto': 0, 'placement.gateway.copies': 0, 'placement.admission.copies': 0, 'placement.validator.copies': 0 };

async function connectOne(prefix, registry, source) {
  const raw = await connectBus(URL, { prefix: 'harness-legacy' });
  return { raw, bus: createSpineBus({ bus: raw, prefix, registry, source }) };
}
// [OURS - gap-fill] Identical connection and fault path in the main thread and each validator.
function busFactory({ prefix, registry, injector, metrics, conns }) {
  return async source => {
    const c = await connectOne(prefix, registry, source); conns.push(c);
    const bus = injector.wrap(c.bus, source);
    return metrics ? metrics.wrap(bus, source) : bus;
  };
}
async function usable() {
  let raw;
  try { raw = await connectBus(URL, { prefix: 'harness-legacy' }); } catch (e) { return { ok: false, why: 'no NATS server at ' + URL + ' (' + e.message + ')' }; }
  try { await raw.nc.jetstreamManager(); } catch (e) { await raw.close().catch(() => {}); return { ok: false, why: 'NATS at ' + URL + ' has no JetStream (' + e.message + ')' }; }
  await raw.close().catch(() => {});
  return { ok: true };
}

// [OURS - gap-fill] Each player-world combat worker has a separate V8 event
// loop and spine connection. Only startup, teardown and post-run inspection
// use the parent port. Ticks, slices, inputs, recovery and acks use the bus.
const { Worker, workerData, parentPort } = require('node:worker_threads');
const fs = require('node:fs');
function allowedCpus() {
  if (process.platform !== 'linux') return [];
  const mask = fs.readFileSync('/proc/thread-self/status', 'utf8').match(/^Cpus_allowed_list:\s*(.*)$/m)[1];
  return mask.split(',').flatMap(part => {
    const [first, last = first] = part.split('-').map(Number);
    return Array.from({ length: last - first + 1 }, (_, i) => first + i);
  });
}

// ARC-096. Report failures to the parent so one unavailable tool produces
// one warning across the entire ladder, even when many threads start at once.
function pin(cpu, enabled) {
  if (!enabled) return { pinned: false, reason: 'Disabled' };
  if (cpu === undefined) return { pinned: false, reason: 'No distinct Linux CPU available' };
  try {
    const tid = fs.readlinkSync('/proc/thread-self').split('/').pop();
    require('node:child_process').execFileSync('taskset', ['-pc', String(cpu), tid], { stdio: 'pipe' });
    const actual = allowedCpus();
    if (actual.length !== 1 || actual[0] !== cpu) throw Error('Affinity verification failed for ' + tid);
    return { pinned: true, cpu, tid };
  } catch (e) { return { pinned: false, reason: e.message }; }
}

let warned = false;
function checkPlacement(info) {
  if (!warned && !info.pinned && info.reason !== 'Disabled') {
    warned = true;
    console.warn('CPU pinning unavailable for one or more threads. Using scheduler placement. ' + info.reason);
  }
}

async function simulate({ prefix, settings, id, incarnation, cpu, delays, underreportMs }) {
  const placement = pin(cpu, settings['test.cpuPinning']);
  const get = name => settings[name], injector = createFaultInjector({ get }), conns = [];
  const metrics = require('./metrics.js').createMetrics({ get, underreportMs });
  const make = busFactory({ prefix, registry: { get }, injector, metrics, conns });
  const bus = await make('worker#' + id + 'i' + incarnation);
  const worker = createVirtualWorker({ bus, id, incarnation, hooks: {
    slowMs: tick => delays?.[tick] || 0,
    applied: audit => { audit.appliedAt = performance.now(); }
  } });
  await worker.start();
  await bus.nc.flush();
  parentPort.on('message', async command => {
    if (command === 'metrics' && placement.pinned) {
      const actual = allowedCpus();
      if (actual.length !== 1 || actual[0] !== placement.cpu) throw Error(id + ' lost CPU affinity');
    }
    if (command === 'ready') { await worker.view.refresh(); await worker.ready(); }
    if (command === 'stop') {
      await worker.stop();
      injector.stop();
      for (const c of conns) { await c.bus.close(); await c.raw.close(); }
    }
    parentPort.postMessage({ command, value: command === 'metrics' ? worker.metrics() : null });
    if (command === 'stop') parentPort.close();
  });
  parentPort.postMessage({ command: 'start', value: placement });
}
if (workerData?.combat82) simulate(workerData).catch(err => { throw err; });

const { createGateway } = require('../spine/gateway.js');
const { createAdmission, JOINED_SUBJECT } = require('../spine/admission.js');
const { createValidator, ensureIngressStreams, deleteIngressStreams } = require('../spine/inputs.js');

// [OURS - gap-fill] Validators get independent event loops so a gateway frame
// or a worker calculation cannot block the next validator's KV round trip.
// Only lifecycle signals use the parent port. The roster comes
// from admission announcements. Every input, verdict write and ack uses NATS.
async function validateInThread({ prefix, settings, source, cpu, capture }) {
  const placement = pin(cpu, settings['test.cpuPinning']);
  const get = name => settings[name], registry = { get };
  const injector = require('./fault-injector.js').createFaultInjector({ get });
  const metrics = require('./metrics.js').createMetrics({ get });
  const conns = [], owners = new Map();
  const make = busFactory({ prefix, registry, injector, metrics, conns });
  const bus = await make(source);
  bus.subscribe(JOINED_SUBJECT, ({ body }) => owners.set(body.ship, body.player));
  // Subscribe before taking the snapshot so late copies also see concurrent admissions.
  const snapshot = await bus.request('harness.roster', bus.envelope({ id: 'roster.' + source, body: {} }), get('test.estimateOverheadMs'));
  for (const [ship, player] of snapshot.body.entries) owners.set(ship, player);
  const service = createValidator({ bus, owns: (player, ship) => owners.get(ship) === player,
    hooks: { afterDownstream({ input, rejected }) {
      const { id, player, ship, kind, slot, clientSeq } = input;
      bus.publish('harness.validation', bus.envelope({ id: 'observed.' + id, body: {
        source, messages: metrics.messages(source), ...metrics.validation(input),
        env: { id }, input: { id, player, ship, kind, slot, clientSeq, payload: capture ? input.payload : undefined }, rejected } }));
    } } });
  await service.start();
  parentPort.once('message', async () => {
    await service.stop(); injector.stop();
    for (const c of conns) { await c.bus.close(); await c.raw.close(); }
    parentPort.close();
  });
  parentPort.postMessage(placement);
}
if (workerData?.build82Validator) validateInThread(workerData).catch(e => { throw e; });

// Build 83 A4 [OURS - gap-fill]. Keep the client graph away from service internals.
// Return only the lifecycle surface needed by placement. No input or change writer.
const joinedSubject = JOINED_SUBJECT;
const preparePlayerStreams = bus => ensureIngressStreams(bus);
async function cleanupPlayerStreams(bus) {
  for (const key of ['admission.joinsBucket', 'admission.seqBucket']) {
    const bucket = bus.setting(key);
    if (await bus.kvExists(bucket)) await (await bus.kv(bucket, { bindOnly: true })).destroy();
  }
  await deleteIngressStreams(bus);
}
async function launchGateway(opts) {
  const gateway = createGateway(opts);
  await gateway.start();
  return { id: gateway.id, stop: gateway.stop };
}
async function launchAdmission(opts) {
  const admission = createAdmission(opts);
  await admission.start();
  return { stop: admission.stop };
}
async function launchValidator(opts, onPlacement) {
  const thread = new Worker(__filename, { workerData: { ...opts, build82Validator: true } });
  const exited = new Promise(resolve => thread.once('exit', resolve));
  let stopping = false;
  await new Promise((resolve, reject) => {
    thread.on('error', err => { reject(err); console.error(opts.source, err); });
    thread.once('message', placement => { onPlacement(placement); resolve(); });
  });
  return { stop() {
    if (!stopping) { stopping = true; thread.postMessage('stop'); }
    return exited;
  } };
}

function combatThread(data) {
  const thread = new Worker(__filename, { workerData: { ...data, combat82: true } });
  const pending = new Map();
  let error;
  function fail(e) {
    error = e;
    for (const p of pending.values()) p.reject(e);
    pending.clear();
  }
  thread.on('error', fail);
  thread.on('exit', code => fail(Error(data.id + ' worker exited (' + code + ')')));
  thread.on('message', ({ command, value }) => {
    pending.get(command)?.resolve(value);
    pending.delete(command);
  });
  function ask(command) {
    if (error) return Promise.reject(error);
    return new Promise((resolve, reject) => {
      pending.set(command, { resolve, reject });
      if (command !== 'start') thread.postMessage(command);
    });
  }
  return { id: data.id, incarnation: data.incarnation, start: () => ask('start'),
    ready: () => ask('ready'), metrics: () => ask('metrics'),
    stop: async () => { try { await ask('stop'); } finally { await thread.terminate(); } } };
}

// opts: { settings, workers: count or list of ids, hooks: { <workerId>: hooks }, expectMoves }
async function createWorld(opts) {
  opts = opts || {};
  const u = await usable(); if (!u.ok) return null;
  const prefix = 'harness.' + crypto.randomUUID().replace(/-/g, '');
  const registry = createRegistry({}); await registry.load();
  // Build 82 [OURS - gap-fill]. Use the battle tick for the ladder. Admit the
  // initial roster before starting the clock, without throttling the setup burst.
  const given = opts.players ? {
    'test.tickMs': S.get('tick.ms'),
    'placement.services': 'gateway, validator',
    'placement.copyStaleMs': S.get('test.beatMs'),
    'validator.fetchBatch': opts.settings?.['test.validatorBatch'] ?? S.get('test.validatorBatch'),
    'admission.burst': Math.max(S.get('admission.burst'), opts.players.count * (opts.settings?.['test.shipsPerPlayer'] ?? S.get('test.shipsPerPlayer'))),
    ...opts.settings
  } : opts.settings || {};
  const setAll = async entries => { for (const [k, v] of entries) await registry.set(k, v, { admin: true }); };
  await setAll(Object.entries(given).filter(([k]) => k.startsWith('test.')));
  await setAll(Object.entries(FIXED).filter(([k]) => !(k in given)));
  await setAll(PROFILE.filter(([k]) => !(k in given)).map(([k, t]) => [k, registry.get(t)]));
  await setAll(Object.entries(given).filter(([k]) => !k.startsWith('test.')));
  const get = n => registry.get(n);
  const count = Array.isArray(opts.workers) ? opts.workers.length : (opts.workers || get('test.workers'));
  const ids = Array.isArray(opts.workers) ? opts.workers : Array.from({ length: count }, (_, i) => 'w' + (i + 1));
  const conns = [];
  const injector = createFaultInjector({ get });
  const metrics = opts.players && require('./metrics.js').createMetrics({ get, count: opts.players.count });
  const make = busFactory({ prefix, registry, injector, metrics, conns });
  const wopts = opts.world || {};

  const world = { prefix, registry, get, ids, workers: new Map(), deadWorkers: [], conductor: null, standby: null, coordinator: null, coordinator2: null, auditor: null, traffic: null, egress: null, lasting: null, pods: [],
    metrics, injector, log: [], buses: {}, faults: [], incarnations: new Map() };
  world.buses.admin = await make('harness#admin');
  const maps = createMaps({ bus: world.buses.admin });
  world.maps = maps;

  const hooksOf = id => opts.hooks?.[id] || {};
  const settings = Object.fromEntries(registry.list().map(r => [r.name, r.value]));
  let cpus = [];
  if (opts.players && get('test.cpuPinning')) {
    try { cpus = allowedCpus().reverse(); }
    catch (e) { checkPlacement({ pinned: false, reason: e.message }); }
  }
  const logEvent = who => (type, data) => world.log.push({ at: Date.now(), worker: who, type, data });
  async function launchWorker(id, extra) {
    const inc = (world.incarnations.get(id) || 0) + 1; world.incarnations.set(id, inc);
    if (opts.players) {
      const hooks = hooksOf(id);
      if (Object.keys(hooks).some(k => k !== 'slowMs' && k !== 'underreportMs')) throw Error('Only scheduled delays and ack under-reporting are supported in threaded ladder worlds');
      const ticks = get('test.warmupTicks') + get('test.ticks') + get('test.settleTicks');
      const delays = hooks.slowMs && Array.from({ length: ticks + 1 }, (_, n) => hooks.slowMs(n));
      const w = combatThread({ id, prefix, settings, incarnation: inc, cpu: cpus[ids.indexOf(id)], delays, underreportMs: !!hooks.underreportMs });
      world.workers.set(id, w);
      const placement = await w.start();
      checkPlacement(placement);
      metrics.place(id, placement);
      return w;
    }
    const bus = await make('worker#' + id + 'i' + inc);
    const w = createVirtualWorker(Object.assign({ bus, id, incarnation: inc, hooks: hooksOf(id), onEvent: logEvent(id) }, extra || {}));
    world.workers.set(id, w); await w.start();
    return w;
  }
  const tickNow = () => (world.auditor ? world.auditor.lastTick() : -1);
  // every whole-world fault is recorded with the tick it happened in and told to the auditor (which uses the record as evidence only; a check never takes its verdict from it)
  world.fault = (kind, data) => { const f = Object.assign({ kind, tick: tickNow(), at: performance.now() }, data || {}); world.faults.push(f); if (world.auditor) world.auditor.fault(f); return f; };

  world.start = async () => {
    await ensureAll(world.buses.admin);
    // [OURS - gap-fill] Measure tick and ack arrivals on the auditor's own connection.
    const auditorBus = await make('auditor#1');
    if (metrics) await metrics.start(auditorBus);
    if (opts.players) {
      const starts = await Promise.allSettled(ids.map(id => launchWorker(id)));
      const failed = starts.find(s => s.status === 'rejected');
      if (failed) throw failed.reason;
    } else for (const id of ids) await launchWorker(id);
    world.auditor = createAuditor({ bus: auditorBus, expectMoves: opts.expectMoves || 0, expect: opts.expect || {} }); await world.auditor.start();
    if (!opts.players) world.traffic = createTraffic({ bus: await make('traffic#1'), auditor: world.auditor });
    world.egress = createEgress({ bus: await make('egress#1'), hooks: opts.egressHooks || {} }); await world.egress.start();
    world.lasting = createLastingLog({ bus: await make('lasting#1'), hooks: opts.lastingHooks || {} }); await world.lasting.start();
    // [OURS - gap-fill] Use the coordinator's placement policy and injected launcher.
    // Track async readiness separately from its synchronous start notification.
    const starts = new Map(), retiring = new Map();
    const launcher = opts.players ? {
      start(service, id) {
        const ready = world.players.launch(service, id);
        ready.catch(() => {}); // surfaced to the requester below
        starts.set(id, { service, ready });
      },
      stop(id) {
        const entry = starts.get(id);
        if (!entry) return;
        starts.delete(id);
        const retirement = entry.ready.then(() => world.players.retire(entry.service, id));
        retirement.catch(() => {}); // surfaced to the requester, as for starts
        retiring.set(id, { service: entry.service, retirement });
      }
    } : undefined;
    world.coordinator = createCoordinator({ launcher, bus: await make('coordinator#1'), id: 'coordinator#1', onEvent: logEvent('coordinator#1') });
    await world.coordinator.start();
    const end = Date.now() + get('test.estimateOverheadMs');
    while (Date.now() < end && !(await maps.getShardMap())) await new Promise(r => setTimeout(r, get('test.loadRetryMs')));
    if (!(await maps.getShardMap())) throw new Error('the coordinator wrote no shard map (are all ' + ids.length + ' workers heartbeating?)');
    if (wopts.standbyCoordinator) { world.coordinator2 = createCoordinator({ bus: await make('coordinator#2'), id: 'coordinator#2', onEvent: logEvent('coordinator#2') }); await world.coordinator2.start(); }
    for (const w of world.workers.values()) { if (w.view) await w.view.refresh(); await w.ready(); }
    if (wopts.pods) for (let i = 1; i <= wopts.pods.count; i++) { const pod = createGatedPod({ bus: await make('pod#v' + i), type: wopts.pods.type, id: 'v' + i }); world.pods.push(pod); }
    // [OURS - gap-fill] Real gated heartbeat membership. Only the workers get the longer
    // shared-process timeout. The gated crash test uses the production dead rule and can break it.
    const gated = wopts.pods ? {
      gatedDeadTicks: get('test.crashDeadTicks'),
      onEvent: (event, data) => { if (event === 'dead' && data.role !== 'workers') world.auditor.gatedDead(data); }
    } : {};
    const cbus = await make('conductor#1');
    world.conductor = createConductor({ bus: cbus, maps: createMaps({ bus: cbus }), id: 'conductor#1', ...gated });
    if (wopts.standbyConductor) { const sbus = await make('conductor#2'); world.standby = createConductor({ bus: sbus, maps: createMaps({ bus: sbus }), id: 'conductor#2', role: 'standby', ...gated }); }
    world.tickBus = await make('harness#ticks');
    if (opts.players) {
      // Observe real admission packets independently of the join responses.
      world.tickBus.subscribe('change.>', env => {
        const change = env.body.change;
        world.auditor.packetSent({ ...env, kind: change.op || change.kind });
      });
      world.players = require('./players.js').createPlayers({
        ...opts.players, make, get, prefix, metrics, checkPlacement, validatorCpus: cpus.slice(ids.length),
        settings, auditor: world.auditor
      });
      world.tickBus.subscribe('coord.request.service.*', async ({ body, id }, subject, ctx) => {
        const { service, want } = body;
        if (!['validator', 'gateway'].includes(service) || subject !== 'coord.request.service.' + service) return;
        const reply = error => ctx.respond(world.tickBus.envelope({ id: 'placed.' + id, body: { error } }));
        try {
          if (!Number.isInteger(want) || want > Math.min(get('placement.maxCopies'), get('scale.maxCopies')) || want < 1)
            throw Error('Invalid placement request');
          await registry.set('placement.' + service + '.copies', want, { admin: true });
          const deadline = Date.now() + get('test.estimateOverheadMs');
          while (true) {
            await world.coordinator.maintainServices();
            const copies = [...starts.values()].filter(c => c.service === service);
            if (copies.length === want) {
              await Promise.all(copies.map(c => c.ready));
              // The coordinator picks the copy. Wait for its drain and stop before confirming.
              for (const [key, entry] of retiring) if (entry.service === service) {
                await entry.retirement;
                retiring.delete(key);
              }
              break;
            }
            if (Date.now() >= deadline) throw Error('Placement timed out for ' + service);
            await new Promise(resolve => setTimeout(resolve, get('test.loadRetryMs')));
          }
          reply(null);
        } catch (e) { reply(e.message); }
      });
      await world.tickBus.nc.flush();
      await world.players.start();
    }
  };
  // the active conductor first (it makes the lease), then the standby that watches it
  world.startConductors = async () => {
    await world.conductor.start();
    if (world.standby) await world.standby.start();
    // Subscribe before the skeleton emits its initial live heartbeat (core NATS has no replay).
    for (const pod of world.pods) await pod.start();
  };
  world.stopConductors = async () => { if (world.standby) await world.standby.stop(); await world.conductor.stop(); };
  world.currentTick = () => Math.max(world.conductor.currentTick(), world.standby ? world.standby.currentTick() : -1);

  // ---- the faults that need the whole world ----
  world.pauseWorker = id => { world.workers.get(id).pause(); return world.fault('pause', { worker: id }); };
  world.resumeWorker = id => { world.workers.get(id).resume(); return world.fault('resume', { worker: id }); };
  world.killConductor = async () => { const f = world.fault('conductor-kill', { holder: 'conductor#1' }); await world.conductor.stop(); return f; };
  world.killCoordinator = async () => { const f = world.fault('coordinator-kill', { holder: 'coordinator#1' }); await world.coordinator.stop(); return f; };
  world.killPod = index => { const pod = world.pods[index]; pod.kill(); return world.fault('pod-kill', { member: pod.id, type: pod.type }); };
  world.restartWorker = async id => {
    const old = world.workers.get(id); world.deadWorkers.push(old);
    const w = await launchWorker(id, { startState: 'warming', hooks: {} });
    world.fault('restart', { worker: id, incarnation: w.incarnation }); return w;
  };
  world.activeCoordinator = async () => { // whichever copy is the active placer now (waits test.coordinatorFailoverMaxMs)
    const end = Date.now() + get('test.coordinatorFailoverMaxMs');
    for (;;) { for (const c of [world.coordinator, world.coordinator2]) if (c && c.isActive()) return c; if (Date.now() >= end) return null; await new Promise(r => setTimeout(r, get('test.loadRetryMs'))); }
  };
  world.close = async () => {
    const quiet = async f => { try { await f(); } catch (_) {} };
    injector.stop();
    if (world.conductor) await quiet(() => world.stopConductors());
    // Finish pending requests before stopping placement. A gateway's stopped
    // heartbeat must never trigger a replacement during world teardown.
    if (world.players) await quiet(() => world.players.settled());
    if (world.traffic) await quiet(() => world.traffic.stop());
    if (world.coordinator) await quiet(() => world.coordinator.stop());
    if (world.coordinator2) await quiet(() => world.coordinator2.stop());
    if (world.players) await quiet(() => world.players.stop());
    for (const pod of world.pods) await quiet(() => pod.stop());
    for (const w of world.workers.values()) await quiet(() => w.stop());
    for (const w of world.deadWorkers) await quiet(() => w.stop());
    if (world.egress) await quiet(() => world.egress.stop());
    if (world.lasting) await quiet(() => world.lasting.stop());
    if (world.auditor) await quiet(() => world.auditor.stop());
    for (const b of ['conductor', 'coordinator', get('service.leaseBucket')]) await quiet(async () => { if (await world.buses.admin.kvExists(b)) await (await world.buses.admin.kv(b, { bindOnly: true })).destroy(); });
    await quiet(() => deleteAll(world.buses.admin));
    for (const c of conns) { await quiet(() => c.bus.close()); await quiet(() => c.raw.close()); }
  };
  return world;
}

module.exports = { launchGateway, launchAdmission, launchValidator, preparePlayerStreams, cleanupPlayerStreams, joinedSubject, pin, busFactory, createWorld, usable, PROFILE, FIXED, URL };
