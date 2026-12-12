'use strict';
const {DatabaseSync}=require('node:sqlite');
const {mkdirSync}=require('node:fs');
const {join}=require('node:path');
const {randomUUID}=require('node:crypto');
const {performance}=require('node:perf_hooks');
const P=require('./protocol');
const {SEAT_LIMIT,WORKER_COUNT,SHARDS}=require('./scale');
const {restoreCheckpoint}=require('./checkpoint');
const {readRestorePoint}=require('./recorder');
const deployment=require('./deployment');
const mining=require('./mining');
const {isEconomic}=require('./intake');
const {mergeSlices,mergeOwners,mergeDeferred}=require('./slice-merge');
const SETTLE=require('./settle-config'); // build 65: AMANN_SETTLE=point|tick (when mining is settled in the cargo store)
// Build 62 (R2, docs/RECORDER_LEDGER_DESIGN_2026-12-07.md): with AMANN_RECORDER=on the recorder checks the restore points, so the
// conductor skips the per-tick checkpoint check (it still runs every AMANN_FRAME_CHECK_EVERY ticks, frame comparison included,
// and always on recovery), and saves a slim proposal: only what recovery reads (no frame, no worker inputs).
const REC=require('./recorder-config');
const LEAN=REC.SLIM; // r2 and on
const FRAME_POINTS=Math.max(1,Math.round((Number.parseInt(process.env.AMANN_FRAME_CHECK_EVERY,10)>=0?Number.parseInt(process.env.AMANN_FRAME_CHECK_EVERY,10):100)/REC.EVERY));
const FRAME_CHECK_EVERY=(v=>Number.isInteger(v)&&v>=0?v:100)(Number.parseInt(process.env.AMANN_FRAME_CHECK_EVERY,10));
const clone=v=>JSON.parse(P.canonical(v));
// The proposal and frame were already validated by canonical(p) before these copies are made, so the native clone is enough.
const fastClone=v=>structuredClone(v);
// Build 57: detail timing. It only measures and never changes a result. Set AMANN_DETAIL_TIMING=0 to turn it off.
// checkpoint.js is not edited, because its bytes are part of the checkpoint build fingerprint and saved worlds must keep
// loading. Instead, three library calls are timed, but only while this process is inside a checkpoint restore.
const DETAIL=process.env.AMANN_DETAIL_TIMING!=='0';
const detailSink={t:null};
if(DETAIL){
  const timeIn=(obj,name,key)=>{const f=obj[name];obj[name]=function(...a){const t=detailSink.t;if(!t)return f.apply(this,a);const s=performance.now();try{return f.apply(this,a);}finally{t[key]=(t[key]||0)+performance.now()-s;}};};
  timeIn(require('node:zlib'),'gunzipSync','vGunzipMs');timeIn(require('node:v8'),'deserialize','vDeserializeMs');timeIn(require('../sim').Sim.prototype,'_growPool','vProjectilePoolMs');
}
const unwrap=r=>{P.assert(r&&r.ok===true,r?.error||'UNAVAILABLE');return r.result;};

// This is a durable transaction boundary for the existing two-worker loop.
// A proposal is immutable and reaches disk before the journal can commit it.
function createCoordinator({directory,journal,requestWorker,cargo,epoch=1,effectProvider=()=>[],onEpochChange=async()=>{},proposalRing=process.env.AMANN_PROPOSAL_RING,idleMaintenance=process.env.AMANN_IDLE_MAINTENANCE==='1',walEvery=Number(process.env.AMANN_WAL_EVERY)||4,
  bufferedIntake=process.env.AMANN_BUFFERED_INTAKE==='1',maxPendingCommands=Number(process.env.AMANN_MAX_PENDING_COMMANDS)||4096,onCommitted=null,clock=null}) {
  // M1: clock = a clock-conductor (circular/clock-conductor.js) when AMANN_TICK=clock. Without it the conductor tick runs as before.
  P.assert(!clock||REC.R3,'CLOCK_NEEDS_RECORDER');
  P.integer(epoch,1); mkdirSync(directory,{recursive:true});
  const db=new DatabaseSync(join(directory,'coordinator.sqlite'));
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;
    CREATE TABLE IF NOT EXISTS world (id INTEGER PRIMARY KEY CHECK(id=1), record TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS authority (id INTEGER PRIMARY KEY CHECK(id=1), epoch INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS proposals (hash TEXT PRIMARY KEY, record TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS physics_commands (id INTEGER PRIMARY KEY AUTOINCREMENT, record TEXT NOT NULL, status TEXT NOT NULL, attempt INTEGER);
    CREATE INDEX IF NOT EXISTS physics_commands_queued_idx ON physics_commands(id) WHERE status='QUEUED';
    CREATE INDEX IF NOT EXISTS physics_commands_bound_idx ON physics_commands(attempt) WHERE status='BOUND';`);
  // Idle maintenance (off unless AMANN_IDLE_MAINTENANCE=1): the proposal ring prune and the WAL flush are moved out of the tick.
  // The conductor calls maintenance() after the frame is published, in the idle gap before the next tick, and each call runs at
  // most ONE task so the two never coincide. SQLite's own automatic flush becomes a large safety net (about 16 MB).
  if (idleMaintenance) db.exec('PRAGMA wal_autocheckpoint=4000; PRAGMA journal_size_limit=67108864;');
  let ticksSincePrune=0, ticksSinceFlush=0, lastMaintenance=null;
  let world=null, ready=false, busy=false, lastStepMetrics=null;
  let leanAttempt=0; // R3: worker attempt numbers (the journal keeps its own for value ticks)
  let clockResume=true; // M1: the first clock tick after a start or a recovery carries the world's owners and claims (workers hold no slices yet)
  // Build 65 (section 8 of the MassDrift design): the clock tick message carries the economy only when it changed (and on resume), and
  // the economy goes to the gateways only when it changed (and once after a start or recovery).
  let economyDirty=true, economyAnnounce=true;
  // Build 65 (AMANN_SETTLE=point): mining grants wait here, keyed holdId|crystalId, until the restore point (or until the same tick has
  // another value effect).
  const mineTally=new Map();
  // Build 66 (section 9.2): in point mode the tick no longer awaits any value transaction. It puts {frames, key, inputHashes} on this serial
  // queue; one background loop takes the items in order, computes the effects against the economy as it is when the item's turn comes,
  // tallies the mining and runs the transactions. world.economy is updated (and marked dirty) when a transaction commits.
  const valueQueue=[]; let valueRunning=null,valueHalt=false,valueGen=0,valueSoon=false,valueFault=null,valueCurrent=null,closed=false;
  const stat={tx:0,txMs:0,ticksWithValue:0,items:0,effectsSeen:0,miningDropped:0,valueDropped:0,valueFailures:0,tallyMax:0,ageMaxMs:0,clockFailures:0,valueWaits:0,valueWaitMs:0};
  // Build 67: a full value queue makes the tick wait (push back) instead of dropping value work. Waiters are released as items leave.
  const valueRoom=[];const releaseValueRoom=()=>{while(valueRoom.length&&(valueQueue.length<SETTLE.VALUE_QUEUE_MAX||valueHalt||closed))valueRoom.shift()();};
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  // Command intake (AMANN_BUFFERED_INTAKE=1). Movement and combat commands are frequent and replaceable: they wait in a bounded
  // memory buffer and are written to disk with the tick's own bind transaction, so a thousand commands cost one disk commit
  // per tick instead of one each. Economic commands (market, hangar, docking, orbital sales) are still written durably, with a
  // full fsync, the moment they are accepted. One counter hands out ids, so arrival order is kept across both kinds.
  // If the server dies, buffered movement/combat commands from the last tick (under 75 ms) are lost; economic ones are not.
  let nextCommandId=Math.max(db.prepare('SELECT COALESCE(MAX(id),0) m FROM physics_commands').get().m,(db.prepare("SELECT seq FROM sqlite_sequence WHERE name='physics_commands'").get()||{seq:0}).seq)+1;
  const pendingCommands=[], intakeStats={buffered:0,immediate:0,droppedOverflow:0};
  // Optional bounded proposal ring (off unless AMANN_PROPOSAL_RING or the option is set). Recovery only reads the
  // proposal of the latest committed tick, which is always the newest row right after its acknowledgement.
  // The ring never drops below 2 so the committed proposal and one fallback always survive. Journal receipts are untouched.
  const ringSize=Number(proposalRing)>0?Math.max(2,Math.floor(Number(proposalRing))):0;
  // Pruning runs once per ring length (not every tick), so the table holds at most 2*ring-1 rows and the delete cost is amortized.
  let sinceRingPrune=0;
  const pruneNow=()=>{db.prepare('DELETE FROM proposals WHERE rowid<=(SELECT MAX(rowid) FROM proposals)-?').run(ringSize);};
  const pruneRing=()=>{if(!ringSize||++sinceRingPrune<ringSize)return;sinceRingPrune=0;try{pruneNow();}catch{}};
  function maintenance() {
    if(!idleMaintenance||busy)return null;
    let task=null;
    if(ticksSinceFlush>=walEvery)task='flush';else if(ringSize&&ticksSincePrune>=ringSize)task='prune';
    if(!task)return null;
    const start=performance.now();
    try{if(task==='flush'){db.exec('PRAGMA wal_checkpoint(PASSIVE)');ticksSinceFlush=0;}else{pruneNow();ticksSincePrune=0;}}
    catch(e){lastMaintenance={task,ms:+(performance.now()-start).toFixed(3),error:e.message};return lastMaintenance;}
    return lastMaintenance={task,ms:+(performance.now()-start).toFixed(3)};
  }
  const ctx=()=>({role:'conductor',senderId:'conductor',authorityEpoch:epoch});
  const initial=()=>{const r=db.prepare('SELECT record FROM world WHERE id=1').get();return r?JSON.parse(r.record):null;};
  const proposal=digest=>{P.digest(digest);const r=db.prepare('SELECT record FROM proposals WHERE hash=?').get(digest);P.assert(r,'MISSING_CHECKPOINT');const p=JSON.parse(r.record);P.assert(P.hash(p)===digest,'CHECKPOINT_HASH_MISMATCH');return p;};
  // t (optional): a timing object. Keys ending in Ms are summed over both shards; vShard0Ms and vShard1Ms are per shard.
  function validateCheckpoints(p,frames=null,t=null) {
    P.assert(Array.isArray(p.checkpoints)&&p.checkpoints.length===WORKER_COUNT,'INVALID_CHECKPOINT_SET');
    for (const shard of SHARDS) {
      const checkpoint=p.checkpoints[shard];
      if(p.tick===0&&checkpoint===null)continue;
      const shardStart=t?performance.now():0;let at=shardStart;
      const lap=k=>{if(!t)return;const n=performance.now();t[k]=(t[k]||0)+(n-at);at=n;};
      P.assert(checkpoint?.cursor&&P.canonical(checkpoint.cursor)===P.canonical({roundId:p.roundId,tick:p.tick,shard,count:WORKER_COUNT}),'CHECKPOINT_CURSOR_MISMATCH');
      lap('vCursorMs');
      if(t){t.vCheckpointChars=(t.vCheckpointChars||0)+(checkpoint.data?.length||0);detailSink.t=t;}
      let sim;try{sim=restoreCheckpoint(checkpoint);}finally{detailSink.t=null;}
      lap('vRestoreMs');
      P.assert(sim.tick===p.tick&&sim.shardConfig.shard===shard&&sim.shardConfig.count===WORKER_COUNT,'CHECKPOINT_CURSOR_MISMATCH');
      const roster=deployment.manifest(p.settings,p.roundId);
      P.assert(sim.units.length===roster.length&&sim.units.every((u,i)=>u.id===roster[i].id&&u.owner===roster[i].owner&&u.cls===roster[i].cls&&sim.shardOwns(u.id)===(roster[i].worker===shard)),'CHECKPOINT_ROSTER_MISMATCH'); // build 73: matched by ship id
      lap('vRosterMs');
      if(p.settings.deployment)deployment.validate(sim,p.settings,p.roundId);
      lap('vDeploymentMs');
      P.assert(sim.projectiles.filter(x=>x.active).every(x=>x.i%WORKER_COUNT===shard),'PROJECTILE_OWNER_MISMATCH');
      lap('vProjectileOwnerMs');
      if(frames){
        const f=frames[shard],wire=v=>JSON.parse(JSON.stringify(v));
        const events=sim.events.filter(e=>e.unit===undefined||sim.shardOwns(e.unit));
        const snap=sim.snapshot(events);
        const expected={mining:mining.view(sim),deployment:deployment.view(sim),owners:sim.shardOwnedState(),units:snap.units.flatMap((a,i)=>sim.shardOwns(i)?[[i,a]]:[]),proj:snap.proj,projIdx:snap.projIdx,claims:sim.shardClaims,head:sim._snapHead(events)};
        lap('vSnapshotMs');
        for(const [key,value]of Object.entries(expected)){P.assert(P.canonical(f[key])===P.canonical(wire(value)),'FRAME_CHECKPOINT_MISMATCH');lap('vCompare_'+key+'Ms');}
      }
      if(t)t['vShard'+shard+'Ms']=(t['vShard'+shard+'Ms']||0)+performance.now()-shardStart;
    }
    if(t){
      // Restore time not spent in gunzip, v8.deserialize or the projectile pool: hash check, base64, Sim constructor, grids.
      if(t.vRestoreMs!==undefined)t.vRestoreOtherMs=Math.max(0,t.vRestoreMs-(t.vGunzipMs||0)-(t.vDeserializeMs||0)-(t.vProjectilePoolMs||0));
      for(const k in t)if(k[0]==='v'&&k.endsWith('Ms'))t[k]=+t[k].toFixed(3);
    }
  }
  function phase(reply,status,key,inputHash,shard) {
    const r=unwrap(reply);
    P.assert(reply.status===status&&P.canonical(r.key)===P.canonical(key)&&r.inputHash===inputHash,'WORKER_REPLY_MISMATCH');
    if(status==='APPLIED'&&world.settings.deployment){
      const expected=deployment.manifest(world.settings).filter(s=>s.worker===shard).map(s=>s.id);
      P.assert(Array.isArray(r.owners)&&P.canonical(r.owners.map(u=>u.id))===P.canonical(expected),'OWNER_MISMATCH');
    }
    if(status==='CALCULATED')checkCalculated(r.frame,shard,key);
    return r;
  }
  // The checks on one worker's calculated frame (a slice, in clock mode).
  function checkCalculated(f,shard,key) {
    P.assert(f&&f.shard===shard&&f.tick===key.tick&&f.head?.tick===key.tick+1,'WORKER_REPLY_MISMATCH');
    const expected=deployment.manifest(world.settings).filter(s=>s.worker===shard).map(s=>s.id);
    P.assert(Array.isArray(f.owners)&&P.canonical(f.owners.map(u=>u.id).sort((a,b)=>a-b))===P.canonical(expected),'OWNER_MISMATCH');
    P.assert(Array.isArray(f.units)&&P.canonical(f.units.map(u=>u[0]).sort((a,b)=>a-b))===P.canonical(expected),'OWNER_MISMATCH');
  }
  const view=p=>fastClone({roundId:p.roundId,settings:p.settings,tick:p.tick,global:p.global,deferred:p.deferred,checkpoints:p.checkpoints,economy:p.economy??null});
  // Build 66: every journal call is awaited (the journal can be its own process; an in-process journal answers at once and awaiting that is free).
  const acknowledge=async t=>unwrap(await journal.acknowledgeWorkers({roundId:t.roundId,tick:t.tick,attemptSeq:t.attemptSeq,phase:t.decision==='COMMIT'?'FINALIZE':'ROLLBACK'},ctx()));
  const unfenced=()=>{};
  async function deliver(t,fence=unfenced) {
    if(!t.delivery)return;
    fence();
    const receipt=await cargo.decide(t.delivery);unwrap(receipt);
    fence();
    unwrap(await journal.ackDelivery({txId:t.delivery.txId,economicSeq:t.delivery.economicSeq,receiptHash:P.hash(receipt),receipt},ctx()));
  }
  async function recover() {
    P.assert(!busy,'BUSY'); busy=true; ready=false;
    try {
      // Build 66: let the value transaction in flight finish (or abandon it if its service is gone), then drop the rest of the queue and the
      // mining tally. They are never settled: recovery rewinds the ships to a restore point, so settling would let the same ore be mined twice.
      await haltValue();valueFault=null;
      const base=initial();if(!base){world=null;return null;}
      const prior=db.prepare('SELECT epoch FROM authority WHERE id=1').get();
      epoch=Math.max(epoch,prior?.epoch??0)+1;
      db.prepare('INSERT INTO authority VALUES(1,?) ON CONFLICT(id) DO UPDATE SET epoch=excluded.epoch').run(epoch);
      await onEpochChange(epoch);
      const state=unwrap(await journal.recover());
      for(const t of state.undecided) unwrap(await journal.decideTick({roundId:t.roundId,tick:t.tick,attemptSeq:t.attemptSeq,decision:'ABORT',preparedHash:null,result:null},ctx()));
      const pending=unwrap(await journal.recover());
      const last=unwrap(await journal.latestCommitted());
      // R3: restore from the recorder's newest checked restore point (at most about a second old); with none yet, from tick 0.
      // Value is not rolled back: the economy is read from the cargo store below, and effects carry asset revisions.
      let restored;
      if(REC.R3){const point=readRestorePoint(join(directory,'recorder.sqlite'),base.roundId);restored=point?view({...point,economy:null}):base;}
      else restored=last?view(proposal(last.checkpointHash)):base;
      validateCheckpoints(restored);
      for(const t of pending.pending)await deliver(t);
      // A fresh authority fences old in-flight traffic. Restoring both snapshots
      // acknowledges the durable decision even when old attempt caches are gone.
      await Promise.all(SHARDS.map(async shard=>{
        const reply=await requestWorker(shard,'restore',{epoch,roundId:restored.roundId,tick:restored.tick,checkpoint:restored.checkpoints[shard]});
        const r=unwrap(reply);
        P.assert(reply.status==='RESTORED'&&r.epoch===epoch&&r.roundId===restored.roundId&&r.tick===restored.tick&&r.shard===shard,'WORKER_REPLY_MISMATCH');
      }));
      for(const t of unwrap(await journal.recover()).awaitingWorkers){
        await acknowledge(t);
        db.prepare('UPDATE physics_commands SET status=? WHERE attempt=? AND status=?').run(t.decision==='COMMIT'?'COMPLETED':'REJECTED',t.attemptSeq,'BOUND');
      }
      // Also cover a crash after journal worker ACK but before command completion.
      db.prepare("UPDATE physics_commands SET status='REJECTED' WHERE status='BOUND'").run();
      if(last&&!REC.R3){const p=proposal(last.checkpointHash);for(const id of p.commandIds)db.prepare("UPDATE physics_commands SET status='COMPLETED' WHERE id=?").run(id);}
      // Build 65: the mining tally is DROPPED on recovery, never settled (haltValue above). Recovery rewinds the ships to the newest restore
      // point, and every tally entry is mining done after the last settlement. Settling it and then rewinding would let the same ore be
      // mined twice; dropping it loses at most about a second of mining (owner accepted).
      world=restored;clockResume=true;economyDirty=true;economyAnnounce=true;
      if(world.settings.mining){unwrap(await cargo.bootstrap(mining.fixture(world.settings,world.roundId)));world.economy=unwrap(await cargo.snapshot({roundId:world.roundId}));}
      valueHalt=false;
      ready=true;return view(world);
    } finally {busy=false;}
  }
  async function start(settings) {
    P.assert(settings?.mode==='circular','UNSUPPORTED_MODE');
    P.assert(settings.radiation==='uniform-matched-v1'&&!Object.keys(settings).some(k=>/weather/i.test(k)),'UNSUPPORTED_WEATHER');
    P.assert(Array.isArray(settings.dropSeats)&&settings.dropSeats.length>=1&&settings.dropSeats.length<=SEAT_LIMIT,'INVALID_SEATS');
    settings.dropSeats.forEach(s=>P.integer(s,0,SEAT_LIMIT-1));P.assert(new Set(settings.dropSeats).size===settings.dropSeats.length,'INVALID_SEATS');
    if(settings.deployment)deployment.config(settings.deployment);
    if(settings.mining)mining.validate(settings);
    P.integer(settings.seed,0,0xffffffff);P.assert(Number.isFinite(settings.overrides?.tickRate??30)&&(settings.overrides?.tickRate??30)>0,'INVALID_TIMESTEP');
    const saved=initial();
    if(saved)P.assert(P.canonical(saved.settings)===P.canonical(settings),'ACTIVE_WORLD');
    else {const base={roundId:randomUUID(),settings:clone(settings),tick:0,global:[],deferred:[],checkpoints:SHARDS.map(()=>null)};db.prepare('INSERT INTO world VALUES(1,?)').run(P.canonical(base));}
    if(ready)return view(world);
    return recover();
  }
  // Build 63 value path, shared by the conductor tick (stepR3) and the clock tick (stepClock): the conductor reads the workers'
  // frames, computes mining effects, and only when there are effects runs the journal and cargo two-phase path.
  // Build 65: with AMANN_SETTLE=point (the default) mining effects wait in a tally and settle once per restore point; AMANN_SETTLE=tick
  // is the build 64 path (valueTickEach, inside the tick). Build 66: in point mode the tick only enqueues (enqueueValue), see processValueItem.
  const EFFECT_LIMIT=128; // the journal's limit of effects in one transaction
  const notMine=e=>e.kind!=='mine';
  const numberEffects=(list,key)=>{const ordinals={};for(const e of list){e.order.ordinal=ordinals[e.workerId]||0;ordinals[e.workerId]=e.order.ordinal+1;e.effectId=P.hid('fx',[key.roundId,key.tick,key.attemptSeq,e.workerId,e.order.ordinal]);}return list;};
  // One value transaction under its own journal attempt: allocate, prepare, outcome, cargo prepare, decision, delivery.
  // build(econKey) returns the effects numbered with that attempt (effect ids contain the attempt number).
  // fence() is called before every step; the background loop uses it to stop an abandoned transaction (it throws VALUE_ABANDONED).
  async function commitTx({roundId,tick,inputHashes,checkpointHash,build,mark,fence=unfenced}) {
    fence();
    const allocation=unwrap(await journal.allocateAttempt({v:1,allocationId:randomUUID(),roundId,tick,commandSeqs:[],hasEconomy:false},ctx()));
    const econKey={epoch,roundId,tick,attemptSeq:allocation.attemptSeq};
    const effects=await build(econKey);fence();
    unwrap(await journal.prepareTick({allocationId:allocation.allocationId,input:{commandSeqs:[],dtMicros:Math.round(1e6/(world?.settings?.overrides?.tickRate??30)),weatherVersion:0,workerInputHashes:Object.fromEntries(SHARDS.map(s=>['worker-'+s,inputHashes[s]]))},txn:null},ctx()));fence();
    const outcome=unwrap(await journal.attachOutcome({allocationId:allocation.allocationId,effects,checkpointHash},ctx()));
    mark('journalOutcomeMs');fence();
    const result=outcome.txn?unwrap(await cargo.prepare(outcome.txn)):null;
    mark('cargoPrepareMs');fence();
    const decision=unwrap(await journal.decideTick({roundId:econKey.roundId,tick:econKey.tick,attemptSeq:econKey.attemptSeq,decision:'COMMIT',preparedHash:result?.preparedHash??null,result},ctx()));
    mark('journalDecisionMs');
    await deliver(decision,fence);mark('cargoDeliveryMs');
    return {result,econKey};
  }
  // AMANN_SETTLE=tick: build 64 (also used when there is no mining: the effect provider path).
  async function valueTickEach({frames,key,inputHashes,p,mark,timing}) {
    const mined=!!world.settings.mining,effects=mined?mining.effects(frames,key,world.economy):await effectProvider(frames,key);
    let result=null,econKey=null,txMs=0;
    if(effects.length){
      // Value moves on this tick: the journal records it under its own attempt number (effect ids use that number).
      const t0=performance.now();
      ({result,econKey}=await commitTx({roundId:world.roundId,tick:world.tick,inputHashes,checkpointHash:P.hash({roundId:p.roundId,tick:p.tick,inputHashes}),mark,
        build:k=>mined?mining.effects(frames,k,world.economy):effectProvider(frames,k)}));
      txMs=performance.now()-t0;
    }
    timing.valueTx=effects.length?1:0;timing.valueTxMs=+txMs.toFixed(3);timing.mineTally=0;timing.miningDropped=0;
    stat.effectsSeen+=effects.length;stat.items++;if(effects.length){stat.tx++;stat.txMs+=txMs;stat.ticksWithValue++;}
    return {result,econKey,economy:mined?mining.committed(world.economy,result):world.economy,changed:!!result};
  }
  function addToTally(e) {
    const k=e.holdId+'|'+e.crystalId,t=mineTally.get(k);
    if(t)t.requested+=e.requested;
    else mineTally.set(k,{holdId:e.holdId,crystalId:e.crystalId,grantId:e.grantId,workerId:e.workerId,shipUid:e.order.shipUid,requested:e.requested});
  }
  // Settle the whole tally as value transactions (one, unless it holds more than the journal takes in one transaction). Each
  // entry becomes one mine effect with the summed request and the CURRENT revisions of its crystal and hold; the cargo store clamps each
  // grant to the crystal's stock and the hold's free space. An entry whose hold is no longer on the SURFACE, or whose crystal is gone,
  // is dropped and counted. Every transaction is acknowledged here, so the next transaction can follow under the next attempt.
  // onCommit(economy) is called after each transaction (the value loop updates world.economy there).
  async function settleTally({roundId,tick,economy,inputHashes,mark=()=>{},fence=unfenced,onCommit=()=>{}}) {
    let econ=economy,tx=0,txMs=0,dropped=0;
    while(mineTally.size){
      const assets=new Map(econ.assets.map(a=>[a.assetId,a])),valid=[];
      for(const [k,t] of [...mineTally]){
        const h=assets.get(t.holdId),c=assets.get(t.crystalId);
        if(!h||!c||h.status!=='SURFACE'||!['LIVE','DEPLETED'].includes(c.status)){mineTally.delete(k);dropped++;continue;}
        valid.push({k,t,h,c});
      }
      if(!valid.length)break;
      valid.sort((a,b)=>a.t.shipUid<b.t.shipUid?-1:a.t.shipUid>b.t.shipUid?1:a.t.crystalId<b.t.crystalId?-1:a.t.crystalId>b.t.crystalId?1:0);
      const batch=valid.slice(0,EFFECT_LIMIT),t0=performance.now();
      const {result,econKey}=await commitTx({roundId,tick,inputHashes,checkpointHash:P.hash({roundId,tick,inputHashes,settle:true}),mark,fence,
        build:k=>numberEffects(batch.map(({t,h,c})=>({kind:'mine',workerId:t.workerId,order:{commandSeq:0,shipUid:t.shipUid,ordinal:0},crystalId:t.crystalId,holdId:t.holdId,grantId:t.grantId,requested:t.requested,crystalRevision:c.revision,holdRevision:h.revision})),k)});
      await acknowledge({...econKey,decision:'COMMIT'});
      txMs+=performance.now()-t0;tx++;
      for(const {k} of batch)mineTally.delete(k);
      econ=mining.committed(econ,result);onCommit(econ);
    }
    return {economy:econ,tx,txMs,dropped};
  }
  // AMANN_SETTLE=point (build 66): one queue item = one tick's frames. Runs outside the tick, one item at a time.
  //   mine effects go to the tally; everything else is a value transaction of its own, after the tally; the tally also settles when the
  //   NEXT tick is a restore point. Effects are computed now, against the economy as it is now, so an event the economy already shows
  //   (deploy is emitted on every tick until it does) is not applied twice.
  async function processValueItem(item,gen) {
    const fence=()=>{if(gen!==valueGen)throw Object.assign(Error('VALUE_ABANDONED'),{code:'VALUE_ABANDONED'});};
    const {frames,key,inputHashes,timing}=item;
    if(!world||world.roundId!==key.roundId||!world.economy)return;
    const laps={};let prev=performance.now();
    const lap=name=>{const n=performance.now();laps[name]=+((laps[name]||0)+n-prev).toFixed(3);prev=n;};
    let econ=world.economy,tx=0,txMs=0,dropped=0;
    const adopt=e=>{econ=e;world.economy=e;economyDirty=true;}; // the workers and gateways get it with the next tick
    const all=mining.effects(frames,key,econ),others=all.filter(notMine),later=[];
    stat.effectsSeen+=all.length;
    const assets=new Map(econ.assets.map(a=>[a.assetId,a]));
    // A contact on a hold that is not on the SURFACE yet (a ship released this tick, its deploy effect is in `others`) is tallied after
    // the deploy: in build 64 the deploy and the mine shared one transaction, and settling it first would drop the grant.
    for(const e of all)if(e.kind==='mine'){if(others.length&&assets.get(e.holdId)?.status!=='SURFACE')later.push(e);else addToTally(e);}
    stat.tallyMax=Math.max(stat.tallyMax,mineTally.size);
    const settle=async()=>{const s=await settleTally({roundId:key.roundId,tick:key.tick,economy:econ,inputHashes,mark:lap,fence,onCommit:adopt});tx+=s.tx;txMs+=s.txMs;dropped+=s.dropped;fence();};
    // The tally lands before this tick's other value effects (the cargo store wants the hold on the SURFACE for mine and checks exact
    // revisions, so it must land before a dock or a loss), and on the restore-point tick (the tick that produces a restore point).
    if(others.length){
      if(mineTally.size)await settle();
      // After a halt (recovery) the tick's other effects are dropped: a recovery rewinds the world and these events are emitted again.
      if(!valueHalt){
        // The tick's other effects are recomputed against the economy after the settlement, under the journal's attempt number.
        const t0=performance.now();
        const {result,econKey}=await commitTx({roundId:key.roundId,tick:key.tick,inputHashes,checkpointHash:P.hash({roundId:key.roundId,tick:key.tick+1,inputHashes}),mark:lap,fence,
          build:k=>numberEffects(mining.effects(frames,k,econ).filter(notMine),k)});
        await acknowledge({...econKey,decision:'COMMIT'});fence();
        txMs+=performance.now()-t0;tx++;
        adopt(mining.committed(econ,result));
        for(const e of later)addToTally(e);
      }
    }
    if(mineTally.size&&REC.isPoint(key.tick+1)&&!valueHalt)await settle();
    stat.items++;stat.tx+=tx;stat.txMs+=txMs;if(tx)stat.ticksWithValue++;stat.miningDropped+=dropped;
    // The tick's metrics object is updated in place (it was handed out when the tick ended).
    timing.valueTx=tx;timing.valueTxMs=+txMs.toFixed(3);timing.mineTally=mineTally.size;timing.miningDropped=dropped;timing.valueLaps=laps;
  }
  async function drainValue(gen) {
    while(valueQueue.length&&!valueHalt&&gen===valueGen){
      const item=valueQueue.shift();valueCurrent=item;releaseValueRoom();
      stat.ageMaxMs=Math.max(stat.ageMaxMs,performance.now()-item.at);
      try{await processValueItem(item,gen);}
      catch(e){
        if(gen!==valueGen||closed||e?.code==='VALUE_ABANDONED')return; // abandoned by a recovery (or shut down): its result no longer matters
        // A failure stops the loop; the next tick fails on it and the caller runs recovery (which drops the queue and the tally).
        stat.valueFailures++;valueFault=e;valueHalt=true;
        console.error('VALUE FAILURE at tick '+item.key.tick+': '+(e?.message||e));
        return;
      }
      finally{if(valueCurrent===item)valueCurrent=null;}
    }
  }
  function scheduleValue() {
    if(valueRunning||valueSoon||valueHalt||closed||!valueQueue.length)return;
    valueSoon=true;
    setImmediate(()=>{ // after the messages already waiting in this turn of the event loop: the tick that enqueued it has returned
      valueSoon=false;
      if(valueRunning||valueHalt||closed||!valueQueue.length)return;
      const run=drainValue(valueGen).finally(()=>{if(valueRunning===run)valueRunning=null;scheduleValue();});
      valueRunning=run;
    });
  }
  // frames: this tick's worker frames. Only what mining.effects reads is kept (not the units and projectiles), so a long queue stays small.
  async function enqueueValue(frames,key,inputHashes,timing) {
    const slim=frames.map(f=>({shard:f.shard,deployment:f.deployment,head:{events:(f.head?.events||[]).filter(e=>e.type==='dropReleased')},mining:f.mining}));
    if(valueQueue.length>=SETTLE.VALUE_QUEUE_MAX&&!valueHalt&&!closed){
      // Full: never drop value. The tick waits here until the background loop takes an item (or a recovery/shutdown halts the queue).
      const t0=performance.now();stat.valueWaits++;
      console.error('VALUE QUEUE FULL ('+SETTLE.VALUE_QUEUE_MAX+'): tick '+key.tick+' waits for room');
      scheduleValue();
      await new Promise(r=>valueRoom.push(r));
      stat.valueWaitMs+=performance.now()-t0;
    }
    timing.valueTx=0;timing.valueTxMs=0;timing.mineTally=mineTally.size;timing.miningDropped=0;
    valueQueue.push({frames:slim,key,inputHashes,timing,at:performance.now()});
    scheduleValue();
  }
  // Recovery and shutdown: stop taking items, let the transaction in flight finish (or abandon it after AMANN_VALUE_ABANDON_MS, e.g. its
  // service is gone), then drop the rest of the queue and the mining tally. Dropped, never settled (see recover()).
  async function haltValue() {
    valueHalt=true;releaseValueRoom();
    if(valueQueue.length){stat.valueDropped+=valueQueue.length;valueQueue.length=0;}
    const run=valueRunning;
    if(run){let timer;await Promise.race([run.catch(()=>{}),new Promise(r=>{timer=setTimeout(r,SETTLE.VALUE_ABANDON_MS);})]);clearTimeout(timer);}
    valueGen++;valueRunning=null;valueCurrent=null; // a step of an abandoned transaction stops at its next fence
    if(mineTally.size){stat.miningDropped+=mineTally.size;mineTally.clear();}
  }
  const failOnValue=()=>{if(valueFault){const e=valueFault;valueFault=null;ready=false;throw e;}};
  // Waits until the value queue is empty and nothing is in flight (checks, and tests that read the economy after a tick).
  async function valueIdle() {
    for(let i=0;i<200000;i++){
      if(valueFault||valueHalt||(!valueQueue.length&&!valueRunning&&!valueSoon))return;
      await new Promise(r=>setImmediate(r));
    }
    throw Error('VALUE_QUEUE_STUCK');
  }
  // Counters since start (the conductor turns them into per-second numbers). reset: start a new window for the maxima.
  function valueStats(reset=false) {
    const now=performance.now(),waiting=valueQueue.length?now-valueQueue[0].at:0,flight=valueCurrent?now-valueCurrent.at:0;
    const out={...stat,queue:valueQueue.length+(valueCurrent?1:0),queueMaxAgeMs:+Math.max(stat.ageMaxMs,waiting,flight).toFixed(1),mineTally:mineTally.size,settle:SETTLE.MODE};
    if(reset){stat.ageMaxMs=0;stat.tallyMax=mineTally.size;}
    return out;
  }
  function valueTick(args) { return valueTickEach(args); }
  // Orderly shutdown: nothing is settled. A restart rewinds to the newest restore point, so settling the tally at shutdown would let the
  // ore mined since then be mined again; the queue and the tally are dropped (at most about a second of mining).
  async function flushValue() { await haltValue(); return false; }
  function enqueue(command) {
    P.assert(initial(),'NOT_STARTED');P.assert(command&&typeof command.type==='string','INVALID_COMMAND');
    const record=P.canonical(command),id=nextCommandId++;
    if(bufferedIntake&&!isEconomic(command.type)){
      if(pendingCommands.length>=maxPendingCommands){pendingCommands.shift();intakeStats.droppedOverflow++;}
      pendingCommands.push({id,record,buffered:true});intakeStats.buffered++;return id;
    }
    db.prepare("INSERT INTO physics_commands(id,record,status,attempt) VALUES(?,?,'QUEUED',NULL)").run(id,record);intakeStats.immediate++;
    return id;
  }
  async function step(arg) {
    if(clock)return stepClock(arg);
    if(REC.R3)return stepR3(arg);
    return stepOld(arg);
  }
  async function stepOld({seats,aiEnabled=false}) {
    P.assert(ready&&world,'RECOVERY_REQUIRED');P.assert(!busy,'BUSY');P.assert(aiEnabled===false,'AI_NOT_SUPPORTED');
    P.assert(Array.isArray(seats),'INVALID_SEATS');seats.forEach(s=>{P.integer(s,0,SEAT_LIMIT-1);P.assert(world.settings.dropSeats.includes(s),'INVALID_SEATS');});
    busy=true;
    const timing={},startTime=performance.now();let previous=startTime,subAt=startTime;
    const mark=name=>{const now=performance.now();timing[name]=+(now-previous).toFixed(3);previous=now;subAt=now;};
    // Build 57: finer laps inside a stage (they do not move the stage marks).
    const sub=name=>{if(!DETAIL)return;const now=performance.now();timing[name]=+(now-subAt).toFixed(3);subAt=now;};
    try {
      const allocation=unwrap(await journal.allocateAttempt({v:1,allocationId:randomUUID(),roundId:world.roundId,tick:world.tick,commandSeqs:[],hasEconomy:false},ctx()));
      const key={epoch,roundId:world.roundId,tick:world.tick,attemptSeq:allocation.attemptSeq};
      sub('jAllocateMs');
      const buffered=pendingCommands.splice(0);
      const queued=db.prepare("SELECT id,record FROM physics_commands WHERE status='QUEUED' ORDER BY id").all();
      const commands=buffered.length?queued.concat(buffered).sort((a,b)=>a.id-b.id):queued;
      if(commands.length){
        db.exec('BEGIN IMMEDIATE');
        try{
          for(const c of commands){
            if(c.buffered)db.prepare("INSERT INTO physics_commands(id,record,status,attempt) VALUES(?,?,'BOUND',?)").run(c.id,c.record,key.attemptSeq);
            else db.prepare("UPDATE physics_commands SET status='BOUND',attempt=? WHERE id=?").run(key.attemptSeq,c.id);
          }
          db.exec('COMMIT');
        }catch(e){db.exec('ROLLBACK');pendingCommands.unshift(...buffered);throw e;}
      }
      sub('jCommandBindMs');
      const inputs=SHARDS.map(shard=>({init:world.tick===0?world.settings:null,seats:clone(seats),ghosts:world.global.filter(u=>deployment.ownerFor(world.settings,u.id)!==shard),hits:world.deferred.filter(h=>deployment.ownerFor(world.settings,h.target)===shard),commands:commands.map(c=>JSON.parse(c.record)).filter(c=>!Number.isInteger(c.unit)||deployment.ownerFor(world.settings,c.unit)===shard),aiEnabled:false,...(world.settings.mining?{economy:clone(world.economy)}:{})}));
      sub('jInputBuildMs');
      const inputHashes=inputs.map(P.hash);
      sub('jInputHashMs');
      unwrap(await journal.prepareTick({allocationId:allocation.allocationId,input:{commandSeqs:[],dtMicros:Math.round(1e6/(world.settings.overrides?.tickRate??30)),weatherVersion:0,workerInputHashes:Object.fromEntries(SHARDS.map(s=>['worker-'+s,inputHashes[s]]))},txn:null},ctx())); // build 73: every worker (was worker-0 and worker-1 only)
      sub('jPrepareTickMs');
      mark('journalAllocatePrepareMs');
      const applied=await Promise.all(inputs.map(async(input,shard)=>phase(await requestWorker(shard,'apply',{key,input,inputHash:inputHashes[shard]}),'APPLIED',key,inputHashes[shard],shard)));
      // Publish release/death state across the existing APPLY barrier before
      // either worker calculates projectile contacts. No extra physics loop.
      const calculationGhosts=world.settings.deployment?SHARDS.map(shard=>SHARDS.filter(o=>o!==shard).flatMap(o=>applied[o].owners)):null;
      mark('workerApplyMs');
      const results=await Promise.all(SHARDS.map(async shard=>phase(await requestWorker(shard,'calculate',{key,inputHash:inputHashes[shard],...(calculationGhosts?{ghosts:calculationGhosts[shard]}:{})}),'CALCULATED',key,inputHashes[shard],shard)));
      mark('workerCalculateMs');
      const frames=results.map(r=>r.frame);
      // M1: the merge lives in slice-merge.js (one copy; the gateway uses it too in AMANN_TICK=clock).
      const {owners,deferred,frame}=mergeSlices(frames,world.settings); timing.alive=owners.filter(u=>u.state==='alive').length;for(const f of frames){const k='worker'+f.shard;timing[k+'StepMs']=+(Number(f.stepMs)||0).toFixed(3);timing[k+'ThinkMs']=+(Number(f.thinkMs)||0).toFixed(3);}
      const p={settings:world.settings,roundId:world.roundId,tick:world.tick+1,global:owners,deferred,checkpoints:results.map(r=>r.checkpoint),frame,commandIds:commands.map(c=>c.id),inputs,key,inputHashes,calculationGhosts,economy:world.economy??null};
      mark('mergeMs');
      if(!LEAN||(FRAME_CHECK_EVERY>0&&p.tick%FRAME_CHECK_EVERY===0))validateCheckpoints(p,frames,DETAIL?timing:null);
      mark('validateCheckpointsMs');
      const stored=LEAN?{settings:p.settings,roundId:p.roundId,tick:p.tick,global:p.global,deferred:p.deferred,checkpoints:p.checkpoints,commandIds:p.commandIds,key:p.key,inputHashes:p.inputHashes,economy:p.economy}:p;
      const record=P.canonical(stored);sub('pCanonicalMs');const digest=P.hashBytes(record);sub('pHashMs');db.prepare('INSERT OR IGNORE INTO proposals VALUES(?,?)').run(digest,record);sub('pInsertMs');
      timing.proposalBytes=Buffer.byteLength(record);mark('proposalWriteMs');
      const outcome=unwrap(await journal.attachOutcome({allocationId:allocation.allocationId,effects:world.settings.mining?mining.effects(frames,key,world.economy):await effectProvider(frames,key),checkpointHash:digest},ctx()));
      mark('journalOutcomeMs');
      const result=outcome.txn?unwrap(await cargo.prepare(outcome.txn)):null;
      mark('cargoPrepareMs');
      const decision=unwrap(await journal.decideTick({roundId:key.roundId,tick:key.tick,attemptSeq:key.attemptSeq,decision:'COMMIT',preparedHash:result?.preparedHash??null,result},ctx()));
      mark('journalDecisionMs');
      await deliver(decision);mark('cargoDeliveryMs');
      await Promise.all(SHARDS.map(async shard=>phase(await requestWorker(shard,'finalize',{key,inputHash:inputHashes[shard]}),'FINALIZED',key,inputHashes[shard],shard)));
      mark('workerFinalizeMs');
      await acknowledge({...key,decision:'COMMIT'});sub('jAckMs');
      // Build 62: one transaction (one disk sync) for all of the tick's commands, not one sync per command.
      if(commands.length){
        const done=db.prepare("UPDATE physics_commands SET status='COMPLETED' WHERE id=?");
        db.exec('BEGIN IMMEDIATE');
        try{for(const c of commands)done.run(c.id);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
      }
      sub('jCommandCompleteMs');
      mark('journalAckMs');if(idleMaintenance){ticksSincePrune++;ticksSinceFlush++;}else pruneRing();mark('ringPruneMs');
      world=view(p);
      // Build R1: hand the committed tick to the recorder hook. It must never fail or slow the tick.
      if(onCommitted){try{onCommitted({p,commands});}catch{}}
      if(world.settings.mining){world.economy=mining.committed(world.economy,result);frame.mining=mining.presentation(world.settings,world.roundId,world.economy,frames);}
      const resultFrame=fastClone(frame);mark('publishPreparationMs');timing.totalMs=+(performance.now()-startTime).toFixed(3);lastStepMetrics=timing;return resultFrame;
    } catch(e){ready=false;throw e;} finally {busy=false;}
  }
  // Build 63 (R3, AMANN_RECORDER=on). Differences from step(): no journal and no proposal on ticks that move no value; the
  // workers return a checkpoint only on restore-point ticks; movement and combat commands never touch the disk (lost on a
  // crash, owner decision 2026-12-07); durable (economic) commands are still bound and completed on disk. On a tick with
  // value effects the journal and cargo run the same two-phase path as before, under the journal's own attempt number.
  async function stepR3({seats,aiEnabled=false}) {
    failOnValue(); // build 66: a failure of the background value loop fails the next tick, and the caller recovers
    P.assert(ready&&world,'RECOVERY_REQUIRED');P.assert(!busy,'BUSY');P.assert(aiEnabled===false,'AI_NOT_SUPPORTED');
    P.assert(Array.isArray(seats),'INVALID_SEATS');seats.forEach(s=>{P.integer(s,0,SEAT_LIMIT-1);P.assert(world.settings.dropSeats.includes(s),'INVALID_SEATS');});
    busy=true;
    const timing={},startTime=performance.now();let previous=startTime,subAt=startTime;
    const mark=name=>{const now=performance.now();timing[name]=+(now-previous).toFixed(3);previous=now;subAt=now;};
    // Build 57: finer laps inside a stage (they do not move the stage marks).
    const sub=name=>{if(!DETAIL)return;const now=performance.now();timing[name]=+(now-subAt).toFixed(3);subAt=now;};
    try {
      const key={epoch,roundId:world.roundId,tick:world.tick,attemptSeq:++leanAttempt};
      const buffered=pendingCommands.splice(0);
      const queued=db.prepare("SELECT id,record FROM physics_commands WHERE status='QUEUED' ORDER BY id").all();
      const commands=buffered.length?queued.concat(buffered).sort((a,b)=>a.id-b.id):queued;
      if(queued.length){
        db.exec('BEGIN IMMEDIATE');
        try{for(const c of queued)db.prepare("UPDATE physics_commands SET status='BOUND',attempt=? WHERE id=?").run(key.attemptSeq,c.id);db.exec('COMMIT');}
        catch(e){db.exec('ROLLBACK');pendingCommands.unshift(...buffered);throw e;}
      }
      sub('jCommandBindMs');
      const inputs=SHARDS.map(shard=>({init:world.tick===0?world.settings:null,seats:clone(seats),ghosts:world.global.filter(u=>deployment.ownerFor(world.settings,u.id)!==shard),hits:world.deferred.filter(h=>deployment.ownerFor(world.settings,h.target)===shard),commands:commands.map(c=>JSON.parse(c.record)).filter(c=>!Number.isInteger(c.unit)||deployment.ownerFor(world.settings,c.unit)===shard),aiEnabled:false,...(world.settings.mining?{economy:clone(world.economy)}:{})}));
      sub('jInputBuildMs');
      const inputHashes=inputs.map(P.hash);
      sub('jInputHashMs');
      mark('commandBindMs');
      const applied=await Promise.all(inputs.map(async(input,shard)=>phase(await requestWorker(shard,'apply',{key,input,inputHash:inputHashes[shard]}),'APPLIED',key,inputHashes[shard],shard)));
      // Publish release/death state across the existing APPLY barrier before
      // either worker calculates projectile contacts. No extra physics loop.
      const calculationGhosts=world.settings.deployment?SHARDS.map(shard=>SHARDS.filter(o=>o!==shard).flatMap(o=>applied[o].owners)):null;
      mark('workerApplyMs');
      const results=await Promise.all(SHARDS.map(async shard=>phase(await requestWorker(shard,'calculate',{key,inputHash:inputHashes[shard],...(calculationGhosts?{ghosts:calculationGhosts[shard]}:{})}),'CALCULATED',key,inputHashes[shard],shard)));
      mark('workerCalculateMs');
      const frames=results.map(r=>r.frame);
      // M1: the merge lives in slice-merge.js (one copy; the gateway uses it too in AMANN_TICK=clock).
      const {owners,deferred,frame}=mergeSlices(frames,world.settings); timing.alive=owners.filter(u=>u.state==='alive').length;for(const f of frames){const k='worker'+f.shard;timing[k+'StepMs']=+(Number(f.stepMs)||0).toFixed(3);timing[k+'ThinkMs']=+(Number(f.thinkMs)||0).toFixed(3);}
      const p={settings:world.settings,roundId:world.roundId,tick:world.tick+1,global:owners,deferred,checkpoints:results.map(r=>r.checkpoint),frame,commandIds:commands.map(c=>c.id),inputs,key,inputHashes,calculationGhosts,economy:world.economy??null};
      mark('mergeMs');
      // Full check (frame comparison included) on every FRAME_POINTS-th restore point; the recorder checks every restore point.
      if(p.checkpoints.every(c=>c)&&FRAME_CHECK_EVERY>0&&Math.floor(p.tick/REC.EVERY)%FRAME_POINTS===0)validateCheckpoints(p,frames,DETAIL?timing:null);
      mark('validateCheckpointsMs');
      // Build 66: in point mode the tick does not wait for the value path; it puts its frames on the value queue.
      const queued_=world.settings.mining&&SETTLE.POINT;
      let econKey=null,econAfter=p.economy;
      if(queued_)await enqueueValue(frames,key,inputHashes,timing);
      else ({econKey,economy:econAfter}=await valueTickEach({frames,key,inputHashes,p,mark,timing}));
      await Promise.all(SHARDS.map(async shard=>phase(await requestWorker(shard,'finalize',{key,inputHash:inputHashes[shard]}),'FINALIZED',key,inputHashes[shard],shard)));
      mark('workerFinalizeMs');
      if(econKey)await acknowledge({...econKey,decision:'COMMIT'});sub('jAckMs');
      // Build 62: one transaction (one disk sync) for all of the tick's commands, not one sync per command.
      if(queued.length){
        const done=db.prepare("UPDATE physics_commands SET status='COMPLETED' WHERE id=?");
        db.exec('BEGIN IMMEDIATE');
        try{for(const c of queued)done.run(c.id);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
      }
      sub('jCommandCompleteMs');
      mark('journalAckMs');if(idleMaintenance)ticksSinceFlush++;
      const liveEconomy=world.economy; // the value loop may have committed since p was built; world=view(p) must not bring the old economy back
      world=view(p);
      // Build R1: hand the committed tick to the recorder hook. It must never fail or slow the tick.
      if(onCommitted){try{onCommitted({p,commands});}catch{}}
      if(world.settings.mining){world.economy=queued_?liveEconomy:(econAfter!==p.economy?econAfter:world.economy);frame.mining=mining.presentation(world.settings,world.roundId,world.economy,frames);}
      const resultFrame=fastClone(frame);mark('publishPreparationMs');timing.totalMs=+(performance.now()-startTime).toFixed(3);lastStepMetrics=timing;return resultFrame;
    } catch(e){ready=false;throw e;} finally {busy=false;}
  }
  // M1 (AMANN_TICK=clock, docs/MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md section 7). The conductor is a clock: it publishes the tick,
  // waits for the workers' acknowledgements, reads their slices, and does the value path and the recorder record. It builds no
  // worker input, hashes none, merges no frames, clones no frame and publishes no state.full (the gateway merges the slices).
  // Any failure (an error ack, a missing acknowledgement, a bad slice) throws, and the caller runs today's recovery.
  async function stepClock({seats,aiEnabled=false}) {
    failOnValue(); // build 66: a failure of the background value loop fails the next tick, and the caller recovers
    P.assert(ready&&world,'RECOVERY_REQUIRED');P.assert(!busy,'BUSY');P.assert(aiEnabled===false,'AI_NOT_SUPPORTED');
    P.assert(Array.isArray(seats),'INVALID_SEATS');seats.forEach(s=>{P.integer(s,0,SEAT_LIMIT-1);P.assert(world.settings.dropSeats.includes(s),'INVALID_SEATS');});
    busy=true;
    const timing={},startTime=performance.now();let previous=startTime,subAt=startTime;
    const mark=name=>{const now=performance.now();timing[name]=+(now-previous).toFixed(3);previous=now;subAt=now;};
    const sub=name=>{if(!DETAIL)return;const now=performance.now();timing[name]=+(now-subAt).toFixed(3);subAt=now;};
    let where='start',failTick=world.tick;const firstTick=clockResume;
    try {
      // Worker attempt key: the tick number plus one (a failed tick is never retried; recovery restores instead).
      const key={epoch,roundId:world.roundId,tick:world.tick,attemptSeq:world.tick+1},bindSeq=++leanAttempt;
      const buffered=pendingCommands.splice(0);
      const queued=db.prepare("SELECT id,record FROM physics_commands WHERE status='QUEUED' ORDER BY id").all();
      const commands=buffered.length?queued.concat(buffered).sort((a,b)=>a.id-b.id):queued;
      if(queued.length){
        db.exec('BEGIN IMMEDIATE');
        try{for(const c of queued)db.prepare("UPDATE physics_commands SET status='BOUND',attempt=? WHERE id=?").run(bindSeq,c.id);db.exec('COMMIT');}
        catch(e){db.exec('ROLLBACK');pendingCommands.unshift(...buffered);throw e;}
      }
      sub('jCommandBindMs');mark('commandBindMs');
      // Build 66 (point mode): the value loop updates world.economy in the background and marks it dirty; the gateways get it here,
      // before the tick, labelled as the economy of tick+1 (the one a frame of this tick shows), and the workers with the tick message.
      const queued_=world.settings.mining&&SETTLE.POINT;
      if(queued_&&(economyDirty||economyAnnounce)){clock.publishEconomy({epoch,roundId:world.roundId,tick:key.tick+1,economy:world.economy});economyAnnounce=false;}
      // 1-2. Publish the tick. Intake stays here until M2, so the commands ride on the tick message; each worker keeps its own.
      // The first tick after a start or a recovery waits AMANN_ACK_FIRST_TIMEOUT_MS (every worker builds its world on it).
      where='publish';
      const round=clock.start({epoch,roundId:world.roundId,tick:key.tick,attemptSeq:key.attemptSeq,phase:'apply',seats,
        init:world.tick===0?world.settings:null,commands:commands.map(c=>JSON.parse(c.record)),
        ...(world.settings.mining&&economyDirty?{economy:world.economy}:{}),
        ...(clockResume?{resume:{settings:world.settings,global:world.global,deferred:world.deferred}}:{})},{first:firstTick});
      clockResume=false;economyDirty=false;
      // 3. Wait for every apply ack, then give the halfway signal and wait for every calculate ack.
      where='apply';
      const applyAcks=await round.applyAcks();mark('clockApplyWaitMs');
      where='calculate';
      const calcAcks=await round.calculate();mark('clockCalculateWaitMs');
      // 4. Read the workers' slices for this tick, like any other reader.
      where='slices';
      const frames=await round.slices();
      frames.forEach((f,shard)=>{checkCalculated(f,shard,key);P.assert(f.inputHash===applyAcks[shard].inputHash,'WORKER_REPLY_MISMATCH');});
      const owners=mergeOwners(frames),deferred=mergeDeferred(frames);
      timing.alive=owners.filter(u=>u.state==='alive').length;
      for(const f of frames){const k='worker'+f.shard;timing[k+'StepMs']=+(Number(f.stepMs)||0).toFixed(3);timing[k+'ThinkMs']=+(Number(f.thinkMs)||0).toFixed(3);}
      for(const shard of SHARDS){const a=applyAcks[shard],c=calcAcks[shard],k='worker'+shard;timing[k+'ApplyMs']=+(Number(a.applyMs)||0).toFixed(3);timing[k+'CalculateMs']=+(Number(c.calculateMs)||0).toFixed(3);timing[k+'SliceWaitMs']=+((Number(a.sliceWaitMs)||0)+(Number(c.sliceWaitMs)||0)).toFixed(3);}
      const inputHashes=applyAcks.map(a=>a.inputHash);
      // Restore-point ticks carry each worker's checkpoint hash in its ack; the recorder holds the checkpoint itself (the worker sent it).
      const point=REC.isPoint(world.tick+1);
      if(point)P.assert(calcAcks.every(a=>typeof a.dataHash==='string'),'CHECKPOINT_MISSING');
      const p={settings:world.settings,roundId:world.roundId,tick:world.tick+1,global:owners,deferred,checkpoints:calcAcks.map(a=>point?{dataHash:a.dataHash}:null),commandIds:commands.map(c=>c.id),key,inputHashes,economy:world.economy??null};
      mark('sliceReadMs');
      // Value path (temporary until M5): the same journal and cargo path as the conductor tick; nothing on disk when no value moves.
      // Build 66: in point mode the tick only puts its frames on the value queue and does not wait.
      where='value';
      const valueStart=performance.now();
      let econKey=null,econAfter=p.economy,changed=false;
      if(queued_)await enqueueValue(frames,key,inputHashes,timing);
      else ({econKey,economy:econAfter,changed}=await valueTickEach({frames,key,inputHashes,p,mark,timing}));
      if(econKey)await acknowledge({...econKey,decision:'COMMIT'});
      {const now=performance.now();timing.valueMs=+(now-valueStart).toFixed(3);previous=now;subAt=now;}
      if(queued.length){
        const done=db.prepare("UPDATE physics_commands SET status='COMPLETED' WHERE id=?");
        db.exec('BEGIN IMMEDIATE');
        try{for(const c of queued)done.run(c.id);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
      }
      sub('jCommandCompleteMs');
      if(idleMaintenance)ticksSinceFlush++;
      mark('journalAckMs');
      const liveEconomy=world.economy; // the value loop may have committed since p was built; world=view(p) must not bring the old economy back
      world=view(p);
      // Build 65: the economy goes to the workers (next tick message) and to the gateways only when it changed, and once after a start or
      // a recovery; the gateway builds the mining presentation itself. AMANN_SETTLE=tick keeps build 64's message every tick, with the
      // presentation in `mining` (the build 64 check script reads it); the gateway ignores that field.
      // Build 66 (point mode): the economy is live (the value loop sets world.economy and economyDirty); it is announced at the next tick.
      if(world.settings.mining&&queued_)world.economy=liveEconomy;
      else if(world.settings.mining){
        if(econAfter!==p.economy)world.economy=econAfter;
        if(changed)economyDirty=true;
        if(SETTLE.TICK||changed||economyAnnounce){
          clock.publishEconomy({epoch,roundId:p.roundId,tick:p.tick,...(changed||economyAnnounce?{economy:world.economy}:{}),...(SETTLE.TICK?{mining:mining.presentation(world.settings,world.roundId,world.economy,frames)}:{})});
          economyAnnounce=false;
        }
      }
      mark('economyMs');
      // 5. Recorder: hand the committed tick over. It must never fail or slow the tick.
      if(onCommitted){try{onCommitted({p,commands});}catch{}}
      mark('recorderMs');
      timing.totalMs=+(performance.now()-startTime).toFixed(3);lastStepMetrics=timing;
      return {tick:p.tick,count:owners.length,alive:timing.alive,projectiles:frames.reduce((n,f)=>n+f.proj.length,0)};
    } catch(e){
      ready=false;
      // Build 66 (section 9.4): a failed clock tick is printed (tick, phase, missing workers) and counted; the caller then recovers.
      stat.clockFailures++;
      console.error('CLOCK FAILURE at tick '+failTick+(firstTick?' (first tick after a start or recovery)':'')+', phase '+where+': '+(e&&e.message||e));
      throw e;
    } finally {busy=false;}
  }
  return {start,recover,step,enqueue,current:()=>world?view(world):initial(),hasWorld:()=>!!world||!!initial(),currentTick:()=>world?.tick??initial()?.tick??0,lastStepMetrics:()=>lastStepMetrics?{...lastStepMetrics}:null,intakeStats:()=>({...intakeStats,pending:pendingCommands.length}),maintenance,lastMaintenance:()=>lastMaintenance,ownerEpoch:()=>epoch,flushValue,valueStats,valueIdle,close:()=>{closed=true;valueHalt=true;valueQueue.length=0;releaseValueRoom();db.close();}};
}
module.exports={createCoordinator};
