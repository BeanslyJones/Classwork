// Run against a local NATS broker. Uses a unique namespace and owns its child conductor.
'use strict';
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {randomUUID}=require('node:crypto');
const {connectBus}=require('../shared/bus-nats.js');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn){for(let i=0;i<150;i++){if(fn())return;await sleep(100);}throw Error('Timed out');}
(async()=>{
 const prefix='amann.diagnostics.'+randomUUID(),url=process.env.BUS||'nats://127.0.0.1:4222';
 const bus=await connectBus(url,{prefix});let child;
 try{
  let settings=null,perf=null;const frames=[],processes=new Map();
  bus.subscribe('sim.settings',m=>{settings=m});bus.subscribe('sim.perf',m=>{perf=m});
  bus.subscribe('state.full',m=>{frames.push(m);if(frames.length>80)frames.shift();});
  bus.subscribe('sys.proc.*',m=>processes.set(m.role,m));
  const off=bus.subscribe('test.echo',(m,_s,reply)=>bus.publish(reply,m));
  assert.deepEqual(await bus.request('test.echo',{value:123}),{value:123});off();
  child=spawn(process.execPath,[require.resolve('./play-shard-conductor.js')],{env:{...process.env,BUS:url,NATS_PREFIX:prefix},stdio:['ignore','ignore','inherit']});
  await until(()=>settings);assert.equal(settings.aiEnabled,false);
  bus.publish('ctl',{type:'restart',mode:'stress',count:500,stationaryTest:true});
  await until(()=>frames.filter(f=>f.stationaryTest).length>=12&&perf?.stationaryTest&&processes.has('worker-0')&&processes.has('worker-1')&&processes.has('conductor'));
  const still=frames.filter(f=>f.stationaryTest),a=still[0],b=still.at(-1);
  assert.equal(a.units.length,1000);assert.ok(b.tick>a.tick);
  assert.deepEqual(a.units.map(u=>u.slice(0,3)),b.units.map(u=>u.slice(0,3)));
  assert.equal(b.proj.length,0);assert.equal(b.wrecks.length,0);
  assert.ok(Number.isFinite(perf.stages.applyWaitMs));assert.ok(Number.isFinite(perf.stages.mergePublishMs));
  for(const role of ['conductor','worker-0','worker-1']){const m=processes.get(role);assert.ok(m.bus.sentBytes>0);assert.ok(m.bus.receivedBytes>0);}
  console.log('Measured stationary payload KB/s:',Object.fromEntries([...processes].map(([role,m])=>[role,{sent:Math.round(m.bus.sentKBs),received:Math.round(m.bus.receivedKBs)}])));
  bus.publish('ctl',{type:'restart',mode:'stress',count:500});
  await until(()=>frames.filter(f=>!f.stationaryTest&&f.units.length===1000).length>=5);
  const moving=frames.filter(f=>!f.stationaryTest&&f.units.length===1000);
  assert.ok(moving.at(-1).units.some((u,i)=>u[0]!==moving[0].units[i][0]||u[1]!==moving[0].units[i][1]));
  console.log('PASS real NATS: request/reply, 1000 stationary ships, continuing snapshots, worker counters, conductor phases, exit to moving fight');
 }finally{child?.kill();await bus.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
