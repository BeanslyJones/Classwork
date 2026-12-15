// Performance-only NATS two-worker shard experiment; never modifies live game state.
'use strict';
const { spawn } = require('child_process');
const AMC=require('../shared/constants.js');
const fs = require('fs');
const path = require('path');
const { connectBus } = require('../shared/bus-nats.js');
const count = Number(process.env.BENCH_SHIPS || 1000);
const ticks = Number(process.env.BENCH_TICKS || 180);
const timeoutMs = Number(process.env.BENCH_TIMEOUT || 15000);
if (!Number.isInteger(count) || count < 40 || count > 2000 || count % 4 || !Number.isInteger(ticks) || ticks < 5 || ticks > 3600)
  throw Error('BENCH_SHIPS must be multiple of 4 (40..2000), BENCH_TICKS 5..3600');
const host = process.env.BUS || AMC.BUS_URL;
const directory = path.join(__dirname, '../../bench-reports');
fs.mkdirSync(directory, { recursive: true });
const pct = (arr, p) => arr.length ? [...arr].sort((a, b) => a-b)[Math.min(arr.length-1, Math.floor((arr.length - 1) * p))] : null;
const avg = arr => arr.length ? arr.reduce((a,b)=>a+b,0)/arr.length : 0;
const pause = ms => new Promise(r=>setTimeout(r,ms));
const safe = String(Date.now());
const children = [];
async function main() {
  const results = [];
  // Both tests use identical total ship count and no human AI.
  for (const shards of [1,2]) {
    const run = `${safe}.${shards}`;
    const base = `shardbench.${run}`;
    const bus = await connectBus(host);
    const ready = new Map();
    const pending = new Map();
    const faults = [];
    const removeReady = bus.subscribe(`${base}.ready`, d => { if (d && Number.isInteger(d.shard)) ready.set(d.shard,d); });
    const removeAck = bus.subscribe(`${base}.ack`, d => {
      if (!d || !Number.isInteger(d.tick)) return;
      const entry = pending.get(d.tick);
      if (entry && !entry.acks.has(d.shard)) {
        entry.acks.set(d.shard, d);
        if (entry.acks.size === shards) entry.done();
      }
    });
    const removeFault = bus.subscribe(`${base}.fault`, d => faults.push(d));
    for(let i=0;i<shards;i++) {
      const p = spawn(process.execPath, [path.join(__dirname,'shard-bench-worker.js')], {
        cwd:path.join(__dirname,'../..'),
        env:{...process.env, SHARD_RUN:run, SHARD_ID:String(i), SHARD_SHIPS:String(count/shards), SHARD_SEED:'4242', BUS:host },
        stdio:['ignore','pipe','pipe']
      });
      p.stdout.on('data', d=>process.stdout.write(`  [shard ${i}] ${d}`));
      p.stderr.on('data', d=>process.stderr.write(`  [shard ${i} ERROR] ${d}`));
      children.push(p);
    }
    const readyStart = Date.now();
    while (ready.size < shards && Date.now()-readyStart < timeoutMs) {
      bus.publish(`${base}.hello`, {});
      await pause(100);
    }
    if (ready.size !== shards) throw Error(`Timed out waiting for ${shards} workers (got ${ready.size})`);
    console.log(`\n${shards} worker(s), ${count} ships, ${ticks} ticks; ${ready.size} registered`);
    const samples=[];
    for(let t=0;t<ticks;t++) {
      let done;
      const wait = new Promise(resolve=>done=resolve);
      const entry={acks:new Map(),done};
      pending.set(t,entry);
      const start=process.hrtime.bigint();
      for(let i=0;i<shards;i++) bus.publish(`${base}.tick.${i}`,{tick:t});
      const ok=await Promise.race([wait.then(()=>true),pause(timeoutMs).then(()=>false)]);
      if(!ok) throw Error(`Timeout awaiting ACKs tick ${t}: ${entry.acks.size}/${shards}`);
      const wallMs=Number(process.hrtime.bigint()-start)/1e6;
      samples.push({tick:t, wallMs:+wallMs.toFixed(4), workers:[...entry.acks.values()].sort((a,b)=>a.shard-b.shard)});
      pending.delete(t);
      if ((t+1)%30===0) console.log(`  ${t+1}/${ticks} ticks; last distributed wall=${wallMs.toFixed(2)} ms`);
    }
    bus.publish(`${base}.stop`,{});
    await pause(100);
    removeReady(); removeAck(); removeFault();
    await bus.close();
    const steady=samples.slice(Math.min(10,Math.floor(ticks/5))); // exclude initial JIT warm-up
    const wall=steady.map(s=>s.wallMs);
    const steps=steady.flatMap(s=>s.workers.map(w=>w.stepMs));
    const thinks=steady.flatMap(s=>s.workers.map(w=>w.thinkMs));
    const summary={workers:shards,totalShips:count,shipsPerWorker:count/shards,ticks,warmupExcluded:samples.length-steady.length,
      medianWallMs:pct(wall,.5),p95WallMs:pct(wall,.95),maxWallMs:Math.max(...wall),
      meanWallMs:avg(wall),medianWorkerStepMs:pct(steps,.5),p95WorkerStepMs:pct(steps,.95),
      medianWorkerThinkMs:pct(thinks,.5),theoreticalMaxTicksPerSec:1000/avg(wall),faults};
    results.push({summary,samples});
    console.log(JSON.stringify(summary,null,2));
  }
  const speedup=results[0].summary.medianWallMs/results[1].summary.medianWallMs;
  const report={format:'amann-shard-benchmark-v1',createdAt:new Date().toISOString(),hostname:require('os').hostname(),cpus:require('os').cpus().length,
    disclaimer:'Isolated combat arenas, not one correctly sharded battle. No cross-shard visibility, collision, missile hits, shared ownership, snapshot merging or player input routing. Does not measure full-game end-to-end FPS or live 30Hz scheduling. Benchmark is an upper-bound architecture experiment, not proof of MMO scaling.',
    method:'One NATS worker with 1000 ships vs two NATS workers with 500 ships each, serialized tick conductor, roundtrip ACK; human=true for both sides but auto gunnery remains.',
    medianSpeedup: +speedup.toFixed(3),results};
  const file=path.join(directory,`amann-shard-bench-${safe}.json`);
  fs.writeFileSync(file,JSON.stringify(report,null,2));
  console.log(`\nSpeedup (median NATS round-trip): ${speedup.toFixed(2)}x`);
  console.log(`Saved full report to ${file}`);
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{for(const p of children)if(p.exitCode===null)p.kill()});
