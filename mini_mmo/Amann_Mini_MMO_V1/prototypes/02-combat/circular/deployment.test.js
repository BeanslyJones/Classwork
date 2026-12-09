'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {mkdtempSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {Sim,CLASSES}=require('../sim');
const D=require('./deployment');
const {saveCheckpoint,restoreCheckpoint}=require('./checkpoint');
const {createCoordinator}=require('./coordinator');
const {createWorkerRuntime}=require('./worker-runtime');
const {openJournal}=require('./journal');
const settings=(n=1,unload='sequential')=>({mode:'circular',seed:73,dropSeats:Array.from({length:n},(_,i)=>i),radiation:'uniform-matched-v1',deployment:{version:1,rooksPerPilot:3,unload}});
function direct(unload='sequential'){
  const s=settings(1,unload),sim=new Sim(s.seed,{},null,{mode:'circular',dropSeats:[]});
  const owners=D.initialize(sim,s,'round-deployment');sim.enableShard(0,2,owners);
  sim.benchmarkNoAutonomy=true;sim.human=[false,false];
  return sim;
}
const step=sim=>{D.beforeStep(sim);sim.step();D.afterStep(sim);};
for(const n of [1,3,4,8])test(n+' pilots have stable manifests, one writer per family, and recoverable deployment',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'deployment-')),journal=openJournal(join(dir,'journal.sqlite'));
  const workers=[0,1].map(shard=>createWorkerRuntime({shard}));
  const c=createCoordinator({directory:dir,journal,requestWorker:async(s,m,p)=>workers[s][m](p),cargo:{prepare(){throw Error('unexpected economics');},decide(){throw Error('unexpected economics');}}});
  t.after(()=>{c.close();journal.close();rmSync(dir,{recursive:true,force:true});});
  await c.start(settings(n));const f=await c.step({seats:settings(n).dropSeats});
  assert.equal(f.count,n*4);assert.equal(f.deployment.ships.length,n*4);
  assert.equal(new Set(f.deployment.ships.map(s=>s.uid)).size,n*4);
  for(const seat of settings(n).dropSeats){
    const group=f.deployment.ships.filter(s=>s.owner===seat);
    assert.equal(group.filter(s=>s.role==='dropship').length,1);
    assert.equal(new Set(group.map(s=>s.worker)).size,1);
    assert.deepEqual(group.map(s=>s.state),['alive','alive','aboard','aboard']);
  }
  assert.equal(f.events.filter(e=>e.type==='dropReleased').length,n);
  const before=c.current();await c.recover();assert.deepEqual(c.current(),before);
  const next=await c.step({seats:[]});assert.equal(next.count,n*4);
  assert.deepEqual(next.deployment.ships.map(s=>s.uid),f.deployment.ships.map(s=>s.uid));
  assert.equal(next.deployment.ships.filter(s=>s.state==='aboard').length,n*2,'disconnect does not abandon passengers');
  const client=new Sim(1,{},null,{mode:'skirmish'});client.applySnapshot(next);
  assert.equal(client.units.length,next.count,'full deployment snapshot removes initial skirmish roster');
  assert.ok(client.units.filter(u=>u.state==='aboard').every(u=>u.hidden));
  assert.ok(client.units.filter(u=>u.state==='alive').every(u=>!u.hidden));
});
test('sequential release physically clears the exit; no release immunity',()=>{
  const sim=direct();const c=sim.units[0];
  assert.equal(sim.units[1].state,'aboard');
  D.beforeStep(sim);assert.equal(sim.units[1].state,'alive');
  assert.ok(Math.hypot(sim.units[1].x-c.x,sim.units[1].y-c.y)<sim.T.unitRadius*CLASSES.capital.size);
  const energy=sim.units[1].energy;sim._damage(sim.units[1],5,'test-shot');assert.equal(sim.units[1].energy,energy-5);
  sim.step();D.afterStep(sim);assert.equal(sim.units[2].state,'aboard');
  // Block the exit with the already released ship; sequential cannot teleport
  // another ship through it even after many scheduling checks.
  for(let i=0;i<5;i++){sim.units[1].x=c.x;sim.units[1].y=c.y;step(sim);assert.equal(sim.units[2].state,'aboard');}
  sim.units[1].x=c.x+1000;step(sim);assert.equal(sim.units[2].state,'alive');
  for(let i=0;i<100&&sim.units[3].state==='aboard';i++)step(sim);
  assert.equal(sim.units[3].state,'alive');assert.equal(D.view(sim).ships[0].remaining,0);
});
test('timed schedule releases at 0, 60 and 120 simulation seconds, first immediately',()=>{
  const sim=direct('timed'),events=[];
  for(let i=0;i<=3600;i++){step(sim);events.push(...sim.events.filter(e=>e.type==='dropReleased'));}
  assert.deepEqual(events.map(e=>e.tick),[0,1800,3600]);
  assert.deepEqual(events.map(e=>e.unit),[1,2,3]);
});
test('fatal arrival hit defeats release; later dropship death kills only still-aboard ships',()=>{
  const early=direct();early._damage(early.units[0],10000,'test-shot');step(early);
  assert.ok(early.units.every(u=>u.state==='crystallizing'));assert.equal(early.units.filter(u=>u.state==='alive').length,0);
  assert.equal(early.events.filter(e=>e.type==='dropPassengerLost').length,3);
  const late=direct();step(late);late._damage(late.units[0],10000,'test-shot');step(late);
  assert.equal(late.units[1].state,'alive');assert.equal(late.units[2].state,'crystallizing');assert.equal(late.units[3].state,'crystallizing');
  assert.equal(late.units[2].energy,0);step(late);assert.equal(late.events.filter(e=>e.type==='dropPassengerLost').length,0);
});
test('checkpoint resume retains release cursor and physically aboard ships',()=>{
  const sim=direct('timed');step(sim);
  const restored=restoreCheckpoint(saveCheckpoint(sim,{roundId:'round-deployment',tick:sim.tick,shard:0,count:2}));
  for(let i=0;i<30;i++){step(sim);step(restored);}
  assert.deepEqual(D.view(restored),D.view(sim));
  assert.deepEqual(restored.shardOwnedState(),sim.shardOwnedState());
});
test('self destruct validates personal ownership and rejects another pilots ship',()=>{
  const sim=direct('timed');step(sim);
  D.command(sim,{type:'dropDestruct',unit:0,ctl:2});step(sim);assert.equal(sim.units[0].state,'alive');
  D.command(sim,{type:'dropDestruct',unit:0,ctl:0});step(sim);
  assert.equal(sim.units[0].state,'crystallizing');assert.equal(sim.units[1].state,'alive');assert.equal(sim.units[2].state,'crystallizing');
});
test('unload choice is shared, clears readiness, and freezes at admission',()=>{
  const sent=[],lobby=require('../circular-lobby').createCircularLobby({publish:(...a)=>sent.push(a)},8,{deployment:true});
  const a=lobby.action('join','',{name:'A',team:0}),b=lobby.action('join','',{name:'B',team:1});
  lobby.action('ready',a.token,{ready:true});const changed=lobby.action('unload',b.token,{unload:'timed'});
  assert.ok(changed.players.every(p=>!p.ready));lobby.action('ready',a.token,{ready:true});lobby.action('ready',b.token,{ready:true});
  assert.throws(()=>lobby.action('unload',a.token,{unload:'sequential'}),/closed/);
  lobby.attach(a.token);lobby.attach(b.token);assert.equal(sent[0][1].deployment.unload,'timed');
});

test('opposing-shard projectile can hit a Rook on its exact release tick',()=>{
  const P=require('./protocol'),{ownProjectileSlots}=require('./checkpoint');
  const setup=settings(2,'timed'),roundId='boundary-shot',workers=[],key={roundId,tick:0,attemptSeq:1,epoch:1};
  for(const shard of [0,1]){
    const sim=new Sim(setup.seed,{},null,{mode:'circular',dropSeats:[]});
    const owners=D.initialize(sim,setup,roundId);sim.enableShard(shard,2,owners);ownProjectileSlots(sim,shard,2);
    sim.benchmarkNoAutonomy=true;
    if(shard===1){
      // An enemy projectile expires exactly at the other dropship's exit.
      // Before the APPLY exchange the target is aboard on this worker.
      const c=sim.units[0],angle=c.heading+Math.PI,offset=sim.T.unitRadius*CLASSES.capital.size*.65;
      sim._fireProjectile(sim.units[4],0);
      const shot=sim.projectiles.find(p=>p.active);shot.x=c.x+Math.cos(angle)*offset;shot.y=c.y+Math.sin(angle)*offset;
      shot.vx=shot.vy=0;shot.ttl=0;shot.damage=7;shot.aoe=5;
    }
    const runtime=createWorkerRuntime({shard});
    assert.equal(runtime.restore({epoch:1,roundId,tick:0,checkpoint:saveCheckpoint(sim,{roundId,tick:0,shard,count:2})}).ok,true);
    workers.push(runtime);
  }
  const input={init:null,seats:[0,1],ghosts:[],hits:[],commands:[],aiEnabled:false},inputHash=P.hash(input);
  const applied=workers.map(w=>w.apply({key,input,inputHash}));assert.ok(applied.every(r=>r.ok));
  assert.equal(applied[0].result.owners.find(u=>u.id===1).state,'alive');
  const replies=workers.map((w,s)=>w.calculate({key,inputHash,ghosts:applied[1-s].result.owners}));assert.ok(replies.every(r=>r.ok));
  const claims=replies[1].result.frame.claims.filter(c=>c.target===1);
  assert.equal(claims.length,1,'contact is recorded on the release tick');assert.ok(claims[0].damage>0);
  const original=replies[0].result.frame.owners.find(u=>u.id===1).energy;
  workers.forEach(w=>assert.equal(w.finalize({key,inputHash}).ok,true));
  const nextKey={...key,tick:1,attemptSeq:2};
  const nextInput={...input,hits:claims,ghosts:replies[1].result.frame.owners},nextHash=P.hash(nextInput);
  assert.equal(workers[0].apply({key:nextKey,input:nextInput,inputHash:nextHash}).ok,true);
  const next=workers[0].calculate({key:nextKey,inputHash:nextHash,ghosts:replies[1].result.frame.owners});assert.equal(next.ok,true);
  assert.equal(next.result.frame.owners.find(u=>u.id===1).energy,original-claims[0].damage);
  const conflict=workers[0].calculate({key:nextKey,inputHash:nextHash,ghosts:[]});assert.equal(conflict.error,'INPUT_HASH_CONFLICT');
});
