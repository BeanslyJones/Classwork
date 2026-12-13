'use strict';
// Build 74: the spine streams (spine/streams.js). Run from this folder:  node streams.test.js
// Needs NATS with JetStream at 127.0.0.1:4222; SKIPs with a message when none answers. Every stream and bucket made is deleted at the end.
const test = require('node:test'), assert = require('node:assert/strict');
const S = require('../shared/setting-defaults.js');
const { ensureAll, deleteAll, streamDefs, kvDefs, subjectFor, partitionOf } = require('./streams.js');
const { setup } = require('./testkit.js');

test('the stream table: names, subjects, limits (no server needed)', () => {
  const defs = Object.fromEntries(streamDefs(S).map(d => [d.purpose, d]));
  assert.deepEqual(Object.keys(defs).sort(), ['changes', 'hotLog', 'oneOffs', 'rawInputs', 'recovery']);
  assert.deepEqual([defs.rawInputs.name, defs.rawInputs.subjects], ['raw_inputs', ['raw_inputs']]);
  assert.deepEqual([defs.oneOffs.name, defs.oneOffs.subjects], ['inputs_oneoff', ['inputs.oneoff.*']]);
  assert.deepEqual([defs.recovery.name, defs.recovery.subjects, defs.recovery.maxMsgsPerSubject], ['combat_recovery', ['combat.recovery.*'], 8]);
  assert.deepEqual([defs.changes.name, defs.changes.subjects], ['changes', ['change.*']]);
  assert.deepEqual([defs.hotLog.name, defs.hotLog.subjects], ['hot_log', ['value.*']]);
  assert.equal(defs.oneOffs.maxAgeMs, 133 * 75); assert.equal(defs.changes.maxAgeMs, 16 * 75);
  assert.equal(defs.recovery.storage, 'memory');
  assert.equal(subjectFor('recovery', 3, S), 'combat.recovery.3');
  assert.equal(subjectFor('changes', 4095, S), 'change.4095');
  assert.equal(subjectFor('oneOffs', 7, S), 'inputs.oneoff.7');
  assert.equal(subjectFor('rawInputs', undefined, S), 'raw_inputs');
  assert.equal(subjectFor('hotLog', 'money', S), 'value.money');
  assert.throws(() => subjectFor('recovery', undefined, S), /need a key/);
  assert.throws(() => subjectFor('maps', 1, S), /Not a stream/);
});
test('changes.maxAgeTicks must exceed recovery.keepSlices', () => {
  const get = n => n === 'changes.maxAgeTicks' ? 8 : S.get(n);
  assert.throws(() => streamDefs({ get }), /must exceed recovery.keepSlices/);
});
test('partitionOf: 1 partition is always 0; whole numbers go by modulo; other keys by hash, stable', () => {
  assert.equal(partitionOf(99, 1), 0); assert.equal(partitionOf(7, 4), 3); assert.equal(partitionOf('money', 4), partitionOf('money', 4));
  assert.ok(partitionOf('money', 4) >= 0 && partitionOf('money', 4) < 4);
});

const storageDefaults = {
  rawInputs: 'memory', oneOffs: 'memory', recovery: 'memory', changes: 'memory',
  inputsStore: 'memory', hotLog: 'file', maps: 'file',
};

test('83.9 NATS: JetStream reports the expected storage for each stream and KV bucket', async t => {
  const k = await setup(); if (!k) return t.skip('no NATS with JetStream at 127.0.0.1:4222');
  try {
    const manager = await k.bus.nc.jetstreamManager();
    const { streams, kv } = await ensureAll(k.bus);
    const actual = {};
    for (const { purpose, name } of streams) actual[purpose] = (await manager.streams.info(name)).config.storage;
    for (const { purpose, bucket } of kv) actual[purpose] = (await manager.streams.info('KV_' + bucket)).config.storage;
    assert.deepEqual(actual, storageDefaults);
  } finally {
    try { await deleteAll(k.bus); } finally { await k.close(); }
  }
});

test('83.9 a storage override affects only its purpose, including every partition', () => {
  for (const [purpose, value] of Object.entries(storageDefaults)) {
    const override = value === 'memory' ? 'file' : 'memory';
    const settings = { get(name) {
      if (name === 'streams.partitions') return 3;
      if (name === 'streams.storage.' + purpose) return override;
      if (name === 'streams.storage') throw Error('Unexpected legacy fallback');
      return S.get(name);
    } };
    const defs = [...streamDefs(settings), ...kvDefs(settings)];
    for (const d of defs) assert.equal(d.storage, d.purpose === purpose ? override : storageDefaults[d.purpose], d.name || d.bucket);
  }
});

test('83.9 only missing purpose settings fall back to legacy storage', () => {
  const settings = { get(name) {
    if (name === 'streams.storage') return 'memory';
    if (name === 'streams.storage.hotLog') return undefined;
    if (name === 'streams.storage.maps') throw Error('Unknown setting: ' + name);
    return S.get(name);
  } };
  const defs = [...streamDefs(settings), ...kvDefs(settings)];
  assert.deepEqual(Object.fromEntries(defs.map(d => [d.purpose, d.storage])),
    { ...storageDefaults, hotLog: 'memory', maps: 'memory' });
  const get = name => {
    if (name === 'streams.storage.maps') throw Error('Registry unavailable');
    return S.get(name);
  };
  assert.throws(() => kvDefs({ get }), /Registry unavailable/);
});

test('NATS: ensureAll twice is a no-op the second time; deleteAll removes everything', async t => {
  const k = await setup(); if (!k) return t.skip('no NATS with JetStream at 127.0.0.1:4222');
  try {
    const one = await ensureAll(k.bus);
    assert.equal(one.streams.length, 5); assert.equal(one.kv.length, 2);
    assert.ok(one.streams.every(s => s.created && !s.updated) && one.kv.every(b => b.created));
    const two = await ensureAll(k.bus);
    assert.ok(two.streams.every(s => !s.created && !s.updated), JSON.stringify(two.streams));
    assert.ok(two.kv.every(b => !b.created));
    const info = await k.bus.streamInfo('combat_recovery');
    assert.equal(info.config.storage, 'memory'); assert.equal(info.config.max_msgs_per_subject, 8); assert.deepEqual(info.config.subjects, [k.bus.qualify('combat.recovery.*')]);
    assert.ok(await k.bus.kvExists('shardmap') && await k.bus.kvExists('inputs'));
  } finally { await deleteAll(k.bus); }
  try { assert.equal(await k.bus.streamInfo('combat_recovery'), null); assert.equal(await k.bus.kvExists('shardmap'), false); } finally { await k.close(); }
});

test('NATS: the recovery stream keeps only 8 per shard subject after 12 publishes', async t => {
  const k = await setup({ settings: { 'streams.storage': 'memory' } }); if (!k) return t.skip('no NATS with JetStream at 127.0.0.1:4222');
  try {
    await ensureAll(k.bus);
    const subj = subjectFor('recovery', 5, k.registry), other = subjectFor('recovery', 6, k.registry);
    for (let tick = 1; tick <= 12; tick++) await k.bus.publishDurable(subj, k.bus.envelope({ id: 'rec.5.' + tick, tick, body: { shard: 5 } }));
    await k.bus.publishDurable(other, k.bus.envelope({ id: 'rec.6.1', tick: 1, body: { shard: 6 } }));
    const info = await k.bus.streamInfo('combat_recovery');
    assert.equal(info.state.messages, 9, '8 for shard 5 and 1 for shard 6');
    const c = await k.bus.consumer('combat_recovery', { durable: 'loader', filter: subj });
    const got = await c.fetch(12, 1000);
    assert.deepEqual(got.map(m => m.env.tick), [5, 6, 7, 8, 9, 10, 11, 12], 'the last eight ticks, oldest first');
    await c.delete();
  } finally { await deleteAll(k.bus); await k.close(); }
});

test('NATS: change.<slot> receives, and a consumer filtered to one slot sees only that slot', async t => {
  const k = await setup({ settings: { 'streams.storage': 'memory' } }); if (!k) return t.skip('no NATS with JetStream at 127.0.0.1:4222');
  try {
    await ensureAll(k.bus);
    const a = k.bus.envelope({ id: 'chg-1', source: 'crew#1', tick: 10, applyAtTick: 12, slot: 17, ship: 3, body: { change: 'station-empty' } });
    await k.bus.publishDurable(subjectFor('changes', 17, k.registry), a);
    assert.equal((await k.bus.publishDurable(subjectFor('changes', 17, k.registry), a)).duplicate, true, 'a repeated packet id is dropped');
    await k.bus.publishDurable(subjectFor('changes', 18, k.registry), k.bus.envelope({ id: 'chg-2', slot: 18, body: {} }));
    const c = await k.bus.consumer('changes', { durable: 'worker-slot-17', filter: 'change.17' });
    const got = await c.fetch(2, 1000);
    assert.equal(got.length, 1); assert.equal(got[0].env.applyAtTick, 12); assert.equal(got[0].subject, 'change.17');
    await c.delete();
  } finally { await deleteAll(k.bus); await k.close(); }
});

test('NATS: one-offs, raw inputs and the hot log get their subjects; hot-log duplicate ids are rejected', async t => {
  const k = await setup({ settings: { 'streams.storage': 'memory' } }); if (!k) return t.skip('no NATS with JetStream at 127.0.0.1:4222');
  try {
    await ensureAll(k.bus);
    assert.equal((await k.bus.publishDurable('raw_inputs', k.bus.envelope({ id: 'raw1', body: { cmd: 'dodge' } }))).duplicate, false);
    assert.equal((await k.bus.publishDurable(subjectFor('oneOffs', 9, k.registry), k.bus.envelope({ id: 'oo1', slot: 9, body: {} }))).duplicate, false);
    const ev = k.bus.envelope({ id: 'pay.life42.1', body: { amount: 5 } });
    assert.equal((await k.bus.publishDurable(subjectFor('hotLog', 'money', k.registry), ev)).duplicate, false);
    assert.equal((await k.bus.publishDurable(subjectFor('hotLog', 'money', k.registry), ev)).duplicate, true);
    assert.equal((await k.bus.streamInfo('hot_log')).state.messages, 1);
    assert.equal((await k.bus.streamInfo('raw_inputs')).state.messages, 1);
  } finally { await deleteAll(k.bus); await k.close(); }
});

test('NATS: streams.partitions = 3 splits each stream into three with partitioned subjects', async t => {
  const k = await setup({ settings: { 'streams.storage': 'memory', 'streams.partitions': 3 } }); if (!k) return t.skip('no NATS with JetStream at 127.0.0.1:4222');
  try {
    const r = await ensureAll(k.bus);
    assert.equal(r.streams.length, 15); assert.equal(r.kv.length, 2, 'key-value buckets are never partitioned');
    const subj = subjectFor('recovery', 7, k.registry);
    assert.equal(subj, 'combat.recovery.p1.7'); // 7 mod 3
    await k.bus.publishDurable(subj, k.bus.envelope({ id: 'p1', body: {} }));
    assert.equal((await k.bus.streamInfo('combat_recovery_p1')).state.messages, 1);
    assert.equal((await k.bus.streamInfo('combat_recovery_p0')).state.messages, 0);
  } finally { await deleteAll(k.bus); await k.close(); }
});

for (const first of ['service', 'ensureAll']) {
  for (const override of [false, true]) {
    test('83.9 NATS: ' + first + ' first preserves both bucket backends, overrides=' + override, async t => {
      const { openInputsStore } = require('./inputs.js');
      const { createMaps } = require('./maps.js');
      const settings = override ? {
        'streams.storage.inputsStore': 'file', 'streams.storage.maps': 'memory',
        'inputs.bucket': 'custom_inputs', 'shardmap.bucket': 'custom_maps',
      } : {};
      const k = await setup({ settings }); if (!k) return t.skip('no NATS with JetStream at 127.0.0.1:4222');
      const { bus } = k;
      try {
        const manager = await bus.nc.jetstreamManager();
        async function check() {
          const storage = async key => (await manager.streams.info('KV_' + bus.streamName(bus.setting(key)))).config.storage;
          assert.deepEqual([await storage('inputs.bucket'), await storage('shardmap.bucket')],
            override ? ['file', 'memory'] : ['memory', 'file']);
        }
        async function openServices() {
          await openInputsStore(bus);
          await createMaps({ bus }).getMapVersion();
        }
        if (first === 'service') await openServices(); else await ensureAll(bus);
        await check();
        if (first === 'service') await ensureAll(bus); else await openServices();
        await check();
      } finally {
        try { await deleteAll(bus); } finally { await k.close(); }
      }
    });
  }
}

test('83.9 the map watcher and map reader respect the gateway bucket settings', async () => {
  const { createMaps, openMapBucket } = require('./maps.js');
  const bus = {
    setting: S.get,
    async kv(name, options) {
      assert.equal(name, 'gateway_maps');
      assert.equal(options.storage, 'memory');
      return { get: async () => null };
    },
  };
  const bucketSetting = key => key === 'shardmap.bucket' ? 'gateway_maps' :
    key === 'streams.storage.maps' ? 'memory' : S.get(key);
  await openMapBucket(bus, bucketSetting);
  await createMaps({ bus, bucketSetting }).getMapVersion();
});
