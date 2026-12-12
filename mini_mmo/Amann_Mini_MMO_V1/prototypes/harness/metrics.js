// AMANN ASSAULT - builds 82 and 83: HB 10.3 / 10.4 check 7. Test-only instrumentation [OURS - gap-fill].
// No traffic generation, tick gating, or changes to the spine. All times use the same process's monotonic clock.
// A worker's ack includes the entire tick through recovery storage. The apply observer timestamps the slot before
// calculate. The slice supplies independent evidence of the ids reported applied (a level may persist many ticks).
'use strict';
const { ACK_BASE, TICK_SUBJECT, roleToken } = require('../spine/conductor.js');
const { streamDefs, kvDefs, PURPOSES } = require('../spine/streams.js');
const HANDOFF_SUBJECT = 'harness.handoff', SLICE_SUBJECT = 'combat.slice';
const PERCENT = Number('100'); // percent

function createMetrics({ get, count, underreportMs }) {
  const starts = new Map(), rejectReasons = new Map(), writeAcks = new Map();
  const recoveryTimes = [];
  function writeTime(name, duration) {
    if (!writeAcks.has(name)) writeAcks.set(name, []);
    writeAcks.get(name).push(duration);
  }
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
  // Only worker-bound commands have a worker application. Keep successful writes to time superseded levels.
  // Thread diagnostics use the same monotonic process clock. No game message
  // goes through the diagnostic channel.
  function validation(input) {
    const key = oneoffs.has(input.kind) ? 'oo.' + input.player + '.' + input.clientSeq : input.ship + '/' + input.clientSeq;
    const write = dispatched.get(key);
    dispatched.delete(key);
    // A stale level may lose the compare-and-set race or find a newer version on its first read.
    // The post-route hook marks when the validator actually observed that supersession.
    return write || { staleAt: now() };
  }
  function validatorCopy(source, placement) {
    copies.set(source, { messages: copies.get(source)?.messages ?? 0, placement });
  }
  function verdict({ env, input, rejected, source, messages, at, storedAt, staleAt }) {
    // A busy new consumer may publish a verdict before the parent sees its ready signal.
    if (!copies.has(source)) validatorCopy(source);
    copies.get(source).messages = messages;
    if (decisions.has(env.id)) return;
    decisions.add(env.id);
    if (rejected) {
      account(input.player).rejected++;
      rejectReasons.set(rejected.reason, (rejectReasons.get(rejected.reason) || 0) + 1);
      return;
    }
    account(input.player).accepted++;
    if (input.ship === undefined) return;
    const key = oneoffs.has(input.kind) ? 'oo.' + input.player + '.' + input.clientSeq : input.ship + '/' + input.clientSeq;
    const level = !oneoffs.has(input.kind);
    accepted.set(key, { raw: env.id, at, storedAt, staleAt, level, ship: input.ship, seq: input.clientSeq });
    if (storedAt !== undefined) writeTime(level ? get('inputs.bucket') : PURPOSES.oneOffs.name, storedAt - at);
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

  // [OURS - gap-fill] Tail delay from producer to successful JetStream write acknowledgement.
  // Distinguish this round trip from replica lag. Failed compare-and-set attempts never count as writes.
  async function timed(write, done) {
    const at = now(), result = await write();
    done(at, now());
    return result;
  }
  function mapWrites(bus) {
    const out = Object.create(bus);
    out.kv = async (name, opts) => {
      const kv = await bus.kv(name, opts);
      if (name !== get('shardmap.bucket')) return kv;
      const monitor = Object.create(kv);
      for (const op of ['put', 'create', 'update']) monitor[op] = (...args) =>
        timed(() => kv[op](...args), (at, end) => writeTime(name, end - at));
      return monitor;
    };
    return out;
  }

  // Count application messages (core subscriptions, pull deliveries, KV watch events, gateway client inputs).
  // JetStream admin responses and publish receipts are not game ingest. Keep the original fault injector in path.
  function wrap(bus, source) {
    if (source === 'harness#admin' || source.startsWith('coordinator#')) return mapWrites(bus);
    if (source.startsWith('admission#')) {
      const out = Object.create(bus);
      out.publishDurable = (subject, ...args) => subject.startsWith(PURPOSES.changes.base + '.') ?
        timed(() => bus.publishDurable(subject, ...args), (at, end) => writeTime(PURPOSES.changes.name, end - at)) :
        bus.publishDurable(subject, ...args);
      return out;
    }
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
          const id = key.slice(key.indexOf('.') + 1) + '/' + rec.seq;
          return timed(() => kv[op](key, rec, rev), (at, storedAt) => dispatched.set(id, { at, storedAt }));
        };
      }
      return copyKv;
    };
    if (source.startsWith('validator#')) w.publishDurable = (subject, env, opts) => {
      if (env.id.startsWith('oo.')) return timed(() => bus.publishDurable(subject, env, opts),
        (at, storedAt) => dispatched.set(env.id, { at, storedAt }));
      return bus.publishDurable(subject, env, opts);
    };
    if (source.startsWith('gateway#')) w.publishDurable = (subject, env, opts) => {
      // Gateway ingress synchronously builds the envelope and calls here before its first await (before any fault delay).
      if (subject.split('.')[0] !== PURPOSES.rawInputs.base) return bus.publishDurable(subject, env, opts);
      copy.messages++; received.set(env.id, now());
      return timed(() => bus.publishDurable(subject, env, opts), (at, end) => writeTime(PURPOSES.rawInputs.name, end - at));
    };
    if (source.startsWith('worker#')) {
      w.publishDurable = (subject, ...args) => subject.startsWith(PURPOSES.recovery.base + '.') ?
        timed(() => bus.publishDurable(subject, ...args), (at, end) => recoveryTimes.push(end - at)) :
        bus.publishDurable(subject, ...args);
      w.publish = (subject, env) => {
        if (subject.startsWith(SLICE_SUBJECT + '.')) env.body.ingest = copy.messages;
        if (subject.startsWith(ackPrefix)) {
          // [OURS - gap-fill] Piggyback completed recovery round trips on the next available worker ack.
          env.body.recoveryTimes = recoveryTimes.splice(0);
          if (underreportMs) env.body.ms = 0; // A5 break hook. The auditor's clock is untouched.
        }
        return bus.publish(subject, env);
      };
    }
    return w;
  }

  // Sequence deltas count writes even as retention removes old records. Lag is the worst JetStream replica lag
  // in messages (zero on a standalone leader). Also sample the shared validator consumer's pending + unacked work.
  async function sample() {
    await Promise.all(Object.entries(streams).map(async ([name, stream]) => {
      const info = await manager.streams.info(stream.physical);
      const at = now(), seq = info.state.last_seq;
      const replicas = info.cluster?.replicas || [];
      const lag = Math.max(0, ...replicas.map(r => r.lag || 0));
      stream.replicas = replicas.length;
      // Age of the oldest record still behind the leader. A single server has no replica backlog.
      // If retention already evicted it, report unknown instead of inferring a delay from throughput.
      if (lag) {
        try {
          const oldest = await manager.streams.getMessage(stream.physical, { seq: seq - lag + 1 });
          stream.maxLagMs = Math.max(stream.maxLagMs, Date.now() - oldest.time.getTime());
        } catch (e) { stream.lagError = e.message; }
      }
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
    const add = (name, physical) => { streams[name] = { physical, samples: 0, maxLag: 0, maxLagMs: 0, peakWritesPerSecond: 0 }; };
    for (const def of streamDefs({ get })) if (def.purpose !== 'hotLog') add(def.name, bus.streamName(def.name));
    for (const def of kvDefs({ get })) add(def.bucket, 'KV_' + bus.streamName(def.bucket));
    await sample();
    started = now();
    // [OURS - gap-fill] Time stamps originate in the worker's APPLY phase.
    // The observer independently reads what reached the bus, including acks.
    const stops = [
      bus.subscribe(ackPrefix + '*', (env, subject) => {
        const arrived = now(), start = starts.get(env.tick);
        frames.push({ worker: subject.slice(ackPrefix.length), tick: env.tick, ms: env.body.ms,
          elapsed: start === undefined ? null : arrived - start });
        for (const ms of env.body.recoveryTimes || []) writeTime(PURPOSES.recovery.name, ms);
      }),
      bus.subscribe(HANDOFF_SUBJECT, env => moves.set(env.body.worker + '/' + env.tick, env.body)),
      bus.subscribe(SLICE_SUBJECT + '.*', env => {
        copies.set(env.source, { messages: env.body.ingest });
        slice(env.body);
      })
    ];
    unsubscribe = () => stops.forEach(stop => stop());
    stops.push(bus.subscribe(TICK_SUBJECT, env => {
      if (!starts.has(env.tick)) starts.set(env.tick, now());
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
    inputs.rejectShare = inputs.sent ? inputs.rejected / inputs.sent : 0;
    inputs.topRejectReasons = Object.fromEntries([...rejectReasons].sort((a, b) => b[1] - a[1]).slice(0, get('test.rejectReasons')));
    if (inputs.rejectShare > get('test.maxRejectShare')) fail(inputs.rejected + ' rejected inputs of ' + inputs.sent +
      ', share ' + inputs.rejectShare + ' > ' + get('test.maxRejectShare') + ', top reasons ' + JSON.stringify(inputs.topRejectReasons));
    const gateway = [], validator = [], total = [];
    // [OURS - gap-fill] Audit every accepted worker command. Joins have no worker input stage.
    // A newer committed level replaces an unapplied one at its write receipt. Process sequence numbers
    // backwards per ship, independent of which validator copy's diagnostic message arrived first.
    inputs.workerCommands = accepted.size;
    inputs.superseded = 0;
    inputs.traceShare = (count ?? counts.size) < get('test.traceAllBelowPlayers') ? 1 : get('test.inputTraceShare');
    let eligible = 0;
    for (const [id, entry] of observed) {
      if (!accepted.has(id) || !received.has(accepted.get(id).raw)) {
        inputs.unvalidated++; fail('input ' + id + ' applied without a gateway and validator record', entry);
      }
    }
    const nextWrite = new Map();
    for (const [id, d] of [...accepted].sort((a, b) => b[1].seq - a[1].seq)) {
      const arrival = received.get(d.raw), application = applications.get(id);
      const newer = nextWrite.get(d.ship);
      if (d.level && d.storedAt !== undefined) nextWrite.set(d.ship, d.storedAt);
      let end = application?.at;
      if (!observed.has(id) && d.level && newer !== undefined) {
        end = d.staleAt ?? newer;
        inputs.superseded++;
      }
      const dispatch = d.at ?? d.staleAt;
      if (!Number.isFinite(arrival) || !Number.isFinite(dispatch) || !Number.isFinite(end) || end < dispatch || dispatch < arrival) {
        fail('missing or out-of-order input trace for ' + id, application);
        continue;
      }
      if (total.length >= ++eligible * inputs.traceShare) continue;
      gateway.push(dispatch - arrival); validator.push(end - dispatch); total.push(end - arrival);
    }
    const inputMs = { gatewayToValidator: summary(gateway), validatorToWorker: summary(validator), endToEnd: summary(total) };
    const limits = { workerP99Ms: get('tick.ms'), handoffMaxMs: get('tick.ms') * (1 + get('test.handoffOverrunPct') / PERCENT),
      inputPathP99Ms: get('test.inputPathP99Ms'), maxRejectShare: get('test.maxRejectShare'), streamLagLimitMs: get('test.streamLagLimitMs') };
    for (const worker of Object.keys(placement)) {
      if (!frames.some(x => x.worker === worker)) fail('no worker ack from ' + worker);
    }
    function checkTimes(rows, clock) {
      const valid = rows.filter(x => {
        if (Number.isFinite(x.ms) && x.ms >= 0) return true;
        fail(clock + ': missing or invalid timing for worker ' + x.worker + ' tick ' + x.tick, x);
        return false;
      });
      const result = { ...timings(valid), byWorker: {} };
      for (const worker of new Set(valid.map(x => x.worker))) {
        const work = valid.filter(x => x.worker === worker), times = timings(work);
        result.byWorker[worker] = times;
        if (times.all.p99 > limits.workerP99Ms) {
          const worst = work.reduce((a, b) => a.ms >= b.ms ? a : b);
          fail(clock + ': worker ' + worker + ' tick ' + worst.tick + ' took ' + worst.ms + ' ms; p99 ' + times.all.p99 + ' ms > ' + limits.workerP99Ms + ' ms', worst);
        }
      }
      for (const move of moves.values()) {
        const row = valid.find(x => x.tick === move.tick && x.worker === move.worker);
        if (!row) fail(clock + ': no ack from worker ' + move.worker + ' at hand-off tick ' + move.tick, move);
        else if (row.ms > limits.handoffMaxMs) fail(clock + ': worker ' + row.worker + ' tick ' + row.tick + ' hand-off ' + row.ms + ' ms > ' + limits.handoffMaxMs + ' ms', row);
      }
      result.worstP99 = Math.max(0, ...Object.values(result.byWorker).map(w => w.all.p99));
      return result;
    }
    const workerMs = { ...checkTimes(frames, 'worker report'), placement };
    const auditorMs = checkTimes(frames.map(x => ({ ...x, ms: x.elapsed })), 'auditor clock');
    if (!workerMs.normal.count) fail('no normal worker ticks measured');
    if (!moves.size) fail('no hand-off tick measured');
    if (!total.length) fail('no input trace reached a worker');
    if (inputMs.endToEnd.p99 > limits.inputPathP99Ms) fail('input path p99 ' + inputMs.endToEnd.p99 + ' ms > ' + limits.inputPathP99Ms + ' ms');
    const threshold = 'per-worker p99 <= ' + limits.workerP99Ms + ' ms, hand-off max <= ' + limits.handoffMaxMs + ' ms, sent = accepted + rejected, input p99 <= ' + limits.inputPathP99Ms + ' ms';
    const observedText = 'worker report p99 ' + workerMs.worstP99 + ' ms, hand-off max ' + workerMs.handoff.max +
      ' ms, auditor clock p99 ' + auditorMs.worstP99 + ' ms, hand-off max ' + auditorMs.handoff.max + ' ms, ' + inputs.sent + ' sent, ' + inputs.accepted + ' accepted, ' + inputs.rejected + ' rejected, input p99 ' + inputMs.endToEnd.p99 + ' ms';
    const check = { id: '7', name: 'Tick and input budgets', threshold, observed: observedText, violations, list, evidenceProblem: null, na: false, pass: !violations };
    await sampling;
    if (sampleError) throw sampleError;
    await sample();
    const measurements = {};
    for (const [name, s] of Object.entries(streams)) {
      const { physical, startAt, lastAt, startSeq, lastSeq, ...stats } = s;
      const writes = lastSeq - startSeq;
      if (stats.lagError) stats.maxLagMs = null;
      measurements[name] = { ...stats, writes, writesPerSecond: rate(writes, lastAt - startAt),
        writeAckMs: summary(writeAcks.get(name) || []),
        needsPartitions: stats.maxLagMs === null ? null : stats.maxLagMs > limits.streamLagLimitMs };
    }
    return { check, metrics: { workerMs, auditorMs, inputMs, inputs, limits, streams: measurements, ingest } };
  }
  return { start, wrap, sent, validatorCopy, validation, verdict, place, finish,
    messages: source => copies.get(source).messages };
}

module.exports = { createMetrics };
