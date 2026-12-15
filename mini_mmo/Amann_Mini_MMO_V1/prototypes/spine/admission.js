// AMANN ASSAULT - build 78 (step 3E): the ADMISSION SERVICE, run as many copies. Fresh code next to the old game; nothing starts it yet.
//
//   player or bot -> gateway -> raw_inputs -> validator -> stream svc_actions, subject svc.admission.join   (build 76 routes service
//   actions to svc.<service>.<action>; validator.serviceRoutes names join:admission)  -> ONE shared durable consumer over all copies
//   -> admission: issue a SHIP ID, record the join, send the "add ship" change packet, announce svc.admission.joined.
//
// AI stand-ins and test bots join with the SAME message as players: kind "join" through publishRawInput, so everything below treats
// them alike (HB brief, BO 3.7). The request is an envelope { id 'svc.<player>.<clientSeq>', slot, body { player, kind 'join', payload,
// clientSeq, service } }; the join payload (ship design, hangar choice, bot flag) is passed on inside the change.
//
// One join, in this order (each step is safe to repeat, and the message is acked only at the end, so a crash anywhere redelivers it
// to another copy and the result is the same ship, never a second one):
//   1. rate limit: a token bucket per copy, admission.maxJoinsPerSec with admission.burst. Over the limit the request is nak-delayed
//      until a token is due; it is never dropped (admission.maxDeliver -1).
//   2. claim: look up the join record for the request id in KV bucket admission_joins; if there is none, issue a ship id and create the
//      record with compare-and-set (a copy that loses the race uses the winner's record; its id is simply never used).
//   3. publishChange(add ship): id 'add.<request id>' (stable across replays, VAL-005), slot, ship, applyAtTick = the last tick heard
//      + admission.applyLeadTicks (stored in the record, so a replay sends the same packet). The change stream dedups by that id.
//   4. roster.register(player, ship): injected stub (ownership and roster are a later build); must be safe to repeat.
//   5. announce svc.admission.joined { player, ship, slot, shardOwner, requestId, copy, applyAtTick } with msgId 'joined.<request id>'.
//   6. ack.
//
// SHIP IDS (BO 3.7, SR #18, HB glossary "stable, never an array index, never reused"); setting admission.idScheme:
//   prefix    '<copyId>-<nonce>-<counter>'  [OURS - gap-fill: the nonce] no shared state at all. The nonce (8 hex characters, new at every
//             start of a copy) keeps a restarted copy with the same copyId from issuing an id again.
//   sequence  '<admission.shipPrefix><n>'  n from a JetStream key-value counter shared by all copies, taken by compare-and-set,
//             admission.idBlock ids at a time (1 = an exact sequence).
// Ids are strings of letters, digits, _ and - only (the inputs store key and validator accept them).
//
// Subjects (unqualified): svc.admission.join (in, stream svc_actions), svc.admission.joined (out, same stream),
//   admission.load.<copyId> (load report), coord.service.admission.<copyId> (the coordinator's service-copy heartbeat), combat.sync.tick
//   (listened to for the current tick only).
// Everything not in MassDrift is [OURS - gap-fill]: the whole service, the join record, both id schemes, the announce subject.
'use strict';
const crypto = require('node:crypto');
const { createMaps } = require('./maps.js');
const { publishChange } = require('./changes.js');
const { SERVICE_STREAM } = require('./inputs.js');

const SERVICE = 'admission', JOIN_ACTION = 'join', JOINED_ACTION = 'joined';
const JOIN_SUBJECT = 'svc.' + SERVICE + '.' + JOIN_ACTION, JOINED_SUBJECT = 'svc.' + SERVICE + '.' + JOINED_ACTION;
const LOAD_BASE = 'admission.load', TICK_SUBJECT = 'combat.sync.tick';
const SERVICE_SUBJECT = 'coord.service'; // the same string as coordinator.js exports (spine/admission.test.js checks it)
const ID_RE = /^[A-Za-z0-9_-]+$/;
const SEQ_KEY = 'ship';
const fail = (code, message) => { const e = new Error(message); e.code = code; return e; };
const keyOfRequest = rid => 'j.' + Buffer.from(String(rid)).toString('base64url'); // KV keys: letters, digits, - and _ only

// createAdmission({ bus, registry?, copyId, roster?, maps?, now?, host?, hooks? })
//   roster   { register(player, ship) } stub (a later build supplies the real roster); default does nothing.
//   hooks    TESTS ONLY: afterChange(info) runs after the change packet and before the announce; return 'crash' to stop there unacked.
// Returns { start, stop, handle, issueShipId, metrics, copyId }.
function createAdmission(opts) {
  opts = opts || {};
  const bus = opts.bus, copyId = opts.copyId;
  if (!bus) throw fail('NO_BUS', 'createAdmission needs a bus');
  if (typeof copyId !== 'string' || !ID_RE.test(copyId)) throw fail('BAD_COPY_ID', 'createAdmission needs a copyId (letters, digits, _ and -)');
  const g = opts.registry ? n => opts.registry.get(n) : bus.setting;
  const maps = opts.maps || createMaps({ bus });
  const roster = opts.roster || { register() {} };
  const now = opts.now || Date.now, host = opts.host || 'local', hooks = opts.hooks || {};
  const nonce = crypto.randomUUID().split('-')[0];
  const m = { received: 0, joined: 0, replays: 0, delayed: 0, invalid: 0, errors: 0, idsIssued: 0, casRetries: 0, lostRaces: 0, redelivered: 0 };
  let counter = 0, block = null, tick = 0, bucket = null, consumer = null, joinsKv = null, seqKv = null;
  let timer = null, stopTick = null, stopped = false, crashed = false, seqNo = 0; const inflight = new Set();

  // ---- the rate limit: token bucket per copy ----
  function takeToken() { // returns 0 when a token was taken, else the ms until one is due
    const burst = g('admission.burst'), perMs = g('admission.maxJoinsPerSec') / g('admission.rateWindowMs'), t = now();
    if (!bucket) bucket = { tokens: burst, at: t };
    bucket.tokens = Math.min(burst, bucket.tokens + (t - bucket.at) * perMs); bucket.at = t;
    if (bucket.tokens >= 1) { bucket.tokens -= 1; return 0; }
    return Math.ceil((1 - bucket.tokens) / perMs);
  }

  // ---- buckets ----
  const common = () => ({ replicas: g('streams.replicas'), storage: g('streams.storage') });
  async function joins() { return joinsKv || (joinsKv = await bus.kv(g('admission.joinsBucket'), Object.assign({ history: 1, ttlMs: g('admission.joinsTtlMs') }, common()))); }
  async function seq() { return seqKv || (seqKv = await bus.kv(g('admission.seqBucket'), Object.assign({ history: 1 }, common()))); }

  // ---- ship ids ----
  async function nextSequence() {
    if (block && block.next < block.end) { m.idsIssued++; return block.next++; }
    const kv = await seq(), size = g('admission.idBlock');
    for (let attempt = 0; attempt < g('admission.casAttempts'); attempt++) {
      const cur = await kv.get(SEQ_KEY), last = cur ? cur.value.n : 0;
      try {
        if (cur) await kv.update(SEQ_KEY, { n: last + size }, cur.revision); else await kv.create(SEQ_KEY, { n: last + size });
        block = { next: last + 1, end: last + size + 1 };
        m.idsIssued++; return block.next++;
      } catch (e) {
        if (e.code !== 'STALE_REVISION') throw e;
        m.casRetries++; await new Promise(r => setTimeout(r, Math.random() * g('admission.casBackoffMs') * (attempt + 1)));
      }
    }
    throw fail('CAS_EXHAUSTED', 'the ship-id counter kept changing');
  }
  async function issueShipId() {
    if (g('admission.idScheme') === 'sequence') return g('admission.shipPrefix') + (await nextSequence());
    m.idsIssued++;
    return copyId + '-' + nonce + '-' + (++counter);
  }

  // ---- the join ----
  async function ownerOf(slot) { // the worker that owns the slot's shard now (null while there is no map yet)
    await maps.getSlotMap(); const r = await maps.getShardMap();
    if (!r) return null;
    const sh = r.map.shards && r.map.shards[maps.shardOf(slot)];
    return sh ? sh.owner : null;
  }
  async function claim(rid, player, slot) { // the join record for this request: the first one wins
    const kv = await joins(), key = keyOfRequest(rid);
    const have = await kv.get(key);
    if (have) return { rec: have.value, replay: true };
    const rec = { ship: await issueShipId(), player, slot, requestId: rid, applyAtTick: tick + g('admission.applyLeadTicks'), copy: copyId };
    try { await kv.create(key, rec); return { rec, replay: false }; }
    catch (e) { if (e.code !== 'STALE_REVISION') throw e; m.lostRaces++; const won = await kv.get(key); return { rec: won.value, replay: true }; }
  }
  // handle(msg): msg = { env, redelivered, ack(), nak(delayMs), term() } as the bus consumer gives it
  async function handle(msg) {
    if (crashed) return;
    m.received++; if (msg.redelivered) m.redelivered++;
    const env = msg.env, b = env.body;
    if (!b || typeof b !== 'object' || b.kind !== JOIN_ACTION || (typeof b.player !== 'string' && typeof b.player !== 'number') || b.player === '') { m.invalid++; msg.term(); return; }
    const wait = takeToken();
    if (wait) { m.delayed++; msg.nak(wait); return; }
    try {
      const player = b.player, slot = maps.slotOf(player), rid = env.id;
      const { rec, replay } = await claim(rid, player, slot);
      if (replay) m.replays++;
      // A1: on a replay the stored applyAtTick may be too old for the reader (it drops packets older than its memory). Resend the SAME id
      // with a fresh applyAtTick; while the stream still remembers the id the repeat is dropped, otherwise it is the one packet that counts.
      if (replay) rec.applyAtTick = Math.max(rec.applyAtTick, tick + g('admission.applyLeadTicks'));
      await publishChange(bus, { id: 'add.' + rid, source: SERVICE + '#' + copyId, slot, ship: rec.ship, applyAtTick: rec.applyAtTick, tick,
        change: { op: 'add-ship', ship: rec.ship, player, spec: b.payload === undefined ? {} : b.payload } });
      if (hooks.afterChange && (await hooks.afterChange({ env, rec, replay })) === 'crash') { crashed = true; closeConsumer(); return; }
      await roster.register(player, rec.ship);
      const shardOwner = await ownerOf(slot);
      await bus.publishDurable(JOINED_SUBJECT, bus.envelope({ id: 'joined.' + rid, slot, ship: rec.ship,
        body: { player, ship: rec.ship, slot, shardOwner, requestId: rid, copy: rec.copy, applyAtTick: rec.applyAtTick } }), { msgId: 'joined.' + rid });
      m.joined++;
      msg.ack();
    } catch (e) { m.errors++; try { msg.nak(g('admission.nakDelayMs')); } catch (_) {} }
  }

  // ---- load and heartbeat ----
  const beat = state => bus.publish(SERVICE_SUBJECT + '.' + SERVICE + '.' + copyId, bus.envelope({ id: 'ab.' + copyId + '.' + (++seqNo), source: SERVICE + '#' + copyId, body: { service: SERVICE, copyId, host, state } }));
  const report = () => bus.publish(LOAD_BASE + '.' + copyId, bus.envelope({ id: 'al.' + copyId + '.' + (++seqNo), source: SERVICE + '#' + copyId,
    body: { service: SERVICE, copyId, joined: m.joined, delayed: m.delayed, replays: m.replays, errors: m.errors, received: m.received, idScheme: g('admission.idScheme'), tick } }));
  async function closeConsumer() { const c = consumer; consumer = null; if (c) await c.close().catch(() => {}); }

  async function start() {
    stopped = false; crashed = false;
    beat('starting');
    stopTick = bus.subscribe(TICK_SUBJECT, env => { if (env.body && Number.isInteger(env.body.tick)) tick = env.body.tick; });
    consumer = await bus.consumer(SERVICE_STREAM, { durable: g('admission.durable'), filter: JOIN_SUBJECT, ack: 'explicit', maxDeliver: g('admission.maxDeliver'), ackWaitMs: g('admission.ackWaitMs') });
    await consumer.consume(msg => { const p = handle(msg); inflight.add(p); const done = () => inflight.delete(p); p.then(done, done); return p; }, { maxMessages: g('admission.fetchBatch') });
    timer = setInterval(() => { report(); beat('live'); }, g('admission.beatMs'));
    beat('live'); report();
  }
  async function stop() {
    if (stopped) return; stopped = true;
    if (timer) clearInterval(timer); timer = null;
    if (stopTick) stopTick(); stopTick = null;
    await closeConsumer(); await Promise.allSettled([...inflight]); // A2: every join in flight, not only the last
    try { beat('stopped'); } catch (_) {}
  }

  return { copyId, start, stop, handle, issueShipId, metrics: () => Object.assign({}, m, { tick }), get crashed() { return crashed; } };
}

module.exports = { createAdmission, JOIN_SUBJECT, JOINED_SUBJECT, LOAD_BASE, SERVICE };
