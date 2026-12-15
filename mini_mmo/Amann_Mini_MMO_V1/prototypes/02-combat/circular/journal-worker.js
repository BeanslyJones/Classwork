'use strict';
const C = require('../../shared/constants.js');
// Build 66 (section 9.1): the journal process. Started and restarted by the conductor (runtime-host.js) like cargo-worker.js.
// It owns journal.sqlite and serves every journal method the coordinator calls over the bus (journal-service.js): authenticated as
// the conductor role and epoch-fenced. journal.js itself is unchanged. Only value events (transactions) ever reach the journal.
const fs = require('node:fs');
const path = require('node:path');
const P = require('./protocol');
const {connectBus} = require('../../shared/bus-nats');
const {openJournal} = require('./journal');
const {attachJournal, createEpochFence} = require('./journal-service');
const {startHeartbeat} = require('./service-beat');
(async () => {
  P.assert(process.env.CIRCULAR_DURABLE === '1' && process.env.CIRCULAR_DROP === '1', 'INVALID_DURABLE_CONFIGURATION');
  require('./runtime-host').validateDurableConfig();
  const trust = P.validateTrust(JSON.parse(fs.readFileSync(process.env.CIRCULAR_TRUST_PATH, 'utf8')));
  const bus = await connectBus(process.env.BUS || C.BUS_URL);
  const dir = process.env.CIRCULAR_DATA_DIR;
  const journal = openJournal(path.join(dir, 'journal.sqlite'));
  // Numbers for the service table: the newest tick seen in a request, and the mean time of a request over the last second.
  const win = {n: 0, ms: 0}, last = {tick: null, error: null, msPerCall: null};
  const off = attachJournal(bus, journal, trust, {
    fence: createEpochFence(path.join(dir, 'journal-epoch.json')),
    onCall: (method, payload, ms, error) => { win.n++; win.ms += ms; if (payload && Number.isInteger(payload.tick)) last.tick = payload.tick; if (error) last.error = method + ': ' + error; },
  });
  const heartbeat = () => bus.publish('circular.v1.health.journal.journal-1', {role: 'journal', pid: process.pid});
  const timer = setInterval(heartbeat, C.HEARTBEAT_MS); timer.unref(); heartbeat();
  const stopBeat = startHeartbeat({bus, role: 'journal', n: 0, state: () => { if (win.n) { last.msPerCall = win.ms / win.n; win.n = 0; win.ms = 0; } return {lastTick: last.tick, msPerTick: last.msPerCall, lastError: last.error}; }});
  async function stop() { clearInterval(timer); stopBeat(); off(); try { journal.close(); } catch {} await bus.close(); process.exit(0); }
  process.once('SIGINT', stop); process.once('SIGTERM', stop);
})().catch(e => { console.error('Circular journal worker failed:', e.code || e.message); process.exit(1); });
