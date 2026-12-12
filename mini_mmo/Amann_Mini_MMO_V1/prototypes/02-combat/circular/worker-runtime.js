'use strict';
const {Sim} = require('../sim');
const P = require('./protocol');
const scale = require('./scale');
const deployment = require('./deployment');
const mining = require('./mining');
const sortie = require('./sortie');
const {saveCheckpoint,restoreCheckpoint,checkpointBytes,ownProjectileSlots,rebuildGrids} = require('./checkpoint');
const copy = value => structuredClone(value);
// Build 63 (R3, AMANN_RECORDER=on): a worker saves its checkpoint only on restore-point ticks (for the recorder), not every
// tick, and keeps no per-tick "before" copy. A failed tick is not rolled back here: the conductor restores every worker
// from the recorder's newest checked restore point instead.
const R3 = require('./recorder-config').R3, isPoint = require('./recorder-config').isPoint;

function createWorkerRuntime({shard,count=scale.WORKER_COUNT,epoch=1}) {
  P.assert(count === scale.WORKER_COUNT && Number.isInteger(shard) && shard >= 0 && shard < count,'INVALID_SHARD'); P.integer(epoch,1);
  let sim = null, roundId = null, tick = 0, active = null, lastAttempt = 0, restoreHash = null, restoredResult = null;
  const history = new Map();
  function trimHistory() {
    while (history.size > 8) {
      const [key,entry] = history.entries().next().value;
      if (entry === active) break;
      history.delete(key);
    }
  }
  const cursor = () => ({roundId,tick,shard,count});
  // The checkpoint calculated for tick N is exactly the state before tick N's successor is applied (finalize only advances the
  // counter). Reusing it avoids serializing, encoding and hashing the same state twice per tick. Set AMANN_VERIFY_BEFORE=1 to
  // compare it against a fresh save on every tick.
  let afterCheckpoint = null;
  const identity = key => P.canonical(key);
  function validateKey(key) {
    P.exact(key,['roundId','tick','attemptSeq','epoch']);
    P.id(key.roundId); P.integer(key.tick); P.integer(key.attemptSeq,1); P.integer(key.epoch,1);
    P.assert(key.epoch === epoch,'STALE_EPOCH');
    P.assert(roundId === null || key.roundId === roundId,'ROUND_MISMATCH');
  }
  function request(m,optional=[]) {
    P.exact(m,['key','inputHash'],optional); validateKey(m.key); P.digest(m.inputHash);
    const entry = history.get(identity(m.key));
    P.assert(entry,'UNKNOWN_ATTEMPT'); P.assert(entry.inputHash === m.inputHash,'INPUT_HASH_CONFLICT');
    return entry;
  }
  function guarded(fn) {
    return arg => { try { return copy(fn(arg)); } catch (e) { return P.fail(e.code || 'WORKER_ERROR'); } };
  }
  function initialize(settings,roundId) {
    P.assert(settings && settings.mode === 'circular','UNSUPPORTED_MODE');
    P.assert(settings.radiation === 'uniform-matched-v1','UNSUPPORTED_RADIATION');
    P.assert(!Object.keys(settings).some(k => /weather/i.test(k)),'UNSUPPORTED_WEATHER');
    P.assert(Array.isArray(settings.dropSeats) && settings.dropSeats.length > 0 && settings.dropSeats.length <= scale.SEAT_LIMIT,'INVALID_SEATS');
    settings.dropSeats.forEach(s => P.integer(s,0,scale.SEAT_LIMIT-1));
    P.assert(new Set(settings.dropSeats).size === settings.dropSeats.length,'INVALID_SEATS');
    P.integer(settings.seed,0,0xffffffff);
    const next = new Sim(settings.seed,settings.overrides || {},null,{mode:'circular',dropSeats:settings.deployment?[]:settings.dropSeats,seatLimit:scale.SEAT_LIMIT,teams:scale.TEAMS});
    P.assert(Number.isFinite(next.dt) && next.dt > 0,'INVALID_TIMESTEP');
    const owners=settings.deployment?deployment.initialize(next,settings,roundId):undefined;
    if(settings.mining)mining.initialize(next,settings,roundId);
    next.enableShard(shard,count,owners); ownProjectileSlots(next,shard,count);
    next.human = [true,true]; next.benchmarkNoAutonomy = true; next.profile = true; next.prof = {};
    return next;
  }
  const restore = guarded(m => {
    P.exact(m,['epoch','roundId','tick','checkpoint']);
    P.integer(m.epoch,1); P.id(m.roundId); P.integer(m.tick);
    P.assert(m.epoch >= epoch,'STALE_EPOCH');
    const fingerprint = P.hash(m);
    if (restoreHash === fingerprint) return restoredResult;
    P.assert(m.epoch > epoch || (roundId === null && !active),'RESTORE_CONFLICT');
    let next = null;
    if (m.checkpoint !== null) {
      const c = m.checkpoint.cursor;
      P.assert(c && c.roundId === m.roundId && c.tick === m.tick && c.shard === shard && c.count === count,'CHECKPOINT_CURSOR_MISMATCH');
      next = restoreCheckpoint(m.checkpoint);
    } else P.assert(m.tick === 0,'MISSING_CHECKPOINT');
    sim = next; epoch = m.epoch; roundId = m.roundId; tick = m.tick; afterCheckpoint = null;
    active = null; lastAttempt = 0; history.clear(); restoreHash = fingerprint;
    restoredResult = P.ok('RESTORED',{epoch,roundId,tick,shard});
    return restoredResult;
  });
  const apply = guarded(m => {
    P.exact(m,['key','input','inputHash']); validateKey(m.key); P.digest(m.inputHash);
    P.assert(P.hash(m.input) === m.inputHash,'INPUT_HASH_MISMATCH');
    const old = history.get(identity(m.key));
    if (old) {
      P.assert(old.inputHash === m.inputHash,'INPUT_HASH_CONFLICT');
      P.assert(old.phase !== 'ROLLED_BACK','ATTEMPT_ROLLED_BACK'); return old.applied;
    }
    P.assert(!active,'BUSY'); P.assert(m.key.tick === tick,'TICK_MISMATCH');
    P.assert(m.key.attemptSeq > lastAttempt,'STALE_ATTEMPT');
    const input = m.input;
    P.exact(input,['init','seats','ghosts','hits','commands','aiEnabled'],['economy']);
    P.assert(input.aiEnabled === false,'AI_NOT_SUPPORTED');
    for (const k of ['seats','ghosts','hits','commands']) P.assert(Array.isArray(input[k]));
    input.seats.forEach(s => P.integer(s,0,scale.SEAT_LIMIT-1));
    P.assert(input.init === null || (!sim && tick === 0),'ALREADY_INITIALIZED');
    let before = null;
    if (sim && !R3) {
      const reuse = afterCheckpoint && afterCheckpoint.cursor.roundId === roundId && afterCheckpoint.cursor.tick === tick
        && afterCheckpoint.cursor.shard === shard && afterCheckpoint.cursor.count === count;
      before = reuse ? afterCheckpoint : saveCheckpoint(sim,cursor());
      if (reuse && process.env.AMANN_VERIFY_BEFORE === '1') {
        const fresh = saveCheckpoint(sim,cursor());
        // Blob bytes are not canonical, so compare the decoded content (props, units, rng) and name what differs.
        if (fresh.data !== before.data) {
          const v8 = require('node:v8'), a = v8.deserialize(checkpointBytes(before)), b = v8.deserialize(checkpointBytes(fresh)), diff = [];
          for (const k of new Set([...Object.keys(a.props),...Object.keys(b.props)])) if (!v8.serialize(a.props[k]).equals(v8.serialize(b.props[k]))) diff.push('props.'+k);
          if (!v8.serialize(a.units).equals(v8.serialize(b.units))) diff.push('units');
          if (!v8.serialize(a.rngState).equals(v8.serialize(b.rngState))) diff.push('rngState');
          P.assert(diff.length === 0,'BEFORE_SNAPSHOT_MISMATCH:'+diff.join(','));
        }
      }
    }
    afterCheckpoint = null;
    const previousRound = roundId;
    try {
      if (input.init !== null) sim = initialize(input.init,m.key.roundId);
      P.assert(sim,'NOT_INITIALIZED');
      if(sim.mining)mining.accept(sim,input.economy);else P.assert(input.economy===undefined,'UNEXPECTED_ECONOMY');
      sim.shardApplyFrame(copy(input.ghosts),copy(input.hits));
      rebuildGrids(sim); // Commands can query grids before step rebuilds them.
      sim.setControllers(input.seats);
      for (const team of [0,1]) sim.setHuman(team,input.seats.some(s => sim.teamOfSeat(s) === team)); // build 73: team = seat mod roster.teams; the combat sides stay 0 and 1
      if(sim.sortie)sim.sortie.orders=[];
      for (const c of input.commands) {
        if (Number.isInteger(c.unit) && !sim.shardOwns(c.unit)) continue;
        if(!sortie.command(sim,c)&&!deployment.command(sim,c)&&!mining.command(sim,c))sim.command(copy(c));
      }
      deployment.beforeStep(sim);sortie.beforeStep(sim);
      roundId = m.key.roundId;
      active = {key:copy(m.key),inputHash:m.inputHash,before,phase:'APPLIED'};
      active.applied = P.ok('APPLIED',{key:active.key,inputHash:active.inputHash,...(sim.deployment?{owners:sim.shardOwnedState()}: {})});
      history.set(identity(m.key),active); lastAttempt = m.key.attemptSeq;
      return active.applied;
    } catch (e) { sim = before ? restoreCheckpoint(before) : null; roundId = previousRound; afterCheckpoint = null; throw e; } // R3: sim is null; the conductor restores
  });
  const calculate = guarded(m => {
    const entry = request(m,['ghosts']); P.assert(entry.phase !== 'ROLLED_BACK','ATTEMPT_ROLLED_BACK');
    const ghostHash=P.hash(m.ghosts??null);
    if(entry.calculateHash)P.assert(entry.calculateHash===ghostHash,'INPUT_HASH_CONFLICT');
    if (entry.calculated) return entry.calculated;
    P.assert(entry === active && entry.phase === 'APPLIED','PHASE_MISMATCH');
    if(sim.deployment){P.assert(Array.isArray(m.ghosts),'MISSING_DEPLOYMENT_GHOSTS');sim.shardApplyFrame(copy(m.ghosts),[]);}
    else P.assert(m.ghosts===undefined,'UNEXPECTED_DEPLOYMENT_GHOSTS');
    entry.calculateHash=ghostHash;
    entry.phase = 'CALCULATING'; // A thrown step requires rollback, never a second step.
    const start = process.hrtime.bigint(); sim.step();deployment.afterStep(sim);sortie.afterStep(sim);mining.step(sim);
    const stepMs = Number(process.hrtime.bigint()-start)/1e6;
    const snap = sim.snapshot(sim.events.filter(e => e.unit === undefined || sim.shardOwns(e.unit)));
    const frame = {shard,tick:m.key.tick,owners:sim.shardOwnedState(),
      units:snap.units.flatMap((arr,k) => { const id = sim.units[k].id; return sim.shardOwns(id) ? [[id,arr]] : []; }), // build 73: by ship id, not array position
      proj:snap.proj,projIdx:snap.projIdx,head:sim._snapHead(snap.events),
      mining:mining.view(sim),deployment:deployment.view(sim),claims:copy(sim.shardClaims),weather:{uniform:true},stepMs,thinkMs:sim.prof.think || 0};
    sim.prof = {};
    const checkpoint = !R3 || isPoint(tick+1) ? saveCheckpoint(sim,{...cursor(),tick:tick+1}) : null;
    entry.calculated = P.ok('CALCULATED',{key:entry.key,inputHash:entry.inputHash,frame:JSON.parse(JSON.stringify(frame)),checkpoint});
    entry.phase = 'CALCULATED'; return entry.calculated;
  });
  const finalize = guarded(m => {
    const entry = request(m);
    if (entry.finalized) return entry.finalized;
    P.assert(entry === active && entry.phase === 'CALCULATED','PHASE_MISMATCH');
    entry.phase = 'FINALIZED'; tick++; lastAttempt = 0; active = null; entry.before = null;
    afterCheckpoint = entry.calculated && entry.calculated.result ? entry.calculated.result.checkpoint : null;
    entry.finalized = P.ok('FINALIZED',{key:entry.key,inputHash:entry.inputHash}); trimHistory(); return entry.finalized;
  });
  const rollback = guarded(m => {
    const entry = request(m);
    if (entry.rolledBack) return entry.rolledBack;
    P.assert(entry === active && entry.phase !== 'FINALIZED','PHASE_MISMATCH');
    sim = entry.before ? restoreCheckpoint(entry.before) : null; afterCheckpoint = null;
    entry.phase = 'ROLLED_BACK'; active = null; entry.before = null;
    entry.rolledBack = P.ok('ROLLED_BACK',{key:entry.key,inputHash:entry.inputHash}); trimHistory(); return entry.rolledBack;
  });
  const status = guarded(() => P.ok('STATUS',{epoch,roundId,tick,shard,phase:active?.phase || 'IDLE',key:active?.key || null,inputHash:active?.inputHash || null}));
  return {restore,apply,calculate,finalize,rollback,status};
}
module.exports = {createWorkerRuntime};
