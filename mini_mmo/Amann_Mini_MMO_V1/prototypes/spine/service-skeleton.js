// AMANN ASSAULT - build 79 (step 3F), part 1: the SERVICE SKELETON every service type uses.  Fresh code next to the old game; nothing starts it yet.
// Sources: WO 13n.2, HB 5.4 and 5.5, BO step 3 item 8, register ARC-048. Everything not in MassDrift is [OURS - gap-fill].
//
// Three pieces, all in this file, none of them in the conductor, the coordinator or a worker (CR-8):
//   createServiceCopy(...)    one COPY of a service type.  A queue type pulls from ONE durable consumer shared by every copy of the type
//                             (MD: validators, NATS 11:06); a GATED type (visibility, collision: setting tick.gatedRoles) has no queue and holds
//                             FIXED partitions by lease (HB 5.4). Either way the copy publishes a health report on service.health.<type>.<copy>
//                             after each conductor tick it hears, and the coordinator heartbeat coord.service.<type>.<copy>.
//   createServiceMonitor(...) judges the reports (the "health watcher" part for services): missed-tick classes, the silent flag on
//                             coord.flag.service.<copy>, requests for another copy on coord.request.service.<type>, cascade limits, and the
//                             Services-table row health.service.<type>. It only publishes flags and requests; it never starts or stops anything.
//   missedTicks / classifyMissed / partitionOf   pure helpers (unit-tested).
//
// MISSED TICK  [OURS - gap-fill; the docs say "miss 1 tick" for services that never ack a tick and leave the meaning open; OWNER DECISION]
//   A service copy does not ack ticks (only gated pods do, and the conductor waits only for those). So each copy sends ONE HEARTBEAT PER TICK:
//   after it hears combat.sync.tick N it publishes a report stamped with tick N. When the monitor hears tick N, every copy is owed reports up to
//   tick N-1 (a report for N itself is not yet due). A copy whose LAST report was for tick N-1-k has MISSED k TICKS:
//        missed = max(0, N - 1 - lastReportTick - (reportEveryTicks - 1)).
//   (service.reportEveryTicks defaults to 1 = every tick; a larger number allows the ticks between two reports.) The count follows the conductor's
//   tick number, so a world that slows (ARC-076) slows every copy's clock too, and nobody looks late for the world's sake.
//
// TWO CLOCKS: the 2-tick hand-out is the ACK-WAIT clock (the queue's redelivery timer, which a working copy keeps resetting with in-progress acks);
//   the health report is a separate clock (the missed-tick count the monitor keeps). One decides who holds an item, the other who gets flagged.
//
// THE RULES (WO 13n.2, all thresholds are settings, CR-14):
//   missed < service.missTicksHold            ok
//   missed >= service.missTicksHold (1)       HOLD: the copy keeps the work it holds; nothing moves.
//   missed >= service.missTicksHandOut (2)    HAND OUT: its held work goes to the other copies of the type. HOW: the shared consumer's ack wait is
//        missTicksHandOut x tick.ms, so JetStream itself gives what a silent copy holds to another copy (consumer redelivery, as MassDrift's
//        validators). The monitor does not move anything; it records the class. While a copy handles an item it sends an in-progress ack every
//        service.workingShare of that time (until service.itemTimeoutMs), so a slow but healthy copy KEEPS its item and a silent one loses it after
//        2 ticks. A copy pulls ONE item per free slot (service.concurrency, default 1) and nothing waits in a local buffer. Still at-least-once: a
//        handler must be safe to repeat (every spine service already is).
//   missed >= service.silentRestartTicks (40) SILENT: flagged on coord.flag.service.<copy>; build 77's coordinator stops that copy and starts a
//        replacement (rate limited there). Held back by the cascade limits below.
//   load limit: queue depth (the most any copy reports), mean share of tick.ms spent working, mean CPU share (only if copies report one) at or above
//        service.loadLimit.* for service.loadSustainTicks ticks in a row -> a request for another copy on coord.request.service.<type>.
//   CASCADE LIMITS: cascade.maxNewCopiesPerWindow per type per cascade.windowMs; cascade.coolDownTicks between two requests of a type; at most
//        cascade.maxRestartShare of a type flagged at once (one is always allowed); copies.globalCap over all types (and placement.maxCopies per
//        type, or the partition count for a gated type); and BACK-OFF: when cascade.backoffShare of a type's copies are late together (and the type
//        has cascade.backoffMinCopies copies) that is load, so no copy is flagged and another copy is requested instead. The back-off holds flags
//        back for at most cascade.coolDownTicks, so a type whose copies are all really dead is still restarted afterwards.
//
// GATED TYPES (HB 5.4): the type's work is split into FIXED partitions (visibility.partitions, collision.partitions). A partition is a key-value record
//   <type>.<k> { holder, tick, epoch } in bucket service.leaseBucket. A copy renews its records every report tick; a record not renewed for
//   service.missTicksHandOut ticks (same missed-tick count) is taken over by another copy with compare-and-set and a higher epoch (the fence for the
//   partition's output). Copies share the partitions evenly (ceil(P / live copies) each; a copy with more than its share gives up
//   service.lease.maxMovesPerTick per tick, so a newly started copy gets work). The NUMBER and the key-to-partition rule (FNV hash modulo P) never change:
//   load never re-splits a partition, it only asks for another copy, and never beyond one copy per partition.
//   The conductor waits per gated member, not per partition; it is not changed.
//
// Subjects (unqualified; the bus adds the spine prefix):
//   service.health.<type>.<copy>   copy -> monitor, health watcher   { service, copyId, host, state, gated, tick, items, errors, redelivered, held,
//                                  queueDepth, itemMs, tickShare, cpuShare, partitions? }  state live | stopping | stopped (stopping: a clean stop is under way, the monitor holds judgement; stopped: it is gone)
//   coord.service.<type>.<copy>    copy -> coordinator (build 77)    { service, copyId, host, state: starting | live | stopped }
//   coord.flag.service.<copy>      monitor -> coordinator (build 77)  { service, copyId, reason, missed, tick }
//   coord.request.service.<type>   monitor -> coordinator             { service, want, reason, reasons, tick, metrics }   a REQUEST; the coordinator of build 77
//                                  does not read it yet (OWNER DECISION: it needs a small subscriber, or the launcher reads it)
//   health.service.<type>          monitor -> Services table          one row per type
//   combat.sync.tick               listened to only (the conductor's tick); never published here
'use strict';
const { fnv1a } = require('./hash.js');

const TICK_SUBJECT = 'combat.sync.tick';
const HEALTH_BASE = 'service.health', SERVICE_SUBJECT = 'coord.service', FLAG_BASE = 'coord.flag.service', REQUEST_BASE = 'coord.request.service', SUMMARY_BASE = 'health.service';
const ID_RE = /^[A-Za-z0-9_-]+$/;
const CLASSES = ['ok', 'hold', 'handout', 'silent'];
const fail = (code, message) => { const e = new Error(message); e.code = code; return e; };
const clock = () => performance.now();
const list = text => String(text).split(',').map(s => s.trim()).filter(Boolean);
const mean = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;

// ---- pure helpers -----------------------------------------------------------------------------------------------------------

// Ticks a copy has missed when tick `current` is heard and its last report was for tick `last` (see the definition above).
function missedTicks(current, last, every) {
  if (!Number.isInteger(current) || !Number.isInteger(last) || last < 0) return 0;
  return Math.max(0, current - 1 - last - ((every === undefined ? 1 : every) - 1));
}
// limits = { hold, handOut, silent } (service.missTicksHold, .missTicksHandOut, .silentRestartTicks) -> 'ok' | 'hold' | 'handout' | 'silent'
function classifyMissed(missed, limits) {
  if (missed >= limits.silent) return 'silent';
  if (missed >= limits.handOut) return 'handout';
  if (missed >= limits.hold && limits.hold > 0) return 'hold';
  return 'ok';
}
const limitsOf = get => ({ hold: get('service.missTicksHold'), handOut: get('service.missTicksHandOut'), silent: get('service.silentRestartTicks') });
// A type is gated when tick.gatedRoles names it (the role `workers` is the worker, not a service type).
function isGated(type, get) { return type !== 'workers' && list(get('tick.gatedRoles')).includes(type); }
// The fixed rule from a key (a ship, a slot, a region) to its partition. FNV hash modulo P; whole numbers by modulo. Never depends on load.
function partitionOf(key, count) {
  if (!(count > 1)) return 0;
  return (typeof key === 'number' && Number.isInteger(key) ? Math.abs(key) : fnv1a(String(key))) % count;
}
const partitionCount = (type, get) => get(type + '.partitions');

// ---- partition leases (gated types) ------------------------------------------------------------------------------------------
// o = { bus, get, type, copyId, partitions, onChange(list) }.  open() then round(tick) once per report tick; close(graceful).
function createPartitionLeases(o) {
  const { bus, get, type, copyId } = o, count = o.partitions;
  const every = get('service.reportEveryTicks'), handOut = get('service.missTicksHandOut');
  const cache = new Map();            // partition -> { revision, rec }
  const presence = new Map();         // copy id -> tick of its last presence record
  const mine = new Set();
  let kv = null, stopWatch = null, closed = false, lastTick = -1;
  const keyOf = k => type + '.' + k, presKey = id => type + '.copy.' + id;
  const m = { claims: 0, takeovers: 0, releases: 0, lost: 0, rounds: 0 };
  const notify = () => { if (typeof o.onChange === 'function') { try { o.onChange(list2()); } catch (_) {} } };
  const list2 = () => Array.from(mine).sort((a, b) => a - b).map(k => ({ partition: k, epoch: cache.get(k) ? cache.get(k).rec.epoch : 0 }));
  const expired = (rec, tick) => missedTicks(tick, rec.tick, every) >= handOut;

  function onRecord(r) {
    const rest = r.key.slice(type.length + 1);
    if (rest.startsWith('copy.')) { const id = rest.slice('copy.'.length); if (r.operation === 'PUT' && r.value) presence.set(id, r.value.tick); else presence.delete(id); return; }
    const k = Number(rest); if (!Number.isInteger(k) || k < 0 || k >= count) return;
    if (r.operation !== 'PUT' || !r.value) { cache.delete(k); if (mine.delete(k)) { m.lost++; notify(); } return; }
    const have = cache.get(k);
    if (have && r.revision <= have.revision) return;        // a lagging watch must never take the cache back to an older revision (S2)
    cache.set(k, { revision: r.revision, rec: r.value });
    if (mine.has(k) && r.value.holder !== copyId) { mine.delete(k); m.lost++; notify(); } // someone took it while we were silent
  }
  async function open() {
    kv = await bus.kv(get('service.leaseBucket'), { history: 1, replicas: get('streams.replicas'), storage: get('streams.storage') });
    if (closed) return;
    stopWatch = await kv.watch(type + '.>', onRecord);
  }
  async function cas(k, rec, revision) { // true when written; false when someone else changed the record first
    try {
      const rev = revision === undefined ? await kv.create(keyOf(k), rec) : await kv.update(keyOf(k), rec, revision);
      cache.set(k, { revision: rev, rec }); return true;
    } catch (e) { if (e.code === 'STALE_REVISION') return false; throw e; }
  }
  async function round(tick) {
    if (closed || !kv) return;
    lastTick = tick; m.rounds++;
    let changed = false;
    try { await kv.put(presKey(copyId), { tick }); presence.set(copyId, tick); } catch (_) { /* presence is best effort: a missed write only delays a rebalance */ }
    for (const k of Array.from(mine)) { // 1. renew what is ours
      const cur = cache.get(k);
      if (!cur || cur.rec.holder !== copyId) { mine.delete(k); changed = true; continue; }
      if (!(await cas(k, { holder: copyId, tick, epoch: cur.rec.epoch }, cur.revision))) { mine.delete(k); m.lost++; changed = true; }
    }
    if (closed) return;
    for (const [pid, t] of Array.from(presence)) { // S4: a presence record of a copy silent for service.forgetTicks is dropped from the bucket and from memory
      if (pid !== copyId && missedTicks(tick, t, every) >= get('service.forgetTicks')) { presence.delete(pid); try { await kv.delete(presKey(pid)); } catch (_) {} }
    }
    const live = new Set([copyId]);                        // 2. who is alive: copies with a fresh presence record or a fresh lease
    for (const [id, t] of presence) if (missedTicks(tick, t, every) < handOut) live.add(id);
    for (const { rec } of cache.values()) if (rec.holder && !expired(rec, tick)) live.add(rec.holder);
    const fair = Math.ceil(count / live.size);
    const free = [];
    for (let k = 0; k < count; k++) {
      const c = cache.get(k); if (mine.has(k)) continue;
      if (c && c.rec.holder === copyId) { mine.add(k); changed = true; continue; } // the record still names us (a lost race on a lagging cache): ours again (S2)
      if (!c || !c.rec.holder || (c.rec.holder !== copyId && expired(c.rec, tick))) free.push(k); }
    for (const k of free) { // 3. claim free or expired partitions up to the fair share
      if (mine.size >= fair || closed) break;
      const c = cache.get(k), prev = c ? c.rec : null, takeover = !!(prev && prev.holder);
      if (await cas(k, { holder: copyId, tick, epoch: (prev ? prev.epoch : 0) + 1 }, c ? c.revision : undefined)) { mine.add(k); changed = true; m.claims++; if (takeover) m.takeovers++; }
    }
    let moves = get('service.lease.maxMovesPerTick');      // 4. above the fair share: give some back so a newer copy has work
    for (const k of Array.from(mine).sort((a, b) => b - a)) {
      if (mine.size <= fair || moves <= 0 || closed) break;
      const cur = cache.get(k);
      if (await cas(k, { holder: null, tick, epoch: cur.rec.epoch }, cur.revision)) { mine.delete(k); changed = true; moves--; m.releases++; }
    }
    if (changed) notify();
  }
  async function close(graceful) {
    closed = true;
    if (stopWatch) { try { stopWatch(); } catch (_) {} stopWatch = null; }
    if (graceful && kv) { // hand everything back at once and drop the presence record, so another copy takes over on its next round
      for (const k of Array.from(mine)) { const cur = cache.get(k); if (cur) { try { await kv.update(keyOf(k), { holder: null, tick: lastTick, epoch: cur.rec.epoch }, cur.revision); m.releases++; } catch (_) {} } }
      try { await kv.delete(presKey(copyId)); } catch (_) {}
    }
    mine.clear();
  }
  return { open, round, close, partitions: list2, count, metrics: () => Object.assign({}, m), alive: () => presence.size };
}

// ---- one copy of a service type ---------------------------------------------------------------------------------------------
// createServiceCopy({ bus, registry?, type, copyId, host?, queue?, gated?, onPartitions?, cpuProbe?, now? })
//   queue    { stream, filter, handler(env, msg), durable? }  (a queue type; durable defaults to the type name, shared by every copy of the type)
//   gated    default: tick.gatedRoles names the type. A gated copy has no queue and holds partitions.
//   handler  runs one item at a time per copy (scale by copies); it must be safe to repeat. A throw gives the item back after service.nakDelayMs.
//   cpuProbe optional () => share 0..1 of the CPU this copy uses; without it the copy reports cpuShare null (the real probe comes with the launcher).
// Returns { start, stop, handle, status, metrics, idle, freeze, partitions, copyId, type }.
function createServiceCopy(opts) {
  opts = opts || {};
  const bus = opts.bus, type = opts.type, copyId = opts.copyId;
  if (!bus) throw fail('NO_BUS', 'createServiceCopy needs a bus');
  if (typeof type !== 'string' || !ID_RE.test(type)) throw fail('BAD_TYPE', 'createServiceCopy needs a type (letters, digits, _ and -)');
  if (typeof copyId !== 'string' || !ID_RE.test(copyId)) throw fail('BAD_COPY_ID', 'createServiceCopy needs a copyId (letters, digits, _ and -)');
  const g = opts.registry ? n => opts.registry.get(n) : bus.setting;
  const gated = opts.gated === undefined ? isGated(type, g) : !!opts.gated;
  const queue = opts.queue || null;
  if (gated && queue) throw fail('GATED_HAS_NO_QUEUE', 'a gated type holds partitions, not a queue');
  if (!gated && (!queue || !queue.stream || !queue.filter || typeof queue.handler !== 'function')) throw fail('NO_QUEUE', 'a queue type needs queue: { stream, filter, handler }');
  const host = opts.host || 'local', now = opts.now || clock, cpuProbe = typeof opts.cpuProbe === 'function' ? opts.cpuProbe : null;
  const m = { items: 0, errors: 0, redelivered: 0, reports: 0, working: 0 };
  let tick = -1, lastReportTick = -1, lastDepthTick = -1, queueDepth = 0, held = 0, busyMs = 0, seq = 0, lastError = null;
  let started = false, announced = false, stopped = false, frozen = false, startP = null, stopP = null;
  let stopTick = null, beatTimer = null, consumer = null, leases = null, partitions = [], pullP = null;
  let chain = Promise.resolve(), active = 0, freed = null;
  const times = [], inflight = new Set();
  const handOutMs = () => g('service.missTicksHandOut') * g('tick.ms');

  // ---- messages: heartbeat to the coordinator, health report to the monitor ----
  const beat = state => bus.publish(SERVICE_SUBJECT + '.' + type + '.' + copyId, bus.envelope({ id: 'sb.' + copyId + '.' + (++seq), source: type + '#' + copyId, body: { service: type, copyId, host, state } }));
  function report(state) {
    const tickMs = g('tick.ms'), span = lastReportTick < 0 ? 1 : Math.max(1, tick - lastReportTick);
    const tickShare = busyMs / (tickMs * span); busyMs = 0; lastReportTick = tick; m.reports++;
    const body = { service: type, copyId, host, state: state || 'live', gated, tick, items: m.items, errors: m.errors, redelivered: m.redelivered, held, queueDepth,
      itemMs: mean(times), tickShare, cpuShare: cpuProbe ? cpuProbe() : null };
    if (gated) body.partitions = partitions;
    if (lastError) body.lastError = lastError;
    bus.publish(HEALTH_BASE + '.' + type + '.' + copyId, bus.envelope({ id: 'sh.' + copyId + '.' + (++seq), source: type + '#' + copyId, tick: tick < 0 ? undefined : tick, body }));
  }
  function pollDepth() {
    lastDepthTick = tick;
    const c = consumer; if (!c) return;
    c.info().then(i => { queueDepth = (i.num_pending || 0) + (i.num_ack_pending || 0); }).catch(() => {});
  }

  // ---- one queued item ----
  // msg = { env, redelivered, ack(), nak(ms), term() } as bus.consumer gives it.
  async function handle(msg) {
    if (stopped || frozen) return;                                 // left unacked: JetStream gives it to another copy after the ack wait
    if (msg.redelivered) m.redelivered++;
    held++;
    const t0 = now();
    // in-progress acks: a copy that is working keeps its item; a silent one stops sending them and loses it after the ack wait (S1)
    const pinger = typeof msg.working === 'function' ? setInterval(() => {
      if (frozen || stopped || now() - t0 >= g('service.itemTimeoutMs')) { clearInterval(pinger); return; }
      try { msg.working(); m.working++; } catch (_) {}
    }, Math.max(1, handOutMs() * g('service.workingShare'))) : null;
    try { await queue.handler(msg.env, msg); msg.ack(); m.items++; }
    catch (e) { m.errors++; lastError = String(e && e.message || e); try { msg.nak(g('service.nakDelayMs')); } catch (_) {} }
    finally { if (pinger) clearInterval(pinger); held--; const dt = now() - t0; times.push(dt); while (times.length > g('service.itemWindow')) times.shift(); busyMs += dt; }
  }
  // The pull loop: one request per free slot, so no item is delivered before this copy can start it (nothing sits in a buffer while its ack wait runs).
  async function pullLoop(c) {
    const free = () => new Promise(res => { freed = res; });
    while (!stopped && !frozen && consumer === c) {
      if (active >= g('service.concurrency')) { await free(); continue; }
      let msg = null;
      try { msg = await c.next(g('service.pullWaitMs')); }
      catch (_) { if (stopped || consumer !== c) return; await new Promise(res => setTimeout(res, g('service.nakDelayMs'))); continue; }
      if (!msg) continue;
      if (stopped || frozen || consumer !== c) { if (!frozen) { try { msg.nak(0); } catch (_) {} } return; }   // arrived as we stopped: straight back to the queue
      active++;
      const p = handle(msg); inflight.add(p);
      const done = () => { inflight.delete(p); active--; if (freed) { const f = freed; freed = null; f(); } };
      p.then(done, done);
    }
  }

  // ---- the tick: one report (and one lease round) per service.reportEveryTicks ----
  function onTick(env) {
    const t = env.body && env.body.tick;
    if (frozen || stopped || !Number.isInteger(t) || t <= tick) return;
    tick = t;
    if (lastReportTick >= 0 && tick - lastReportTick < g('service.reportEveryTicks')) return;
    if (queue && tick - lastDepthTick >= g('service.depthEveryTicks')) pollDepth();
    report();
    if (leases) { const at = tick; chain = chain.then(() => leases.round(at)).catch(e => { lastError = String(e && e.message || e); }); }
  }

  async function start() {
    if (stopP) { try { await stopP; } catch (_) {} }               // a start right after a stop waits for the stop to finish (N3)
    if (startP) return startP;
    if (started) return;
    stopped = false; stopP = null; frozen = false;
    startP = (async () => {
      announced = true; beat('starting');
      stopTick = bus.subscribe(TICK_SUBJECT, onTick);
      if (gated) {
        const count = partitionCount(type, g);
        leases = createPartitionLeases({ bus, get: g, type, copyId, partitions: count, onChange: list => { partitions = list; if (typeof opts.onPartitions === 'function') opts.onPartitions(list); } });
        await leases.open(); if (stopped) return;
      } else {
        consumer = await bus.consumer(queue.stream, { durable: queue.durable || type, filter: queue.filter, ack: 'explicit', maxDeliver: g('service.maxDeliver'), ackWaitMs: handOutMs() });
        if (stopped) return;
        pullP = pullLoop(consumer); pullP.catch(() => {});
      }
      beatTimer = setInterval(() => { if (!frozen) beat('live'); }, g('service.beatMs'));
      started = true; beat('live'); if (tick >= 0) report();
    })();
    const mine = startP;
    try { await mine; } catch (e) { startP = null; await stop(); throw e; }   // a failed start cleans up after itself (N4)
    finally { if (startP === mine) startP = null; }
  }
  // stop() also works while start() is still opening things: it waits for start() to finish abandoning, then closes whatever exists.
  function stop() {
    if (stopP) return stopP;
    stopped = true;
    stopP = (async () => {
      if (startP) await startP.catch(() => {});
      if (announced && !frozen) { try { report('stopping'); } catch (_) {} } // the monitor must not call a copy that is stopping slowly silent (S3)
      if (beatTimer) clearInterval(beatTimer); beatTimer = null;
      if (stopTick) stopTick(); stopTick = null;
      const c = consumer; consumer = null; if (c) await c.close().catch(() => {});
      if (!frozen) await Promise.allSettled([...inflight]);          // a frozen copy (tests only) is a hung process: its item never finishes
      if (freed) { const f = freed; freed = null; f(); }
      await chain.catch(() => {});
      if (leases) { await leases.close(!frozen); leases = null; }
      if (announced) { announced = false; try { report('stopped'); beat('stopped'); } catch (_) {} }
      started = false;
    })();
    return stopP;
  }

  return {
    type, copyId, gated, start, stop, handle,
    freeze() { frozen = true; },                                   // TESTS ONLY: stop hearing ticks, reporting, beating and working, holding what was taken (a hung process)
    idle: () => chain.catch(() => {}),                             // resolves when the lease rounds queued so far are done
    partitions: () => partitions.slice(),
    status: () => ({ type, copyId, gated, tick, started, stopped, frozen, held, queueDepth, partitions: partitions.length, lastReportTick }),
    metrics: () => Object.assign({}, m, leases ? { lease: leases.metrics() } : {}),
    leases: () => leases,
  };
}

// ---- the monitor: judges every copy of every type -------------------------------------------------------------------------------
// createServiceMonitor({ bus, registry?, id?, now?, onEvent? })  -> { start, stop, onTick, onReport, status, metrics }
//   onTick(n) and onReport(body) are what the subscriptions call; tests call them directly. now() is wall ms (the cascade window only).
function createServiceMonitor(opts) {
  opts = opts || {};
  const bus = opts.bus;
  if (!bus) throw fail('NO_BUS', 'createServiceMonitor needs a bus');
  const g = opts.registry ? n => opts.registry.get(n) : bus.setting;
  const id = opts.id || 'monitor#1', wall = opts.now || Date.now;
  const emit = (type, data) => { if (typeof opts.onEvent === 'function') { try { opts.onEvent(type, data || {}); } catch (_) {} } };
  const m = { reports: 0, flags: 0, flagsHeld: 0, requests: 0, requestsBlocked: 0, hold: 0, handout: 0, recovered: 0, replaced: 0, forgotten: 0 };
  const copies = new Map();   // 'type/copy' -> { type, copy, key, lastTick, firstTick, cls, flagged: { tick } | null, report }
  const types = new Map();    // type -> { over, lastRequestTick, stamps, backoffSince, pending: [keys flagged and not yet replaced], block, summaryAt }
  let tick = -1, seq = 0, stops = [];
  const typeOf = name => { let t = types.get(name); if (!t) types.set(name, t = { over: 0, lastRequestTick: -1, stamps: [], backoffSince: -1, pending: [], block: '', lastSummary: -1, requested: 0 }); return t; };
  const every = () => g('service.reportEveryTicks');
  const source = () => 'monitor#' + id;

  function onReport(b) {
    if (!b || typeof b !== 'object' || !ID_RE.test(String(b.service)) || !ID_RE.test(String(b.copyId))) return;
    const key = b.service + '/' + b.copyId, t = typeOf(b.service);
    m.reports++;
    if (b.state === 'stopped') { const had = copies.get(key); if (had) { copies.delete(key); t.pending = t.pending.filter(k => k !== key); emit('stopped', { service: b.service, copy: b.copyId }); } return; }
    let c = copies.get(key);
    if (!c) {
      c = { type: b.service, copy: b.copyId, key, lastTick: -1, firstTick: tick, cls: 'ok', flagged: null, report: null };
      copies.set(key, c);
      if (t.pending.length) { const old = t.pending.shift(); copies.delete(old); m.replaced++; emit('replaced', { service: b.service, copy: old, by: b.copyId }); } // a new copy stands in for a flagged one
    }
    c.lastTick = Number.isInteger(b.tick) && b.tick >= 0 ? b.tick : tick;
    c.report = b; c.stopping = b.state === 'stopping';
    if (c.flagged) { c.flagged = null; t.pending = t.pending.filter(k => k !== key); m.recovered++; emit('recovered', { service: b.service, copy: b.copyId }); }
  }
  function onTick(n) {
    if (!Number.isInteger(n) || n <= tick) return;
    tick = n; evaluate();
  }

  function evaluate() {
    const lim = limitsOf(g), forget = g('service.forgetTicks');
    for (const c of Array.from(copies.values())) {
      const missed = missedTicks(tick, c.lastTick, every());
      if (missed >= forget) { copies.delete(c.key); const t = typeOf(c.type); t.pending = t.pending.filter(k => k !== c.key); m.forgotten++; emit('forgotten', { service: c.type, copy: c.copy }); continue; }
      c.missed = missed;
      if (c.stopping) { c.cls = 'ok'; continue; }                 // a clean stop is under way: judged again only by the forget rule (S3)
      const cls = classifyMissed(missed, lim);
      if (cls !== c.cls) {
        const from = c.cls; c.cls = cls;
        if (cls === 'hold') m.hold++; if (cls === 'handout') m.handout++;
        emit('class', { service: c.type, copy: c.copy, from, to: cls, missed });
      }
    }
    for (const [name, t] of types) judgeType(name, t);
  }

  function judgeType(name, t) {
    const mine = Array.from(copies.values()).filter(c => c.type === name);
    const unflagged = mine.filter(c => !c.flagged);
    const late = unflagged.filter(c => !c.stopping && c.cls !== 'ok');
    const backoff = unflagged.length >= g('cascade.backoffMinCopies') && late.length / unflagged.length >= g('cascade.backoffShare');
    if (backoff) { if (t.backoffSince < 0) { t.backoffSince = tick; emit('backoff', { service: name, late: late.length, of: unflagged.length }); } } else t.backoffSince = -1;
    const heldBack = backoff && tick - t.backoffSince < g('cascade.coolDownTicks'); // the back-off lasts at most one cool-down

    // 1. silent copies: flag, within the cascade limits
    for (const c of mine) {
      if (c.cls !== 'silent') continue;
      if (c.flagged && tick - c.flagged.tick < g('cascade.coolDownTicks')) continue;   // flagged lately: the coordinator is on it
      if (heldBack) { m.flagsHeld++; emit('flag-held', { service: name, copy: c.copy, why: 'backoff' }); continue; }
      if (!c.flagged && t.pending.length && (t.pending.length + 1) > mine.length * g('cascade.maxRestartShare')) { m.flagsHeld++; emit('flag-held', { service: name, copy: c.copy, why: 'restart-share' }); continue; }
      const again = !!c.flagged;
      c.flagged = { tick }; if (!again) t.pending.push(c.key);
      m.flags++;
      bus.publish(FLAG_BASE + '.' + c.copy, bus.envelope({ id: 'cf.' + c.copy + '.' + (++seq), source: source(), tick, body: { service: name, copyId: c.copy, reason: 'silent', missed: c.missed, tick } }));
      emit('flag', { service: name, copy: c.copy, missed: c.missed });
    }

    // 2. load: ask for another copy (or, in a back-off, because everything is late together)
    const alive = unflagged.filter(c => !c.stopping && (c.cls === 'ok' || c.cls === 'hold')).map(c => c.report).filter(Boolean);
    const queueDepth = alive.reduce((a, r) => Math.max(a, r.queueDepth || 0), 0);
    const tickShare = mean(alive.map(r => r.tickShare || 0));
    const cpus = alive.map(r => r.cpuShare).filter(x => typeof x === 'number'), cpuShare = cpus.length ? mean(cpus) : null;
    const reasons = [];
    if (queueDepth >= g('service.loadLimit.queueDepth')) reasons.push('queue-depth');
    if (alive.length && tickShare >= g('service.loadLimit.tickShare')) reasons.push('tick-share');
    if (cpuShare !== null && cpuShare >= g('service.loadLimit.cpuShare')) reasons.push('cpu-share');
    if (backoff) reasons.push('all-late');
    t.over = reasons.length ? t.over + 1 : 0;
    if (t.over >= g('service.loadSustainTicks')) {
      const why = blockedBecause(name, t, mine.length);
      if (why) { if (t.block !== why) { t.block = why; m.requestsBlocked++; emit('request-blocked', { service: name, why }); } }
      else {
        t.block = ''; t.over = 0; t.lastRequestTick = tick; t.stamps.push(wall()); t.requested++; m.requests++;
        const metrics = { queueDepth, tickShare, cpuShare, copies: mine.length };
        bus.publish(REQUEST_BASE + '.' + name, bus.envelope({ id: 'cr.' + name + '.' + (++seq), source: source(), tick, body: { service: name, want: mine.length + 1, reason: reasons[0], reasons, tick, metrics } }));
        emit('request', { service: name, want: mine.length + 1, reasons });
      }
    } else if (!t.over) t.block = '';

    // 3. the Services-table row
    if (t.lastSummary < 0 || tick - t.lastSummary >= g('service.summaryEveryTicks')) {
      t.lastSummary = tick;
      const gatedType = isGated(name, g);
      bus.publish(SUMMARY_BASE + '.' + name, bus.envelope({ id: 'cs.' + name + '.' + (++seq), source: source(), tick, body: { service: name, gated: gatedType, copies: mine.length, alive: alive.length,
        late: late.length, silent: mine.filter(c => c.cls === 'silent').length, flagged: t.pending.length, queueDepth, tickShare, cpuShare, backoff, requested: t.requested, tick } }));
    }
  }
  // Why a request for another copy of `name` may not go out now (null = it may). Order: type cap, global cap, cool-down, window.
  function blockedBecause(name, t, own) {
    const cap = isGated(name, g) ? Math.min(partitionCount(name, g), g('placement.maxCopies')) : g('placement.maxCopies');
    if (own >= cap) return 'type-cap';
    let all = 0; for (const c of copies.values()) if (!c.flagged) all++;
    if (all >= g('copies.globalCap')) return 'global-cap';
    if (t.lastRequestTick >= 0 && tick - t.lastRequestTick < g('cascade.coolDownTicks')) return 'cool-down';
    const horizon = wall() - g('cascade.windowMs');
    t.stamps = t.stamps.filter(s => s > horizon);
    if (t.stamps.length >= g('cascade.maxNewCopiesPerWindow')) return 'window';
    return null;
  }

  async function start() {
    stops.push(bus.subscribe(TICK_SUBJECT, env => { if (env.body) onTick(env.body.tick); }));
    stops.push(bus.subscribe(HEALTH_BASE + '.>', env => onReport(env.body)));
  }
  async function stop() { while (stops.length) { try { stops.pop()(); } catch (_) {} } }
  return {
    start, stop, onTick, onReport,
    metrics: () => Object.assign({}, m),
    status: () => ({ tick, copies: Array.from(copies.values()).map(c => ({ service: c.type, copy: c.copy, cls: c.cls, missed: c.missed || 0, flagged: !!c.flagged, lastTick: c.lastTick })),
      types: Object.fromEntries(Array.from(types, ([k, t]) => [k, { over: t.over, requested: t.requested, backoff: t.backoffSince >= 0, restarting: t.pending.length, block: t.block }])) }),
  };
}

module.exports = { createServiceCopy, createServiceMonitor, createPartitionLeases, missedTicks, classifyMissed, isGated, partitionOf, limitsOf,
  TICK_SUBJECT, HEALTH_BASE, SERVICE_SUBJECT, FLAG_BASE, REQUEST_BASE, SUMMARY_BASE, CLASSES };
