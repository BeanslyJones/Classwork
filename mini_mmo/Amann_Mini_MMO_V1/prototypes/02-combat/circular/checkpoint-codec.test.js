'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const zlib=require('node:zlib');
const {mkdtempSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {createCoordinator}=require('./coordinator');
const {openJournal}=require('./journal');
const {createWorkerRuntime}=require('./worker-runtime');
const {restoreCheckpoint,checkpointBytes}=require('./checkpoint');
const P=require('./protocol');
const settings={mode:'circular',seed:4242,dropSeats:[0,1],radiation:'uniform-matched-v1',overrides:{tickRate:30}};
async function sample(t){
  const directory=mkdtempSync(join(tmpdir(),'codec-'));const journal=openJournal(join(directory,'journal.sqlite'));
  const rt=[0,1].map(shard=>createWorkerRuntime({shard}));
  const cargo={prepare:async()=>{throw Error('x');},decide:async()=>{throw Error('x');}};
  const c=createCoordinator({directory,journal,requestWorker:async(s,m,p)=>rt[s][m](p),cargo});
  t.after(()=>{c.close();journal.close();rmSync(directory,{recursive:true,force:true});});
  await c.start(settings);for(let i=0;i<5;i++)await c.step({seats:[0,1]});
  return JSON.parse(JSON.stringify(c.current().checkpoints[0]));
}
// Rebuild a checkpoint around different data bytes with a valid hash, to exercise the decoder rather than the hash check.
const rewrap=(ck,data)=>{const body={schema:ck.schema,build:ck.build,node:ck.node,cursor:ck.cursor,data};return {...body,dataHash:P.hash(body)};};
test('v2 checkpoints are gzip-compressed, small, and restore exactly',async t=>{
  const ck=await sample(t);assert.equal(ck.schema,'circular-worker-checkpoint-v3');
  const raw=checkpointBytes(ck);assert.ok(raw.length>50000,'raw v8 state is large');assert.ok(ck.data.length<raw.length/5,'compressed data is at least 5x smaller');
  const sim=restoreCheckpoint(ck);assert.equal(sim.tick,5);
  assert.deepEqual(require('node:v8').deserialize(checkpointBytes(ck)).units.length,2);
});
test('tampered data fails the hash; valid hash over corrupt gzip is rejected as INVALID_CHECKPOINT',async t=>{
  const ck=await sample(t);
  assert.throws(()=>restoreCheckpoint({...ck,data:ck.data+'A'}),/CHECKPOINT_HASH_MISMATCH/);
  assert.throws(()=>restoreCheckpoint(rewrap(ck,Buffer.from('not gzip at all').toString('base64'))),/INVALID_CHECKPOINT/);
  const bad=Buffer.from(ck.data,'base64');bad[Math.floor(bad.length/2)]^=0xff;
  assert.throws(()=>restoreCheckpoint(rewrap(ck,bad.toString('base64'))),/INVALID_CHECKPOINT/);
});
test('decompression is bounded (a 70 MB gzip bomb is refused)',async t=>{
  const ck=await sample(t);const bomb=zlib.gzipSync(Buffer.alloc(70*1024*1024),{level:1}).toString('base64');
  assert.throws(()=>restoreCheckpoint(rewrap(ck,bomb)),/INVALID_CHECKPOINT/);
});
test('the old v1 schema is refused (this build never reads old saves)',async t=>{
  const ck=await sample(t);const body={schema:'circular-worker-checkpoint-v1',build:ck.build,node:ck.node,cursor:ck.cursor,data:ck.data};
  assert.throws(()=>restoreCheckpoint({...body,dataHash:P.hash(body)}),/INCOMPATIBLE_CHECKPOINT/);
});
