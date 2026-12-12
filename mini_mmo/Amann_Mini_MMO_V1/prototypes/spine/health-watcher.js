// AMANN ASSAULT - build 79 (step 3F), part 2: the WORKER HEALTH WATCHER, its own service.  Fresh code next to the old game; nothing starts it yet.
// Sources: WO 13l.8, 13n.2; HB 6.4, 7.8, 9 (health.*); BO step 3 item 9; scenario walkthrough D7.3. Everything not in MassDrift is [OURS - gap-fill].
//
// WHAT IT IS: a service that LISTENS to the tick and to the workers' acks, keeps a rolling baseline per worker, and says green / yellow / orange / red.
// WHAT IT IS NOT: it never moves a shard (the coordinator places), never publishes or requests anything on the conductor's subjects, and never
//   decides placement. It tells the coordinator a level and the coordinator decides. (The static test in health-watcher.test.js checks the code.)
//
// THE SIGNAL  [OURS - gap-fill: MassDrift gives no health signal; HB 6.4 lists "ack time (median and slow tail) against its own baseline"]
//   Tick time of a worker = the time from the moment the watcher hears the tick start (combat.sync.tick N) to the moment it hears that worker's ack
//   (combat.sync.ack.worker.<id>, tick N). Both are read on the watcher's own clock, so no worker has to report anything and no worker changes.
//   Per worker the watcher keeps the last health.baselineWindowTicks of these. The newest health.windowTicks are the RECENT window; everything older
//   is the BASELINE, minus the samples taken while the worker was already orange or red (so a slowdown neither hides inside its own baseline nor
//   teaches it that slow is normal). A worker has no ratio signal until the baseline has health.minSamples.
//     medianRatio = median(recent) / max(median(baseline), health.minBaselineMs)
//     tailRatio   = percentile(recent, health.tailShare) / max(percentile(baseline, tailShare), minBaselineMs)   (compared after / health.tailFactor)
//   Level from the ratio: at or above health.yellowRatio yellow, health.orangeRatio orange, health.redRatio red. Two more signals, whatever the
//   baseline says: health.lateAckTicks late acks (later than health.lateAckShare of tick.ms, or missed) within health.windowTicks -> at least orange;
//   an ack still missing health.missedBeats ticks later -> red. The worst of the three wins.
//   NOT built (HB 6.4 lists them; each needs data the workers do not publish and workers may not change, CR-10): memory growth, garbage-collection
//   pauses, CPU, backlog, error counts, the trend over minutes. OWNER DECISION: which of these the workers can report on their existing heartbeat.
//
// WHAT IT SAYS (subjects unqualified; the bus adds the spine prefix):
//   health.worker.<id>     { worker, level, medianRatio, tailRatio, medianMs, baselineMs, late, missed, samples, learning, warned, tick, since, gone? }
//                          on every colour change, every health.publishEveryTicks, and once more as `gone` when a worker has not acked for health.forgetTicks.
//   coord.warnings         { workers: [ids], levels, reason, tick }  the coordinator's existing pre-copy subject (coordinator.js reads body.workers and
//                          raises its warm-spare count by spares.perWarning each, up to spares.max). Sent ONCE when a worker first turns orange or red
//                          (the list then has it), and again only when the list changes: a worker back to green for health.clearTicks is withdrawn.
//                          A worker that turns orange while ALL workers are slow is NOT added (all slow is load: add a worker, do not drain, WO 13l.8).
//   coord.hold.workers     { active, stopAt: workers.max, workers, atMax, reason, tick }  "stop adding workers at workers.max" (D7.3). The coordinator
//                          of build 77 does not read it yet (OWNER DECISION: it also adds no workers today, so there is nothing to stop yet).
//   health.degrade         { active, step, maxStep, reason, tick }  a FLAG ONLY: a request for the next degrade step (thinner frames, slower far
//                          updates; each step is a setting of its own elsewhere). Nobody acts on it in this build.
//   The last two go out together when "all slow and ingest-bound" has held health.confirmTicks ticks in a row, the step rises every
//   health.degradeStepTicks up to health.degradeMaxStep, and both end after health.clearTicks ticks without the condition.
//
// ALL SLOW: working workers (not missing acks) that are orange or red, as a share of all working workers, at or above health.allSlowShare (1 = every
//   one), with at least health.allSlowMinWorkers workers.   INGEST-BOUND  [OURS - gap-fill: the docs do not define it]: the queue depth reported on
//   service.health.<health.ingestService>.> (default the validators' queue, the one that feeds the workers) is at or above health.ingestQueueDepth.
// It runs as one copy per world (a second copy would only repeat the same messages, which the coordinator ignores); it has no timers.
'use strict';

const TICK_SUBJECT = 'combat.sync.tick';
const ACK_WORKER = 'combat.sync.ack.worker';          // the conductor's ack subject for workers (conductor.js ackSubject); read only
const HEALTH_BASE = 'health.worker', WARN_SUBJECT = 'coord.warnings', HOLD_SUBJECT = 'coord.hold.workers', DEGRADE_SUBJECT = 'health.degrade';
const SERVICE_HEALTH = 'service.health';
const LEVELS = ['green', 'yellow', 'orange', 'red'];
const YELLOW = LEVELS.indexOf('yellow'), ORANGE = LEVELS.indexOf('orange'), RED = LEVELS.indexOf('red');
const ID_RE = /^[A-Za-z0-9_-]+$/;
const fail = (code, message) => { const e = new Error(message); e.code = code; return e; };
const clock = () => performance.now();

// ---- pure helpers (unit-tested) ---------------------------------------------------------------------------------------------
const sortedNum = xs => xs.slice().sort((a, b) => a - b);
function percentile(xs, share) { if (!xs.length) return 0; const s = sortedNum(xs); return s[Math.min(s.length - 1, Math.floor(s.length * share))]; }
const median = xs => percentile(xs, 0.5);
// ratio -> level index: how many of the three thresholds (yellow, orange, red) it reaches
const levelOfRatio = (ratio, th) => th.filter(t => ratio >= t).length;

function createHealthWatcher(opts) {
  opts = opts || {};
  const bus = opts.bus;
  if (!bus) throw fail('NO_BUS', 'createHealthWatcher needs a bus');
  const g = opts.registry ? n => opts.registry.get(n) : bus.setting;
  const now = opts.now || clock, id = opts.id || 'health-watcher#1';
  const emit = (type, data) => { if (typeof opts.onEvent === 'function') { try { opts.onEvent(type, data || {}); } catch (_) {} } };
  const m = { ticks: 0, acks: 0, published: 0, warnings: 0, holds: 0, degrades: 0, changes: 0 };
  let tick = -1, seq = 0, stops = [], started = false, stopped = false;
  const tickAt = new Map();                 // tick -> when the watcher heard it
  const workers = new Map();                // id -> state
  const warned = new Set();
  const ingest = new Map();                 // copy id -> { depth, at (tick heard) }
  const hold = { active: false, confirm: 0, clear: 0, step: 0, stepAt: -1 };
  let allSlow = false, ingestBound = false;
  const source = () => 'health#' + id;
  const send = (subject, body, idPart) => { bus.publish(subject, bus.envelope({ id: 'hw.' + idPart + '.' + (++seq), source: source(), tick: tick < 0 ? undefined : tick, body })); m.published++; };

  function worker(wid, at) {
    let w = workers.get(wid);
    if (!w) workers.set(wid, w = { id: wid, recent: [], good: [], sampledThrough: -1, late: [], lastAck: -1, missedThrough: -1, missed: 0, level: 0, since: at, greenRun: 0, base: null, lastPublish: -1, medianMs: 0, medianRatio: 0, tailRatio: 0, baselineMs: 0, learning: true });
    return w;
  }
  const trim = (arr, n) => { while (arr.length > n) arr.shift(); };

  // ---- inputs: the tick start and a worker's ack, each stamped with the watcher's clock ----
  function onTick(n, at) {
    if (stopped || !Number.isInteger(n) || n <= tick) return;
    at = at === undefined ? now() : at;
    tick = n; m.ticks++; tickAt.set(n, at);
    for (const t of Array.from(tickAt.keys())) if (t < n - g('health.windowTicks')) tickAt.delete(t);
    for (const w of workers.values()) { // an ack for the tick before this one is overdue when this tick starts
      w.missed = Math.max(0, n - 1 - w.lastAck);
      if (w.missed > 0 && n - 1 > w.missedThrough) { w.late.push(true); trim(w.late, g('health.windowTicks')); w.missedThrough = n - 1; }
    }
    evaluate();
  }
  function onAck(wid, n, at) {
    if (stopped || !ID_RE.test(String(wid)) || !Number.isInteger(n)) return;
    at = at === undefined ? now() : at;
    const w = worker(wid, tick); m.acks++;
    if (n > w.lastAck) w.lastAck = n;
    if (!tickAt.has(n)) return;
    const lat = at - tickAt.get(n);
    if (n <= w.sampledThrough) return;                       // a second ack for a tick already counted adds nothing (S5)
    w.sampledThrough = n;
    w.recent.push({ ms: lat, bad: w.level >= YELLOW });      // taken while the worker was already yellow or worse: never part of the baseline
    while (w.recent.length > g('health.windowTicks')) { const old = w.recent.shift(); if (!old.bad) { w.good.push(old.ms); trim(w.good, g('health.baselineWindowTicks')); } }
    if (n > w.missedThrough) { w.late.push(lat >= g('health.lateAckShare') * g('tick.ms')); trim(w.late, g('health.windowTicks')); w.missedThrough = n; }
    w.missed = Math.max(0, tick - 1 - w.lastAck);
  }
  function onIngest(copy, depth) {
    if (stopped || !ID_RE.test(String(copy)) || typeof depth !== 'number') return;
    ingest.set(copy, { depth, at: tick });
  }

  // ---- one worker's colour ----
  function levelOf(w) {
    const win = g('health.windowTicks'), floor = g('health.minBaselineMs'), minSamples = g('health.minSamples');
    const th = [g('health.yellowRatio'), g('health.orangeRatio'), g('health.redRatio')];
    const recent = w.recent.map(x => x.ms), recentN = recent.length;
    // The baseline is the samples that LEFT the recent window as good ones. A sample is bad when it was taken while the worker was yellow or
    // worse, or when the worker turned yellow within the following window (marked back, see evaluate): so a slowdown never teaches its baseline
    // that slow is normal, whatever its colour.  [OURS - gap-fill]  Recomputed every health.windowTicks, and every tick while it fills up.
    if (!w.base || tick - w.base.at >= win || (w.base.n < minSamples && w.good.length > w.base.seen)) {
      w.base = { at: tick, seen: w.good.length, n: w.good.length, median: median(w.good), tail: percentile(w.good, g('health.tailShare')) };
    }
    w.learning = w.base.n < minSamples || recentN < Math.ceil(win * g('health.minRecentShare'));
    let idx = 0;
    if (!w.learning) {
      w.baselineMs = w.base.median;
      w.medianMs = median(recent);
      w.medianRatio = w.medianMs / Math.max(w.base.median, floor);
      w.tailRatio = percentile(recent, g('health.tailShare')) / Math.max(w.base.tail, floor);
      idx = Math.max(levelOfRatio(w.medianRatio, th), levelOfRatio(w.tailRatio / g('health.tailFactor'), th));
    }
    const lateCount = w.late.filter(Boolean).length;
    if (lateCount >= g('health.lateAckTicks')) idx = Math.max(idx, ORANGE);
    if (w.missed >= g('health.missedBeats')) idx = Math.max(idx, RED);
    return idx;
  }

  function evaluate() {
    const changes = [];
    for (const w of Array.from(workers.values())) {
      if (w.lastAck >= 0 && tick - w.lastAck >= g('health.forgetTicks')) { forget(w); continue; }
      const idx = levelOf(w);
      w.greenRun = idx === 0 ? w.greenRun + 1 : 0;
      if (idx !== w.level) { const from = w.level; if (from === 0 && idx >= YELLOW) for (const x of w.recent) x.bad = true; /* the slowdown began before the colour showed */ w.level = idx; w.since = tick; m.changes++; emit('level', { worker: w.id, from: LEVELS[from], to: LEVELS[idx], tick }); publishWorker(w); changes.push(w.id); }
      else if (w.lastPublish < 0 || tick - w.lastPublish >= g('health.publishEveryTicks')) publishWorker(w);
    }
    // all slow: workers that are still acking, orange or red, as a share of all of them
    const working = Array.from(workers.values()).filter(w => w.missed < g('health.missedBeats'));
    const slow = working.filter(w => w.level >= ORANGE);
    allSlow = working.length >= g('health.allSlowMinWorkers') && slow.length / working.length >= g('health.allSlowShare');
    const depth = Array.from(ingest.values()).filter(x => tick - x.at < g('health.windowTicks')).reduce((a, x) => Math.max(a, x.depth), 0);
    ingestBound = depth >= g('health.ingestQueueDepth');
    warnings();
    pressure();
  }
  function forget(w) {
    workers.delete(w.id);
    const was = warned.delete(w.id);
    send(HEALTH_BASE + '.' + w.id, { worker: w.id, level: LEVELS[w.level], gone: true, tick }, w.id);
    emit('gone', { worker: w.id });
    if (was) publishWarned('withdrawn');
  }
  function publishWorker(w) {
    w.lastPublish = tick;
    send(HEALTH_BASE + '.' + w.id, { worker: w.id, level: LEVELS[w.level], medianRatio: w.medianRatio, tailRatio: w.tailRatio, medianMs: w.medianMs, baselineMs: w.baselineMs,
      late: w.late.filter(Boolean).length, missed: w.missed, samples: w.good.length + w.recent.length, learning: w.learning, warned: warned.has(w.id), tick, since: w.since }, w.id);
  }

  // ---- the pre-copy request: ONE message when the warned list changes ----
  function publishWarned(reason) {
    const levels = {}; for (const wid of warned) { const w = workers.get(wid); levels[wid] = w ? LEVELS[w.level] : 'gone'; }
    m.warnings++;
    send(WARN_SUBJECT, { workers: Array.from(warned).sort(), levels, reason, tick }, 'warn');
    emit('warnings', { workers: Array.from(warned).sort(), reason });
  }
  function warnings() {
    let added = false, removed = false;
    for (const w of workers.values()) {
      if (w.level >= ORANGE && !warned.has(w.id) && !allSlow) { warned.add(w.id); added = true; }
      else if (warned.has(w.id) && w.greenRun >= g('health.clearTicks')) { warned.delete(w.id); removed = true; }
    }
    if (added || removed) { publishWarned(added ? 'orange' : 'cleared'); for (const w of workers.values()) publishWorker(w); }
  }

  // ---- all slow and ingest-bound: stop at workers.max and ask for degrade steps (flags only) ----
  function pressure() {
    const cond = allSlow && ingestBound;
    if (!hold.active) {
      hold.confirm = cond ? hold.confirm + 1 : 0;
      if (hold.confirm >= g('health.confirmTicks')) {
        hold.active = true; hold.clear = 0; hold.step = 1; hold.stepAt = tick; m.holds++; m.degrades++;
        const total = workers.size, max = g('workers.max');
        send(HOLD_SUBJECT, { active: true, stopAt: max, workers: total, atMax: total >= max, reason: 'all-slow-ingest-bound', tick }, 'hold');
        send(DEGRADE_SUBJECT, { active: true, step: hold.step, maxStep: g('health.degradeMaxStep'), reason: 'all-slow-ingest-bound', tick }, 'degrade');
        emit('hold', { workers: total, stopAt: max });
      }
      return;
    }
    if (cond) {
      hold.clear = 0;
      if (hold.step < g('health.degradeMaxStep') && tick - hold.stepAt >= g('health.degradeStepTicks')) {
        hold.step++; hold.stepAt = tick; m.degrades++;
        send(DEGRADE_SUBJECT, { active: true, step: hold.step, maxStep: g('health.degradeMaxStep'), reason: 'all-slow-ingest-bound', tick }, 'degrade');
      }
      return;
    }
    hold.clear++;
    if (hold.clear >= g('health.clearTicks')) {
      hold.active = false; hold.confirm = 0; hold.step = 0;
      send(HOLD_SUBJECT, { active: false, stopAt: g('workers.max'), workers: workers.size, atMax: false, reason: 'cleared', tick }, 'hold');
      send(DEGRADE_SUBJECT, { active: false, step: 0, maxStep: g('health.degradeMaxStep'), reason: 'cleared', tick }, 'degrade');
      emit('hold-cleared', {});
    }
  }

  // ---- start and stop (subscriptions only: no timers; stop() during start() leaves nothing) ----
  async function start() {
    if (started) return;
    stopped = false; started = true;
    const subs = [
      () => bus.subscribe(TICK_SUBJECT, env => { if (env.body) onTick(env.body.tick); }),
      () => bus.subscribe(ACK_WORKER + '.>', (env, subject) => onAck(subject.slice(ACK_WORKER.length + 1), env.tick)),
      () => bus.subscribe(SERVICE_HEALTH + '.' + g('health.ingestService') + '.>', env => { const b = env.body; if (b) onIngest(b.copyId, b.queueDepth); }),
    ];
    for (const open of subs) { if (stopped) return; stops.push(open()); await Promise.resolve(); }
  }
  async function stop() {
    stopped = true; started = false;
    while (stops.length) { try { stops.pop()(); } catch (_) {} }
  }

  return {
    start, stop, onTick, onAck, onIngest,
    levels: () => Object.fromEntries(Array.from(workers, ([k, w]) => [k, LEVELS[w.level]])),
    warned: () => Array.from(warned).sort(),
    status: () => ({ tick, allSlow, ingestBound, hold: Object.assign({}, hold), warned: Array.from(warned).sort(),
      workers: Object.fromEntries(Array.from(workers, ([k, w]) => [k, { level: LEVELS[w.level], medianRatio: w.medianRatio, tailRatio: w.tailRatio, late: w.late.filter(Boolean).length, missed: w.missed, samples: w.good.length + w.recent.length, learning: w.learning }])) }),
    metrics: () => Object.assign({}, m),
  };
}

module.exports = { createHealthWatcher, percentile, median, levelOfRatio, LEVELS, TICK_SUBJECT, ACK_WORKER, HEALTH_BASE, WARN_SUBJECT, HOLD_SUBJECT, DEGRADE_SUBJECT };
