// AMANN ASSAULT - build 82: HB 10.3 / 10.4 check 7. Test-only instrumentation [OURS - gap-fill].
// No traffic generation, tick gating, or changes to the spine. All times use the same process's monotonic clock.
// A worker's ack includes the entire tick through recovery storage. The apply observer timestamps the slot before
// calculate. The slice supplies independent evidence of the ids reported applied (a level may persist many ticks).
'use strict';
const { ACK_BASE, TICK_SUBJECT, roleToken } = require('../spine/conductor.js');
const { streamDefs, kvDefs, PURPOSES } = require('../spine/streams.js');
const { HANDOFF_SUBJECT, SLICE_SUBJECT, readSlices } = require('./virtual-worker.js');

function createMetrics({ get }) {
  const frames = [], moves = new Map(), copies = new Map(), streams = {};
  const received = new Map(), dispatched = new Map(), decisions = new Set(), accepted = new Map(), applications = new Map(), observed = new Map();
  const counts = new Map(), oneoffs = new Set(get('validator.kinds.oneoff').split(',').map(k => k.trim()));
  const rate = (n, ms) => n * get('test.rateWindowMs') / ms;
  const ackPrefix = ACK_BASE + '.' + roleToken('workers') + '.';
  const now = () => performance.now();
  let manager, started, unsubscribe, sampling = Promise.resolve(), sampleError;
  const account = player => {
    const id = String(player);
    if (!counts.has(id)) counts.set(id, { sent: 0, accepted: 0, rejected: 0 });
    return counts.get(id);
  };
  const sent = player => { account(player).sent++; };

  // Validator afterDownstream: exactly one completed decision per raw id, including service actions (joins).
  // Only worker-bound commands have a worker application. A superseded level is accepted but has no apply time.
  // Thread diagnostics use the same monotonic process clock. No game message
  // goes through the diagnostic channel.
  function dispatch(input) {
    const key = oneoffs.has(input.kind) ? 'oo.' + input.player + '.' + input.clientSeq : input.ship + '/' + input.clientSeq;
    const at = dispatched.get(key);
    dispatched.delete(key);
    return at;
  }
  function validatorCopy(source, placement) {
    copies.set(source, { messages: copies.get(source)?.messages ?? 0, placement });
  }
  function verdict({ env, input, rejected, source, messages, at }) {
    // A busy new consumer may publish a verdict before the parent sees its ready signal.
    if (!copies.has(source)) validatorCopy(source);
    copies.get(source).messages = messages;
    if (decisions.has(env.id)) return;
    decisions.add(env.id);
    if (rejected) { account(input.player).rejected++; return; }
    account(input.player).accepted++;
    if (input.ship === undefined) return;
    const key = oneoffs.has(input.kind) ? 'oo.' + input.player + '.' + input.clientSeq : input.ship + '/' + input.clientSeq;
    accepted.set(key, { raw: env.id, at });
  }

  function record(map, key, at, tick, worker) {
    if (!map.has(key)) map.set(key, { at, tick, worker });
  }
  const placement = {};
  function place(id, info) { placement[id] = info; }
  function applied(audit, tick, worker) {
    const at = audit.appliedAt;
    for (const id of audit.oneoffs) record(applications, id, at, tick, worker);
    for (const [ship, seq] of Object.entries(audit.inputs)) record(applications, ship + '/' + seq, at, tick, worker);
  }
  function slice(body) {
    for (const [slot, state] of Object.entries(body.slots)) {
      applied(body.audit.slots[slot], body.tick, body.worker);
      for (const id of body.audit.slots[slot].oneoffs) record(observed, id, null, body.tick, body.worker);
      for (const ship of state.ships) if (ship.seq) record(observed, ship.id + '/' + ship.seq, null, body.tick, body.worker);
    }
  }

  // Count application messages (core subscriptions, pull deliveries, KV watch events, gateway client inputs).
  // JetStream admin responses and publish receipts are not game ingest. Keep the original fault injector in path.
  function wrap(bus, source) {
    if (!/^(gateway|validator|worker)#/.test(source)) return bus;
    const copy = { messages: 0 }, w = Object.create(bus);
    copies.set(source, copy);
    const count = handler => (...args) => { copy.messages++; return handler(...args); };
    w.subscribe = (subject, handler, opts) => bus.subscribe(subject, count(handler), opts);
    w.consumer = async (stream, opts) => {
      const c = await bus.consumer(stream, opts);
      return { ...c, consume: (handler, options) => c.consume(count(handler), options) };
    };
    w.kv = async (name, opts) => {
      const kv = await bus.kv(name, opts);
      const copyKv = { ...kv, watch: (filter, cb) => kv.watch(filter, count(cb)) };
      // Validator accepts by dispatching the downstream write. Record the attempt time but count it
      // only after success in verdict(). A worker may see the write before the publisher gets its ack.
      if (source.startsWith('validator#') && name === get('inputs.bucket')) {
        for (const op of ['create', 'update']) copyKv[op] = (key, rec, rev) => {
          dispatched.set(key.slice(key.indexOf('.') + 1) + '/' + rec.seq, now());
          return kv[op](key, rec, rev);
        };
      }
      return copyKv;
    };
    if (source.startsWith('validator#')) w.publishDurable = (subject, env, opts) => {
      if (env.id.startsWith('oo.')) dispatched.set(env.id, now());
      return bus.publishDurable(subject, env, opts);
    };
    if (source.startsWith('gateway#')) w.publishDurable = (subject, env, opts) => {
      // Gateway ingress synchronously builds the envelope and calls here before its first await (before any fault delay).
      if (subject.split('.')[0] === PURPOSES.rawInputs.base) { copy.messages++; received.set(env.id, now()); }
      return bus.publishDurable(subject, env, opts);
    };
    if (source.startsWith('worker#')) w.publish = (subject, env) => {
      if (subject.startsWith(SLICE_SUBJECT + '.')) env.body.ingest = copy.messages;
      if (subject.startsWith('combat.state.shard.')) env.body.items[0].meta.ingest = copy.messages;
      return bus.publish(subject, env);
    };
    return w;
  }

  // Sequence deltas count writes even as retention removes old records. Lag is the worst JetStream replica lag
  // in messages (zero on a standalone leader). Also sample the shared validator consumer's pending + unacked work.
  async function sample() {
    await Promise.all(Object.entries(streams).map(async ([name, stream]) => {
      const info = await manager.streams.info(stream.physical);
      const at = now(), seq = info.state.last_seq;
      const lag = Math.max(0, ...(info.cluster?.replicas || []).map(r => r.lag || 0));
      if (!stream.samples) { stream.startAt = at; stream.startSeq = seq; }
      else stream.peakWritesPerSecond = Math.max(stream.peakWritesPerSecond, rate(seq - stream.lastSeq, at - stream.lastAt));
      stream.samples++; stream.lastAt = at; stream.lastSeq = seq;
      stream.lag = lag; stream.maxLag = Math.max(stream.maxLag, lag);
      if (name === PURPOSES.rawInputs.name && stream.samples > 1) {
        const c = await manager.consumers.info(stream.physical, get('validator.durable'));
        stream.pending = c.num_pending + c.num_ack_pending;
        stream.maxPending = Math.max(stream.maxPending || 0, stream.pending);
      }
    }));
  }
  async function start(bus) {
    manager = await bus.nc.jetstreamManager();
    const add = (name, physical) => { streams[name] = { physical, samples: 0, maxLag: 0, peakWritesPerSecond: 0 }; };
    for (const def of streamDefs({ get })) if (def.purpose !== 'hotLog') add(def.name, bus.streamName(def.name));
    for (const def of kvDefs({ get })) add(def.bucket, 'KV_' + bus.streamName(def.bucket));
    await sample();
    started = now();
    // [OURS - gap-fill] Time stamps originate in the worker's APPLY phase.
    // The observer independently reads what reached the bus, including acks.
    const stops = [
      bus.subscribe(ackPrefix + '*', (env, subject) => {
        frames.push({ worker: subject.slice(ackPrefix.length), tick: env.tick, ms: env.body.ms });
      }),
      bus.subscribe(HANDOFF_SUBJECT, env => moves.set(env.body.worker + '/' + env.tick, env.body)),
      readSlices(bus, env => {
        copies.set(env.source, { messages: env.body.ingest });
        slice(env.body);
      }, ['state'])
    ];
    unsubscribe = () => stops.forEach(stop => stop());
    stops.push(bus.subscribe(TICK_SUBJECT, env => {
      if (env.tick % get('test.streamSampleTicks') === 0) sampling = sampling.then(sample).catch(e => { sampleError = e; });
    }));
  }

  function summary(values) {
    const xs = values.sort((a, b) => a - b);
    const pct = fraction => xs.length ? xs[Math.ceil(xs.length * fraction) - 1] : null;
    return { count: xs.length, p50: pct(0.5), p99: pct(get('test.tickPctTail')), max: pct(1) };
  }
  function timings(rows) {
    const normal = [], handoff = [];
    for (const x of rows) (moves.has(x.worker + '/' + x.tick) ? handoff : normal).push(x.ms);
    return { normal: summary(normal), handoff: summary(handoff), all: summary(rows.map(x => x.ms)) };
  }

  async function finish() {
    const elapsed = now() - started;
    // Freeze all observations at the settle boundary. Waiting on stream info must not give
    // delayed validator callbacks another chance to balance a missing decision.
    unsubscribe();
    const ingest = {};
    for (const [source, copy] of copies) ingest[source] = { ...copy, messagesPerSecond: rate(copy.messages, elapsed) };
    const list = [];
    let violations = 0;
    function fail(what, { tick = null, worker = null } = {}) {
      violations++;
      if (list.length < get('test.violationListMax')) list.push({ check: '7', tick, worker, what });
    }
    const inputs = { sent: 0, accepted: 0, rejected: 0, missing: 0, applied: observed.size, unvalidated: 0 };
    for (const [player, row] of counts) {
      inputs.sent += row.sent; inputs.accepted += row.accepted; inputs.rejected += row.rejected;
      const gap = row.sent - row.accepted - row.rejected;
      if (gap < 0) fail('player ' + player + ' has ' + (-gap) + ' excess validator decisions');
      else inputs.missing += gap;
    }
    if (inputs.missing) fail(inputs.missing + ' inputs never accepted');
    const gateway = [], validator = [], total = [];
    // Systematic sample of distinct applied inputs, including one-offs. Start with the first for small static runs.
    let eligible = 0;
    for (const [id, entry] of observed) {
      const decision = accepted.get(id), arrival = decision && received.get(decision.raw);
      if (!decision || arrival === undefined) { inputs.unvalidated++; fail('input ' + id + ' applied without a gateway and validator record', entry); continue; }
      const application = applications.get(id);
      if (!application || decision.at === undefined) { fail('missing dispatch or application timestamp for ' + id, entry); continue; }
      if (total.length >= ++eligible * get('test.inputTraceShare')) continue;
      gateway.push(decision.at - arrival); validator.push(application.at - decision.at); total.push(application.at - arrival);
    }
    const inputMs = { gatewayToValidator: summary(gateway), validatorToWorker: summary(validator), endToEnd: summary(total) };
    const workerMs = { ...timings(frames), byWorker: {}, placement };
    const limits = { workerP99Ms: get('tick.ms'), handoffMaxMs: get('tick.ms') * (1 + get('test.handoffOverrunPct') / get('test.percentScale')), inputPathP99Ms: get('test.inputPathP99Ms') };
    for (const worker of Object.keys(placement)) {
      if (!frames.some(x => x.worker === worker)) fail('no worker ack from ' + worker);
    }
    for (const worker of new Set(frames.map(x => x.worker))) {
      const rows = frames.filter(x => x.worker === worker), times = timings(rows);
      workerMs.byWorker[worker] = times;
      if (times.all.p99 > limits.workerP99Ms) {
        const worst = rows.reduce((a, b) => a.ms >= b.ms ? a : b);
        fail('worker ' + worker + ' tick ' + worst.tick + ' took ' + worst.ms + ' ms; p99 ' + times.all.p99 + ' ms > ' + limits.workerP99Ms + ' ms', worst);
      }
    }
    for (const move of moves.values()) {
      const row = frames.find(x => x.tick === move.tick && x.worker === move.worker);
      if (!row) fail('no ack from worker ' + move.worker + ' at hand-off tick ' + move.tick, move);
      else if (row.ms > limits.handoffMaxMs) fail('worker ' + row.worker + ' tick ' + row.tick + ' hand-off ' + row.ms + ' ms > ' + limits.handoffMaxMs + ' ms', row);
    }
    if (!workerMs.normal.count) fail('no normal worker ticks measured');
    if (!moves.size) fail('no hand-off tick measured');
    if (!total.length) fail('no input trace reached a worker');
    if (inputMs.endToEnd.p99 > limits.inputPathP99Ms) fail('input path p99 ' + inputMs.endToEnd.p99 + ' ms > ' + limits.inputPathP99Ms + ' ms');
    const worstP99 = Math.max(0, ...Object.values(workerMs.byWorker).map(w => w.all.p99));
    const threshold = 'per-worker p99 <= ' + limits.workerP99Ms + ' ms, hand-off max <= ' + limits.handoffMaxMs + ' ms, sent = accepted + rejected, input p99 <= ' + limits.inputPathP99Ms + ' ms';
    const observedText = 'worst worker p99 ' + worstP99 + ' ms, hand-off max ' + workerMs.handoff.max + ' ms, ' + inputs.sent + ' sent, ' + inputs.accepted + ' accepted, ' + inputs.rejected + ' rejected, input p99 ' + inputMs.endToEnd.p99 + ' ms';
    const check = { id: '7', name: 'Tick and input budgets', threshold, observed: observedText, violations, list, evidenceProblem: null, na: false, pass: !violations };
    await sampling;
    if (sampleError) throw sampleError;
    await sample();
    const measurements = {};
    for (const [name, s] of Object.entries(streams)) {
      const { physical, startAt, lastAt, startSeq, lastSeq, ...stats } = s;
      const writes = lastSeq - startSeq;
      measurements[name] = { ...stats, writes, writesPerSecond: rate(writes, lastAt - startAt) };
    }
    return { check, metrics: { workerMs, inputMs, inputs, limits, streams: measurements, ingest } };
  }
  return { start, wrap, sent, validatorCopy, dispatch, verdict, place, finish,
    messages: source => copies.get(source).messages };
}

module.exports = { createMetrics };
