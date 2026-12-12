// AMANN ASSAULT - build 80 (step 4A): the hand-off harness, MAP VIEW.  [OURS - gap-fill] A TEST TOOL: never shipped, no game code.
//
// A read-only cache of the shard map (`shards` record, one entry per version) and the slot map (`slots` record, one entry per revision), kept
// from a key-value watch, so a virtual worker (and the auditor) can answer "who owns slot S under map version V" for the version a tick
// names, even when a newer version has already been written with a later fromTick. Nothing here writes a map.
//
//   const view = createMapView({ bus });  await view.start();  ...  await view.stop();
//   view.versionAt(tick)                 newest cached version whose fromTick is at or before the tick (the conductor's rule, HB 3.3)
//   view.ensure(version)                 waits (test.mapWaitMs) until that version and the slot revision it names are cached; returns the version
//   view.shardOf(version, slot)          the shard of a slot under that version (slot revision named by the version; HB 3.3)
//   view.ownerOf(version, slot)          the worker that owns the slot under that version, or null (orphaned or no map)
//   view.slotsOwnedBy(version, worker)   sorted slot ids
//   view.expectedToAck(version, worker)  the conductor's roster rule (conductor.js workerRoster) applied to a given version
// Slots map records: a slot not in `moved` is in shard floor(slot / slotsPerShard) (maps.js).
'use strict';
const { createMaps } = require('../spine/maps.js');

const ACK_STATES = ['live', 'warming', 'draining']; // the same list as conductor.js: a worker in one of these states is expected to ack
const wait = ms => new Promise(r => setTimeout(r, ms));

function createMapView(opts) {
  const bus = opts.bus, get = bus.setting;
  const maps = opts.maps || createMaps({ bus });
  const shards = new Map();   // version -> shards record
  const slotRecs = new Map(); // revision -> slots record
  const owned = new Map();    // 'version/worker' -> slot list (a cache; versions never change)
  let stops = [];
  const counters = { fallbacks: 0, waits: 0 };

  const addShards = rec => {
    if (!rec || !Number.isInteger(rec.version) || shards.has(rec.version)) return;
    shards.set(rec.version, rec);
    if (typeof opts.onShards === 'function') { try { opts.onShards(rec); } catch (e) { console.error('map view listener error:', e); } } // a worker pre-binds a slot it is about to own
  };
  const addSlots = rec => { if (rec && Number.isInteger(rec.revision) && !slotRecs.has(rec.revision)) slotRecs.set(rec.revision, rec); };
  const maxOf = m => { let x = -1; for (const k of m.keys()) if (k > x) x = k; return x; };

  async function start() {
    const k = await bus.kv(get('shardmap.bucket'), { history: get('shardmap.history'), replicas: get('shardmap.replicas'), storage: get('streams.storage') });
    const s = await maps.getShardMap(); if (s) addShards(s.map);
    const l = await maps.getSlotMap(); if (l) addSlots(l.map);
    stops.push(await k.watch('shards', r => { if (r.operation === 'PUT') addShards(r.value); }));
    stops.push(await k.watch('slots', r => { if (r.operation === 'PUT') addSlots(r.value); }));
  }
  async function stop() { const l = stops; stops = []; for (const f of l) { try { await f(); } catch (_) {} } }
  async function refresh() { const s = await maps.getShardMap(); if (s) addShards(s.map); const l = await maps.getSlotMap(); if (l) addSlots(l.map); }

  // The newest cached version whose fromTick is at or before `tick`; the oldest one when none is (the first map).
  function versionAt(tick) {
    let best = null;
    for (const r of shards.values()) if ((r.fromTick || 0) <= tick && (!best || r.version > best.version)) best = r;
    if (!best) for (const r of shards.values()) if (!best || r.version < best.version) best = r;
    return best ? best.version : 0;
  }
  function slotRecFor(rev) { // the newest cached record at or below the revision a version names; else the oldest cached
    let best = null;
    for (const r of slotRecs.values()) if (r.revision <= rev && (!best || r.revision > best.revision)) best = r;
    if (!best) for (const r of slotRecs.values()) if (!best || r.revision < best.revision) best = r;
    return best;
  }
  const have = v => shards.has(v) && maxOf(slotRecs) >= (shards.get(v).slotMapRev || 0);
  async function ensure(version) {
    if (!version) return 0;
    const end = Date.now() + get('test.mapWaitMs');
    while (!have(version)) {
      counters.waits++;
      await refresh().catch(() => {});
      if (have(version) || Date.now() >= end) break;
      await wait(get('test.loadRetryMs'));
    }
    if (!shards.has(version)) { counters.fallbacks++; return 0; }
    return version;
  }
  function shardOf(version, slot) {
    const sh = shards.get(version); if (!sh) return null;
    const sl = slotRecFor(sh.slotMapRev || 0); if (!sl) return null;
    const m = sl.moved && sl.moved[slot];
    return m ? m.shard : Math.floor(slot / sl.slotsPerShard);
  }
  function ownerOf(version, slot) {
    const sh = shards.get(version); if (!sh) return null;
    const s = sh.shards[shardOf(version, slot)];
    return s && !s.orphaned ? s.owner : null;
  }
  function slotsOwnedBy(version, worker) {
    const key = version + '/' + worker; let out = owned.get(key);
    if (!out) { out = []; for (let s = 0; s < get('slots.count'); s++) if (ownerOf(version, s) === worker) out.push(s); owned.set(key, out); }
    return out;
  }
  function expectedToAck(version, worker) {
    const sh = shards.get(version); if (!sh) return false;
    const w = sh.workers && sh.workers[worker]; if (!w) return false;
    return ACK_STATES.includes(w.state) || (Object.values(sh.shards).some(s => s.owner === worker) && w.state !== 'fenced');
  }
  const record = version => shards.get(version) || null;
  const versions = () => Array.from(shards.keys()).sort((a, b) => a - b);
  return { start, stop, refresh, versionAt, ensure, shardOf, ownerOf, slotsOwnedBy, expectedToAck, record, versions, counters: () => Object.assign({}, counters),
    latestVersion: () => maxOf(shards) };
}

module.exports = { createMapView, ACK_STATES };
