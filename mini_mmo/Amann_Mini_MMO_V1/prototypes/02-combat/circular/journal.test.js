'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mkdtempSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {openJournal}=require('./journal.js');
const {hash,hid,ok}=require('./protocol.js');
const conductor={senderId:'conductor-1',role:'conductor',authorityEpoch:1};
const gateway={senderId:'gateway-1',role:'gateway',authorityEpoch:1,actorId:'alice'};
const intent=(requestId='request-1')=>({v:1,requestId,actorId:'alice',sessionRevision:1,planetId:'planet-1',roundId:'round-1',action:'mineIntent',args:{crystalId:'crystal-1',holdId:'hold-1',grantId:'grant-1',requested:3,crystalRevision:0,holdRevision:0}});
function fixture(t){const dir=mkdtempSync(join(tmpdir(),'circular-journal-'));const path=join(dir,'journal.db');let journal=openJournal(path);t.after(()=>{journal.close();rmSync(dir,{recursive:true,force:true});});return {get journal(){return journal;},reopen(){journal.close();journal=openJournal(path);return journal;}};}
const allocation=(allocationId='alloc-1',hasEconomy=true,commandSeqs=[1],tick=0)=>({v:1,allocationId:`00000000-0000-4000-8000-${allocationId.split('-').at(-1).padStart(12,'0')}`,roundId:'round-1',tick,commandSeqs,hasEconomy});
const input=()=>({commandSeqs:[1],dtMicros:75000,weatherVersion:1,workerInputHashes:{mine:hash('worker-input')}});
function txn(a){return {v:1,economyId:'circular-test-v1',planetId:'planet-1',partitionId:'cargo-1',roundId:a.roundId,tick:a.tick,attemptSeq:a.attemptSeq,economicSeq:a.economicSeq,originEpoch:a.originEpoch,txId:a.txId,effects:[]};}
function prepared(t){const result={txId:t.txId,economicSeq:t.economicSeq,semanticHash:hash(t),effects:[],changedAssets:[],changedLots:[]};return {...result,preparedHash:hash(result)};}
const decision=(a,kind='ABORT',result=null)=>({roundId:a.roundId,tick:a.tick,attemptSeq:a.attemptSeq,decision:kind,preparedHash:result?.preparedHash||null,result});
function receipt(delivery){return ok(delivery.decision==='COMMIT'?'COMMITTED':'ABORTED',{txId:delivery.txId,economicSeq:delivery.economicSeq,semanticHash:delivery.semanticHash,preparedHash:delivery.preparedHash,decision:delivery.decision,revision:1,effects:[],revisions:{}},1);}
const ack=(d,r=receipt(d))=>({txId:d.txId,economicSeq:d.economicSeq,receiptHash:hash(r),receipt:r});
const resultQuery={v:1,actorId:'alice',requestId:'request-1'};
// This only acknowledges worker checkpoint/restore via a conductor stub; no simulation is run.
const workerStub=(journal,a,phase)=>journal.acknowledgeWorkers({roundId:a.roundId,tick:a.tick,attemptSeq:a.attemptSeq,phase},conductor);

test('accepted command dedup persists and actor lookup is isolated',t=>{const f=fixture(t),j=f.journal;assert.equal(j.acceptIntent(intent(),gateway).status,'ACCEPTED');assert.equal(j.acceptIntent(intent(),gateway).result.commandSeq,1);assert.equal(j.acceptIntent({...intent(),args:{...intent().args,requested:4}},gateway).error,'ID_REUSE');assert.equal(j.acceptIntent(intent(),conductor).error,'UNAUTHORIZED');assert.equal(j.getResult({...resultQuery,actorId:'bob'},gateway).error,'UNAUTHORIZED');assert.equal(f.reopen().getResult(resultQuery,gateway).status,'ACCEPTED');assert.equal(f.journal.acceptIntent({...intent('invalid'),args:{...intent().args,workerId:'worker'}},gateway).error,'INVALID_SCHEMA');});

test('COMMIT is durable PENDING until matching cargo ACK, including reopen',t=>{const f=fixture(t);let j=f.journal;j.acceptIntent(intent(),gateway);const a=j.allocateAttempt(allocation(),conductor).result;const tx=txn(a),p={allocationId:a.allocationId,input:input(),txn:tx};assert.equal(j.prepareTick(p,conductor).status,'PREPARING');assert.deepEqual(j.prepareTick(p,conductor).result,a);assert.equal(j.prepareTick({...p,input:{...input(),weatherVersion:2}},conductor).error,'ID_REUSE');const d=j.decideTick(decision(a,'COMMIT',prepared(tx)),conductor);assert.equal(d.status,'PENDING');assert.equal(j.getResult(resultQuery,gateway).status,'PENDING');j=f.reopen();assert.equal(j.recover().result.pending.length,1);assert.equal(j.getResult(resultQuery,gateway).status,'PENDING');const good=receipt(d.result.delivery),bad={...good,result:{...good.result,semanticHash:hash('wrong')}};assert.equal(j.ackDelivery(ack(d.result.delivery,bad),conductor).error,'RECEIPT_MISMATCH');assert.equal(j.getResult(resultQuery,gateway).status,'PENDING');assert.equal(j.ackDelivery(ack(d.result.delivery,good),conductor).status,'APPLIED');assert.equal(j.ackDelivery(ack(d.result.delivery,good),conductor).status,'APPLIED');assert.equal(j.getResult(resultQuery,gateway).status,'APPLIED');assert.equal(j.allocateAttempt(allocation('alloc-2',false,[],1),conductor).error,'BUSY');assert.equal(workerStub(j,a,'FINALIZE').status,'ACKNOWLEDGED');assert.equal(j.allocateAttempt(allocation('alloc-2',false,[],1),conductor).status,'ALLOCATED');assert.equal(f.reopen().getResult(resultQuery,gateway).status,'APPLIED');});

test('allocation-only abort consumes economic sequence and requires rollback stub before retry',t=>{const f=fixture(t);let j=f.journal;j.acceptIntent(intent(),gateway);const request=allocation(),a=j.allocateAttempt(request,conductor).result;assert.deepEqual(j.allocateAttempt(request,{...conductor,authorityEpoch:2}).result,a);assert.equal(j.allocateAttempt({...request,hasEconomy:false},conductor).error,'ID_REUSE');j=f.reopen();assert.equal(j.recover().result.undecided[0].state,'ALLOCATED');const d=j.decideTick(decision(a),conductor);assert.equal(d.status,'REJECTED');assert.equal(d.result.delivery.semanticHash,null);assert.equal(d.result.delivery.preparedHash,null);assert.equal(j.prepareTick({allocationId:a.allocationId,input:input(),txn:txn(a)},conductor).error,'DECISION_CONFLICT');assert.equal(j.ackDelivery(ack(d.result.delivery),conductor).status,'REJECTED');assert.equal(j.allocateAttempt(allocation('alloc-2',true,[]),conductor).error,'BUSY');workerStub(j,a,'ROLLBACK');const next=j.allocateAttempt(allocation('alloc-2',true,[]),conductor);assert.equal(next.result.tick,0);assert.equal(next.result.attemptSeq,2);assert.equal(next.result.economicSeq,2);assert.equal(j.getResult(resultQuery,gateway).status,'REJECTED');assert.equal(j.getResult(resultQuery,gateway).result.receipt.error,'RECOVERY_ABORT');});

test('no-economy transaction requires explicit null and no cargo outbox',t=>{const f=fixture(t),j=f.journal;j.acceptIntent(intent(),gateway);const a=j.allocateAttempt(allocation('alloc-1',false),conductor).result;assert.equal(a.txId,null);assert.equal(a.economicSeq,null);assert.equal(j.prepareTick({allocationId:a.allocationId,input:input(),txn:{}},conductor).error,'PREPARE_MISMATCH');assert.equal(j.prepareTick({allocationId:a.allocationId,input:input(),txn:null},conductor).status,'PREPARING');assert.equal(j.decideTick(decision(a,'COMMIT',{fake:true}),conductor).error,'PREPARE_MISMATCH');assert.equal(j.decideTick(decision(a,'COMMIT'),conductor).status,'APPLIED');assert.equal(j.getResult(resultQuery,gateway).status,'APPLIED');assert.equal(j.recover().result.pending.length,0);workerStub(j,a,'FINALIZE');assert.equal(j.allocateAttempt(allocation('alloc-2',false,[],0),conductor).error,'INVALID_TICK');assert.equal(j.allocateAttempt(allocation('alloc-2',false,[],1),conductor).status,'ALLOCATED');});

test('prepared ABORT retains semantic hash and immutable decision',t=>{const f=fixture(t),j=f.journal;j.acceptIntent(intent(),gateway);const a=j.allocateAttempt(allocation(),conductor).result,tx=txn(a);j.prepareTick({allocationId:a.allocationId,input:input(),txn:tx},conductor);const p=decision(a,'ABORT',{v:1,ok:false,error:'CAPACITY'}),d=j.decideTick(p,conductor);assert.equal(d.result.delivery.semanticHash,hash(tx));assert.deepEqual(j.decideTick(p,conductor),d);assert.equal(j.decideTick({...p,result:{error:'OTHER'}},conductor).error,'ID_REUSE');assert.equal(j.decideTick(decision(a,'COMMIT',prepared(tx)),conductor).error,'DECISION_CONFLICT');});


const outcome=(a,effects=[])=>({allocationId:a.allocationId,effects,checkpointHash:hash({world:'durable-proposal',attemptSeq:a.attemptSeq})});
const mineEffect=a=>({kind:'mine',effectId:hid('fx',[a.roundId,a.tick,a.attemptSeq,'mine',0]),workerId:'mine',order:{commandSeq:0,shipUid:'ship-1',ordinal:0},...intent().args});
const combatInput=()=>({commandSeqs:[],dtMicros:Math.round(1e6/30),weatherVersion:1,workerInputHashes:{combat:hash('combat-input')}});

test('effect-free combat commits checkpoint without cargo sequence and survives all ACKs',t=>{
  const f=fixture(t);let j=f.journal;
  assert.equal(j.latestCommitted().result,null);
  const request=allocation('alloc-1',false,[]),a=j.allocateAttempt(request,conductor).result;
  const o=outcome(a);
  assert.equal(j.attachOutcome(o,conductor).error,'PREPARE_REQUIRED');
  assert.equal(j.prepareTick({allocationId:a.allocationId,input:combatInput(),txn:null},conductor).status,'PREPARING');
  const attached=j.attachOutcome(o,conductor);
  assert.equal(attached.result.txn,null);assert.equal(attached.result.allocation.economicSeq,null);
  assert.deepEqual(j.attachOutcome(o,conductor),attached);
  assert.equal(j.attachOutcome({...o,checkpointHash:hash('another-world')},conductor).error,'ID_REUSE');
  assert.equal(j.decideTick(decision(a,'COMMIT'),conductor).status,'APPLIED');
  workerStub(j,a,'FINALIZE');j=f.reopen();
  assert.deepEqual(j.recover().result,{undecided:[],pending:[],awaitingWorkers:[]});
  assert.equal(j.latestCommitted().result.checkpointHash,o.checkpointHash);
  assert.deepEqual(j.latestCommitted().result.input,combatInput());
  assert.equal(j.latestCommitted().result.delivery,null);
  assert.deepEqual(j.attachOutcome(o,conductor),attached);
  const next=j.allocateAttempt(allocation('alloc-2',true,[],1),conductor).result;
  assert.equal(next.economicSeq,1);
  assert.equal(j.latestCommitted().result.attemptSeq,a.attemptSeq);
});

test('calculated economics atomically allocate sequence and retain original allocation receipt',t=>{
  const f=fixture(t);let j=f.journal;
  // An earlier economic abort consumed sequence 1.
  const first=j.allocateAttempt(allocation('alloc-1',true,[]),conductor).result;
  const aborted=j.decideTick(decision(first),conductor);
  j.ackDelivery(ack(aborted.result.delivery),conductor);workerStub(j,first,'ROLLBACK');
  const request=allocation('alloc-2',false,[]),a=j.allocateAttempt(request,conductor).result;
  assert.equal(a.economicSeq,null);
  j.prepareTick({allocationId:a.allocationId,input:combatInput(),txn:null},conductor);
  const o=outcome(a,[mineEffect(a)]);
  const before=j.recover();
  assert.equal(j.attachOutcome({...o,effects:[{...o.effects[0],effectId:'bad'}]},conductor).error,'INVALID_SCHEMA');
  assert.deepEqual(j.recover(),before);
  const attached=j.attachOutcome(o,{...conductor,authorityEpoch:2});
  assert.equal(attached.result.allocation.economicSeq,2);
  assert.equal(attached.result.txn.originEpoch,1);
  assert.equal(attached.result.txn.txId,attached.result.allocation.txId);
  assert.deepEqual(j.allocateAttempt(request,conductor).result,a);
  assert.deepEqual(j.attachOutcome(o,conductor),attached);
  assert.equal(j.attachOutcome({...o,effects:[]},conductor).error,'ID_REUSE');
  j=f.reopen();
  assert.equal(j.recover().result.undecided[0].outcomeHash,hash(o));
  assert.equal(j.recover().result.undecided[0].checkpointHash,o.checkpointHash);
  assert.deepEqual(j.attachOutcome(o,conductor),attached);
  const d=j.decideTick(decision(a,'COMMIT',prepared(attached.result.txn)),conductor);
  assert.equal(d.status,'PENDING');j=f.reopen();
  assert.equal(j.recover().result.pending[0].checkpointHash,o.checkpointHash);
  j.ackDelivery(ack(d.result.delivery),conductor);workerStub(j,a,'FINALIZE');j=f.reopen();
  const latest=j.latestCommitted().result;
  assert.equal(latest.checkpointHash,o.checkpointHash);assert.equal(latest.economicSeq,2);
  assert.equal(latest.decision,'COMMIT');assert.ok(latest.receipt);assert.ok(latest.result);
  assert.deepEqual(latest.txn,attached.result.txn);
  assert.deepEqual(j.allocateAttempt(request,conductor).result,a);
});

test('outcome attachment rejects legacy economic preparation and unauthorized mutation',t=>{
  const j=fixture(t).journal,a=j.allocateAttempt(allocation('alloc-1',true,[]),conductor).result;
  j.prepareTick({allocationId:a.allocationId,input:combatInput(),txn:txn(a)},conductor);
  const before=j.recover();
  assert.equal(j.attachOutcome(outcome(a),gateway).error,'UNAUTHORIZED');
  assert.equal(j.attachOutcome(outcome(a),conductor).error,'PREPARE_MISMATCH');
  assert.deepEqual(j.recover(),before);
});

test('simulation timestep accepts positive safe microseconds and rejects invalid values before preparation',t=>{
  const j=fixture(t).journal,a=j.allocateAttempt(allocation('alloc-1',false,[]),conductor).result;
  for(const dtMicros of [0,-1,1.5,Number.MAX_SAFE_INTEGER+1]){
    assert.equal(j.prepareTick({allocationId:a.allocationId,input:{...combatInput(),dtMicros},txn:null},conductor).error,'INVALID_SCHEMA');
    assert.equal(j.recover().result.undecided[0].state,'ALLOCATED');
  }
  assert.equal(j.prepareTick({allocationId:a.allocationId,input:{...combatInput(),dtMicros:Number.MAX_SAFE_INTEGER},txn:null},conductor).status,'PREPARING');
});
