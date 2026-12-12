'use strict';
// Build 78: the admission service (spine/admission.js). Run from this folder:  node admission.test.js
// Needs a NATS server with JetStream at 127.0.0.1:4222; the NATS tests SKIP with a message when none answers. The static test (i) always
// runs. Every test has its own prefix and deletes the streams and buckets it made. Settings are small: 10 ms ticks, 12 slots, 6 shards.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { createAdmission, JOIN_SUBJECT, JOINED_SUBJECT } = require('./admission.js');
const { createGateway } = require('./gateway.js');
const { createMemoryTransport } = require('./memory-transport.js');
const { createMaps } = require('./maps.js');
const I = require('./inputs.js');
const { ensureAll, deleteAll } = require('./streams.js');
const { setup, wait, until } = require('./testkit.js');

const BASE = { 'streams.storage': 'memory', 'tick.ms': 10, 'shards.count': 6, 'slots.count': 12, 'validator.ackWaitMs': 500, 'validator.nakDelayMs': 100,
  'admission.ackWaitMs': 400, 'admission.nakDelayMs': 100, 'admission.beatMs': 100, 'admission.maxJoinsPerSec': 1000, 'admission.burst': 1000,
  'admission.joinsTtlMs': 60000, 'changes.maxAgeTicks': 10000, 'svcActions.maxAgeTicks': 10000, 'rawInputs.maxAgeTicks': 10000, 'gateway.frameHz': 50, 'gateway.loadReportMs': 100 };
const skip = t => t.skip('no NATS with JetStream at 127.0.0.1:4222');
const BUCKETS = ['admission_joins', 'admission_seq'];

async function world(over) {
  const k = await setup({ settings: Object.assign({}, BASE, over) });
  if (!k) return null;
  await ensureAll(k.bus); await I.ensureIngressStreams(k.bus);
  const maps = createMaps({ bus: k.bus }); await maps.initMaps(['w1', 'w2']);
  const w = { k, bus: k.bus, maps, admissions: [], validators: [], gateways: [], joined: [], registered: [] };
  k.bus.subscribe(JOINED_SUBJECT, env => w.joined.push(env.body));
  w.roster = { register: async (player, ship) => { w.registered.push([player, ship]); } };
  w.admission = (copyId, o) => { const a = createAdmission(Object.assign({ bus: k.bus, copyId, roster: w.roster }, o)); w.admissions.push(a); return a; };
  w.validator = o => { const v = I.createValidator(Object.assign({ bus: k.bus, owns: async () => true }, o)); w.validators.push(v); return v; };
  w.join = (player, clientSeq, payload) => I.publishRawInput(k.bus, { player, kind: 'join', payload: payload || {}, clientSeq: clientSeq || 1 });
  w.changes = async () => { // every packet in the change stream (the stream is short-lived at 10 ms ticks unless changes.maxAgeTicks is raised, as BASE does)
    const c = await k.bus.consumer('changes', { durable: 'probe' + Math.random().toString(36).slice(2, 8), filter: 'change.*', ack: 'none' });
    try { return await c.fetch(1000, 1000); } finally { await c.delete().catch(() => {}); }
  };
  w.changeCount = async () => (await k.bus.streamInfo('changes')).state.messages;
  w.done = async () => {
    for (const g of w.gateways) await g.stop().catch(() => {});
    for (const a of w.admissions) await a.stop().catch(() => {});
    for (const v of w.validators) await v.stop().catch(() => {});
    for (const b of BUCKETS) { try { if (await k.bus.kvExists(b)) await (await k.bus.kv(b, { bindOnly: true })).destroy(); } catch (_) {} }
    await deleteAll(k.bus); await I.deleteIngressStreams(k.bus); await k.close();
  };
  return w;
}

test('(g1) one join makes exactly one "add ship" change packet and one announcement', async t => {
  const w = await world(); if (!w) return skip(t);
  try {
    await w.validator().start(); const a = w.admission('adm1'); await a.start();
    await w.join('alice', 1, { design: 'frigate' });
    assert.ok(await until(() => w.joined.length === 1, 4000), 'announced');
    const j = w.joined[0], slot = w.maps.slotOf('alice');
    assert.equal(j.player, 'alice'); assert.equal(j.slot, slot); assert.ok(/^adm1-[0-9a-f]+-1$/.test(j.ship), 'prefix scheme: ' + j.ship);
    assert.equal(j.shardOwner, (await w.maps.getShardMap()).map.shards[w.maps.shardOf(slot)].owner, 'the shard owner is in the announcement');
    const ch = await w.changes();
    assert.equal(ch.length, 1, 'exactly one change packet');
    const e = ch[0].env;
    assert.equal(e.id, 'add.svc.alice.1'); assert.equal(e.slot, slot); assert.equal(e.ship, j.ship); assert.equal(e.body.change.op, 'add-ship');
    assert.deepEqual(e.body.change.spec, { design: 'frigate' }); assert.equal(e.applyAtTick, j.applyAtTick);
    assert.deepEqual(w.registered, [['alice', j.ship]]);
    assert.equal(a.metrics().joined, 1);
    // the load report and heartbeat are there (CR-12) and say who the copy is
    const loads = [], beats = []; w.bus.subscribe('admission.load.>', env => loads.push(env.body)); w.bus.subscribe('coord.service.admission.>', env => beats.push(env.body.state));
    assert.ok(await until(() => loads.some(l => l.copyId === 'adm1' && l.joined === 1) && beats.includes('live'), 3000));
  } finally { await w.done(); }
});

for (const scheme of ['prefix', 'sequence']) {
  test('(g2) two admission copies, 100 joins, scheme ' + scheme + ': one change packet each, all ship ids unique', async t => {
    const w = await world({ 'admission.idScheme': scheme }); if (!w) return skip(t);
    try {
      await w.validator().start(); const a = w.admission('adm1'), b = w.admission('adm2'); await a.start(); await b.start();
      for (let i = 0; i < 100; i++) await w.join('p' + i, 1);
      assert.ok(await until(() => w.joined.length === 100, 15000), 'all 100 announced: ' + w.joined.length);
      await wait(100);
      const ships = w.joined.map(j => j.ship);
      assert.equal(new Set(ships).size, 100, 'ship ids are unique across copies'); assert.equal(w.joined.length, 100);
      assert.equal(a.metrics().joined + b.metrics().joined, 100, 'each join was done by one copy');
      assert.equal(await w.changeCount(), 100); assert.equal(new Set(w.registered.map(r => r[1])).size, 100);
      if (scheme === 'prefix') assert.ok(ships.every(s => /^adm[12]-[0-9a-f]+-\d+$/.test(s)));
      else assert.ok(ships.every(s => /^s\d+$/.test(s)) && new Set(ships.map(s => +s.slice(1))).size === 100, 'sequence ids s<n>');
      assert.equal(a.metrics().errors + b.metrics().errors, 0);
    } finally { await w.done(); }
  });
}

test('(g3) a replayed join request creates no second ship: a redelivery after a crash, and a resend of the same request', async t => {
  const w = await world({ 'admission.ackWaitMs': 300 }); if (!w) return skip(t);
  try {
    await w.validator().start();
    // copy 1 dies after sending the change packet and before it acks (and before the announcement): another copy gets the request again
    const dying = w.admission('adm1', { hooks: { afterChange: async () => 'crash' } }); await dying.start();
    await w.join('carol', 7);
    assert.ok(await until(() => dying.crashed, 4000)); assert.equal(await w.changeCount(), 1);
    const heir = w.admission('adm2'); await heir.start();
    assert.ok(await until(() => w.joined.length === 1, 5000), 'the heir finished the join');
    const first = (await w.changes())[0].env;
    assert.equal(w.joined[0].ship, first.ship, 'the heir used the first copy\'s ship, not a new one'); assert.equal(heir.metrics().replays, 1);
    assert.equal(await w.changeCount(), 1, 'still one change packet');
    // the same request put on the service stream again (a different stream message, same request id): same ship, no new packet, no second announcement
    await w.bus.publishDurable(JOIN_SUBJECT, w.bus.envelope({ id: 'svc.carol.7', slot: w.maps.slotOf('carol'), body: { player: 'carol', kind: 'join', payload: {}, clientSeq: 7, service: 'admission' } }), { msgId: 'resend-1' });
    assert.ok(await until(() => heir.metrics().replays === 2, 4000)); await wait(150);
    assert.equal(await w.changeCount(), 1);
    assert.ok(w.joined.every(j => j.ship === w.joined[0].ship), 'any repeat of the announcement names the same ship');
    const joinedInStream = await (async () => { const c = await w.bus.consumer('svc_actions', { durable: 'probe' + Math.random().toString(36).slice(2, 8), filter: JOINED_SUBJECT, ack: 'none' }); try { return await c.fetch(100, 1000); } finally { await c.delete().catch(() => {}); } })();
    assert.equal(joinedInStream.length, 1, 'the stream holds one announcement for the request (a repeat is dropped by its msgId)');
    assert.equal(new Set(w.registered.map(r => r[1])).size, 1, 'the roster only ever saw one ship');
    // a NEW request from the same player is a new ship (a second pilot): ships are per request, players may have many
    await w.join('carol', 8); assert.ok(await until(() => w.joined.some(j => j.requestId === 'svc.carol.8'), 4000));
    assert.notEqual(w.joined.find(j => j.requestId === 'svc.carol.8').ship, w.joined[0].ship); assert.equal(await w.changeCount(), 2);
  } finally { await w.done(); }
});

test('(g4) the rate limit delays joins and never drops one', async t => {
  const w = await world({ 'admission.maxJoinsPerSec': 40, 'admission.burst': 4 }); if (!w) return skip(t);
  try {
    await w.validator().start(); const a = w.admission('adm1'); await a.start();
    const t0 = Date.now();
    for (let i = 0; i < 20; i++) await w.join('r' + i, 1);
    assert.ok(await until(() => w.joined.length === 20, 10000), 'all 20 came through: ' + w.joined.length);
    const took = Date.now() - t0;
    assert.ok(a.metrics().delayed > 0, 'some were nak-delayed');
    assert.ok(took >= 300, 'at 40 per second with a burst of 4, 16 more joins take about 400 ms; took ' + took);
    assert.equal(new Set(w.joined.map(j => j.ship)).size, 20); assert.equal(await w.changeCount(), 20);
    assert.equal(a.metrics().invalid, 0); assert.equal(a.metrics().errors, 0);
  } finally { await w.done(); }
});

test('(g5) ship ids stay unique when a copy restarts with the same copy id, and under many ids at once from both schemes', async t => {
  const w = await world({ 'admission.idBlock': 5 }); if (!w) return skip(t);
  try {
    const x1 = w.admission('same'), x2 = w.admission('same'); // a restart: same copy id, a new instance
    const ids = new Set();
    for (let i = 0; i < 50; i++) { ids.add(await x1.issueShipId()); ids.add(await x2.issueShipId()); }
    assert.equal(ids.size, 100, 'prefix: the start nonce keeps a restarted copy apart');
    const reg = w.k.registry; await reg.set('admission.idScheme', 'sequence', { admin: true });
    const s1 = w.admission('s1'), s2 = w.admission('s2'); const seq = new Set();
    await Promise.all([s1, s2].map(async x => { for (let i = 0; i < 50; i++) seq.add(await x.issueShipId()); }));
    assert.equal(seq.size, 100, 'sequence: two copies taking blocks of 5 concurrently never overlap');
    assert.ok([...seq].every(s => /^s\d+$/.test(s)));
    assert.ok(s1.metrics().casRetries + s2.metrics().casRetries >= 0);
  } finally { await w.done(); }
});

test('(h) bots join with the same message as players: through a gateway, a validator and admission', async t => {
  const w = await world(); if (!w) return skip(t);
  try {
    await w.validator().start(); const a = w.admission('adm1'); await a.start();
    const transport = createMemoryTransport();
    const gw = createGateway({ bus: w.bus, id: 'gw1', transport, accounts: { verify: async token => ({ player: token }) }, manualFrames: true }); w.gateways.push(gw); await gw.start();
    const connect = async token => { const c = transport.connect({ token }); await until(() => c.received.length > 0, 2000); return c; };
    const human = await connect('alice'), bot = await connect('bot-7');
    human.send({ type: 'input', kind: 'join', payload: { design: 'frigate' } });
    bot.send({ type: 'input', kind: 'join', payload: { design: 'frigate', bot: true } }); // the same message; only the payload says it is a bot
    // and a bot that never touches a gateway publishes the same raw input the gateway does
    await w.join('bot-8', 1, { design: 'frigate', bot: true });
    assert.ok(await until(() => w.joined.length === 3, 6000), 'three joins: ' + w.joined.length);
    assert.deepEqual(w.joined.map(j => j.player).sort(), ['alice', 'bot-7', 'bot-8']);
    const raw = await (async () => { const c = await w.bus.consumer('raw_inputs', { durable: 'probe' + Math.random().toString(36).slice(2, 7), ack: 'none' }); try { return await c.fetch(100, 1000); } finally { await c.delete().catch(() => {}); } })();
    assert.equal(raw.length, 3);
    const shape = x => Object.keys(x.env.body).sort().join() + '|' + x.env.body.kind;
    assert.equal(new Set(raw.map(shape)).size, 1, 'a bot\'s raw input has exactly the shape of a player\'s');
    const specs = Object.fromEntries((await w.changes()).map(c => [c.env.body.change.player, c.env.body.change.spec]));
    assert.deepEqual(specs['bot-7'], { design: 'frigate', bot: true }); assert.deepEqual(specs.alice, { design: 'frigate' });
  } finally { await w.done(); }
});

test('(g6) A1: a replay after the change packet\'s id was forgotten resends the same id with a fresh applyAtTick', async t => {
  const w = await world({ 'streams.dedupWindowMs': 1000, 'admission.applyLeadTicks': 2 }); if (!w) return skip(t);
  try {
    await w.validator().start(); const a = w.admission('adm1'); await a.start();
    await w.join('dora', 1); assert.ok(await until(() => w.joined.length === 1, 4000));
    const first = (await w.changes())[0].env;
    w.bus.publish('combat.sync.tick', w.bus.envelope({ id: 'tk', source: 'conductor#1', body: { tick: 500 } }));
    assert.ok(await until(() => a.metrics().tick === 500, 2000)); await wait(1300); // the stream forgets the id
    await w.bus.publishDurable(JOIN_SUBJECT, w.bus.envelope({ id: 'svc.dora.1', slot: w.maps.slotOf('dora'), body: { player: 'dora', kind: 'join', payload: {}, clientSeq: 1, service: 'admission' } }), { msgId: 'resend-9' });
    assert.ok(await until(async () => (await w.changes()).length === 2, 4000), 'a second packet');
    const [p1, p2] = (await w.changes()).map(x => x.env);
    assert.equal(p2.id, p1.id); assert.equal(p2.ship, first.ship); assert.equal(p1.applyAtTick, first.applyAtTick);
    assert.equal(p2.applyAtTick, 502, 'tick 500 + lead 2');
  } finally { await w.done(); }
});

// ---- (i) static checks (always run, no NATS) ----
const code = f => fs.readFileSync(path.join(__dirname, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map(l => l.replace(/(^|\s)\/\/.*$/, '')).join('\n');
const requires = f => [...code(f).matchAll(/require\(\s*['"]([^'"]+)['"]\s*\)/g)].map(x => x[1]);
test('(i) admission.js imports no game code and no weather', () => {
  assert.deepEqual(requires('admission.js').sort(), ['./changes.js', './inputs.js', './maps.js', 'node:crypto']);
  assert.ok(!/weather|\bwx\b/i.test(code('admission.js')));
  assert.equal(require('./coordinator.js').SERVICE_SUBJECT, 'coord.service');
  assert.match(code('admission.js'), /SERVICE_SUBJECT = 'coord\.service'/);
  assert.equal(JOIN_SUBJECT, 'svc.admission.join'); assert.match(require('../shared/setting-defaults.js').get('validator.serviceRoutes'), /join:admission/, 'the validator routes join to admission');
});
