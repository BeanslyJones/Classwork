'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {randomUUID} = require('node:crypto');
const {mkdtempSync,rmSync} = require('node:fs');
const {join} = require('node:path');
const {tmpdir} = require('node:os');
const {spawnSync} = require('node:child_process');
const {DatabaseSync} = require('node:sqlite');
const {createBus} = require('../../shared/bus');
const {openCargoStore} = require('./cargo-store');
const {openJournal} = require('./journal');
const {makeFixture,makeTxn,contexts} = require('./fixtures');
const {attachHarnessCargo,attachHarnessJournal} = require('./harness-service');
const P = require('./protocol');
const partition='cargo-1';
const trust={
  S:{role:'supervisor',token:'supervisor-token-'.repeat(3)},
  C:{role:'conductor',token:'conductor-original-'.repeat(3)},
  C2:{role:'conductor',token:'conductor-replacement-'.repeat(3)},
  gateway:{role:'gateway',token:'gateway-token-'.repeat(3)},
  events:{role:'consumer',token:'event-consumer-token-'.repeat(3)}
};
const auth=(senderId,authorityEpoch=1)=>({senderId,authorityEpoch,token:trust[senderId].token});
const context=(senderId,authorityEpoch=1)=>({senderId,authorityEpoch,role:trust[senderId].role});
const must=response=>{assert.equal(response.ok,true,JSON.stringify(response));return response.result;};
function setup(t,opts={}) {
  const dir=mkdtempSync(join(tmpdir(),'amann-harness-'));
  const cargoPath=join(dir,'cargo.sqlite'),journalPath=join(dir,'journal.sqlite');
  const bus=createBus();let cargo,journal,offCargo,offJournal;
  let dropStatus=null;
  const publish=bus.publish.bind(bus);
  bus.publish=(subject,message,reply)=>{
    if(subject.startsWith('_INBOX.') && message?.status===dropStatus){dropStatus=null;return;}
    publish(subject,message,reply);
  };
  const restart=()=>{
    offCargo?.();offJournal?.();cargo?.close();journal?.close();
    cargo=openCargoStore(cargoPath);journal=openJournal(journalPath);
    offCargo=attachHarnessCargo(bus,cargo,trust,partition);offJournal=attachHarnessJournal(bus,journal,trust);
  };
  restart();
  t.after(()=>{offCargo();offJournal();cargo.close();journal.close();rmSync(dir,{recursive:true,force:true});});
  const call=(suffix,payload,sender='C',epoch=1,timeout=100)=>P.send(bus,'circular.v1.'+suffix,auth(sender,epoch),payload,timeout);
  const fixture=makeFixture(opts);
  return {bus,call,fixture,cargoPath,journalPath,restart,dropNext:status=>{dropStatus=status;},get cargo(){return cargo;},get journal(){return journal;}};
}
async function bootstrap(h){
  must(await h.call('admin.'+partition,{action:'bootstrap',request:h.fixture},'S'));
  must(await h.call('admin.'+partition,{action:'activate',request:{v:1,partitionId:partition,senderId:'C',previousEpoch:0,newEpoch:1}},'S'));
}
function records(path,table){const db=new DatabaseSync(path,{readOnly:true});try{return db.prepare('SELECT record_json FROM '+table).all().map(r=>JSON.parse(r.record_json));}finally{db.close();}}
async function attempt(h,{requested=2,revision=0,tick=0,sender='C',epoch=1}={}) {
  const args={crystalId:'C',holdId:'H',grantId:h.fixture.grants[0].grantId,requested,crystalRevision:revision,holdRevision:revision};
  const requestId=randomUUID();
  const accepted=must(await h.call('intent',{v:1,requestId,actorId:'A',sessionRevision:1,planetId:'planet-1',roundId:'round-1',action:'mineIntent',args},'gateway'));
  const a=must(h.journal.allocateAttempt({v:1,allocationId:randomUUID(),roundId:'round-1',tick,commandSeqs:[accepted.commandSeq],hasEconomy:true},context(sender,epoch)));
  const txn=makeTxn([{kind:'mine',...args}],{economicSeq:a.economicSeq,attemptSeq:a.attemptSeq,tick:a.tick,originEpoch:a.originEpoch});
  must(h.journal.prepareTick({allocationId:a.allocationId,input:{commandSeqs:[accepted.commandSeq],dtMicros:75000,weatherVersion:1,workerInputHashes:{'worker-0':P.hash('stub')}},txn},context(sender,epoch)));
  return {a,txn,requestId};
}
function decide(h,a,prepared,ctx){return must(h.journal.decideTick({roundId:a.roundId,tick:a.tick,attemptSeq:a.attemptSeq,decision:'COMMIT',preparedHash:prepared.result.preparedHash,result:prepared.result},ctx)).delivery;}
function acknowledge(h,a,delivery,receipt,ctx){
  must(h.journal.ackDelivery({txId:delivery.txId,economicSeq:delivery.economicSeq,receiptHash:P.hash(receipt),receipt},ctx));
  must(h.journal.acknowledgeWorkers({roundId:a.roundId,tick:a.tick,attemptSeq:a.attemptSeq,phase:'FINALIZE'},ctx));
}

test('bus lost replies + journal/cargo restart + replacement epoch conserve minerals and finish once',async t=>{
  const h=setup(t);await bootstrap(h);const {a,txn,requestId}=await attempt(h);
  const parts=P.fragmentTxn(txn,256);
  // Accept first fragment twice and out of order; neither may create a reservation.
  assert.equal((await h.call('cargo.fragment.'+partition,parts[1])).status,'PENDING');
  assert.equal((await h.call('cargo.fragment.'+partition,parts[1])).status,'PENDING');
  assert.equal(records(h.cargoPath,'cd_assets').find(a=>a.assetId==='H').quantity,0);
  for(let i=parts.length-1;i>0;i--)assert.equal((await h.call('cargo.fragment.'+partition,parts[i])).status,'PENDING');
  h.dropNext('PREPARED');await assert.rejects(h.call('cargo.fragment.'+partition,parts[0],'C',1,15),/no reply/);
  h.restart(); // Durable prepare survives; transport fragments do not have to survive.
  let prepared;for(const part of parts)prepared=await h.call('cargo.fragment.'+partition,part);
  assert.equal(prepared.status,'PREPARED');
  const delivery=decide(h,a,prepared,context('C'));
  const query={v:1,actorId:'A',requestId};
  assert.equal((await h.call('result.get',query,'gateway')).status,'PENDING');
  h.restart();assert.equal((await h.call('result.get',query,'gateway')).status,'PENDING');
  must(await h.call('admin.'+partition,{action:'activate',request:{v:1,partitionId:partition,senderId:'C2',previousEpoch:1,newEpoch:2}},'S'));
  assert.equal((await h.call('cargo.decide.'+partition,delivery)).error,'STALE_EPOCH');
  h.dropNext('COMMITTED');await assert.rejects(h.call('cargo.decide.'+partition,delivery,'C2',2,15),/no reply/);
  h.restart(); // Commit happened but journal still lacks its receipt.
  assert.equal((await h.call('result.get',query,'gateway')).status,'PENDING');
  const receipt=await h.call('cargo.decide.'+partition,delivery,'C2',2);
  assert.equal(receipt.status,'COMMITTED');acknowledge(h,a,delivery,receipt,context('C2',2));
  assert.equal((await h.call('result.get',query,'gateway')).status,'APPLIED');
  assert.deepEqual(await h.call('cargo.decide.'+partition,delivery,'C2',2),receipt);
  const assets=records(h.cargoPath,'cd_assets');
  assert.equal(assets.find(a=>a.assetId==='H').quantity,2);
  assert.equal(assets.find(a=>a.assetId==='C').quantity,98);
  assert.equal(records(h.cargoPath,'cd_lots').filter(l=>l.assetId==='H').length,1);
  assert.equal(records(h.cargoPath,'cd_events').length,1);
  // Consumer gap requests cannot assert delivery of earlier events.
  const jump={consumerId:'events',afterSeq:5,limit:10,pageId:randomUUID()};
  assert.equal((await h.call('events.get.'+partition,jump,'events')).error,'INVALID_CURSOR');
  assert.equal((await h.call('events.ack.'+partition,{consumerId:'events',throughSeq:5},'events')).error,'INVALID_CURSOR');
  const page1={consumerId:'events',afterSeq:0,limit:10,pageId:randomUUID()};
  const first=await h.call('events.get.'+partition,page1,'events');assert.equal(first.result.events.length,1);
  must(await h.call('events.ack.'+partition,{consumerId:'events',throughSeq:1},'events'));
  const next=await attempt(h,{requested:3,revision:1,tick:1,sender:'C2',epoch:2});
  const p2=await h.call('cargo.prepare.'+partition,next.txn,'C2',2);must(p2);
  const d2=decide(h,next.a,p2,context('C2',2)),r2=await h.call('cargo.decide.'+partition,d2,'C2',2);
  acknowledge(h,next.a,d2,r2,context('C2',2));
  const page2={consumerId:'events',afterSeq:1,limit:10,pageId:randomUUID()};
  must(await h.call('events.get.'+partition,page2,'events'));
  must(await h.call('events.ack.'+partition,{consumerId:'events',throughSeq:2},'events'));
  assert.deepEqual(await h.call('events.get.'+partition,page1,'events'),first);
  must(await h.call('events.ack.'+partition,{consumerId:'events',throughSeq:1},'events'));
  h.restart();
  assert.deepEqual((await h.call('events.cursor.'+partition,{consumerId:'events'},'events')).result,{acknowledgedSeq:2,highestReturnedSeq:2});
  const lots=records(h.cargoPath,'cd_lots').filter(l=>l.assetId==='H');assert.equal(lots.length,1);assert.equal(lots[0].quantity,5);
});

test('allocation-only recovery consumes slot once and late prepare cannot revive it',async t=>{
  const h=setup(t);await bootstrap(h);
  const a=must(h.journal.allocateAttempt({v:1,allocationId:randomUUID(),roundId:'round-1',tick:0,commandSeqs:[],hasEconomy:true},context('C')));
  h.restart();assert.equal(h.journal.recover().result.undecided[0].state,'ALLOCATED');
  const result=h.journal.decideTick({roundId:a.roundId,tick:a.tick,attemptSeq:a.attemptSeq,decision:'ABORT',preparedHash:null,result:null},context('C'));
  const delivery=result.result.delivery;assert.equal(delivery.semanticHash,null);
  const receipt=await h.call('cargo.decide.'+partition,delivery);assert.equal(receipt.status,'ABORTED');
  assert.equal((await h.call('cargo.prepare.'+partition,makeTxn([]))).status,'ABORTED');
  h.journal.ackDelivery({txId:delivery.txId,economicSeq:delivery.economicSeq,receiptHash:P.hash(receipt),receipt},context('C'));
  must(h.journal.acknowledgeWorkers({roundId:a.roundId,tick:a.tick,attemptSeq:a.attemptSeq,phase:'ROLLBACK'},context('C')));
  const a2=must(h.journal.allocateAttempt({v:1,allocationId:randomUUID(),roundId:'round-1',tick:0,commandSeqs:[],hasEconomy:true},context('C')));
  assert.equal(a2.tick,0);assert.equal(a2.attemptSeq,2);assert.equal(a2.economicSeq,2);
});

test('abrupt process exit after cargo commit retains receipt and one economic effect',t=>{
  const dir=mkdtempSync(join(tmpdir(),'amann-exit-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const path=join(dir,'cargo.sqlite');
  const script=`
    const {openCargoStore}=require(${JSON.stringify(require.resolve('./cargo-store'))});
    const {makeFixture,makeTxn,contexts}=require(${JSON.stringify(require.resolve('./fixtures'))});
    const s=openCargoStore(process.argv[1]); const f=makeFixture();
    if(!s.bootstrap(f,contexts.supervisor).ok)process.exit(70);
    if(!s.activate({v:1,partitionId:'cargo-1',senderId:'C',previousEpoch:0,newEpoch:1},contexts.supervisor).ok)process.exit(71);
    const tx=makeTxn([{kind:'mine',crystalId:'C',holdId:'H',grantId:f.grants[0].grantId,requested:2,crystalRevision:0,holdRevision:0}]);
    const p=s.prepare(tx,contexts.conductor);if(!p.ok)process.exit(72);
    const d={v:1,txId:tx.txId,economicSeq:1,semanticHash:p.result.semanticHash,decision:'COMMIT',preparedHash:p.result.preparedHash};
    if(!s.decide(d,contexts.conductor).ok)process.exit(73);
    process.stdout.write(JSON.stringify(d));process.exit(23); // deliberately no close/cleanup
  `;
  const child=spawnSync(process.execPath,['-e',script,path],{encoding:'utf8',timeout:10000});
  assert.equal(child.status,23,child.stderr);const decision=JSON.parse(child.stdout);
  const s=openCargoStore(path);try{
    assert.equal(s.decide(decision,contexts.conductor).status,'COMMITTED');
    const state=must(s.read({actorId:'A',assetIds:['H']},contexts.gateway));assert.equal(state.assets[0].quantity,2);
    assert.equal(records(path,'cd_events').length,1);
  }finally{s.close();}
});

test('storage failure inside commit rolls back assets, events and receipt together',t=>{
  const dir=mkdtempSync(join(tmpdir(),'amann-atomic-')),path=join(dir,'cargo.sqlite');
  const s=openCargoStore(path);const db=new DatabaseSync(path);
  t.after(()=>{db.close();s.close();rmSync(dir,{recursive:true,force:true});});
  const fixture=makeFixture();must(s.bootstrap(fixture,contexts.supervisor));
  must(s.activate({v:1,partitionId:partition,senderId:'C',previousEpoch:0,newEpoch:1},contexts.supervisor));
  const tx=makeTxn([{kind:'mine',crystalId:'C',holdId:'H',grantId:fixture.grants[0].grantId,requested:2,crystalRevision:0,holdRevision:0}]);
  const p=must(s.prepare(tx,contexts.conductor));
  const decision={v:1,txId:tx.txId,economicSeq:1,semanticHash:p.semanticHash,decision:'COMMIT',preparedHash:p.preparedHash};
  db.exec("CREATE TRIGGER injected_failure BEFORE INSERT ON cd_events BEGIN SELECT RAISE(ABORT, 'injected storage failure'); END;");
  assert.throws(()=>s.decide(decision,contexts.conductor),/injected storage failure/);
  assert.equal(records(path,'cd_assets').find(a=>a.assetId==='H').quantity,0);
  assert.equal(records(path,'cd_assets').find(a=>a.assetId==='C').quantity,100);
  assert.equal(records(path,'cd_events').length,0);
  assert.equal(db.prepare('SELECT status FROM cd_transactions WHERE tx_id=?').get(tx.txId).status,'PREPARED');
  db.exec('DROP TRIGGER injected_failure');
  assert.equal(s.decide(decision,contexts.conductor).status,'COMMITTED');
  assert.equal(s.decide(decision,contexts.conductor).status,'COMMITTED');
  assert.equal(records(path,'cd_assets').find(a=>a.assetId==='H').quantity,2);
  assert.equal(records(path,'cd_events').length,1);
});

test('wrong cargo partition or planet fails without resetting persisted identity or receipts',t=>{
  const dir=mkdtempSync(join(tmpdir(),'amann-identity-')),path=join(dir,'cargo.sqlite');
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  let store=openCargoStore(path);const fixture=makeFixture();
  must(store.bootstrap(fixture,contexts.supervisor));
  must(store.activate({v:1,partitionId:partition,senderId:'C',previousEpoch:0,newEpoch:1},contexts.supervisor));
  const tx=makeTxn([{kind:'mine',crystalId:'C',holdId:'H',grantId:fixture.grants[0].grantId,requested:2,crystalRevision:0,holdRevision:0}]);
  const p=must(store.prepare(tx,contexts.conductor));
  const decision={v:1,txId:tx.txId,economicSeq:1,semanticHash:p.semanticHash,decision:'COMMIT',preparedHash:p.preparedHash};
  const receipt=store.decide(decision,contexts.conductor);must(receipt);store.close();
  const snapshot=()=>{
    const db=new DatabaseSync(path,{readOnly:true});try{
      return Object.fromEntries(['cd_meta','cd_assets','cd_lots','cd_transactions','cd_events','operations'].map(table=>[table,db.prepare('SELECT * FROM '+table+' ORDER BY 1').all()]));
    }finally{db.close();}
  };
  const before=snapshot();
  assert.throws(()=>openCargoStore(path,{partitionId:'cargo-2'}),error=>error.code==='IDENTITY_MISMATCH');
  assert.deepEqual(snapshot(),before);
  assert.throws(()=>openCargoStore(path,{planetId:'planet-2'}),error=>error.code==='IDENTITY_MISMATCH');
  assert.deepEqual(snapshot(),before);
  store=openCargoStore(path);try{
    assert.deepEqual(store.decide(decision,contexts.conductor),receipt);
    assert.equal(store.read({actorId:'A',assetIds:['H']},contexts.gateway).result.assets[0].quantity,2);
  }finally{store.close();}
});
