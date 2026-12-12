// Build 82 [OURS - gap-fill]. HB 10.3 and 10.4 #7. Observe the harness, never change worker code.
'use strict';
const { performance } = require('node:perf_hooks');
const { streamDefs, kvDefs } = require('../spine/streams.js');
const { TICK_SUBJECT, ackSubject } = require('../spine/conductor.js');
const { HANDOFF_SUBJECT, SLICE_SUBJECT } = require('../harness/virtual-worker.js');

// Same percentile convention as virtual-worker.metrics(). An empty series has no timing.
function summary(values, tail) {
  const sorted = values.slice().sort((a, b) => a - b);
  const at = q => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] ?? null;
  return { count: sorted.length, p50: at(0.5), p99: at(tail), max: at(1) };
}

function evaluateTicks({ firstTick, lastTick, ids, ticks, acks, pickups, view, budgetMs, overrunShare, tail }) {
  const errors = [], violations = [], samples = [], moving = new Set(), loads = [];
  const handoffBudgetMs = budgetMs * (1 + overrunShare);
  if (!(Number.isSafeInteger(firstTick) && firstTick >= 0 && Number.isSafeInteger(lastTick) && lastTick >= firstTick))
    throw new Error('Invalid tick interval');
  if (!(Number.isFinite(handoffBudgetMs) && budgetMs > 0 && overrunShare >= 0 && tail > 0 && tail <= 1))
    throw new Error('Invalid timing settings');
  const inRange = n => n >= firstTick && n <= lastTick;
  const valid = ms => Number.isFinite(ms) && ms >= 0;
  const seen = new Map();
  for (const { worker, tick, ms } of acks) {
    if (!inRange(tick)) continue;
    const key = worker + '/' + tick;
    if (seen.has(key) || !valid(ms)) errors.push('Duplicate or invalid ack ' + key);
    else seen.set(key, ms);
  }
  for (const { worker, tick, slot, ms } of pickups) {
    if (!inRange(tick)) continue;
    if (!seen.has(worker + '/' + tick) || !valid(ms)) errors.push('Unverified pickup ' + worker + '/' + tick);
    else { moving.add(tick); loads.push({ worker, tick, slot, ms }); }
  }
  for (let tick = firstTick; tick <= lastTick; tick++) {
    const version = ticks.get(tick);
    if (!version || !view.record(version)) { errors.push('Missing tick or map ' + tick); continue; }
    let count = 0;
    for (const worker of ids) {
      const key = worker + '/' + tick;
      if (!seen.has(key)) {
        if (view.expectedToAck(version, worker)) errors.push('Missing ack ' + key);
        continue;
      }
      count++;
      const ms = seen.get(key), handoff = moving.has(tick);
      samples.push({ worker, tick, ms, handoff });
      if (handoff && ms > handoffBudgetMs) violations.push({ worker, tick, ms, limit: handoffBudgetMs });
    }
    if (!count) errors.push('No worker ack at tick ' + tick);
  }
  // Classify the whole boundary, including the outgoing owner. Pickup timings overlap
  // across slots, so keep them separately and never add them to the full ack time.
  const split = rows => ({
    all: summary(rows.map(r => r.ms), tail),
    normal: summary(rows.filter(r => !r.handoff).map(r => r.ms), tail),
    handoff: summary(rows.filter(r => r.handoff).map(r => r.ms), tail)
  });
  const overall = split(samples);
  if (!overall.normal.count || !overall.handoff.count) errors.push('Need both normal and hand-off ticks');
  const workers = Object.fromEntries(ids.map(id => [id, split(samples.filter(r => r.worker === id))]));
  for (const [worker, timing] of Object.entries(workers)) {
    if (timing.all.p99 > budgetMs) violations.push({ worker, p99: timing.all.p99, limit: budgetMs });
  }
  const check7 = { id: '7', name: 'Tick time stays under budget', na: false,
    threshold: { p99Ms: budgetMs, maxHandoffMs: handoffBudgetMs },
    observed: { pooledP99Ms: overall.all.p99, maxHandoffMs: overall.handoff.max },
    evidenceProblem: errors.join(', ') || null, violations: violations.length, list: violations,
    pass: !errors.length && !violations.length };
  return { check7, timingMs: { firstTick, lastTick, tail, overall, workers, loads } };
}

// Leader sequence deltas survive retention, KV overwrites and consumer acks.
// Lag is an end snapshot, not an inferred peak. No consumer/replica means no
// corresponding lag reading (e.g. direct recovery reads on a one-node server).
async function observeStreams(bus) {
  const settings = { get: bus.setting }, manager = await bus.nc.jetstreamManager();
  const names = [
    ...streamDefs(settings).filter(d => d.purpose !== 'hotLog').map(d => [d.name, bus.streamName(d.name)]),
    ...kvDefs(settings).map(d => [d.bucket, 'KV_' + bus.streamName(d.bucket)])
  ];
  async function read(name) {
    const info = await manager.streams.info(name);
    const seq = info.state.last_seq;
    if (!Number.isSafeInteger(seq) || seq < 0) throw new Error('Bad leader sequence ' + name);
    return { seq, at: performance.now(), info };
  }
  const initial = await Promise.all(names.map(([, name]) => read(name)));
  return async () => Object.fromEntries(await Promise.all(names.map(async ([label, name], index) => {
    const start = initial[index], end = await read(name);
    const writes = end.seq - start.seq, elapsedMs = end.at - start.at;
    if (writes < 0 || elapsedMs <= 0) throw new Error('Invalid stream window ' + label);
    const consumers = manager.consumers.list(name);
    const lag = [];
    for (;;) {
      const page = await consumers.next();
      if (!page.length) break;
      for (const c of page) {
        const pending = c.num_pending + c.num_ack_pending;
        if (!Number.isSafeInteger(pending) || pending < 0) throw new Error('Bad consumer lag ' + label);
        lag.push(pending);
      }
    }
    const replicas = end.info.cluster?.replicas || [];
    return [label, { writes, elapsedMs, writesPerSecond: writes * bus.setting('test.rateWindowMs') / elapsedMs,
      consumers: lag.length, maxConsumerLagMessages: lag.length ? Math.max(...lag) : null,
      replicaLagMessages: replicas.length ? replicas.map(r => r.lag ?? null) : null }];
  })));
}

async function startMetrics(world, players, overrunShare = 0) {
  const bus = world.buses.admin, ticks = new Map(), acks = [], pickups = [];
  const streams = await observeStreams(bus), batches = [];
  const stops = [
    bus.subscribe(TICK_SUBJECT, ({ body }) => ticks.set(body.tick, ticks.has(body.tick) ? null : body.mapVersion)),
    bus.subscribe(SLICE_SUBJECT + '.>', ({ body: { tick, mapVersion, claims } }) => {
      if (claims.length) batches.push({ tick, mapVersion, claims });
    }),
    bus.subscribe(HANDOFF_SUBJECT, ({ body }) => pickups.push(body)),
    ...world.ids.map(worker => bus.subscribe(ackSubject('workers', worker), env => {
      acks.push({ worker, tick: env.tick, ms: env.body?.ms });
    }))
  ];
  const stop = () => { while (stops.length) stops.pop()(); };
  await bus.nc.flush();
  async function finish({ firstTick, lastTick, copies }) {
    try { await bus.nc.flush(); } finally { stop(); }
    const ticksReport = evaluateTicks({ firstTick, lastTick, ids: world.ids, ticks, acks, pickups,
      view: world.auditor.view, budgetMs: world.get('tick.ms'), overrunShare, tail: world.get('test.tickPctTail') });
    const workers = Object.fromEntries(Array.from(world.workers, ([id, worker]) => {
      const { inputsApplied, packetsApplied, oneoffsApplied, claimsApplied } = worker.metrics();
      return [id, { inputsApplied, packetsApplied, oneoffsApplied, claimsApplied }];
    }));
    // Raw slice claims, not a count of validated hits or fired shots.
    const claims = { total: 0, crossSlot: 0, crossShard: 0, unknownShard: 0 };
    for (const batch of batches) {
      if (batch.tick < firstTick || batch.tick > lastTick) continue;
      for (const c of batch.claims) {
        claims.total++;
        if (c.from !== c.slot) claims.crossSlot++;
        const from = world.auditor.view.shardOf(batch.mapVersion, c.from);
        const to = world.auditor.view.shardOf(batch.mapVersion, c.slot);
        if (!Number.isInteger(from) || !Number.isInteger(to)) claims.unknownShard++;
        else if (from !== to) claims.crossShard++;
      }
    }
    return { ...ticksReport, claims, streams: await streams(), ingest: { players, ...copies, workers,
      visibility: { egress: world.egress.stats() } } };
  }
  return { finish, stop };
}

module.exports = { startMetrics, evaluateTicks, observeStreams };
