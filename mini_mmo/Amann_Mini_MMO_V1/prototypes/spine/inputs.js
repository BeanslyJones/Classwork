// AMANN ASSAULT - build 76 (step 3C): the INGRESS path. Fresh code next to the old game (nothing starts it yet).
//
//   client -> gateway -> publishRawInput -> raw_inputs stream -> VALIDATOR copies (one shared durable consumer) -> one of
//       continuous controls  -> inputs store (KV bucket `inputs`, key <slotId>.<shipId>, latest wins)            HB 4.2, ARC-077
//       one-off commands     -> stream inputs_oneoff, subject inputs.oneoff.<slotId>, never overwritten            HB 4.2
//       service actions      -> stream svc_actions, subject svc.<service>.<action>                                 [OURS - gap-fill]
//       rejected inputs      -> stream anticheat, subject anticheat.rejected, with the reason                      [OURS - gap-fill]
//
// A validator is STATELESS work outside the tick (CR-1 note, ARC-005): it never makes the world wait. Copies share ONE durable pull
// consumer, so each input goes to exactly one copy (MD NATS 10:31, 11:06; table s3b). EVERY outcome is acked to JetStream only AFTER
// its downstream write succeeded; a crash before the ack redelivers the input to another copy, and the write is harmless the second
// time: msgId dedup on the one-off, service and anti-cheat streams, and a compare-and-set on the clientSeq for the inputs store.
//
// Envelope (ARC-079) of a raw input [OURS - gap-fill]: { id 'in.<player>.<clientSeq>', source, schema, slot, ship?,
//   body { player, kind, payload, clientSeq } }. The id comes from player + clientSeq, so a client resend dedups in the stream.
//   clientSeq is a whole number per player that rises with every input the client sends (all of that player's ships share it).
// The stateless rule and the rate check [OURS - gap-fill]: token buckets live in each copy's memory, so the limit is per copy.
// The `schema` check cannot see an envelope the bus already dropped as invalid (bus.js terms it); such a message is not recorded.
'use strict';
const { createMaps } = require('./maps.js');
const { subjectFor } = require('./streams.js');
const { streamsOf, parseList } = require('./route.js');

const RAW_STREAM_PURPOSE = 'rawInputs';
const ANTICHEAT_STREAM = 'anticheat', ANTICHEAT_SUBJECT = 'anticheat.rejected';
const SERVICE_STREAM = 'svc_actions', SERVICE_SUBJECT_FILTER = 'svc.*.*';
const SHIP_RE = /^[A-Za-z0-9_-]+$/;  // a ship id becomes part of a key-value key: no dots, no spaces
const CRASH = 'crash';               // returned by hooks.afterDownstream: the validator "dies" before acking (tests)

const fail = (code, message) => { const e = new Error(message); e.code = code; return e; };
const keyOf = (slot, ship) => slot + '.' + ship;
const rawId = (player, clientSeq) => 'in.' + player + '.' + clientSeq;
const settingsOf = (bus, registry) => ({ get: registry ? n => registry.get(n) : bus.setting });
const mapsOf = new WeakMap();
function mapsFor(bus) { let m = mapsOf.get(bus); if (!m) mapsOf.set(bus, m = createMaps({ bus })); return m; }
const isWhole = v => Number.isInteger(v) && v >= 0;

// ---- gateway side --------------------------------------------------------------------------------------------------------
// publishRawInput(bus, { player, ship?, kind, payload, clientSeq }) -> { stream, seq, duplicate }
// A resend with the same player and clientSeq inside the stream's dedup window comes back { duplicate: true } and is stored once.
async function publishRawInput(bus, input) {
  input = input || {};
  const { player, ship, kind, payload, clientSeq } = input;
  if ((typeof player !== 'string' && typeof player !== 'number') || player === '') throw fail('BAD_INPUT', 'publishRawInput needs a player');
  if (!isWhole(clientSeq)) throw fail('BAD_INPUT', 'publishRawInput needs clientSeq, a whole number per player (it makes the message id)');
  if (typeof kind !== 'string' || !kind) throw fail('BAD_INPUT', 'publishRawInput needs a kind');
  const slot = mapsFor(bus).slotOf(player), id = rawId(player, clientSeq);
  const env = bus.envelope({ id, slot, ship, body: { player, kind, payload: payload === undefined ? {} : payload, clientSeq } });
  return bus.publishDurable(subjectFor(RAW_STREAM_PURPOSE, slot, { get: bus.setting }), env, { msgId: id });
}

// ---- worker side helpers --------------------------------------------------------------------------------------------------
// The inputs store handle, created with the same options as everywhere else (the bucket is the setting inputs.bucket).
async function openInputsStore(bus) {
  const g = bus.setting;
  return bus.kv(g('inputs.bucket'), { history: g('inputs.history'), replicas: g('inputs.replicas'), storage: g('streams.storage') });
}
// The latest input of a ship: { value: { seq, controls, player }, rev } or null. rev is the KV revision and rises with every write.
async function readInput(kv, slot, ship) {
  const r = await kv.get(keyOf(slot, ship));
  return r ? { value: r.value, rev: r.revision } : null;
}

// ---- the two extra streams (anti-cheat and service actions), next to build 74's streams.js ---------------------------------
function ingressStreamDefs(settings) {
  const g = n => settings.get(n), tickMs = g('tick.ms');
  const common = { storage: g('streams.storage'), replicas: g('streams.replicas'), retention: 'limits' };
  return [
    Object.assign({ name: ANTICHEAT_STREAM, subjects: [ANTICHEAT_SUBJECT], maxAgeMs: g('anticheat.maxAgeMs'), maxMsgs: g('anticheat.maxMsgs'),
      description: 'Validator to anti-cheat: rejected inputs with the reason [OURS - gap-fill].' }, common),
    Object.assign({ name: SERVICE_STREAM, subjects: [SERVICE_SUBJECT_FILTER], maxAgeMs: g('svcActions.maxAgeTicks') * tickMs,
      description: 'Validator to service: launch, dock, buy, take-station, contract (svc.<service>.<action>) [OURS - gap-fill].' }, common),
  ];
}
async function ensureIngressStreams(bus) {
  const out = [];
  for (const def of ingressStreamDefs({ get: bus.setting })) out.push(Object.assign({ name: def.name }, await bus.ensureStream(def)));
  return out;
}
async function deleteIngressStreams(bus) { for (const def of ingressStreamDefs({ get: bus.setting })) await bus.deleteStream(def.name); }

// ---- the validator -------------------------------------------------------------------------------------------------------
// createValidator({ bus, registry?, checks?, owns?, readSlice?, now?, hooks?, id? })
//   checks     extra or replacement checks by name: { name: async ctx => null | 'reason' | { reason, detail } }. Which run, and in what
//              order, is the setting validator.checks. Built in: schema, size, rate, ownership, range.
//   owns       async (player, ship) => boolean, for the `ownership` check (the roster service is a later build; tests pass a fake).
//   readSlice  async (slot) => the latest slice of the slot (a later build supplies the real reader); checks get it as `await ctx.slice()`.
//   now        () => ms clock for the rate check (tests inject one).
//   hooks      { afterDownstream(info) } for tests: return 'crash' to stop before the ack (simulates a validator that died there).
// Returns { start(), stop(), handle(msg), metrics(), checks (the ordered names) }.
function createValidator(opts) {
  opts = opts || {};
  const bus = opts.bus;
  if (!bus) throw fail('BAD_ARGUMENT', 'createValidator needs a bus');
  const settings = settingsOf(bus, opts.registry), g = n => settings.get(n);
  const maps = mapsFor(bus), now = opts.now || Date.now, hooks = opts.hooks || {};
  const continuous = new Set(parseList(g('validator.kinds.continuous')));
  const oneoff = new Set(parseList(g('validator.kinds.oneoff')));
  const routes = new Map(parseList(g('validator.serviceRoutes')).map(p => { const [action, service] = p.split(':'); return [action, service]; }));
  const known = kind => continuous.has(kind) || oneoff.has(kind) || routes.has(kind);

  const buckets = new Map(); // player -> { tokens, at } : the rate check's only state, per copy (see the header)
  function takeToken(player) {
    const burst = g('validator.burst'), perMs = g('validator.maxInputsPerSec') / g('validator.rateWindowMs'), t = now();
    let b = buckets.get(player);
    if (!b) {
      if (buckets.size >= g('validator.rateMaxPlayers')) { // drop buckets that have refilled completely: they carry no information
        for (const [p, x] of buckets) if (x.tokens + (t - x.at) * perMs >= burst) buckets.delete(p);
      }
      b = { tokens: burst, at: t }; buckets.set(player, b);
    }
    b.tokens = Math.min(burst, b.tokens + (t - b.at) * perMs); b.at = t;
    if (b.tokens < 1) return false;
    b.tokens -= 1; return true;
  }

  const builtin = {
    schema: ctx => {
      const i = ctx.input;
      if (!i.ok) return { reason: 'schema', detail: i.problem };
      if (!known(i.kind)) return { reason: 'schema', detail: 'unknown kind ' + i.kind };
      if (i.slot !== maps.slotOf(i.player)) return { reason: 'schema', detail: 'slot does not match the player' };
      if (!continuous.has(i.kind) && !oneoff.has(i.kind)) return null; // a service action may have no ship
      if (i.ship === undefined) return { reason: 'schema', detail: 'this kind needs a ship' };
      return null;
    },
    size: ctx => {
      const bytes = Buffer.byteLength(JSON.stringify(ctx.input.payload === undefined ? null : ctx.input.payload)), max = g('validator.maxPayloadBytes');
      return bytes > max ? { reason: 'oversize', detail: bytes + ' bytes, limit ' + max } : null;
    },
    rate: ctx => ctx.input.player === undefined || takeToken(String(ctx.input.player)) ? null : { reason: 'rate', detail: 'over validator.maxInputsPerSec / validator.burst' },
    ownership: async ctx => {
      const i = ctx.input;
      if (i.ship === undefined) return null;
      return (await opts.owns(i.player, i.ship)) ? null : { reason: 'ownership', detail: 'player does not own ship ' + i.ship };
    },
    range: ctx => { // generic: continuous control numbers are finite and within +-validator.controlMax [OURS - gap-fill]
      const i = ctx.input, max = g('validator.controlMax');
      if (!continuous.has(i.kind) || !i.payload || typeof i.payload !== 'object') return null;
      for (const [k, v] of Object.entries(i.payload)) if (typeof v === 'number' && !(Number.isFinite(v) && Math.abs(v) <= max)) return { reason: 'range', detail: k + ' out of range' };
      return null;
    },
  };
  const table = Object.assign({}, builtin, opts.checks || {});
  const order = parseList(g('validator.checks'));
  for (const name of order) if (typeof table[name] !== 'function') throw fail('UNKNOWN_CHECK', 'validator.checks names a check that does not exist: ' + name);
  if (order.includes('ownership') && typeof table.ownership === 'function' && !opts.checks?.ownership && typeof opts.owns !== 'function')
    throw fail('NO_OWNS', 'The ownership check needs an owns(player, ship) function (the roster service); take ownership out of validator.checks or pass owns');

  const m = { received: 0, accepted: 0, continuous: 0, oneoff: 0, service: 0, rejected: 0, byReason: {}, stale: 0, duplicates: 0, errors: 0, redelivered: 0 };
  let kvHandle = null, consumers = [], stopped = false, crashed = false, inflight = Promise.resolve();
  const store = async () => kvHandle || (kvHandle = await openInputsStore(bus));

  function normalize(env) {
    const b = env.body, i = { id: env.id, slot: env.slot, ship: env.ship, ok: false };
    if (!b || typeof b !== 'object' || Array.isArray(b)) { i.problem = 'body is not an object'; return i; }
    i.player = b.player; i.kind = b.kind; i.payload = b.payload; i.clientSeq = b.clientSeq;
    if ((typeof b.player !== 'string' && typeof b.player !== 'number') || b.player === '') i.problem = 'missing player';
    else if (typeof b.kind !== 'string' || !b.kind) i.problem = 'missing kind';
    else if (!isWhole(b.clientSeq)) i.problem = 'clientSeq is not a whole number';
    else if (!isWhole(env.slot)) i.problem = 'missing slot';
    else if (env.ship !== undefined && !(isWhole(env.ship) || SHIP_RE.test(String(env.ship)))) i.problem = 'bad ship id';
    else if (b.payload !== undefined && (b.payload === null || typeof b.payload !== 'object')) i.problem = 'payload is not an object';
    else i.ok = true;
    return i;
  }
  async function verdict(env, input) {
    let slice, sliceRead = false;
    const ctx = { env, input, now, get: g, slice: async () => { if (!sliceRead) { sliceRead = true; slice = opts.readSlice ? await opts.readSlice(input.slot) : null; } return slice; } };
    for (const name of order) {
      const r = await table[name](ctx);
      if (r) return { check: name, reason: typeof r === 'string' ? r : r.reason, detail: typeof r === 'string' ? undefined : r.detail };
    }
    return null;
  }

  // ---- the downstream writes (each is safe to repeat) ----
  async function putLatest(input) { // inputs store, latest clientSeq wins; a repeat or an older input is skipped
    const kv = await store(), key = keyOf(input.slot, input.ship), rec = { seq: input.clientSeq, controls: input.payload === undefined ? {} : input.payload, player: input.player };
    for (let attempt = 0; attempt < g('validator.casAttempts'); attempt++) {
      const cur = await kv.get(key);
      if (cur && cur.value.player === input.player && cur.value.seq >= input.clientSeq) { m.stale++; return { written: false }; }
      try { if (cur) await kv.update(key, rec, cur.revision); else await kv.create(key, rec); return { written: true }; }
      catch (e) { if (e.code !== 'STALE_REVISION') throw e; } // somebody wrote between our read and write: read again
    }
    throw fail('CAS_EXHAUSTED', 'inputs store key ' + key + ' kept changing');
  }
  const base = (prefix, input, extra) => bus.envelope({ id: prefix + '.' + input.player + '.' + input.clientSeq, slot: input.slot, ship: input.ship,
    body: Object.assign({ player: input.player, ship: input.ship, kind: input.kind, payload: input.payload === undefined ? {} : input.payload, clientSeq: input.clientSeq }, extra) });
  async function publish(subject, env) { const r = await bus.publishDurable(subject, env, { msgId: env.id }); if (r.duplicate) m.duplicates++; return r; }

  async function route(input) {
    if (continuous.has(input.kind)) { m.continuous++; return putLatest(input); }
    if (oneoff.has(input.kind)) { m.oneoff++; return publish(subjectFor('oneOffs', input.slot, settings), base('oo', input)); }
    const service = routes.get(input.kind); m.service++;
    return publish('svc.' + service + '.' + input.kind, base('svc', input, { service }));
  }
  async function reject(env, input, v) {
    m.rejected++; m.byReason[v.reason] = (m.byReason[v.reason] || 0) + 1;
    const safe = x => (typeof x === 'string' || typeof x === 'number') ? x : undefined;
    return publish(ANTICHEAT_SUBJECT, bus.envelope({ id: 'rej.' + env.id, slot: isWhole(env.slot) ? env.slot : undefined, ship: input.ship,
      body: { reason: v.reason, check: v.check, detail: v.detail, player: safe(input.player), ship: input.ship, slot: input.slot, kind: safe(input.kind), clientSeq: safe(input.clientSeq), rawId: env.id } }));
  }

  // One raw input: verdict, downstream write, THEN ack. Any failure before the ack asks for a redelivery (nak); a crash (hook) leaves it
  // unacked, so another copy gets it after validator.ackWaitMs.
  async function handle(msg) {
    if (crashed) return; // a "dead" copy touches nothing more; what it still holds is redelivered
    m.received++; if (msg.redelivered) m.redelivered++;
    try {
      const env = msg.env, input = normalize(env), v = await verdict(env, input);
      if (v) await reject(env, input, v); else { await route(input); m.accepted++; }
      if (hooks.afterDownstream && (await hooks.afterDownstream({ env, input, rejected: v || null, redelivered: msg.redelivered })) === CRASH) { crashed = true; stopConsumers(); return; }
      msg.ack();
    } catch (e) { m.errors++; try { msg.nak(g('validator.nakDelayMs')); } catch (_) {} }
  }
  function stopConsumers() { const list = consumers; consumers = []; return Promise.all(list.map(c => c.close().catch(() => {}))); }

  async function start() {
    stopped = false;
    for (const def of streamsOf(RAW_STREAM_PURPOSE, settings)) { // one stream unless streams.partitions is raised
      const c = await bus.consumer(def.name, { durable: g('validator.durable'), ack: 'explicit', maxDeliver: g('validator.maxDeliver'), ackWaitMs: g('validator.ackWaitMs') });
      await c.consume(msg => (inflight = handle(msg)), { maxMessages: g('validator.fetchBatch') });
      consumers.push(c);
    }
  }
  async function stop() { stopped = true; await stopConsumers(); await inflight.catch(() => {}); }
  return { start, stop, handle, metrics: () => Object.assign({}, m, { byReason: Object.assign({}, m.byReason), buckets: buckets.size }), checks: order, get crashed() { return crashed; }, get stopped() { return stopped; } };
}

module.exports = { publishRawInput, createValidator, readInput, openInputsStore, ensureIngressStreams, deleteIngressStreams, ingressStreamDefs, keyOf, rawId,
  ANTICHEAT_SUBJECT, ANTICHEAT_STREAM, SERVICE_STREAM, CRASH };
