// AMANN ASSAULT - build 80 (step 4A): the hand-off harness, the VIRTUAL WORKER.  [OURS - gap-fill] A TEST TOOL: never shipped, no game code.
//
// A worker built only from the step 3 spine (bus, streams, maps, change packets, inputs store, the real conductor and coordinator). It runs MassDrift's
// two-step tick over STUB ships (harness/stub-sim.js) and keeps the hand-off contract of HB 3.4, 4, 5.2 and 6.1:
//
//   tick start   combat.sync.tick { tick, mapVersion, lastGoodTick }  -> the worker simulates a slot only if THAT version gives it the slot (HB 3.3)
//   before apply give up a slot it no longer owns (drop the state, close its feeds); pick up a slot it now owns by loading the previous owner's
//                recovery section (combat_recovery, newest message at or before lastGoodTick and before this tick, HB 7.1) plus the inputs store
//   APPLY        in this order (HB 4.4, the brief): hits -> damage -> kills -> service change packets (each id once, at its applyAtTick) -> one-offs -> level inputs
//   CALCULATE    stub ships move by their latest input, fire stub projectiles (test.shotsPerSecond), a share of shots aimed at another slot (test.crossShardFireShare)
//   SWAP         publish the slice to combat.slice.<worker>; write the recovery message per owned shard (full state); ack the tick AFTER the recovery
//                message is stored when recovery.ackAfterStore is 1 (ARC-078), right after it is sent when 0
//
// Pre-bind (HB 6.1, T-2..T-1): when a map version names a slot this worker will own, it opens that slot's change-packet consumer, one-off consumer and
// inputs watch at once, so nothing is missed at the hand-off tick. Hits come from projectiles in the previous slices (PRC-017).
//
// BUILD 82 (step 4C) [OURS - gap-fill]: the defender applies hits across moves and kills.
//   * HITS: the shooter's slot publishes its projectiles, including their final tick. The owner of the target ship reads every
//     landing from the loaded section's tick through the preceding tick, once per shot and ship. Missing slices are recovered
//     from the same tick's recovery sections after test.sliceWaitMs. The section carries hitsApplied for a new owner.
//   * FENCE (HB 7.7, fence.js): a slice, a projectile or a recovery message of a worker the newest map lists as fenced, for a tick above its lastGoodTick, is ignored; so is a
//     slice slot its sender does not own under the tick's map version.
//   * FAULT POINTS: hooks.killPoint(point, tick, index) is asked at 'before-apply', 'mid-calculate' (after each slot), 'after-publish' (slice and recovery stored, no ack yet)
//     and 'after-ack'; true = this worker dies there (a crash: nothing is closed). pause()/resume() freeze and thaw the process (a zombie); hooks.slowMs(tick) adds delay.
//   * `harness.used` events report which slices this worker really used (hits applied, ghosts read), so the auditor measures USE, not what a worker says it did.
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
//   holdSlot(slot, tick, since) also gets the tick the worker picked the slot up (breaks check 5 when it holds a taken-over slot)
//   missMap(tick)               true = this worker does not get the tick's map version: it runs no part of the tick and does not ack (HB 3.3, 7.7 point 1)
//   lieSectionBytes(bytes)      the section size this worker REPORTS in its hand-off event (the bus still carries the real one)  (breaks the H3 cross-check of check 6)
//   skipHit(hit)                true = take a hit and do nothing with it                                  (breaks check 8)
//   applyHitTwice(hit)          true = apply a hit twice but report it once                               (breaks check 8)
//   ignoreFence                 true = use every slice and recovery message, fenced or not                      (breaks check 9)
'use strict';
const { performance } = require('node:perf_hooks');
const { createStubSim } = require('./stub-sim.js');
const { createMapView } = require('./map-view.js');
const { createFence } = require('./fence.js');
const { createChangeCore } = require('../spine/changes.js');
const { subjectFor } = require('../spine/streams.js');
const { streamFor } = require('../spine/route.js');
const { openInputsStore, keyOf } = require('../spine/inputs.js');
const { fnv1a } = require('../spine/hash.js');
const { TICK_SUBJECT, ackSubject } = require('../spine/conductor.js');
const { WORKER_SUBJECT, LOAD_SUBJECT } = require('../spine/coordinator.js');

const { KINDS, subjectOf, wildcard, splitSlice, joinShard } = require('../spine/slices.js');
const SLICE_SUBJECT = 'combat.slice', HANDOFF_SUBJECT = 'harness.handoff', USED_SUBJECT = 'harness.used', EVENT_SUBJECT = 'harness.worker';
const KILLED = Symbol('killed');
const wait = ms => new Promise(r => setTimeout(r, ms));
const size = x => Buffer.byteLength(typeof x === 'string' ? x : JSON.stringify(x));
const sorted = list => list.slice().sort((a, b) => a - b);

// [OURS - gap-fill] A lost part must not release the worker barrier. Bound
// incomplete joins by the same history window as recovery claims.
function readSlices(bus, handler, kinds = KINDS) {
  if (bus.setting('slices.layout') === 'worker') return bus.subscribe(SLICE_SUBJECT + '.>', handler);
  const pending = new Map(), keep = bus.setting('test.claimKeepTicks');
  let latest = -1;
  const stops = kinds.map(kind => bus.subscribe(wildcard(kind), (env, subject) => {
    const b = env.body;
    if (!b || b.tick !== env.tick || env.source !== 'worker#' + b.worker ||
        subject !== subjectOf(kind, b.shard) || !Array.isArray(b.items)) return;
    if (b.tick > latest) {
      latest = b.tick;
      for (const tick of pending.keys()) if (tick < latest - keep) pending.delete(tick);
    }
    if (b.tick < latest - keep) return;
    if (!pending.has(b.tick)) pending.set(b.tick, new Map());
    const workers = pending.get(b.tick);
    if (!workers.has(b.worker)) workers.set(b.worker, new Map());
    const groups = workers.get(b.worker);
    if (!Number.isSafeInteger(b.shardCount) || b.shardCount < 1) return;
    if (groups.size && (groups.version !== b.mapVersion || groups.expected !== b.shardCount)) return;
    groups.version = b.mapVersion;
    groups.expected = b.shardCount;
    if (!groups.has(b.shard)) groups.set(b.shard, {});
    const parts = groups.get(b.shard);
    if (parts[kind]) return;
    parts[kind] = b.items;
    groups.received = (groups.received || 0) + 1;
    if (kind === 'loc') parts.slots = b.slots;
    if (groups.size !== b.shardCount || groups.received !== kinds.length * b.shardCount) return;
    workers.delete(b.worker);
    const body = { worker:b.worker, tick:b.tick, mapVersion:b.mapVersion, slots:{}, shards:{}, audit:{slots:{}}, events:[], projectiles:[] };
    for (const [shard,p] of groups) {
      if (p.state) {
        const data = joinShard({ loc: p.loc || [], state:p.state, salvo:p.salvo || [] });
        Object.assign(body.slots, data.slots);
        Object.assign(body.audit.slots, data.audit.slots);
        Object.assign(body.shards, data.shards);
        body.events.push(...data.events);
        body.projectiles.push(...data.projectiles);
        body.bytes = data.bytes;
        body.ingest = data.ingest;
      } else {
        for (const slot of p.slots || []) body.slots[slot] = { ships:[] };
        for (const ship of p.loc) (body.slots[ship.slot] ||= { ships:[] }).ships.push({id:ship.id});
        body.shards[shard] = { ships:p.loc };
        body.projectiles.push(...(p.salvo || []));
      }
    }
    handler({ ...env, body });
  }));
  return () => { for (const stop of stops) stop(); pending.clear(); };
}

function createVirtualWorker(opts) {
  const bus = opts.bus, id = opts.id, hooks = opts.hooks || {}, inc = opts.incarnation || 1;
  if (!bus || !id) throw new Error('createVirtualWorker needs { bus, id }');
  const g = bus.setting, settings = { get: g }, sim = createStubSim(g);
  const source = 'worker#' + id;
  const view = createMapView({ bus, onShards: rec => { prebind(rec).catch(e => console.error('worker ' + id + ' pre-bind error:', e)); } });
  const tickVersions = new Map(); // tick -> the map version its tick-start message named
  const fence = createFence(view, t => tickVersions.get(t) || 0, () => !!hooks.ignoreFence);
  const owned = new Map();       // slot -> { st (stub state), feed, shard, since, hitFrom, hitsApplied }
  const feeds = new Map();       // slot -> feed (opened before the slot is owned: pre-bind)
  const sliceStore = new Map();  // tick -> Map(worker -> { projectiles, slots: { slot: [ship ids] } }) every slice heard, judged only when used
  const recProjectiles = new Map();   // 'worker/tick' -> projectiles read from that worker's recovery messages (a slice that did not arrive)
  const ghosts = new Map();      // slot -> ship ids, from the latest accepted slices (read only; HB 3.2)
  const usedNew = new Map();     // 'worker@tick' -> what was taken from it since the last report
  const stats = { ticks: 0, ticksMs: [], handoffMs: [], loads: 0, freshStarts: 0, gaveUp: 0, hitsApplied: 0, hitsMissed: 0, hashMismatch: 0, errors: 0,
    sliceBytes: [], recoveryBytes: [], lateAckSkips: 0, mapFallbacks: 0, packetsApplied: 0, inputsApplied: 0, oneoffsApplied: 0, ackAfterStoreMs: [],
    hitsFromRecovery: 0, sliceWaits: 0, sliceWaitTimeouts: 0, fencedOut: 0, scanLoads: 0 };
  let feedSeq = 0, beatSeq = 0, beatTimer = null, chain = Promise.resolve(), stopped = false, dead = false, inputsKv = null, jsm = null, lastTick = -1;
  let state = opts.startState || 'live', heard = 0, gate = null, release = null;
  const unsub = [], pending = new Set();

  const track = p => { pending.add(p); p.then(() => pending.delete(p), () => pending.delete(p)); return p; };
  async function store() { return inputsKv || (inputsKv = await openInputsStore(bus)); }
  async function manager() { return jsm || (jsm = await bus.nc.jetstreamManager()); }
  const emit = (type, data) => { if (typeof opts.onEvent === 'function') { try { opts.onEvent(type, data || {}); } catch (_) {} } };
  const mark = (w, t, what, k) => { const key = w + '@' + t; let u = usedNew.get(key); if (!u) usedNew.set(key, u = { worker: w, tick: t, hits: 0, ghosts: 0 }); u[what] += k || 1; };

  // ---- feeds: change packets, one-offs and inputs of one slot (HB 4.2, 4.4) ----
  function intakeInput(feed, rec) {
    const ship = rec.key.slice(String(feed.slot).length + 1), cur = feed.inputs.get(ship);
    if (!cur || rec.value.seq > cur.seq) { feed.inputs.set(ship, rec.value); feed.bytes += size(rec.value); }
  }
  function openFeed(slot) {
    const feed = { slot, n: ++feedSeq, rawChanges: [], core: null, oneoffs: new Map(), oneoffApplied: new Map(), inputs: new Map(), bytes: 0, consumers: [], stops: [], dead: false, ready: null };
    feeds.set(slot, feed);
    feed.ready = track((async () => {
      const tag = id + 'i' + inc + '_' + slot + '_' + feed.n;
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
    if (stopped || dead) return;
    const v = await view.ensure(rec.version); if (!v) return;
    for (const slot of view.slotsOwnedBy(v, id)) if (!owned.has(slot) && !feeds.has(slot)) openFeed(slot);
  }

  // ---- reading the recovery stream (HB 4.1, 5.2) ----
  const recValid = body => !fence.fencedOut(body.worker, body.tick); // a message of a fenced worker above its lastGoodTick is not read (HB 7.7)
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
  async function readRecovery(shard, bound) { // newest valid message with tick <= bound; waits (test.loadWaitMs) for the message of `bound` itself
    const m = await manager(), stream = bus.streamName(streamFor('recovery', shard, settings).name), subject = bus.qualify(subjectFor('recovery', shard, settings));
    const end = Date.now() + g('test.loadWaitMs');
    let best = null;
    for (;;) {
      let env = null;
      try { env = JSON.parse((await m.streams.getMessage(stream, { last_by_subj: subject })).string()); } catch (_) { env = null; }
      if (env && (env.body.tick > bound || !recValid(env.body))) { const all = await recoveryMessages(shard); if (env && !recValid(env.body)) stats.fencedOut++; env = all.filter(e => e.body.tick <= bound && recValid(e.body)).pop() || null; } // newer than the bound, or fenced: walk back
      if (env) best = env;
      if (!best) return null; // nothing stored for this shard yet: a slot that never had state (the first map), no waiting
      if (best.body.tick >= bound) return best.body;
      if (fence.fencedOut(best.body.worker, best.body.tick + 1)) return best.body; // its writer is fenced at or below this tick: no newer message will ever come (an orphan placed later)
      if (Date.now() >= end) return best.body;
      await wait(g('test.loadRetryMs'));
    }
  }
  // The section of a slot to load: the primary shard's newest valid message at or before `bound`; when that message holds no section for the slot (its new owner died
  // before it ever wrote one, HB 7.1) the newest valid section of the slot in ANY shard's kept messages [OURS - gap-fill: the maps keep prevShard for this].
  async function findSection(slot, bound, primary) {
    const msg = primary === null || primary === undefined ? null : await readRecovery(primary, bound);
    if (msg && msg.sections && msg.sections[slot]) return { msg, sec: msg.sections[slot] };
    if (!msg) return { msg: null, sec: null };
    stats.scanLoads++;
    let best = null;
    for (let shard = 0; shard < g('shards.count'); shard++) {
      for (const e of await recoveryMessages(shard)) {
        if (e.body.tick > bound || !recValid(e.body) || !e.body.sections || !e.body.sections[slot]) continue;
        if (!best || e.body.tick > best.msg.tick) best = { msg: e.body, sec: e.body.sections[slot] };
      }
    }
    return best || { msg, sec: null };
  }

  // ---- taking over a slot: load it from the recovery stream plus the inputs store (HB 6.1, "same path as takeover") ----
  async function pickUp(slot, n, lastGood) {
    const t0 = performance.now(), feed = feeds.get(slot) || openFeed(slot);
    await feed.ready;
    const bound = lastGood >= 0 ? Math.min(lastGood, n - 1) : n - 1;
    const prevShard = view.shardOf(view.versionAt(n - 1), slot);
    const found = await findSection(slot, bound, prevShard), msg = found.msg, sec = found.sec;
    let bytes = 0;
    const secBytes = sec ? size(sec) : 0; // measured as it stands in the stream, before any test hook changes it
    if (sec) {
      bytes += secBytes;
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
    // HB 5.2 "Resume": hits of every tick from the loaded section's tick up to n-1 are still owed to this slot; ids it already applied are skipped
    const hitFrom = sec ? Math.min(sec.tick, n - 1) : n - 1;
    owned.set(slot, { st, feed, shard: view.shardOf(view.versionAt(n), slot), since: n, hitFrom, hitsApplied: new Map(sec && sec.hitsApplied ? sec.hitsApplied : []) });
    const ms = performance.now() - t0;
    if (sec) {
      stats.loads++; stats.handoffMs.push(ms);
      bus.publish(HANDOFF_SUBJECT, bus.envelope({ id: 'ho.' + id + '.' + slot + '.' + n, source, tick: n, slot, body: { worker: id, slot, tick: n, bytes, sectionBytes: typeof hooks.lieSectionBytes === 'function' ? hooks.lieSectionBytes(secBytes) : secBytes, ms, fromWorker: msg.worker, fromTick: msg.tick } }));
      emit('picked-up', { slot, tick: n, bytes, ms });
    } else { stats.freshStarts++; emit('fresh', { slot, tick: n }); }
    return ms;
  }
  function giveUp(slot) {
    const o = owned.get(slot); if (!o) return;
    owned.delete(slot); stats.gaveUp++;
    track(closeFeed(o.feed, true)); emit('gave-up', { slot });
  }

  // ---- slices from every worker: stored raw, judged when they are used (fence.js) ----
  function onSlice(env) {
    const b = env.body; if (!b || !Number.isInteger(b.tick)) return;
    let m = sliceStore.get(b.tick); if (!m) sliceStore.set(b.tick, m = new Map());
    const slots = {}; for (const [slot, s] of Object.entries(b.slots || {})) slots[slot] = (s.ships || []).map(x => x.id);
    const from = new Map();
    for (const [slot, ships] of Object.entries(slots)) for (const ship of ships) from.set(ship, +slot);
    m.set(b.worker, { projectiles: (b.projectiles || []).map(q => ({ q, slot: q.slot ?? from.get(q.shooter) })), slots });
  }
  // which workers should have published a slice for tick t: the owners of shards under that tick's map version, minus fenced-out ones
  function publishersOf(t) {
    const v = tickVersions.get(t); const rec = v ? view.record(v) : null; if (!rec) return [];
    const out = new Set(); for (const s of Object.values(rec.shards || {})) if (!s.orphaned && s.owner && !fence.fencedOut(s.owner, t)) out.add(s.owner);
    return Array.from(out);
  }
  async function awaitSlices(t) { // the swap barrier: wait (test.sliceWaitMs) until every worker that should have published tick t has
    const want = publishersOf(t); if (!want.length) return;
    const have = () => want.filter(w => !(sliceStore.get(t) && sliceStore.get(t).has(w)));
    let missing = have(); if (!missing.length) return;
    stats.sliceWaits++;
    const end = Date.now() + g('test.sliceWaitMs');
    while (missing.length && Date.now() < end) { await wait(g('test.loadRetryMs')); missing = have(); }
    if (missing.length) stats.sliceWaitTimeouts++;
  }
  async function projectilesFromRecovery(t, w) {
    const key = w + '/' + t; if (recProjectiles.has(key)) return recProjectiles.get(key);
    const v = tickVersions.get(t), rec = v ? view.record(v) : null, out = [];
    if (rec) for (const [sid, s] of Object.entries(rec.shards || {})) {
      if (s.orphaned || s.owner !== w) continue;
      for (const e of await recoveryMessages(+sid)) {
        if (e.body.tick !== t || e.body.worker !== w || !recValid(e.body)) continue;
        for (const sec of Object.values(e.body.sections || {})) for (const q of sec.projectiles || []) out.push({ q, slot: sec.slot });
      }
    }
    recProjectiles.set(key, out); return out;
  }
  async function windowHits(from, to) {
    const out = new Map();
    for (let t = from; t <= to; t++) {
      const have = sliceStore.get(t) || new Map();
      function inspect(w, list, recovered) {
        if (fence.fencedOut(w, t)) { stats.fencedOut++; return; }
        for (const { q, slot } of list) {
          if (q.landsAt !== t || !q.target || slot === undefined || !fence.ownerOk(slot, t, w)) continue;
          const defender = owned.get(q.target.slot), ship = q.target.ship;
          if (!defender || !defender.st.ships[ship] || t < defender.hitFrom) continue;
          const key = q.id + '/' + ship;
          if (defender.hitsApplied.has(key)) continue;
          let hits = out.get(q.target.slot);
          if (!hits) out.set(q.target.slot, hits = new Map());
          if (hits.has(key)) continue;
          hits.set(key, { shot: q.id, ship, tick: t }); mark(w, t, 'hits');
          if (recovered) stats.hitsFromRecovery++;
        }
      }
      for (const [w, sl] of have) inspect(w, sl.projectiles, false);
      for (const w of publishersOf(t)) if (!have.has(w)) inspect(w, await projectilesFromRecovery(t, w), true);
    }
    return out;
  }
  function takeGhosts(t) { // the ships every accepted slice of tick t lists, by slot
    const have = sliceStore.get(t); if (!have) return;
    for (const [w, sl] of have) {
      if (fence.fencedOut(w, t)) { stats.fencedOut++; continue; }
      for (const [slot, ids] of Object.entries(sl.slots)) if (fence.ownerOk(+slot, t, w)) { ghosts.set(+slot, ids); mark(w, t, 'ghosts'); }
    }
  }
  function reportUsed(n) {
    if (!usedNew.size) return;
    const list = Array.from(usedNew.values()); usedNew.clear();
    bus.publish(USED_SUBJECT, bus.envelope({ id: 'used.' + id + 'i' + inc + '.' + n, source, tick: n, body: { by: id, at: n, used: list } }));
  }

  // ---- crash and pause points (the fault injector, fault-injector.js) ----
  function die(point, n) {
    if (dead) return; dead = true;
    if (beatTimer) clearInterval(beatTimer); beatTimer = null;
    while (unsub.length) { try { unsub.pop()(); } catch (_) {} }
    view.stop().catch(() => {});
    if (release) { release(); gate = null; release = null; }
    emit('killed', { point, tick: n });
    bus.publish(EVENT_SUBJECT, bus.envelope({ id: 'killed.' + id + 'i' + inc, source, tick: n, body: { worker: id, incarnation: inc, point, tick: n } }));
  }
  function at(point, n, index) { if (typeof hooks.killPoint === 'function' && hooks.killPoint(point, n, index, id)) { die(point, n); throw KILLED; } }

  // ---- one tick ----
  async function runTick(env) {
    if (gate) await gate;
    if (dead || stopped) return;
    const n = env.tick, V = env.body.mapVersion, lastGood = env.body.lastGoodTick, t0 = performance.now();
    tickVersions.set(n, V); for (const k of Array.from(tickVersions.keys())) if (k < n - g('test.claimKeepTicks')) tickVersions.delete(k);
    lastTick = n; heard++;
    if (state === 'warming' && heard > g('test.warmTicks')) { state = 'live'; beat(); }
    if (!V) return;
    let ver = typeof hooks.missMap === 'function' && hooks.missMap(n) ? 0 : await view.ensure(V); // hooks.missMap: the worker fails to get map version V this tick (test)
    if (!ver) { stats.mapFallbacks++; return; } // HB 3.3 / 7.7: a worker holds map version V before it applies anything; without it this tick is not run and not acked (the conductor's dead rule applies)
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
    at('before-apply', n);
    if (typeof hooks.slowMs === 'function') { const ms = hooks.slowMs(n); if (ms > 0) await wait(ms); }

    // the swap barrier for the previous tick, then the hits owed to the slots owned now (HB 5.2 "Resume")
    await awaitSlices(n - 1);
    const owedFrom = owned.size ? Math.min(...Array.from(owned.values()).map(o => o.hitFrom)) : n - 1;
    const hits = await windowHits(Math.max(0, owedFrom), n - 1);
    takeGhosts(n - 1);

    // APPLY (per slot, in slot order) and CALCULATE
    const slotMs = {}, auditSlots = {}, events = [];
    let index = 0;
    for (const slot of sorted(Array.from(owned.keys()))) {
      if (typeof hooks.holdSlot === 'function' && hooks.holdSlot(slot, n, owned.get(slot).since) && want.has(slot)) { owned.get(slot).held = true; continue; }
      owned.get(slot).held = false;
      const ts = performance.now(), o = owned.get(slot), st = o.st, feed = o.feed, audit = { applied: [], oneoffs: [], inputs: {}, hitIds: [] };
      const mine = [];
      for (const [key, hit] of hits.get(slot) || []) {
        if (hooks.skipHit && hooks.skipHit(hit)) continue;
        mine.push(hit);
        o.hitsApplied.set(key, hit.tick); audit.hitIds.push(key);
        if (hooks.applyHitTwice && hooks.applyHitTwice(hit)) mine.push(hit); // applied twice, reported once
      }
      const res = sim.applyHits(st, mine); stats.hitsApplied += res.hit; stats.hitsMissed += res.missed;
      o.hitFrom = n;
      for (const [cid, ct] of Array.from(o.hitsApplied)) if (ct < n - g('test.claimKeepTicks')) o.hitsApplied.delete(cid);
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
      for (const [oid, at2] of Array.from(feed.oneoffApplied)) if (at2 + g('inputs.oneoff.maxAgeTicks') < n) feed.oneoffApplied.delete(oid);
      for (const ship of Object.keys(st.ships)) {
        const inp = feed.inputs.get(ship);
        if (inp && !(typeof hooks.dropInput === 'function' && hooks.dropInput(ship, n)) && sim.applyInput(st, ship, inp)) stats.inputsApplied++;
        if (st.ships[ship].inputSeq) audit.inputs[ship] = st.ships[ship].inputSeq;
      }
      if (hooks.applied) hooks.applied(audit, n, id); // [OURS - gap-fill] test-only input timing at APPLY
      sim.calculate(st, n, ghosts);
      for (const e of sim.takeEvents(st, n)) events.push(Object.assign({ worker: id }, e));
      auditSlots[slot] = audit;
      slotMs[slot] = performance.now() - ts + g('test.stubCostPerShipMs') * Object.keys(st.ships).length;
      at('mid-calculate', n, index++);
    }
    for (const k of Array.from(sliceStore.keys())) if (k < n - g('test.claimKeepTicks')) sliceStore.delete(k);
    for (const k of Array.from(recProjectiles.keys())) if (+k.slice(k.indexOf('/') + 1) < n - g('test.claimKeepTicks')) recProjectiles.delete(k);

    // SWAP: slice (core NATS), recovery message per owned shard (JetStream), then the ack
    const slice = { worker: id, tick: n, mapVersion: ver, slots: {}, shards: {}, projectiles: [], events };
    const byShard = new Map(), shots = [];
    for (const [slot, o] of owned) {
      if (o.held) continue;
      slice.slots[slot] = { ships: Object.values(o.st.ships).map(s => ({ id: s.id, player: s.player, dmg: s.dmgTaken, man: s.maneuvers, pk: s.pk, seq: s.inputSeq })), projectiles: o.st.projectiles.length };
      // [OURS - gap-fill] Gateway copies consume the same slice grouped by shard.
      if (!slice.shards[o.shard]) slice.shards[o.shard] = { ships: [] };
      for (const { id, player, x, y, heading, hull, ammo, deaths } of Object.values(o.st.ships))
        slice.shards[o.shard].ships.push({ id, player, slot, x, y, heading, hull, ammo, deaths });
      for (const { id, shooter, target, ttl, landsAt } of o.st.projectiles) {
        const shot = { id, shooter, target, ttl, landsAt };
        slice.projectiles.push(shot);
        shots.push({ ...shot, slot });
      }
      const extra = { changes: o.feed.core.appliedState(), oneoffs: Array.from(o.feed.oneoffApplied), hitsApplied: Array.from(o.hitsApplied) };
      const pad = typeof hooks.padBytes === 'function' ? hooks.padBytes(slot, n) : hooks.padBytes;
      if (pad) extra.pad = 'x'.repeat(pad);
      const sec = sim.sectionOf(o.st, extra); sec.hash = fnv1a(JSON.stringify(sec));
      // Keep the terminal snapshot in recovery for a missing slice, but retire it from live flight now.
      o.st.projectiles = o.st.projectiles.filter(q => q.ttl > 0);
      if (!byShard.has(o.shard)) byShard.set(o.shard, {});
      byShard.get(o.shard)[slot] = sec;
    }
    slice.bytes = size(slice); slice.audit = { slots: auditSlots };
    stats.sliceBytes.push(slice.bytes);
    const layout = g('slices.layout');
    if (layout !== 'shard') bus.publish(SLICE_SUBJECT + '.' + id, bus.envelope({ id: 'slice.' + id + '.' + n, source, tick: n, body: slice }));
    if (layout !== 'worker') {
      const parts = splitSlice({ ...slice, projectiles: shots }, slot => view.shardOf(ver, slot));
      const shardKeys = Object.keys(parts.loc);
      for (const key of shardKeys) {
        const shard = Number(key);
        for (const kind of KINDS) {
          const items = parts[kind][key];
          bus.publish(subjectOf(kind, shard), bus.envelope({ id: kind + '.' + shard + '.' + n + '.' + id,
            source, tick: n, body: { worker: id, tick: n, mapVersion: ver, shard, items,
              shardCount: shardKeys.length, slots: kind === 'loc' ? Object.keys(parts.state[key][0].slots).map(Number) : undefined } }));
        }
      }
    }
    const stored = [];
    for (const [shard, sections] of byShard) {
      const renv = bus.envelope({ id: 'rec.' + shard + '.' + n, source, tick: n, body: { worker: id, tick: n, mapVersion: ver, shard, sections } });
      stats.recoveryBytes.push(size(renv.body));
      stored.push(bus.publishDurable(subjectFor('recovery', shard, settings), renv, { msgId: renv.id }));
    }
    const ts = performance.now();
    if (g('recovery.ackAfterStore')) await Promise.all(stored); else Promise.all(stored).catch(() => {});
    stats.ackAfterStoreMs.push(performance.now() - ts);
    at('after-publish', n);
    if (expected) bus.publish(ackSubject('workers', id), bus.envelope({ id: 'ack.workers.' + id + '.' + n, source, tick: n, body: { ms: performance.now() - t0 } }));
    else stats.lateAckSkips++;
    stats.ticks++; stats.ticksMs.push(performance.now() - t0); stats.loadMsMax = Math.max(stats.loadMsMax || 0, loadMs);
    reportUsed(n);
    if (n % g('test.loadReportEveryTicks') === 0) {
      const total = Object.values(slotMs).reduce((a, b) => a + b, 0);
      bus.publish(LOAD_SUBJECT + '.' + id, bus.envelope({ id: 'ld.' + id + '.' + n, source, tick: n, body: { worker: id, total, slots: slotMs } }));
    }
    at('after-ack', n);
  }
  function onTick(env) {
    if (stopped || dead || !env.body || !Number.isInteger(env.body.tick)) return;
    chain = chain.then(() => runTick(env)).catch(e => { if (e === KILLED) return; stats.errors++; console.error('virtual worker ' + id + ' tick ' + env.tick + ' error:', e); });
  }

  function beat() { if (dead || gate) return; bus.publish(WORKER_SUBJECT + '.' + id, bus.envelope({ id: 'hb.' + id + 'i' + inc + '.' + (++beatSeq), source, body: { id, host: 'harness', cores: 1, state } })); }
  async function start() {
    await view.start();
    unsub.push(readSlices(bus, onSlice, ['loc', 'salvo']));
    unsub.push(bus.subscribe(TICK_SUBJECT, onTick));
    beat(); beatTimer = setInterval(beat, g('test.beatMs'));
    const v = view.latestVersion(); if (v > 0) await prebind(view.record(v));
  }
  async function stop() {
    if (stopped) return; stopped = true;
    if (beatTimer) clearInterval(beatTimer);
    while (unsub.length) { try { unsub.pop()(); } catch (_) {} }
    if (release) { release(); gate = null; release = null; }
    await chain.catch(() => {});
    await Promise.all(Array.from(pending)).catch(() => {});
    for (const feed of Array.from(feeds.values())) await closeFeed(feed, false);
    await view.stop();
  }
  // TESTS and the fault injector: a frozen process (a zombie in the making). It stops beating and processing ticks; the tick messages queue up and are run, late, on resume().
  function pause() { if (gate || dead) return; gate = new Promise(res => { release = res; }); emit('paused', { tick: lastTick }); }
  function resume() { if (!gate) return; const r = release; gate = null; release = null; r(); emit('resumed', { tick: lastTick }); }
  const ready = async () => { await Promise.all(Array.from(feeds.values()).map(f => f.ready)); await Promise.all(Array.from(pending)).catch(() => {}); };
  const pct = (list, q) => { if (!list.length) return 0; const a = list.slice().sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(q * a.length))]; };
  function metrics() {
    return Object.assign({}, stats, { ticksMs: undefined, handoffMs: undefined, sliceBytes: undefined, recoveryBytes: undefined, ackAfterStoreMs: undefined,
      tickMsP50: pct(stats.ticksMs, 0.5), tickMsP99: pct(stats.ticksMs, g('test.tickPctTail')), tickMsMax: pct(stats.ticksMs, 1),
      handoffMsMax: pct(stats.handoffMs, 1), sliceBytesMax: pct(stats.sliceBytes, 1), recoveryBytesMax: pct(stats.recoveryBytes, 1),
      ackAfterStoreMsP50: pct(stats.ackAfterStoreMs, 0.5), ownedSlots: sorted(Array.from(owned.keys())), lastTick, map: view.counters(), dead, incarnation: inc });
  }
  return { id, incarnation: inc, start, stop, pause, resume, ready, metrics, ownedSlots: () => sorted(Array.from(owned.keys())), isDead: () => dead, view };
}

module.exports = { createVirtualWorker, readSlices, SLICE_SUBJECT, HANDOFF_SUBJECT, USED_SUBJECT, EVENT_SUBJECT };
