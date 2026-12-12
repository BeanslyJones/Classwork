// AMANN ASSAULT - build 75: a FAKE tick-gated member for TESTS ONLY. It does what a real gated pod does for the conductor and nothing
// more: hear the tick start, then publish an ack. It can be told to stop acking, to ack late, or to stop. Not used by any game code.
//   const w = createFakeWorker({ bus, id: 'w1', role: 'workers' });  w.stopAcking(); w.resumeAcking(); w.setDelay(ms); w.seen  (tick numbers heard)
// Build 77: optional `beat: { everyMs, host, cores, state }` also sends the coordinator roster heartbeat coord.worker.<id>
//   { id, host, cores, state } now and every everyMs, until stop(). w.setState('warming'|'live'|'draining'|'dead') changes what it says;
//   stop() (a kill) sends nothing more. `load: {...}` via w.report({ total, slots: { <slotId>: ms } }) publishes coord.load.<id>.
'use strict';
const { TICK_SUBJECT, ackSubject } = require('./conductor.js');
const { WORKER_SUBJECT, LOAD_SUBJECT } = require('./coordinator.js');

function createFakeWorker(opts) {
  const bus = opts.bus, id = opts.id, role = opts.role || 'workers';
  let acking = true, delayMs = opts.delayMs || 0;
  const seen = [], timers = new Set();
  const ack = n => bus.publish(ackSubject(role, id), bus.envelope({ id: 'ack.' + role + '.' + id + '.' + n, source: role + '#' + id, tick: n, body: {} }));
  const stopSub = bus.subscribe(TICK_SUBJECT, env => {
    seen.push(env.tick);
    if (!acking) return;
    if (!delayMs) return ack(env.tick);
    const t = setTimeout(() => { timers.delete(t); if (acking) ack(env.tick); }, delayMs); timers.add(t);
  });
  let state = (opts.beat && opts.beat.state) || 'live', beatTimer = null;
  const beatNow = () => bus.publish(WORKER_SUBJECT + '.' + id, bus.envelope({ id: 'hb.' + id + '.' + Date.now() + '.' + Math.random(), source: 'worker#' + id, body: { id, host: opts.beat.host || 'local', cores: opts.beat.cores || 1, state } }));
  if (opts.beat) { beatNow(); beatTimer = setInterval(beatNow, opts.beat.everyMs); }
  return {
    id, role, seen,
    setState(s2) { state = s2; if (opts.beat) beatNow(); },
    report(body) { bus.publish(LOAD_SUBJECT + '.' + id, bus.envelope({ id: 'ld.' + id + '.' + Date.now() + '.' + Math.random(), source: 'worker#' + id, body: Object.assign({ worker: id }, body) })); },
    stopAcking() { acking = false; }, resumeAcking() { acking = true; }, setDelay(ms) { delayMs = ms; },
    stop() { acking = false; if (beatTimer) clearInterval(beatTimer); for (const t of timers) clearTimeout(t); timers.clear(); stopSub(); },
  };
}
module.exports = { createFakeWorker };
