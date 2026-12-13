// AMANN ASSAULT - build 74 (step 3A): the spine's JetStream streams and key-value buckets.
// One stream per PURPOSE with per-slot or per-shard subjects (CR-7, WO 13n.1, HB 4, STEP3_PROPOSALS s3). No stream is split unless
// streams.partitions is raised above 1 (default 1 = MassDrift). Every number is a setting (shared/setting-defaults.js).
//
//   purpose      kind    name (logical)      subjects (before the spine prefix)        source
//   rawInputs    stream  raw_inputs          raw_inputs                                 table s3 (subject); stream name [OURS - gap-fill]
//   inputsStore  KV      inputs              key <slotId>.<shipId>                      HB 4.2, ARC-077 (bucket = setting inputs.bucket)
//   oneOffs      stream  inputs_oneoff       inputs.oneoff.<slotId>                     HB 4.2 (name), table s3 (subject)
//   recovery     stream  combat_recovery     combat.recovery.<shardId>, 8 per subject   HB 4.1, ARC-030 [MD]
//   changes      stream  changes             change.<slotId>                            HB 4.4, ARC-078
//   maps         KV      shardmap            keys shards and slots                      HB 3.3, 4.3 (bucket = setting shardmap.bucket)
//   hotLog       stream  hot_log             value.<kind>                               table s3 (subject, "proposed"); name [OURS - gap-fill]
//
// Partitions [OURS - gap-fill] (the docs say only "default 1, raise on a measured leader limit"): with streams.partitions = N above 1 a
// stream becomes N streams named <name>_p<k> whose subjects carry a partition token, <base>.p<k>[.<key>], and subjectFor() picks k from
// the key (whole-number keys by modulo, other keys by the FNV hash). Key-value buckets are never partitioned. N = 1 gives exactly the
// table above, with no token. HB 9 lists a partition setting per stream; build 74 has the single streams.partitions.
// A stream, bucket and consumer name gets the bus prefix in front (dots as underscores): spine_prefix + '_' + name.
'use strict';
const { fnv1a } = require('./hash.js');

const PURPOSES = Object.freeze({
  rawInputs: { kind: 'stream', name: 'raw_inputs', base: 'raw_inputs', keyed: false, description: 'Gateway to validator: the client command, unchecked (table s3).' },
  oneOffs: { kind: 'stream', name: 'inputs_oneoff', base: 'inputs.oneoff', keyed: true, description: 'Validator to worker: one-off ship commands, never overwritten (HB 4.2).' },
  recovery: { kind: 'stream', name: 'combat_recovery', base: 'combat.recovery', keyed: true, description: 'Worker: the saved slice per shard and tick, last N kept (MD 13:34, ARC-030).' },
  changes: { kind: 'stream', name: 'changes', base: 'change', keyed: true, description: 'Service to worker: one change to one ship with applyAtTick (ARC-078).' },
  hotLog: { kind: 'stream', name: 'hot_log', base: 'value', keyed: true, description: 'Services to money and items: value events with unique ids (CR-15).' },
  inputsStore: { kind: 'kv', setting: 'inputs.bucket' },
  maps: { kind: 'kv', setting: 'shardmap.bucket' },
});

function partitionOf(key, partitions) {
  if (partitions <= 1) return 0;
  const n = typeof key === 'number' && Number.isInteger(key) ? Math.abs(key) : fnv1a(String(key));
  return n % partitions;
}
const partToken = k => 'p' + k;

// The subject (logical, before the prefix) a message for `key` goes to. key is the slotId, shardId or kind; absent for rawInputs
// (then pass partitionKey, for example the slot or player, so a partitioned stream still spreads).
function subjectFor(purpose, key, settings) {
  const p = PURPOSES[purpose];
  if (!p || p.kind !== 'stream') throw new Error('Not a stream purpose: ' + purpose);
  const parts = settings.get('streams.partitions');
  const out = [p.base];
  if (parts > 1) out.push(partToken(partitionOf(key === undefined ? 0 : key, parts)));
  if (p.keyed) { if (key === undefined || key === null) throw new Error(purpose + ' subjects need a key'); out.push(String(key)); }
  return out.join('.');
}

// ARC-098. [OURS - gap-fill] Older registries can reject an unknown key
// instead of returning undefined. Propagate all other lookup errors.
function storageFor(settings, purpose) {
  const key = 'streams.storage.' + purpose;
  let value;
  try { value = settings.get(key); }
  catch (err) {
    if (err.message !== 'Unknown setting: ' + key) throw err;
  }
  return value ?? settings.get('streams.storage');
}

function streamDefs(settings) {
  const g = n => settings.get(n);
  const tickMs = g('tick.ms');
  const parts = g('streams.partitions');
  const replicas = g('streams.replicas');
  const limits = {
    rawInputs: { retention: g('streams.retention'), maxAgeMs: g('rawInputs.maxAgeTicks') * tickMs },
    oneOffs: { retention: g('streams.retention'), maxAgeMs: g('inputs.oneoff.maxAgeTicks') * tickMs },
    recovery: { retention: 'limits', replicas: g('recovery.replicas'), maxMsgsPerSubject: g('recovery.keepSlices') },
    changes: { retention: 'limits', maxAgeMs: g('changes.maxAgeTicks') * tickMs },
    hotLog: { retention: g('streams.retention'), replicas: g('hotlog.replicas'), maxAgeMs: g('hotlog.maxAgeMs') },
  };
  if (g('changes.maxAgeTicks') <= g('recovery.keepSlices'))
    throw new Error('changes.maxAgeTicks (' + g('changes.maxAgeTicks') + ') must exceed recovery.keepSlices (' + g('recovery.keepSlices') + ') (HB 4.4)');
  const defs = [];
  for (const [purpose, extra] of Object.entries(limits)) {
    const p = PURPOSES[purpose];
    const common = { storage: storageFor(settings, purpose), replicas };
    for (let k = 0; k < parts; k++) {
      const base = parts > 1 ? p.base + '.' + partToken(k) : p.base;
      defs.push(Object.assign({ purpose, partition: k, name: parts > 1 ? p.name + '_' + partToken(k) : p.name,
        subjects: [p.keyed ? base + '.*' : base], description: p.description }, common, extra));
    }
  }
  return defs;
}

// [OURS - gap-fill] The first opener creates the bucket. Services and
// ensureAll must use the same options, even when a service starts first.
function kvDef(settings, purpose) {
  const p = PURPOSES[purpose];
  if (!p || p.kind !== 'kv') throw new Error('Not a KV purpose: ' + purpose);
  const prefix = purpose === 'inputsStore' ? 'inputs' : 'shardmap';
  return { purpose, bucket: settings.get(p.setting), history: settings.get(prefix + '.history'),
    replicas: settings.get(prefix + '.replicas'), storage: storageFor(settings, purpose) };
}

function kvDefs(settings) {
  return [kvDef(settings, 'inputsStore'), kvDef(settings, 'maps')];
}

function openBucket(bus, purpose, get = bus.setting) {
  const def = kvDef({ get }, purpose);
  return bus.kv(def.bucket, def);
}

// Create or update every stream and bucket. Idempotent: a second call changes nothing.
// Returns { streams: [{ purpose, name, created, updated }], kv: [{ purpose, bucket, created }] }.
async function ensureAll(bus) {
  const settings = { get: bus.setting };
  const out = { streams: [], kv: [] };
  for (const def of streamDefs(settings)) {
    const r = await bus.ensureStream(def);
    out.streams.push({ purpose: def.purpose, name: r.name, created: r.created, updated: r.updated });
  }
  for (const def of kvDefs(settings)) {
    const existed = await bus.kvExists(def.bucket);
    await bus.kv(def.bucket, def); // get-or-create; an existing bucket keeps its limits
    out.kv.push({ purpose: def.purpose, bucket: bus.streamName(def.bucket), created: !existed });
  }
  return out;
}

// Delete every stream and bucket ensureAll made (tests, and "start a new world").
async function deleteAll(bus) {
  const settings = { get: bus.setting };
  for (const def of streamDefs(settings)) await bus.deleteStream(def.name);
  for (const def of kvDefs(settings)) { if (await bus.kvExists(def.bucket)) await (await bus.kv(def.bucket, { bindOnly: true })).destroy(); }
}

module.exports = { PURPOSES, streamDefs, kvDefs, openBucket, ensureAll, deleteAll, subjectFor, partitionOf };
