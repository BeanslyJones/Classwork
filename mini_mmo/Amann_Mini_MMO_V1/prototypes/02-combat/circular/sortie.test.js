'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {mkdtempSync,rmSync}=require('node:fs'),{tmpdir}=require('node:os'),{join}=require('node:path');
const {Sim}=require('../sim'),D=require('./deployment'),M=require('./mining'),S=require('./sortie'),P=require('./protocol');
const {openCargoStore}=require('./cargo-store'),{openJournal}=require('./journal'),{createCoordinator}=require('./coordinator'),{createWorkerRuntime}=require('./worker-runtime');
const {saveCheckpoint,restoreCheckpoint}=require('./checkpoint');
const settings={mode:'circular',seed:73,dropSeats:[0,1],radiation:'uniform-matched-v1',deployment:{version:1,rooksPerPilot:3,unload:'timed'},mining:{version:1},overrides:{tickRate:2}};
function physics(){const sim=new Sim(73,{},null,{mode:'circular',dropSeats:[]});const owners=D.initialize(sim,settings,'sortie-test');sim.enableShard(0,2,owners);M.initialize(sim,settings,'sortie-test');D.beforeStep(sim);D.afterStep(sim);return sim;}
test('own docking requires proximity and ownership; returned ship stays aboard and dies with carrier',()=>{
 const sim=physics(),u=sim.units[1],carrier=sim.units[0];
 u.x=carrier.x+S.RULES.dockRadius+1;u.y=carrier.y;
 S.command(sim,{type:'dockOwn',unit:1,ctl:0});assert.equal(u.state,'alive');
 u.x=carrier.x;S.command(sim,{type:'dockOwn',unit:1,ctl:1});assert.equal(u.state,'alive');
 S.command(sim,{type:'dockOwn',unit:1,ctl:0});assert.equal(u.state,'aboard');
 S.command(sim,{type:'dockOwn',unit:1,ctl:0});assert.deepEqual(sim.sortie.carriers[0].docked,[1]);
 sim.tick=2000;D.beforeStep(sim);D.afterStep(sim);assert.equal(u.state,'aboard');D.validate(sim,settings,'sortie-test');
 D.command(sim,{type:'dropDestruct',unit:0,ctl:0});D.beforeStep(sim);D.afterStep(sim);S.afterStep(sim);assert.equal(u.state,'crystallizing');D.validate(sim,settings,'sortie-test');
});
test('abort and closed window return to surface; arrival carries only aboard ships and survives checkpoint',()=>{
 const sim=physics();S.command(sim,{type:'ascend',unit:0,ctl:0});assert.equal(sim.sortie.carriers[0].phase,'ascending');
 S.command(sim,{type:'abortAscent',unit:0,ctl:0});assert.equal(sim.sortie.carriers[0].phase,'surface');
 sim.tick=Math.ceil(1200/sim.dt)-1;S.command(sim,{type:'ascend',unit:0,ctl:0});sim.tick++;S.afterStep(sim);assert.equal(sim.sortie.carriers[0].phase,'surface');
 S.command(sim,{type:'ascend',unit:0,ctl:0});assert.equal(sim.sortie.carriers[0].phase,'surface');
 sim.tick=Math.ceil(2400/sim.dt);S.command(sim,{type:'ascend',unit:0,ctl:0});
 const restored=restoreCheckpoint(saveCheckpoint(sim,{roundId:'sortie-test',tick:sim.tick,shard:0,count:2}));
 for(const s of [sim,restored]){s.tick+=Math.ceil(S.RULES.ascentSeconds/s.dt);S.afterStep(s);S.beforeStep(s);D.validate(s,settings,'sortie-test');assert.equal(s.units[0].state,'extracted');assert.equal(s.units[1].state,'alive');assert.equal(s.units[2].state,'extracted');S.command(s,{type:'abortAscent',unit:0,ctl:0});assert.equal(s.units[0].state,'extracted');}
 assert.deepEqual(restored.sortie,sim.sortie);
});
function setup(t, loadedShips=[2]){
 const dir=mkdtempSync(join(tmpdir(),'sortie-integration-')),journal=openJournal(join(dir,'journal.sqlite'));
 let store=openCargoStore(join(dir,'cargo.sqlite')),epoch=1,lose=false;
 const supervisor={role:'supervisor',senderId:'S'},ctx=()=>({role:'conductor',senderId:'C',authorityEpoch:epoch});
 const workers=[0,1].map(shard=>createWorkerRuntime({shard}));
 function fixture(f){for(const a of f.assets){if(a.kind==='crystal'){a.quantity=0;a.status='DEPLETED';}if(a.kind==='station')a.capacity=30;if(a.kind==='hold'&&loadedShips.some(id=>a.metadata.shipUid.endsWith(':ship:'+id))){a.quantity=60;f.lots.push({lotId:P.hid('lot',['test',a.assetId]),assetId:a.assetId,beneficiaryId:a.actorId,grantId:a.metadata.grantId,itemType:'mineral',quantity:60,revision:0});}}return f;}
 const c=createCoordinator({directory:dir,journal,requestWorker:async(s,m,p)=>workers[s][m](p),cargo:{bootstrap:f=>store.bootstrap(fixture(f),supervisor),snapshot:q=>store.snapshot(q,ctx()),prepare:tx=>store.prepare(tx,ctx()),decide:d=>{const r=store.decide(d,ctx());if(lose&&d.decision==='COMMIT'){lose=false;throw Error('lost receipt');}return r;}},onEpochChange:async next=>{let current=store.health(supervisor).result.authority.epoch;for(let e=current+1;e<=next;e++)assert.equal(store.activate({v:1,partitionId:'cargo-1',senderId:'C',previousEpoch:e-1,newEpoch:e},supervisor).ok,true);epoch=next;}});
 t.after(()=>{c.close();store.close();journal.close();rmSync(dir,{recursive:true,force:true});});
 return {c,lose:()=>lose=true,reopen(){store.close();store=openCargoStore(join(dir,'cargo.sqlite'));}};
}
test('real coordinator commits arrival once, retains overflow, sells once after lost receipt, and preserves surface ships',async t=>{
 const f=setup(t),c=f.c;await c.start(settings);await c.step({seats:[0,1]});
 const id=c.current().roundId,hold=()=>c.current().economy.assets.find(a=>a.assetId===M.holdId(id,2));
 c.enqueue({type:'ascend',unit:0,ctl:1});await c.step({seats:[0,1]});assert.equal(hold().status,'ABOARD');
 c.enqueue({type:'ascend',unit:0,ctl:0});f.lose();let lost=false;
 for(let i=0;i<30;i++){try{await c.step({seats:[0,1]});assert.notEqual(hold().status,'ORBIT');}catch(e){assert.match(e.message,/lost receipt/);lost=true;break;}}
 assert.equal(lost,true);f.reopen();await c.recover();assert.equal(hold().status,'ORBIT');assert.equal(hold().quantity,60);
 assert.equal(c.current().global[1].state,'alive');await c.recover();assert.equal(hold().quantity,60);
 c.enqueue({type:'orbitUnload',unit:2,ctl:1});await c.step({seats:[0,1]});assert.equal(hold().quantity,60);
 c.enqueue({type:'orbitUnload',unit:2,ctl:0});await c.step({seats:[0,1]});assert.equal(hold().quantity,30);
 c.enqueue({type:'orbitUnload',unit:2,ctl:0});await c.step({seats:[0,1]});assert.equal(hold().quantity,30);
 c.enqueue({type:'orbitSellStation',unit:0,ctl:0});f.lose();await assert.rejects(c.step({seats:[0,1]}),/lost receipt/);f.reopen();await c.recover();await c.recover();
 let wallet=c.current().economy.assets.find(a=>a.kind==='wallet'&&a.actorId==='pilot:0');assert.equal(wallet.quantity,30);
 c.enqueue({type:'orbitUnload',unit:2,ctl:0});await c.step({seats:[0,1]});assert.equal(hold().quantity,0);
 c.enqueue({type:'orbitSellStation',unit:0,ctl:0});c.enqueue({type:'orbitSellStation',unit:0,ctl:0});const frame=await c.step({seats:[0,1]});assert.equal(frame.mining.orbit.find(o=>o.seat===0).credits,60);
 c.enqueue({type:'abortAscent',unit:0,ctl:0});await c.step({seats:[0,1]});assert.equal(c.current().global[0].state,'extracted');
});
test('fatal opposing-worker projectile on final ascent tick defeats arrival before any extraction effect',()=>{
 const {ownProjectileSlots}=require('./checkpoint');const roundId='arrival-hit',tick=23,key={roundId,tick,attemptSeq:1,epoch:1},workers=[];
 const economy={roundId,assets:M.fixture(settings,roundId).assets,lots:[]};
 for(const shard of [0,1]){
  const sim=new Sim(73,settings.overrides,null,{mode:'circular',dropSeats:[]});const owners=D.initialize(sim,settings,roundId);M.initialize(sim,settings,roundId);sim.enableShard(shard,2,owners);ownProjectileSlots(sim,shard,2);sim.benchmarkNoAutonomy=true;
  sim.tick=tick;sim.sortie.carriers[0].phase='ascending';sim.sortie.carriers[0].started=0;
  if(shard===1){sim._fireProjectile(sim.units[4],0);const shot=sim.projectiles.find(p=>p.active),carrier=sim.units[0];shot.x=carrier.x;shot.y=carrier.y;shot.vx=shot.vy=0;shot.ttl=0;shot.damage=1e6;shot.aoe=300;}
  const runtime=createWorkerRuntime({shard});assert.equal(runtime.restore({epoch:1,roundId,tick,checkpoint:saveCheckpoint(sim,{roundId,tick,shard,count:2})}).ok,true);workers.push(runtime);
 }
 const input={init:null,seats:[0,1],ghosts:[],hits:[],commands:[],aiEnabled:false,economy},inputHash=P.hash(input);
 const applied=workers.map(w=>w.apply({key,input,inputHash}));assert.ok(applied.every(r=>r.ok));
 const replies=workers.map((w,s)=>w.calculate({key,inputHash,ghosts:applied[1-s].result.owners}));assert.ok(replies.every(r=>r.ok),JSON.stringify(replies.map(r=>r.error)));
 const frames=replies.map(r=>r.result.frame),claims=frames[1].claims.filter(c=>c.target===0);assert.equal(claims.length,1);
 assert.equal(frames[0].deployment.ships[0].sortie.phase,'arriving');assert.ok(!M.effects(frames,key,economy).some(e=>e.kind==='extract'));
 workers.forEach(w=>assert.equal(w.finalize({key,inputHash}).ok,true));
 const nextKey={...key,tick:tick+1,attemptSeq:2},nextInput={...input,hits:claims,ghosts:frames[1].owners},nextHash=P.hash(nextInput);
 const nextApply=workers[0].apply({key:nextKey,input:nextInput,inputHash:nextHash});assert.equal(nextApply.ok,true);assert.equal(nextApply.result.owners[0].state,'crystallizing');
 const next=workers[0].calculate({key:nextKey,inputHash:nextHash,ghosts:frames[1].owners});assert.equal(next.ok,true);
 assert.equal(next.result.frame.deployment.ships[0].sortie.phase,'lost');assert.ok(next.result.frame.deployment.ships.slice(1).every(s=>s.state==='crystallizing'));
 assert.ok(!M.effects([next.result.frame],nextKey,economy).some(e=>e.kind==='extract'));
});
test('return docking is an atomic cargo custody change and replay does not duplicate cargo',async t=>{
 const f=setup(t),c=f.c;await c.start({...settings,overrides:{tickRate:30}});await c.step({seats:[0,1]});
 const roundId=c.current().roundId,hid=M.holdId(roundId,1),before=c.current().economy.assets.find(a=>a.assetId===hid);assert.equal(before.status,'SURFACE');
 c.enqueue({type:'dockOwn',unit:1,ctl:0});f.lose();await assert.rejects(c.step({seats:[0,1]}),/lost receipt/);
 f.reopen();await c.recover();await c.recover();
 const hold=c.current().economy.assets.find(a=>a.assetId===hid);assert.equal(hold.status,'ABOARD');assert.equal(hold.quantity,before.quantity);assert.equal(c.current().global[1].state,'aboard');
 c.enqueue({type:'dockOwn',unit:1,ctl:0});await c.step({seats:[0,1]});assert.equal(c.current().economy.assets.find(a=>a.assetId===hid).revision,hold.revision);
 c.enqueue({type:'dropDestruct',unit:0,ctl:0});await c.step({seats:[0,1]});assert.equal(c.current().global[1].state,'crystallizing');assert.equal(c.current().economy.assets.find(a=>a.assetId===hid).status,'ABOARD');
 for(let i=0;i<40;i++){await c.step({seats:[0,1]});assert.ok(['ABOARD','LOST'].includes(c.current().economy.assets.find(a=>a.assetId===hid).status));}
 assert.equal(c.current().economy.assets.find(a=>a.assetId===hid).status,'LOST');
});
test('two pilots dock, extract, unload and sell on matching ticks',async t=>{
 const f=setup(t,[1,5]), c=f.c, seats=[0,1];
 await c.start({...settings,overrides:{tickRate:30}});
 const step=()=>c.step({seats});
 const both=(type,units)=>seats.forEach(ctl=>c.enqueue({type,unit:units[ctl],ctl}));
 await step();
 both('dockOwn',[1,5]); let frame=await step();
 for(const [seat,id] of [[0,1],[1,5]])assert.equal(frame.mining.orbit[seat].holds.find(h=>h.unit===id).status,'ABOARD');
 both('ascend',[0,4]);
 for(let i=0;i<380;i++){frame=await step();if(frame.mining.orbit.every(o=>o.holds.some(h=>h.status==='ORBIT')))break;}
 assert.ok(frame.deployment.ships.every(ship=>ship.state==='extracted'),'all ships left the surface');
 both('orbitUnload',[1,5]);await step();both('orbitSell',[1,5]);frame=await step();
 f.reopen();await c.recover();frame=await step();
 for(const o of frame.mining.orbit){assert.equal(o.storage,30);assert.equal(o.credits,30);assert.equal(o.holds.reduce((n,h)=>n+h.quantity,0),0);}
});
test('bay opens only for carrier owner and captures own inbound Rook, not outbound or closed-bay craft',()=>{
 const sim=physics(),carrier=sim.units[0],u=sim.units[1],s=sim.sortie.carriers[0];
 const place=(direction)=>{sim.deployment.carriers[0].previous=null;u.x=carrier.x-Math.cos(carrier.heading)*sim.T.unitRadius*2.2;u.y=carrier.y-Math.sin(carrier.heading)*sim.T.unitRadius*2.2;u.vx=carrier.vx+direction*100*Math.cos(carrier.heading);u.vy=carrier.vy+direction*100*Math.sin(carrier.heading);};
 S.command(sim,{type:'bayOpen',unit:0,ctl:1});assert.equal(s.bayOpen,false);place(1);S.afterStep(sim);assert.equal(u.state,'alive');
 S.command(sim,{type:'bayOpen',unit:0,ctl:0});assert.equal(s.bayOpen,true);place(-1);S.afterStep(sim);assert.equal(u.state,'alive');
 place(1);S.afterStep(sim);assert.equal(u.state,'aboard');assert.deepEqual(s.docked,[1]);D.validate(sim,settings,'sortie-test');
 S.command(sim,{type:'bayClose',unit:0,ctl:0});assert.equal(s.bayOpen,false);
});
test('same world supports second drop and extraction; cargo, wallet and ship IDs survive recovery',async t=>{
 const f=setup(t,[2]),c=f.c,seats=[0,1];await c.start(settings);const step=()=>c.step({seats});let frame=await step();
 const round=c.current().roundId,uid=frame.deployment.ships[0].uid;
 const extract=async()=>{c.enqueue({type:'dockOwn',unit:1,ctl:0});c.enqueue({type:'ascend',unit:0,ctl:0});for(let i=0;i<40;i++){frame=await step();if(frame.deployment.ships[0].state==='extracted')return;}assert.fail('no arrival');};
 await extract();c.enqueue({type:'orbitSell',unit:2,ctl:0});frame=await step();assert.equal(frame.mining.orbit[0].credits,60);
 c.enqueue({type:'redeploy',unit:0,ctl:1});frame=await step();assert.equal(frame.deployment.ships[0].state,'extracted');
 c.enqueue({type:'redeploy',unit:0,ctl:0});frame=await step();assert.equal(frame.deployment.ships[0].state,'alive');assert.equal(frame.deployment.ships[0].sortie.sortieNo,1);assert.equal(frame.mining.orbit[0].holds[0].status,'SURFACE');assert.equal(frame.mining.orbit[0].credits,60);
 assert.equal(frame.deployment.ships[0].uid,uid);assert.equal(c.current().roundId,round);f.reopen();await c.recover();frame=await step();
 await extract();assert.equal(frame.deployment.ships[0].sortie.sortieNo,1);assert.equal(frame.mining.orbit[0].credits,60);assert.equal(frame.mining.orbit[0].holds[0].status,'ORBIT');
});
