// AMANN ASSAULT - build 77 (step 3D): the NEW COORDINATOR.  Fresh code next to the old coordinator (02-combat/circular/coordinator.js)
// and the old conductors; they stay untouched and stay the default.
//
// JUDGING HEALTH IS NOT OURS: the worker health watcher (build 79) owns it. The coordinator only reacts to what it is told: a copy that
//   reports itself `stopped` or `draining` on coord.service.<svc>.<copy>, or a flag on coord.flag.service.<copy>, is stopped and replaced.
//   Silence never stops anything. A stale worker heartbeat only means "not a placement target" (membership bookkeeping); the conductor
//   alone decides when a worker is dead.
// THE COORDINATOR DOES ONE JOB (CORE_RULES CR-2, frozen): it places shards and slots and it starts and stops service copies. It is the
// ONLY writer of placement. It does NOT tick, validate, simulate, judge health or hold money; it imports nothing but spine/maps.js and
// the settings defaults (coordinator.test.js checks that). The conductor only copies a takeover list this file wrote and marks a shard
// `orphaned`; it never chooses a worker (CR-1).
//
// COPIES AND THE LEASE (SR #5, HB 3.3; the mechanics are [OURS - gap-fill], MassDrift is silent): run as many copies as you like; exactly
//   one is the ACTIVE placer. The lease is a key-value record { holder, epoch, renewedAt } (settings coordinator.leaseBucket/Key). The
//   active copy renews it every coordinator.renewMs; a passive copy watches it and, when it has not changed for coordinator.leaseMs,
//   takes it by compare-and-set with epoch + 1. The EPOCH is the fence: it rises on every promotion and every shard-map and slot-map
//   write names it (maps.js option `epoch`; the record keeps it as `coordEpoch`). maps.js refuses a write whose epoch is lower than the
//   stored one (STALE_EPOCH), and a new active copy makes its first write a "fence" write that stamps its epoch, so a deposed copy that
//   wakes up and writes is refused by the epoch (or by the stale revision). The active copy also stops writing by itself after
//   leaseMs x coordinator.writeStopShare without a successful renewal. Passive copies still listen (roster, loads, service copies) so a promotion starts warm.
//
// WHAT IT WRITES in the shard map `shards` record (HB 3.3): `takeover[shardId]` lists, `workers[id].state` (live, spare, warming,
//   draining; the conductor writes `fenced`), `shards[id].owner/prevOwner/handedAt` and removes `orphaned` when it places a shard,
//   `fromTick`, `slotMapRev`, and `coordEpoch`. In the `slots` record: `moved[slot]` on a planned slot move. The conductor writes
//   `owner`, `orphaned`, `fenced`, `lastGoodTick` and `fromTick` on a crash; everything else is ours.
//
// SUBJECTS (unqualified; the bus adds the spine prefix):
//   coord.worker.<id>            worker -> coordinator copies   { id, host, cores, state: live | warming | draining | dead }   (heartbeat/registration)
//   coord.load.<worker>          worker -> coordinator copies   { worker, total, slots: { <slotId>: ms } } measured slot tick time  [OURS - gap-fill]
//   coord.service.<svc>.<copy>   service copy -> coordinator    { service, copyId, host, state: starting | live | stopped }       [OURS - gap-fill]
//   coord.flag.service.<copy>    health watcher -> coordinator  { reason } flags one service copy as bad: stop it, restart is rate limited  [OURS - gap-fill]
//   coord.warnings               health watcher -> coordinator  { workers: [id, ...] } workers it has warned about (build 79 sends it)  [OURS - gap-fill]
//   combat.sync.tick             listened to only, for the current tick (planned moves need fromTick)
//
// [OURS - gap-fill] where MassDrift and the design brief are silent: the roster rules (a stale heartbeat means "not a target" and nothing else, a map-fenced
//   worker stays fenced until it registers again as `warming`), spare choice, the fence write, takeover list spreading, orphan placement,
//   move-back rules, balance rule, service copy rules (restart limit, upgrade surge, adoption of copies seen in heartbeats).
'use strict';
const { createMaps } = require('./maps.js');
const S = require('../shared/setting-defaults.js');

const WORKER_SUBJECT = 'coord.worker', LOAD_SUBJECT = 'coord.load', SERVICE_SUBJECT = 'coord.service', WARN_SUBJECT = 'coord.warnings', FLAG_SUBJECT = 'coord.flag.service';
const TICK_SUBJECT = 'combat.sync.tick'; // the conductor's tick start; the same string, listened to here and never published
const TARGET_STATES = ['live', 'spare'];
const ID_RE = /^[A-Za-z0-9_-]+$/;
const fail = (code, message) => { const e = new Error(message); e.code = code; return e; };
const clock = () => performance.now();
const clone = x => JSON.parse(JSON.stringify(x));
const list = text => String(text).split(',').map(s => s.trim()).filter(Boolean);
const num = v => Number.isInteger(+v) ? +v : 0;

// ---- pure helpers (unit-tested) ---------------------------------------------------------------------------------------------

// X-14 / ARC-046: spares.count (default 1) plus spares.perWarning for each warned worker, never above spares.max.
// warnings is a list of worker ids (or a number). o = { count, max, perWarning } (defaults: the settings).
function desiredSpares(warnings, o) {
  o = o || {};
  const count = o.count === undefined ? S.get('spares.count') : o.count;
  const max = o.max === undefined ? S.get('spares.max') : o.max;
  const per = o.perWarning === undefined ? S.get('spares.perWarning') : o.perWarning;
  const warned = Array.isArray(warnings) ? new Set(warnings).size : Math.max(0, num(warnings));
  return Math.max(0, Math.min(count + per * warned, max));
}

// Initial owners. No weights: round-robin (shard i to worker i mod n), as maps.initialShardMap. With weights (measured shard load,
// { shardId: ms }): heaviest first onto the least loaded worker (ties: fewest shards, then list order).
function planInitialPlacement(shardIds, workerIds, weights) {
  if (!workerIds.length) throw fail('BAD_ARGUMENT', 'planInitialPlacement needs workers');
  const out = {};
  if (!weights) { shardIds.forEach((sid, i) => { out[sid] = workerIds[i % workerIds.length]; }); return out; }
  const load = new Map(workerIds.map(w => [w, 0])), count = new Map(workerIds.map(w => [w, 0]));
  const order = shardIds.map((sid, i) => ({ sid, i, w: weights[sid] || 0 })).sort((a, b) => b.w - a.w || a.i - b.i);
  for (const s of order) {
    let best = workerIds[0];
    for (const w of workerIds) if (load.get(w) < load.get(best) || (load.get(w) === load.get(best) && count.get(w) < count.get(best))) best = w;
    out[s.sid] = best; load.set(best, load.get(best) + s.w); count.set(best, count.get(best) + 1);
  }
  return out;
}

// Per-shard takeover lists (HB 5.1). owners { shardId: ownerId }; targets [{ id, spare }]; load(id) and weight(shardId) in one unit;
// length = placement.takeoverListLength. Each list: live spares first, then the least loaded, never the owner. The shards of one owner
// are listed one after the other and each adds its weight to the first non-spare entry it picked, so a dead worker's shards spread over
// the survivors instead of all landing on one (SR #9). Pure and deterministic: every coordinator copy computes the same lists.
function computeTakeover(o) {
  const ids = Object.keys(o.owners).sort((a, b) => a - b);
  const byOwner = new Map();
  for (const sid of ids) { const w = o.owners[sid]; if (!byOwner.has(w)) byOwner.set(w, []); byOwner.get(w).push(sid); }
  const out = {};
  for (const [owner, sids] of byOwner) {
    const proj = new Map(o.targets.map(t => [t.id, o.load(t.id)]));
    for (const sid of sids) {
      const cands = o.targets.filter(t => t.id !== owner).sort((a, b) => (b.spare ? 1 : 0) - (a.spare ? 1 : 0) || proj.get(a.id) - proj.get(b.id) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
      const picked = cands.slice(0, o.length);
      out[sid] = picked.map(t => t.id);
      const first = picked.find(t => !t.spare);
      if (first) proj.set(first.id, proj.get(first.id) + o.weight(sid));
    }
  }
  const ordered = {}; for (const sid of ids) ordered[sid] = out[sid] || [];
  return ordered;
}

// ---- the coordinator ----------------------------------------------------------------------------------------------------------
function createCoordinator(opts) {
  opts = opts || {};
  const bus = opts.bus;
  if (!bus) throw fail('NO_BUS', 'createCoordinator needs { bus } (a spine bus)');
  const get = bus.setting;
  const maps = opts.maps || createMaps({ bus });
  const id = opts.id || 'coordinator#1';
  const launcher = opts.launcher || null;          // { start(service, copyId, host, { cores }), stop(copyId) }; the real process launcher comes later
  const hooks = opts.hooks || {};                  // TESTS ONLY: beforeMapWrite(info) runs between the read and the compare-and-set
  const emit = (type, data) => { if (typeof opts.onEvent === 'function') { try { opts.onEvent(type, data || {}); } catch (_) {} } };
  const metrics = { reconciles: 0, writes: 0, staleRetries: 0, staleEpoch: 0, promotions: 0, deposed: 0, orphansPlaced: 0, unplaceable: 0, moves: 0, drains: 0,
    moveBacks: 0, balanceMoves: 0, serviceStarts: 0, serviceStops: 0, restarts: 0, restartsBlocked: 0, upgrades: 0 };

  let mode = 'idle';                                // idle | passive | active | stopped
  let epoch = 0, leaseRev = 0, lastOk = 0, leaseKv = null;
  let renewTimer = null, loopTimer = null, debounceTimer = null, passive = null;
  let serial = Promise.resolve();
  let tick = 0, serviceReadyAt = 0, highSince = -1;
  let mapCache = null;                              // { revision, map } newest shard map seen
  const stops = [];
  const roster = new Map();                         // worker id -> { id, host, cores, state, seenAt }
  const loads = new Map();                          // worker id -> { at, total, slots }
  const displaced = new Map();                      // shard id -> { from, to, tick, ms }: a crash takeover that may move back
  const unplaceable = new Set();
  let warnings = [];
  const copies = new Map();                         // service copy id -> { service, host, state: starting | live | stopped, startedAt, beatAt, stoppedAt }
  const svc = new Map();                            // service type -> { unreplaced, stamps: [restart times], upgrading }
  const waiters = new Map();                        // copy id -> [resolve]
  let copySeq = 0;

  const wantSpares = () => desiredSpares(warnings, { count: get('spares.count'), max: get('spares.max'), perWarning: get('spares.perWarning') });
  const exclusive = fn => { const p = serial.then(fn); serial = p.catch(() => {}); return p; };
  const isActive = () => mode === 'active' && clock() - lastOk < get('coordinator.leaseMs') * get('coordinator.writeStopShare');
  const guard = () => { if (!isActive()) throw fail('NOT_ACTIVE', 'This coordinator copy is not the active placer'); };

  // ---- roster, loads, warnings, tick (every copy listens, active or not) ----
  const alive = w => { const r = roster.get(w); return !!r && r.state !== 'dead' && clock() - r.seenAt <= get('placement.workerStaleMs'); };
  const rosterLive = w => alive(w) && roster.get(w).state === 'live';
  function onWorker(env, subject) {
    const b = env.body, wid = subject.slice(WORKER_SUBJECT.length + 1);
    if (!b || b.id !== wid || !ID_RE.test(wid) || !['live', 'warming', 'draining', 'dead'].includes(b.state)) return;
    const prev = roster.get(wid);
    roster.set(wid, { id: wid, host: b.host, cores: b.cores, state: b.state, seenAt: clock() });
    if (!prev || prev.state !== b.state || clock() - prev.seenAt > get('placement.workerStaleMs')) schedule(); // membership only
  }
  function onLoad(env, subject) {
    const b = env.body, w = subject.slice(LOAD_SUBJECT.length + 1);
    if (!b || !ID_RE.test(w) || typeof b.total !== 'number') return;
    loads.set(w, { at: clock(), total: b.total, slots: b.slots || {} });
  }
  const freshLoad = w => { const l = loads.get(w); return l && clock() - l.at <= get('placement.loadStaleMs') ? l : null; };

  // ---- shard map cache: orphans wake the placer; crash takeovers are remembered for move-back ----
  function onMapRecord(r) {
    if (r.operation !== 'PUT' || !r.value) return;
    const prev = mapCache && mapCache.map, next = r.value;
    mapCache = { revision: r.revision, map: next };
    let orphans = false;
    for (const sid of Object.keys(next.shards || {})) {
      const n = next.shards[sid], p = prev && prev.shards && prev.shards[sid];
      if (n.orphaned) orphans = true;
      const fencedNow = w => !!w && ((next.workers[w] && next.workers[w].state === 'fenced') || (prev && prev.workers && prev.workers[w] && prev.workers[w].state === 'fenced'));
      if (p && p.owner !== n.owner) {
        if (fencedNow(p.owner)) displaced.set(sid, { from: p.owner, to: n.owner, tick: n.handedAt || 0, ms: clock(), wasSpare: !!(prev.workers[n.owner] && prev.workers[n.owner].state === 'spare') }); else displaced.delete(sid);
      } else if (!p && !displaced.has(sid) && n.prevOwner && n.prevOwner !== n.owner && fencedNow(n.prevOwner)) {
        displaced.set(sid, { from: n.prevOwner, to: n.owner, tick: n.handedAt || 0, ms: clock(), wasSpare: false }); // first sight: the time is "now", so move-back only waits longer
      }
    }
    if (orphans) schedule();
  }

  // ---- load and eligibility helpers (all read the map copy they are given) ----
  const isTarget = (map, w) => !!map.workers[w] && TARGET_STATES.includes(map.workers[w].state) && rosterLive(w);
  const ownedCount = map => { const c = {}; for (const s of Object.values(map.shards)) if (!s.orphaned) c[s.owner] = (c[s.owner] || 0) + 1; return c; };
  function loadFn(map, targets) { // one unit for every candidate: measured ms when asked for and known for all, else shard count
    const own = ownedCount(map);
    if (get('placement.takeoverBy') === 'load' && targets.length && targets.every(t => freshLoad(t.id))) return { load: w => freshLoad(w).total, weight: sid => shardMs(sid) || 1 };
    return { load: w => own[w] || 0, weight: () => 1 };
  }
  function shardMs(sid) { // measured ms of one shard: the reported slots that sit in it
    let ms = 0;
    for (const [w, l] of loads) { void w; for (const [slot, v] of Object.entries(l.slots)) if (String(maps.shardOf(+slot)) === String(sid)) ms += v; }
    return ms;
  }
  const targetsOf = map => Object.keys(map.workers).filter(w => isTarget(map, w)).sort().map(w => ({ id: w, spare: map.workers[w].state === 'spare' }));

  // 1. sync the roster into map.workers (states only; never an owner of shards, never `fenced` unless the worker registers again)
  function syncWorkers(map) {
    let changed = false;
    for (const [w, r] of roster) {
      if (!alive(w)) continue;
      const cur = map.workers[w];
      if (cur && cur.state === 'fenced' && r.state !== 'warming') continue;   // a stopped-acking zombie stays out until it registers again
      let want = r.state === 'live' ? (cur && cur.state === 'spare' ? 'spare' : 'live') : r.state;
      if (cur && cur.state === 'draining' && r.state === 'live') want = 'draining'; // draining is ours and sticky until the worker leaves
      if (!cur || cur.state !== want) { const next = { state: want }; map.workers[w] = next; changed = true; }
    }
    const own = ownedCount(map);
    for (const w of Object.keys(map.workers)) { // a worker that said `dead` itself and holds nothing is dropped; a silent one is only not a target (no judging)
      const r = roster.get(w);
      if (r && r.state === 'dead' && map.workers[w].state !== 'fenced' && !own[w]) { delete map.workers[w]; changed = true; }
    }
    return changed;
  }
  // 2. orphaned shards: a live worker, spare first then least loaded; none live -> unplaceable (reported, retried next pass)
  function chooseTarget(map, exclude, pending) {
    const cands = targetsOf(map).filter(t => !exclude.includes(t.id));
    const fn = loadFn(map, cands);
    cands.sort((a, b) => (b.spare ? 1 : 0) - (a.spare ? 1 : 0) || (fn.load(a.id) + (pending[a.id] || 0)) - (fn.load(b.id) + (pending[b.id] || 0)) || (a.id < b.id ? -1 : 1));
    return cands.length ? cands[0].id : null;
  }
  const nextFromTick = (map, min) => Math.max(tick + get('placement.leadTicks'), map.fromTick || 0, min || 0);
  function placeOrphans(map) {
    let changed = false; const pending = {}; const fromTick = nextFromTick(map);
    for (const sid of Object.keys(map.shards).sort((a, b) => a - b)) {
      const s = map.shards[sid]; if (!s.orphaned) continue;
      const target = chooseTarget(map, [s.owner], pending);
      if (!target) { if (!unplaceable.has(sid)) { unplaceable.add(sid); metrics.unplaceable++; emit('unplaceable', { shard: +sid }); } continue; }
      const next = Object.assign({}, s, { owner: target, prevOwner: s.owner, handedAt: fromTick }); delete next.orphaned;
      map.shards[sid] = next; pending[target] = (pending[target] || 0) + 1; unplaceable.delete(sid);
      map.fromTick = fromTick; changed = true; metrics.orphansPlaced++; emit('placed', { shard: +sid, to: target, fromTick });
    }
    return changed;
  }
  // 3. spares: promote a spare that took shards, keep desiredSpares() shardless live workers as spares (never the last carrier)
  function syncSpares(map) {
    let changed = false; const own = ownedCount(map);
    const liveIds = Object.keys(map.workers).filter(w => TARGET_STATES.includes(map.workers[w].state) && rosterLive(w)).sort();
    if (get('spares.promote')) for (const w of liveIds) if (map.workers[w].state === 'spare' && own[w]) { map.workers[w] = { state: 'live' }; changed = true; emit('spare-promoted', { worker: w }); }
    const want = Math.min(wantSpares(), Math.max(0, liveIds.length - 1));
    const spares = liveIds.filter(w => map.workers[w].state === 'spare' && !own[w]);
    if (spares.length > want) { for (const w of spares.slice(want).reverse()) { map.workers[w] = { state: 'live' }; changed = true; } }
    else if (spares.length < want) {
      const free = liveIds.filter(w => map.workers[w].state === 'live' && !own[w]);
      for (const w of free.slice(Math.max(0, free.length - (want - spares.length)))) { map.workers[w] = { state: 'spare' }; changed = true; }
    }
    return changed;
  }
  // 4. takeover lists, from the map as it now stands (ownership and states), rewritten only when they differ
  function refreshTakeover(map) {
    const owners = {}; for (const [sid, s] of Object.entries(map.shards)) if (!s.orphaned) owners[sid] = s.owner;
    const targets = targetsOf(map), fn = loadFn(map, targets);
    const lists = computeTakeover({ owners, targets, load: fn.load, weight: fn.weight, length: get('placement.takeoverListLength') });
    for (const sid of Object.keys(map.shards)) if (map.shards[sid].orphaned) lists[sid] = (map.takeover && map.takeover[sid]) || [];
    const same = JSON.stringify(lists) === JSON.stringify(map.takeover || {});
    if (!same) map.takeover = lists;
    return !same;
  }
  const derive = map => { const a = syncSpares(map), b = refreshTakeover(map); return a || b; };

  // ---- writes: one place, compare-and-set + epoch ----
  function deposed(why) {
    metrics.staleEpoch++;
    if (mode === 'active') stepDown(why);
  }
  async function mutate(fn) { // fn(map, cur) edits a copy and returns { changed, ... }
    const attempts = get('coordinator.casAttempts');
    for (let a = 0; a < attempts; a++) {
      guard();
      const cur = await maps.getShardMap(); if (!cur) throw fail('NO_MAP', 'There is no shard map yet');
      const map = clone(cur.map);
      const res = fn(map, cur) || { changed: false };
      if (!res.changed) return Object.assign({ written: false }, res);
      if (hooks.beforeMapWrite) await hooks.beforeMapWrite({ attempt: a, revision: cur.revision });
      guard();
      try {
        const w = await maps.setShardMap(map, { expectRevision: cur.revision, epoch });
        metrics.writes++; if (!mapCache || mapCache.revision < w.revision) mapCache = { revision: w.revision, map: w.map };
        return Object.assign({ written: true, version: w.map.version }, res);
      } catch (e) {
        if (e.code === 'STALE_REVISION') { metrics.staleRetries++; continue; }
        if (e.code === 'STALE_EPOCH') { deposed(e.message); throw fail('DEPOSED', e.message); }
        throw e;
      }
    }
    throw fail('CAS_EXHAUSTED', 'The shard map kept changing under the coordinator');
  }
  async function writeSlots(fn) { // fn(slotsRecord) edits a copy and returns false for "nothing to write"
    const attempts = get('coordinator.casAttempts');
    for (let a = 0; a < attempts; a++) {
      guard();
      const cur = await maps.getSlotMap(); if (!cur) throw fail('NO_MAP', 'There is no slot map yet');
      const rec = clone(cur.map); if (fn(rec) === false) return cur;
      try { const w = await maps.setSlotMap(rec, { expectRevision: cur.revision, epoch }); metrics.writes++; return w; }
      catch (e) {
        if (e.code === 'STALE_REVISION') { metrics.staleRetries++; continue; }
        if (e.code === 'STALE_EPOCH') { deposed(e.message); throw fail('DEPOSED', e.message); }
        throw e;
      }
    }
    throw fail('CAS_EXHAUSTED', 'The slot map kept changing under the coordinator');
  }

  // ---- the first map ----
  async function createInitial() {
    const live = Array.from(roster.keys()).filter(rosterLive);
    if (live.length < get('placement.minWorkers')) return { created: false };
    let slots = await maps.getSlotMap();
    if (!slots) {
      guard();
      try { slots = await maps.setSlotMap(maps.initialSlotMap(), { expectRevision: 0, epoch }); }
      catch (e) { if (e.code !== 'STALE_REVISION') throw e; slots = await maps.getSlotMap(); }
    }
    const map = { version: 0, fromTick: 0, shards: {}, workers: {}, takeover: {}, slotMapRev: slots.map.revision };
    syncWorkers(map); syncSpares(map);
    const carriers = Object.keys(map.workers).filter(w => map.workers[w].state === 'live').sort();
    if (!carriers.length) return { created: false };
    const shardIds = []; for (let i = 0; i < get('shards.count'); i++) shardIds.push(i);
    const weights = {}; let known = false;
    for (const sid of shardIds) { const ms = shardMs(sid); if (ms) { weights[sid] = ms; known = true; } }
    const owners = planInitialPlacement(shardIds, carriers, known ? weights : null);
    for (const sid of shardIds) map.shards[sid] = { owner: owners[sid], prevOwner: null, handedAt: 0 };
    refreshTakeover(map);
    guard();
    try {
      const w = await maps.setShardMap(map, { expectRevision: 0, epoch });
      metrics.writes++; mapCache = { revision: w.revision, map: w.map };
      emit('initial-map', { version: w.map.version, workers: Object.keys(map.workers) });
      return { created: true, version: w.map.version };
    } catch (e) { if (e.code === 'STALE_REVISION') return { created: false }; throw e; } // another copy created it first
  }

  // ---- one placement pass ----
  async function reconcileMap() {
    const cur = await maps.getShardMap();
    if (!cur) return createInitial();
    const res = await mutate(map => {
      let changed = false;
      if (syncWorkers(map)) changed = true;
      if (placeOrphans(map)) changed = true;
      if (syncSpares(map)) changed = true;
      if (refreshTakeover(map)) changed = true;
      return { changed };
    });
    return res;
  }
  async function reconcileAll() {
    if (!isActive()) return;
    metrics.reconciles++;
    await reconcileMap();
    if (get('moveBack.auto')) await autoMoveBack();
    if (get('balance.enabled')) await balanceInner().catch(e => { if (e.code !== 'NOT_ACTIVE' && e.code !== 'DEPOSED') emit('error', { error: e }); });
    await maintainServices();
  }
  function runPass() { return exclusive(reconcileAll).catch(e => { if (e.code !== 'NOT_ACTIVE' && e.code !== 'DEPOSED') emit('error', { error: e }); }); }
  function schedule() { // wake the placer soon (a burst is one pass)
    if (mode !== 'active' || debounceTimer) return;
    debounceTimer = setTimeout(() => { debounceTimer = null; runPass(); }, get('coordinator.debounceMs'));
  }
  function armLoop() {
    if (loopTimer || mode !== 'active') return;
    loopTimer = setTimeout(async () => { loopTimer = null; await runPass(); armLoop(); }, get('coordinator.reconcileMs'));
  }

  // ---- planned moves (ARC-022): slot, drain, move-back, balance. Live single ships never move; nothing here touches a ship. ----
  async function slotCounts() { await maps.getSlotMap(); const c = {}; for (let s = 0; s < get('slots.count'); s++) { const sh = maps.shardOf(s); c[sh] = (c[sh] || 0) + 1; } return c; }

  async function moveSlotInner(slot, toWorker) {
    guard();
    if (!Number.isInteger(slot) || slot < 0 || slot >= get('slots.count')) throw fail('BAD_ARGUMENT', 'slot out of range: ' + slot);
    const sl = await maps.getSlotMap(); if (!sl) throw fail('NO_MAP', 'There is no slot map yet');
    if (sl.map.locks && sl.map.locks[slot]) return { moved: false, reason: 'LOCKED' };
    const sh = await maps.getShardMap(); if (!sh) throw fail('NO_MAP', 'There is no shard map yet');
    if (!isTarget(sh.map, toWorker)) return { moved: false, reason: 'NOT_ELIGIBLE' };
    const fromShard = maps.shardOf(slot);
    if (sh.map.shards[fromShard] && sh.map.shards[fromShard].owner === toWorker) return { moved: false, reason: 'ALREADY' };
    const counts = await slotCounts();
    const mine = Object.keys(sh.map.shards).filter(k => sh.map.shards[k].owner === toWorker && !sh.map.shards[k].orphaned).sort((a, b) => (counts[a] || 0) - (counts[b] || 0) || a - b);
    if (!mine.length) return { moved: false, reason: 'NO_SHARD_ON_WORKER' };
    const toShard = +mine[0], fromTick = nextFromTick(sh.map);
    const slotsRec = await writeSlots(rec => {
      rec.moved = rec.moved || {};
      if (toShard === maps.defaultShardOf(slot)) delete rec.moved[slot]; else rec.moved[slot] = { shard: toShard, prevShard: fromShard, movedAt: fromTick };
    });
    const res = await mutate(map => { map.slotMapRev = slotsRec.map.revision; map.fromTick = Math.max(map.fromTick || 0, fromTick); return { changed: true }; });
    metrics.moves++; emit('slot-moved', { slot, toWorker, fromTick, mapVersion: res.version });
    return { moved: true, slot, fromShard, toShard, toWorker, fromTick, mapVersion: res.version, slotMapRev: slotsRec.map.revision };
  }

  async function drainInner(worker) {
    guard();
    const out = { worker, moved: [], versions: [], fromTicks: [], stuck: [] };
    const counts = await slotCounts();
    let minFrom = 0;
    for (;;) {
      const res = await mutate(map => {
        const w = map.workers[worker];
        if (!w || w.state === 'fenced') throw fail('NOT_DRAINABLE', 'Unknown or fenced worker: ' + worker);
        let changed = false;
        if (w.state !== 'draining') { map.workers[worker] = Object.assign({}, w, { state: 'draining' }); changed = true; }
        const mine = Object.keys(map.shards).filter(k => map.shards[k].owner === worker && !map.shards[k].orphaned).sort((a, b) => a - b);
        if (!mine.length) return { changed, done: true, batch: [] };
        const cap = get('placement.maxSlotsPerMove'), pending = {}, batch = [];
        let used = 0;
        for (const sid of mine) {
          const n = counts[sid] || 0;
          if (batch.length && used + n > cap) break;
          const head = (map.takeover[sid] || []).find(t => t !== worker && isTarget(map, t));
          const target = head || chooseTarget(map, [worker], pending);
          if (!target) { out.stuck.push(+sid); return { changed, done: true, batch: [] }; }
          batch.push({ sid, target }); used += n; pending[target] = (pending[target] || 0) + 1;
        }
        const fromTick = nextFromTick(map, minFrom);
        for (const b of batch) map.shards[b.sid] = Object.assign({}, map.shards[b.sid], { owner: b.target, prevOwner: worker, handedAt: fromTick });
        map.fromTick = fromTick; derive(map);
        return { changed: true, batch: batch.map(b => +b.sid), fromTick, done: batch.length === mine.length };
      });
      if (res.written) { out.versions.push(res.version); if (res.fromTick !== undefined) out.fromTicks.push(res.fromTick); }
      out.moved.push(...res.batch);
      if (res.fromTick !== undefined) minFrom = res.fromTick + 1;
      if (res.done) break;
    }
    metrics.drains++; metrics.moves += out.moved.length; emit('drained', out);
    return out;
  }

  function moveBackReason(sid, d, map) {
    const s = map.shards[sid];
    if (!s || s.orphaned) return 'NO_SHARD';
    if (!d) return 'NOT_DISPLACED';
    if (s.owner === d.from) return 'ALREADY';
    if (!isTarget(map, d.from)) return 'FIRST_WORKER_NOT_LIVE';
    if (tick - d.tick < get('moveBack.minTicks')) return 'TOO_EARLY_TICKS';
    if (clock() - d.ms < get('moveBack.minMs')) return 'TOO_EARLY_MS';
    return null;
  }
  async function moveBackInner(sid, auto) {
    guard();
    const key = String(sid);
    const res = await mutate((map) => {
      const d = displaced.get(key), why = moveBackReason(key, d, map);
      if (why) return { changed: false, reason: why };
      if (auto && get('spares.promote') && d.wasSpare) return { changed: false, reason: 'PROMOTED_SPARE_KEEPS' };
      const fromTick = nextFromTick(map), s = map.shards[key];
      map.shards[key] = Object.assign({}, s, { owner: d.from, prevOwner: s.owner, handedAt: fromTick });
      map.fromTick = fromTick; derive(map);
      return { changed: true, fromTick, to: d.from };
    });
    if (!res.written) return { moved: false, reason: res.reason };
    displaced.delete(key); metrics.moveBacks++; metrics.moves++;
    emit('moved-back', { shard: +sid, to: res.to, fromTick: res.fromTick, mapVersion: res.version });
    return { moved: true, shard: +sid, to: res.to, fromTick: res.fromTick, mapVersion: res.version };
  }
  async function autoMoveBack() {
    const map = mapCache && mapCache.map; if (!map) return;
    for (const [sid, d] of displaced) {
      if (d.wasSpare && get('spares.promote')) continue;   // a promoted spare keeps what it took (HB 5.2)
      if (moveBackReason(sid, d, map)) continue;
      const r = await moveBackInner(sid, true).catch(e => { if (e.code === 'NOT_ACTIVE' || e.code === 'DEPOSED') throw e; return { moved: false }; });
      if (r.moved) return; // one per pass: the map changed
    }
  }

  // balance by measured slot time (HB 6.3). One slot per pass, only when the heaviest worker has stayed above balance.highShare for
  // balance.windowTicks and the gap to the lightest is big enough; with no coord.load reports nothing happens.
  async function balanceInner() {
    const sh = await maps.getShardMap(); if (!sh) return { moved: false, reason: 'NO_MAP' };
    const map = sh.map, tickMs = get('tick.ms');
    const ws = Object.keys(map.workers).filter(w => map.workers[w].state === 'live' && rosterLive(w));
    const rows = ws.map(w => ({ w, l: freshLoad(w) }));
    if (ws.length < 2 || rows.some(r => !r.l)) return { moved: false, reason: 'NO_LOAD' };
    rows.sort((a, b) => b.l.total - a.l.total || (a.w < b.w ? -1 : 1));
    const hi = rows[0], lo = rows[rows.length - 1];
    if (hi.l.total <= tickMs * get('balance.highShare')) { highSince = -1; return { moved: false, reason: 'NOT_HEAVY' }; }
    if (highSince < 0) highSince = tick;
    if (tick - highSince < get('balance.windowTicks')) return { moved: false, reason: 'WINDOW' };
    const gap = hi.l.total - lo.l.total;
    if (gap < tickMs * get('balance.minGapShare')) return { moved: false, reason: 'GAP_SMALL' };
    await maps.getSlotMap();
    const pick = Object.entries(hi.l.slots).map(([s, ms]) => ({ s: +s, ms })).filter(x => x.ms <= gap * get('balance.moveMaxGapShare') && map.shards[maps.shardOf(x.s)] && map.shards[maps.shardOf(x.s)].owner === hi.w).sort((a, b) => b.ms - a.ms)[0];
    if (!pick) return { moved: false, reason: 'NO_SLOT' };
    const r = await moveSlotInner(pick.s, lo.w);
    if (r.moved) { highSince = -1; metrics.balanceMoves++; }
    return r;
  }

  // ---- service copies (placement.<service>.{hosts, cores, copies}) through the injected launcher ----
  const svcState = name => { let s = svc.get(name); if (!s) svc.set(name, s = { unreplaced: 0, stamps: [], upgrading: false }); return s; };
  const copiesOf = (name, states) => Array.from(copies.entries()).filter(([, c]) => c.service === name && (!states || states.includes(c.state)));
  function onServiceBeat(env, subject) {
    const rest = subject.slice(SERVICE_SUBJECT.length + 1).split('.');
    if (rest.length !== 2 || !ID_RE.test(rest[0]) || !ID_RE.test(rest[1]) || !env.body) return;
    const [name, copyId] = rest, st = env.body.state;
    if (!['starting', 'live', 'stopped', 'draining'].includes(st)) return;
    let c = copies.get(copyId);
    if (c && c.state === 'stopped') return;                           // a copy we stopped (or saw stop) stays stopped
    if (!c) { if (st === 'stopped' || st === 'draining') return; c = { service: name, host: env.body.host || 'local', state: st, startedAt: clock(), beatAt: 0 }; copies.set(copyId, c); } // adopted: started by an earlier active copy
    c.beatAt = clock();
    if (st === 'stopped' || st === 'draining') { stopCopy(copyId, true); emit('copy-stopped', { service: name, copyId, why: 'self-report' }); } else if (st === 'live') c.state = 'live';
    if (c.state === 'live') { const ws = waiters.get(copyId); if (ws) { waiters.delete(copyId); ws.forEach(f => f(true)); } }
  }
  // coord.flag.service.<copy> { reason }: the health watcher (build 79) says this copy is bad; we stop it and the next pass restarts it, rate limited.  [OURS - gap-fill]
  function onFlag(env, subject) {
    const copyId = subject.slice(FLAG_SUBJECT.length + 1), c = copies.get(copyId);
    if (!ID_RE.test(copyId) || !c || c.state === 'stopped') return;
    stopCopy(copyId, true); emit('copy-stopped', { service: c.service, copyId, why: 'flag' }); schedule();
  }
  function stopCopyState(copyId, counts) {
    const c = copies.get(copyId); if (!c || c.state === 'stopped') return;
    c.state = 'stopped'; c.stoppedAt = clock();
    if (counts) svcState(c.service).unreplaced++;
    const ws = waiters.get(copyId); if (ws) { waiters.delete(copyId); ws.forEach(f => f(false)); }
  }
  function stopCopy(copyId, counts) {
    stopCopyState(copyId, counts);
    metrics.serviceStops++;
    try { if (launcher) launcher.stop(copyId); } catch (e) { emit('error', { error: e }); }
  }
  function pickHost(name) {
    const hosts = list(get('placement.' + name + '.hosts')); if (!hosts.length) throw fail('NO_HOSTS', 'placement.' + name + '.hosts is empty');
    const used = {}; for (const [, c] of copiesOf(name, ['starting', 'live'])) used[c.host] = (used[c.host] || 0) + 1;
    return hosts.slice().sort((a, b) => (used[a] || 0) - (used[b] || 0) || hosts.indexOf(a) - hosts.indexOf(b))[0];
  }
  function startCopy(name, host) {
    const copyId = name + '-' + epoch + '-' + (++copySeq);
    host = host || pickHost(name);
    copies.set(copyId, { service: name, host, state: 'starting', startedAt: clock(), beatAt: 0 });
    metrics.serviceStarts++;
    try { launcher.start(name, copyId, host, { cores: get('placement.' + name + '.cores') }); }
    catch (e) { stopCopyState(copyId, true); emit('error', { error: e }); }
    emit('copy-started', { service: name, copyId, host });
    return copyId;
  }
  const waitLive = (copyId, ms) => new Promise(res => {
    const c = copies.get(copyId); if (c && c.state === 'live') return res(true);
    const t = setTimeout(() => { const ws = waiters.get(copyId); if (ws) waiters.set(copyId, ws.filter(f => f !== done)); res(false); }, ms);
    const done = ok => { clearTimeout(t); res(ok); };
    if (!waiters.has(copyId)) waiters.set(copyId, []); waiters.get(copyId).push(done);
  });
  async function maintainServices() {
    if (!launcher || clock() < serviceReadyAt) return;
    const now = clock();
    for (const [copyId, c] of copies) { // old tombstones go; nothing is stopped for being silent (the health watcher judges, we react to its flags)
      if (c.state === 'stopped' && now - c.stoppedAt > get('placement.restartWindowMs')) copies.delete(copyId);
    }
    for (const name of list(get('placement.services'))) {
      const st = svcState(name); if (st.upgrading) continue;
      const want = Math.min(get('placement.' + name + '.copies'), get('placement.maxCopies'));
      const active = copiesOf(name, ['starting', 'live']);
      st.stamps = st.stamps.filter(t => now - t < get('placement.restartWindowMs'));
      if (active.length < want) {
        for (let n = want - active.length; n > 0; n--) {
          if (copiesOf(name, ['starting', 'live']).length >= get('placement.maxCopies')) break;
          if (st.unreplaced > 0) { // a replacement for a stopped copy: rate limited
            if (st.stamps.length >= get('placement.restartMaxPerMin')) { metrics.restartsBlocked++; emit('restart-limited', { service: name }); break; }
            st.stamps.push(now); st.unreplaced--; metrics.restarts++;
          }
          startCopy(name);
        }
      } else if (active.length > want) {
        const extra = active.slice().sort((a, b) => (a[1].state === 'starting' ? 0 : 1) - (b[1].state === 'starting' ? 0 : 1) || b[1].startedAt - a[1].startedAt).slice(0, active.length - want);
        for (const [copyId] of extra) stopCopy(copyId, false);
      }
    }
  }
  // live upgrade: replace the live copies one at a time; the next one starts only when the new one reports live and the old one is stopped
  async function upgradeInner(name) {
    guard();
    if (!launcher) throw fail('NO_LAUNCHER', 'No launcher was given');
    if (!list(get('placement.services')).includes(name)) throw fail('UNKNOWN_SERVICE', 'Not in placement.services: ' + name);
    const st = svcState(name); if (st.upgrading) throw fail('UPGRADE_RUNNING', 'An upgrade of ' + name + ' is already running');
    st.upgrading = true;
    const replaced = [];
    try {
      const olds = copiesOf(name, ['live']).sort((a, b) => a[1].startedAt - b[1].startedAt).map(([k]) => k);
      for (const oldId of olds) {
        guard();
        const old = copies.get(oldId); if (!old || old.state !== 'live') continue;
        const room = copiesOf(name, ['starting', 'live']).length < get('placement.maxCopies');
        if (!room) stopCopy(oldId, false);                     // no room for a surge copy: the old one stops first
        const fresh = startCopy(name, old.host);
        if (!await waitLive(fresh, get('placement.upgradeTimeoutMs'))) { stopCopy(fresh, false); throw fail('UPGRADE_TIMEOUT', 'The new ' + name + ' copy never reported live; the old copies keep running'); }
        if (room) stopCopy(oldId, false);
        replaced.push({ old: oldId, new: fresh });
      }
    } finally { st.upgrading = false; }
    metrics.upgrades++; emit('upgraded', { service: name, replaced });
    return { service: name, replaced };
  }

  // ---- the lease: one active copy, promotion by compare-and-set, epoch ----
  async function openLease() {
    if (!leaseKv) leaseKv = await bus.kv(get('coordinator.leaseBucket'), { history: 1, replicas: get('streams.replicas'), storage: get('streams.storage') });
    return leaseKv;
  }
  const leaseRec = e => ({ holder: id, epoch: e, renewedAt: Date.now() });
  async function activate(newEpoch, rev) {
    if (mode === 'stopped') return;            // stop() came while the lease was being taken: abandon; the lease is left as it is (crash-like)
    if (passive) { if (passive.timer) clearTimeout(passive.timer); try { await passive.stop(); } catch (_) {} passive = null; }
    if (mode === 'stopped') return;            // ... or while the passive watch was closing
    mode = 'active'; epoch = newEpoch; leaseRev = rev; lastOk = clock(); metrics.promotions++;
    serviceReadyAt = clock() + get('placement.copyStaleMs');
    renewTimer = setInterval(renew, get('coordinator.renewMs'));
    emit('active', { epoch });
    exclusive(async () => { await fence(); }).then(() => { runPass(); armLoop(); }).catch(e => { if (e.code !== 'NOT_ACTIVE' && e.code !== 'DEPOSED') emit('error', { error: e }); });
  }
  async function fence() { // the first write of a new active copy stamps its epoch on both records, so an older epoch can never write again
    if (await maps.getShardMap()) await mutate(() => ({ changed: true }));
    if (await maps.getSlotMap()) await writeSlots(() => true);
  }
  async function renew() {
    if (mode !== 'active') return;
    try { leaseRev = await leaseKv.update(get('coordinator.leaseKey'), leaseRec(epoch), leaseRev); lastOk = clock(); }
    catch (e) {
      if (e.code === 'STALE_REVISION') return stepDown('lease taken by another copy');
      if (clock() - lastOk >= get('coordinator.leaseMs')) return stepDown('lease not renewed');
    }
  }
  function stopTimers() { if (renewTimer) clearInterval(renewTimer); if (loopTimer) clearTimeout(loopTimer); if (debounceTimer) clearTimeout(debounceTimer); renewTimer = loopTimer = debounceTimer = null; }
  function stepDown(why) {
    if (mode !== 'active') return;
    mode = 'passive'; stopTimers(); metrics.deposed++; emit('deposed', { epoch, why });
    watchLease().catch(e => emit('error', { error: e }));
  }
  async function watchLease() { // passive: promote when the lease record has not changed for coordinator.leaseMs
    const k = await openLease(), key = get('coordinator.leaseKey');
    if (mode === 'stopped') return;
    mode = 'passive';
    const p = passive = { rev: 0, epoch: 0, at: clock(), timer: null, stop: null };
    p.stop = await k.watch(key, r => { if (r.operation === 'PUT' && r.revision !== p.rev) { p.rev = r.revision; p.epoch = r.value.epoch || 0; p.at = clock(); } });
    const check = async () => {
      p.timer = null; if (mode !== 'passive' || passive !== p) return;
      const left = p.at + get('coordinator.leaseMs') - clock();
      if (left > 0) { p.timer = setTimeout(check, left); return; }
      try {
        const next = p.epoch + 1; // read once: our own write comes back through the watch and moves p.epoch
        const rev = p.rev === 0 ? await k.create(key, leaseRec(next)) : await k.update(key, leaseRec(next), p.rev);
        await activate(next, rev);
      } catch (e) {
        if (e.code !== 'STALE_REVISION') throw e;
        p.at = clock(); p.timer = setTimeout(check, get('coordinator.leaseMs')); // someone else got there first
      }
    };
    p.timer = setTimeout(check, get('coordinator.leaseMs'));
  }

  // ---- start and stop ----
  async function start() {
    if (mode !== 'idle') throw fail('BAD_STATE', 'Coordinator already started or stopped');
    mode = 'passive';
    stops.push(bus.subscribe(WORKER_SUBJECT + '.>', onWorker));
    stops.push(bus.subscribe(LOAD_SUBJECT + '.>', onLoad));
    stops.push(bus.subscribe(SERVICE_SUBJECT + '.>', onServiceBeat));
    stops.push(bus.subscribe(FLAG_SUBJECT + '.>', onFlag));
    stops.push(bus.subscribe(WARN_SUBJECT, env => { if (env.body && Array.isArray(env.body.workers)) { warnings = env.body.workers.filter(w => ID_RE.test(String(w))); schedule(); } }));
    stops.push(bus.subscribe(TICK_SUBJECT, env => { if (env.body && Number.isInteger(env.body.tick) && env.body.tick > tick) tick = env.body.tick; }));
    const mk = await bus.kv(get('shardmap.bucket'), { history: get('shardmap.history'), replicas: get('shardmap.replicas'), storage: get('streams.storage') });
    stops.push(await mk.watch('shards', onMapRecord));
    const k = await openLease(), key = get('coordinator.leaseKey');
    if (mode === 'stopped') return stop();    // stopped while starting: close what was opened
    if (!(await k.get(key))) { // no lease at all: the first copy creates it with epoch 1
      try { return await activate(1, await k.create(key, leaseRec(1))); } catch (e) { if (e.code !== 'STALE_REVISION') throw e; }
    }
    await watchLease();
    if (mode === 'stopped') await stop();
  }
  async function stop() { // a crash-like stop: the lease is left as it is, so another copy promotes after coordinator.leaseMs
    mode = 'stopped'; stopTimers();
    if (passive) { if (passive.timer) clearTimeout(passive.timer); try { await passive.stop(); } catch (_) {} passive = null; }
    while (stops.length) { try { await stops.pop()(); } catch (_) {} }
    for (const ws of waiters.values()) ws.forEach(f => f(false));
    await serial.catch(() => {});
  }

  const api = {
    start, stop, metrics: () => Object.assign({}, metrics),
    isActive, epoch: () => epoch, currentTick: () => tick,
    status: () => ({ mode, active: isActive(), epoch, tick, mapVersion: mapCache ? mapCache.map.version : 0, roster: Array.from(roster.keys()).filter(alive), unplaceable: Array.from(unplaceable), displaced: Array.from(displaced.keys()),
      copies: Array.from(copies.entries()).filter(([, c]) => c.state !== 'stopped').map(([k, c]) => ({ id: k, service: c.service, host: c.host, state: c.state })) }),
    reconcile: () => exclusive(async () => { guard(); await reconcileMap(); }),                 // one placement pass now (tests, tools)
    moveSlot: (slot, toWorker) => exclusive(() => moveSlotInner(slot, toWorker)),
    drain: worker => exclusive(() => drainInner(worker)),
    moveBack: shard => exclusive(() => moveBackInner(shard, false)),
    balance: () => exclusive(() => balanceInner()),
    upgrade: name => upgradeInner(name),                                                     // long: not in the write queue
    maintainServices: () => exclusive(async () => { guard(); await maintainServices(); }),
    copyExited: copyId => { stopCopyState(copyId, true); schedule(); },                         // for a launcher that knows its process ended
    setWarnings: ws => { warnings = ws.slice(); schedule(); },
    desiredSpares: () => wantSpares(),
  };
  return api;
}

module.exports = { createCoordinator, desiredSpares, planInitialPlacement, computeTakeover, WORKER_SUBJECT, LOAD_SUBJECT, SERVICE_SUBJECT, WARN_SUBJECT, FLAG_SUBJECT };
