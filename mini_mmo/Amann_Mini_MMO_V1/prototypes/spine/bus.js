// AMANN ASSAULT - build 74 (step 3A): the spine BUS INTERFACE.  [OURS - gap-fill] (SR Part E, BO step 3 item 1)
//
// One interface for everything the new server spine says and stores; NATS is the only implementation. Services never
// import `nats`: this file is the only place that does. Fresh code next to the old game; shared/bus-nats.js is untouched.
//
//   const { connectBus } = require('../shared/bus-nats.js');
//   const legacy = await connectBus('nats://127.0.0.1:4222');            // gives legacy.nc (the connection)
//   const bus = createSpineBus({ bus: legacy, registry, source: 'validator#1' });   // or { nc, prefix }
//
//   bus.publish(subject, envelope)                    core NATS, fire and forget
//   bus.subscribe(subject, handler(env, subject, ctx), { queue })  -> unsubscribe()   (queue = a queue group: one copy gets each message)
//   await bus.request(subject, envelope, timeoutMs)   -> reply envelope;  ctx.respond(envelope) answers inside a handler
//   await bus.ensureStream(def) / bus.deleteStream(name) / bus.streamInfo(name)       JetStream streams (names and subjects logical)
//   await bus.publishDurable(subject, envelope, { msgId })   JetStream publish; Nats-Msg-Id = msgId (default envelope.id), a repeat is
//                                                     dropped inside the stream's dedup window and comes back as { duplicate: true }
//   (pull waits: expires must be at least 1000 ms in nats.js 2.29)
//   await bus.consumer(stream, { durable, filter|filters, ack, maxDeliver, ackWaitMs, startSeq|startTimeMs })     -> pull consumer: next(), fetch(n), consume(handler), info(), delete(), close()
//   await bus.kv(bucket, opts)                        -> key-value handle: get / put / create / update(key, value, revision) / delete / keys / watch / destroy
//   bus.envelope({...}) / envelope({...}) / validateEnvelope(env)   the ARC-079 envelope { id, source, schema, tick, applyAtTick?, slot?, ship?, body }
//
// Namespacing: every subject is put under the same prefix rule as shared/bus-nats.js (prefix + '.' + subject; _INBOX.* is left alone).
//   The prefix is options.prefix, else the setting spine.prefix (default 'amann.spine', never the old 'amann.assault'). Streams and
//   KV buckets cannot contain dots, so their names get the prefix with dots turned into underscores in front.
// Messages: JSON. publish, publishDurable and request require a valid envelope; subscribers get only valid envelopes (others are
//   dropped and counted in metrics().invalidReceived). Key-value values are plain JSON records, not envelopes (a store, not a message).
// nats.js 2.29 notes: consumers are pull consumers (consumers.get().consume/next/fetch); the legacy push API is deprecated in
//   2.29, so consume(handler) is the push-style delivery and runs on a pull consumer.
'use strict';
const S = require('../shared/setting-defaults.js');

const PREFIX_RE = /^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/;
const NAME_RE = /^[A-Za-z0-9_-]+$/;
const SCHEMA_VERSION = 1; // envelope schema version of this build; old and new copies can run together by reading it

function fail(code, message) { const e = new Error(message); e.code = code; return e; }

// ---- the ARC-079 envelope ----------------------------------------------------------------------------------------------
const isInt = v => Number.isInteger(v) && v >= 0;
function validateEnvelope(env) {
  const bad = why => { throw fail('BAD_ENVELOPE', 'Bad envelope: ' + why); };
  if (!env || typeof env !== 'object' || Array.isArray(env)) bad('not an object');
  if (typeof env.id !== 'string' || !env.id) bad('missing id');
  if (typeof env.source !== 'string' || !env.source) bad('missing source');
  if (!Number.isInteger(env.schema) || env.schema < 1) bad('missing schema (a whole number from 1)');
  if (env.tick !== undefined && !isInt(env.tick)) bad('tick must be a whole number');
  if (env.applyAtTick !== undefined && !isInt(env.applyAtTick)) bad('applyAtTick must be a whole number');
  if (env.slot !== undefined && !isInt(env.slot)) bad('slot must be a whole number');
  if (env.ship !== undefined && !isInt(env.ship) && (typeof env.ship !== 'string' || !env.ship)) bad('ship must be a whole number or a non-empty string');
  if (!('body' in env) || env.body === undefined) bad('missing body');
  return env;
}
function isEnvelope(env) { try { validateEnvelope(env); return true; } catch (_) { return false; } }
// envelope({ id, source, schema?, tick?, applyAtTick?, slot?, ship?, body }) -> a validated plain object; absent optional fields are left out.
function envelope(f) {
  f = f || {};
  const env = { id: f.id, source: f.source, schema: f.schema === undefined ? SCHEMA_VERSION : f.schema };
  for (const k of ['tick', 'applyAtTick', 'slot', 'ship']) if (f[k] !== undefined && f[k] !== null) env[k] = f[k];
  env.body = f.body === undefined ? null : f.body;
  return validateEnvelope(env);
}

// ---- helpers over the nats package (loaded lazily, only here) --------------------------------------------------------------
const NOT_FOUND = /not found/i, WRONG_SEQ = /wrong last sequence/i;

function createSpineBus(opts) {
  opts = opts || {};
  const nc = opts.nc || (opts.bus && opts.bus.nc) || null;
  if (!nc) throw fail('NO_CONNECTION', 'createSpineBus needs { nc } or { bus } (a bus from shared/bus-nats.js, which exposes bus.nc)');
  let nats;
  try { nats = require('nats'); } catch (e) { throw fail('NO_NATS', 'The spine bus needs the nats package: run "npm install" in the repo folder first.'); }
  const registry = opts.registry || null;
  const setting = name => registry ? registry.get(name) : S.get(name);
  const prefix = opts.prefix !== undefined ? opts.prefix : setting('spine.prefix');
  if (prefix && !PREFIX_RE.test(prefix)) throw fail('BAD_PREFIX', 'Bad spine prefix (use dot-separated alphanumeric subject tokens): ' + prefix);
  const defaultSource = opts.source || 'spine';
  const qualify = s => (s.startsWith('_INBOX.') || !prefix) ? s : prefix + '.' + s;
  const unqualify = s => prefix && s.startsWith(prefix + '.') ? s.slice(prefix.length + 1) : s;
  const flat = prefix ? prefix.replace(/\./g, '_') + '_' : ''; // stream and bucket names: no dots allowed
  const streamName = n => { if (!NAME_RE.test(n)) throw fail('BAD_NAME', 'Bad stream or bucket name: ' + n); return flat + n; };

  const jc = nats.JSONCodec();
  const totals = { sent: 0, received: 0, invalidReceived: 0, durablePublished: 0, durableDuplicates: 0 };
  const open = new Set(); // everything this bus opened, closed by close()
  let jsm = null, js = null;
  async function manager() { if (!jsm) jsm = await nc.jetstreamManager(); return jsm; }
  function client() { if (!js) js = nc.jetstream(); return js; }

  const encode = env => jc.encode(validateEnvelope(env));
  function decode(m) {
    let env; try { env = jc.decode(m.data); } catch (_) { totals.invalidReceived++; return null; }
    if (!isEnvelope(env)) { totals.invalidReceived++; return null; }
    totals.received++; return env;
  }

  // ---- core NATS ----
  function publish(subject, env) { nc.publish(qualify(subject), encode(env)); totals.sent++; }
  function subscribe(subject, handler, o) {
    const sub = nc.subscribe(qualify(subject), Object.assign({
      callback: (err, m) => {
        if (err) return;
        const env = decode(m); if (!env) return;
        const ctx = { reply: m.reply || null, respond: r => { if (!m.reply) throw fail('NO_REPLY', 'This message has no reply subject'); nc.publish(m.reply, encode(r)); totals.sent++; } };
        try { const out = handler(env, unqualify(m.subject), ctx); if (out && typeof out.catch === 'function') out.catch(e => console.error('spine handler error on ' + m.subject + ':', e)); }
        catch (e) { console.error('spine handler error on ' + m.subject + ':', e); }
      },
    }, o && o.queue ? { queue: o.queue } : {}));
    const stop = () => { open.delete(stop); sub.unsubscribe(); };
    open.add(stop);
    return stop;
  }
  async function request(subject, env, timeoutMs) {
    const m = await nc.request(qualify(subject), encode(env), { timeout: timeoutMs || setting('bus.rpcTimeoutMs') });
    totals.sent++;
    const r = decode(m); if (!r) throw fail('BAD_REPLY', 'The reply to ' + subject + ' is not a valid envelope');
    return r;
  }

  // ---- JetStream streams ----
  // def: { name, subjects[], retention 'limits'|'interest'|'workqueue', storage 'file'|'memory', replicas, maxAgeMs, maxMsgsPerSubject,
  //        maxMsgs, maxBytes, duplicateWindowMs, description }  (names and subjects are logical; the prefix is added here)
  const RETENTION = { limits: nats.RetentionPolicy.Limits, interest: nats.RetentionPolicy.Interest, workqueue: nats.RetentionPolicy.Workqueue };
  const STORAGE = { file: nats.StorageType.File, memory: nats.StorageType.Memory };
  const unlimited = -1;
  function streamConfig(def) {
    if (!def || !def.name || !Array.isArray(def.subjects) || !def.subjects.length) throw fail('BAD_STREAM', 'A stream needs a name and subjects');
    const retention = RETENTION[def.retention || 'limits'], storage = STORAGE[def.storage || 'file'];
    if (retention === undefined || storage === undefined) throw fail('BAD_STREAM', 'Bad retention or storage for stream ' + def.name);
    // JetStream refuses a dedup window longer than the stream's max age, so a short-lived stream gets a window as short as its age.
    const wanted = def.duplicateWindowMs || setting('streams.dedupWindowMs'), dedupMs = def.maxAgeMs && def.maxAgeMs < wanted ? def.maxAgeMs : wanted;
    return {
      name: streamName(def.name), subjects: def.subjects.map(qualify), retention, storage,
      num_replicas: def.replicas || 1,
      max_age: nats.nanos(def.maxAgeMs || 0),
      max_msgs_per_subject: def.maxMsgsPerSubject || unlimited,
      max_msgs: def.maxMsgs || unlimited, max_bytes: def.maxBytes || unlimited,
      duplicate_window: nats.nanos(dedupMs),
      description: def.description || '',
    };
  }
  const SAME = ['num_replicas', 'max_age', 'max_msgs_per_subject', 'max_msgs', 'max_bytes', 'duplicate_window'];
  async function streamInfo(name) {
    const m = await manager();
    try { return await m.streams.info(streamName(name)); } catch (e) { if (NOT_FOUND.test(e.message)) return null; throw e; }
  }
  // Create the stream, or update it when its limits differ; returns { name, created, updated } and does nothing when it already matches.
  async function ensureStream(def) {
    const cfg = streamConfig(def), m = await manager();
    const info = await streamInfo(def.name);
    if (!info) { await m.streams.add(cfg); return { name: cfg.name, created: true, updated: false }; }
    const have = info.config;
    const same = SAME.every(k => have[k] === cfg[k]) && (have.description || '') === cfg.description
      && have.subjects.slice().sort().join('|') === cfg.subjects.slice().sort().join('|');
    if (same) return { name: cfg.name, created: false, updated: false };
    await m.streams.update(cfg.name, Object.assign({}, have, { subjects: cfg.subjects, description: cfg.description }, ...SAME.map(k => ({ [k]: cfg[k] }))));
    return { name: cfg.name, created: false, updated: true };
  }
  async function deleteStream(name) {
    const m = await manager();
    try { await m.streams.delete(streamName(name)); return true; } catch (e) { if (NOT_FOUND.test(e.message)) return false; throw e; }
  }

  // ---- durable publish (dedup by Nats-Msg-Id) ----
  async function publishDurable(subject, env, o) {
    const id = (o && o.msgId) || validateEnvelope(env).id;
    const ack = await client().publish(qualify(subject), encode(env), { msgID: id });
    totals.durablePublished++; if (ack.duplicate) totals.durableDuplicates++;
    return { stream: ack.stream, seq: ack.seq, duplicate: !!ack.duplicate };
  }

  // ---- consumers (pull) ----
  // consumer(stream, { durable, filter, ack: 'explicit'|'none'|'all', maxDeliver })
  //   A durable name shared by several copies = one queue group over a stream (each message goes to one copy).
  const ACK = { explicit: nats.AckPolicy.Explicit, none: nats.AckPolicy.None, all: nats.AckPolicy.All };
  const wrap = m => {
    const env = decode(m);
    return env ? { env, subject: unqualify(m.subject), seq: m.seq, redelivered: !!m.redelivered, ack: () => m.ack(), nak: d => m.nak(d), term: () => m.term(), working: () => m.working() } : (m.term(), null);
  };
  async function consumer(stream, o) {
    o = o || {};
    if (!o.durable) throw fail('BAD_CONSUMER', 'A consumer needs a durable name');
    const policy = ACK[o.ack || 'explicit']; if (policy === undefined) throw fail('BAD_CONSUMER', 'Bad ack policy: ' + o.ack);
    const sname = streamName(stream), m = await manager();
    const cfg = { durable_name: o.durable, ack_policy: policy };
    if (o.filter) cfg.filter_subject = qualify(o.filter);
    if (o.filters && o.filters.length) cfg.filter_subjects = o.filters.map(qualify); // build 76: several subjects on one consumer (one owner, many slots)
    if (o.maxDeliver) cfg.max_deliver = o.maxDeliver;
    if (o.ackWaitMs) cfg.ack_wait = nats.nanos(o.ackWaitMs); // build 76: how long an unacked message waits before it is redelivered
    if (o.startSeq) { cfg.deliver_policy = nats.DeliverPolicy.StartSequence; cfg.opt_start_seq = o.startSeq; } // build 76: a takeover owner resumes from a stream sequence
    else if (o.startTimeMs) { cfg.deliver_policy = nats.DeliverPolicy.StartTime; cfg.opt_start_time = new Date(o.startTimeMs).toISOString(); } // or from a time
    await m.consumers.add(sname, cfg); // creates, or accepts the same config again
    const c = await client().consumers.get(sname, o.durable);
    let live = null;
    const self = {
      name: o.durable, stream: sname,
      async next(timeoutMs) { const m1 = await c.next({ expires: timeoutMs || setting('bus.rpcTimeoutMs') }); return m1 ? wrap(m1) : null; },
      async fetch(n, timeoutMs) {
        const it = await c.fetch({ max_messages: n, expires: timeoutMs || setting('bus.rpcTimeoutMs') }), out = [];
        for await (const m1 of it) { const w = wrap(m1); if (w) out.push(w); }
        return out;
      },
      // Push-style: handler(message) runs for each message in order; the handler (or the caller) acks. Returns stop().
      async consume(handler, copts) { // copts.maxMessages (build 76): messages in flight at once (a validator's fetch batch)
        live = await c.consume(copts && copts.maxMessages ? { max_messages: copts.maxMessages } : undefined);
        (async () => { for await (const m1 of live) { const w = wrap(m1); if (!w) continue; try { await handler(w); } catch (e) { console.error('spine consumer error:', e); } } })().catch(() => {});
        return self.close;
      },
      info: () => c.info(),
      async close() { if (live) { const l = live; live = null; try { await l.close(); } catch (_) {} } open.delete(self.close); },
      async delete() { await self.close(); return c.delete(); },
    };
    open.add(self.close);
    return self;
  }

  // ---- key-value ----
  // kv(bucket, { history, replicas, storage, ttlMs, maxValueSize, bindOnly }): get-or-create. Values are JSON records.
  async function kv(bucket, o) {
    o = o || {};
    const name = streamName(bucket);
    const k = await client().views.kv(name, Object.assign({}, o.history ? { history: o.history } : {}, o.replicas ? { replicas: o.replicas } : {},
      o.storage ? { storage: STORAGE[o.storage] } : {}, o.ttlMs ? { ttl: o.ttlMs } : {}, o.maxValueSize ? { maxValueSize: o.maxValueSize } : {}, o.bindOnly ? { bindOnly: true } : {}));
    const rec = e => ({ key: e.key, value: e.operation === 'PUT' ? JSON.parse(e.string()) : null, revision: e.revision, operation: e.operation });
    const cas = e => { if (WRONG_SEQ.test(e.message)) { const x = fail('STALE_REVISION', 'Stale revision: the value changed since it was read (' + e.message + ')'); x.cause = e; return x; } return e; };
    const handle = {
      name,
      async get(key) { const e = await k.get(key); return e && e.operation === 'PUT' ? rec(e) : null; },
      async put(key, value) { return k.put(key, JSON.stringify(value)); },
      async create(key, value) { try { return await k.create(key, JSON.stringify(value)); } catch (e) { throw cas(e); } },       // fails with STALE_REVISION if the key exists
      async update(key, value, revision) { try { return await k.update(key, JSON.stringify(value), revision); } catch (e) { throw cas(e); } }, // compare-and-set
      async delete(key) { return k.delete(key); },
      async keys(filter) { const out = []; for await (const key of await k.keys(filter || '>')) out.push(key); return out; },
      // watch(filter, cb(record)) -> stop(); delivers the last value of each matching key first, then every change
      async watch(filter, cb) {
        const w = await k.watch({ key: filter || '>' });
        (async () => { for await (const e of w) { try { cb(e.operation === 'PUT' ? rec(e) : { key: e.key, value: null, revision: e.revision, operation: e.operation }); } catch (err) { console.error('spine kv watch error:', err); } } })().catch(() => {});
        const stop = () => { open.delete(stop); w.stop(); };
        open.add(stop);
        return stop;
      },
      async destroy() { return k.destroy(); },
    };
    return handle;
  }
  async function kvExists(bucket) { // the KV bucket is the stream KV_<name>
    const m = await manager();
    try { await m.streams.info('KV_' + streamName(bucket)); return true; } catch (e) { if (NOT_FOUND.test(e.message)) return false; throw e; }
  }

  function metrics() { return Object.assign({}, totals); }
  async function close() { for (const stop of [...open]) { try { await stop(); } catch (_) {} } open.clear(); }

  return {
    nc, prefix, setting, qualify, unqualify, streamName,
    envelope: f => envelope(Object.assign({ source: defaultSource }, f)),
    publish, subscribe, request,
    ensureStream, deleteStream, streamInfo, publishDurable, consumer, kv, kvExists,
    metrics, close,
  };
}

module.exports = { createSpineBus, envelope, validateEnvelope, isEnvelope, SCHEMA_VERSION };
