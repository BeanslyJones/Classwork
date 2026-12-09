'use strict';
// M1 (AMANN_TICK=clock): the worker's side of the clock. Wraps worker-runtime.js (which is unchanged) and does the work the
// conductor used to do for it: builds its own input from the tick message and the other workers' tick N-1 slices, swaps the
// APPLY owners with the other workers directly on the bus, and publishes its slice for the gateways and the conductor.
//   combat.sync.tick            in   {epoch, roundId, tick, phase:'apply'|'calculate', ...}, from the conductor (authenticated); `economy` only
//                                    when it changed and on resume (build 65): the worker keeps the last one it received
//   combat.sync.ack.worker.<w>  out  {phase, ok, error, inputHash, applyMs|calculateMs, sliceWaitMs, dataHash}
//   combat.applied.<w>          both {epoch, roundId, tick, shard, owners}   deployment ghosts for the calculate phase
//   combat.slice.<w>            both {epoch, roundId, tick, shard, inputHash, owners, units, proj, projIdx, head, mining, deployment, claims, stepMs, thinkMs}
// The runtime's own methods (restore, status, ...) stay served by worker-host.js, so recovery works as before; restore also clears
// what this module remembers.
const {performance} = require('node:perf_hooks');
const P = require('./protocol');
const T = require('./tick-config');
const deployment = require('./deployment');
const {SHARDS} = require('./scale');

const fail = (code, detail) => Object.assign(Error(detail ? code + ': ' + detail : code), {code});
const copy = v => structuredClone(v);

// offerSlice(result): worker-host's hand-off of a restore-point checkpoint to the recorder (as in the conductor tick).
// onTick({tick, phase, ms, error}): optional, for the service table (build 66). firstTimeoutMs: the wait for the other workers on the first
// tick after a start or a recovery (every worker builds its world on it).
function createClockWorker({bus, shard, runtime, trust, offerSlice = () => {}, onTick = () => {}, shards = SHARDS, timeoutMs = T.ACK_TIMEOUT_MS, firstTimeoutMs = T.ACK_FIRST_TIMEOUT_MS}) {
  let settings = null, epoch = 0, current = null, queue = Promise.resolve();
  let economy = null; // build 65: the tick message carries the economy only when it changed (and on resume); the runtime gets it every tick
  const slices = new Map(), applieds = new Map(), waiters = new Set(); // tick -> Map(worker -> message)
  const others = shards.filter(s => s !== shard);
  const ownerFor = id => deployment.ownerFor(settings, id);
  const notify = () => { for (const w of [...waiters]) w(); };
  function keep(store, m) {
    if (!m || !Number.isInteger(m.tick) || !Number.isInteger(m.shard) || !Number.isInteger(m.epoch) || m.epoch < epoch) return;
    let at = store.get(m.tick); if (!at) store.set(m.tick, at = new Map());
    at.set(m.shard, m);
    for (const t of store.keys()) if (t < m.tick - 4) store.delete(t);
    notify();
  }
  const have = (store, m, tick, list) => { const at = store.get(tick); return list.every(s => { const x = at && at.get(s); return x && x.epoch === m.epoch && x.roundId === m.roundId; }); };
  // Messages on different connections are not ordered: wait (up to the ack timeout) for what has not arrived yet.
  function waitFor(store, m, tick, list, what, ms = timeoutMs) {
    if (have(store, m, tick, list)) return Promise.resolve(0);
    const start = performance.now();
    return new Promise((resolve, reject) => {
      const poll = () => { if (have(store, m, tick, list)) { clearTimeout(timer); waiters.delete(poll); resolve(performance.now() - start); } };
      const timer = setTimeout(() => {
        waiters.delete(poll);
        const at = store.get(tick), missing = list.filter(s => { const x = at && at.get(s); return !(x && x.epoch === m.epoch && x.roundId === m.roundId); });
        reject(fail('CLOCK_SLICE_TIMEOUT', `${what} tick ${tick}, missing workers ${missing.join(',') || 'none'} (waited ${ms} ms)`));
      }, ms);
      waiters.add(poll);
    });
  }
  const ack = (m, body) => bus.publish(T.SUBJECTS.ack(shard), {epoch: m.epoch, roundId: m.roundId, tick: m.tick, worker: shard, ...body});

  async function doApply(m) {
    P.integer(m.tick); P.integer(m.attemptSeq, 1); P.assert(typeof m.roundId === 'string' && Array.isArray(m.seats) && Array.isArray(m.commands), 'INVALID_TICK_MESSAGE');
    if (m.resume) { // first tick after a start or a recovery: there are no N-1 slices yet
      settings = m.resume.settings;
      for (const store of [slices, applieds]) for (const [t, at] of store) for (const [w, x] of at) if (x.epoch < m.epoch) at.delete(w);
    }
    P.assert(settings, 'CLOCK_NO_SETTINGS');
    if (m.economy) economy = m.economy;
    let ghosts, hits, sliceWaitMs = 0;
    if (m.resume) {
      ghosts = m.resume.global.filter(u => ownerFor(u.id) !== shard);
      hits = m.resume.deferred.filter(h => ownerFor(h.target) === shard);
    } else {
      sliceWaitMs = await waitFor(slices, m, m.tick - 1, shards, 'slices', timeoutMs);
      const prev = shards.map(s => slices.get(m.tick - 1).get(s));
      ghosts = others.flatMap(s => prev[s].owners).sort((a, b) => a.id - b.id);
      hits = prev.flatMap(f => f.claims).filter(c => Number.isInteger(c.target) && ownerFor(c.target) === shard);
    }
    const t0 = performance.now(); // own time: building the input and applying it (not the wait for slices)
    const input = {init: m.init ?? null, seats: m.seats, ghosts, hits,
      commands: m.commands.filter(c => !Number.isInteger(c.unit) || ownerFor(c.unit) === shard), aiEnabled: false,
      ...(settings.mining ? {economy} : {})};
    const inputHash = P.hash(input), key = {epoch: m.epoch, roundId: m.roundId, tick: m.tick, attemptSeq: m.attemptSeq};
    const r = runtime.apply({key, input, inputHash});
    const applyMs = performance.now() - t0;
    if (!r.ok) throw fail(r.error || 'WORKER_ERROR');
    current = {key, inputHash, settings, first: !!m.resume};
    const owners = r.result.owners;
    const msg = {epoch: m.epoch, roundId: m.roundId, tick: m.tick, shard, ...(owners ? {owners} : {})};
    keep(applieds, msg);
    bus.publish(T.SUBJECTS.applied(shard), msg);
    ack(m, {phase: 'apply', ok: true, inputHash, applyMs, sliceWaitMs});
  }

  async function doCalculate(m) {
    P.assert(current && current.key.tick === m.tick && current.key.epoch === m.epoch && current.key.roundId === m.roundId, 'CLOCK_PHASE_MISMATCH');
    const {key, inputHash} = current;
    let ghosts, sliceWaitMs = 0;
    if (settings.deployment) {
      sliceWaitMs = await waitFor(applieds, m, m.tick, shards, 'applied', current.first ? Math.max(firstTimeoutMs, timeoutMs) : timeoutMs);
      const at = applieds.get(m.tick);
      ghosts = others.flatMap(s => at.get(s).owners); // every other worker's owners, in worker order (two workers: the one other list)
    }
    const t0 = performance.now();
    const r = runtime.calculate({key, inputHash, ...(ghosts ? {ghosts} : {})});
    if (!r.ok) throw fail(r.error || 'WORKER_ERROR');
    const {weather, ...frame} = r.result.frame;
    const slice = {epoch: m.epoch, roundId: m.roundId, tick: m.tick, inputHash, ...frame}; // frame.shard is this worker
    keep(slices, slice);
    bus.publish(T.SUBJECTS.slice(shard), slice);
    offerSlice(r); // restore-point ticks: the checkpoint goes to the recorder, never through the conductor
    const f = runtime.finalize({key, inputHash});
    if (!f.ok) throw fail(f.error || 'WORKER_ERROR');
    const calculateMs = performance.now() - t0;
    current = null;
    ack(m, {phase: 'calculate', ok: true, inputHash, calculateMs, sliceWaitMs, dataHash: r.result.checkpoint ? r.result.checkpoint.dataHash : null});
  }

  async function onTick(wire) {
    let m;
    try {
      const ctx = P.authenticate(wire, trust, ['conductor']);
      m = wire.payload; P.assert(m && ctx.authorityEpoch === m.epoch && Number.isInteger(m.epoch) && m.epoch >= epoch, 'STALE_EPOCH');
      epoch = m.epoch;
      if (bus.nats !== true) m = copy(m); // the in-process bus passes objects by reference; NATS already hands over a fresh copy
    } catch { return; } // unauthenticated or stale: ignored, like a request the host would refuse
    const t0 = performance.now();
    try {
      if (m.phase === 'apply') await doApply(m);
      else if (m.phase === 'calculate') await doCalculate(m);
      try { onTick({tick: m.tick, phase: m.phase, ms: performance.now() - t0, error: null}); } catch {}
    } catch (e) {
      current = null;
      // Build 66 (section 9.4): a worker's failure is printed (tick, phase, what it was waiting for) and sent to the conductor in its ack.
      console.error(`CLOCK WORKER ${shard} FAILED at tick ${m.tick}, phase ${m.phase}: ${e.message || e.code || 'WORKER_ERROR'}`);
      try { onTick({tick: m.tick, phase: m.phase, ms: performance.now() - t0, error: e.code || e.message || 'WORKER_ERROR'}); } catch {}
      ack(m, {phase: m.phase, ok: false, error: e.code || 'WORKER_ERROR', detail: String(e.message || '').slice(0, 300)});
    }
  }
  const offs = [
    bus.subscribe(T.SUBJECTS.tick, wire => { queue = queue.then(() => onTick(wire)); }), // one tick message at a time, in arrival order
    bus.subscribe(T.SUBJECTS.slices, m => keep(slices, m)),
    bus.subscribe(T.SUBJECTS.appliedAll, m => keep(applieds, m)),
  ];
  // The runtime for worker-host's request endpoints: restore also forgets everything remembered from the old timeline.
  const wrapped = {...runtime, restore(m) {
    const r = runtime.restore(m);
    if (r.ok) { slices.clear(); applieds.clear(); current = null; settings = null; economy = null; epoch = Math.max(epoch, m.epoch); }
    return r;
  }};
  return {runtime: wrapped, close() { offs.forEach(off => off()); }};
}
module.exports = {createClockWorker};
