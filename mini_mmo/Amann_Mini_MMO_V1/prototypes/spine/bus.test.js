'use strict';
// Build 74: the spine bus interface (spine/bus.js). Run from this folder:  node bus.test.js   (or node --test bus.test.js)
// The NATS parts need a server with JetStream at 127.0.0.1:4222 and SKIP, with a message, when none answers.
const test = require('node:test'), assert = require('node:assert/strict');
const { envelope, validateEnvelope, isEnvelope, createSpineBus } = require('./bus.js');
const { setup, until } = require('./testkit.js');

test('envelope: all ARC-079 fields, optional ones left out when absent', () => {
  const e = envelope({ id: 'a1', source: 'validator#1', tick: 7, applyAtTick: 9, slot: 12, ship: 5, body: { x: 1 } });
  assert.deepEqual(e, { id: 'a1', source: 'validator#1', schema: 1, tick: 7, applyAtTick: 9, slot: 12, ship: 5, body: { x: 1 } });
  const min = envelope({ id: 'a2', source: 's', body: null });
  assert.deepEqual(Object.keys(min).sort(), ['body', 'id', 'schema', 'source']);
  assert.ok(isEnvelope(e));
});
test('validateEnvelope rejects a missing id, source or schema, and bad optional fields', () => {
  const ok = { id: 'x', source: 's', schema: 1, body: {} };
  assert.equal(validateEnvelope(ok), ok);
  for (const bad of [
    { ...ok, id: undefined }, { ...ok, id: '' }, { ...ok, source: undefined }, { ...ok, source: 3 }, { ...ok, schema: undefined },
    { ...ok, schema: 0 }, { ...ok, schema: '1' }, { ...ok, tick: -1 }, { ...ok, tick: 1.5 }, { ...ok, applyAtTick: 'x' }, { ...ok, slot: -2 },
    { ...ok, ship: {} }, { id: 'x', source: 's', schema: 1 }, null, 'text', [],
  ]) assert.throws(() => validateEnvelope(bad), e => e.code === 'BAD_ENVELOPE', JSON.stringify(bad));
  assert.throws(() => envelope({ source: 's', body: 1 }), e => e.code === 'BAD_ENVELOPE');
});
test('createSpineBus needs a connection and a valid prefix', () => {
  assert.throws(() => createSpineBus({}), e => e.code === 'NO_CONNECTION');
  assert.throws(() => createSpineBus({ nc: {}, prefix: 'bad prefix!' }), e => e.code === 'BAD_PREFIX');
  const b = createSpineBus({ nc: {} });
  assert.equal(b.prefix, 'amann.spine', 'the default prefix never collides with amann.assault');
  assert.equal(b.qualify('a.b'), 'amann.spine.a.b'); assert.equal(b.qualify('_INBOX.x'), '_INBOX.x'); assert.equal(b.unqualify('amann.spine.a.b'), 'a.b');
  assert.equal(b.streamName('combat_recovery'), 'amann_spine_combat_recovery');
});

test('NATS: publish/subscribe/request carry envelopes; a bad envelope is refused and bad inbound is dropped', async t => {
  const k = await setup(); if (!k) return t.skip('no NATS with JetStream at 127.0.0.1:4222');
  try {
    const got = []; const stop = k.bus.subscribe('t.hello', (env, subject) => got.push([env, subject]));
    k.bus.publish('t.hello', k.bus.envelope({ id: 'h1', body: { hi: 1 } }));
    assert.throws(() => k.bus.publish('t.hello', { id: 'nope' }), e => e.code === 'BAD_ENVELOPE');
    k.raw.nc.publish(k.bus.qualify('t.hello'), new TextEncoder().encode('not json'));
    assert.ok(await until(() => got.length === 1 && k.bus.metrics().invalidReceived === 1));
    assert.equal(got[0][1], 't.hello'); assert.equal(got[0][0].body.hi, 1); assert.equal(got[0][0].source, 'test#1');
    stop();
    k.bus.subscribe('t.ask', (env, s, ctx) => ctx.respond(k.bus.envelope({ id: 'r-' + env.id, body: { twice: env.body.n * 2 } })));
    const r = await k.bus.request('t.ask', k.bus.envelope({ id: 'q1', body: { n: 21 } }), 1000);
    assert.equal(r.body.twice, 42); assert.equal(r.id, 'r-q1');
  } finally { await k.close(); }
});

test('NATS: a queue group gives each message to exactly one subscriber', async t => {
  const k = await setup(); if (!k) return t.skip('no NATS with JetStream at 127.0.0.1:4222');
  try {
    const a = [], b = [], plain = [];
    k.bus.subscribe('t.work', e => a.push(e.id), { queue: 'validators' });
    k.bus.subscribe('t.work', e => b.push(e.id), { queue: 'validators' });
    k.bus.subscribe('t.work', e => plain.push(e.id)); // no group: hears everything
    const total = 20;
    await k.raw.nc.flush();
    for (let i = 0; i < total; i++) k.bus.publish('t.work', k.bus.envelope({ id: 'w' + i, body: i }));
    assert.ok(await until(() => a.length + b.length === total && plain.length === total));
    assert.equal(new Set([...a, ...b]).size, total, 'no message twice, none lost');
    assert.ok(a.length > 0 && b.length > 0, 'the work is shared: ' + a.length + ' / ' + b.length);
  } finally { await k.close(); }
});

test('NATS: durable publish drops a repeated msgId; a consumer gets the rest in order', async t => {
  const k = await setup(); if (!k) return t.skip('no NATS with JetStream at 127.0.0.1:4222');
  try {
    await k.bus.ensureStream({ name: 'dur', subjects: ['dur.*'], storage: 'memory' });
    const first = await k.bus.publishDurable('dur.a', k.bus.envelope({ id: 'e1', body: { n: 1 } }));
    const again = await k.bus.publishDurable('dur.a', k.bus.envelope({ id: 'e1', body: { n: 1 } }));
    assert.equal(first.duplicate, false); assert.equal(again.duplicate, true); assert.equal(again.seq, first.seq);
    const other = await k.bus.publishDurable('dur.a', k.bus.envelope({ id: 'zzz', body: { n: 99 } }), { msgId: 'e1' }); // msgId overrides the envelope id
    assert.equal(other.duplicate, true);
    for (let n = 2; n <= 5; n++) await k.bus.publishDurable('dur.a', k.bus.envelope({ id: 'e' + n, body: { n } }));
    assert.equal((await k.bus.streamInfo('dur')).state.messages, 5, 'five distinct ids stored once each');
    assert.equal(k.bus.metrics().durableDuplicates, 2);

    const c = await k.bus.consumer('dur', { durable: 'reader', filter: 'dur.a' });
    const msgs = await c.fetch(5, 1500);
    assert.deepEqual(msgs.map(m => m.env.body.n), [1, 2, 3, 4, 5]);
    assert.equal(msgs[0].subject, 'dur.a');
    for (const m of msgs) await m.ack();
    assert.equal((await c.next(1000)), null, 'nothing left');
    // consume(): push-style delivery, in order, to a handler
    await k.bus.publishDurable('dur.a', k.bus.envelope({ id: 'e6', body: { n: 6 } }));
    await k.bus.publishDurable('dur.a', k.bus.envelope({ id: 'e7', body: { n: 7 } }));
    const seen = []; await c.consume(async m => { seen.push(m.env.body.n); await m.ack(); });
    assert.ok(await until(() => seen.length === 2)); assert.deepEqual(seen, [6, 7]);
    await c.delete();
  } finally { await k.bus.deleteStream('dur'); await k.close(); }
});

test('NATS: two copies of one durable consumer share the work (shared durable = queue group for streams)', async t => {
  const k = await setup(); if (!k) return t.skip('no NATS with JetStream at 127.0.0.1:4222');
  try {
    await k.bus.ensureStream({ name: 'share', subjects: ['share'], storage: 'memory' });
    for (let i = 0; i < 10; i++) await k.bus.publishDurable('share', k.bus.envelope({ id: 's' + i, body: i }));
    const c1 = await k.bus.consumer('share', { durable: 'validators' }), c2 = await k.bus.consumer('share', { durable: 'validators' });
    const got = [];
    for (const c of [c1, c2]) for (const m of await c.fetch(5, 1000)) { got.push(m.env.id); await m.ack(); }
    assert.equal(new Set(got).size, 10, 'each of the ten messages went to one copy');
    await c1.delete();
  } finally { await k.bus.deleteStream('share'); await k.close(); }
});

test('NATS: ensureStream is idempotent and updates a changed limit; kv compare-and-set', async t => {
  const k = await setup(); if (!k) return t.skip('no NATS with JetStream at 127.0.0.1:4222');
  const bucket = 'kvt';
  try {
    const def = { name: 'ens', subjects: ['ens.*'], storage: 'memory', maxMsgsPerSubject: 3 };
    assert.deepEqual(await k.bus.ensureStream(def), { name: k.bus.streamName('ens'), created: true, updated: false });
    assert.deepEqual(await k.bus.ensureStream(def), { name: k.bus.streamName('ens'), created: false, updated: false });
    assert.equal((await k.bus.ensureStream({ ...def, maxMsgsPerSubject: 5 })).updated, true);
    const kv = await k.bus.kv(bucket, { history: 3 });
    const r1 = await kv.create('a', { v: 1 });
    await assert.rejects(kv.create('a', { v: 1 }), e => e.code === 'STALE_REVISION');
    const r2 = await kv.update('a', { v: 2 }, r1);
    await assert.rejects(kv.update('a', { v: 3 }, r1), e => e.code === 'STALE_REVISION');
    assert.deepEqual(await kv.get('a'), { key: 'a', value: { v: 2 }, revision: r2, operation: 'PUT' });
    assert.deepEqual(await kv.keys(), ['a']);
    await kv.destroy();
  } finally { await k.bus.deleteStream('ens'); await k.close(); }
});
