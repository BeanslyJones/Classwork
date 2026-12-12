// AMANN ASSAULT - build 81 (step 4B): the hand-off harness, the FAULT INJECTOR.  [OURS - gap-fill: HB 10.1 lists the faults, nothing more] A TEST TOOL: never shipped.
//
// Everything that goes wrong on purpose, in one place, deterministic from the seed setting (test.seed):
//   bus faults        per-subject delay, jitter and loss on what a harness component PUBLISHES (settings test.fault.*):  injector.wrap(bus, label)
//                     rules text: "<subject prefix>=<delayMs>/<jitterMs>/<loss share>,..."   a prefix matches itself and everything below it
//                     Delay holds a publish back (publishDurable too). Loss is decided at a WORKER's receiver (a core NATS message that never got there); JetStream is acked and retried, so it is never lost.
//   worker kills      killHooks(worker, point, tick): hooks for a virtual worker that crash it at one of the four points of HB 10.1:
//                       before-apply | mid-calculate | after-publish (slice and recovery stored, no ack) | after-ack
//   slow workers      slowHooks(worker, fromTick, toTick, ms): the worker adds ms to every tick in the range
//   the rest          world.js does what needs the whole world: pause and resume a worker (a zombie), kill the conductor or a coordinator copy (the REAL step 3 ones,
//                     stop() = a crash that leaves the lease), kill a gated service copy, restart a worker as a new incarnation. Each is recorded with the tick it happened in.
// NATS restart is NOT built: stopping and starting the server is outside the harness (see the build 81 report).
'use strict';
const { fnv1a } = require('../spine/hash.js');

const KILL_POINTS = ['before-apply', 'mid-calculate', 'after-publish', 'after-ack'];

// "combat.slice=6/6/0.1,combat.sync.ack=2/2/0" -> [{ prefix, delayMs, jitterMs, loss }]
function parseRules(text) {
  const out = [];
  for (const part of String(text || '').split(',').map(s => s.trim()).filter(Boolean)) {
    const eq = part.indexOf('=');
    if (eq < 1) throw new Error('Bad fault rule (want prefix=delayMs/jitterMs/loss): ' + part);
    const [delay, jitter, loss] = part.slice(eq + 1).split('/').map(Number);
    if (![delay, jitter, loss].every(x => Number.isFinite(x) && x >= 0) || loss > 1) throw new Error('Bad fault numbers in rule: ' + part);
    out.push({ prefix: part.slice(0, eq), delayMs: delay, jitterMs: jitter, loss });
  }
  return out;
}
const matches = (rule, subject) => subject === rule.prefix || subject.startsWith(rule.prefix + '.');

function createFaultInjector(opts) {
  const get = opts.get, rules = parseRules(opts.rules !== undefined ? opts.rules : get('test.fault.rules'));
  const streams = new Map();            // 'label|prefix' -> generator state
  const timers = new Set();
  const stats = { seen: 0, delayed: 0, lost: 0, bySubject: {} };
  let stopped = false;

  function rand(label, rule) { // one deterministic stream per component and rule: the seed, the component and the rule decide the numbers
    const key = label + '|' + rule.prefix;
    let st = streams.get(key);
    if (st === undefined) st = (get('test.seed') + fnv1a(key, get('slots.hashOffset'), get('slots.hashPrime'))) >>> 0;
    st = (Math.imul(st, get('test.rngMult')) + get('test.rngInc')) >>> 0; streams.set(key, st);
    return st / get('test.rngModulus');
  }
  const note = (subject, what) => { const b = stats.bySubject[subject] || (stats.bySubject[subject] = { seen: 0, delayed: 0, lost: 0 }); b[what]++; stats[what]++; };
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); if (!stopped) fn(); }, ms); timers.add(t); };

  // A bus that behaves like `bus` but whose publish and publishDurable go through the rules. Every other function is the original (the spine bus keeps no `this`).
  function wrap(bus, label) {
    if (!rules.length) return bus;
    const w = Object.create(bus);
    const plan = subject => {
      const rule = rules.find(r => matches(r, subject)); if (!rule) return null;
      const ms = rule.delayMs + (rule.jitterMs > 0 ? rand(label, rule) * rule.jitterMs : 0);
      return { rule, ms };
    };
    w.publish = (subject, env) => {
      const p = plan(subject); if (!p) return bus.publish(subject, env);
      note(subject, 'seen');
      if (p.ms > 0) { note(subject, 'delayed'); later(() => bus.publish(subject, env), p.ms); return undefined; }
      return bus.publish(subject, env);
    };
    w.publishDurable = (subject, env, o) => {
      const p = plan(subject); if (!p || p.ms <= 0) return bus.publishDurable(subject, env, o);
      note(subject, 'seen'); note(subject, 'delayed');
      return new Promise((res, rej) => later(() => bus.publishDurable(subject, env, o).then(res, rej), p.ms));
    };
    // Loss is what a WORKER's receiver misses (a core NATS message that never arrived there). It is decided at the receiver, so the auditor, which sits on its own bus, still sees what
    // was published and can tell a worker that handled a missing message badly (a worker reads a lost slice's claims from the recovery stream instead).
    if (label.startsWith('worker#')) w.subscribe = (subject, handler, o) => {
      const base = subject.replace(/\.[>*]$/, ''), rule = rules.find(r => matches(r, base) && r.loss > 0);
      if (!rule) return bus.subscribe(subject, handler, o);
      return bus.subscribe(subject, (env, subj, ctx) => {
        note(base, 'seen'); if (rand(label, rule) < rule.loss) { note(base, 'lost'); return undefined; }
        return handler(env, subj, ctx);
      }, o);
    };
    return w;
  }

  // ---- kills and slowness as hooks of a virtual worker (virtual-worker.js: hooks.killPoint, hooks.slowMs) ----
  // killHooks('w2', 'after-publish', 31) -> { w2: { killPoint } } : w2 dies at that point of tick 31. A tick given as a function is read when asked.
  function killHooks(worker, point, tick, extra) {
    if (!KILL_POINTS.includes(point)) throw new Error('Unknown kill point ' + point + ' (known: ' + KILL_POINTS.join(', ') + ')');
    const at = typeof tick === 'function' ? tick : () => tick;
    const nth = extra && extra.index !== undefined ? extra.index : 0;  // mid-calculate: after this many slots of the tick were calculated
    return { [worker]: { killPoint: (p, n, index) => p === point && n === at() && (point !== 'mid-calculate' || index === nth) } };
  }
  function slowHooks(worker, fromTick, toTick, ms) { return { [worker]: { slowMs: n => (n >= fromTick && n < toTick ? ms : 0) } }; }
  const mergeHooks = (...lists) => { const out = {}; for (const l of lists) for (const [w, h] of Object.entries(l || {})) out[w] = Object.assign(out[w] || {}, h); return out; };

  function stop() { stopped = true; for (const t of timers) clearTimeout(t); timers.clear(); }
  return { rules: () => rules.slice(), wrap, killHooks, slowHooks, mergeHooks, stats: () => JSON.parse(JSON.stringify(stats)), stop, KILL_POINTS };
}

module.exports = { createFaultInjector, parseRules, KILL_POINTS };
