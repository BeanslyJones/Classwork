// [OURS - gap-fill] Reproduce why two independently committed deployment groups
// cannot provide all-or-nothing visibility. Run only inside the cargo trial copy.
'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {randomUUID}=require('node:crypto');
const base='../../prototypes/02-combat/circular/';
const {openJournal}=require(base+'journal');
const {openCargoStore}=require(base+'cargo-store');
const {makeTxn,contexts:ctx}=require(base+'fixtures');
const {hash,fragmentTxn}=require(base+'protocol');
const {fixture}=require(base+'mining');
const {rooksPerPilot}=require('./defaults.json');
test('split-commit counterexample: one durable prefix is visible after reopen',t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'journal-proof-'));
  const db=path.join(dir,'cargo.sqlite'), log=path.join(dir,'journal.sqlite');
  let cargo=openCargoStore(db), journal=openJournal(log);
  t.after(()=>{cargo.close();journal.close();fs.rmSync(dir,{recursive:true,force:true});});
  const pilots=250, limit=128, roundId='round-1', tick=0;
  const f=fixture({mining:{version:1},dropSeats:Array.from({length:pilots},(_,i)=>i),
    deployment:{version:1,rooksPerPilot,unload:'sequential'}},roundId);
  assert.equal(cargo.bootstrap(f,ctx.supervisor).status,'BOOTSTRAPPED');
  assert.equal(cargo.activate({v:1,partitionId:'cargo-1',senderId:'C',previousEpoch:0,newEpoch:1},ctx.supervisor).status,'ACTIVATED');
  const holds=new Map();
  for(const h of f.assets) if(h.status==='ABOARD'&&!holds.has(h.actorId))holds.set(h.actorId,h);
  const items=[...holds.values()].map(h=>({kind:'deploy',holdId:h.assetId,grantId:h.metadata.grantId,holdRevision:h.revision}))
    .sort((a,b)=>a.holdId<b.holdId?-1:1);
  assert.equal(items.length,pilots);
  const allocationId=randomUUID();
  const a=journal.allocateAttempt({v:1,allocationId,roundId,tick,commandSeqs:[],hasEconomy:false},ctx.conductor).result;
  const input={commandSeqs:[],dtMicros:75000,weatherVersion:1,workerInputHashes:{worker:hash('fixture')}};
  assert.equal(journal.prepareTick({allocationId,input,txn:null},ctx.conductor).status,'PREPARING');
  const full=makeTxn(items,{attemptSeq:a.attemptSeq,roundId});
  const outcome={allocationId,checkpointHash:hash('checkpoint'),effects:full.effects};
  const before=journal.recover();
  for(const size of [limit+1,pilots]){
    const effects=full.effects.slice(0,size);
    assert.equal(journal.attachOutcome({...outcome,effects},ctx.conductor).error,'INVALID_SCHEMA');
    assert.throws(()=>fragmentTxn({...full,effects}),/INVALID_SCHEMA/);
    assert.deepEqual(journal.recover(),before);
  }
  const first={...outcome,effects:full.effects.slice(0,limit)};
  const attached=journal.attachOutcome(first,ctx.conductor);
  assert.equal(attached.status,'PREPARING');
  const result=cargo.prepare(attached.result.txn,ctx.conductor).result;
  const decision=journal.decideTick({roundId,tick,attemptSeq:a.attemptSeq,decision:'COMMIT',preparedHash:result.preparedHash,result},ctx.conductor);
  assert.equal(decision.status,'PENDING');
  const delivery=decision.result.delivery;
  const receipt=cargo.decide(delivery,ctx.conductor);
  assert.equal(receipt.status,'COMMITTED');
  // Simulate losing the receipt before the journal acknowledges delivery.
  cargo.close();journal.close();cargo=openCargoStore(db);journal=openJournal(log);
  assert.equal(journal.recover().result.pending.length,1);
  assert.deepEqual(cargo.decide(delivery,ctx.conductor),receipt);
  const snapshot=cargo.snapshot({roundId},ctx.conductor).result;
  const byId=new Map(snapshot.assets.map(x=>[x.assetId,x.status]));
  const statuses=items.map(x=>byId.get(x.holdId));
  assert.equal(statuses.filter(x=>x==='SURFACE').length,limit);
  assert.equal(statuses.filter(x=>x==='ABOARD').length,pilots-limit);
  console.log('After reopen and retry:',limit,'deployed,',pilots-limit,'still aboard.');
});
