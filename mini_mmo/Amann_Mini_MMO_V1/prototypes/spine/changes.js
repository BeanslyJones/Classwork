// AMANN ASSAULT - build 76 (step 3C): CHANGE PACKETS (ARC-078, ARC-079, HB 4.4). Fresh code; no worker code lives here.
//
// A helper service sends a slow effect to a worker as a change packet: one change to one ship, on the stream `changes`, subject
// change.<slotId> (per-slot subjects, so a packet sent while the owner is dead is replayed to the new owner), with the tick it takes
// effect (applyAtTick) and a unique id the CALLER derives from the source event (VAL-005: not from the tick). A late packet is NOT
// dropped: it keeps its original applyAtTick and is applied on arrival, counted as late (HB 4.4, D2.2).
//
//   publishChange(bus, { slot, ship, applyAtTick, change, id, source?, seq?, tick? })    service side; refuses to publish without an id
//   createChangeCore({ appliedMemoryTicks, appliedState? })                              pure: ingest, takeDue, applied set, lateness
//   createChangeReader({ bus, slots, owner, start?, appliedState? })                     what a worker's later build calls: the core plus
//                                                                                        a durable consumer per owner over ONLY its slots
//
// Envelope [OURS - gap-fill] (ARC-079 fixed the outer fields only): { id, source, schema, tick?, applyAtTick, slot, ship, body { change, seq } }.
//   `seq` is the sender's own running number for its packets (HB 4.4 "by source, then sequence"); default 0.
//
// ORDER of the packets one takeDue(tick) returns [OURS - gap-fill: HB says "by source, then sequence" after hit claims, damage and
// kills; the three stages before it belong to the worker]: applyAtTick, then source (the envelope source text), then seq, then id.
// Everything in that key comes from the packet, so any arrival order gives the same result.
//
// EXACTLY-ONCE (what the step 4 harness can rely on):
//   1. One reader (and one core) applies an id at most once, however often the stream delivers it (redelivery, resend, replay).
//      The set of applied ids is bounded: ids are forgotten changes.appliedMemoryTicks ticks after their applyAtTick. That setting must
//      be at least changes.maxAgeTicks, so a packet still in the stream cannot come back after its id was forgotten. A packet that
//      arrives older than the memory (more than changes.appliedMemoryTicks behind the reader's tick) is dropped and counted `expired`:
//      it cannot be told from a replay.
//   2. ACROSS a takeover the guarantee needs the old applied state: the worker saves reader.appliedState() inside its recovery slice
//      (HB 107, per tick) and the new owner passes the state it LOADED to createChangeReader({ appliedState }). Then a replay of the
//      stream applies exactly the packets the loaded slice does not already contain, once each.
//   3. A new owner that is NOT given the state (fresh) rebuilds the set only from the packets it receives: it applies every packet
//      once within its own run, including packets the old owner had applied before the loaded slice. The harness must therefore pass
//      the loaded state, or start the consumer after the slice (start.seq or start.timeMs), and must not rely on a fresh replay.
'use strict';
const { subjectFor } = require('./streams.js');
const { streamFor } = require('./route.js');

const fail = (code, message) => { const e = new Error(message); e.code = code; return e; };
const isWhole = v => Number.isInteger(v) && v >= 0;
const NAME_RE = /^[A-Za-z0-9_-]+$/;

// ---- service side -----------------------------------------------------------------------------------------------------------
async function publishChange(bus, p) {
  p = p || {};
  if (typeof p.id !== 'string' || !p.id) throw fail('NO_ID', 'publishChange needs an id: a unique, stable id derived from the source event (so a replay repeats it); never made up here');
  if (!isWhole(p.slot)) throw fail('BAD_ARGUMENT', 'publishChange needs slot, a whole number');
  if (!isWhole(p.applyAtTick)) throw fail('BAD_ARGUMENT', 'publishChange needs applyAtTick, a whole number');
  if (p.ship === undefined || p.ship === null) throw fail('BAD_ARGUMENT', 'publishChange needs the ship the change is for');
  if (p.change === undefined) throw fail('BAD_ARGUMENT', 'publishChange needs a change');
  const env = bus.envelope({ id: p.id, ...(p.source !== undefined ? { source: p.source } : {}), tick: p.tick, applyAtTick: p.applyAtTick, slot: p.slot, ship: p.ship,
    body: { change: p.change, seq: p.seq === undefined ? 0 : p.seq } });
  return bus.publishDurable(subjectFor('changes', p.slot, { get: bus.setting }), env, { msgId: p.id });
}

// ---- the pure core ------------------------------------------------------------------------------------------------------
const compare = (a, b) => (a.applyAtTick - b.applyAtTick) || (a.source < b.source ? -1 : a.source > b.source ? 1 : 0) || ((a.seq || 0) - (b.seq || 0)) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

function createChangeCore(opts) {
  opts = opts || {};
  const memory = opts.appliedMemoryTicks;
  if (!isWhole(memory) || memory < 1) throw fail('BAD_ARGUMENT', 'createChangeCore needs appliedMemoryTicks (setting changes.appliedMemoryTicks)');
  const applied = new Map();   // id -> applyAtTick   (the bounded set)
  const byTick = new Map();    // applyAtTick -> [ids], so forgetting a tick is cheap
  const pending = new Map();   // id -> packet received and not yet applied
  let lastTick = -1;
  const c = { received: 0, applied: 0, duplicates: 0, expired: 0, invalid: 0, late: 0, lateTicksTotal: 0, lateTicksMax: 0 };

  function remember(id, tick) { applied.set(id, tick); let l = byTick.get(tick); if (!l) byTick.set(tick, l = []); l.push(id); }
  const state0 = opts.appliedState;
  if (state0) {
    if (!Array.isArray(state0.applied)) throw fail('BAD_ARGUMENT', 'appliedState must come from appliedState()');
    for (const [id, tick] of state0.applied) remember(id, tick);
    if (isWhole(state0.lastTick)) lastTick = state0.lastTick;
  }
  function forget(tick) { // drop ids whose applyAtTick is more than `memory` ticks behind `tick`
    const horizon = tick - memory;
    for (const [t, ids] of byTick) if (t < horizon) { for (const id of ids) applied.delete(id); byTick.delete(t); }
  }

  // ingest(envelope, meta?) -> the new pending packet, or null when it is a repeat, expired or malformed (the caller acks it either way).
  function ingest(env, meta) {
    c.received++;
    if (!env || typeof env.id !== 'string' || !isWhole(env.applyAtTick) || !env.body || typeof env.body !== 'object' || !('change' in env.body)) { c.invalid++; return null; }
    if (applied.has(env.id) || pending.has(env.id)) { c.duplicates++; return null; }
    if (lastTick >= 0 && env.applyAtTick + memory < lastTick) { c.expired++; return null; }
    const p = { id: env.id, applyAtTick: env.applyAtTick, slot: env.slot, ship: env.ship, source: env.source, seq: env.body.seq || 0, change: env.body.change, lateBy: 0, meta: meta || null };
    if (env.applyAtTick <= lastTick) { p.lateBy = lastTick - env.applyAtTick + 1; c.late++; c.lateTicksTotal += p.lateBy; if (p.lateBy > c.lateTicksMax) c.lateTicksMax = p.lateBy; } // arrived after its tick was taken
    pending.set(p.id, p);
    return p;
  }
  // takeDue(tick) -> the packets with applyAtTick <= tick, in the deterministic order, each marked applied. Never returns an id twice.
  function takeDue(tick) {
    if (!isWhole(tick)) throw fail('BAD_ARGUMENT', 'takeDue needs a tick, a whole number');
    const due = [];
    for (const p of pending.values()) if (p.applyAtTick <= tick) due.push(p);
    due.sort(compare);
    for (const p of due) { pending.delete(p.id); remember(p.id, p.applyAtTick); c.applied++; }
    if (tick > lastTick) lastTick = tick;
    forget(lastTick);
    return due;
  }
  // The set to keep inside a recovery slice, and to hand to the next owner. JSON-safe.
  const appliedState = () => ({ lastTick, applied: [...applied] });
  return { ingest, takeDue, appliedState, hasApplied: id => applied.has(id), pendingCount: () => pending.size, appliedCount: () => applied.size,
    lastTick: () => lastTick, lateness: () => ({ late: c.late, ticksTotal: c.lateTicksTotal, ticksMax: c.lateTicksMax }), stats: () => Object.assign({}, c) };
}

// ---- the reader a worker's build will call ----------------------------------------------------------------------------------
// createChangeReader({ bus, registry?, slots: [slotId...], owner, start?: { seq } | { timeMs }, appliedState? })
//   One durable consumer per owner (per stream when streams.partitions is above 1), named chg-<owner>, with one filter per given slot:
//   it never reads another slot's packets. A takeover worker uses ITS OWN owner name and start (the stream sequence or the time of the
//   loaded slice); an existing durable keeps the position and start it was made with. Stream messages are acked when their packet is
//   applied (takeDue) or dropped (repeat); an unapplied packet is redelivered after changes.ackWaitMs and then dropped as a repeat.
async function createChangeReader(opts) {
  opts = opts || {};
  const bus = opts.bus;
  if (!bus) throw fail('BAD_ARGUMENT', 'createChangeReader needs a bus');
  const g = opts.registry ? n => opts.registry.get(n) : bus.setting, settings = { get: g };
  if (!Array.isArray(opts.slots) || !opts.slots.every(isWhole)) throw fail('BAD_ARGUMENT', 'createChangeReader needs slots, a list of slot ids');
  if (typeof opts.owner !== 'string' || !NAME_RE.test(opts.owner)) throw fail('BAD_ARGUMENT', 'createChangeReader needs an owner name (letters, digits, _ and -)');
  const memory = g('changes.appliedMemoryTicks');
  if (memory < g('changes.maxAgeTicks')) throw fail('BAD_SETTING', 'changes.appliedMemoryTicks (' + memory + ') must be at least changes.maxAgeTicks (' + g('changes.maxAgeTicks') + ')');
  const core = createChangeCore({ appliedMemoryTicks: memory, appliedState: opts.appliedState });
  const start = opts.start || {};
  let lastStreamSeq = 0, consumers = [], inflight = Promise.resolve();

  const byStream = new Map(); // stream name -> [filter subjects]
  for (const slot of opts.slots) {
    const name = streamFor('changes', slot, settings).name;
    if (!byStream.has(name)) byStream.set(name, []);
    byStream.get(name).push(subjectFor('changes', slot, settings));
  }
  const settle = m => { try { m.ack(); } catch (_) {} };
  function onMessage(m) {
    if (m.seq > lastStreamSeq) lastStreamSeq = m.seq;
    const p = core.ingest(m.env, { ack: () => settle(m) });
    if (!p) settle(m); // a repeat, expired or malformed: nothing waits for it
  }
  async function begin() {
    for (const [stream, filters] of byStream) {
      const c = await bus.consumer(stream, { durable: 'chg-' + opts.owner, ack: 'explicit', filters, ackWaitMs: g('changes.ackWaitMs'), startSeq: start.seq, startTimeMs: start.timeMs });
      await c.consume(m => { inflight = Promise.resolve(onMessage(m)); }, { maxMessages: g('changes.fetchBatch') });
      consumers.push(c);
    }
  }
  function takeDue(tick) { const due = core.takeDue(tick); for (const p of due) if (p.meta) p.meta.ack(); return due; }
  async function stop() { const l = consumers; consumers = []; await Promise.all(l.map(c => c.close().catch(() => {}))); await inflight; }
  async function destroy() { const l = consumers; consumers = []; await Promise.all(l.map(c => c.delete().catch(() => {}))); }
  await begin();
  return Object.assign({}, core, { takeDue, stop, destroy, lastStreamSeq: () => lastStreamSeq, slots: opts.slots.slice(), owner: opts.owner,
    stats: () => Object.assign(core.stats(), { lastStreamSeq }) });
}

module.exports = { publishChange, createChangeCore, createChangeReader };
