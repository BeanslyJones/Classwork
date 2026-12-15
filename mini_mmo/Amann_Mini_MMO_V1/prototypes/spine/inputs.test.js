'use strict';
// Build 76: inputs, validators, inputs store, one-offs (spine/inputs.js). Run from this folder:  node inputs.test.js
// Needs NATS with JetStream at 127.0.0.1:4222; the NATS tests SKIP with a message when none answers. Every stream and bucket made is deleted.
const test = require('node:test'), assert = require('node:assert/strict');
const { ensureAll, deleteAll } = require('./streams.js');
const { createMaps } = require('./maps.js');
const I = require('./inputs.js');
const { setup, until, wait } = require('./testkit.js');

const skip = t => t.skip('no NATS with JetStream at 127.0.0.1:4222');
// A world: all spine streams (memory storage), the two ingress streams, a bus with these settings.
async function world(settings) {
  const k = await setup({ settings: Object.assign({ 'streams.storage': 'memory', 'validator.ackWaitMs': 500, 'validator.nakDelayMs': 100 }, settings) });
  if (!k) return null;
  await ensureAll(k.bus); await I.ensureIngressStreams(k.bus);
  const maps = createMaps({ bus: k.bus });
  const w = { k, bus: k.bus, maps, validators: [] };
  w.validator = o => { const v = I.createValidator(Object.assign({ bus: k.bus, owns: async () => true }, o)); w.validators.push(v); return v; };
  w.messages = async (stream, filter, n) => { // read what a stream holds (a probe consumer; one wait of the pull expiry)
    const c = await k.bus.consumer(stream, { durable: 'probe' + Math.random().toString(36).slice(2, 8), filter, ack: 'none' });
    try { return await c.fetch(n || 1000); } finally { await c.delete().catch(() => {}); }
  };
  w.count = async stream => (await k.bus.streamInfo(stream)).state.messages;
  w.done = async () => {
    for (const v of w.validators) await v.stop().catch(() => {});
    await deleteAll(k.bus); await I.deleteIngressStreams(k.bus); await k.close();
  };
  return w;
}
const raw = (player, clientSeq, kind, extra) => Object.assign({ player, ship: 's1', kind, payload: { steer: 0.5 }, clientSeq }, extra);

test('(a) a raw input is validated and lands in the inputs store at <slot>.<ship>; latest wins, the revision rises', async t => {
  const w = await world(); if (!w) return skip(t);
  try {
    const v = w.validator(); await v.start();
    const slot = w.maps.slotOf('alice');
    await I.publishRawInput(w.bus, raw('alice', 1, 'controls', { payload: { steer: 0.25, throttle: 1 } }));
    const kv = await I.openInputsStore(w.bus);
    assert.ok(await until(async () => await I.readInput(kv, slot, 's1'), 3000), 'the input arrived');
    const first = await I.readInput(kv, slot, 's1');
    assert.deepEqual(first.value, { seq: 1, controls: { steer: 0.25, throttle: 1 }, player: 'alice' });
    assert.deepEqual(await kv.keys(), [slot + '.s1'], 'key is <slotId>.<shipId>');
    await I.publishRawInput(w.bus, raw('alice', 2, 'controls', { payload: { steer: -0.5, throttle: 0 } }));
    assert.ok(await until(async () => (await I.readInput(kv, slot, 's1')).value.seq === 2, 3000));
    const second = await I.readInput(kv, slot, 's1');
    assert.deepEqual(second.value.controls, { steer: -0.5, throttle: 0 }); assert.ok(second.rev > first.rev, 'revision rises');
    // an OLDER clientSeq that arrives later does not replace the newer one (CAS on the seq)
    await assert.rejects(I.publishRawInput(w.bus, raw('alice', 1.5, 'controls')), e => e.code === 'BAD_INPUT'); // not a whole number: refused at the gateway
    await I.publishRawInput(w.bus, raw('alice', 0, 'controls', { payload: { steer: 9 } }));
    assert.ok(await until(() => v.metrics().stale === 1, 3000), 'the older input was skipped');
    assert.equal((await I.readInput(kv, slot, 's1')).value.seq, 2); assert.equal((await I.readInput(kv, slot, 's1')).rev, second.rev);
    assert.equal(await I.readInput(kv, slot, 'nobody'), null);
    assert.equal(v.metrics().accepted, 3); assert.equal(v.metrics().rejected, 0);
  } finally { await w.done(); }
});

test('(b) two validator copies on one durable consumer: 200 inputs, each handled exactly once, none lost', async t => {
  const w = await world(); if (!w) return skip(t);
  try {
    const handled = new Map();
    const hooks = { afterDownstream: async info => { handled.set(info.env.id, (handled.get(info.env.id) || 0) + 1); } };
    const a = w.validator({ hooks }), b = w.validator({ hooks });
    await a.start(); await b.start();
    const total = 200, players = 20;
    for (let n = 0; n < total; n++) await I.publishRawInput(w.bus, raw('p' + (n % players), Math.floor(n / players), 'dodge', { ship: 'x' + (n % players) }));
    assert.ok(await until(() => a.metrics().received + b.metrics().received >= total, 10000), 'all arrived');
    await wait(200);
    assert.equal(a.metrics().accepted + b.metrics().accepted, total); assert.equal(handled.size, total, 'none lost');
    assert.ok([...handled.values()].every(c => c === 1), 'no input handled twice');
    assert.equal(a.metrics().received + b.metrics().received, total, 'each message went to one copy');
    assert.equal(await w.count('inputs_oneoff'), total); assert.equal(await w.count('anticheat'), 0);
    assert.equal(a.metrics().errors + b.metrics().errors, 0);
  } finally { await w.done(); }
});

test('(c) a resent input with the same clientSeq dedups', async t => {
  const w = await world(); if (!w) return skip(t);
  try {
    const first = await I.publishRawInput(w.bus, raw('carol', 7, 'dodge')), again = await I.publishRawInput(w.bus, raw('carol', 7, 'dodge'));
    assert.equal(first.duplicate, false); assert.equal(again.duplicate, true); assert.equal(again.seq, first.seq);
    assert.equal(await w.count('raw_inputs'), 1);
    const v = w.validator(); await v.start();
    assert.ok(await until(() => v.metrics().accepted === 1, 3000)); await wait(150);
    assert.equal(await w.count('inputs_oneoff'), 1); assert.equal(v.metrics().received, 1);
    await assert.rejects(I.publishRawInput(w.bus, raw('carol', undefined, 'dodge')), e => e.code === 'BAD_INPUT');
    await assert.rejects(I.publishRawInput(w.bus, raw('', 1, 'dodge')), e => e.code === 'BAD_INPUT');
  } finally { await w.done(); }
});

test('(d) rate flood, ownership, schema and oversize are rejected to anticheat.rejected with a reason', async t => {
  const w = await world({ 'validator.burst': 5, 'validator.maxInputsPerSec': 1, 'validator.rateWindowMs': 1000 }); if (!w) return skip(t);
  try {
    const frozen = 1000000; // the clock never moves, so the bucket never refills: exactly `burst` inputs get through
    const v = w.validator({ now: () => frozen, owns: async (player, ship) => ship !== 'stolen' }); await v.start();
    for (let n = 0; n < 12; n++) await I.publishRawInput(w.bus, raw('flooder', n, 'dodge'));
    await I.publishRawInput(w.bus, raw('dave', 0, 'dodge', { ship: 'stolen' }));                        // ownership
    await I.publishRawInput(w.bus, raw('erin', 0, 'teleport'));                                          // schema: unknown kind
    await I.publishRawInput(w.bus, raw('frank', 0, 'controls', { ship: undefined }));                    // schema: a control needs a ship
    await I.publishRawInput(w.bus, raw('gina', 0, 'dodge', { payload: { junk: 'x'.repeat(5000) } }));   // oversize
    await w.bus.publishDurable('raw_inputs', w.bus.envelope({ id: 'in.hank.0', slot: w.maps.slotOf('hank') + 1, ship: 's1', body: { player: 'hank', kind: 'dodge', payload: {}, clientSeq: 0 } })); // schema: wrong slot
    await w.bus.publishDurable('raw_inputs', w.bus.envelope({ id: 'junk.1', body: 'not an object' }));  // schema: body
    assert.ok(await until(() => v.metrics().received === 18, 5000), JSON.stringify(v.metrics()));
    await wait(150);
    const m = v.metrics();
    assert.equal(m.accepted, 5 + 0, 'only the burst of the flooder got through'); assert.equal(m.byReason.rate, 7);
    assert.deepEqual([m.byReason.ownership, m.byReason.schema, m.byReason.oversize], [1, 4, 1]);
    const rows = (await w.messages('anticheat', 'anticheat.rejected', 100)).map(r => r.env);
    assert.equal(rows.length, 13); assert.ok(rows.every(r => typeof r.body.reason === 'string' && r.body.reason && r.id.startsWith('rej.')));
    assert.equal(rows.filter(r => r.body.reason === 'rate').length, 7); assert.ok(rows.filter(r => r.body.reason === 'rate').every(r => r.body.player === 'flooder' && r.body.check === 'rate'));
    assert.equal(rows.find(r => r.body.player === 'dave').body.reason, 'ownership');
    assert.equal(rows.find(r => r.body.player === 'gina').body.reason, 'oversize');
    assert.equal(await w.count('inputs_oneoff'), 5, 'rejected inputs reached no worker stream');
  } finally { await w.done(); }
});

test('(e) a one-off goes to inputs.oneoff.<slot> with a unique id; a service action to svc.<service>.<action>', async t => {
  const w = await world(); if (!w) return skip(t);
  try {
    const v = w.validator(); await v.start();
    const slot = w.maps.slotOf('ivy');
    await I.publishRawInput(w.bus, raw('ivy', 1, 'dodge')); await I.publishRawInput(w.bus, raw('ivy', 2, 'release'));
    await I.publishRawInput(w.bus, raw('ivy', 3, 'launch', { ship: undefined, payload: { hangar: 'h1' } }));
    await I.publishRawInput(w.bus, raw('ivy', 4, 'take-station', { payload: { station: 'gun1' } }));
    assert.ok(await until(() => v.metrics().accepted === 4, 3000)); await wait(150);
    const oo = await w.messages('inputs_oneoff', 'inputs.oneoff.*', 100);
    assert.deepEqual(oo.map(m => m.subject), ['inputs.oneoff.' + slot, 'inputs.oneoff.' + slot]);
    assert.equal(new Set(oo.map(m => m.env.id)).size, 2, 'unique ids'); assert.deepEqual(oo.map(m => m.env.body.kind), ['dodge', 'release']);
    assert.ok(oo.every(m => m.env.slot === slot && m.env.ship === 's1' && m.env.body.player === 'ivy'));
    const sv = await w.messages('svc_actions', 'svc.*.*', 100);
    assert.deepEqual(sv.map(m => m.subject), ['svc.hangar.launch', 'svc.crew.take-station']);
    assert.equal(sv[0].env.body.service, 'hangar'); assert.deepEqual(sv[0].env.body.payload, { hangar: 'h1' }); assert.equal(sv[0].env.ship, undefined);
    assert.equal(await w.count('anticheat'), 0);
    assert.equal(v.metrics().oneoff, 2); assert.equal(v.metrics().service, 2);
  } finally { await w.done(); }
});

test('(f) a validator that dies after the downstream write but before the ack: the input replays and is not written twice', async t => {
  const w = await world(); if (!w) return skip(t);
  try {
    // one-off: the replay's publish is dropped by msgId; continuous: the replay is skipped by the clientSeq compare (revision unchanged)
    const dying = w.validator({ hooks: { afterDownstream: async () => 'crash' } }); await dying.start();
    const slot = w.maps.slotOf('jo');
    await I.publishRawInput(w.bus, raw('jo', 1, 'dodge'));
    assert.ok(await until(() => dying.crashed, 3000), 'the first copy died before acking');
    assert.equal(await w.count('inputs_oneoff'), 1, 'its downstream write had happened');
    const heir = w.validator(); await heir.start();
    assert.ok(await until(() => heir.metrics().received === 1, 5000), 'the unacked input was redelivered to the next copy');
    await wait(150);
    assert.equal(heir.metrics().duplicates, 1, 'the write was recognised as a repeat'); assert.equal(await w.count('inputs_oneoff'), 1, 'still one');
    assert.ok(await until(async () => (await (await w.k.raw.nc.jetstreamManager()).consumers.info(w.bus.streamName('raw_inputs'), 'validators')).num_ack_pending === 0, 3000), 'now acked');
    await heir.stop();
    // continuous
    const dying2 = w.validator({ hooks: { afterDownstream: async () => 'crash' } }); await dying2.start();
    await I.publishRawInput(w.bus, raw('jo', 2, 'controls', { payload: { steer: 1 } }));
    assert.ok(await until(() => dying2.crashed, 3000));
    const kv = await I.openInputsStore(w.bus), before = await I.readInput(kv, slot, 's1');
    assert.equal(before.value.seq, 2);
    const heir2 = w.validator(); await heir2.start();
    assert.ok(await until(() => heir2.metrics().received === 1, 5000));
    await wait(150);
    assert.equal(heir2.metrics().stale, 1); assert.equal((await I.readInput(kv, slot, 's1')).rev, before.rev, 'no second write');
    // the crashed copy never touches anything again
    assert.equal(dying.metrics().received, 1); assert.equal(dying2.metrics().received, 1);
  } finally { await w.done(); }
});

test('(i) custom checks, a readSlice stub, and a check list that names a missing check or needs an owns function', async t => {
  assert.throws(() => I.createValidator({ bus: { setting: n => require('../shared/setting-defaults.js').get(n), envelope: () => ({}) }, owns: async () => true, registry: { get: n => n === 'validator.checks' ? 'schema, nonesuch' : require('../shared/setting-defaults.js').get(n) } }), e => e.code === 'UNKNOWN_CHECK');
  assert.throws(() => I.createValidator({ bus: { setting: n => require('../shared/setting-defaults.js').get(n), envelope: () => ({}) } }), e => e.code === 'NO_OWNS');
  const w = await world({ 'validator.checks': 'schema, range, inslice' }); if (!w) return skip(t);
  try {
    const reads = [];
    const v = w.validator({ readSlice: async slot => { reads.push(slot); return { ships: ['s1'] }; },
      checks: { inslice: async ctx => ((await ctx.slice()).ships.includes(ctx.input.ship) ? null : { reason: 'range', detail: 'ship not in the slice' }) } });
    assert.deepEqual(v.checks, ['schema', 'range', 'inslice']); await v.start();
    await I.publishRawInput(w.bus, raw('kim', 1, 'controls', { payload: { steer: 0.5 } }));                 // fine
    await I.publishRawInput(w.bus, raw('kim', 2, 'controls', { payload: { steer: 7 } }));                   // range: over validator.controlMax
    await I.publishRawInput(w.bus, raw('kim', 3, 'controls', { ship: 's9', payload: { steer: 0 } }));       // not in the slice
    assert.ok(await until(() => v.metrics().received === 3, 4000)); await wait(150);
    assert.equal(v.metrics().accepted, 1); assert.equal(v.metrics().byReason.range, 2); assert.equal(reads.length, 2, 'the slice is read only when a check asks, and not for a refused input');
  } finally { await w.done(); }
});
