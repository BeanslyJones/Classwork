'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {Sim} = require('../sim');
const {hash} = require('./protocol');
const {createWorkerRuntime} = require('./worker-runtime');
const {saveCheckpoint,restoreCheckpoint,checkpointBytes,ownProjectileSlots} = require('./checkpoint');
const init = {seed:73,mode:'circular',radiation:'uniform-matched-v1',dropSeats:[0,1,2,3],overrides:{hazardCount:0}};
const input = (first=true) => ({init:first?init:null,seats:[0,1,2,3],ghosts:[],hits:[],commands:[],aiEnabled:false});
const key = (tick=0,attemptSeq=1,epoch=1) => ({roundId:'round-test',tick,attemptSeq,epoch});
function apply(runtime,k,data) {
  const req = {key:k,inputHash:hash(data)};
  assert.equal(runtime.apply({...req,input:data}).ok,true);
  return req;
}
function calculate(runtime,req) {
  const response = runtime.calculate(req); assert.equal(response.ok,true,JSON.stringify(response)); return response.result;
}
const frameData = frame => {const {stepMs,thinkMs,...data}=frame;return data;};

test('actual Sim executes once per phase; real timestep is independent of phase pacing',() => {
  for (const shard of [0,1]) {
    const runtime = createWorkerRuntime({shard});
    const data = input(),req = apply(runtime,key(),data);
    assert.deepEqual(runtime.apply({...req,input:data}),runtime.apply({...req,input:data}));
    const result = calculate(runtime,req);
    assert.deepEqual(runtime.calculate(req).result,result);
    const sim = restoreCheckpoint(JSON.parse(JSON.stringify(result.checkpoint)));
    assert.equal(sim.tick,1); assert.equal(sim.dt,1/sim.T.tickRate);
    assert.equal(sim.shardConfig.shard,shard);
    assert.deepEqual(runtime.finalize(req),runtime.finalize(req));
    assert.equal(runtime.status().result.tick,1);
    assert.deepEqual(runtime.calculate(req).result,result);
  }
});

test('tentative calculation rolls back; new attempt and process resume match uninterrupted execution',() => {
  const a = createWorkerRuntime({shard:0}), b = createWorkerRuntime({shard:0});
  const ra = apply(a,key(),input()), rb = apply(b,key(),input());
  const first = calculate(a,ra); calculate(b,rb); a.finalize(ra); b.finalize(rb);
  const data = input(false); data.commands = [{type:'grab',unit:0,ctl:0}];
  const nextA = apply(a,key(1),data), nextB = apply(b,key(1),data);
  const expected = calculate(a,nextA); calculate(b,nextB);
  assert.deepEqual(b.rollback(nextB),b.rollback(nextB));
  assert.equal(b.calculate(nextB).ok,false); assert.equal(b.apply({...nextB,input:data}).ok,false);
  const retry = apply(b,key(1,2),data), actual = calculate(b,retry);
  assert.deepEqual(frameData(actual.frame),frameData(expected.frame));
  assert.deepEqual(require('node:v8').deserialize(checkpointBytes(actual.checkpoint)),
    require('node:v8').deserialize(checkpointBytes(expected.checkpoint)));
  const resumed = createWorkerRuntime({shard:0,epoch:2});
  assert.equal(resumed.restore({epoch:2,roundId:'round-test',tick:1,checkpoint:JSON.parse(JSON.stringify(first.checkpoint))}).ok,true);
  const rr = apply(resumed,key(1,1,2),data);
  assert.deepEqual(frameData(calculate(resumed,rr).frame),frameData(expected.frame));
});

test('wire checkpoint preserves nonfinite values, typed arrays, RNG, guns, free order and grown pool parity',() => {
  for (const shard of [0,1]) {
    const sim = new Sim(73,{hazardCount:0},null,{mode:'circular',dropSeats:[0,1]});
    sim.enableShard(shard,2); ownProjectileSlots(sim,shard,2);
    sim._growPool(7); sim._free.reverse();
    sim.units[0].testInfinity=Infinity; sim.units[0].testTyped=new Float64Array([1,Infinity]);
    sim.units[0].rng(); sim.rng(); sim.shardClaims=[{kind:'damage',target:1,damage:2}];
    sim.projectiles[shard].ttl=19; sim.projectiles[shard].gen=4;
    const checkpoint = saveCheckpoint(sim,{roundId:'r',tick:0,shard,count:2});
    const restored = restoreCheckpoint(JSON.parse(JSON.stringify(checkpoint)));
    assert.equal(restored.units[0].testInfinity,Infinity);
    assert.ok(restored.units[0].testTyped instanceof Float64Array);
    assert.equal(restored.units[0].guns[0],restored.units[0]);
    assert.equal(restored.rng(),sim.rng()); assert.equal(restored.units[0].rng(),sim.units[0].rng());
    assert.deepEqual(restored._free,sim._free); assert.deepEqual(restored.projectiles,sim.projectiles);
    assert.deepEqual(restored.shardClaims,sim.shardClaims);
    restored._growPool(13); assert.ok(restored._free.every(i=>i%2===shard));
    // Exhaust owned slots through the real firing path, forcing automatic growth.
    const shots = restored._free.length+3;
    for(let i=0;i<shots;i++) restored._fireProjectile(restored.units[shard],0);
    assert.ok(restored.projectiles.filter(p=>p.active).every(p=>p.i%2===shard));
    assert.ok(restored._free.every(i=>i%2===shard));
    const seen=[];restored.grid.query(restored.units[0].x,restored.units[0].y,1,id=>seen.push(id));
    assert.ok(seen.includes(0));
    checkpoint.data += 'x'; assert.throws(()=>restoreCheckpoint(checkpoint),/CHECKPOINT_HASH_MISMATCH/);
  }
});

test('rejects conflicting hash, epoch, cursors, weather and AI; rollback init can retry',() => {
  const runtime=createWorkerRuntime({shard:0});
  const data=input(), req={key:key(),inputHash:hash(data)};
  assert.equal(runtime.apply({...req,inputHash:'0'.repeat(64),input:data}).error,'INPUT_HASH_MISMATCH');
  assert.equal(runtime.apply({...req,key:key(0,1,2),input:data}).error,'STALE_EPOCH');
  const wet=input();wet.init={...init,weatherWorld:'live'};
  assert.equal(runtime.apply({...req,input:wet,inputHash:hash(wet)}).error,'UNSUPPORTED_WEATHER');
  apply(runtime,key(),data);
  assert.equal(runtime.calculate({...req,inputHash:'0'.repeat(64)}).error,'INPUT_HASH_CONFLICT');
  assert.equal(runtime.finalize(req).ok,false);
  runtime.rollback(req);
  const retry=apply(runtime,key(0,2),data);calculate(runtime,retry);runtime.finalize(retry);
  assert.equal(runtime.restore({epoch:1,roundId:'round-test',tick:0,checkpoint:null}).error,'RESTORE_CONFLICT');
  assert.equal(runtime.apply({key:key(0,3),input:data,inputHash:hash(data)}).error,'TICK_MISMATCH');
});
