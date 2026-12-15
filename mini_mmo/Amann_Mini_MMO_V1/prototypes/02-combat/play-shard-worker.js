'use strict';
// Experimental in-game shard. Every process has ghost copies but may update
// only its owned ship IDs. Conductor is authoritative for command tick order.
const {connectBus}=require('../shared/bus-nats.js');
const AMC=require('../shared/constants.js');
const {Sim}=require('./sim.js');
const {combatWeather}=require('./geographic-weather.js');
const {createFleetLabOwner}=require('./fleet-lab-owner.js');
const {WORKER_COUNT,SEAT_LIMIT,TEAMS}=require('./circular/scale');
const shard=+process.env.SHARD_ID, count=WORKER_COUNT;
const base=process.env.PLAY_SHARD_BASE||'play.shard';
if (!(Number.isInteger(shard) && shard >= 0 && shard < count)) throw Error('Invalid SHARD_ID');
(async()=>{
 const bus=await connectBus(process.env.BUS||AMC.BUS_URL);
 if(process.env.CIRCULAR_DURABLE==='1'){
   await require('./circular/worker-host').runWorkerHost(bus,{base,shard});
   return;
 }
 require('./system-metrics.js').createSystemMetrics(bus,'worker-'+shard);
 let sim=null, applied=-1, phase='idle', aiEnabled=false;
 const fleetLab=createFleetLabOwner(bus,shard,()=>sim?.weatherHooks);
 const fault=(tick,e)=>bus.publish(`${base}.fault`,{shard,tick,error:String(e?.stack||e)});
 function reset(m){
   sim?.weatherHooks?.stop();
   sim=new Sim(m.seed,m.overrides||{},null,{mode:m.mode||'skirmish',song:m.song||'assault',count:m.count||150,stationaryTest:m.stationaryTest,dropSeats:m.dropSeats,seatLimit:SEAT_LIMIT,teams:TEAMS});
   sim.enableShard(shard,count);sim.human=[true,true];sim.benchmarkNoAutonomy=!aiEnabled;
   // Prevent projectile-pool indices from colliding across workers.
   sim._free=sim._free.filter(i=>i%count===shard);
   sim.profile=true;sim.prof={};
   if(m.weatherWorld)sim.weatherHooks=combatWeather(bus,m.weatherWorld,sim);
 }
 bus.subscribe(`${base}.apply.${shard}`,m=>{
   if(phase!=='idle')return fault(m.tick,'APPLY while worker busy');
   try{
     if(m.init) reset(m.init);
     if(!sim)throw Error('Worker not initialized');
     aiEnabled=m.aiEnabled===true;sim.benchmarkNoAutonomy=!aiEnabled;
     sim.shardApplyFrame(m.ghosts||[],m.hits||[]);
     const seats=m.seats||[];
   sim.setControllers(seats);
   for(const team of [0,1])sim.setHuman(team,seats.some(k=>sim.teamOfSeat(k)===team)); // build 73: team = seat mod roster.teams; the combat sides stay 0 and 1
   sim.weatherHooks?.begin(seats.length > 0 || sim.mode === 'stress');
   for(const c of m.commands||[]){
       if(Number.isInteger(c.unit)&&!sim.shardOwns(c.unit))continue;
       sim.command(c);
     }
     applied=m.tick;phase='applied';
     bus.publish(`${base}.applied`,{shard,tick:applied});
   }catch(e){fault(m.tick,e)}
 });
 bus.subscribe(`${base}.calculate.${shard}`,m=>{
   if(phase!=='applied'||applied!==m.tick)return fault(m.tick,'CALCULATE without matching APPLY');
   try{
     const stepStart=process.hrtime.bigint();
     sim.step();
     fleetLab.advance();
     sim.weatherHooks?.end(fleetLab.interests());
     const stepMs=Number(process.hrtime.bigint()-stepStart)/1e6;
     const prof={...sim.prof};
     const snap=sim.snapshot(sim.events.filter(e=>e.unit===undefined||sim.shardOwns(e.unit)));
     bus.publish(`${base}.calculated`,{shard,tick:m.tick,owners:sim.shardOwnedState(),
       units:snap.units.flatMap((a,k)=>{const id=sim.units[k].id;return sim.shardOwns(id)?[[id,a]]:[]}), // build 73: by ship id, not array position
       proj:snap.proj,projIdx:snap.projIdx,head:sim._snapHead(snap.events),
       claims:sim.shardClaims,weather:sim.weatherHooks?.status(),thinkMs:prof.think||0,stepMs,prof});
     sim.prof={};phase='idle';
   }catch(e){fault(m.tick,e)}
 });
 bus.subscribe(`${base}.hello`,()=>bus.publish(`${base}.ready`,{shard}));
 bus.publish(`${base}.ready`,{shard});
 console.log(`Interactive shard worker ${shard} ready`);
 async function stop(){fleetLab.stop();sim?.weatherHooks?.stop();await bus.close();process.exit()}
 process.once('SIGINT',stop);
 process.once('SIGTERM',stop);
})().catch(e=>{console.error(e);process.exit(1)});
