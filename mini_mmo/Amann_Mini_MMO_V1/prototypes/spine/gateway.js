// AMANN ASSAULT - build 78 (step 3E): the CONNECTION GATEWAY, run as many copies. Fresh code next to the old game
// (02-combat/gateway.js is untouched and stays the default; nothing starts this yet). SRT-003: "gateway" here is the network
// connection gateway, not a drop gate.
//
//   client <-> transport <-> gateway copy <-> bus
//     INGRESS  client message -> publishRawInput (inputs.js) with a rising per-player clientSeq. The gateway never validates, never
//              simulates (CR-6: inputs flow one way, client -> gateway -> raw-inputs stream -> validator).
//     EGRESS   slices (workers) -> gateway -> frames -> clients. The gateway listens to the slice subject of every worker that owns
//              a shard holding one of ITS clients' ships, merges by ship id, filters per player, and sends frames at gateway.frameHz.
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
const { createMaps } = require('./maps.js');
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
  const maps = opts.maps || createMaps({ bus });
  const transport = opts.transport || null;
  const visibleTo = opts.visibleTo || defaultVisible;
  const nearby = opts.nearby || null;

  const clients = new Map();      // player -> client record
  const lastSeq = new Map();      // player -> highest clientSeq used, kept only when it ran ahead of the clock
  const shardStates = new Map();  // shardId -> { lastTick, sender, ships, bySlot, snapGen, mapVersion }
  const watched = new Map();      // shardId -> number of clients whose ships live there
  const subs = new Map();         // worker -> stop()
  let shardMap = null, pending = 0, clock = -1, started = false, stopped = false, frameNo = 0, loadNo = 0, fullReported = false;
  let timers = [], stopWatch = [], chain = Promise.resolve(), refreshing = false, dirty = false, starting = false, stopTick = null;
  const m = { connected: 0, refused: 0, refusedFull: 0, refusedAuth: 0, replaced: 0, inputs: 0, badMessages: 0, frames: 0, framesSent: 0, sendErrors: 0,
    slices: 0, rejectedSections: 0, snaps: 0, staleFrames: 0, heldFrames: 0, mapChanges: 0, lastFrameMs: 0 };

  // ---- the default visibility: the player's own slot, plus what the nearby hook accepts ----
  function defaultVisible(player, slice, ctx) {
    if (!ctx.nearby) return slice.bySlot.get(ctx.slot) || [];
    return slice.ships.filter(s => s.slot === ctx.slot || ctx.nearby(player, s, ctx));
  }

  // ---- map and subscriptions ----
  const shardOfClient = c => { const s = maps.shardOf(c.slot); return s; };
  function rebuildWatched() { // which shards hold our clients, and drop state of shards nobody here uses
    watched.clear();
    for (const c of clients.values()) { c.shard = shardOfClient(c); watched.set(c.shard, (watched.get(c.shard) || 0) + 1); }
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
    const want = wantedWorkers();
    for (const w of want) {
      if (subs.has(w) || !ID_RE.test(String(w))) continue;
      subs.set(w, bus.subscribe(sliceSubject(w), (env, subject) => onSlice(env, subject)));
    }
    for (const [w, stop] of [...subs]) if (!want.has(w)) { subs.delete(w); stop(); }
  }
  function onMapChange() { m.mapChanges++; rebuildWatched(); reconcile(); }
  async function refreshMaps() { // read both records (the slot map first: shardOf needs it) and apply; a change during a read triggers one more read
    if (refreshing) { dirty = true; return; }
    refreshing = true;
    try { do { dirty = false; await maps.getSlotMap(); const r = await maps.getShardMap(); if (r) shardMap = r.map; onMapChange(); } while (dirty); } finally { refreshing = false; }
  }
  function queue(fn) { chain = chain.then(fn).catch(e => console.error('gateway ' + id + ' map error:', e)); return chain; }

  // ---- slices in ----
  function accepts(sid, worker, tick) {
    const sh = shardMap && shardMap.shards && shardMap.shards[sid];
    if (!sh) return false;
    return sh.owner === worker || (sh.prevOwner === worker && tick < (shardMap.fromTick || 0));
  }
  function onSlice(env, subject) {
    const b = env.body;
    if (!b || typeof b !== 'object' || !b.shards || typeof b.shards !== 'object') return;
    const worker = subject.slice(SLICE_BASE.length + 1); // the sender is the subject it came on, never a name in the body
    // G3: the owner check comes FIRST. A slice from a worker that owns none of the shards we watch (at this tick) moves nothing:
    // not the clock, not a map read. It is dropped and counted.
    if (env.tick === undefined || ![...watched.keys()].some(sid => accepts(sid, worker, env.tick))) { m.rejectedSections++; return; }
    m.slices++;
    if (env.tick > clock) clock = env.tick;
    if (shardMap && b.mapVersion > shardMap.version) queue(refreshMaps);          // a worker already uses a newer map than we hold
    for (const [key, sec] of Object.entries(b.shards)) {
      const sid = Number(key);
      if (!watched.has(sid) || !sec || !Array.isArray(sec.ships) || env.tick === undefined) continue;
      if (!accepts(sid, worker, env.tick)) { m.rejectedSections++; continue; }
      let st = shardStates.get(sid);
      if (!st) shardStates.set(sid, st = { lastTick: -1, sender: null, ships: [], bySlot: new Map(), snapGen: 0, mapVersion: 0 });
      if (env.tick <= st.lastTick) continue;                                       // late or repeated
      if (st.lastTick >= 0 && (env.tick - st.lastTick > 1 || st.sender !== worker)) { st.snapGen++; m.snaps++; } // resumed after a gap or a takeover
      st.lastTick = env.tick; st.sender = worker; st.ships = sec.ships; st.mapVersion = b.mapVersion || 0;
      st.bySlot = new Map();
      for (const ship of sec.ships) { let l = st.bySlot.get(ship.slot); if (!l) st.bySlot.set(ship.slot, l = []); l.push(ship); }
    }
  }

  // ---- frames out ----
  function frameFor(c) {
    const hold = g('gateway.missingSliceHoldTicks'), ctx = { slot: c.slot, nearby }, merged = new Map(), shards = {};
    for (const [sid, st] of shardStates) {
      const missed = Math.max(0, clock - 1 - st.lastTick), info = { tick: st.lastTick };
      if (missed > hold) { if (sid === c.shard) { info.stale = true; shards[sid] = info; m.staleFrames++; } continue; }
      if (missed) { info.held = missed; m.heldFrames++; }
      const slice = { shard: sid, tick: st.lastTick, ships: st.ships, bySlot: st.bySlot, held: missed };
      const seen = visibleTo(c.player, slice, ctx) || [];
      if (!seen.length && sid !== c.shard) continue;
      for (const ship of seen) merged.set(ship.id, ship);
      if (c.snapSeen.get(sid) !== st.snapGen) { info.snap = true; c.snapSeen.set(sid, st.snapGen); }
      shards[sid] = info;
    }
    return { type: 'frame', n: ++c.frames, tick: clock, mapVersion: shardMap ? shardMap.version : 0, ships: [...merged.values()], shards };
  }
  function frameNow() {
    const t0 = performance.now();
    if (shardMap && (shardMap.fromTick || 0) <= clock) reconcile(); // the old owner's subscription ends at fromTick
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
      refused: m.refused, refusedFull: m.refusedFull, frames: m.frames, framesSent: m.framesSent, workers: subs.size, shards: watched.size, frameMs: m.lastFrameMs, clock };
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
      const kv = await bus.kv(g('shardmap.bucket'), { history: g('shardmap.history'), replicas: g('shardmap.replicas'), storage: g('streams.storage') });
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
      stopTick = bus.subscribe(TICK_SUBJECT, env => { if (Number.isInteger(env.tick) && env.tick > clock) clock = env.tick; else if (env.body && Number.isInteger(env.body.tick) && env.body.tick > clock) clock = env.body.tick; });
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
    metrics: () => Object.assign({}, m, { clients: clients.size, pending, clock, frameNo, workers: subs.size }),
    clients: () => [...clients.keys()], subscriptions: () => [...subs.keys()].sort(), clock: () => clock,
    get capacity() { return g('gateway.maxPlayersPerCopy'); } };
}

module.exports = { createGateway, sliceSubject, SLICE_BASE, LOAD_BASE };
