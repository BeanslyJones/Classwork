'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {mkdtempSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {DatabaseSync}=require('node:sqlite');
const {createCoordinator}=require('./coordinator');
const {openJournal}=require('./journal');
const {createWorkerRuntime}=require('./worker-runtime');
const settings={mode:'circular',seed:4242,dropSeats:[0,1],radiation:'uniform-matched-v1',overrides:{tickRate:30}};
function rig(t,proposalRing,extra={}){
  const directory=mkdtempSync(join(tmpdir(),'ring-'));
  const journal=openJournal(join(directory,'journal.sqlite'));
  const runtimes=[0,1].map(shard=>createWorkerRuntime({shard}));
  const cargo={prepare:async()=>{throw Error('unexpected cargo');},decide:async()=>{throw Error('unexpected cargo');}};
  const make=()=>createCoordinator({directory,journal,requestWorker:async(s,m,p)=>runtimes[s][m](p),cargo,proposalRing,...extra});
  let c=make();
  t.after(()=>{try{c.close();}catch{}journal.close();rmSync(directory,{recursive:true,force:true});});
  const count=()=>{const d=new DatabaseSync(join(directory,'coordinator.sqlite'),{readOnly:true});try{return d.prepare('SELECT COUNT(*) n FROM proposals').get().n;}finally{d.close();}};
  return {get c(){return c;},dir:directory,count,reopen(){c.close();c=make();return c;}};
}
test('ring keeps the proposal table bounded and recovery still works',async t=>{
  const r=rig(t,5);await r.c.start(settings);
  for(let i=0;i<25;i++)await r.c.step({seats:[0,1]});
  assert.ok(r.count()<=9,'rows '+r.count());assert.equal(r.c.currentTick(),25);
  assert.equal(typeof r.c.lastStepMetrics().ringPruneMs,'number');
  await r.reopen().recover();assert.equal(r.c.currentTick(),25);
  for(let i=0;i<10;i++)await r.c.step({seats:[0,1]});
  assert.equal(r.c.currentTick(),35);assert.ok(r.count()<=9);
});
test('ring below 2 is raised to 2; committed proposal always survives',async t=>{
  const r=rig(t,1);await r.c.start(settings);
  for(let i=0;i<8;i++)await r.c.step({seats:[0,1]});
  assert.ok(r.count()>=1&&r.count()<=3);
  await r.reopen().recover();assert.equal(r.c.currentTick(),8);await r.c.step({seats:[0,1]});assert.equal(r.c.currentTick(),9);
});
test('ring off by default keeps every proposal',async t=>{
  const r=rig(t,undefined);await r.c.start(settings);
  for(let i=0;i<12;i++)await r.c.step({seats:[0,1]});
  assert.equal(r.count(),12);
});

test('idle maintenance: nothing runs inside a tick, one task per call, ring stays bounded, recovery works',async t=>{
  const r=rig(t,5,{idleMaintenance:true,walEvery:4});await r.c.start(settings);
  assert.equal(r.c.maintenance(),null,'nothing due before any tick');
  for(let i=0;i<12;i++)await r.c.step({seats:[0,1]});
  assert.equal(r.count(),12,'the tick itself must not prune');
  assert.equal(r.c.lastStepMetrics().ringPruneMs<1,true);
  const tasks=[];for(let i=0;i<6;i++){const m=r.c.maintenance();if(m)tasks.push(m.task);}
  assert.deepEqual(tasks,['flush','prune'],'flush first, then prune, one per call, then nothing due');
  assert.ok(r.count()<=6,'rows '+r.count());
  for(let i=0;i<40;i++){await r.c.step({seats:[0,1]});r.c.maintenance();}
  assert.ok(r.count()<=12,'bounded while maintenance runs once per tick: '+r.count());
  await r.reopen().recover();assert.equal(r.c.currentTick(),52);await r.c.step({seats:[0,1]});assert.equal(r.c.currentTick(),53);
});
test('idle maintenance is off by default and a busy coordinator never runs it',async t=>{
  const r=rig(t,5);await r.c.start(settings);await r.c.step({seats:[0,1]});assert.equal(r.c.maintenance(),null);
  const q=rig(t,5,{idleMaintenance:true});await q.c.start(settings);const p=q.c.step({seats:[0,1]});assert.equal(q.c.maintenance(),null,'busy');await p;
});

const {isEconomic}=require('./intake');
test('buffered intake: movement waits in memory and is bound in one commit; economic commands are durable at once; ids keep arrival order',async t=>{
  const r=rig(t,5,{bufferedIntake:true});await r.c.start(settings);
  const rows=()=>{const d=new DatabaseSync(join(r.dir,'coordinator.sqlite'),{readOnly:true});try{return d.prepare('SELECT id,status FROM physics_commands ORDER BY id').all().map(x=>({id:x.id,status:x.status}));}finally{d.close();}};
  const a=r.c.enqueue({type:'order',ctl:0,unit:0,angle:1}),b=r.c.enqueue({type:'buyPart',ctl:0,unit:0,serial:7}),c2=r.c.enqueue({type:'dodge',ctl:1,unit:1});
  assert.deepEqual([a,b,c2],[1,2,3]);
  assert.deepEqual(rows(),[{id:2,status:'QUEUED'}],'only the economic command is on disk before the tick');
  assert.equal(r.c.intakeStats().pending,2);
  await r.c.step({seats:[0,1]});
  assert.deepEqual(rows().map(x=>x.id),[1,2,3],'all three now stored, in arrival order');
  assert.equal(r.c.intakeStats().pending,0);
});
test('buffered intake: a full buffer drops the oldest movement command and counts it',async t=>{
  const r=rig(t,5,{bufferedIntake:true,maxPendingCommands:3});await r.c.start(settings);
  for(let i=0;i<5;i++)r.c.enqueue({type:'order',ctl:0,unit:0,angle:i});
  assert.equal(r.c.intakeStats().pending,3);assert.equal(r.c.intakeStats().droppedOverflow,2);
});
test('buffered intake: after a restart without a tick, buffered movement is gone but the economic command survives',async t=>{
  const r=rig(t,5,{bufferedIntake:true});await r.c.start(settings);await r.c.step({seats:[0,1]});
  r.c.enqueue({type:'order',ctl:0,unit:0,angle:1});r.c.enqueue({type:'orbitSell',ctl:0,unit:0});
  await r.reopen().recover();
  const d=new DatabaseSync(join(r.dir,'coordinator.sqlite'),{readOnly:true});
  const types=d.prepare('SELECT record FROM physics_commands ORDER BY id').all().map(x=>JSON.parse(x.record).type);d.close();
  assert.deepEqual(types,['orbitSell']);
  assert.ok(r.c.enqueue({type:'order',ctl:0,unit:0,angle:2})>2,'ids continue after a restart');
});
test('the command classes match the gateway lists',()=>{assert.equal(isEconomic('buyPart'),true);assert.equal(isEconomic('order'),false);});
