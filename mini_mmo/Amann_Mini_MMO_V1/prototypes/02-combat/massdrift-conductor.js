'use strict';
// Experimental MassDrift-style conductor. One owner per ship, APPLY/CALCULATE
// barriers, next-tick events. Explicit fixed tick duration, NO catch-up bursts.
// Still full-frame JSON ghosts: this is a timing/architecture prototype, not
// an implementation of MassDrift's production transport/recovery system.
const {spawn}=require('child_process');
const AMC=require('../shared/constants.js');
const AMS=require('../shared/setting-defaults.js');
const {connectBus}=require('../shared/bus-nats.js');
const fs=require('fs'),path=require('path'),os=require('os');
const shards=require('./circular/scale').WORKER_COUNT/* build 73: setting workers.count (AMANN_WORKERS), was fixed at 2 */,total=Number(process.env.SHARD_SHIPS||1000),ticks=Number(process.env.SHARD_TICKS||120);
const targetMs=Number(process.env.TICK_MS||400),run=String(Date.now());
const base=`md_shard.${run}`,children=[];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const pct=(a,p)=>a.slice().sort((x,y)=>x-y)[Math.floor((a.length-1)*p)];
const msSince=t=>Number(process.hrtime.bigint()-t)/1e6;
async function main(){
 if(total<20||total>2000||total%2||!Number.isInteger(ticks)||ticks<12||ticks>3600||!(targetMs>=16&&targetMs<=2000))throw Error('Bad SHARD_SHIPS/SHARD_TICKS/TICK_MS');
 const bus=await connectBus(process.env.BUS||AMC.BUS_URL);
 const ready=new Set(),pending=new Map(),faults=[];
 bus.subscribe(`${base}.ready`,m=>ready.add(m.shard));
 bus.subscribe(`${base}.fault`,m=>{faults.push(m);console.error('Worker fault:',m)});
 for(const phase of ['applied','calculated'])bus.subscribe(`${base}.${phase}`,m=>{
   const p=pending.get(`${phase}:${m.tick}`);if(!p)return;
   if(p.responses.has(m.shard)){faults.push({reason:'duplicate phase ACK',phase,shard:m.shard,tick:m.tick});return;}
   p.responses.set(m.shard,m);if(p.responses.size===shards)p.resolve();
 });
 for(let shard=0;shard<shards;shard++){
   const child=spawn(process.execPath,[path.join(__dirname,'massdrift-worker.js')],{
     cwd:path.join(__dirname,'../..'),env:{...process.env,SHARD_ID:String(shard),SHARD_COUNT:String(shards),SHARD_SHIPS:String(total),SHARD_RUN:run},stdio:['ignore','pipe','pipe']});
   children.push(child);
   child.stdout.on('data',d=>process.stdout.write(`[worker ${shard}] ${d}`));
   child.stderr.on('data',d=>process.stderr.write(`[worker ${shard} ERR] ${d}`));
 }
 const startWait=Date.now();while(ready.size!==shards&&Date.now()-startWait<AMS.get('worker.readyWait.massdrift.ms')){bus.publish(`${base}.hello`,{});await sleep(AMS.get('worker.readyWait.pollMs'))}
 if(ready.size!==shards)throw Error('Workers did not become ready; start NATS and run npm install');
 const phaseWait=(phase,tick)=>{
   let resolve;const promise=new Promise(r=>resolve=r);
   const key=`${phase}:${tick}`,p={responses:new Map(),resolve};pending.set(key,p);
   return {promise:Promise.race([promise.then(()=>true),sleep(AMS.get('tick.phaseTimeoutMs.massdrift')).then(()=>false)]),p,key};
 };
 let global=[],deferred=[],seen=new Set(),duplicates=0,crossHits=0,probeEnergyBefore=null,probeEnergyAfter=null;
 const samples=[];
 for(let tick=0;tick<ticks;tick++){
   const tickStart=process.hrtime.bigint();
   const claims=Array.from({length:shards},()=>[]);for(const h of deferred)claims[h.target%shards].push(h);deferred=[];
   const staged=phaseWait('applied',tick);
   for(let shard=0;shard<shards;shard++)bus.publish(`${base}.apply.${shard}`,{tick,ghosts:global.filter(u=>u.id%shards!==shard),hits:claims[shard]});
   if(!(await staged.promise))throw Error(`Timeout at APPLY tick ${tick}`);
   pending.delete(staged.key);if(faults.length)throw Error(JSON.stringify(faults[0]));
   const applyBarrierMs=msSince(tickStart);
   const calculated=phaseWait('calculated',tick);
   for(let shard=0;shard<shards;shard++)bus.publish(`${base}.calculate.${shard}`,{tick,probe:tick===0});
   if(!(await calculated.promise))throw Error(`Timeout at CALCULATE tick ${tick}`);
   pending.delete(calculated.key);if(faults.length)throw Error(JSON.stringify(faults[0]));
   const wallMs=msSince(tickStart);
   const frames=[...calculated.p.responses.values()].sort((a,b)=>a.shard-b.shard);
   const next=frames.flatMap(f=>f.owners).sort((a,b)=>a.id-b.id);
   if(next.length!==total||next.some((u,i)=>u.id!==i))throw Error(`Ship authority conflict tick ${tick}`);
   global=next;
   if(tick===0)probeEnergyBefore=global[1].energy;
   if(tick===1)probeEnergyAfter=global[1].energy;
   for(const f of frames)for(const h of f.claims){
     if(seen.has(h.claimId)){duplicates++;continue;}seen.add(h.claimId);
     if(h.kind==='damage')crossHits++;deferred.push(h);
   }
   // Every tick starts after the previous commit; fixed cadence only while
   // processing fits the budget. Overrunning produces time dilation, not overlap.
   const sleepMs=Math.max(0,targetMs-wallMs);if(sleepMs)await sleep(sleepMs);
   const elapsedMs=msSince(tickStart);
   samples.push({tick,wallMs:+wallMs.toFixed(3),applyBarrierMs:+applyBarrierMs.toFixed(3),
     calculateBarrierMs:+(wallMs-applyBarrierMs).toFixed(3),
     workerApplyMs:frames.map(f=>+f.applyMs.toFixed(3)),workerCalculateMs:frames.map(f=>+f.calculateMs.toFixed(3)),
     idleMs:+(elapsedMs-wallMs).toFixed(3),elapsedMs:+elapsedMs.toFixed(3),overBudget:wallMs>targetMs,
     claims:frames.reduce((n,f)=>n+f.claims.length,0),alive:global.filter(u=>u.state==='alive').length});
   if((tick+1)%30===0)console.log(`${tick+1}/${ticks}: wall=${wallMs.toFixed(1)}ms tick=${elapsedMs.toFixed(1)}ms damage=${crossHits}`);
 }
 const measured=samples.slice(10),times=measured.map(s=>s.wallMs),p95=pct(times,.95),over=measured.filter(s=>s.overBudget).length;
 const summary={targetTickMs:targetMs,medianWallMs:pct(times,.5),p95WallMs:p95,maxWallMs:Math.max(...times),
   medianApplyBarrierMs:pct(measured.map(s=>s.applyBarrierMs),.5),medianCalculateBarrierMs:pct(measured.map(s=>s.calculateBarrierMs),.5),
   overBudgetTicks:over,measuredTicks:measured.length,underP95Budget:p95<=targetMs,
   achievedTicksPerSec:1000/(measured.reduce((a,s)=>a+s.elapsedMs,0)/measured.length),
   crossDamageClaims:crossHits,duplicateClaims:duplicates,workerFaults:faults.length,
   ownershipUnique:global.length===total,probeReachedDefender:probeEnergyAfter<probeEnergyBefore};
 const result={format:'amann-massdrift-tick-ladder-v1',createdAt:new Date().toISOString(),hostname:os.hostname(),
   description:'MassDrift-inspired APPLY -> CALCULATE two-phase barrier, single-writer player shards; autonomous targeting, firing, avoidance and drift disabled; probe and physics retained.',
   workloadMode:'NO_AUTONOMY', commandRoutingImplemented:false,
   limitations:['Full JSON ghost snapshot exchanged on each tick; not optimized slices/deltas',
     'Not playable gateway integrated','No JetStream durable recovery','Missile ownership not migrated','Not deterministic parity tested','No real player input or full combat parity','No automatic gunnery; only deterministic cross-shard projectile probe generates damage in this test'],
   totalShips:total,shards,ticks,summary,samples};
 const dir=path.join(__dirname,'../../bench-reports');fs.mkdirSync(dir,{recursive:true});
 const file=path.join(dir,`amann-massdrift-${Math.round(targetMs)}ms-${run}.json`);fs.writeFileSync(file,JSON.stringify(result));
 console.log('SUMMARY',JSON.stringify(summary,null,2));console.log('REPORT',file);
 bus.publish(`${base}.stop`,{});await sleep(100);await bus.close();
 if(!summary.probeReachedDefender||duplicates||faults.length)throw Error('Correctness check failed');
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{for(const child of children)if(child.exitCode===null)child.kill()});
