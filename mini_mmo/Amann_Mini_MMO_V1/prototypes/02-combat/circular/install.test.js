'use strict';
// Installing and removing parts in a carrier's layout; parts have a type and rank; the repair bay drives repair price and speed.
const test=require('node:test'),assert=require('node:assert/strict');
const {mkdtempSync,rmSync}=require('node:fs'),{tmpdir}=require('node:os'),{join}=require('node:path');
const {DatabaseSync}=require('node:sqlite');
const {Sim,CLASSES}=require('../sim'),D=require('./deployment'),M=require('./mining'),S=require('./sortie');
const {openCargoStore}=require('./cargo-store'),{openJournal}=require('./journal'),{createCoordinator}=require('./coordinator'),{createWorkerRuntime}=require('./worker-runtime');
const F=require('../../shared/components'),CAT=F.loadCatalogue();
const spot=(sim,type,rank=0,id=0)=>F.Layout.findPlacement(S.layoutFor(sim,id),CAT,{type,rank,size:sim.sortie.layouts[id].size});
const settings={mode:'circular',seed:73,dropSeats:[0,1],radiation:'uniform-matched-v1',deployment:{version:1,rooksPerPilot:3,unload:'timed'},mining:{version:1},overrides:{tickRate:2}};

test('every part in a new world has a type and a rank from the loot table, the same every time for the same economy',async t=>{
 const run=async()=>{const dir=mkdtempSync(join(tmpdir(),'loot-')),journal=openJournal(join(dir,'journal.sqlite'));
  let store=openCargoStore(join(dir,'cargo.sqlite')),epoch=1;const sup={role:'supervisor',senderId:'S'},ctx=()=>({role:'conductor',senderId:'C',authorityEpoch:epoch});
  const workers=[0,1].map(shard=>createWorkerRuntime({shard}));
  const c=createCoordinator({directory:dir,journal,requestWorker:async(s,m,p)=>workers[s][m](p),cargo:{bootstrap:f=>store.bootstrap(f,sup),snapshot:q=>store.snapshot(q,ctx()),prepare:tx=>store.prepare(tx,ctx()),decide:d=>store.decide(d,ctx())},onEpochChange:async next=>{const cur=store.health(sup).result.authority.epoch;for(let e=cur+1;e<=next;e++)assert.equal(store.activate({v:1,partitionId:'cargo-1',senderId:'C',previousEpoch:e-1,newEpoch:e},sup).ok,true);epoch=next;}});
  await c.start(settings);const parts=c.current().economy.assets.flatMap(a=>a.metadata.components||[]).map(p=>[p.serial,p.type,p.rank]);
  c.close();store.close();journal.close();rmSync(dir,{recursive:true,force:true});return parts;};
 const a=await run(),b=await run();
 assert.ok(a.length>0&&a.every(([s,type,rank])=>typeof type==='string'&&Number.isFinite(rank)&&rank>=0),'all typed and ranked');
 assert.deepEqual(a,b,'same economy, same parts');assert.ok(new Set(a.map(x=>x[1])).size>1,'a variety of types');
});
function physics(parts,loadouts){
 const st={...settings,...(loadouts?{loadouts}:{})},sim=new Sim(73,{},null,{mode:'circular',dropSeats:[]}),roundId='install-test';
 const owners=D.initialize(sim,st,roundId);sim.enableShard(0,2,owners);M.initialize(sim,st,roundId);D.beforeStep(sim);D.afterStep(sim);
 const economy={roundId,assets:M.fixture(st,roundId).assets};
 const hold=economy.assets.find(a=>a.assetId===M.holdId(roundId,0));hold.metadata={...hold.metadata,components:parts};
 M.accept(sim,economy);sim.units[0].state='extracted';sim.sortie.carriers[0].phase='orbit';
 return sim;
}
const part=(serial,type,extra={})=>({serial,state:'orbit',type,rank:1,...extra});
test('install order: must fit the hull, overlap nothing, belong to the pilot, and be in orbit with the carrier',()=>{
 const sim=physics([part(1,'capacitor'),part(2,'battery')]),at=spot(sim,'capacitor',1),first=sim.sortie.layouts[0].items[0];
 const cmd=(o)=>{sim.sortie.orders=[];S.command(sim,{type:'installPart',unit:0,ctl:0,serial:1,x:at.x,y:at.y,rotation:at.rotation,...o});return sim.sortie.orders.slice();};
 let o=cmd({});assert.equal(o.length,1);assert.deepEqual([o[0].x,o[0].y,o[0].rotation],[at.x,at.y,at.rotation]);
 assert.equal(cmd({x:first.x,y:first.y,rotation:0}).length,0,'overlaps a built-in part');
 assert.equal(cmd({x:0,y:0,rotation:0}).length,0,'the corner is outside the ship\'s outline');
 assert.equal(cmd({x:200,y:0}).length,0,'outside the hull');assert.equal(cmd({x:-1}).length,0,'negative cell');
 assert.equal(cmd({rotation:45}).length,0,'rotation must be a quarter turn');assert.equal(cmd({x:undefined,y:undefined}).length,1,'no position: the old custody-only install is still an order');
 assert.equal(cmd({ctl:1}).length,0,'another pilot');assert.equal(cmd({serial:99}).length,0,'unknown part');
 sim.units[0].state='alive';assert.equal(cmd({}).length,0,'not in orbit');
});
test('any of the pilot\'s ships can be built up, each on its own hull outline',()=>{
 const sim=physics([]);
 const hold1=sim.mining.cargo.assets.find(a=>a.assetId===M.holdId('install-test',1));hold1.metadata={...hold1.metadata,components:[part(5,'battery')]};
 sim.units[1].state='extracted';
 const at=spot(sim,'battery',1,1);assert.ok(at,'the Rook\'s fighter hull has room');
 S.command(sim,{type:'installPart',unit:1,ctl:0,serial:5,...at});assert.equal(sim.sortie.orders.length,1,'a Rook accepts an install on its own hull');
 assert.equal(sim.sortie.layouts[1].hull,'fighter');assert.equal(sim.sortie.layouts[0].hull,'capital');
});
test('capabilities follow the installed parts: a second recharge bay doubles the slots; removing it takes them away; nothing caps it',()=>{
 const base=physics([]),slots0=base.sortie.carriers[0].chargeSlots;
 const bays=Array.from({length:6},(_,i)=>({serial:i+1,state:'installed',type:'recharge-bay',rank:0,x:(i%3)*4,y:16+Math.floor(i/3)*4,rotation:0}));
 const big=physics(bays,{0:{grid:{w:40,h:40,front:'E'},size:1,items:[]}});
 S.afterStep(big);assert.equal(big.sortie.carriers[0].chargeSlots,12,'six installed bays, twelve slots, on a hull of any size');
 const one=physics([bays[0]]);S.afterStep(one);assert.equal(one.sortie.carriers[0].chargeSlots,slots0+2);
 // capacitor beside an installed bay speeds charging (pros and cons apply to installed parts too)
 const plain=physics([{...bays[0],x:0,y:0}]);S.afterStep(plain);
 const below=Math.max(...require('../../shared/components/index.js').loadCatalogue().resolve('recharge-bay',{rank:0,size:plain.sortie.layouts[0]?.size??0}).cells.map(c=>c[1]))+1; // directly under the bay, whatever its size
 const withCap=physics([{...bays[0],x:0,y:0},{serial:9,state:'installed',type:'capacitor',rank:2,x:0,y:below,rotation:0}]);S.afterStep(withCap);
 assert.ok(withCap.sortie.carriers[0].chargeRate>plain.sortie.carriers[0].chargeRate);
});
test('repair is offered and priced by the carrier\'s repair bays: no bay no repair; a better bay is cheaper and faster',()=>{
 const sim=physics([]);sim.units[0].weak[0].hp=10;
 assert.equal(S.garageNeed(sim,sim.units[0],'repair').price,5);
 sim.sortie.carriers[0].repairRate=0;assert.deepEqual(S.garageNeed(sim,sim.units[0],'repair'),{kind:null,price:0},'no repair bay: not offered');
 sim.sortie.carriers[0].repairRate=1;sim.sortie.carriers[0].repairEfficiency=2.5;assert.equal(S.garageNeed(sim,sim.units[0],'repair').price,2,'efficiency lowers the price (5 / 2.5)');
 sim.sortie.carriers[0].repairEfficiency=1000;assert.equal(S.garageNeed(sim,sim.units[0],'repair').price,1,'never free');
 sim.sortie.carriers[0].chargeSlots=0;sim.units[0].energy=1;assert.equal(S.garageNeed(sim,sim.units[0],'recharge').price,0,'no recharge bay: no recharge service');
});

// ---- real coordinator: install, uninstall, recovery ----
function context(t){
 const dir=mkdtempSync(join(tmpdir(),'install-')),journal=openJournal(join(dir,'journal.sqlite'));
 let store=openCargoStore(join(dir,'cargo.sqlite')),epoch=1,lose=false;const sup={role:'supervisor',senderId:'S'},ctx=()=>({role:'conductor',senderId:'C',authorityEpoch:epoch});
 const workers=[0,1].map(shard=>createWorkerRuntime({shard}));
 const fixture=f=>{for(const a of f.assets){if(a.kind==='crystal'){a.quantity=0;a.status='DEPLETED';}}return f;};
 const c=createCoordinator({directory:dir,journal,requestWorker:async(s,m,p)=>workers[s][m](p),cargo:{bootstrap:f=>store.bootstrap(fixture(f),sup),snapshot:q=>store.snapshot(q,ctx()),prepare:tx=>store.prepare(tx,ctx()),decide:d=>{const r=store.decide(d,ctx());if(lose&&d.decision==='COMMIT'){lose=false;throw Error('lost receipt');}return r;}},onEpochChange:async next=>{const cur=store.health(sup).result.authority.epoch;for(let e=cur+1;e<=next;e++)assert.equal(store.activate({v:1,partitionId:'cargo-1',senderId:'C',previousEpoch:e-1,newEpoch:e},sup).ok,true);epoch=next;}});
 t.after(()=>{c.close();store.close();journal.close();rmSync(dir,{recursive:true,force:true});});
 return {c,dir,lose:()=>lose=true,reopen(){store.close();store=openCargoStore(join(dir,'cargo.sqlite'));}};
}
function givePart(dir,roundId,serial,fields){ // test helper: put a recovered part straight into the carrier's hold record
 const db=new DatabaseSync(join(dir,'cargo.sqlite')),id=M.holdId(roundId,0),row=db.prepare('SELECT record_json FROM cd_assets WHERE asset_id=?').get(id),a=JSON.parse(row.record_json);
 a.metadata.components=[...(a.metadata.components||[]),{serial,state:'orbit',origin:'test',createdAtMs:1,...fields}];
 db.prepare('UPDATE cd_assets SET record_json=? WHERE asset_id=?').run(JSON.stringify(a),id);db.close();
}
async function orbit(c){c.enqueue({type:'ascend',unit:0,ctl:0});for(let i=0;i<40;i++){const f=await c.step({seats:[0,1]});if(f.deployment.ships.find(s=>s.id===0).state==='extracted')return f;}throw Error('never reached orbit');}
const hold=c=>c.current().economy.assets.find(a=>a.assetId===M.holdId(c.current().roundId,0));
const carrier=f=>f.deployment.ships.find(s=>s.id===0);

test('real coordinator: place a part, see capabilities change, take it out again; one receipt each; recovery does not double it',async t=>{
 const f=context(t),c=f.c;await c.start(settings);await c.step({seats:[0,1]});
 givePart(f.dir,c.current().roundId,501,{type:'recharge-bay',rank:0});await c.recover();
 let frame=await orbit(c);const before=carrier(frame).sortie.chargeSlots;
 const parts=()=>hold(c).metadata.components.find(p=>p.serial===501);
 assert.equal(parts().state,'orbit');
 const ref=physics([]),at=spot(ref,'recharge-bay',0),built=ref.sortie.layouts[0].items[0];
 c.enqueue({type:'installPart',unit:0,ctl:0,serial:501,x:at.x,y:at.y,rotation:at.rotation});f.lose();
 await assert.rejects(c.step({seats:[0,1]}),/lost receipt/);f.reopen();await c.recover();
 assert.equal(parts().state,'installed');assert.deepEqual([parts().x,parts().y,parts().rotation],[at.x,at.y,at.rotation],'installed exactly once after the lost receipt');
 for(let i=0;i<2;i++)frame=await c.step({seats:[0,1]});
 assert.equal(carrier(frame).sortie.chargeSlots,before+2,'the new bay raised the carrier\'s charge slots');
 c.enqueue({type:'uninstallPart',unit:0,ctl:0,serial:501});frame=await c.step({seats:[0,1]});frame=await c.step({seats:[0,1]});
 assert.equal(parts().state,'orbit');assert.equal(parts().x,undefined);assert.equal(carrier(frame).sortie.chargeSlots,before,'removed: back to before');
 c.enqueue({type:'installPart',unit:0,ctl:0,serial:501,x:built.x,y:built.y,rotation:0});await c.step({seats:[0,1]});assert.equal(parts().state,'orbit','overlap refused, nothing changed');
});

// ---- market: components for sale at the seller's price ----
const components=require('./components');
function assetsFor(){
 const mk=(assetId,kind,actorId,extra={})=>({assetId,kind,actorId,status:'ORBIT',quantity:0,capacity:1e9,metadata:{roundId:'r',...(extra.metadata||{})},...extra});
 const sellerHold=mk('r:hold:0','hold','pilot:0',{metadata:{roundId:'r',components:[{serial:1,state:'orbit',type:'capacitor',rank:1}]}});
 const buyerHold=mk('r:hold:4','hold','pilot:1',{metadata:{roundId:'r',components:[]}});
 return new Map([['r:hold:0',sellerHold],['r:hold:4',buyerHold],['r:wallet:0',mk('r:wallet:0','wallet','pilot:0',{quantity:0})],['r:wallet:1',mk('r:wallet:1','wallet','pilot:1',{quantity:500})],['r:station:1',mk('r:station:1','station','pilot:1',{capacity:1000})],['r:station:0',mk('r:station:0','station','pilot:0',{capacity:1000})]]);
}
test('market: a part is listed at the seller\'s price (any whole number), bought at that price, and the price clears',()=>{
 const a=assetsFor(),res={},part=()=>[...a.values()].flatMap(x=>x.metadata.components||[]).find(p=>p.serial===1);
 assert.deepEqual(components.trade({kind:'listPartPriced',serial:1,actorId:'pilot:0',holdId:'r:hold:0',price:0},a,{}),[],'price must be at least 1');
 components.trade({kind:'listPartPriced',serial:1,actorId:'pilot:0',holdId:'r:hold:0',price:120},a,res);
 assert.equal(part().state,'market');assert.equal(part().price,120);
 assert.deepEqual(components.trade({kind:'buyPart',serial:1,actorId:'pilot:1',holdId:'r:hold:4'},assetsFor(),{}),[],'unrelated economy: nothing');
 components.trade({kind:'buyPart',serial:1,actorId:'pilot:1',holdId:'r:hold:4'},a,res);
 assert.equal(a.get('r:wallet:1').quantity,380,'buyer paid 120');assert.equal(a.get('r:wallet:0').quantity,120,'seller got 120');assert.equal(part().state,'storage');assert.equal(part().price,undefined);
 const poor=assetsFor();components.trade({kind:'listPartPriced',serial:1,actorId:'pilot:0',holdId:'r:hold:0',price:900},poor,{});
 assert.deepEqual(components.trade({kind:'buyPart',serial:1,actorId:'pilot:1',holdId:'r:hold:4'},poor,{}),[],'cannot afford it');
 const cheap=assetsFor();components.trade({kind:'listPart',serial:1,actorId:'pilot:0',holdId:'r:hold:0'},cheap,{});components.trade({kind:'buyPart',serial:1,actorId:'pilot:1',holdId:'r:hold:4'},cheap,{});assert.equal(cheap.get('r:wallet:1').quantity,499,'the old unpriced listing still costs 1');
});
test('market orders: a priced listing needs a whole price of at least 1; the effect passes the transaction rules',()=>{
 const sim=physics([part(1,'capacitor')]);
 const order=(price)=>{sim.sortie.orders=[];S.command(sim,{type:'listPart',unit:0,ctl:0,serial:1,...(price===undefined?{}:{price})});return sim.sortie.orders.slice();};
 assert.equal(order()[0].price,undefined);assert.equal(order(250)[0].price,250);assert.equal(order(0).length,0);assert.equal(order(1.5).length,0);assert.equal(order(-3).length,0);
 assert.equal(order(5e9)[0].price,5e9,'no ceiling');
 const P=require('./protocol'),economy={roundId:'install-test',assets:M.fixture(settings,'install-test').assets};
 const hold=economy.assets.find(a=>a.assetId===M.holdId('install-test',0));hold.status='ORBIT';hold.metadata={...hold.metadata,components:[{serial:1,state:'orbit',type:'capacitor',rank:1}]};
 sim.sortie.orders=[];S.command(sim,{type:'listPart',unit:0,ctl:0,serial:1,price:250});
 const frame={shard:0,deployment:{ships:[{id:0,uid:sim.deployment.ships[0].uid,owner:0,role:'dropship',state:'extracted'}]},mining:{orders:sim.sortie.orders,contacts:[],beams:[],serviceAcks:[]},head:{events:[]}};
 const fx=M.effects([frame],{roundId:'install-test',tick:1,attemptSeq:1,epoch:1},economy);
 const e=fx.find(x=>x.kind==='listPartPriced');assert.ok(e&&e.price===250);
 assert.doesNotThrow(()=>P.validateTxn({v:1,economyId:'e',planetId:'p',partitionId:'c',roundId:'install-test',tick:1,attemptSeq:1,economicSeq:1,originEpoch:1,txId:P.hid('tx',['e','p','install-test',1,1,1]),effects:[e]}));
});
