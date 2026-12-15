// EXPERIMENT ONLY: isolated battle shards. No cross-shard projectiles or damage.
'use strict';
const { connectBus } = require('../shared/bus-nats.js');
const AMC=require('../shared/constants.js');
const { Sim } = require('./sim.js');
const shard = Number(process.env.SHARD_ID || 0);
const count = Number(process.env.SHARD_SHIPS || 500);
const run = process.env.SHARD_RUN;
const seed = Number(process.env.SHARD_SEED || 4242) + shard;
if (!run || !Number.isInteger(count) || count < 20 || count > 2000 || count % 2) throw Error('SHARD_RUN required; SHARD_SHIPS even, 20..2000');
(async () => {
  const bus = await connectBus(process.env.BUS || AMC.BUS_URL);
  const sim = new Sim(seed, { hazardCount: 0 }, null, { mode: 'stress', count: count / 2 });
  sim.human = [true, true]; // No AI decision maker; gunnery, steering, missiles, collisions still execute.
  sim.profile = true; sim.prof = {};
  const base = `shardbench.${run}`;
  let busy = false;
  let completed = -1;
  bus.subscribe(`${base}.tick.${shard}`, message => {
    if (!message || !Number.isInteger(message.tick)) return;
    if (message.tick <= completed) return;
    if (busy || message.tick !== completed + 1) {
      bus.publish(`${base}.fault`, { shard, tick: message.tick, completed, reason: busy ? 'overlap' : 'out-of-order' });
      return;
    }
    busy = true;
    const start = process.hrtime.bigint();
    sim.step();
    const stepMs = Number(process.hrtime.bigint() - start) / 1e6;
    completed = message.tick;
    busy = false;
    const phase = sim.prof;
    sim.prof = {};
    bus.publish(`${base}.ack`, {
      shard, tick: completed, stepMs: +stepMs.toFixed(4),
      thinkMs: +(phase.think || 0).toFixed(4), gridMs: +(phase.grid || 0).toFixed(4),
      missileMs: +(phase.missiles || 0).toFixed(4), projectileMs: +(phase.projectiles || 0).toFixed(4),
      alive: sim.units.filter(u => u.state === 'alive').length,
      projectileCount: sim.poolStats ? sim.poolStats.active : null,
    });
  });
  bus.subscribe(`${base}.stop`, async () => { await bus.close(); process.exit(0); });
  bus.subscribe(`${base}.hello`, () => bus.publish(`${base}.ready`, { shard, count: sim.units.length }));
  bus.publish(`${base}.ready`, { shard, count: sim.units.length });
  console.log(`Shard ${shard} ready: ${sim.units.length} authoritative isolated ships`);
})().catch(e => { console.error(e); process.exit(1); });
