// [OURS - gap-fill] Additional recognition path only for the disposable LAN trial.
'use strict';
const {isDeepStrictEqual}=require('node:util');
const {legacyListLimit,rooksPerPilot}=require('./defaults.json');
const base='../../prototypes/02-combat/circular/';
const {assert,id}=require(base+'protocol');
const {SEAT_LIMIT}=require(base+'scale');
module.exports=function validateLists(f){
  const lists=[f.assets,f.lots,f.grants];
  assert(lists.every(Array.isArray));
  if(lists.every(list=>list.length<=legacyListLimit)) return;
  // No generic increase to the allowed size of caller-supplied inventories.
  const count=f.grants.length;
  assert(count>0 && count<=SEAT_LIMIT && f.lots.length===0);
  const mining=require(base+'mining');
  const round=id(f.grants[0]?.roundId);
  const generate=dropSeats=>mining.fixture({
    dropSeats,mining:{version:1},deployment:{version:1,rooksPerPilot,unload:'sequential'}
  },round);
  assert(f.assets.length===generate([0]).assets.length*count);
  const seats=f.assets.filter(a=>a?.kind==='station').map(a=>{
    assert(typeof a.actorId==='string' && /^pilot:[0-9]+$/.test(a.actorId));
    const seat=Number(a.actorId.slice('pilot:'.length));
    assert(Number.isSafeInteger(seat) && seat>=0 && seat<SEAT_LIMIT);
    return seat;
  });
  assert(seats.length===count && new Set(seats).size===count);
  assert(isDeepStrictEqual(f,generate(seats)));
  // Original grant, inventory and consistency checks still run after this returns.
};
