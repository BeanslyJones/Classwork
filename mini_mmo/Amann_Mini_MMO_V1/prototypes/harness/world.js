// AMANN ASSAULT - build 80 (step 4A): the hand-off harness, the WORLD.  [OURS - gap-fill] A TEST TOOL: never shipped.
//
// Builds one isolated harness world on a real NATS server with JetStream: its own subject prefix (so it never meets the game or another run), its own
// settings registry, one spine bus per component (as separate processes would have), the step 3 streams and buckets, N virtual workers, the REAL step 3
// conductor and coordinator, the auditor and the traffic. Nothing in the spine is changed; the harness only starts what the spine already has.
//
//   const world = await createWorld({ settings: { 'test.ships': 10 }, hooks: { w2: { keepSlot: () => true } } });   // null when there is no NATS with JetStream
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
async function usable() {
  let raw;
  try { raw = await connectBus(URL, { prefix: 'harness-legacy' }); } catch (e) { return { ok: false, why: 'no NATS server at ' + URL + ' (' + e.message + ')' }; }
  try { await raw.nc.jetstreamManager(); } catch (e) { await raw.close().catch(() => {}); return { ok: false, why: 'NATS at ' + URL + ' has no JetStream (' + e.message + ')' }; }
  await raw.close().catch(() => {});
  return { ok: true };
}

// opts: { settings, workers: count or list of ids, hooks: { <workerId>: hooks }, expectMoves }
async function createWorld(opts) {
  opts = opts || {};
  const u = await usable(); if (!u.ok) return null;
  const prefix = 'harness.' + crypto.randomUUID().replace(/-/g, '');
  const registry = createRegistry({}); await registry.load();
  const given = opts.settings || {};
  const setAll = async entries => { for (const [k, v] of entries) await registry.set(k, v, { admin: true }); };
  await setAll(Object.entries(given).filter(([k]) => k.startsWith('test.')));
  await setAll(Object.entries(FIXED).filter(([k]) => !(k in given)));
  await setAll(PROFILE.filter(([k]) => !(k in given)).map(([k, t]) => [k, registry.get(t)]));
  await setAll(Object.entries(given).filter(([k]) => !k.startsWith('test.')));
  const get = n => registry.get(n);
  const count = Array.isArray(opts.workers) ? opts.workers.length : (opts.workers || get('test.workers'));
  const ids = Array.isArray(opts.workers) ? opts.workers : Array.from({ length: count }, (_, i) => 'w' + (i + 1));
  const conns = [];
  const make = async source => { const c = await connectOne(prefix, registry, source); conns.push(c); return c.bus; };

  const world = { prefix, registry, get, ids, workers: new Map(), conductor: null, coordinator: null, auditor: null, traffic: null, log: [], buses: {} };
  world.buses.admin = await make('harness#admin');
  const maps = createMaps({ bus: world.buses.admin });
  world.maps = maps;

  world.start = async () => {
    await ensureAll(world.buses.admin);
    for (const id of ids) {
      const bus = await make('worker#' + id);
      const w = createVirtualWorker({ bus, id, hooks: (opts.hooks || {})[id] || {}, onEvent: (type, data) => world.log.push({ at: Date.now(), worker: id, type, data }) });
      world.workers.set(id, w); await w.start();
    }
    world.auditor = createAuditor({ bus: await make('auditor#1'), expectMoves: opts.expectMoves || 0 }); await world.auditor.start();
    world.traffic = createTraffic({ bus: await make('traffic#1'), auditor: world.auditor });
    world.coordinator = createCoordinator({ bus: await make('coordinator#1'), id: 'coordinator#1', onEvent: (type, data) => world.log.push({ at: Date.now(), worker: 'coordinator', type, data }) });
    await world.coordinator.start();
    const end = Date.now() + get('test.estimateOverheadMs');
    while (Date.now() < end && !(await maps.getShardMap())) await new Promise(r => setTimeout(r, get('test.loadRetryMs')));
    if (!(await maps.getShardMap())) throw new Error('the coordinator wrote no shard map (are all ' + ids.length + ' workers heartbeating?)');
    for (const w of world.workers.values()) { await w.view.refresh(); await w.ready(); }
    const cbus = await make('conductor#1');
    world.conductor = createConductor({ bus: cbus, maps: createMaps({ bus: cbus }), id: 'conductor#1' });
    world.tickBus = await make('harness#ticks');
  };
  world.close = async () => {
    const quiet = async f => { try { await f(); } catch (_) {} };
    if (world.conductor) await quiet(() => world.conductor.stop());
    if (world.traffic) await quiet(() => world.traffic.stop());
    if (world.coordinator) await quiet(() => world.coordinator.stop());
    for (const w of world.workers.values()) await quiet(() => w.stop());
    if (world.auditor) await quiet(() => world.auditor.stop());
    for (const b of ['conductor', 'coordinator']) await quiet(async () => { if (await world.buses.admin.kvExists(b)) await (await world.buses.admin.kv(b, { bindOnly: true })).destroy(); });
    await quiet(() => deleteAll(world.buses.admin));
    for (const c of conns) { await quiet(() => c.bus.close()); await quiet(() => c.raw.close()); }
  };
  return world;
}

module.exports = { createWorld, usable, PROFILE, FIXED, URL };
