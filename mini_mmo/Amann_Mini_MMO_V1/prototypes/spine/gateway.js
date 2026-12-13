// AMANN ASSAULT - build 78 (step 3E): the CONNECTION GATEWAY, run as many copies. Fresh code next to the old game
// (02-combat/gateway.js is untouched and stays the default; nothing starts this yet). SRT-003: "gateway" here is the network
// connection gateway, not a drop gate.
//
//   client <-> transport <-> gateway copy <-> bus
//     INGRESS  client message -> publishRawInput (inputs.js) with a rising per-player clientSeq. The gateway never validates, never
//              simulates (CR-6: inputs flow one way, client -> gateway -> raw-inputs stream -> validator).
//     EGRESS   slices (workers) -> gateway -> frames -> clients. The gateway listens to loc and state for each shard holding
//              one of its clients' ships, or to those shards' owners in worker mode. It filters per player, merges by ship id,
//              and sends frames at gateway.frameHz.
//
// WEATHER IS NOT HERE (SR #17): this file requires nothing weather (spine/gateway.test.js checks the require lines and the code).
//
// COPIES AND LOAD (BO 3.6, HB "300 players per copy", CR-13): no seats. Each copy serves at most gateway.maxPlayersPerCopy clients.
// A connect that would go over is refused at once, before authentication, with reason "full", and the copy publishes
// gateway.load.<copyId> { clients, capacity, full, ... } so the coordinator can add a copy (placement.gateway.copies). Copies share
// nothing: how a client picks a copy (a load balancer, or a retry after "full") belongs to the transport layer, a later build.
// A player who connects again to the SAME copy replaces the old connection (reason "replaced"). The same player on two copies at once is
// not prevented here (needs a cross-copy presence service; later).
//
// Subjects (unqualified; the bus adds the spine prefix):
//   combat.{loc,state}.shard.<id> worker -> gateways, paired by shard, worker, map version and tick. No salvo subscription.
//   combat.slice.<worker>          worker -> gateways (core bus, no queue group). STEP3_PROPOSALS s3 table: "combat.slice.<w>". The
//                                  body is [OURS - gap-fill], the docs give no field list yet:
//                                  { worker, mapVersion, shards: { <shardId>: { ships: [ { id, slot, ... } ] } } }, envelope tick = the tick.
//                                  A section is the WHOLE state of that shard's ships for the tick (no deltas in this build).
//   gateway.load.<copyId>          gateway -> coordinator and health watcher  { service, copyId, clients, pending, capacity, full,
//                                  refused, frames, workers, ... }   [OURS - gap-fill]
//   coord.service.gateway.<copyId> gateway -> coordinator copies  { service, copyId, host, state: starting | live | stopped }  (the
//                                  coordinator's service-copy heartbeat, build 77)
//   player.<player>.>              only when opts.onPlayerChannel is given (see below)
//   The shard map is read and watched in the key-value bucket shardmap (maps.js); the gateway never writes it.
//
// CLOCK [OURS - gap-fill]: two sources, the highest tick heard from a slice of an owning worker and the conductor's tick start
//   combat.sync.tick (read-only, G2). With only slices, a total outage would never look stale; with the tick start it does.
// MISSING-SLICE HOLD AND SNAP (HB 5.2, 8.3, walkthrough 3a step 14, MD "flash for a single tick") [OURS - gap-fill for the counting]:
//   clock = the highest tick heard from any slice. A slice for tick T is "expected" once clock > T. For a shard whose last slice was
//   tick L, missed = max(0, clock - 1 - L).
//     missed 0                  fresh frame
//     1 .. missingSliceHoldTicks   the shard's LAST ships are repeated, entry { tick: L, held: missed }
//     above the hold               no ships, entry { tick: L, stale: true } (only for the client's own shard)
//   When slices resume after a gap, or from a different worker (a takeover), the next frame carries { snap: true } for that shard once
//   per client (the client discards interpolation: the one-tick flash). A client's first frame carries snap for every shard it sees.
//   Frames are always whole state, so a snap is the same ships plus the flag.
//   A section is used only from the shard's owner in the map, or from its previous owner for ticks before the map's fromTick; anything
//   else (a fenced zombie's late slice, HB check 9) is dropped and counted rejectedSections.
//
// Frame sent to a client [OURS - gap-fill]:
//   { type: 'frame', n, tick, mapVersion, ships: [ ... merged by ship id ... ], shards: { <shardId>: { tick, held?, stale?, snap? } } }
// Other messages: { type: 'welcome', player, slot, shard, copy, frameHz }, { type: 'refused', reason }, { type: 'error', reason }.
//
// WHAT IS INJECTED
//   transport   { onConnect(handler) , close() } with conn { token, send(frame), onMessage(cb), onClose(cb), close(reason) }; see memory-transport.js
//   accounts    { verify(token) -> Promise<{ player } | null> }   (stub in tests; the account service is a later build)
//   visibleTo   (player, slice, ctx) -> array of ships the player may see in that shard slice. slice = { shard, tick, ships, bySlot, held };
//               ctx = { slot, nearby }. Default: the ships of the player's own slot, plus any ship opts.nearby(player, ship, ctx) accepts.
//   nearby      optional (player, ship, ctx) -> boolean, used by the default visibleTo.
//   onPlayerChannel  documented hook, NOT used by default (per-player board, balance and notice messages are not in this build, ARC-056).
//               When given, the gateway subscribes player.<player>.> for each connected player and calls
//               onPlayerChannel({ player, env, subject, send }) for each message; send(obj) goes to that client. A later build supplies
//               the board, balance and notice services behind it.
//   now, maps, host, manualFrames (tests: no timer, call frameNow())
//
// Returns { start, stop, accept, frameNow, metrics, clients, subscriptions, clock, id, capacity }.
'use strict';
const { createMaps, openMapBucket } = require('./maps.js');
const { subjectOf, joinShard } = require('./slices.js');
const { publishRawInput } = require('./inputs.js');

const SLICE_BASE = 'combat.slice', LOAD_BASE = 'gateway.load';
const TICK_SUBJECT = 'combat.sync.tick'; // the conductor's tick start, listened to only
const SERVICE_SUBJECT = 'coord.service'; // the same string as coordinator.js exports (spine/gateway.test.js checks it)
const ID_RE = /^[A-Za-z0-9_-]+$/;
const sliceSubject = worker => SLICE_BASE + '.' + worker;
const fail = (code, message) => { const e = new Error(message); e.code = code; return e; };

function createGateway(opts) {
  opts = opts || {};
  const bus = opts.bus, id = opts.id;
  if (!bus) throw fail('NO_BUS', 'createGateway needs a bus');
  if (typeof id !== 'string' || !ID_RE.test(id)) throw fail('BAD_ID', 'createGateway needs an id (letters, digits, _ and -)');
  if (!opts.accounts || typeof opts.accounts.verify !== 'function') throw fail('NO_ACCOUNTS', 'createGateway needs accounts.verify(token)');
  const g = opts.registry ? n => opts.registry.get(n) : bus.setting;
  const now = opts.now || Date.now, host = opts.host || 'local';
  const maps = opts.maps || createMaps({ bus, bucketSetting: g });
  const transport = opts.transport || null;
  const visibleTo = opts.visibleTo || defaultVisible;
  const nearby = opts.nearby || null;

  const clients = new Map();      // player -> client record
  const lastSeq = new Map();      // player -> highest clientSeq used, kept only when it ran ahead of the clock
  const shardStates = new Map();  // shardId -> { lastTick, sender, ships, bySlot, snapGen, mapVersion }
  const watched = new Map();      // shardId -> number of clients whose ships live there
  const subs = new Map();         // worker or shard subject -> stop()
  const perShard = g('slices.layout') !== 'worker';
  const parts = new Map();        // shard -> unfinished (tick, worker, map version) pairs
  let shardMap = null, slotMap = null, nextSlots = null;
  let pending = 0, clock = -1, started = false, stopped = false, frameNo = 0, loadNo = 0, fullReported = false;
  let timers = [], stopWatch = [], chain = Promise.resolve(), refreshing = false, dirty = false, starting = false, stopTick = null;
  const m = { connected: 0, refused: 0, refusedFull: 0, refusedAuth: 0, replaced: 0, inputs: 0, badMessages: 0, frames: 0, framesSent: 0, sendErrors: 0,
    slices: 0, rejectedSections: 0, snaps: 0, staleFrames: 0, heldFrames: 0, mapChanges: 0, lastFrameMs: 0 };

  // ---- the default visibility: the player's own slot, plus what the nearby hook accepts ----
  function defaultVisible(player, slice, ctx) {
    if (!ctx.nearby) return slice.bySlot.get(ctx.slot) || [];
    return slice.ships.filter(s => s.slot === ctx.slot || ctx.nearby(player, s, ctx));
  }

  // ---- map and subscriptions ----
  function shardOfClient(c) {
    if (!slotMap) return maps.shardOf(c.slot);
    return slotMap.moved[c.slot]?.shard ?? Math.floor(c.slot / slotMap.slotsPerShard);
  }
  function rebuildWatched(moveTick) { // which shards hold our clients, and drop state of shards nobody here uses
    watched.clear();
    for (const c of clients.values()) {
      const next = shardOfClient(c);
      if (moveTick !== undefined && next !== c.shard) {
        const previous = shardStates.get(c.shard);
        c.move = { tick: moveTick, shard: c.shard, previous: previous && { ...previous } };
        c.snapSeen.delete(next); // even on a return visit
      }
      c.shard = next;
      watched.set(next, (watched.get(next) || 0) + 1);
    }
    for (const sid of parts.keys()) if (!watched.has(sid)) parts.delete(sid);
    for (const sid of [...shardStates.keys()]) if (!watched.has(sid)) shardStates.delete(sid);
  }
  function wantedWorkers() {
    const want = new Set();
    if (!shardMap) return want;
    for (const sid of watched.keys()) {
      const sh = shardMap.shards && shardMap.shards[sid]; if (!sh) continue;
      if (sh.owner) want.add(sh.owner);
      if (sh.prevOwner && (shardMap.fromTick || 0) > clock) want.add(sh.prevOwner); // the old owner's slices count until fromTick
    }
    return want;
  }
  function reconcile() {
    if (stopped) return;
    const want = perShard ? new Set() : wantedWorkers();
    if (perShard) {
      for (const sid of watched.keys()) for (const kind of ['loc', 'state']) {
        const subject = subjectOf(kind, sid);
        want.add(subject);
        if (!subs.has(subject)) subs.set(subject, bus.subscribe(subject, env => onPart(env, sid, kind)));
      }
    } else {
      for (const w of want) {
        if (subs.has(w) || !ID_RE.test(String(w))) continue;
        subs.set(w, bus.subscribe(sliceSubject(w), env => onSlice(env, w)));
      }
    }
    for (const [w, stop] of [...subs]) if (!want.has(w)) { subs.delete(w); stop(); }
  }
  // [OURS - gap-fill] Slot revisions take effect at the tick named by the shard map.
  // The slot record is written first, so its watch alone cannot move the subscription.
  function applySlotMove() {
    if (!nextSlots || clock < nextSlots.tick) return;
    const { map, tick } = nextSlots;
    nextSlots = null;
    slotMap = map;
    rebuildWatched(tick);
    reconcile();
  }
  function advanceClock(tick) {
    if (tick <= clock) return;
    clock = tick;
    applySlotMove();
  }
  async function refreshMaps() { // a change during a read triggers one more read
    if (refreshing) { dirty = true; return; }
    refreshing = true;
    try {
      do {
        dirty = false;
        const slots = await maps.getSlotMap();
        const shards = await maps.getShardMap();
        if (shards) shardMap = shards.map;
        if (perShard && slots?.map.revision === shardMap?.slotMapRev && slots) {
          if (!slotMap) slotMap = slots.map;
          else if (slots.map.revision > (nextSlots?.map.revision ?? slotMap.revision)) {
            nextSlots = { map: slots.map, tick: shardMap.fromTick || 0 };
          }
          applySlotMove();
        }
        m.mapChanges++;
        rebuildWatched();
        reconcile();
      } while (dirty);
    } finally { refreshing = false; }
  }
  function queue(fn) { chain = chain.then(fn).catch(e => console.error('gateway ' + id + ' map error:', e)); return chain; }

  // ---- slices in ----
  function accepts(sid, worker, tick) {
    const sh = shardMap && shardMap.shards && shardMap.shards[sid];
    if (!sh) return false;
    if (perShard) {
      if (sh.prevOwner && tick < (sh.handedAt ?? shardMap.fromTick ?? 0)) return worker === sh.prevOwner;
      return !sh.orphaned && worker === sh.owner;
    }
    return sh.owner === worker || (sh.prevOwner === worker && tick < (shardMap.fromTick || 0));
  }
  // [OURS - gap-fill] Only complete pairs replace the last visible shard.
  // Keep partial ticks inside the same window used to hold a missing slice.
  function onPart(env, sid, kind) {
    const b = env.body;
    if (!watched.has(sid)) return;
    if (!b || b.shard !== sid || !Number.isSafeInteger(env.tick) || env.tick !== b.tick ||
        !Number.isSafeInteger(b.mapVersion) || !Array.isArray(b.items) ||
        (kind === 'state' && b.items[0]?.shard !== sid) || typeof b.worker !== 'string' || env.source !== 'worker#' + b.worker ||
        !accepts(sid, b.worker, env.tick)) { m.rejectedSections++; return; }
    const tick = env.tick;
    if (tick <= (shardStates.get(sid)?.lastTick ?? -1)) return;
    let queue = parts.get(sid);
    if (!queue) parts.set(sid, queue = { latestTick: tick, ticks: new Map() });
    queue.latestTick = Math.max(queue.latestTick, tick);
    const oldest = Math.max(clock, queue.latestTick) - g('gateway.missingSliceHoldTicks') - 1;
    for (const n of queue.ticks.keys()) if (n < oldest) queue.ticks.delete(n);
    if (tick < oldest) return;
    let pair = queue.ticks.get(tick);
    if (!pair || pair.worker !== b.worker || pair.mapVersion < b.mapVersion) {
      pair = { worker: b.worker, mapVersion: b.mapVersion, salvo: [] };
      queue.ticks.set(tick, pair);
    } else if (pair.mapVersion !== b.mapVersion) return;
    pair[kind] = b.items;
    if (!pair.loc || !pair.state) return;
    for (const n of queue.ticks.keys()) if (n <= tick) queue.ticks.delete(n);
    const { shards } = joinShard(pair);
    storeSection(sid, shards[sid], b.worker, tick, b.mapVersion);
    recordSlice(tick, b.mapVersion);
  }
  function recordSlice(tick, mapVersion) {
    m.slices++;
    advanceClock(tick);
    if (shardMap && mapVersion > shardMap.version) queue(refreshMaps);
  }
  function storeSection(sid, sec, worker, tick, mapVersion) {
    let st = shardStates.get(sid);
    if (!st) shardStates.set(sid, st = { lastTick: -1, sender: null, ships: [], bySlot: new Map(), snapGen: 0, mapVersion: 0 });
    if (tick <= st.lastTick) return; // late or repeated
    if (st.lastTick >= 0 && (tick - st.lastTick > 1 || st.sender !== worker)) { st.snapGen++; m.snaps++; }
    st.lastTick = tick; st.sender = worker; st.ships = sec.ships; st.mapVersion = mapVersion || 0;
    st.bySlot = new Map();
    for (const ship of sec.ships) {
      let list = st.bySlot.get(ship.slot);
      if (!list) st.bySlot.set(ship.slot, list = []);
      list.push(ship);
    }
  }
  function onSlice(env, worker) {
    const b = env.body;
    if (!b || typeof b !== 'object' || !b.shards || typeof b.shards !== 'object') return;
    // G3: the owner check comes FIRST. A slice from a worker that owns none of the shards we watch (at this tick) moves nothing:
    // not the clock, not a map read. It is dropped and counted.
    if (env.tick === undefined || ![...watched.keys()].some(sid => accepts(sid, worker, env.tick))) { m.rejectedSections++; return; }
    recordSlice(env.tick, b.mapVersion);
    for (const [key, sec] of Object.entries(b.shards)) {
      const sid = Number(key);
      if (!watched.has(sid) || !sec || !Array.isArray(sec.ships) || env.tick === undefined) continue;
      if (!accepts(sid, worker, env.tick)) { m.rejectedSections++; continue; }
      storeSection(sid, sec, worker, env.tick, b.mapVersion);
    }
  }

  // ---- frames out ----
  function frameFor(c) {
    const hold = g('gateway.missingSliceHoldTicks'), ctx = { slot: c.slot, nearby }, merged = new Map(), shards = {};
    if (c.move && shardStates.get(c.shard)?.lastTick >= c.move.tick) c.move = null;
    for (const [sid, st] of shardStates) {
      if (c.move && sid === c.shard) continue;
      const missed = Math.max(0, clock - 1 - st.lastTick), info = { tick: st.lastTick };
      if (missed > hold) { if (sid === c.shard) { info.stale = true; shards[sid] = info; m.staleFrames++; } continue; }
      if (missed) { info.held = missed; m.heldFrames++; }
      const slice = { shard: sid, tick: st.lastTick, ships: st.ships, bySlot: st.bySlot, held: missed };
      const seen = visibleTo(c.player, slice, ctx) || [];
      if (!seen.length && sid !== c.shard) continue;
      for (const ship of seen) if (!perShard || sid === c.shard || ship.slot !== c.slot) merged.set(ship.id, ship);
      if (c.snapSeen.get(sid) !== st.snapGen) { info.snap = true; c.snapSeen.set(sid, st.snapGen); }
      shards[sid] = info;
    }
    // [OURS - gap-fill] Carry the moving client's old slot through the usual hold window
    // while the destination's first complete slice is in flight.
    if (c.move?.previous) {
      const { shard, previous: st } = c.move;
      const missed = Math.max(0, clock - 1 - st.lastTick);
      if (missed > hold) {
        shards[c.shard] = { tick: st.lastTick, stale: true };
        m.staleFrames++;
      } else {
        const slice = { shard, tick: st.lastTick, ships: st.ships, bySlot: st.bySlot, held: missed };
        const seen = visibleTo(c.player, slice, ctx) || [];
        for (const ship of seen) if (ship.slot === c.slot) merged.set(ship.id, ship);
        if (!shards[shard]) {
          shards[shard] = missed ? { tick: st.lastTick, held: missed } : { tick: st.lastTick };
          if (missed) m.heldFrames++;
        }
      }
    }
    return { type: 'frame', n: ++c.frames, tick: clock, mapVersion: shardMap ? shardMap.version : 0, ships: [...merged.values()], shards };
  }
  function frameNow() {
    const t0 = performance.now();
    if (!perShard && shardMap && (shardMap.fromTick || 0) <= clock) reconcile(); // the old owner's subscription ends at fromTick
    for (const c of [...clients.values()]) {
      let frame;
      try { frame = frameFor(c); c.conn.send(frame); m.framesSent++; }
      catch (e) { m.sendErrors++; drop(c, 'send-failed'); }
    }
    m.frames++; frameNo++; m.lastFrameMs = performance.now() - t0;
  }

  // ---- connect, ingress, disconnect ----
  function refuse(conn, reason) {
    m.refused++; if (reason === 'full') m.refusedFull++; else m.refusedAuth++;
    try { conn.send({ type: 'refused', reason }); } catch (_) {}
    try { conn.close(reason); } catch (_) {}
  }
  function withTimeout(p, ms) {
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(fail('AUTH_TIMEOUT', 'accounts.verify timed out')), ms);
      Promise.resolve(p).then(v => { clearTimeout(t); resolve(v); }, e => { clearTimeout(t); reject(e); });
    });
  }
  async function accept(conn) {
    if (stopped || !started) return refuse(conn, 'closed');
    if (clients.size + pending >= g('gateway.maxPlayersPerCopy')) { refuse(conn, 'full'); reportLoad(true); return; }
    pending++;
    let who;
    try { who = await withTimeout(opts.accounts.verify(conn.token), g('gateway.authTimeoutMs')); }
    catch (e) { pending--; return refuse(conn, e.code === 'AUTH_TIMEOUT' ? 'auth-timeout' : 'auth-error'); }
    pending--;
    const player = who && (typeof who === 'object' ? who.player : who);
    if (stopped || player === undefined || player === null || player === '' || typeof player === 'object') return refuse(conn, stopped ? 'closed' : 'auth');
    const key = String(player), old = clients.get(key);
    if (old) { m.replaced++; drop(old, 'replaced', true); }
    const c = { player: key, conn, slot: maps.slotOf(key), shard: 0, frames: 0, snapSeen: new Map(), seq: Math.max(now(), lastSeq.get(key) || 0), stopChannel: null };
    clients.set(key, c); m.connected++;
    conn.onMessage(msg => ingress(c, msg));
    conn.onClose(() => { if (clients.get(key) === c) drop(c, 'closed'); });
    rebuildWatched(); reconcile();
    try { conn.send({ type: 'welcome', player: key, slot: c.slot, shard: c.shard, copy: id, frameHz: g('gateway.frameHz') }); } catch (_) {}
    if (opts.onPlayerChannel) {
      const send = obj => { try { conn.send(obj); } catch (_) {} };
      c.stopChannel = bus.subscribe('player.' + key + '.>', (env, subject) => opts.onPlayerChannel({ player: key, env, subject, send }));
    }
    reportLoad(false);
  }
  function drop(c, reason, replacing) {
    if (clients.get(c.player) !== c) return;
    clients.delete(c.player);
    if (c.seq >= now()) lastSeq.set(c.player, c.seq); else lastSeq.delete(c.player);
    if (c.stopChannel) c.stopChannel();
    if (!replacing) { rebuildWatched(); reconcile(); } else { rebuildWatched(); }
    try { c.conn.close(reason); } catch (_) {}
  }
  async function ingress(c, msg) { // never validates: it only passes the client's message on
    if (clients.get(c.player) !== c) return;
    if (!msg || typeof msg !== 'object' || msg.type !== 'input') { m.badMessages++; return; }
    try {
      await publishRawInput(bus, { player: c.player, ship: msg.ship, kind: msg.kind, payload: msg.payload, clientSeq: ++c.seq });
      m.inputs++;
    } catch (e) {
      m.badMessages++;
      try { c.conn.send({ type: 'error', reason: 'bad-message' }); } catch (_) {}
    }
  }

  // ---- load and heartbeat out ----
  function loadBody() {
    return { service: 'gateway', copyId: id, clients: clients.size, pending, capacity: g('gateway.maxPlayersPerCopy'), full: clients.size + pending >= g('gateway.maxPlayersPerCopy'),
      refused: m.refused, refusedFull: m.refusedFull, frames: m.frames, framesSent: m.framesSent, workers: perShard ? wantedWorkers().size : subs.size, shards: watched.size, frameMs: m.lastFrameMs, clock };
  }
  function reportLoad(onRefusal) { // a refusal reports at once, once per fullness (the periodic report carries on)
    if (stopped || !started) return;
    const body = loadBody();
    if (onRefusal) { if (fullReported) return; fullReported = true; } else if (!body.full) fullReported = false;
    bus.publish(LOAD_BASE + '.' + id, bus.envelope({ id: 'gl.' + id + '.' + (++loadNo), source: 'gateway#' + id, body }));
  }
  const beat = state => bus.publish(SERVICE_SUBJECT + '.gateway.' + id, bus.envelope({ id: 'gb.' + id + '.' + (++loadNo), source: 'gateway#' + id, body: { service: 'gateway', copyId: id, host, state } }));

  // ---- start and stop ----
  async function start() {
    if (started || starting) return; stopped = false; starting = true;
    try {
      beat('starting');
      const kv = await openMapBucket(bus, g);
      if (stopped) return;                         // G4: stop() came during start(): abandon after every await
      await refreshMaps();
      if (stopped) return;
      for (const key of ['shards', 'slots']) {
        const f = await kv.watch(key, () => queue(refreshMaps));
        if (stopped) { await f(); return; }
        stopWatch.push(f);
      }
      // G2 [OURS - gap-fill]: a second clock source. The conductor's tick start (read-only; every pod may hear it) keeps the clock
      // running when ALL slices stop, so a total outage shows as stale after the hold. Slices still move the clock too.
      stopTick = bus.subscribe(TICK_SUBJECT, env => {
        const tick = Number.isInteger(env.tick) && env.tick > clock ? env.tick : env.body?.tick;
        if (Number.isInteger(tick)) advanceClock(tick);
      });
      started = true;
      if (transport) transport.onConnect(conn => accept(conn));
      if (!opts.manualFrames) timers.push(setInterval(frameNow, Math.round(g('gateway.frameWindowMs') / g('gateway.frameHz'))));
      timers.push(setInterval(() => { reportLoad(false); beat('live'); }, g('gateway.loadReportMs')));
      beat('live'); reportLoad(false);
    } finally { starting = false; }
  }
  async function stop() {
    if (stopped) return; stopped = true;
    beat('stopped');
    if (stopTick) { stopTick(); stopTick = null; }
    for (const t of timers) clearInterval(t); timers = [];
    for (const f of stopWatch) { try { await f(); } catch (_) {} } stopWatch = [];
    for (const c of [...clients.values()]) drop(c, 'shutdown', true);
    for (const [, stop1] of subs) stop1(); subs.clear();
    if (transport) { try { transport.close(); } catch (_) {} }
    await chain.catch(() => {});
    started = false;
  }

  return { id, start, stop, accept, frameNow,
    metrics: () => Object.assign({}, m, { clients: clients.size, pending, clock, frameNo, workers: perShard ? wantedWorkers().size : subs.size }),
    clients: () => [...clients.keys()], subscriptions: () => [...subs.keys()].sort(), clock: () => clock,
    get capacity() { return g('gateway.maxPlayersPerCopy'); } };
}

module.exports = { createGateway, sliceSubject, SLICE_BASE, LOAD_BASE };
