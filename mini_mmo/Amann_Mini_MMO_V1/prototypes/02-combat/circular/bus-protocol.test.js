'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {createBus} = require('../../shared/bus');
const P = require('./protocol');
function txn(seq=1) {
  const t={v:1,economyId:'circular-test-v1',planetId:'planet-1',partitionId:'cargo-1',roundId:'round-1',tick:0,attemptSeq:seq,economicSeq:seq,originEpoch:1,effects:[]};
  t.txId=P.hid('tx',[t.economyId,t.planetId,t.roundId,t.tick,t.attemptSeq,t.economicSeq]);
  return t;
}
const ctx={senderId:'C',role:'conductor',authorityEpoch:1};
function assembler(clock) {
  let calls=0;
  const a=P.createAssembler({clock,authorize(c){P.assert(c.role==='conductor' && c.authorityEpoch===1,'STALE_EPOCH');},prepare(t){calls++;return P.ok('PREPARED',{txId:t.txId});}});
  return {a,calls:()=>calls};
}
test('canonical IDs remain bounded and reject invalid JSON values',()=>{
  assert.equal(P.hash({b:1,a:2}),P.hash({a:2,b:1}));
  assert.equal(P.hid('pre',['x'.repeat(128),'y'.repeat(128)]).length,68);
  for(const v of [undefined,NaN,Infinity,{a:undefined},new Date()]) assert.throws(()=>P.canonical(v),P.ProtocolError);
  const circular={};circular.a=circular;assert.throws(()=>P.canonical(circular),P.ProtocolError);
  assert.throws(()=>P.canonical(Array(2)),P.ProtocolError);
});
test('strict transaction identities, bounds and fields',()=>{
  const t=txn();assert.equal(P.validateTxn(t),t);
  assert.throws(()=>P.validateTxn({...t,extra:true}),P.ProtocolError);
  assert.throws(()=>P.validateTxn({...t,txId:'random'}),P.ProtocolError);
  assert.throws(()=>P.validateTxn({...t,tick:-1}),P.ProtocolError);
  assert.doesNotThrow(()=>P.validateDecision({v:1,txId:t.txId,economicSeq:1,semanticHash:null,preparedHash:null,decision:'ABORT'}));
  assert.throws(()=>P.validateDecision({v:1,txId:t.txId,economicSeq:1,semanticHash:null,preparedHash:null,decision:'COMMIT'}),P.ProtocolError);
});
test('authenticated bus binds role from trust and never passes token to handler',async()=>{
  const bus=createBus();const trust={C:{role:'conductor',token:'c'.repeat(32)},G:{role:'gateway',token:'g'.repeat(32)}};
  let seen;const off=P.serve(bus,'cargo',trust,(payload,context)=>{seen=context;return P.ok('PREPARED',payload);},['conductor']);
  try {
    const good=await P.send(bus,'cargo',{senderId:'C',token:trust.C.token,authorityEpoch:1},{test:1});
    assert.equal(good.ok,true);assert.deepEqual(seen,ctx);assert.equal(JSON.stringify(seen).includes(trust.C.token),false);
    const wrongRole=await P.send(bus,'cargo',{senderId:'G',token:trust.G.token,authorityEpoch:1},{});
    assert.equal(wrongRole.error,'UNAUTHORIZED');
    const forged=await P.send(bus,'cargo',{senderId:'C',token:trust.G.token,authorityEpoch:1},{});
    assert.equal(forged.error,'UNAUTHORIZED');
  } finally {off();}
});
test('incomplete and reversed fragments never prepare early; duplicate chunks do not add bytes',()=>{
  const {a,calls}=assembler();const parts=P.fragmentTxn(txn(),64);
  assert.ok(parts.length>2);
  assert.equal(a.accept(parts[1],ctx).status,'PENDING');
  assert.equal(a.accept(parts[1],ctx).status,'PENDING');
  assert.equal(calls(),0);
  for(let i=parts.length-1;i>=0;i--) {
    const result=a.accept(parts[i],ctx);
    if(i>0)assert.equal(result.status,'PENDING');else assert.equal(result.status,'PREPARED');
  }
  assert.equal(calls(),1);
});
test('conflicting fragments and unrelated transactions cannot overwrite buffer',()=>{
  const {a,calls}=assembler();const parts=P.fragmentTxn(txn(),64);
  a.accept(parts[0],ctx);
  const bytes=Buffer.from('z'.repeat(64));
  const conflict={...parts[0],data:bytes.toString('base64'),chunkHash:P.hashBytes(bytes)};
  assert.equal(a.accept(conflict,ctx).error,'ID_REUSE');
  assert.equal(a.accept(P.fragmentTxn(txn(2),64)[0],ctx).error,'BUSY');
  for(const part of parts.slice(1))a.accept(part,ctx);
  assert.equal(calls(),1);
});
test('invalid fragment bounds/hash/base64 and stale authority rejected',()=>{
  const {a,calls}=assembler();const f=P.fragmentTxn(txn(),64)[0];
  for(const bad of [{...f,index:-1},{...f,index:f.count},{...f,count:257},{...f,chunkHash:'0'.repeat(64)},{...f,data:f.data+'='}]) {
    assert.equal(a.accept(bad,ctx).error,'INVALID_SCHEMA');
  }
  assert.equal(a.accept(f,{...ctx,authorityEpoch:0}).error,'STALE_EPOCH');assert.equal(calls(),0);
});
test('expired partial buffer can be retried without reserving cargo',()=>{
  let now=0;const {a,calls}=assembler(()=>now);a.accept(P.fragmentTxn(txn(),64)[0],ctx);
  now=30000;const parts=P.fragmentTxn(txn(2),64);for(const part of parts)a.accept(part,ctx);
  assert.equal(calls(),1);
});
test('fragment envelope transaction ID must match assembled payload',()=>{
  const {a,calls}=assembler();let result;
  for(const f of P.fragmentTxn(txn(),64))result=a.accept({...f,txId:txn(2).txId},ctx);
  assert.equal(result.error,'INVALID_SCHEMA');assert.equal(calls(),0);
});
