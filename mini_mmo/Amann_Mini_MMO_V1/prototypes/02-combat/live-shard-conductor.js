'use strict';
// NATS conductor for a correctly owned shared-world prototype. Not yet the
// live game's gateway. A single authoritative writer per ship, global snapshots,
// and one-tick deferred cross-shard claims. Publishes a full merged snapshot.
const {spawn}=require('child_process');
const AMC=require('../shared/constants.js');
const AMS=require('../shared/setting-defaults.js');
const {connectBus}=require('../shared/bus-nats.js');
const fs=require('fs'),path=require('path'),os=require('os');
const shards=Number(process.env.SHARDS||require('./circular/scale').WORKER_COUNT)/* build 73: default is the workers.count setting */,total=Number(process.env.SHARD_SHIPS||1000),ticks=Number(process.env.SHARD_TICKS||180);
const run=String(Date.now());const base=`live_shard.${run}`,children=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const percentile=(x,p)=>[...x].sort((a,b)=>a-b)[Math.floor((x.length-1)*p)];
const busAddress=process.env.BUS||AMC.BUS_URL;
async function main(){
 if(!Number.isInteger(shards) || shards<1 || total%2 || total<20 || total>2000 || !Number.isInteger(ticks)||ticks<2||ticks>3600)throw Error('SHARDS a whole number >= 1, even SHARD_SHIPS 20..2000, SHARD_TICKS 2..3600');
 const bus=await connectBus(busAddress); const ready=new Set(),pending=new Map(),faults=[];
 bus.subscribe(`${base}.ready`,m=>{if(Number.isInteger(m?.shard))ready.add(m.shard)});
 bus.subscribe(`${base}.fault`,m=>{faults.push(m);console.error('FAULT',m)});
 bus.subscribe(`${base}.ack`,m=>{
   const p=pending.get(m.tick);if(!p)return;
   if(p.acks.has(m.shard)){faults.push({reason:'duplicate ACK',shard:m.shard,tick:m.tick});return;}
   p.acks.set(m.shard,m);if(p.acks.size===shards)p.resolve();
 });
 for(let i=0;i<shards;i++){
   const child=spawn(process.execPath,[path.join(__dirname,'live-shard-worker.js')],{cwd:path.join(__dirname,'../..'),env:{...process.env,SHARD_ID:String(i),SHARD_COUNT:String(shards),SHARD_SHIPS:String(total),SHARD_RUN:run},stdio:['ignore','pipe','pipe']});
   children.push(child);
   child.stdout.on('data',d=>process.stdout.write(`  [${i}] ${d}`));
   child.stderr.on('data',d=>process.stderr.write(`  [${i} ERR] ${d}`));
 }
 const deadline=Date.now()+AMS.get('worker.readyWait.live.ms');
 while(ready.size<shards&&Date.now()<deadline){bus.publish(`${base}.hello`,{});await pause(AMS.get('worker.readyWait.pollMs'))}
 if(ready.size!==shards)throw Error('Missing shard workers, start nats-server and npm install first');
 let global=[],deferred=[],seen=new Set(); const samples=[];
 let probeEnergyBefore=null,probeEnergyAfter=null,crossHits=0,duplicates=0;
 for(let tick=0;tick<ticks;tick++){
   // Workers receive the last tick's merged authoritative ghosts. Next-tick
   // claims never modify ghosts, only the target's assigned owner.
   const apply=Array.from({length:shards},()=>[]);
   for(const h of deferred){const owner=h.target%shards;apply[owner].push(h)}
   deferred=[];
   let resolve;const promise=new Promise(r=>resolve=r);const p={resolve,acks:new Map()};pending.set(tick,p);
   const begin=process.hrtime.bigint();
   for(let i=0;i<shards;i++)bus.publish(`${base}.tick.${i}`,{tick,ghosts:global.filter(e=>e.id%shards!==i),hits:apply[i],probe:tick===0});
   const ok=await Promise.race([promise.then(()=>true),pause(AMS.get('tick.phaseTimeoutMs.live')).then(()=>false)]);
   if(!ok)throw Error(`Timeout tick ${tick}; ACKs ${p.acks.size}/${shards}`);
   const wallMs=Number(process.hrtime.bigint()-begin)/1e6;pending.delete(tick);
   if(faults.length)throw Error('Shard fault: '+JSON.stringify(faults[0]));
   const frames=[...p.acks.values()].sort((a,b)=>a.shard-b.shard);
   const next=frames.flatMap(f=>f.owners).sort((a,b)=>a.id-b.id);
   if(next.length!==total || next.some((u,i)=>u.id!==i))throw Error('Ownership conflict, missing or duplicate IDs');
   global=next;
   if(tick===0)probeEnergyBefore=next[1].energy;
   if(tick===1)probeEnergyAfter=next[1].energy;
   for(const f of frames)for(const h of f.claims){
     if(seen.has(h.claimId)){duplicates++;continue;} seen.add(h.claimId);
     if(h.kind==='damage')crossHits++;
     deferred.push(h);
   }
   samples.push({tick,wallMs:+wallMs.toFixed(3),steps:frames.map(f=>+f.stepMs.toFixed(3)),
     crossDamageClaims:frames.reduce((n,f)=>n+f.claims.filter(h=>h.kind==='damage').length,0),alive:next.filter(u=>u.state==='alive').length});
   if((tick+1)%30===0)console.log(`tick ${tick+1}/${ticks}: ${wallMs.toFixed(2)}ms, cross-hit claims ${crossHits}, alive ${samples.at(-1).alive}`);
 }
 const w=samples.slice(10).map(s=>s.wallMs);
 const summary={medianWallMs:percentile(w,.5),p95WallMs:percentile(w,.95),maxWallMs:Math.max(...w),
  totalShips:total,ownedPerWorker:total/shards,crossDamageClaims:crossHits,
  duplicateClaims:duplicates,probeEnergyBefore,probeEnergyAfter,
  ownershipUnique:global.length===total,workerFaults:faults.length};
 // Probe must cause target energy loss (minor other activity may change energy).
 summary.probeReachedDefender=probeEnergyAfter<probeEnergyBefore;
 const result={format:'amann-live-shard-experiment-v1',createdAt:new Date().toISOString(),hostname:os.hostname(),
  description:'Two NATS processes, same shared battlefield, single authoritative ship owner, ghost sharing, cross-worker damage on next tick. Isolated experimental conductor, not wired to playable gateway.',
  limitations:['No player command routing','Full-frame ghost exchange is costly','No JetStream/recovery','Stress reinforcement disabled','Some cross-shard interactions unimplemented','No deterministic parity guarantee versus unsplit Sim','Missile ownership not migrated between shards'],summary,samples,
  finalSnapshot:{tick:ticks,units:global.map(u=>u.arr),ids:global.map(u=>u.id),count:global.length}};
 const dir=path.join(__dirname,'../../bench-reports');fs.mkdirSync(dir,{recursive:true});
 const file=path.join(dir,`amann-live-shards-${run}.json`);fs.writeFileSync(file,JSON.stringify(result));
 console.log('SUMMARY',JSON.stringify(summary,null,2));console.log('REPORT',file);
 bus.publish(`${base}.stop`,{});await pause(100);await bus.close();
 if(!summary.probeReachedDefender)throw Error('Cross-shard damage probe failed; see report');
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{for(const p of children)if(p.exitCode===null)p.kill()});
