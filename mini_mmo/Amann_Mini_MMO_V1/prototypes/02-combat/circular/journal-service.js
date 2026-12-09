'use strict';
// Build 66 (section 9.1): the journal as a bus service. journal.js is unchanged; this file serves its methods on the bus
// (attachJournal, used by journal-worker.js) and gives the coordinator an async client with the same method names (createJournalClient).
// Subjects are written without the NATS prefix (the bus adds it), like the cargo ones: circular.v1.journal.<method>.journal-1
//   Requests carry the conductor's credentials ({auth:{senderId,token,authorityEpoch}, payload}); the journal serves the conductor role
//   only and refuses a request whose authority epoch is older than the newest it has seen (epoch fence, kept in a small file so a
//   restart of the journal process does not forget it).
const fs = require('node:fs');
const P = require('./protocol');
const ID = 'journal-1';
// Every journal method the coordinator calls. (acceptIntent and getResult belong to the gateway's intent path, which nothing uses yet.)
const METHODS = Object.freeze(['allocateAttempt', 'prepareTick', 'attachOutcome', 'decideTick', 'acknowledgeWorkers', 'ackDelivery', 'recover', 'latestCommitted']);
const subject = method => `circular.v1.journal.${method}.${ID}`;
const HEALTH = subject('health');

function createEpochFence(file = null) {
  let epoch = 0;
  if (file) { try { const v = JSON.parse(fs.readFileSync(file, 'utf8')).epoch; if (Number.isInteger(v) && v >= 0) epoch = v; } catch {} }
  return {
    epoch: () => epoch,
    check(e) {
      P.assert(Number.isInteger(e) && e >= epoch, 'STALE_EPOCH');
      if (e > epoch) { epoch = e; if (file) { try { fs.writeFileSync(file, JSON.stringify({epoch})); } catch {} } }
    },
  };
}

// onCall(method, payload, ms, errorCode|null): the journal process uses it for its heartbeat numbers.
function attachJournal(bus, journal, trust, {fence = createEpochFence(), onCall = () => {}} = {}) {
  const offs = METHODS.map(method => P.serve(bus, subject(method), trust, (payload, ctx) => {
    const t0 = performance.now();
    let result;
    try {
      fence.check(ctx.authorityEpoch);
      result = journal[method](payload === null ? undefined : payload, ctx);
    } catch (e) { onCall(method, payload, performance.now() - t0, e.code || e.message); throw e; }
    onCall(method, payload, performance.now() - t0, result && result.ok === false ? result.error : null);
    return result;
  }, ['conductor']));
  offs.push(P.serve(bus, HEALTH, trust, (_p, ctx) => { fence.check(ctx.authorityEpoch); return P.ok('HEALTHY', {pid: process.pid, epoch: fence.epoch()}); }, ['conductor', 'supervisor']));
  return () => offs.forEach(off => off());
}

// request(subject, payload) -> Promise(reply): the host's authenticated, epoch-stamped bus request (runtime-host.js).
// A method resolves with the journal's own {ok, ...} reply (the coordinator unwraps it); a service that does not answer rejects with
// code JOURNAL_UNAVAILABLE.
function createJournalClient({request}) {
  const client = {};
  for (const method of METHODS) {
    client[method] = async payload => {
      try { return await request(subject(method), payload === undefined ? null : payload); }
      catch (e) { throw Object.assign(Error('JOURNAL_UNAVAILABLE: ' + method + ': ' + (e && e.message)), {code: 'JOURNAL_UNAVAILABLE'}); }
    };
  }
  return client;
}
module.exports = {ID, METHODS, HEALTH, subject, createEpochFence, attachJournal, createJournalClient};
