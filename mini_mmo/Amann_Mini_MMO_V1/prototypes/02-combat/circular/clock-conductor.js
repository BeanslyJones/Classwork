'use strict';
// M1 (AMANN_TICK=clock): the conductor's side of the bus. It publishes the tick, collects the workers' acknowledgements and slices
// for that tick, and publishes the economy presentation for the gateways. The tick itself (what to do with the slices) stays in
// coordinator.js stepClock, so the value path, the recorder and recovery keep their one copy.
//   round = clock.start(message, {first})   publishes combat.sync.tick {phase:'apply', ...} (authenticated, epoch-stamped); first:true (the first
//                                  tick after a start or a recovery) waits AMANN_ACK_FIRST_TIMEOUT_MS instead of AMANN_ACK_TIMEOUT_MS (build 66)
//   await round.applyAcks()        every worker's apply ack, in worker order
//   await round.calculate()        publishes {phase:'calculate'} (the halfway point), then every calculate ack, in worker order
//   await round.slices()           every worker's slice for the tick, in worker order
// A wait fails with an Error whose code is CLOCK_ACK_TIMEOUT (nobody or not everybody answered in AMANN_ACK_TIMEOUT_MS) or
// CLOCK_WORKER_ERROR (a worker acknowledged with an error); the caller treats either as a failed tick and recovers.
const T = require('./tick-config');
const {WORKER_COUNT, SHARDS} = require('./scale');
const fail = (code, detail) => Object.assign(Error(detail ? code + ': ' + detail : code), {code});

// auth: () => {senderId, token, authorityEpoch}, the same conductor credentials the other requests use.
function createClockConductor({bus, auth, count = WORKER_COUNT, timeoutMs = T.ACK_TIMEOUT_MS, firstTimeoutMs = T.ACK_FIRST_TIMEOUT_MS}) {
  let cur = null; // the one tick in flight: {epoch, roundId, tick, acks:{apply:Map,calculate:Map}, slices:Map, waiters:Set}
  const match = (m, c) => c && m && m.epoch === c.epoch && m.roundId === c.roundId && m.tick === c.tick;
  const notify = () => { if (cur) for (const w of [...cur.waiters]) w(); };
  const offs = [
    bus.subscribe(T.SUBJECTS.acks, m => {
      if (!match(m, cur) || !Number.isInteger(m.worker) || m.worker < 0 || m.worker >= count || !cur.acks[m.phase]) return;
      cur.acks[m.phase].set(m.worker, m); notify();
    }),
    bus.subscribe(T.SUBJECTS.slices, m => {
      if (!match(m, cur) || !Number.isInteger(m.shard) || m.shard < 0 || m.shard >= count) return;
      cur.slices.set(m.shard, m); notify();
    }),
  ];
  // Resolves with the values in worker order once all `count` are in; rejects on an error ack or on timeout.
  function wait(round, what, map, check) {
    return new Promise((resolve, reject) => {
      let timer = null;
      const done = (fn, v) => { clearTimeout(timer); round.waiters.delete(poll); fn(v); };
      const poll = () => {
        if (check) for (const a of map.values()) if (a.ok === false) return done(reject, fail('CLOCK_WORKER_ERROR', `worker ${a.worker} ${what} tick ${round.tick}: ${a.error}${a.detail && a.detail !== a.error ? ' (' + a.detail + ')' : ''}`));
        if (map.size === count) done(resolve, SHARDS.map(s => map.get(s)));
      };
      round.waiters.add(poll);
      timer = setTimeout(() => done(reject, fail('CLOCK_ACK_TIMEOUT', `${what} tick ${round.tick}, missing workers ${SHARDS.filter(s => !map.has(s)).join(',') || 'none'} (waited ${round.timeoutMs} ms)`)), round.timeoutMs);
      poll();
    });
  }
  const send = payload => bus.publish(T.SUBJECTS.tick, {auth: auth(), payload});
  function start(message, {first = false} = {}) {
    const round = {timeoutMs: first ? Math.max(firstTimeoutMs, timeoutMs) : timeoutMs, epoch: message.epoch, roundId: message.roundId, tick: message.tick, acks: {apply: new Map(), calculate: new Map()}, slices: new Map(), waiters: new Set()};
    cur = round;
    const handle = {
      applyAcks: () => wait(round, 'apply', round.acks.apply, true),
      calculate() {
        const pending = wait(round, 'calculate', round.acks.calculate, true);
        send({epoch: round.epoch, roundId: round.roundId, tick: round.tick, phase: 'calculate'});
        return pending;
      },
      slices: () => wait(round, 'slice', round.slices, false),
    };
    send(message);
    return handle;
  }
  return {
    start,
    publishEconomy: m => bus.publish(T.SUBJECTS.economy, m),
    close() { offs.forEach(off => off()); cur = null; },
  };
}
module.exports = {createClockConductor};
