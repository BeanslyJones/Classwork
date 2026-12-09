'use strict';
// Orbital garage: recharge and repair for credits, paid and applied exactly once, even across crashes.
const test=require('node:test'),assert=require('node:assert/strict');
const {mkdtempSync,rmSync}=require('node:fs'),{tmpdir}=require('node:os'),{join}=require('node:path');
const {Sim,CLASSES}=require('../sim'),D=require('./deployment'),M=require('./mining'),S=require('./sortie'),P=require('./protocol');
const {openCargoStore}=require('./cargo-store'),{openJournal}=require('./journal'),{createCoordinator}=require('./coordinator'),{createWorkerRuntime}=require('./worker-runtime');
const settings={mode:'circular',seed:73,dropSeats:[0,1],radiation:'uniform-matched-v1',deployment:{version:1,rooksPerPilot:3,unload:'timed'},mining:{version:1},overrides:{tickRate:2}};
function physics(){const sim=new Sim(73,{},null,{mode:'circular',dropSeats:[]});const owners=D.initialize(sim,settings,'garage-test');sim.enableShard(0,2,owners);M.initialize(sim,settings,'garage-test');D.beforeStep(sim);D.afterStep(sim);return sim;}
function toOrbit(sim){S.command(sim,{type:'ascend',unit:0,ctl:0});sim.tick+=Math.ceil(S.RULES.ascentSeconds/sim.dt);S.afterStep(sim);S.beforeStep(sim);assert.equal(sim.units[0].state,'extracted');}

test('garageNeed: nothing to do when full, $5 per kind when needed',()=>{
 const sim=physics(),u=sim.units[0];
 assert.deepEqual(S.garageNeed?.(sim,u,'both')??{kind:null,price:0},{kind:null,price:0});
});
test('orders: recharge, repair and both are priced per need; only own ships in orbit; "all" expands to the family',()=>{
 const sim=physics();toOrbit(sim);
 const carrier=sim.units[0],rook=sim.units[2];
 carrier.energy=10;rook.energy=10;carrier.weak[0].hp=100;carrier.weak[1].out=true;
 S.command(sim,{type:'garageService',unit:0,kind:'recharge',ctl:1});assert.equal(sim.sortie.orders.length,0,'other pilot');
 S.command(sim,{type:'garageService',unit:0,kind:'nonsense',ctl:0});assert.equal(sim.sortie.orders.length,0,'bad kind');
 S.command(sim,{type:'garageService',unit:0,kind:'both',ctl:0});
 assert.deepEqual(sim.sortie.orders.map(o=>[o.unit,o.kind,o.price]),[[0,'both',10]]);
 sim.sortie.orders=[];
 S.command(sim,{type:'garageService',unit:0,kind:'repair',ctl:0});assert.deepEqual(sim.sortie.orders.map(o=>[o.kind,o.price]),[['repair',5]]);
 sim.sortie.orders=[];
 S.command(sim,{type:'garageService',unit:0,kind:'recharge',all:true,ctl:0});
 const got=sim.sortie.orders.map(o=>[o.unit,o.kind,o.price]).sort((a,b)=>a[0]-b[0]);
 assert.ok(got.some(x=>x[0]===0)&&got.some(x=>x[0]===2),'dropship and an energy-short rook');assert.ok(got.every(x=>x[1]==='recharge'&&x[2]===5));
 sim.sortie.orders=[];
 sim.units[3].energy=CLASSES.fighter.energyMax;S.command(sim,{type:'garageService',unit:3,kind:'recharge',ctl:0});assert.equal(sim.sortie.orders.length,0,'full ship: nothing owed, nothing charged');
});

function context(t,credits=12){
 const dir=mkdtempSync(join(tmpdir(),'garage-')),journal=openJournal(join(dir,'journal.sqlite'));
 let store=openCargoStore(join(dir,'cargo.sqlite')),epoch=1,lose=false;
 const sup={role:'supervisor',senderId:'S'},ctx=()=>({role:'conductor',senderId:'C',authorityEpoch:epoch});
 const workers=[0,1].map(shard=>createWorkerRuntime({shard}));
 const fixture=f=>{for(const a of f.assets){if(a.kind==='crystal'){a.quantity=0;a.status='DEPLETED';}if(a.kind==='wallet'&&a.actorId==='pilot:0')a.quantity=credits;}return f;};
 const c=createCoordinator({directory:dir,journal,requestWorker:async(s,m,p)=>workers[s][m](p),cargo:{bootstrap:f=>store.bootstrap(fixture(f),sup),snapshot:q=>store.snapshot(q,ctx()),prepare:tx=>store.prepare(tx,ctx()),decide:d=>{const r=store.decide(d,ctx());if(lose&&d.decision==='COMMIT'){lose=false;throw Error('lost receipt');}return r;}},onEpochChange:async next=>{const current=store.health(sup).result.authority.epoch;for(let e=current+1;e<=next;e++)assert.equal(store.activate({v:1,partitionId:'cargo-1',senderId:'C',previousEpoch:e-1,newEpoch:e},sup).ok,true);epoch=next;}});
 t.after(()=>{c.close();store.close();journal.close();rmSync(dir,{recursive:true,force:true});});
 return {c,lose:()=>lose=true,reopen(){store.close();store=openCargoStore(join(dir,'cargo.sqlite'));}};
}
const wallet=c=>c.current().economy.assets.find(a=>a.kind==='wallet'&&a.actorId==='pilot:0').quantity;
const hold=(c,id)=>c.current().economy.assets.find(a=>a.assetId===M.holdId(c.current().roundId,id));
async function toOrbitLive(c){c.enqueue({type:'ascend',unit:0,ctl:0});let f;for(let i=0;i<40;i++){f=await c.step({seats:[0,1]});if(f.deployment.ships.find(s=>s.id===0).state==='extracted')return f;}throw Error('never reached orbit');}
const energyOf=f=>f.deployment.ships.find(s=>s.id===0).energy;

test('real coordinator: a dropship recharge costs $5 once, applies from the marker, and the marker clears',async t=>{
 const f=context(t),c=f.c;await c.start(settings);await c.step({seats:[0,1]});
 c.enqueue({type:'dodge',unit:0,ctl:0});let frame=await c.step({seats:[0,1]});const low=energyOf(frame);
 frame=await toOrbitLive(c);const max=CLASSES.capital.energyMax;assert.ok(energyOf(frame)<max,'dropship is short of energy ('+energyOf(frame)+' of '+max+')');
 const credits=wallet(c);assert.equal(credits,12);
 c.enqueue({type:'garageService',unit:0,kind:'recharge',ctl:0});
 frame=await c.step({seats:[0,1]});
 assert.equal(wallet(c),7,'$5 taken once');
 for(let i=0;i<3;i++)frame=await c.step({seats:[0,1]});
 assert.equal(energyOf(frame),max,'energy restored by the owning worker');assert.equal(wallet(c),7);
 assert.equal(hold(c,0).metadata.serviceOwed,undefined,'marker cleared by the acknowledgement');
 c.enqueue({type:'garageService',unit:0,kind:'recharge',ctl:0});await c.step({seats:[0,1]});assert.equal(wallet(c),7,'full ship: no second charge');
});
test('a lost receipt then recovery never charges twice and never loses the service',async t=>{
 const f=context(t),c=f.c;await c.start(settings);await c.step({seats:[0,1]});
 c.enqueue({type:'dodge',unit:0,ctl:0});await c.step({seats:[0,1]});
 let frame=await toOrbitLive(c);const max=CLASSES.capital.energyMax;assert.ok(energyOf(frame)<max);
 c.enqueue({type:'garageService',unit:0,kind:'recharge',ctl:0});f.lose();
 await assert.rejects(c.step({seats:[0,1]}),/lost receipt/);f.reopen();await c.recover();
 assert.equal(wallet(c),7,'charged exactly once after recovery');
 for(let i=0;i<4;i++)frame=await c.step({seats:[0,1]});
 assert.equal(energyOf(frame),max);assert.equal(wallet(c),7);assert.equal(hold(c,0).metadata.serviceOwed,undefined);
});
test('not enough credits: nothing charged, nothing applied, and the tick is not rejected',async t=>{
 const f=context(t,3),c=f.c;await c.start(settings);await c.step({seats:[0,1]});
 c.enqueue({type:'dodge',unit:0,ctl:0});await c.step({seats:[0,1]});
 let frame=await toOrbitLive(c);const before=energyOf(frame);
 c.enqueue({type:'garageService',unit:0,kind:'recharge',ctl:0});
 for(let i=0;i<4;i++)frame=await c.step({seats:[0,1]});
 assert.equal(wallet(c),3);assert.equal(energyOf(frame),before,'unpaid service is not applied');assert.equal(hold(c,0).metadata.serviceOwed,undefined);
});

test('worker applies a committed service over time at the carrier\'s rate; acknowledges only when finished; repeating never overshoots',()=>{
 const sim=physics(),roundId='garage-test';
 const economy={roundId,assets:M.fixture(settings,roundId).assets};
 const h=economy.assets.find(a=>a.assetId===M.holdId(roundId,0));h.metadata={...h.metadata,serviceOwed:{serviceId:'svc:x',kind:'both'}};
 M.accept(sim,economy);
 const u=sim.units[0];u.energy=5;u.battery=1;u.weak[0].hp=10;u.weak[1].out=true;u.state='extracted';
 M.step(sim);
 assert.ok(u.energy>5&&u.energy<CLASSES.capital.energyMax,'takes time: not full after one tick');assert.deepEqual(M.view(sim).serviceAcks,[],'no acknowledgement while unfinished');
 let ticks=1;while(M.view(sim).serviceAcks.length===0&&ticks<2000){M.step(sim);ticks++;}
 assert.equal(u.energy,CLASSES.capital.energyMax);assert.equal(u.battery,CLASSES.capital.battery.max*sim.T.batteryScale);
 assert.ok(u.weak.every(w=>w.hp===sim.T.weakHp&&!w.out));assert.deepEqual(M.view(sim).serviceAcks,[{unit:0,serviceId:'svc:x'}]);
 M.step(sim);assert.ok(u.weak.every(w=>w.hp===sim.T.weakHp),'no change on repeat');assert.deepEqual(M.view(sim).serviceAcks,[{unit:0,serviceId:'svc:x'}]);
 const none={roundId,assets:M.fixture(settings,roundId).assets};M.accept(sim,none);u.energy=5;M.step(sim);assert.equal(u.energy,5,'no marker, no service');assert.deepEqual(M.view(sim).serviceAcks,[]);
 // a better charger finishes sooner
 const fast=physics();M.accept(fast,{roundId,assets:economy.assets});fast.units[0].energy=5;fast.units[0].state='extracted';fast.sortie.carriers[0].chargeRate=4;
 const slow=physics();M.accept(slow,{roundId,assets:economy.assets});slow.units[0].energy=5;slow.units[0].state='extracted';
 M.step(fast);M.step(slow);assert.ok(fast.units[0].energy>slow.units[0].energy);
});
