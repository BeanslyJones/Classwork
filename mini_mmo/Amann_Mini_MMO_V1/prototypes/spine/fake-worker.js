// AMANN ASSAULT - build 75: a FAKE tick-gated member for TESTS ONLY. It does what a real gated pod does for the conductor and nothing
// more: hear the tick start, then publish an ack. It can be told to stop acking, to ack late, or to stop. Not used by any game code.
//   const w = createFakeWorker({ bus, id: 'w1', role: 'workers' });  w.stopAcking(); w.resumeAcking(); w.setDelay(ms); w.seen  (tick numbers heard)
'use strict';
const { TICK_SUBJECT, ackSubject } = require('./conductor.js');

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
  return {
    id, role, seen,
    stopAcking() { acking = false; }, resumeAcking() { acking = true; }, setDelay(ms) { delayMs = ms; },
    stop() { acking = false; for (const t of timers) clearTimeout(t); timers.clear(); stopSub(); },
  };
}
module.exports = { createFakeWorker };
