'use strict';
// Only deterministic combat data crosses the process boundary. v8 preserves
// typed arrays, Infinity and shared references; executable hooks never cross it.
const v8 = require('node:v8');
const fs = require('node:fs');
const zlib = require('node:zlib');
const {Sim, mulberry32} = require('../sim');
const {assert, exact, hash, hashBytes} = require('./protocol');
const BUILD = hashBytes(Buffer.concat([fs.readFileSync(require.resolve('../sim')), fs.readFileSync(require.resolve('../data/combat-data')), fs.readFileSync(require.resolve('../ship-store')), fs.readFileSync(__filename), fs.readFileSync(require.resolve('./worker-runtime')), fs.readFileSync(require.resolve('./deployment')), fs.readFileSync(require.resolve('./mining')), fs.readFileSync(require.resolve('./sortie'))]));
const NODE = `${process.versions.node}/${process.versions.v8}`;
// v2: data is base64(gzip level 1 of the v8 bytes). Lossless: the restored state is built from the exact same bytes. Almost all of
// a checkpoint is a pool of mostly empty projectile slots, so this shrinks it about 25x for under 0.3 ms. The decompressed size is
// bounded so a corrupt or hostile blob cannot exhaust memory.
// v3 (build 58): untouched projectile slots are not stored. A slot whose fields all equal a freshly grown slot is rebuilt by the
// same Sim.prototype._growPool code on restore; any slot that was ever used is stored whole. The pool was ~95% of the bytes and
// most of the v8.deserialize time. Lossless: field values are compared with Object.is, and the free list is stored as before.
const SCHEMA = 'circular-worker-checkpoint-v3';
const POOL_KEYS = (() => { const t = {projectiles:[],_free:[]}; Sim.prototype._growPool.call(t,1); return Object.keys(t.projectiles[0]); })();
const POOL_FRESH = (() => { const t = {projectiles:[],_free:[]}; Sim.prototype._growPool.call(t,1); return t.projectiles[0]; })();
function untouchedSlot(p, i) {
  const keys = Object.keys(p);
  if (keys.length !== POOL_KEYS.length) return false;
  for (let k = 0; k < keys.length; k++) {
    const key = keys[k];
    if (key !== POOL_KEYS[k]) return false;
    if (!Object.is(p[key], key === 'i' ? i : POOL_FRESH[key])) return false;
  }
  return true;
}
function packPool(projectiles) {
  const used = [];
  for (let i = 0; i < projectiles.length; i++) if (!untouchedSlot(projectiles[i], i)) used.push(projectiles[i]);
  return {size:projectiles.length, used};
}
function unpackPool(packed) {
  assert(packed && Number.isInteger(packed.size) && Array.isArray(packed.used),'INVALID_CHECKPOINT');
  const t = {projectiles:[],_free:[]};
  Sim.prototype._growPool.call(t,packed.size);
  assert(t.projectiles.length === packed.size,'INVALID_CHECKPOINT');
  for (const p of packed.used) { assert(Number.isInteger(p?.i) && p.i >= 0 && p.i < packed.size,'INVALID_CHECKPOINT'); t.projectiles[p.i] = p; }
  return t.projectiles;
}
const MAX_RAW_BYTES = 64 * 1024 * 1024;
const OMIT = new Set(['rng','units','ships','grid','gridNow','frame','_fires','_charges','_deaths','_gridLive','weatherHooks','_growPool','profile','prof']);

function ownProjectileSlots(sim, shard, count) {
  sim._free = sim._free.filter(i => i % count === shard);
  sim._growPool = function(n) {
    const grew = Sim.prototype._growPool.call(this,n);
    this._free = this._free.filter(i => i % count === shard);
    return grew;
  };
}
function rebuildGrids(sim) {
  for (const grid of [sim.grid,sim.gridNow]) {
    grid.clear();
    for (const u of sim.units) if (u.state === 'alive') grid.insert(u.id,u.x,u.y);
  }
  sim._gridLive = false;
}
function saveCheckpoint(sim, cursor) {
  assert(sim && sim.mode === 'circular' && !sim.weatherHooks,'UNSUPPORTED_MODE');
  const props = {};
  for (const [k,value] of Object.entries(sim)) if (!OMIT.has(k)) {
    assert(typeof value !== 'function','UNSUPPORTED_CHECKPOINT_DATA');
    props[k] = k === 'projectiles' ? packPool(value) : value;
  }
  const units = sim.units.map(u => {
    const values = {};
    for (const [k,value] of Object.entries(u)) if (k !== 'rng' && k !== 'guns') values[k] = value;
    return {values,rngState:u.rng.state(),guns:u.guns.map(g => g === u ? null : g)};
  });
  const data = zlib.gzipSync(v8.serialize({props,units,rngState:sim.rng.state()}),{level:1}).toString('base64');
  const body = {schema:SCHEMA,build:BUILD,node:NODE,cursor,data};
  return {...body,dataHash:hash(body)};
}
function checkpointBytes(checkpoint) {
  assert(typeof checkpoint.data === 'string','INVALID_CHECKPOINT');
  const bytes = Buffer.from(checkpoint.data,'base64');
  assert(bytes.toString('base64') === checkpoint.data,'INVALID_CHECKPOINT');
  try { return zlib.gunzipSync(bytes,{maxOutputLength:MAX_RAW_BYTES}); } catch { assert(false,'INVALID_CHECKPOINT'); }
}
function restoreCheckpoint(checkpoint) {
  exact(checkpoint,['schema','build','node','cursor','data','dataHash']);
  const {dataHash,...body} = checkpoint;
  assert(checkpoint.schema === SCHEMA && checkpoint.build === BUILD && checkpoint.node === NODE,'INCOMPATIBLE_CHECKPOINT');
  assert(hash(body) === dataHash,'CHECKPOINT_HASH_MISMATCH');
  const {props,units,rngState} = v8.deserialize(checkpointBytes(checkpoint));
  assert(props.mode === 'circular' && !props.weatherHooks,'UNSUPPORTED_MODE');
  // The constructor supplies genuine Grid instances; no unit creation is replayed.
  // Build 73: ships are restored by their saved ids (sim.units = ... re-keys the id store), never by array position.
  const sim = new Sim(props.seed,props.T,[],{mode:'circular',dropSeats:[]});
  Object.assign(sim,props);
  sim.projectiles = unpackPool(props.projectiles);
  sim.units = units.map(item => {
    const u = item.values;
    u.rng = mulberry32(0); u.rng.setState(item.rngState);
    u.guns = item.guns.map(g => g === null ? u : g);
    return u;
  });
  sim.rng.setState(rngState);
  // Build 73: any worker count (workers.count), not only 2.
  assert(sim.shardConfig && Number.isInteger(sim.shardConfig.count) && sim.shardConfig.count >= 1 && sim.shardConfig.shard < sim.shardConfig.count,'INVALID_CHECKPOINT');
  ownProjectileSlots(sim,sim.shardConfig.shard,sim.shardConfig.count);
  rebuildGrids(sim);
  sim.profile = true; sim.prof = {};
  return sim;
}
module.exports = {saveCheckpoint,restoreCheckpoint,checkpointBytes,ownProjectileSlots,rebuildGrids};
