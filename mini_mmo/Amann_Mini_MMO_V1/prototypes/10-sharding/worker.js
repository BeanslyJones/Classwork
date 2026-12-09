// Experimental NATS combat shard. NOT yet connected to live Amann Assault Sim.
// Each worker owns half the entities, calculates movement and hit claims, and
// applies only authoritative intents addressed to its own entities next tick.
'use strict';
const { connectBus } = require('../shared/bus-nats.js');
const shard = Number(process.argv[2]);
if (shard !== 0 && shard !== 1) throw Error('Usage: node worker.js 0|1');
(async () => {
  const bus = await connectBus(process.env.BUS || 'nats://localhost:4222');
  const entities = Array.from({length:500}, (_,i) => ({id:i*2+shard, x:shard===0?-100:100, y:i-250, hp:100}));
  let pending = [], tick = -1;
  bus.subscribe('exp.tick', m => {
    if (m.tick !== tick+1) return;
    tick = m.tick;
    // Apply only this worker's previously accepted damage; ignore stale messages.
    for (const hit of pending) if (hit.tick === tick-1) {
      const e = entities[hit.target >> 1];
      if (e && e.id === hit.target) e.hp = Math.max(0,e.hp-hit.damage);
    }
    pending = [];
    for (const e of entities) if (e.hp > 0) e.x += (shard ? -.02 : .02);
    // Deterministic proof of cross-shard damage, one hit every 30 ticks.
    if (tick % 30 === 0) bus.publish('exp.hit', { tick, source:shard, target:1-shard, damage:1 });
    bus.publish('exp.done.'+shard, {tick, shard, alive:entities.filter(e=>e.hp>0).length, hp:entities[0].hp});
  });
  bus.subscribe('exp.apply.'+shard, m => { if (m.tick===tick) pending.push(m); });
  bus.publish('exp.ready.'+shard, {shard});
  setInterval(() => bus.publish('exp.ready.'+shard, {shard}), 1000).unref();
  console.log('Combat proof worker',shard,'ready. 500 owned entities.');
})().catch(e => { console.error(e); process.exitCode=1; });
