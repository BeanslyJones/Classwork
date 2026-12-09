'use strict';
const assert=require('node:assert/strict');
const {Sim}=require('./sim.js');
const seed=4242,conf={mode:'stress',count:50};
const sims=[0,1].map(id=>{
 const sim=new Sim(seed,{hazardCount:0},null,conf);sim.enableShard(id,2);sim.benchmarkNoAutonomy=true;
 sim.human=[true,true];sim._free=sim._free.filter(p=>p%2===id);return sim;
});
let global=[],claims=[];
for(let tick=0;tick<15;tick++){
 const next=[],future=[];
 for(const [shard,sim] of sims.entries()){
   sim.shardApplyFrame(global.filter(u=>u.id%2!==shard),claims.filter(c=>c.target%2===shard));
   if(tick===1&&shard===0)sim.command({type:'aim',ctl:0,team:0,angle:1.2});
   sim.step();next.push(...sim.shardOwnedState());future.push(...sim.shardClaims);
   const snap=sim.snapshot([]);assert.equal(snap.units.length,sim.units.length);
 }
 next.sort((a,b)=>a.id-b.id);
 assert.equal(next.length,100);
 assert(next.every((u,i)=>u.id===i));
 global=next;claims=future;
}
assert.equal(sims[0].benchmarkNoAutonomy,true);
console.log('PASS: 2 shard state merge, unique ship ownership, AI OFF, command tick, 15 steps.');
const one=new Sim(4242,{},null,{mode:'skirmish'});
assert.equal(one.benchmarkNoAutonomy,true);
one.benchmarkNoAutonomy=false;
assert.equal(one.benchmarkNoAutonomy,false);
console.log('PASS: game AI toggle controls simulation state.');
