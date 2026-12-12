// AMANN ASSAULT - build 80 (step 4A): the hand-off harness, the VIRTUAL WORKER.  [OURS - gap-fill] A TEST TOOL: never shipped, no game code.
//
// A worker built only from the step 3 spine (bus, streams, maps, change packets, inputs store, the real conductor and coordinator). It runs MassDrift's
// two-step tick over STUB ships (harness/stub-sim.js) and keeps the hand-off contract of HB 3.4, 4, 5.2 and 6.1:
//
//   tick start   combat.sync.tick { tick, mapVersion, lastGoodTick }  -> the worker simulates a slot only if THAT version gives it the slot (HB 3.3)
//   before apply give up a slot it no longer owns (drop the state, close its feeds); pick up a slot it now owns by loading the previous owner's
//                recovery section (combat_recovery, newest message at or before lastGoodTick and before this tick, HB 7.1) plus the inputs store
//   APPLY        in this order (HB 4.4, the brief): hit claims -> damage -> kills -> service change packets (each id once, at its applyAtTick) -> one-offs -> level inputs
//   CALCULATE    stub ships move by their latest input, fire stub projectiles (test.shotsPerSecond), a share of shots aimed at another slot (test.crossShardFireShare)
//   SWAP         publish the slice to combat.slice.<worker>; write the recovery message per owned shard (full state); ack the tick AFTER the recovery
//                message is stored when recovery.ackAfterStore is 1 (ARC-078), right after it is sent when 0
//
// Pre-bind (HB 6.1, T-2..T-1): when a map version names a slot this worker will own, it opens that slot's change-packet consumer, one-off consumer and
// inputs watch at once, so nothing is missed at the hand-off tick. Hit claims come from the slices of the previous tick (read from combat.slice.*, addressed to
// a SLOT, applied by whoever owns that slot under the tick's version, HB 7.4). Heartbeat coord.worker.<id> and load report coord.load.<id> go to the real coordinator.
//
// TESTS ONLY: opts.hooks breaks a rule on purpose so a test can prove the auditor reports it (all absent by default):
//   keepSlot(slot, tick)        true = keep simulating a slot the map no longer gives this worker              (breaks check 2)
//   ignoreLoadedChanges         true = a new owner ignores the applied-change state of the section it loads (packets applied twice across a hand-off)  (breaks check 4)
//   holdSlot(slot, tick)        true = own the slot but do not simulate it this tick                            (breaks check 1)
//   dropShipAtLoad(slot, sec)   may delete a ship from a section just loaded at a hand-off                      (breaks check 3)
//   dropInput(ship, tick)       true = ignore the latest level input of that ship                               (breaks check 4)
//   dropChange(packet)          true = take a change packet and do nothing with it                              (breaks check 4)
//   applyChangeTwice(packet)    true = apply a change packet twice                                              (breaks check 4)
//   dropOneoff(id)              true = take a one-off command and do nothing with it                            (breaks check 4)
//   padBytes                    a number, or (slot, tick) => number: the recovery section gets this many extra characters (breaks check 6)
'use strict';
const { performance } = require('node:perf_hooks');
const { createStubSim } = require('./stub-sim.js');
const { createMapView } = require('./map-view.js');
const { createChangeCore } = require('../spine/changes.js');
const { subjectFor } = require('../spine/streams.js');
const { streamFor } = require('../spine/route.js');
const { openInputsStore, keyOf } = require('../spine/inputs.js');
const { fnv1a } = require('../spine/hash.js');
const { TICK_SUBJECT, ackSubject } = require('../spine/conductor.js');
const { WORKER_SUBJECT, LOAD_SUBJECT } = require('../spine/coordinator.js');

const SLICE_SUBJECT = 'combat.slice', HANDOFF_SUBJECT = 'harness.handoff';
const wait = ms => new Promise(r => setTimeout(r, ms));
const size = x => Buffer.byteLength(typeof x === 'string' ? x : JSON.stringify(x));
const sorted = list => list.slice().sort((a, b) => a - b);

function createVirtualWorker(opts) {
  const bus = opts.bus, id = opts.id, hooks = opts.hooks || {};
  if (!bus || !id) throw new Error('createVirtualWorker needs { bus, id }');
  const g = bus.setting, settings = { get: g }, sim = createStubSim(g);
  const source = 'worker#' + id;
  const view = createMapView({ bus, onShards: rec => { prebind(rec).catch(e => console.error('worker ' + id + ' pre-bind error:', e)); } });
  const owned = new Map();       // slot -> { st (stub state), feed, shard }
  const feeds = new Map();       // slot -> feed (opened before the slot is owned: pre-bind)
  const claimsByTick = new Map(); // tick -> claims seen in that tick's slices (any worker)
  const ghosts = new Map();      // slot -> ship ids, from the latest slices (read only; HB 3.2)
  const stats = { ticks: 0, ticksMs: [], handoffMs: [], loads: 0, freshStarts: 0, gaveUp: 0, claimsApplied: 0, claimsMissed: 0, hashMismatch: 0, errors: 0,
    sliceBytes: [], recoveryBytes: [], lateAckSkips: 0, mapFallbacks: 0, packetsApplied: 0, inputsApplied: 0, oneoffsApplied: 0, ackAfterStoreMs: [] };
  let feedSeq = 0, beatSeq = 0, beatTimer = null, chain = Promise.resolve(), stopped = false, inputsKv = null, jsm = null, lastTick = -1;
  const unsub = [], pending = new Set();

  const track = p => { pending.add(p); p.then(() => pending.delete(p), () => pending.delete(p)); return p; };
  async function store() { return inputsKv || (inputsKv = await openInputsStore(bus)); }
  async function manager() { return jsm || (jsm = await bus.nc.jetstreamManager()); }
  const emit = (type, data) => { if (typeof opts.onEvent === 'function') { try { opts.onEvent(type, data || {}); } catch (_) {} } };

  // ---- feeds: change packets, one-offs and inputs of one slot (HB 4.2, 4.4) ----
  function intakeInput(feed, rec) {
    const ship = rec.key.slice(String(feed.slot).length + 1), cur = feed.inputs.get(ship);
    if (!cur || rec.value.seq > cur.seq) { feed.inputs.set(ship, rec.value); feed.bytes += size(rec.value); }
  }
  function openFeed(slot) {
    const feed = { slot, n: ++feedSeq, rawChanges: [], core: null, oneoffs: new Map(), oneoffApplied: new Map(), inputs: new Map(), bytes: 0, consumers: [], stops: [], dead: false, ready: null };
    feeds.set(slot, feed);
    feed.ready = track((async () => {
      const tag = id + '_' + slot + '_' + feed.n;
      const ch = streamFor('changes', slot, settings), oo = streamFor('oneOffs', slot, settings);
      const cc = await bus.consumer(ch.name, { durable: 'chg_' + tag, ack: 'explicit', filter: subjectFor('changes', slot, settings), ackWaitMs: g('changes.ackWaitMs') });
      await cc.consume(m => { feed.bytes += size(m.env); m.ack(); if (feed.core) feed.core.ingest(m.env); else feed.rawChanges.push(m.env); }, { maxMessages: g('changes.fetchBatch') });
      feed.consumers.push(cc);
      const oc = await bus.consumer(oo.name, { durable: 'oo_' + tag, ack: 'explicit', filter: subjectFor('oneOffs', slot, settings), ackWaitMs: g('changes.ackWaitMs') });
      await oc.consume(m => { feed.bytes += size(m.env); m.ack(); if (!feed.oneoffApplied.has(m.env.id)) feed.oneoffs.set(m.env.id, m.env); }, { maxMessages: g('changes.fetchBatch') });
      feed.consumers.push(oc);
      feed.stops.push(await (await store()).watch(slot + '.>', r => { if (r.operation === 'PUT') intakeInput(feed, r); }));
    })());
    return feed;
  }
  async function closeFeed(feed, remove) {
    feed.dead = true; if (feeds.get(feed.slot) === feed) feeds.delete(feed.slot);
    try { await feed.ready; } catch (_) {}
    for (const s of feed.stops) { try { await s(); } catch (_) {} }
    for (const c of feed.consumers) { try { await (remove ? c.delete() : c.close()); } catch (_) {} }
  }
  async function prebind(rec) { // a map version names slots this worker will own: open their feeds now (HB 6.1)
    if (stopped) return;
    const v = await view.ensure(rec.version); if (!v) return;
    for (const slot of view.slotsOwnedBy(v, id)) if (!owned.has(slot) && !feeds.has(slot)) openFeed(slot);
  }

  // ---- reading the recovery stream (HB 4.1, 5.2) ----
  async function recoveryMessages(shard) { // every kept message of the shard's subject, oldest first (at most recovery.keepSlices)
    const m = await manager(), stream = bus.streamName(streamFor('recovery', shard, settings).name), subject = bus.qualify(subjectFor('recovery', shard, settings));
    const out = [];
    let from = 0;
    for (;;) {
      let msg; try { msg = await m.streams.getMessage(stream, { next_by_subj: subject, seq: from + 1 }); } catch (_) { break; }
      out.push(JSON.parse(msg.string())); from = msg.seq;
    }
    return out;
  }
  async function readRecovery(shard, bound) { // newest message with tick <= bound; waits (test.loadWaitMs) for the message of `bound` itself
    const m = await manager(), stream = bus.streamName(streamFor('recovery', shard, settings).name), subject = bus.qualify(subjectFor('recovery', shard, settings));
    const end = Date.now() + g('test.loadWaitMs');
    let best = null;
    for (;;) {
      let env = null;
      try { env = JSON.parse((await m.streams.getMessage(stream, { last_by_subj: subject })).string()); } catch (_) { env = null; }
      if (env && env.body.tick > bound) { const all = await recoveryMessages(shard); env = all.filter(e => e.body.tick <= bound).pop() || null; } // a newer message than the bound: walk back
      if (env) best = env;
      if (!best) return null; // nothing stored for this shard yet: a slot that never had state (the first map), no waiting
      if (best.body.tick >= bound) return best.body;
      if (Date.now() >= end) return best.body;
      await wait(g('test.loadRetryMs'));
    }
  }

  // ---- taking over a slot: load it from the recovery stream plus the inputs store (HB 6.1, "same path as takeover") ----
  async function pickUp(slot, n, lastGood) {
    const t0 = performance.now(), feed = feeds.get(slot) || openFeed(slot);
    await feed.ready;
    const bound = lastGood >= 0 ? Math.min(lastGood, n - 1) : n - 1;
    const prevShard = view.shardOf(view.versionAt(n - 1), slot);
    const msg = prevShard === null || prevShard === undefined ? null : await readRecovery(prevShard, bound);
    const sec = msg && msg.sections ? msg.sections[slot] : null;
    let bytes = 0;
    if (sec) {
      bytes += size(sec);
      const { hash, ...body } = sec; // the section header carries a hash of its body (HB 3.4); a mismatch is counted
      if (fnv1a(JSON.stringify(body)) !== hash) stats.hashMismatch++;
      if (typeof hooks.dropShipAtLoad === 'function') hooks.dropShipAtLoad(slot, sec);
    }
    const st = sec ? sim.fromSection(sec) : sim.newSlot(slot);
    feed.core = createChangeCore({ appliedMemoryTicks: g('changes.appliedMemoryTicks'), appliedState: sec && sec.changes && !hooks.ignoreLoadedChanges ? sec.changes : undefined });
    for (const env of feed.rawChanges) feed.core.ingest(env);
    feed.rawChanges = [];
    feed.oneoffApplied = new Map(sec && sec.oneoffs ? sec.oneoffs : []);
    for (const oid of feed.oneoffApplied.keys()) feed.oneoffs.delete(oid);
    const kv = await store();
    for (const ship of Object.keys(st.ships)) { // the latest input of every ship (the watch only tells later changes quickly enough on a new feed)
      const r = await kv.get(keyOf(slot, ship));
      if (r) intakeInput(feed, { key: r.key, value: r.value });
    }
    bytes += feed.bytes;
    owned.set(slot, { st, feed, shard: view.shardOf(view.versionAt(n), slot) });
    const ms = performance.now() - t0;
    if (sec) {
      stats.loads++; stats.handoffMs.push(ms);
      bus.publish(HANDOFF_SUBJECT, bus.envelope({ id: 'ho.' + id + '.' + slot + '.' + n, source, tick: n, slot, body: { worker: id, slot, tick: n, fromWorker: msg.worker, fromTick: msg.tick, bytes, sectionBytes: size(sec), ms } }));
      emit('picked-up', { slot, tick: n, bytes, ms });
    } else { stats.freshStarts++; emit('fresh', { slot, tick: n }); }
    return ms;
  }
  function giveUp(slot) {
    const o = owned.get(slot); if (!o) return;
    owned.delete(slot); stats.gaveUp++;
    track(closeFeed(o.feed, true)); emit('gave-up', { slot });
  }

  // ---- slices from every worker: hit claims for the next apply, and the ghost map ----
  function onSlice(env) {
    const b = env.body; if (!b || !Number.isInteger(b.tick)) return;
    if (Array.isArray(b.claims) && b.claims.length) { let l = claimsByTick.get(b.tick); if (!l) claimsByTick.set(b.tick, l = []); for (const c of b.claims) l.push(c); }
    for (const [slot, s] of Object.entries(b.slots || {})) ghosts.set(+slot, (s.ships || []).map(x => x.id));
  }

  // ---- one tick ----
  async function runTick(env) {
    const n = env.tick, V = env.body.mapVersion, lastGood = env.body.lastGoodTick, t0 = performance.now();
    lastTick = n;
    if (!V) return;
    let ver = await view.ensure(V);
    if (!ver) { stats.mapFallbacks++; ver = view.versionAt(n); }
    let expected = view.expectedToAck(view.latestVersion(), id) || view.expectedToAck(ver, id);
    if (!expected) { await view.refresh(); expected = view.expectedToAck(view.latestVersion(), id) || view.expectedToAck(ver, id); } // a spare: not asked to ack until a map makes it a carrier
    const want = new Set(view.slotsOwnedBy(ver, id));
    for (const slot of sorted(Array.from(owned.keys()))) { // give up what the tick's version no longer gives this worker (HB 6.1 "T, before apply")
      if (want.has(slot)) { owned.get(slot).shard = view.shardOf(ver, slot); continue; }
      if (typeof hooks.keepSlot === 'function' && hooks.keepSlot(slot, n)) continue;
      giveUp(slot);
    }
    if (!expected && !want.size && !owned.size) return; // a spare with nothing: no slice, no ack (HB 6.4)
    let loadMs = 0;
    const toLoad = sorted(Array.from(want)).filter(s => !owned.has(s));
    if (toLoad.length) { await Promise.all(toLoad.map(async s => { const ms = await pickUp(s, n, lastGood); if (ms > loadMs) loadMs = ms; })); }

    // APPLY (per slot, in slot order) and CALCULATE
    const prevClaims = claimsByTick.get(n - 1) || [], slotMs = {}, auditSlots = {}, claimsOut = [];
    for (const slot of sorted(Array.from(owned.keys()))) {
      if (typeof hooks.holdSlot === 'function' && hooks.holdSlot(slot, n) && want.has(slot)) { owned.get(slot).held = true; continue; }
      owned.get(slot).held = false;
      const ts = performance.now(), o = owned.get(slot), st = o.st, feed = o.feed, audit = { applied: [], oneoffs: [], inputs: {} };
      const mine = prevClaims.filter(c => c.slot === slot);
      const res = sim.applyClaims(st, mine); stats.claimsApplied += res.hit; stats.claimsMissed += res.missed; audit.claims = mine.length;
      for (const p of feed.core.takeDue(n)) {
        if (typeof hooks.dropChange === 'function' && hooks.dropChange(p)) continue;
        sim.applyChange(st, p); audit.applied.push(p.id); stats.packetsApplied++;
        if (typeof hooks.applyChangeTwice === 'function' && hooks.applyChangeTwice(p)) { sim.applyChange(st, p); audit.applied.push(p.id); }
      }
      for (const [oid, oenv] of Array.from(feed.oneoffs)) {
        feed.oneoffs.delete(oid); feed.oneoffApplied.set(oid, n);
        if (typeof hooks.dropOneoff === 'function' && hooks.dropOneoff(oid)) continue;
        sim.applyOneoff(st, oenv.ship); audit.oneoffs.push(oid); stats.oneoffsApplied++;
      }
      for (const [oid, at] of Array.from(feed.oneoffApplied)) if (at + g('inputs.oneoff.maxAgeTicks') < n) feed.oneoffApplied.delete(oid);
      for (const ship of Object.keys(st.ships)) {
        const inp = feed.inputs.get(ship);
        if (inp && !(typeof hooks.dropInput === 'function' && hooks.dropInput(ship, n)) && sim.applyInput(st, ship, inp)) stats.inputsApplied++;
        if (st.ships[ship].inputSeq) audit.inputs[ship] = st.ships[ship].inputSeq;
      }
      for (const c of sim.calculate(st, n, ghosts)) claimsOut.push(c);
      auditSlots[slot] = audit;
      slotMs[slot] = performance.now() - ts + g('test.stubCostPerShipMs') * Object.keys(st.ships).length;
    }
    for (const k of Array.from(claimsByTick.keys())) if (k < n - 1) claimsByTick.delete(k); // only the previous tick's claims are still needed

    // SWAP: slice (core NATS), recovery message per owned shard (JetStream), then the ack
    const slice = { worker: id, tick: n, mapVersion: ver, slots: {}, claims: claimsOut };
    const byShard = new Map();
    for (const [slot, o] of owned) {
      if (o.held) continue;
      slice.slots[slot] = { ships: Object.values(o.st.ships).map(s => ({ id: s.id, x: s.x, y: s.y, heading: s.heading, hull: s.hull })), projectiles: o.st.projectiles.length };
      const extra = { changes: o.feed.core.appliedState(), oneoffs: Array.from(o.feed.oneoffApplied) };
      const pad = typeof hooks.padBytes === 'function' ? hooks.padBytes(slot, n) : hooks.padBytes;
      if (pad) extra.pad = 'x'.repeat(pad);
      const sec = sim.sectionOf(o.st, extra); sec.hash = fnv1a(JSON.stringify(sec));
      if (!byShard.has(o.shard)) byShard.set(o.shard, {});
      byShard.get(o.shard)[slot] = sec;
    }
    slice.bytes = size(slice); slice.audit = { slots: auditSlots };
    stats.sliceBytes.push(slice.bytes);
    bus.publish(SLICE_SUBJECT + '.' + id, bus.envelope({ id: 'slice.' + id + '.' + n, source, tick: n, body: slice }));
    const stored = [];
    for (const [shard, sections] of byShard) {
      const renv = bus.envelope({ id: 'rec.' + shard + '.' + n, source, tick: n, body: { worker: id, tick: n, mapVersion: ver, shard, sections } });
      stats.recoveryBytes.push(size(renv.body));
      stored.push(bus.publishDurable(subjectFor('recovery', shard, settings), renv, { msgId: renv.id }));
    }
    const ts = performance.now();
    if (g('recovery.ackAfterStore')) await Promise.all(stored); else Promise.all(stored).catch(() => {});
    stats.ackAfterStoreMs.push(performance.now() - ts);
    if (expected) bus.publish(ackSubject('workers', id), bus.envelope({ id: 'ack.workers.' + id + '.' + n, source, tick: n, body: { ms: performance.now() - t0 } }));
    else stats.lateAckSkips++;
    stats.ticks++; stats.ticksMs.push(performance.now() - t0); stats.loadMsMax = Math.max(stats.loadMsMax || 0, loadMs);
    if (n % g('test.loadReportEveryTicks') === 0) {
      const total = Object.values(slotMs).reduce((a, b) => a + b, 0);
      bus.publish(LOAD_SUBJECT + '.' + id, bus.envelope({ id: 'ld.' + id + '.' + n, source, tick: n, body: { worker: id, total, slots: slotMs } }));
    }
  }
  function onTick(env) {
    if (stopped || !env.body || !Number.isInteger(env.body.tick)) return;
    chain = chain.then(() => runTick(env)).catch(e => { stats.errors++; console.error('virtual worker ' + id + ' tick ' + env.tick + ' error:', e); });
  }

  function beat() { bus.publish(WORKER_SUBJECT + '.' + id, bus.envelope({ id: 'hb.' + id + '.' + (++beatSeq), source, body: { id, host: 'harness', cores: 1, state: 'live' } })); }
  async function start() {
    await view.start();
    unsub.push(bus.subscribe(SLICE_SUBJECT + '.>', onSlice));
    unsub.push(bus.subscribe(TICK_SUBJECT, onTick));
    beat(); beatTimer = setInterval(beat, g('test.beatMs'));
    const v = view.latestVersion(); if (v > 0) await prebind(view.record(v));
  }
  async function stop() {
    if (stopped) return; stopped = true;
    if (beatTimer) clearInterval(beatTimer);
    while (unsub.length) { try { unsub.pop()(); } catch (_) {} }
    await chain.catch(() => {});
    await Promise.all(Array.from(pending)).catch(() => {});
    for (const feed of Array.from(feeds.values())) await closeFeed(feed, false);
    await view.stop();
  }
  const ready = async () => { await Promise.all(Array.from(feeds.values()).map(f => f.ready)); await Promise.all(Array.from(pending)).catch(() => {}); };
  const pct = (list, q) => { if (!list.length) return 0; const a = list.slice().sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(q * a.length))]; };
  function metrics() {
    return Object.assign({}, stats, { ticksMs: undefined, handoffMs: undefined, sliceBytes: undefined, recoveryBytes: undefined, ackAfterStoreMs: undefined,
      tickMsP50: pct(stats.ticksMs, 0.5), tickMsP99: pct(stats.ticksMs, g('test.tickPctTail')), tickMsMax: pct(stats.ticksMs, 1),
      handoffMsMax: pct(stats.handoffMs, 1), sliceBytesMax: pct(stats.sliceBytes, 1), recoveryBytesMax: pct(stats.recoveryBytes, 1),
      ackAfterStoreMsP50: pct(stats.ackAfterStoreMs, 0.5), ownedSlots: sorted(Array.from(owned.keys())), lastTick, map: view.counters() });
  }
  return { id, start, stop, ready, metrics, ownedSlots: () => sorted(Array.from(owned.keys())), view };
}

module.exports = { createVirtualWorker, SLICE_SUBJECT, HANDOFF_SUBJECT };
