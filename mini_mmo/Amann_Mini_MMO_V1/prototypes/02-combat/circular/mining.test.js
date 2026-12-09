'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {mkdtempSync,rmSync}=require('node:fs'),{tmpdir}=require('node:os'),{join}=require('node:path');
const {Sim}=require('../sim'),D=require('./deployment'),M=require('./mining'),P=require('./protocol');
const {openCargoStore}=require('./cargo-store'),{openJournal}=require('./journal'),{createCoordinator}=require('./coordinator'),{createWorkerRuntime}=require('./worker-runtime');
const {saveCheckpoint,restoreCheckpoint}=require('./checkpoint');
const settings={mode:'circular',seed:73,dropSeats:[0,1],radiation:'uniform-matched-v1',deployment:{version:1,rooksPerPilot:3,unload:'timed'},mining:{version:1}};
const S={role:'supervisor',senderId:'S',authorityEpoch:0};
function context(t,opts={}){
 const dir=mkdtempSync(join(tmpdir(),'rook-mining-')),journal=openJournal(join(dir,'journal.sqlite'));
 let store=openCargoStore(join(dir,'cargo.sqlite')),epoch=1,drop=false,reads=0;
 const workers=[0,1].map(shard=>createWorkerRuntime({shard}));
 const ctx=()=>({role:'conductor',senderId:'C',authorityEpoch:epoch});
 const cargo={bootstrap:f=>store.bootstrap(opts.fixture?opts.fixture(f):f,S),snapshot:q=>{reads++;return store.snapshot(q,ctx());},prepare:t=>store.prepare(t,ctx()),decide:d=>{const r=store.decide(d,ctx());if(drop&&d.decision==='COMMIT'){drop=false;throw Error('lost cargo receipt');}return r;}};
 const c=createCoordinator({directory:dir,journal,cargo,requestWorker:async(s,m,p)=>workers[s][m](p),onEpochChange:async next=>{let current=store.health(S).result.authority.epoch;for(let e=current+1;e<=next;e++)assert.equal(store.activate({v:1,partitionId:'cargo-1',senderId:'C',previousEpoch:e-1,newEpoch:e},S).ok,true);epoch=next;}});
 t.after(()=>{c.close();store.close();journal.close();rmSync(dir,{recursive:true,force:true});});
 return {c,journal,ctx,get store(){return store;},get reads(){return reads;},loseReply:()=>drop=true,reopenCargo(){store.close();store=openCargoStore(join(dir,'cargo.sqlite'));}};
}
function physics(){
 const sim=new Sim(73,{},null,{mode:'circular',dropSeats:[]}),roundId='mining-physics';
 const owners=D.initialize(sim,settings,roundId);sim.enableShard(0,2,owners);M.initialize(sim,settings,roundId);
 const economy={roundId,assets:M.fixture(settings,roundId).assets};M.accept(sim,economy);
 for(const id of [1,2]){sim.units[id].state='alive';sim.units[id].x=sim.units[id].y=0;sim.units[id].heading=0;}
 const crystal=economy.assets.find(a=>a.kind==='crystal');sim.mining.sites=[{id:crystal.assetId,x:100,y:0}];
 return {sim,economy,crystal};
}
test('physical contacts grant through cargo; no snapshot reads on ordinary frames',async t=>{
 const f=context(t);await f.c.start(settings);let frame;
 for(let i=0;i<15;i++)frame=await f.c.step({seats:[0,1]});
 assert.ok(frame.mining.ships.some(s=>s.quantity>0));assert.equal(f.reads,1);
 const assets=f.c.current().economy.assets,holds=assets.filter(a=>a.kind==='hold'),crystals=assets.filter(a=>a.kind==='crystal');
 assert.equal(holds.reduce((n,h)=>n+h.quantity,0)+crystals.reduce((n,c)=>n+c.quantity,0),600);
 assert.ok(holds.every(h=>h.quantity<=h.capacity));
 assert.ok(holds.filter(h=>h.status==='ABOARD').every(h=>h.quantity===0));
 const ship=frame.mining.ships.find(s=>s.unit===1);assert.ok(ship.quantity>0);
 f.c.enqueue({type:'mineToggle',unit:1,ctl:2,enabled:false});frame=await f.c.step({seats:[0,1]});assert.equal(frame.mining.ships.find(s=>s.unit===1).enabled,true);
 f.c.enqueue({type:'mineToggle',unit:1,ctl:0,enabled:false});frame=await f.c.step({seats:[0,1]});assert.equal(frame.mining.ships.find(s=>s.unit===1).enabled,false);
});
test('lost committed reply plus cargo reopen recovers one grant, never an extra grant',async t=>{
 const f=context(t);await f.c.start(settings);await f.c.step({seats:[0,1]});
 // First tick deploys holds; the next few frames produce real beam grants.
 let before=f.c.current().tick;f.loseReply();let failed=false;
 for(let i=0;i<10;i++){try{await f.c.step({seats:[0,1]});}catch(e){assert.match(e.message,/lost cargo receipt/);failed=true;break;}}
 assert.equal(failed,true);const roundId=f.c.current().roundId;
 const committed=f.store.snapshot({roundId},f.ctx()).result;assert.ok(committed.assets.some(a=>a.kind==='hold'&&a.quantity>0));
 f.reopenCargo();await f.c.recover();assert.ok(f.c.current().tick>before);
 assert.deepEqual(f.c.current().economy,committed);
 await f.c.recover();assert.deepEqual(f.c.current().economy,committed);
});
test('center beam is stronger, fractional work survives checkpoint, full hold stops',()=>{
 const {sim,economy}=physics();sim.dt=1;
 sim.units[2].heading=M.RULES.halfAngle;
 M.step(sim);const center=sim.mining.contacts.find(c=>c.unit===1),edge=sim.mining.contacts.find(c=>c.unit===2);
 assert.equal(center.requested,16);assert.equal(edge.requested,4);
 sim.dt=1/30;sim.mining.pilots[1].remainder=.25;
 const restored=restoreCheckpoint(saveCheckpoint(sim,{roundId:'mining-physics',tick:0,shard:0,count:2}));
 M.step(sim);M.step(restored);assert.deepEqual(M.view(restored),M.view(sim));assert.deepEqual(restored.mining.pilots,sim.mining.pilots);
 const hold=economy.assets.find(a=>a.assetId===M.holdId(economy.roundId,1));hold.quantity=hold.capacity;M.accept(sim,economy);M.step(sim);
 assert.equal(sim.mining.pilots[1].enabled,false);assert.ok(!sim.mining.contacts.some(c=>c.unit===1));
});
test('contested final crystal cannot duplicate; near-full loser keeps mining another crystal',async t=>{
 const {sim,economy,crystal}=physics();sim.dt=1/16;
 const roundId=economy.roundId,fixture=M.fixture(settings,roundId);
 const h1=fixture.assets.find(a=>a.assetId===M.holdId(roundId,1)),h2=fixture.assets.find(a=>a.assetId===M.holdId(roundId,2));
 h1.status=h2.status='SURFACE';h2.quantity=59;
 fixture.lots=[{lotId:P.hid('lot',['circular-test-v1',roundId,h2.assetId,h2.metadata.grantId,'mineral']),assetId:h2.assetId,beneficiaryId:h2.actorId,grantId:h2.metadata.grantId,itemType:'mineral',quantity:59,revision:0}];
 const resource=fixture.assets.find(a=>a.assetId===crystal.assetId);resource.quantity=1;
 M.accept(sim,{roundId,assets:fixture.assets});M.step(sim);assert.equal(sim.mining.pilots[2].enabled,true);
 const dir=mkdtempSync(join(tmpdir(),'contested-')),store=openCargoStore(join(dir,'cargo.sqlite'));t.after(()=>{store.close();rmSync(dir,{recursive:true,force:true});});
 assert.equal(store.bootstrap(fixture,S).ok,true);const ctx={role:'conductor',senderId:'C',authorityEpoch:1};store.activate({v:1,partitionId:'cargo-1',senderId:'C',previousEpoch:0,newEpoch:1},S);
 const frame={shard:0,deployment:D.view(sim),mining:M.view(sim)};
 const key={roundId,tick:0,attemptSeq:1};const effects=M.effects([frame],key,{roundId,assets:fixture.assets});
 const txn={v:1,economyId:'circular-test-v1',planetId:'planet-1',partitionId:'cargo-1',...key,economicSeq:1,originEpoch:1,txId:P.hid('tx',['circular-test-v1','planet-1',roundId,0,1,1]),effects};
 const prepared=store.prepare(txn,ctx);assert.equal(prepared.ok,true,JSON.stringify(prepared));
 const receipt=store.decide({v:1,txId:txn.txId,economicSeq:1,semanticHash:P.hash(txn),decision:'COMMIT',preparedHash:prepared.result.preparedHash},ctx);assert.equal(receipt.ok,true);
 const snapshot=store.snapshot({roundId},ctx).result;
 assert.equal(snapshot.assets.find(a=>a.assetId===h1.assetId).quantity,1);assert.equal(snapshot.assets.find(a=>a.assetId===h2.assetId).quantity,59);
 const next=snapshot.assets.find(a=>a.kind==='crystal'&&a.quantity>0);sim.mining.sites.push({id:next.assetId,x:120,y:0});M.accept(sim,snapshot);M.step(sim);
 assert.equal(sim.mining.pilots[2].enabled,true);assert.ok(sim.mining.contacts.some(c=>c.unit===2&&c.crystalId===next.assetId));
});
test('crashed ship converts cargo plus half material once and creates mineable crystal',async t=>{
 const f=context(t);await f.c.start(settings);let frame;for(let i=0;i<12;i++)frame=await f.c.step({seats:[0,1]});
 const roundId=f.c.current().roundId,hold=f.c.current().economy.assets.find(a=>a.assetId===M.holdId(roundId,1)),quantity=hold.quantity;
 assert.ok(quantity>0);f.c.enqueue({type:'dropDestruct',unit:1,ctl:0});
 for(let i=0;i<45;i++)frame=await f.c.step({seats:[0,1]});
 const assets=f.c.current().economy.assets,wreck=assets.find(a=>a.assetId===M.crystalId(roundId,'wreck:1'));
 assert.equal(wreck.quantity,quantity+50);assert.equal(assets.find(a=>a.assetId===hold.assetId).quantity,0);
 assert.equal(assets.find(a=>a.assetId===hold.assetId).status,'LOST');assert.ok(frame.mining.crystals.some(c=>c.id===wreck.assetId));
 await f.c.recover();assert.equal(f.c.current().economy.assets.filter(a=>a.assetId===wreck.assetId).length,1);
});

test('beam requires range and cone; nonfatal damage does not interrupt mining',()=>{
 const {sim}=physics();sim.dt=1;sim.mining.pilots[2].enabled=false;
 const u=sim.units[1],site=sim.mining.sites[0];site.x=M.RULES.range+1;M.step(sim);assert.equal(sim.mining.contacts.length,0);
 site.x=100;u.heading=M.RULES.halfAngle+.01;M.step(sim);assert.equal(sim.mining.contacts.length,0);
 u.heading=0;sim._damage(u,5,'enemy-fire');M.step(sim);assert.ok(sim.mining.contacts.some(c=>c.unit===1));
 sim._damage(u,10000,'enemy-fire');M.step(sim);assert.equal(sim.mining.contacts.length,0);assert.equal(sim.mining.pilots[1].enabled,false);
});
test('cargo world projection rejects gateways, stale owners and other rounds',async t=>{
 const f=context(t);await f.c.start(settings);const q={roundId:f.c.current().roundId};
 assert.equal(f.store.snapshot(q,{...f.ctx(),role:'gateway'}).error,'UNAUTHORIZED');
 assert.equal(f.store.snapshot(q,{...f.ctx(),authorityEpoch:0}).error,'STALE_EPOCH');
 assert.equal(f.store.snapshot({roundId:'other-round'},f.ctx()).error,'ROUND_MISMATCH');
});
