'use strict';
// Experimental live gateway adapter: two *actual* authoritative combat processes.
// Configurable live tick pacing. Weather runs outside the two tick barriers.
const {spawn}=require('child_process');
const AMC=require('../shared/constants.js');
const path=require('path');
const {randomUUID}=require('node:crypto');
const {performance}=require('node:perf_hooks');
const {Sim}=require('./sim.js');
const Wx=require('../shared/wx/agents.js');
const {ROOT,VERSION,topology,readInt}=require('../shared/wx/geo/model.js');
const {connectBus}=require('../shared/bus-nats.js');
const {createSystemMetrics}=require('./system-metrics.js');
const {SEAT_LIMIT,WORKER_COUNT,SHARDS,TEAMS}=require('./circular/scale');
const {teamOfSeat}=require('./ship-store.js'); // build 73: team = seat mod roster.teams (2 = the old seat & 1)
const base='play.shard.'+process.pid+'.'+Date.now(),shards=WORKER_COUNT;
if(shards!==2)console.warn(`AMANN_WORKERS=${shards} (setting workers.count): real-game runs have used 2 battle workers; 1 and 3 pass the short restore test (roster-caps.test.js).`);
const AMS=require('../shared/setting-defaults.js');
const interval=Math.max(AMS.get('tick.ms.min.conductor'),Math.min(AMS.get('tick.ms.max.conductor'),+process.env.PLAY_TICK_MS||75));
const recordTimings=process.env.PLAY_TIMING==='1';
const maxCount=readInt(process.env.PLAY_MAX_COUNT,1000,10,1000);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// Build 59: tick pacing against an absolute timeline. Sleeping "period minus work" after each tick
// never made up for timers that wake late (Windows), so ticks ran at ~80 ms instead of 75.
// A late tick is caught up by sleeping less next time; more than PACE_MAX_BEHIND ticks behind
// (pause, recovery, a long stall) restarts the timeline instead of bursting.
const PACE_MAX_BEHIND=Math.max(0,readInt(process.env.PLAY_PACE_MAX_BEHIND,3,0,20));
let paceNextAt=0,paceResets=0;
function pace(period){
  const now=performance.now();
  if(!paceNextAt||now-paceNextAt>period*PACE_MAX_BEHIND){if(paceNextAt)paceResets++;paceNextAt=now;}
  paceNextAt+=period;
  return sleep(Math.max(0,paceNextAt-performance.now()));
}
const durableEnabled=process.env.CIRCULAR_DURABLE==='1';
// M1: AMANN_TICK=conductor (default, build 63) or clock (the conductor only starts ticks; the gateways merge the workers' slices).
const TICK=require('./circular/tick-config');
TICK.validate();
const SETTLE=require('./circular/settle-config'); // build 65: AMANN_SETTLE=point|tick
SETTLE.validate();
const {startHeartbeat}=require('./circular/service-beat'); // build 66 (section 9.3): the service table
if(durableEnabled)require('./circular/runtime-host').validateDurableConfig();
(async()=>{
 const bus=await connectBus(process.env.BUS||AMC.BUS_URL);
 const children=[];
 process.on('exit',()=>{for(const c of children)if(c.exitCode===null)c.kill()});
 const durableHost=durableEnabled?await require('./circular/runtime-host').openDurableHost({bus,base,children}):null;
 const storageGuard=durableHost&&process.env.AMANN_MINI_MMO==='1'?require('./circular/storage-guard').createStorageGuard(process.env.CIRCULAR_DATA_DIR,Number(process.env.AMANN_MMO_RESERVE_BYTES||2147483648)):null;
 let storagePaused=false,storageFreeBytes=null;
 let durableNeedsRecovery=!!durableHost?.coordinator.hasWorld(),userPaused=false;
 let tick=0,global=[],deferred=[],seed=4242/* setting name: sim.seed (battle random numbers; not the planet seed) */,mode='skirmish',song='assault',count=Math.min(150,maxCount),overrides={},
     stationaryTest=false,aiEnabled=false,speed=1,paused=false,needsReset=true,forceFull=true;
 let weatherWorld, legacyReset, legacyActive=false, legacyClockAt=0, weatherCycleStart=0;
 bus.subscribe(ROOT+'.world.get',(_m,_s,reply)=>{if(reply&&weatherWorld)bus.publish(reply,weatherWorld)});
 bus.subscribe('wx.hello',()=>{if(legacyReset)bus.publish('wx.ctl',legacyReset)});
 bus.subscribe('wx.stats',m=>{legacyActive=!!m?.active;legacyClockAt=Date.now()});
 const weatherAnnounce=setInterval(()=>{if(weatherWorld)bus.publish(ROOT+'.world',weatherWorld)},2000);
 weatherAnnounce.unref();
 function resetWeather(){
   weatherCycleStart=durableHost?0:tick; // durable clients use absolute sim.tick/3, so the base must stay 0 after a restart
   const setup=new Sim(seed,overrides,null,{mode,song,count,dropSeats});
   const sky=Wx.skyForArena(setup.T.arenaRadius);
   const weatherSeed=(seed^0x5EED5EED)>>>0;
   weatherWorld={v:VERSION,id:randomUUID(),seed:weatherSeed,started:Date.now(),interval,grid:topology(sky.worldSize)};
   legacyReset={type:'reset',seed:weatherSeed,sky,kfEvery:5,lead:2};
   bus.publish(ROOT+'.world',weatherWorld);
   bus.publish('wx.ctl',legacyReset);
 }
 let dropSeats,deployment,mining;
 if(durableHost?.coordinator.hasWorld()){
   const saved=durableHost.coordinator.current().settings;
   seed=saved.seed;mode=saved.mode;dropSeats=saved.dropSeats;deployment=saved.deployment;mining=saved.mining;overrides=saved.overrides||{};
   song=saved.song||song;count=saved.count||count;needsReset=false;
 }
 const pendingResets=[];
 function applyResets(){
   const pending=pendingResets.splice(0);
   for(const m of pending){
     if(durableHost && (durableHost.coordinator.hasWorld() || m.type==='tune' || m.mode!=='circular')){
       bus.publish('circular.error',{code:'ACTIVE_WORLD_OR_UNSUPPORTED_RESET',paused});continue;
     }
     if(m.type==='tune'){
       if(typeof m.key==='string'&&Number.isFinite(+m.value)){overrides[m.key]=+m.value;needsReset=true}
       continue;
     }
     if(m.newSeed)seed=(Math.random()*0xffffffff)>>>0;
     if(m.mode==='circular' && Array.isArray(m.dropSeats)){
       if(durableHost&&process.env.CIRCULAR_DEPLOYMENT==='manifest-v1'){
         try{deployment=require('./circular/deployment').config(m.deployment||{version:1,rooksPerPilot:3,unload:'sequential'});}
         catch{bus.publish('circular.error',{code:'INVALID_DEPLOYMENT'});continue;}
       }
       mining=deployment&&process.env.CIRCULAR_MINING==='rook-v1'?{version:1}:undefined;
       mode='circular'; dropSeats=m.dropSeats;
     }
     else if(['stress','skirmish','carrier','beat'].includes(m.mode))mode=m.mode;
     stationaryTest=mode==='stress'&&m.stationaryTest===true;
     if(Number.isInteger(m.count)&&m.count>=10&&m.count<=maxCount)count=m.count;
     if(typeof m.song==='string')song=m.song;
     needsReset=true;global=[];deferred=[];tick=0;forceFull=true;
     bus.publish('sim.restarted',settings());
   }
   if(pending.length)publishSettings();
 }
 const seated=Array(SEAT_LIMIT).fill(false),queue=[],acks=new Map(),ready=new Set(),faults=[];
 const settings=()=>({seed,mode,song,count,dropSeats,overrides,stationaryTest,aiEnabled,speed,paused:paused||storagePaused,...(storageGuard?{storagePaused,storageFreeBytes}:{}),simWorkers:shards,experimentalShards:true,...(durableHost?{durableCircular:true,...(deployment?{deployment}:{}),...(mining?{mining}:{}),radiation:'uniform-matched-v1',cargoWorker:true}: {})});
 async function refreshDurableSeats(){
   try{
     const current=await bus.request('circular.seats.get',{},500);
     if(!Array.isArray(current?.seats)||!current.seats.every(s=>Number.isInteger(s)&&s>=0&&s<SEAT_LIMIT))return;
     seated.fill(false);for(const seat of current.seats)if(dropSeats?.includes(seat))seated[seat]=true;
   }catch{/* A standalone protocol test can supply seat events without a gateway. */}
 }
 const publishSettings=()=>bus.publish('sim.settings',settings());
 bus.subscribe('sim.settings.get',publishSettings);
 bus.subscribe('sim.keyframe',()=>{forceFull=true});
 bus.subscribe('seat.*',(m,subject)=>{const seat=+subject.split('.')[1];seated[seat]=!!m.human;
   // A seat that leaves also leaves its crew station (build 53): a system command through the same path as cmd.*; the AI takes over if wired.
   if(m&&m.human===false&&Number.isInteger(seat)){const command={type:'crewRelease',seat,ctl:seat,team:teamOfSeat(seat,TEAMS)};
     if(durableHost?.coordinator.hasWorld()){try{durableHost.coordinator.enqueue(command);}catch(e){bus.publish('circular.error',{code:e.code||'INPUT_REJECTED',seat});}}else queue.push(command);}
 });
 const intakeLimits=process.env.AMANN_INTAKE_LIMITS==='1'?require('./circular/intake').createIntakeLimits():null;
 bus.subscribe('cmd.*',(m,subject)=>{const seat=+subject.split('.')[1];if(!seated[seat]||!m||typeof m.type!=='string')return;
   // Per-seat rate limits (economic commands much tighter). Over-limit commands are dropped; the pilot is told at most once a second.
   if(intakeLimits){const lim=intakeLimits.allow(seat,m.type);if(!lim.ok){if(lim.notify)bus.publish('circular.error',{code:'RATE_LIMITED',seat,economic:!!lim.economic});return;}}
   const command={...m,ctl:seat,team:teamOfSeat(seat,TEAMS)};
   if(durableHost?.coordinator.hasWorld()){
     try{durableHost.coordinator.enqueue(command);}catch(e){bus.publish('circular.error',{code:e.code||'INPUT_REJECTED',seat});}
   } else queue.push(command);
 });
 bus.subscribe('ctl',m=>{
   if(!m)return;
   switch(m.type){
     case 'ai':if(durableHost&&m.enabled===true){bus.publish('circular.error',{code:'AI_NOT_SUPPORTED'});return;}aiEnabled=m.enabled===true;break;
     case 'pause':paused=!!m.value;userPaused=paused;break;
     case 'speed':if(+m.value>=0.1&&+m.value<=2)speed=+m.value;break;
     case 'restart':
     case 'tune':pendingResets.push(m);return;
   }
   publishSettings();
 });
 bus.subscribe(`${base}.ready`,m=>ready.add(m.shard));
 bus.subscribe(`${base}.fault`,m=>{faults.push(m);console.error('SHARD FAULT',m)});
 for(const phase of ['applied','calculated'])bus.subscribe(`${base}.${phase}`,m=>{
   const pending=acks.get(`${phase}:${m.tick}`);if(!pending||pending.has(m.shard))return;
   pending.set(m.shard,m);if(pending.size===shards)pending.resolve();
 });
 function awaitPhase(phase,tick){const p=new Map();let resolve;p.resolve=()=>resolve();
   const promise=new Promise(r=>resolve=r);const key=`${phase}:${tick}`;acks.set(key,p);
   return async()=>{const finished=await Promise.race([promise.then(()=>true),sleep(AMS.get('tick.phaseTimeoutMs.playShard')).then(()=>false)]);
      acks.delete(key);if(!finished||faults.length)throw Error(`Failure ${phase} tick ${tick}: ${JSON.stringify(faults[0])}`);return [...p.values()];};}
 const combatChildren=Array(2).fill(null);
 function spawnCombat(shard){
   ready.delete(shard);
   const child=spawn(process.execPath,[path.join(__dirname,'play-shard-worker.js')],{
     env:{...process.env,SHARD_ID:String(shard),PLAY_SHARD_BASE:base,
       ...(durableHost?{CIRCULAR_TRUST_PATH:durableHost.trustPath,CIRCULAR_OWNER_EPOCH:String(durableHost.epoch())}:{})},stdio:'inherit'});
   combatChildren[shard]=child;children.push(child);
   child.on('exit',code=>{ready.delete(shard);if(!closing){faults.push({shard,code});console.error('Worker exited',shard,code);if(durableHost)durableNeedsRecovery=true;}});
 }
 for(let shard=0;shard<shards;shard++)spawnCombat(shard);
 async function ensureDurableWorkers(){
   for(let shard=0;shard<shards;shard++)if(combatChildren[shard].exitCode!==null||combatChildren[shard].signalCode)spawnCombat(shard);
   for(let i=0,tries=AMS.get('worker.readyWait.recovery.ms')/AMS.get('worker.readyWait.pollMs');i<tries&&ready.size!==shards;i++){bus.publish(`${base}.hello`,{});await sleep(AMS.get('worker.readyWait.pollMs'));}
   if(ready.size!==shards)throw Error('Workers unavailable for recovery');
 }
 let closing=false,stopBeat=()=>{};
 const stop=async()=>{closing=true;stopBeat();try{await durableHost?.coordinator.flushValue();}catch{}for(const c of children)c.kill();durableHost?.close();await bus.close();process.exit()};
 process.once('SIGINT',stop);process.once('SIGTERM',stop);
 for(let j=0,tries=AMS.get('worker.readyWait.firstStart.ms')/AMS.get('worker.readyWait.pollMs');j<tries&&ready.size!==shards;j++){bus.publish(`${base}.hello`,{});await sleep(AMS.get('worker.readyWait.pollMs'))}
 if(ready.size!==shards)throw Error(shards+' simulation workers failed to start');
 createSystemMetrics(bus,'conductor');publishSettings();
 // Build 66 (section 9.3): the conductor's own heartbeat (newest tick, mean tick time of the last report window, last error).
 let lastError=null,lastStepMean=null;
 stopBeat=startHeartbeat({bus,role:'conductor',n:0,state:()=>({lastTick:tick,msPerTick:lastStepMean,lastError})});
 console.log(`${shards}-shard interactive conductor running (up to ${SEAT_LIMIT} seats): ${interval}ms ticks; AI OFF by default`);
 // Build 65/66: value-path window (section 8.2, 9.2): the coordinator keeps cumulative counters (the value queue runs outside the tick); the
 // report turns the difference since the last report into per-second numbers.
 let valueBase=durableHost?.coordinator.valueStats(true)||{},durableStagesSum={},maintRuns=0,maintSum=0,maintMax=0,durableWeatherAnnounced=false;
 let lastReport=Date.now(),steps=0,totalWall=0,maxWall=0,overBudget=0,
     stepTotals=SHARDS.map(()=>0),thinkTotals=SHARDS.map(()=>0),latestWorkers=[];
 const timings=[];let stageTotals={applySendMs:0,applyWaitMs:0,calculateSendMs:0,calculateWaitMs:0,mergePublishMs:0};
 while(!closing){
   const start=process.hrtime.bigint();
   applyResets();
   if(durableHost&&durableNeedsRecovery&&!userPaused){
     paused=true;publishSettings();
     console.error('RECOVERY starting (at tick '+tick+')'+(lastError?': after '+lastError:''));
     try{
       await ensureDurableWorkers();
       if(durableHost.coordinator.hasWorld()){await durableHost.coordinator.recover();await refreshDurableSeats();}
       else await durableHost.recoverServices();
       tick=durableHost.coordinator.currentTick();durableNeedsRecovery=false;faults.length=0;paused=userPaused;publishSettings();
       console.error('RECOVERY done: restored to tick '+tick);
     }catch(e){console.error('RECOVERY failed, will retry: '+(e.code||'')+' '+(e.message||e));lastError='recovery: '+(e.code||e.message);bus.publish('circular.error',{code:e.code||'RECOVERY_PENDING',paused:true});await sleep(500);continue;}
   }
   if(storageGuard){const result=storageGuard.check();storageFreeBytes=result.freeBytes;if(result.paused!==storagePaused){storagePaused=result.paused;console.error(storagePaused?'MINI MMO PAUSED: insufficient or unavailable disk space':'MINI MMO RESUMED: disk space recovered',storageFreeBytes);publishSettings();if(storagePaused)bus.publish('circular.error',{code:'LOW_STORAGE',paused:true});}if(storagePaused){await sleep(1000);continue;}}
   if(paused){await sleep(100);continue;}
   if(durableHost){
     if(mode!=='circular'){await sleep(100);continue;}
     try{
       durableHost.checkHealth();
       if(!durableHost.coordinator.hasWorld()){await durableHost.coordinator.start({seed,mode,song,count,overrides,dropSeats,...(deployment?{deployment}:{}),...(mining?{mining}:{}),radiation:'uniform-matched-v1'});await refreshDurableSeats();}
       needsReset=false;
       // The durable path never reached resetWeather(), so the weather services never received a world and stayed idle.
       if(!durableWeatherAnnounced){durableWeatherAnnounced=true;try{resetWeather();}catch(e){console.error('Weather world not announced:',e.message);}}
       for(const c of queue.splice(0))durableHost.coordinator.enqueue(c);
       const frame=await durableHost.coordinator.step({seats:seated.map((s,i)=>s?i:-1).filter(i=>i>=0),aiEnabled:false});
       tick=durableHost.coordinator.currentTick();
       // Same guarded weather clock as the legacy loop below (this branch ends in `continue`, so it never reached it).
       if(legacyActive&&Date.now()-legacyClockAt<1800)bus.publish('wx.clock',{t:(tick-weatherCycleStart)/AMC.WX_PER_TICK});
       if(!TICK.CLOCK)bus.publish('state.full',frame); // clock mode: the gateways merge the workers' slices; the conductor builds no frame
       const wall=Number(process.hrtime.bigint()-start)/1e6;
       steps++;totalWall+=wall;maxWall=Math.max(maxWall,wall);if(wall>interval)overBudget++;
       const stageNow=durableHost.coordinator.lastStepMetrics();if(stageNow)for(const k in stageNow)if(k.endsWith('Ms'))durableStagesSum[k]=(durableStagesSum[k]||0)+stageNow[k];
       if(Date.now()-lastReport>=500){
         // stepMs / durableStages stay the last single tick (so exported medians and tails keep their meaning). The additions are window
         // statistics for the Server Load page: mean and worst tick, measured ticks per second, ticks over budget, and mean stage times.
         const sec=(Date.now()-lastReport)/1000,vs=durableHost.coordinator.valueStats(true),vd=k=>(vs[k]||0)-(valueBase[k]||0);valueBase=vs;lastStepMean=+(totalWall/steps).toFixed(2);
         const stageMean=Object.fromEntries(Object.entries(durableStagesSum).map(([k,v])=>[k,+(v/steps).toFixed(3)]));
         bus.publish('sim.perf',{tickMode:TICK.MODE,ships:frame.count,projectiles:TICK.CLOCK?frame.projectiles:(frame.proj?frame.proj.length:0),stepMs:wall,stepMean:+(totalWall/steps).toFixed(2),stepMax:+maxWall.toFixed(2),budgetMs:interval,ticksPerSec:+(steps/sec).toFixed(2),snapHz:+(1000/interval).toFixed(2),behind:overBudget,windowSec:+sec.toFixed(3),lagMax:0,completedTicks:tick,durableStages:stageNow,durableStagesMean:stageMean,value:{settle:SETTLE.MODE,txPerSec:+(vd('tx')/sec).toFixed(3),msPerTx:vd('tx')?+(vd('txMs')/vd('tx')).toFixed(3):0,ticksWithValuePct:+(100*vd('ticksWithValue')/Math.max(1,vd('items'))).toFixed(2),mineTallyMax:vs.tallyMax,miningDropped:vd('miningDropped'),valueDropped:vd('valueDropped'),effectsSeen:+(vd('effectsSeen')/sec).toFixed(3)},valueQueue:vs.queue,valueQueueMaxAgeMs:vs.queueMaxAgeMs,clockFailures:vs.clockFailures,journal:durableHost.journalMode,services:durableHost.services(),alive:stageNow?stageNow.alive:undefined,
           workerPerf:stageMean.worker0StepMs!==undefined?SHARDS.map(s=>({shard:s,stepMs:stageMean['worker'+s+'StepMs'],thinkMs:stageMean['worker'+s+'ThinkMs']})):undefined,
           stages:{applyWaitMs:stageMean.workerApplyMs??stageMean.clockApplyWaitMs,calculateWaitMs:stageMean.workerCalculateMs??stageMean.clockCalculateWaitMs,mergePublishMs:+((stageMean.mergeMs||0)+(stageMean.validateCheckpointsMs||0)+(stageMean.publishPreparationMs||0)).toFixed(3)},
           intake:{...durableHost.coordinator.intakeStats(),...(intakeLimits?intakeLimits.stats():{})},maintenance:{runs:maintRuns,meanMs:maintRuns?+(maintSum/maintRuns).toFixed(2):0,maxMs:+maintMax.toFixed(2)},bus:'nats',shards,aiEnabled:false,mode,durableCircular:true,cargoWorker:true,recorder:durableHost.recorder?durableHost.recorder():undefined});
         lastReport=Date.now();steps=0;totalWall=0;maxWall=0;overBudget=0;durableStagesSum={};maintRuns=0;maintSum=0;maintMax=0;
       }
       // Prune and WAL flush run here, after the frame is published and inside the idle gap (one task per tick, never in a measured stage).
       const maint=durableHost.coordinator.maintenance();if(maint){maintRuns++;maintSum+=maint.ms;maintMax=Math.max(maintMax,maint.ms);}
       await pace(interval/speed);
     }catch(e){durableNeedsRecovery=true;paused=true;lastError=(e.code||'')+' '+(e.message||e);console.error('TICK FAILED at tick '+durableHost.coordinator.currentTick()+', recovery next: '+lastError);publishSettings();bus.publish('circular.error',{code:e.code||e.message,paused:true});await sleep(500);}
     continue;
   }
   if(needsReset)resetWeather();
   if(legacyActive&&Date.now()-legacyClockAt<1800)bus.publish('wx.clock',{t:(tick-weatherCycleStart)/AMC.WX_PER_TICK});
   const hits=SHARDS.map(()=>[]);for(const h of deferred)hits[h.target%shards].push(h);deferred=[];
   const commands=queue.splice(0);
   const applyStart=performance.now();
   const applyDone=awaitPhase('applied',tick);
   for(let shard=0;shard<shards;shard++)bus.publish(`${base}.apply.${shard}`,{
     tick,init:needsReset?{seed,mode,song,count,overrides,weatherWorld,stationaryTest,dropSeats}:undefined,aiEnabled,
     seats:seated.map((s,i)=>s?i:-1).filter(i=>i>=0),
     ghosts:global.filter(u=>u.id%shards!==shard),hits:hits[shard],commands:commands.filter(c=>!Number.isInteger(c.unit)||c.unit%shards===shard)
   });
   const applySent=performance.now();
   await applyDone();needsReset=false;
   const calculateStart=performance.now();
   const calcDone=awaitPhase('calculated',tick);
   for(let shard=0;shard<shards;shard++)bus.publish(`${base}.calculate.${shard}`,{tick});
   const calculateSent=performance.now();
   const frames=(await calcDone()).sort((a,b)=>a.shard-b.shard);
   const calculateEnd=performance.now();
   latestWorkers=frames.map(f=>({shard:f.shard,stepMs:+(f.stepMs||0).toFixed(2),thinkMs:+(f.thinkMs||0).toFixed(2)})).sort((a,b)=>a.shard-b.shard);
   for(const f of frames){stepTotals[f.shard]+=(f.stepMs||0);thinkTotals[f.shard]+=(f.thinkMs||0)}
   const owners=frames.flatMap(f=>f.owners).sort((a,b)=>a.id-b.id);
   if(owners.some((u,i)=>u.id!==i))throw Error('Shard owner mismatch');
   global=owners;
   deferred=frames.flatMap(f=>f.claims).filter(c=>Number.isInteger(c.target));
   const units=Array(global.length);
   for(const f of frames)for(const [id,arr] of f.units)units[id]=arr;
   const frame=frames[0].head;const proj=frames.flatMap(f=>f.proj),projIdx=frames.flatMap(f=>f.projIdx);
   // Unit events belong to their owner. Both workers can detonate projectiles.
   // Shared events such as beat notes or victory play once, from shard zero.
   const events = frame.events.concat(frames.slice(1).flatMap(f => f.head.events.filter(event =>
     event.unit !== undefined || event.type === 'detonation'))); // build 73: every other worker, not only worker 1
   bus.publish('state.full',{...frame,events,units,proj,projIdx,count:global.length,full:true,sharded:true});
   const merged=performance.now();
   stageTotals.applySendMs+=applySent-applyStart;stageTotals.applyWaitMs+=calculateStart-applySent;
   stageTotals.calculateSendMs+=calculateSent-calculateStart;stageTotals.calculateWaitMs+=calculateEnd-calculateSent;
   stageTotals.mergePublishMs+=merged-calculateEnd;
   const wall=Number(process.hrtime.bigint()-start)/1e6;
   if(recordTimings)timings.push([wall,calculateStart-applyStart,calculateEnd-calculateStart]);
   steps++;totalWall+=wall;maxWall=Math.max(maxWall,wall);if(wall>interval)overBudget++;tick++;
   if(Date.now()-lastReport>=500){bus.publish('sim.perf',{ships:global.length,alive:global.filter(u=>u.state==='alive').length,
     stepMs:+(totalWall/steps).toFixed(2),stepMax:+maxWall.toFixed(2),budgetMs:interval,
     ticksPerSec:1000/Math.max(interval,totalWall/steps),snapHz:1000/interval,behind:overBudget,mode,
     windowSec:(Date.now()-lastReport)/1000,projectiles:proj.length,lagMax:0,
     workerPerf:stepTotals.map((v,i)=>({shard:i,stepMs:+(v/steps).toFixed(2),thinkMs:+(thinkTotals[i]/steps).toFixed(2)})),
     stages:Object.fromEntries(Object.entries(stageTotals).map(([k,v])=>[k,+(v/steps).toFixed(3)])),
     latestWorkers,weatherWorkers:frames.map(f=>f.weather),
     timings:recordTimings?timings.splice(0):undefined,completedTicks:tick,bus:'nats',shards,aiEnabled,stationaryTest});lastReport=Date.now();steps=0;totalWall=0;maxWall=0;overBudget=0;stepTotals=SHARDS.map(()=>0);thinkTotals=SHARDS.map(()=>0);for(const k of Object.keys(stageTotals))stageTotals[k]=0;}
   await pace(interval/speed);
 }
})().catch(e=>{console.error(e);process.exit(1)});
