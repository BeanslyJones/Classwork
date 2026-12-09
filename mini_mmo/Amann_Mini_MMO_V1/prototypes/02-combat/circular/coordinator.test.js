'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {mkdtempSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {DatabaseSync}=require('node:sqlite');
const {createCoordinator}=require('./coordinator');
const {openJournal}=require('./journal');
const P=require('./protocol');
const settings={mode:'circular',seed:4242,dropSeats:[0,1],radiation:'uniform-matched-v1',overrides:{tickRate:30}};
function fixture(t,options={}){
  const directory=mkdtempSync(join(tmpdir(),'coordinator-'));
  const journal=openJournal(join(directory,'journal.sqlite'));
  const calls=[];let failure=null,transform=null;
  const runtimes=[0,1].map(shard=>require('./worker-runtime').createWorkerRuntime({shard}));
  const worker=async(shard,method,payload)=>{
    calls.push({shard,method,payload});
    if(failure?.(shard,method,payload))throw Error('interrupted');
    const response=runtimes[shard][method](payload);
    return transform?transform(shard,method,response):response;
  };
  const cargo={prepare:async()=>{throw Error('unexpected cargo prepare');},decide:async()=>{throw Error('unexpected cargo decide');}};
  let coordinator=createCoordinator({directory,journal,requestWorker:worker,cargo,...options});
  t.after(()=>{coordinator.close();journal.close();rmSync(directory,{recursive:true,force:true});});
  return {directory,journal,calls,cargo,get c(){return coordinator;},setFailure:f=>failure=f,setTransform:f=>transform=f,reopen(){coordinator.close();coordinator=createCoordinator({directory,journal,requestWorker:worker,cargo,...options});return coordinator;}};
}
test('empty effects commit without cargo and preserve original merged frame',async t=>{
  const f=fixture(t);await f.c.start(settings);const id=f.c.enqueue({type:'move',ctl:0,unit:0,x:1,y:2});assert.equal(id,1);
  const frame=await f.c.step({seats:[0,1]});assert.equal(frame.count,2);assert.equal(frame.full,true);assert.equal(frame.units.length,2);
  assert.equal(f.c.current().tick,1);assert.equal(f.calls.filter(c=>c.method==='finalize').length,2);
  assert.deepEqual(f.journal.recover().result,{undecided:[],pending:[],awaitingWorkers:[]});
  const db=new DatabaseSync(join(f.directory,'coordinator.sqlite'));assert.equal(db.prepare('SELECT status FROM physics_commands').get().status,'COMPLETED');db.close();
  await assert.rejects(f.c.start({...settings,seed:8}),/ACTIVE_WORLD/);
});
test('proposal is durable before COMMIT and fixed dt is independent of pacing',async t=>{
  const f=fixture(t);const decide=f.journal.decideTick;
  f.journal.decideTick=(p,ctx)=>{
    if(p.decision==='COMMIT'){
      const tick=f.journal.recover().result.undecided[0];const db=new DatabaseSync(join(f.directory,'coordinator.sqlite'));
      const proposal=JSON.parse(db.prepare('SELECT record FROM proposals WHERE hash=?').get(tick.checkpointHash).record);db.close();
      assert.equal(P.hash(proposal),tick.checkpointHash);assert.equal(tick.input.dtMicros,33333);assert.equal(tick.txn,null);
    }
    return decide(p,ctx);
  };
  await f.c.start(settings);await f.c.step({seats:[0]});
});
test('interrupted worker finalize never publishes and recovery restores committed proposal',async t=>{
  const f=fixture(t);await f.c.start(settings);f.c.enqueue({type:'move',ctl:0,unit:0});
  f.setFailure((s,m)=>s===1&&m==='finalize');await assert.rejects(f.c.step({seats:[0]}),/interrupted/);assert.equal(f.c.current().tick,0);
  assert.equal(f.journal.recover().result.awaitingWorkers.length,1);
  f.setFailure(null);await f.reopen().recover();assert.equal(f.c.current().tick,1);
  assert.equal(f.journal.recover().result.awaitingWorkers.length,0);
  const restores=f.calls.filter(c=>c.method==='restore').slice(-2);assert.ok(restores.every(c=>c.payload.tick===1));
  await f.c.step({seats:[0]});const applies=f.calls.filter(c=>c.method==='apply').slice(-2);assert.ok(applies.every(c=>c.payload.input.commands.length===0));
});
test('failed calculation aborts and rejects bound commands instead of replaying',async t=>{
  const f=fixture(t);await f.c.start(settings);f.c.enqueue({type:'move',ctl:0,unit:0});
  f.setFailure((s,m)=>s===1&&m==='calculate');await assert.rejects(f.c.step({seats:[0]}));f.setFailure(null);
  await f.reopen().recover();assert.equal(f.c.current().tick,0);await f.c.step({seats:[0]});
  assert.ok(f.calls.filter(c=>c.method==='apply').slice(-2).every(c=>c.payload.input.commands.length===0));
  const db=new DatabaseSync(join(f.directory,'coordinator.sqlite'));assert.equal(db.prepare('SELECT status FROM physics_commands').get().status,'REJECTED');db.close();
});
test('failed local outcome callback cannot publish a calculated frame',async t=>{
  const f=fixture(t,{effectProvider(){throw Error('callback failed');}});await f.c.start(settings);
  await assert.rejects(f.c.step({seats:[]}),/callback failed/);assert.equal(f.c.current().tick,0);assert.equal(f.calls.filter(c=>c.method==='finalize').length,0);
});
test('corrupted committed proposal fails closed before restoring workers',async t=>{
  const f=fixture(t);await f.c.start(settings);await f.c.step({seats:[]});
  const db=new DatabaseSync(join(f.directory,'coordinator.sqlite'));db.prepare("UPDATE proposals SET record='{}'").run();db.close();
  const count=f.calls.length;await assert.rejects(f.reopen().recover(),/CHECKPOINT_HASH_MISMATCH/);assert.equal(f.calls.length,count);
  await assert.rejects(f.c.step({seats:[]}),/RECOVERY_REQUIRED/);
});
test('pending cargo decision is delivered before restored state becomes publishable',async t=>{
  const f=fixture(t,{effectProvider:(_frames,key)=>[{kind:'mine',workerId:'worker-0',effectId:P.hid('fx',[key.roundId,key.tick,key.attemptSeq,'worker-0',0]),order:{commandSeq:0,shipUid:'ship-0',ordinal:0},crystalId:'C',holdId:'H',grantId:'G',requested:1,crystalRevision:0,holdRevision:0}]});
  let prepared,failDelivery=true,delivered=0;
  f.cargo.prepare=async txn=>{const body={txId:txn.txId,economicSeq:txn.economicSeq,semanticHash:P.hash(txn),effects:[],revisions:{}};prepared={...body,preparedHash:P.hash(body)};return P.ok('PREPARED',prepared);};
  f.cargo.decide=async d=>{if(failDelivery)throw Error('cargo disconnected');delivered++;const {v,...body}=d;return P.ok('COMMITTED',{...body,revision:1,effects:prepared.effects,revisions:{}},1);};
  await f.c.start(settings);await assert.rejects(f.c.step({seats:[]}),/cargo disconnected/);
  assert.equal(f.c.current().tick,0);assert.equal(f.calls.filter(c=>c.method==='finalize').length,0);assert.equal(f.journal.recover().result.pending.length,1);
  failDelivery=false;await f.reopen().recover();assert.equal(delivered,1);assert.equal(f.c.current().tick,1);assert.equal(f.journal.recover().result.pending.length,0);
});

for (const defect of ['key','hash','shard','owners','units','checkpoint','checkpoint-cursor','checkpoint-roster','frame-state','projectiles','claims']) test('rejects invalid worker '+defect+' before COMMIT or cargo prepare',async t=>{
  const f=fixture(t);await f.c.start(settings);
  f.setTransform((shard,method,response)=>{
    if(shard!==1||method!=='calculate')return response;
    const r=response.result;
    if(defect==='key')r.key.tick++;
    if(defect==='hash')r.inputHash='0'.repeat(64);
    if(defect==='shard')r.frame.shard=0;
    if(defect==='owners')r.frame.owners=[];
    if(defect==='units')r.frame.units=[];
    if(defect==='frame-state')r.frame.owners[0].x+=100;
    if(defect==='projectiles'){r.frame.projIdx=[0];r.frame.proj=[[]];}
    if(defect==='claims')r.frame.claims=[{target:0,damage:999}];
    if(defect==='checkpoint')r.checkpoint.data+='x';
    if(defect==='checkpoint-cursor')r.checkpoint.cursor.shard=0;
    if(defect==='checkpoint-roster'){
      const {restoreCheckpoint,saveCheckpoint}=require('./checkpoint');
      const sim=restoreCheckpoint(r.checkpoint);sim.units[0].owner=7;
      r.checkpoint=saveCheckpoint(sim,r.checkpoint.cursor);
    }
    return response;
  });
  await assert.rejects(f.c.step({seats:[0,1]}));
  assert.equal(f.journal.latestCommitted().result,null);
  assert.equal(f.c.current().tick,0);
  assert.equal(f.calls.filter(c=>c.method==='finalize').length,0);
  f.setTransform(null);await f.c.recover();await f.c.step({seats:[0,1]});
  assert.equal(f.c.current().tick,1);
});

test('wrong finalization receipt leaves committed tick pending worker acknowledgement',async t=>{
  const f=fixture(t);await f.c.start(settings);
  f.setTransform((s,m,r)=>{if(s===1&&m==='finalize')r.result.key.epoch++;return r;});
  await assert.rejects(f.c.step({seats:[0,1]}),/WORKER_REPLY_MISMATCH/);
  assert.equal(f.journal.recover().result.awaitingWorkers.length,1);
  assert.equal(f.c.current().tick,0);
  f.setTransform(null);await f.c.recover();assert.equal(f.c.current().tick,1);
});
