'use strict';
const fs=require('node:fs');
const P=require('./protocol');
const {createWorkerRuntime}=require('./worker-runtime');
const REC=require('./recorder-config');
const TICK=require('./tick-config');
const {startHeartbeat}=require('./service-beat'); // build 66: the service table
async function runWorkerHost(bus,{base,shard}) {
  P.assert(process.env.CIRCULAR_DROP==='1'&&process.env.CIRCULAR_RADIATION==='uniform-matched-v1','INVALID_DURABLE_CONFIGURATION');
  const trust=P.validateTrust(JSON.parse(fs.readFileSync(process.env.CIRCULAR_TRUST_PATH,'utf8')));
  // Build R1: on restore-point ticks, send this worker's own checkpoint slice straight to the recorder (never via the conductor).
  // Fire and forget; the recorder trusts it only if its hash matches the conductor's committed tick record.
  const offerSlice=r=>{try{const c=r&&r.ok&&r.result&&r.result.checkpoint;if(c&&REC.isPoint(c.cursor.tick))bus.publish(REC.SUBJECTS.slice(shard),{roundId:c.cursor.roundId,tick:c.cursor.tick,shard,checkpoint:c});}catch{}};
  TICK.validate();
  // Build 66 (section 9.3): this worker's heartbeat for the service table (newest tick, ms per tick = apply + calculate, last error).
  const beat={lastTick:null,msPerTick:null,lastError:null,applyMs:0};
  const noteTick=({tick,phase,ms,error})=>{
    if(error){beat.lastError='tick '+tick+' '+phase+': '+error;return;}
    if(phase==='apply'){beat.applyMs=ms;return;}
    beat.lastTick=tick;beat.msPerTick=beat.applyMs+ms;
  };
  const baseRuntime=createWorkerRuntime({shard,epoch:Number(process.env.CIRCULAR_OWNER_EPOCH||1)});
  // M1 (AMANN_TICK=clock): the clock worker listens for combat.sync.tick and runs the tick itself; the request endpoints below
  // stay (restore and status are how recovery works) and go through the clock worker so a restore also clears its memory.
  const clock=TICK.MODE==='clock'?require('./clock-worker').createClockWorker({bus,shard,runtime:baseRuntime,trust,offerSlice,onTick:noteTick}):null;
  const runtime=clock?clock.runtime:baseRuntime;
  const offs=['restore','apply','calculate','finalize','rollback','status'].map(method=>P.serve(bus,`${base}.durable.${shard}.${method}`,trust,(payload,ctx)=>{
    const claimed=method==='restore'?payload.epoch:payload.key?.epoch;
    if(method!=='status')P.assert(ctx.authorityEpoch===claimed,'STALE_EPOCH');
    const t0=performance.now();
    const result=runtime[method](payload);
    if(method==='calculate'&&REC.ENABLED)offerSlice(result);
    if(method==='apply'||method==='calculate')noteTick({tick:payload.key?.tick,phase:method,ms:performance.now()-t0,error:result&&result.ok===false?result.error:null});
    return result;
  },['conductor']));
  if(clock)offs.push(clock.close);
  const stopBeat=startHeartbeat({bus,role:'worker',n:shard,state:()=>beat});
  offs.push(stopBeat);
  const ready=()=>bus.publish(`${base}.ready`,{shard,durable:true,pid:process.pid});
  offs.push(bus.subscribe(`${base}.hello`,ready));ready();
  async function stop(){offs.forEach(off=>off());await bus.close();process.exit(0);}
  process.once('SIGINT',stop);process.once('SIGTERM',stop);
}
module.exports={runWorkerHost};
