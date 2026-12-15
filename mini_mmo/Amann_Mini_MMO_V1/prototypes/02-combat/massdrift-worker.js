'use strict';
// MassDrift-inspired two-phase worker: exclusive ownership, APPLY barrier,
// CALCULATE based on immutable last-committed ghosts, next-tick hit events.
const {connectBus}=require('../shared/bus-nats.js');
const AMC=require('../shared/constants.js');
const {Sim}=require('./sim.js');
const shard=Number(process.env.SHARD_ID), count=Number(process.env.SHARD_COUNT||require('./circular/scale').WORKER_COUNT); // build 73: default is the workers.count setting
const total=Number(process.env.SHARD_SHIPS||1000), run=process.env.SHARD_RUN;
if(!run || !Number.isInteger(shard)||shard<0||shard>=count||total%count)throw Error('Invalid shard configuration');
(async()=>{
 const bus=await connectBus(process.env.BUS||AMC.BUS_URL);
 const sim=new Sim(4242/* setting name: sim.seed (battle random numbers; not the planet seed) */,{hazardCount:0},null,{mode:'stress',count:total/2});// every worker builds the whole roster (stress count = ships per side); was total/count, the same at 2 workers
 sim.human=[true,true];sim.benchmarkNoAutonomy=true;sim.enableShard(shard,count);sim.profile=true;sim.prof={};
 const base=`md_shard.${run}`;
 let completed=-1,applied=-1,phase='idle',applyMs=0;
 const fault=(tick,reason)=>bus.publish(`${base}.fault`,{shard,tick,reason:String(reason?.stack||reason)});
 bus.subscribe(`${base}.apply.${shard}`, m=>{
   if(phase!=='idle'||m.tick!==completed+1){fault(m.tick,'APPLY out of order');return;}
   try{
     const begin=process.hrtime.bigint();
     sim.shardApplyFrame(m.ghosts||[],m.hits||[]);
     applyMs=Number(process.hrtime.bigint()-begin)/1e6;
     applied=m.tick;phase='applied';
     bus.publish(`${base}.applied`,{shard,tick:applied,applyMs});
   }catch(e){fault(m.tick,e);}
 });
 bus.subscribe(`${base}.calculate.${shard}`,m=>{
   if(phase!=='applied'||m.tick!==applied){fault(m.tick,'CALCULATE before APPLY barrier');return;}
   phase='calculating';
   try{
     if(m.probe&&shard===0){
       const target=sim.units[1], p=sim.projectiles[sim._free.pop()];
       if(p&&target)Object.assign(p,{active:true,x:target.x,y:target.y,vx:0,vy:0,ttl:0.01,owner:0,team:1-target.team,damage:7,aoe:15,vsCap:1,kind:0,ff:true,gen:(p.gen||0)+1});
     }
     const begin=process.hrtime.bigint();sim.step();const calculateMs=Number(process.hrtime.bigint()-begin)/1e6;
     completed=m.tick;phase='idle';
     const owners=sim.shardOwnedState();
     const claims=sim.shardClaims.map((h,i)=>({...h,claimId:`${shard}:${m.tick}:${i}:${h.projectile??'charge'}:${h.gen??0}:${h.target}`}));
     bus.publish(`${base}.calculated`,{shard,tick:completed,applyMs,calculateMs,
       thinkMs:sim.prof.think||0,owners,claims});
     sim.prof={};
   }catch(e){fault(m.tick,e);}
 });
 bus.subscribe(`${base}.hello`,()=>bus.publish(`${base}.ready`,{shard}));
 bus.subscribe(`${base}.stop`,async()=>{await bus.close();process.exit(0)});
 bus.publish(`${base}.ready`,{shard});
 console.log(`MassDrift-style worker ${shard}: ${total/count} authoritative ships`);
})().catch(e=>{console.error(e);process.exitCode=1});
