'use strict';
// Experimental *shared* battle. Unlike shard-bench-worker, each process owns
// alternate IDs within the SAME roster and receives other owners' ghost frames.
const {connectBus}=require('../shared/bus-nats.js');
const AMC=require('../shared/constants.js');
const {Sim}=require('./sim.js');
const shard=Number(process.env.SHARD_ID);
const count=Number(process.env.SHARD_COUNT || 2);
const total=Number(process.env.SHARD_SHIPS || 1000);
const run=process.env.SHARD_RUN;
if(!run || !Number.isInteger(shard) || shard<0 || shard>=count || total%2) throw Error('Bad run/shard config');
(async()=>{
 const bus=await connectBus(process.env.BUS || AMC.BUS_URL);
 const sim=new Sim(4242,{hazardCount:0},null,{mode:'stress',count:total/2});
 sim.human=[true,true]; sim.enableShard(shard,count); sim.profile=true;sim.prof={};
 const base=`live_shard.${run}`;
 let completed=-1, busy=false;
 bus.subscribe(`${base}.tick.${shard}`, m=>{
   if(!m || m.tick!==completed+1 || busy) {bus.publish(`${base}.fault`,{shard,reason:'tick ordering',got:m?.tick,completed});return;}
   busy=true;
   try {
     sim.shardApplyFrame(m.ghosts || [],m.hits || []);
     // Optional deterministic cross-boundary probe. A projectile owned by shard
     // zero detonates at a target owned by shard one. No direct ghost damage.
     if(m.probe && shard===0) {
       const target=sim.units[1], p=sim.projectiles[sim._free.pop()];
       if(p && target){Object.assign(p,{active:true,x:target.x,y:target.y,vx:0,vy:0,ttl:0.01,owner:0,team:1-target.team,damage:7,aoe:15,vsCap:1,kind:0,ff:true,gen:(p.gen||0)+1});}
     }
     const begin=process.hrtime.bigint();sim.step();const stepMs=Number(process.hrtime.bigint()-begin)/1e6;
     completed=m.tick;
     const owners=sim.shardOwnedState();
     const claims=sim.shardClaims.map((h,i)=>({...h,claimId:`${shard}:${m.tick}:${i}:${h.projectile??'charge'}:${h.gen??0}:${h.target}`}));
     bus.publish(`${base}.ack`,{shard,tick:completed,stepMs,thinkMs:sim.prof.think||0,
       ownerCount:owners.length,owners,claims,events:sim.events.length,
       activeProjectiles:sim.projectiles.reduce((n,p)=>n+(p.active?1:0),0)});
     sim.prof={};
   } catch(e) {bus.publish(`${base}.fault`,{shard,tick:m.tick,reason:String(e.stack||e)});}
   finally {busy=false;}
 });
 bus.subscribe(`${base}.hello`,()=>bus.publish(`${base}.ready`,{shard,ships:sim.units.length}));
 bus.subscribe(`${base}.stop`,async()=>{await bus.close();process.exit(0)});
 bus.publish(`${base}.ready`,{shard,ships:sim.units.length});
 console.log(`Shared-battle shard ${shard}/${count} ready; ${total} global ships, owner id%${count}=${shard}`);
})().catch(e=>{console.error(e);process.exitCode=1});
