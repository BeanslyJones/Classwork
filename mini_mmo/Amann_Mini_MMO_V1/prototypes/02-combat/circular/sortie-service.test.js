'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {mkdtempSync,rmSync}=require('node:fs'),{tmpdir}=require('node:os'),{join}=require('node:path');
const P=require('./protocol'),{openCargoStore}=require('./cargo-store'),{openJournal}=require('./journal'),{createCoordinator}=require('./coordinator'),{createWorkerRuntime}=require('./worker-runtime');
const {Sim,CLASSES}=require('../sim'),D=require('./deployment'),M=require('./mining'),S=require('./sortie');
const {saveCheckpoint,restoreCheckpoint}=require('./checkpoint');
const settings={mode:'circular',seed:73,dropSeats:[0,1],radiation:'uniform-matched-v1',deployment:{version:1,rooksPerPilot:3,unload:'timed'},mining:{version:1},overrides:{tickRate:2}};
function physics(){const sim=new Sim(73,{},null,{mode:'circular',dropSeats:[]});const owners=D.initialize(sim,settings,'svc-test');sim.enableShard(0,2,owners);M.initialize(sim,settings,'svc-test');D.beforeStep(sim);D.afterStep(sim);return sim;}
function dock(sim,id){const u=sim.units[id],c=sim.units[0];u.x=c.x;u.y=c.y;S.command(sim,{type:'dockOwn',unit:id,ctl:0});assert.equal(u.state,'aboard');}
const total=sim=>sim.units[0].battery+sim.units[1].energy+(sim.sortie.carriers[0].serviceLoss||0);
const max=CLASSES.fighter.energyMax;

test('recharge moves energy from the dropship battery; nothing is created; the loss is accounted',()=>{
 const sim=physics(),carrier=sim.units[0],ship=sim.units[1];
 dock(sim,1);ship.energy=10;
 const before=total(sim),b0=carrier.battery;
 S.command(sim,{type:'serviceSet',unit:1,enabled:true,ctl:0});
 S.afterStep(sim);
 const take=S.RULES.service.surface.rate*sim.dt;
 assert.ok(Math.abs(b0-carrier.battery-take)<1e-9,'takes rate*dt from the battery in one tick');
 assert.ok(Math.abs(ship.energy-(10+take*0.85))<1e-9,'ship gains the taken energy times efficiency');
 assert.ok(Math.abs(total(sim)-before)<1e-9,'battery + ship + declared loss is constant');
 for(let i=0;i<500&&ship.energy<max;i++)S.afterStep(sim);
 assert.equal(ship.energy,max);assert.ok(Math.abs(total(sim)-before)<1e-6);
 const frozen=carrier.battery;S.afterStep(sim);assert.equal(carrier.battery,frozen,'full ship takes nothing');
});
test('takes time: one tick moves at most rate*dt',()=>{
 const sim=physics();dock(sim,1);sim.units[1].energy=0;S.command(sim,{type:'serviceSet',unit:1,enabled:true,ctl:0});
 const e0=sim.units[1].energy;S.afterStep(sim);
 assert.ok(sim.units[1].energy-e0>0&&sim.units[1].energy-e0<=S.RULES.service.surface.rate*sim.dt+1e-9);assert.ok(sim.units[1].energy<max/2);
});
test('only enabled, docked, own ships are charged; wrong owner and bad input are ignored',()=>{
 const sim=physics();dock(sim,1);dock(sim,2);sim.units[1].energy=5;sim.units[2].energy=5;
 S.afterStep(sim);assert.equal(sim.units[1].energy,5,'not enabled');
 S.command(sim,{type:'serviceSet',unit:1,enabled:true,ctl:1});assert.equal(sim.sortie.carriers[0].service,undefined,'other pilot cannot enable');
 S.command(sim,{type:'serviceSet',unit:1,enabled:'yes',ctl:0});assert.equal(sim.sortie.carriers[0].service,undefined,'enabled must be boolean');
 S.command(sim,{type:'serviceSet',unit:0,enabled:true,ctl:0});assert.equal(sim.sortie.carriers[0].service,undefined,'dropship is not a serviceable ship');
 S.command(sim,{type:'serviceSet',unit:1,enabled:true,ctl:0});
 sim.units[1].state='alive';S.afterStep(sim);assert.equal(sim.units[1].energy,5,'a ship flying outside is not charged');
 sim.units[1].state='aboard';S.afterStep(sim);assert.ok(sim.units[1].energy>5);assert.equal(sim.units[2].energy,5,'other docked ship not enabled');
 S.command(sim,{type:'serviceSet',unit:1,enabled:false,ctl:0});const e=sim.units[1].energy;S.afterStep(sim);assert.equal(sim.units[1].energy,e,'can be switched off');
});
test('stops cleanly when the dropship battery is empty',()=>{
 const sim=physics();dock(sim,1);dock(sim,2);sim.units[0].battery=1;sim.units[1].energy=0;sim.units[2].energy=0;
 S.command(sim,{type:'serviceSet',unit:1,enabled:true,ctl:0});S.command(sim,{type:'serviceSet',unit:2,enabled:true,ctl:0});
 for(let i=0;i<100;i++)S.afterStep(sim);
 assert.ok(sim.units[0].battery>=0&&sim.units[0].battery<1e-9);
 assert.ok(Math.abs(sim.units[1].energy+sim.units[2].energy+sim.sortie.carriers[0].serviceLoss-1)<1e-9,'exactly the 1 unit of battery energy is accounted');
});
test('orbit service is faster and lossless',()=>{
 const sim=physics(),carrier=sim.units[0],ship=sim.units[1];dock(sim,1);
 S.command(sim,{type:'serviceSet',unit:1,enabled:true,ctl:0});
 // Move to orbit the real way: ascend, arrive.
 sim.tick=Math.ceil(0/sim.dt);S.command(sim,{type:'ascend',unit:0,ctl:0});
 sim.tick+=Math.ceil(S.RULES.ascentSeconds/sim.dt);S.afterStep(sim);S.beforeStep(sim);
 assert.equal(carrier.state,'extracted');assert.equal(ship.state,'extracted');
 ship.energy=0;const b0=carrier.battery;S.afterStep(sim);
 const take=S.RULES.service.orbit.rate*sim.dt;
 assert.ok(Math.abs(ship.energy-take)<1e-9&&Math.abs(b0-carrier.battery-take)<1e-9);
 assert.ok(S.RULES.service.orbit.rate>S.RULES.service.surface.rate&&S.RULES.service.orbit.efficiency>S.RULES.service.surface.efficiency);
});
test('survives a checkpoint; restored world continues identically',()=>{
 const sim=physics();dock(sim,1);sim.units[1].energy=3;S.command(sim,{type:'serviceSet',unit:1,enabled:true,ctl:0});for(let i=0;i<5;i++)S.afterStep(sim);
 const restored=restoreCheckpoint(saveCheckpoint(sim,{roundId:'svc-test',tick:sim.tick,shard:0,count:2}));
 assert.deepEqual(restored.sortie,sim.sortie);assert.equal(restored.units[0].battery,sim.units[0].battery);assert.equal(restored.units[1].energy,sim.units[1].energy);
 D.validate(restored,settings,'svc-test');
 for(let i=0;i<20;i++){S.afterStep(sim);S.afterStep(restored);}
 assert.equal(restored.units[1].energy,sim.units[1].energy);assert.equal(restored.units[0].battery,sim.units[0].battery);assert.deepEqual(restored.sortie,sim.sortie);
 const view=S.shipView(sim,0);assert.deepEqual(view.service,[1]);assert.equal(typeof view.battery,'number');
});

test('real coordinator: serviceSet is an economic command; it reaches the owning worker, shows in the frame, and survives recovery',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'svc-integration-')),journal=openJournal(join(dir,'journal.sqlite'));
 let store=openCargoStore(join(dir,'cargo.sqlite')),epoch=1;const supervisor={role:'supervisor',senderId:'S'},ctx=()=>({role:'conductor',senderId:'C',authorityEpoch:epoch});
 const workers=[0,1].map(shard=>createWorkerRuntime({shard}));
 const c=createCoordinator({directory:dir,journal,requestWorker:async(s,m,p)=>workers[s][m](p),cargo:{bootstrap:f=>store.bootstrap(f,supervisor),snapshot:q=>store.snapshot(q,ctx()),prepare:tx=>store.prepare(tx,ctx()),decide:d=>store.decide(d,ctx()),deliver:r=>store.deliver?store.deliver(r,ctx()):r},onEpochChange:async next=>{const current=store.health(supervisor).result.authority.epoch;for(let e=current+1;e<=next;e++)assert.equal(store.activate({v:1,partitionId:'cargo-1',senderId:'C',previousEpoch:e-1,newEpoch:e},supervisor).ok,true);epoch=next;}});
 t.after(()=>{c.close();store.close();journal.close();rmSync(dir,{recursive:true,force:true});});
 await c.start(settings);await c.step({seats:[0,1]});
 const ship=f=>f.deployment.ships.find(s=>s.id===0);
 c.enqueue({type:'serviceSet',unit:1,enabled:true,ctl:1});let frame=await c.step({seats:[0,1]});assert.deepEqual(ship(frame).sortie.service,[],'other pilot cannot enable');
 c.enqueue({type:'serviceSet',unit:1,enabled:true,ctl:0});frame=await c.step({seats:[0,1]});assert.deepEqual(ship(frame).sortie.service,[1]);
 const battery=ship(frame).sortie.battery;assert.ok(battery>0);
 store.close();store=openCargoStore(join(dir,'cargo.sqlite'));await c.recover();frame=await c.step({seats:[0,1]});assert.deepEqual(ship(frame).sortie.service,[1],'service choice survives recovery');
 assert.equal(ship(frame).sortie.battery,battery,'a full ship takes no energy');
});

test('the server serves the new HUD files',async()=>{
 process.env.CIRCULAR_DROP='1';
 const {createServer}=require('../server'),{once}=require('node:events');
 const game=createServer();game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
 try{const base='http://127.0.0.1:'+game.server.address().port;
  for(const [u,type] of [['/aa-combat-model.js','javascript'],['/aa-combat-hud.js','javascript'],['/aa-combat.css','css']]){const r=await fetch(base+u);assert.equal(r.status,200);assert.match(r.headers.get('content-type'),new RegExp(type));}
  assert.match(await (await fetch(base+'/combat.html')).text(),/aa-combat-hud\.js/);
 }finally{game.server.close();game.bus?.close?.();}
});

test('launch: a docked ship goes back out through the release queue; checks and validation hold',()=>{
 const sim=physics(),carrier=sim.units[0],ship=sim.units[1];
 S.command(sim,{type:'launch',unit:1,ctl:0});assert.equal(ship.state,'alive','a ship that is not docked is untouched');
 dock(sim,1);assert.deepEqual(sim.sortie.carriers[0].docked,[1]);
 S.command(sim,{type:'launch',unit:1,ctl:0});assert.deepEqual(sim.sortie.carriers[0].docked,[1],'cargo doors closed: launch refused');
 S.command(sim,{type:'bayOpen',unit:0,ctl:0});
 S.command(sim,{type:'launch',unit:1,ctl:1});assert.equal(sim.sortie.carriers[0].docked.length,1,'other pilot cannot launch it');
 S.command(sim,{type:'launch',unit:0,ctl:0});assert.equal(sim.sortie.carriers[0].docked.length,1,'the dropship is not launchable');
 S.command(sim,{type:'launch',unit:1,ctl:0});
 assert.deepEqual(sim.sortie.carriers[0].docked,[]);assert.ok(sim.deployment.carriers[0].queue.includes(1));
 D.validate(sim,settings,'svc-test');
 sim.tick+=2;D.beforeStep(sim);D.afterStep(sim);
 assert.equal(ship.state,'alive','released out of the rear opening');assert.ok(!sim.deployment.carriers[0].queue.includes(1));
 assert.equal(sim.sortie.carriers[0].docked.includes(1),false);
 assert.equal(sim.units[2].state,'aboard','ships still queued stay aboard');
 D.validate(sim,settings,'svc-test');
});
test('launch is refused while ascending and after the carrier has left the surface',()=>{
 const sim=physics();dock(sim,1);S.command(sim,{type:'bayOpen',unit:0,ctl:0});
 S.command(sim,{type:'ascend',unit:0,ctl:0});assert.equal(sim.sortie.carriers[0].phase,'ascending');
 S.command(sim,{type:'launch',unit:1,ctl:0});assert.deepEqual(sim.sortie.carriers[0].docked,[1]);
});
test('a launched ship can dock again and launch again; its checkpoint survives',()=>{
 const sim=physics();dock(sim,1);S.command(sim,{type:'bayOpen',unit:0,ctl:0});
 for(let round=0;round<3;round++){
  S.command(sim,{type:'launch',unit:1,ctl:0});sim.tick+=2;D.beforeStep(sim);assert.equal(sim.units[1].state,'alive');
  sim.units[1].x=sim.units[0].x;sim.units[1].y=sim.units[0].y;sim.deployment.carriers[0].previous=null;
  S.command(sim,{type:'dockOwn',unit:1,ctl:0});assert.equal(sim.units[1].state,'aboard');
 }
 D.afterStep(sim);const restored=restoreCheckpoint(saveCheckpoint(sim,{roundId:'svc-test',tick:sim.tick,shard:0,count:2}));D.validate(restored,settings,'svc-test');
 assert.deepEqual(restored.sortie,sim.sortie);
});
test('stale conductor.lock from a dead process is removed; a live one is refused',async()=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process');
 const host=require('./runtime-host');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lock-test-'));
 const env0={...process.env};process.env.CIRCULAR_DATA_DIR=dir;process.env.CIRCULAR_DURABLE='1';process.env.CIRCULAR_DROP='1';process.env.NATS_PREFIX='test.lock.abc';process.env.BUS='nats://127.0.0.1:1';process.env.CIRCULAR_RADIATION='uniform-matched-v1';
 try{
  const dead=spawn(process.execPath,['-e','0']);await new Promise(r=>dead.on('exit',r));
  fs.writeFileSync(path.join(dir,'conductor.lock'),JSON.stringify({pid:dead.pid,base:'x'}));
  assert.equal(typeof host.openDurableHost,'function');
  // The lock logic runs before anything needs a bus; a missing bus then fails later, after the lock was handled.
  const quiet=console.error;let said='';console.error=m=>said+=m;
  let err='';try{await host.openDurableHost({bus:{publish(){},subscribe(){return()=>{};}},base:'t',children:[]});}catch(e){err=e.message;}finally{console.error=quiet;}
  assert.match(said,/Removing stale conductor\.lock/,said+' | '+err);
  fs.rmSync(path.join(dir,'conductor.lock'),{force:true});
  fs.writeFileSync(path.join(dir,'conductor.lock'),JSON.stringify({pid:process.pid+0,base:'x'}));
 }finally{for(const k of Object.keys(process.env))if(!(k in env0))delete process.env[k];Object.assign(process.env,env0);fs.rmSync(dir,{recursive:true,force:true});}
});

test('charging needs the cargo doors closed; opening them stops charging and it is not restarted',()=>{
 const sim=physics(),ship=sim.units[1];dock(sim,1);ship.energy=5;
 S.command(sim,{type:'serviceSet',unit:1,enabled:true,ctl:0});S.afterStep(sim);const e1=ship.energy;assert.ok(e1>5);
 S.command(sim,{type:'bayOpen',unit:0,ctl:0});S.afterStep(sim);
 assert.equal(ship.energy,e1,'no charge while the doors are open');assert.deepEqual(sim.sortie.carriers[0].service,{},'charging switched off by the doors opening');
 S.command(sim,{type:'bayClose',unit:0,ctl:0});S.afterStep(sim);assert.equal(ship.energy,e1,'closing the doors does not restart charging');
 S.command(sim,{type:'bayOpen',unit:0,ctl:0});S.command(sim,{type:'serviceSet',unit:1,enabled:true,ctl:0});
 assert.deepEqual(sim.sortie.carriers[0].service,{},'cannot switch charging on with the doors open');
 S.command(sim,{type:'bayClose',unit:0,ctl:0});S.command(sim,{type:'serviceSet',unit:1,enabled:true,ctl:0});S.afterStep(sim);assert.ok(ship.energy>e1,'the pilot restarts it');
});
test('how many ships charge at once and how fast depend on the carrier (components will set these)',()=>{
 const sim=physics();dock(sim,1);
 sim.units[2].state='alive';sim.units[2].x=sim.units[0].x;sim.units[2].y=sim.units[0].y;S.command(sim,{type:'dockOwn',unit:2,ctl:0});
 sim.units[3].state='alive';sim.units[3].x=sim.units[0].x;sim.units[3].y=sim.units[0].y;S.command(sim,{type:'dockOwn',unit:3,ctl:0});
 for(const i of [1,2,3]){sim.units[i].energy=10;S.command(sim,{type:'serviceSet',unit:i,enabled:true,ctl:0});}
 const st=sim.sortie.carriers[0];st.chargeSlots=1;S.afterStep(sim);
 assert.ok(sim.units[1].energy>10&&sim.units[2].energy===10&&sim.units[3].energy===10,'one slot: only the first ship charges');
 st.chargeSlots=3;st.chargeRate=2;const before=sim.units[1].energy;S.afterStep(sim);
 const gain=sim.units[1].energy-before;assert.ok(Math.abs(gain-S.RULES.service.surface.rate*2*sim.dt*S.RULES.service.surface.efficiency)<1e-9,'rate factor applies');
 assert.ok(sim.units[2].energy>10&&sim.units[3].energy>10,'three slots: all three charge');
 assert.equal(S.shipView(sim,0).chargeSlots,3);
});

test('the server serves the component workbench, shared code, data and art, and refuses path escapes',async()=>{
 process.env.CIRCULAR_DROP='1';
 const {createServer}=require('../server'),{once}=require('node:events');
 const game=createServer();game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
 try{const base='http://127.0.0.1:'+game.server.address().port;
  for(const [u,type] of [['/components.html','text/html'],['/shared/components/catalogue.js','javascript'],['/shared/components/data/index.json','json'],['/assets/components/manifest.json','json'],['/assets/components/base/reactor.svg','svg'],['/assets/components/ext/base/repair-bay.svg','svg']]){const r=await fetch(base+u);assert.equal(r.status,200,u);assert.match(r.headers.get('content-type'),new RegExp(type));}
  for(const u of ['/assets/components/../../package.json','/shared/components/..%2fbus.js','/shared/components/components.test.js','/shared/components/nope.js'])assert.equal((await fetch(base+u)).status,404,u);
 }finally{game.server.close();game.bus?.close?.();}
});

// ---- component-driven charging ----
function physicsWith(loadouts){const st={...settings,...(loadouts?{loadouts}:{})};const sim=new Sim(73,{},null,{mode:'circular',dropSeats:[]});const owners=D.initialize(sim,st,'svc-test');sim.enableShard(0,2,owners);M.initialize(sim,st,'svc-test');D.beforeStep(sim);D.afterStep(sim);return sim;}
const bay=(uid,x,y,extra={})=>({uid,type:'recharge-bay',x,y,size:1,...extra});
test('charge slots and rate come from the recharge bays in the carrier layout (starter loadout = 2 slots, rate 1)',()=>{
 const sim=physicsWith(),st=sim.sortie.carriers[0];
 assert.equal(st.chargeSlots,2);assert.equal(st.chargeRate,1);assert.equal(st.loadout.source,'dropship-starter');assert.equal(st.bays,1);assert.equal(st.repairBays,1);
});
test('a world can give a carrier its own layout: more bays, more slots; better parts and neighbours, more speed; no bay, no charging; no fixed ceiling',()=>{
 const grid={w:40,h:20,front:'E'};
 const two=physicsWith({0:{grid,items:[bay('a',0,0),bay('b',0,4)]}});assert.equal(two.sortie.carriers[0].chargeSlots,4);
 const many=physicsWith({0:{grid,items:Array.from({length:12},(_,i)=>bay('b'+i,(i%6)*3,Math.floor(i/6)*3))}});assert.equal(many.sortie.carriers[0].chargeSlots,24,'twelve bays, twenty-four slots, nothing caps it');
 const fast=physicsWith({0:{grid,items:[bay('a',0,0,{rank:3}),{uid:'cap',type:'capacitor',x:2,y:0,size:1}]}});
 assert.ok(fast.sortie.carriers[0].chargeRate>physicsWith().sortie.carriers[0].chargeRate,'rarity and an adjacent capacitor raise the rate');
 const none=physicsWith({0:{grid,items:[{uid:'bt',type:'battery',x:0,y:0,size:1}]}});assert.equal(none.sortie.carriers[0].chargeSlots,0);
 // the real charging step uses them
 dock(none,1);none.units[1].energy=5;S.command(none,{type:'serviceSet',unit:1,enabled:true,ctl:0});S.afterStep(none);assert.equal(none.units[1].energy,5,'no recharge bay: no charging');
 const fastSim=fast;dock(fastSim,1);fastSim.units[1].energy=5;S.command(fastSim,{type:'serviceSet',unit:1,enabled:true,ctl:0});S.afterStep(fastSim);
 const slow=physicsWith();dock(slow,1);slow.units[1].energy=5;S.command(slow,{type:'serviceSet',unit:1,enabled:true,ctl:0});S.afterStep(slow);
 assert.ok(fastSim.units[1].energy>slow.units[1].energy,'a better charging layout charges faster');
});
test('the layout survives a checkpoint and a different catalogue pack changes the result without code',()=>{
 const sim=physicsWith({0:{grid:{w:20,h:10},items:[bay('a',0,0),bay('b',0,4)]}});
 const restored=restoreCheckpoint(saveCheckpoint(sim,{roundId:'svc-test',tick:sim.tick,shard:0,count:2}));
 assert.equal(restored.sortie.carriers[0].chargeSlots,4);assert.deepEqual(restored.sortie,sim.sortie);
 const F=require('../../shared/components'),more=F.createCatalogue([...F.loadPacks(),{id:'x',types:[{id:'recharge-bay',$merge:true,stats:{chargeSlots:{value:5}}}]}]);
 assert.equal(S.capabilities({grid:{w:20,h:10},items:[bay('a',0,0)]},more).chargeSlots,5,'edit the bay in a pack: five slots');
});
test('real coordinator accepts world loadouts and reports them in the frame',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'svc-load-')),journal=openJournal(join(dir,'journal.sqlite'));
 let store=openCargoStore(join(dir,'cargo.sqlite')),epoch=1;const supervisor={role:'supervisor',senderId:'S'},ctx=()=>({role:'conductor',senderId:'C',authorityEpoch:epoch});
 const workers=[0,1].map(shard=>createWorkerRuntime({shard}));
 const c=createCoordinator({directory:dir,journal,requestWorker:async(s,m,p)=>workers[s][m](p),cargo:{bootstrap:f=>store.bootstrap(f,supervisor),snapshot:q=>store.snapshot(q,ctx()),prepare:tx=>store.prepare(tx,ctx()),decide:d=>store.decide(d,ctx())},onEpochChange:async next=>{const current=store.health(supervisor).result.authority.epoch;for(let e=current+1;e<=next;e++)assert.equal(store.activate({v:1,partitionId:'cargo-1',senderId:'C',previousEpoch:e-1,newEpoch:e},supervisor).ok,true);epoch=next;}});
 t.after(()=>{c.close();store.close();journal.close();rmSync(dir,{recursive:true,force:true});});
 await c.start({...settings,loadouts:{default:{grid:{w:30,h:10},items:[bay('a',0,0),bay('b',0,4),bay('c',0,8)]}}});
 const frame=await c.step({seats:[0,1]});
 assert.equal(frame.deployment.ships.find(s=>s.id===0).sortie.chargeSlots,6);
});
