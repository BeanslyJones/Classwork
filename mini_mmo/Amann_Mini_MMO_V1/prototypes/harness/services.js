// AMANN ASSAULT - build 81 (step 4B): the hand-off harness, three STUB SERVICES.  [OURS - gap-fill] TEST TOOLS: never shipped, no game code.
//
// Each is its own service on its own bus connection (CR-4, CR-8): none of them is extra work for the conductor, the coordinator or a worker.
//   createEgress        a stand-in for a gateway's egress (HB 5.3, HB 8.3): it reads every slice and "sends a frame" for it. It keeps the fence rule of fence.js and
//                       publishes one frame per slice it used on egress.frame.<id> (what a gateway would send to players), so the auditor measures what a CONSUMER put
//                       on the bus (check 9), not what a worker says it did. Test hook: ignoreFence.
//   createLastingLog    a stand-in for the services that create something lasting (wrecks, custody moves, the journal; HB 4.5): it takes the events the slices carry and
//                       commits one only when its tick is at or below the lastGoodTick of the tick-start message it has heard (the HB 4.5 rule), as a hot-log value event
//                       value.<kind> with a unique id from the item's life (CR-15, the hot log drops a repeat). Test hook: commitAtOnce (check 10 broken).
//   createGatedPod      one copy of a GATED service type (visibility or collision): the REAL spine/service-skeleton.js copy that holds fixed partitions by lease (HB 5.4),
//                       plus an ack to the conductor for every tick (the conductor waits for gated members; step 3 gives the copy no ack of its own: [OURS - gap-fill]).
//                       kill() hangs the copy as a crashed process does (it stops acking and renewing its leases).
'use strict';
const { createMapView } = require('./map-view.js');
const { createFence } = require('./fence.js');
const { createServiceCopy } = require('../spine/service-skeleton.js');
const { TICK_SUBJECT, ackSubject } = require('../spine/conductor.js');
const { subjectFor } = require('../spine/streams.js');
const { SLICE_SUBJECT } = require('./virtual-worker.js');

const POD_SUBJECT = 'harness.pod', FRAME_SUBJECT = 'egress.frame';

function createEgress(opts) {
  const bus = opts.bus, hooks = opts.hooks || {}, id = opts.id || 'egress#1';
  const view = createMapView({ bus }), tickVersions = new Map();
  const fence = createFence(view, t => tickVersions.get(t) || 0, () => !!hooks.ignoreFence);
  const unsub = [];
  let at = -1;
  const stats = { slices: 0, used: 0, fencedOut: 0 };
  async function start() {
    await view.start();
    unsub.push(bus.subscribe(TICK_SUBJECT, env => {
      const b = env.body; if (!b || !Number.isInteger(b.tick)) return;
      tickVersions.set(b.tick, b.mapVersion); at = Math.max(at, b.tick);
    }));
    unsub.push(bus.subscribe(SLICE_SUBJECT + '.>', env => {
      const b = env.body; if (!b || !Number.isInteger(b.tick)) return;
      stats.slices++;
      if (fence.fencedOut(b.worker, b.tick)) { stats.fencedOut++; return; }
      const ok = Object.keys(b.slots || {}).filter(s => fence.ownerOk(+s, b.tick, b.worker));
      if (!ok.length && Object.keys(b.slots || {}).length) { stats.fencedOut++; return; }
      stats.used++;
      bus.publish(FRAME_SUBJECT + '.' + id.replace(/#/g, '_'), bus.envelope({ id: 'frame.' + id + '.' + b.worker + '.' + b.tick, source: id, tick: b.tick, body: { by: id, at, worker: b.worker, tick: b.tick, slots: ok.map(Number) } }));
    }));
  }
  async function stop() { while (unsub.length) { try { unsub.pop()(); } catch (_) {} } await view.stop(); }
  return { start, stop, stats: () => Object.assign({}, stats) };
}

function createLastingLog(opts) {
  const bus = opts.bus, hooks = opts.hooks || {}, id = opts.id || 'lasting#1', settings = { get: bus.setting };
  const view = createMapView({ bus }), tickVersions = new Map();
  const fence = createFence(view, t => tickVersions.get(t) || 0, () => !!hooks.ignoreFence);
  const pending = new Map(), done = new Set(), unsub = [], work = new Set();
  let at = -1, good = -1;
  const stats = { committed: 0, held: 0, droppedFenced: 0, repeats: 0, errors: 0 };
  function commit(e) {
    pending.delete(e.id); if (done.has(e.id)) { stats.repeats++; return; }
    done.add(e.id);
    const env = bus.envelope({ id: e.id, source: id, tick: e.tick, slot: e.slot, ship: e.ship, body: { kind: e.kind, ship: e.ship, slot: e.slot, worker: e.worker, seenTick: at, lastGoodAtCommit: good } });
    const p = bus.publishDurable(subjectFor('hotLog', e.kind, settings), env, { msgId: e.id }).then(r => { if (r.duplicate) stats.repeats++; else stats.committed++; }, () => { stats.errors++; });
    work.add(p); p.then(() => work.delete(p));
  }
  function sweep() {
    for (const e of Array.from(pending.values())) {
      if (!(typeof hooks.commitAtOnce === 'function' ? hooks.commitAtOnce(e) : false) && e.tick > good) { stats.held++; continue; }
      if (fence.fencedOut(e.worker, e.tick)) { pending.delete(e.id); stats.droppedFenced++; continue; }  // made in a tick that never became good, by a worker that was fenced: nothing lasting
      commit(e);
    }
  }
  async function start() {
    await view.start();
    unsub.push(bus.subscribe(TICK_SUBJECT, env => {
      const b = env.body; if (!b || !Number.isInteger(b.tick)) return;
      tickVersions.set(b.tick, b.mapVersion); at = Math.max(at, b.tick); good = Math.max(good, b.lastGoodTick);
      sweep();
    }));
    unsub.push(bus.subscribe(SLICE_SUBJECT + '.>', env => {
      const b = env.body; if (!b || !Array.isArray(b.events)) return;
      for (const e of b.events) if (!done.has(e.id) && !pending.has(e.id)) pending.set(e.id, e);
      if (typeof hooks.commitAtOnce === 'function') sweep();
    }));
  }
  async function stop() { while (unsub.length) { try { unsub.pop()(); } catch (_) {} } await Promise.allSettled(Array.from(work)); await view.stop(); }
  return { start, stop, stats: () => Object.assign({ pending: pending.size }, stats) };
}

function createGatedPod(opts) {
  const bus = opts.bus, type = opts.type, id = opts.id, source = type + '#' + id;
  const copy = createServiceCopy({ bus, type, copyId: id, gated: true, onPartitions: list => bus.publish(POD_SUBJECT, bus.envelope({ id: 'pod.' + id + '.' + (++seq), source, tick, body: { pod: id, type, partitions: list.map(p => p.partition), tick } })) });
  const unsub = [];
  let tick = -1, seq = 0, killed = false, acks = 0;
  async function start() {
    // [OURS - gap-fill] Subscribe on the same connection before the skeleton
    // advertises live. A tick following that beat must not race the subscription.
    unsub.push(bus.subscribe(TICK_SUBJECT, env => {
      const b = env.body; if (!b || !Number.isInteger(b.tick)) return;
      tick = b.tick;
      if (!copy.status().started || killed || opts.hooks?.holdAck?.(tick)) return; // [OURS - gap-fill] G.1 deliberately withholds an ack
      bus.publish(ackSubject(type, id), bus.envelope({ id: 'ack.' + type + '.' + id + '.' + b.tick, source, tick: b.tick, body: {} })); acks++;
    }));
    try { await copy.start(); } catch (err) { while (unsub.length) unsub.pop()(); throw err; }
  }
  function kill() { killed = true; copy.freeze(); } // silent crash: no goodbye, no lease release
  async function stop() {
    // Continue acknowledging while a clean stop releases leases, until the skeleton sends stopped.
    try { await copy.stop(); } finally { while (unsub.length) unsub.pop()(); }
  }
  return { id, type, start, stop, kill, copy, isKilled: () => killed, status: () => Object.assign({ acks, killed }, copy.status()), partitions: () => copy.partitions().map(p => p.partition) };
}

module.exports = { createEgress, createLastingLog, createGatedPod, POD_SUBJECT, FRAME_SUBJECT };
