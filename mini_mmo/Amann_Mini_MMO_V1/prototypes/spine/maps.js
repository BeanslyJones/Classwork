// AMANN ASSAULT - build 74 (step 3A): the shard map and the slot map in JetStream key-value (HB 3.1, 3.3, 4.3).  [OURS - gap-fill]
// (MassDrift does not describe the map.) Two records in one bucket (setting shardmap.bucket, default 'shardmap'):
//   key 'shards'  { version, fromTick, shards: { <id>: { owner, prevOwner, handedAt } }, workers: { <id>: { state } },
//                   takeover: { <shardId>: [workerId, ...] }, slotMapRev }
//   (build 77: both records may also carry coordEpoch, the coordinator fencing epoch; see write())
//   key 'slots'   { revision, slotsCount, shardsCount, slotsPerShard, moved: { <slotId>: { shard, prevShard, movedAt } }, locks: {} }
// `version` of the shards record is THE mapVersion (HB 3.3: one number covers both); the slots record has its own `revision` and a
// shards version names the slot revision it uses in `slotMapRev`.
//
// Compare-and-set: every write names the KV revision it was read at (`expectRevision`). The write succeeds only if nobody changed the
// record since (JetStream rejects a stale revision; we raise code STALE_REVISION). On success the version (or revision) is the stored
// one plus 1, so it rises by exactly one on every successful change and never on a rejected one. expectRevision 0 means "create": it
// fails if the record already exists. Leaving expectRevision out is an error (no blind overwrite).
//
// Approximation [OURS - gap-fill]: the slot map does not list all slots. The default layout is the formula
//   shard = floor(slot / slotsPerShard), slotsPerShard = ceil(slots.count / shards.count),
// and only slots that moved (a planned move, ARC-022) are stored in `moved`. shardOf() answers from the map when loaded, else the formula.
'use strict';
const { openBucket } = require('./streams.js');
const { fnv1a } = require('./hash.js');

const SHARDS_KEY = 'shards', SLOTS_KEY = 'slots';
function fail(code, message) { const e = new Error(message); e.code = code; return e; }
const wholeNumber = (v, what) => { if (!Number.isInteger(v) || v < 0) throw fail('BAD_ARGUMENT', what + ' must be a whole number from 0: ' + v); return v; };

function openMapBucket(bus, get = bus.setting) {
  return openBucket(bus, 'maps', get);
}

function createMaps(opts) {
  const bus = opts.bus;
  const get = bus.setting;
  const slotsCount = () => get('slots.count');
  const shardsCount = () => get('shards.count');
  const slotsPerShard = () => Math.ceil(slotsCount() / shardsCount());
  let handle = null, slotCache = null;
  async function kv() { if (!handle) handle = await openMapBucket(bus, opts.bucketSetting); return handle; }

  // slot = hash(playerId) mod slots.count (slots.assign 'hash-mod'); all of a player's ships share it.
  function slotOf(playerId) { return fnv1a(String(playerId), get('slots.hashOffset'), get('slots.hashPrime')) % slotsCount(); }
  // The default layout (what the initial slot map says). The live answer after a planned move is shardOf().
  function defaultShardOf(slotId) { wholeNumber(slotId, 'slotId'); if (slotId >= slotsCount()) throw fail('BAD_ARGUMENT', 'slotId out of range: ' + slotId); return Math.floor(slotId / slotsPerShard()); }
  function shardOf(slotId) {
    const moved = slotCache && slotCache.moved && slotCache.moved[slotId];
    return moved ? moved.shard : defaultShardOf(slotId);
  }
  function slotsOfShard(shardId) { // the slots the default layout puts in a shard, plus moved-in, minus moved-out
    const out = [];
    for (let s = 0; s < slotsCount(); s++) if (shardOf(s) === shardId) out.push(s);
    return out;
  }

  // Round-robin: shard i goes to workerIds[i mod workers]. A pure function of the list, so every copy computes the same map.
  function initialShardMap(workerIds, o) {
    if (!Array.isArray(workerIds) || !workerIds.length) throw fail('BAD_ARGUMENT', 'initialShardMap needs a non-empty list of worker ids');
    const map = { version: 0, fromTick: (o && o.fromTick) || 0, shards: {}, workers: {}, takeover: {}, slotMapRev: (o && o.slotMapRev) || 0 };
    for (let i = 0; i < shardsCount(); i++) map.shards[i] = { owner: workerIds[i % workerIds.length], prevOwner: null, handedAt: 0 };
    for (const w of workerIds) map.workers[w] = { state: 'live' };
    return map;
  }
  function initialSlotMap() { return { revision: 0, slotsCount: slotsCount(), shardsCount: shardsCount(), slotsPerShard: slotsPerShard(), moved: {}, locks: {} }; }

  async function read(key) { const r = await (await kv()).get(key); return r ? { revision: r.revision, map: r.value } : null; }
  async function write(key, map, o, counter) {
    o = o || {};
    if (o.expectRevision === undefined) throw fail('BAD_ARGUMENT', 'Writing a map needs expectRevision (the revision you read; 0 to create)');
    wholeNumber(o.expectRevision, 'expectRevision');
    if (o.epoch !== undefined) wholeNumber(o.epoch, 'epoch');
    const k = await kv();
    // Build 77 [OURS - gap-fill]: a coordinator copy passes its fencing epoch. The record then carries it as `coordEpoch`, and a write
    // whose epoch is lower than the stored one is refused with STALE_EPOCH (a deposed copy cannot write). Writes without an epoch
    // (the conductor) are unchanged and keep whatever coordEpoch the record they copied already had.
    const stamp = o.epoch === undefined ? {} : { coordEpoch: o.epoch };
    if (o.expectRevision === 0) { // create: the record must not exist yet
      const next = Object.assign({}, map, stamp, { [counter]: 1 });
      return { revision: await k.create(key, next), map: next };
    }
    const cur = await k.get(key);
    if (!cur || cur.revision !== o.expectRevision) throw fail('STALE_REVISION', 'Stale revision for ' + key + ': you hold ' + o.expectRevision + ', the store is at ' + (cur ? cur.revision : 'nothing'));
    if (o.epoch !== undefined && (cur.value.coordEpoch || 0) > o.epoch) throw fail('STALE_EPOCH', 'Stale epoch for ' + key + ': you hold ' + o.epoch + ', the record was written at ' + cur.value.coordEpoch);
    const next = Object.assign({}, map, stamp, { [counter]: (cur.value[counter] || 0) + 1 }); // one more than what is stored, whatever the caller sent
    return { revision: await k.update(key, next, o.expectRevision), map: next };
  }

  async function getShardMap() { return read(SHARDS_KEY); }
  async function setShardMap(map, o) { return write(SHARDS_KEY, map, o, 'version'); }
  async function getSlotMap() { const r = await read(SLOTS_KEY); if (r) slotCache = r.map; return r; }
  async function setSlotMap(map, o) { const r = await write(SLOTS_KEY, map, o, 'revision'); slotCache = r.map; return r; }
  async function getMapVersion() { const r = await getShardMap(); return r ? r.map.version : 0; }

  // First start: write both records if they are missing. Returns { shards, slots } (each { revision, map }, existing or new).
  async function initMaps(workerIds, o) {
    const out = {};
    out.slots = await getSlotMap() || await setSlotMap(initialSlotMap(), { expectRevision: 0 }).catch(async e => { if (e.code !== 'STALE_REVISION') throw e; return getSlotMap(); });
    out.shards = await getShardMap() || await setShardMap(initialShardMap(workerIds, Object.assign({}, o, { slotMapRev: out.slots.map.revision })), { expectRevision: 0 }).catch(async e => { if (e.code !== 'STALE_REVISION') throw e; return getShardMap(); });
    return out;
  }

  return { slotOf, shardOf, defaultShardOf, slotsOfShard, slotsPerShard, initialShardMap, initialSlotMap, getShardMap, setShardMap, getSlotMap, setSlotMap, getMapVersion, initMaps };
}

module.exports = { createMaps, openMapBucket };
