'use strict';
// In-process protocol smoke: validates same shared battlefield + owner-only
// state changes without requiring the NATS transport.
const assert=require('assert');
const {Sim}=require('./sim.js');
const total=100;
const a=[0,1].map(i=>{const s=new Sim(4242,{hazardCount:0},null,{mode:'stress',count:total/2});s.human=[true,true];s.benchmarkNoAutonomy=true;s.enableShard(i,2);return s});
let frame=[],deferred=[],before=null;
let seen=new Set(),claimsCount=0;
for(let tick=0;tick<15;tick++){
 for(let i=0;i<2;i++){
  const s=a[i];s.shardApplyFrame(frame.filter(e=>e.id%2!==i),deferred.filter(h=>h.target%2===i));
  if(tick===0&&i===0){
   const t=s.units[1],p=s.projectiles[s._free.pop()];
   Object.assign(p,{active:true,x:t.x,y:t.y,vx:0,vy:0,ttl:0.01,owner:0,team:1-t.team,damage:7,aoe:15,vsCap:1,kind:0,ff:true,gen:1});
  }
  s.step();
 }
 frame=a.flatMap(s=>s.shardOwnedState()).sort((x,y)=>x.id-y.id);
 assert.strictEqual(frame.length,total);
 assert(frame.every((u,i)=>u.id===i));
 deferred=[];
 for(const s of a)for(const h of s.shardClaims){assert(!seen.has(h.claimId));seen.add(h.claimId);deferred.push(h);claimsCount++}
 if(tick===0)before=frame[1].energy;
 if(tick===0)assert(deferred.some(h=>h.target===1 && h.kind==='damage'),'cross shard damage claim');
 if(tick===1)assert(frame[1].energy<before-6,'defender applied damage');
}
console.log('PASS: no-autonomy shared arena, unique authoritative owners, cross-worker projectile damage, 15 synchronized ticks; claims='+claimsCount);
