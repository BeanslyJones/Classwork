'use strict';
// Build R1: the recorder process. Started by the conductor (runtime-host.js) like cargo-worker.js.
// Receives committed tick records from the conductor (authenticated, epoch-fenced) and checkpoint slices straight
// from the workers, and writes them in batches to recorder.sqlite. Nothing on the conductor's tick path waits for it.
const fs = require('node:fs');
const AMC=require('../../shared/constants.js');
const path = require('node:path');
const P = require('./protocol');
const {connectBus} = require('../../shared/bus-nats');
const {openRecorder} = require('./recorder');
const C = require('./recorder-config');
const {startHeartbeat} = require('./service-beat'); // build 66: the service table
(async () => {
  const trust = P.validateTrust(JSON.parse(fs.readFileSync(process.env.CIRCULAR_TRUST_PATH, 'utf8')));
  const bus = await connectBus(process.env.BUS || AMC.BUS_URL);
  const rec = openRecorder(path.join(process.env.CIRCULAR_DATA_DIR, 'recorder.sqlite'), {keep: C.KEEP});
  const offs = [
    P.serve(bus, C.SUBJECTS.tick, trust, (payload, ctx) => P.ok('RECORDED', rec.acceptTick(payload, ctx.authorityEpoch)), ['conductor']),
    bus.subscribe(C.SUBJECTS.slices, m => { try { rec.acceptSlice(m); } catch {} }),
  ];
  let failing = false;
  const timer = setInterval(() => {
    let s;
    try { s = rec.flush(); failing = false; }
    catch (e) { if (!failing) console.error('Recorder flush failed:', e.code || e.message); failing = true; s = {...rec.status(), flushError: e.code || e.message}; }
    bus.publish(C.SUBJECTS.status, {role: 'recorder', mode: C.MODE, pid: process.pid, every: C.EVERY, keep: C.KEEP, ...s});
  }, C.FLUSH_MS);
  let lastTick = null, lastError = null;
  const stopBeat = startHeartbeat({bus, role: 'recorder', n: 0, state: () => { const s = rec.status(); lastTick = s.restorePoint ? s.restorePoint.tick : lastTick; return {lastTick, lastError: failing ? 'flush failed' : (s.lastError ? s.lastError.error + ' at tick ' + s.lastError.tick : null)}; }});
  async function stop() { clearInterval(timer); stopBeat(); offs.forEach(off => off()); try { rec.flush(); } catch {} rec.close(); await bus.close(); process.exit(0); }
  process.once('SIGINT', stop); process.once('SIGTERM', stop);
})().catch(e => { console.error('Recorder failed:', e.code || e.message); process.exit(1); });
