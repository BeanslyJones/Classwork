// Proof-of-concept tick barrier + next-tick cross-shard hit routing.
// Intentionally isolated from the production Sim. Use this to prove NATS
// synchronization before migrating live deterministic THINK/RESOLVE code.
'use strict';
const { connectBus } = require('../shared/bus-nats.js');
(async () => {
  const bus=await connectBus(process.env.BUS || 'nats://localhost:4222');
  const ready=new Set(), done=new Map(), hits=[];
  let tick=-1, active=false;
  bus.subscribe('exp.ready.*',(m)=> { if(m && (m.shard===0||m.shard===1)) ready.add(m.shard); });
  bus.subscribe('exp.done.*',(m)=> {if(m&&m.tick===tick) done.set(m.shard,m);});
  bus.subscribe('exp.hit',(m)=> {if(m && m.tick===tick) hits.push(m);});
  console.log('Waiting for both workers on NATS (launch worker.js 0 and worker.js 1).');
  const sleep = ms=>new Promise(r=>setTimeout(r,ms));
  while (ready.size<2) await sleep(50);
  console.log('Both shards ready; running 120 synchronized ticks.');
  for(tick=0;tick<120;tick++) {
    done.clear(); hits.length=0;
    // The workers run the calculation in parallel, one authoritative owner per entity.
    bus.publish('exp.tick',{tick});
    const deadline=Date.now()+1500;
    while(done.size<2 && Date.now()<deadline) await sleep(1);
    if(done.size<2) throw Error('Missed ACK at tick '+tick+'; stop rather than corrupt state');
    for(const hit of hits) bus.publish('exp.apply.'+(hit.target%2),hit);
    if(tick%30===0) console.log('tick',tick,'A hp',done.get(0).hp,'B hp',done.get(1).hp,'cross-shard hits',hits.length);
  }
  console.log('PASS: 120 two-worker ticks completed, zero missing ACKs');
  await bus.close();
})().catch(e=>{ console.error(e); process.exitCode=1; });
