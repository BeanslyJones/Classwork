'use strict';
// Build 69: the settings registry (shared/settings-registry.js), its JetStream backend, and the server 'settings' admin command.
// Run: node settings-registry.test.js   (the JetStream part runs only if NATS with JetStream answers at 127.0.0.1:4222)
const test = require('node:test'), assert = require('node:assert/strict'), http = require('node:http'), net = require('node:net');
const { createRegistry } = require('../shared/settings-registry.js');
const AmannSettings = require('../shared/setting-defaults.js');
const wait = ms => new Promise(r => setTimeout(r, ms));

test('memory backend: get falls back to the default, set/reset round trip, version counts up', async () => {
  const r = createRegistry({}); await r.load();
  assert.equal(r.backend, 'memory');
  assert.equal(r.get('seats.max'), 8);
  assert.equal(r.version('seats.max'), 0);
  assert.equal(r.scope('seats.max'), 'restart');
  assert.equal(r.scope('drop.timerSeconds'), 'live');
  const a = await r.set('drop.timerSeconds', 30, { admin: true, by: 'tester' });
  assert.deepEqual([a.value, a.version, a.applies], [30, 1, 'live']);
  assert.equal(r.get('drop.timerSeconds'), 30);
  const b = await r.set('drop.timerSeconds', 45, { admin: true });
  assert.equal(b.version, 2); assert.equal(r.version('drop.timerSeconds'), 2);
  const c = await r.reset('drop.timerSeconds', { admin: true });
  assert.equal(r.get('drop.timerSeconds'), 0); assert.equal(c.version, 3);
  assert.equal((await r.set('seats.max', 12, { admin: true })).applies, 'restart');
  assert.equal((await r.set('planet.seed', 7, { admin: true })).applies, 'newWorld');
  assert.ok(r.list().some(s => s.name === 'seats.max' && s.value === 12 && s.default === 8));
});
test('writes are admin-only', async () => {
  const r = createRegistry({}); await r.load();
  for (const o of [undefined, {}, { admin: false }, { admin: 'yes' }, { admin: 1 }]) {
    await assert.rejects(r.set('drop.timerSeconds', 5, o), e => e.code === 'NOT_ADMIN');
    await assert.rejects(r.reset('drop.timerSeconds', o), e => e.code === 'NOT_ADMIN');
  }
  assert.equal(r.get('drop.timerSeconds'), 0); assert.equal(r.version('drop.timerSeconds'), 0);
});
test('unknown names, wrong types and out-of-range values are rejected', async () => {
  const r = createRegistry({}); await r.load();
  assert.throws(() => r.get('nope.nothing'), /Unknown setting/);
  assert.throws(() => r.get('toString'), /Unknown setting/);
  assert.throws(() => r.version('nope'), /Unknown setting/);
  assert.throws(() => r.scope('nope'), /Unknown setting/);
  assert.throws(() => r.onChange('nope', () => {}), /Unknown setting/);
  await assert.rejects(r.set('nope', 1, { admin: true }), e => e.code === 'UNKNOWN_SETTING');
  await assert.rejects(r.reset('nope', { admin: true }), e => e.code === 'UNKNOWN_SETTING');
  await assert.rejects(r.set('drop.timerSeconds', -1, { admin: true }), e => e.code === 'INVALID_VALUE');        // below min 0
  await assert.rejects(r.set('drop.timerSeconds', 86401, { admin: true }), e => e.code === 'INVALID_VALUE');     // above max
  await assert.rejects(r.set('seats.max', 1, { admin: true }), e => e.code === 'INVALID_VALUE');
  await assert.rejects(r.set('seats.max', 'eight', { admin: true }), e => e.code === 'INVALID_VALUE');
  await assert.rejects(r.set('seats.max', NaN, { admin: true }), e => e.code === 'INVALID_VALUE');
  await assert.rejects(r.set('weather.model', 3, { admin: true }), e => e.code === 'INVALID_VALUE');
  assert.equal((await r.set('weather.model', 'geo', { admin: true })).value, 'geo');
  assert.equal(r.get('seats.max'), 8);
});
test('onChange fires on set and reset, not on a rejected write, and can be unsubscribed', async () => {
  const r = createRegistry({}); await r.load();
  const seen = []; const off = r.onChange('orbital.window.openMinutes', (v, old, name) => seen.push([name, v, old]));
  await r.set('orbital.window.openMinutes', 5, { admin: true });
  await assert.rejects(r.set('orbital.window.openMinutes', 0, { admin: true }));
  await r.reset('orbital.window.openMinutes', { admin: true });
  assert.deepEqual(seen, [['orbital.window.openMinutes', 5, 20], ['orbital.window.openMinutes', 20, 5]]);
  off(); await r.set('orbital.window.openMinutes', 7, { admin: true });
  assert.equal(seen.length, 2);
});
test('AmannSettings.bind: get() asks the registry first; unbound it returns defaults again', async () => {
  const r = createRegistry({}); await r.load();
  assert.equal(AmannSettings.get('lock.ringOffset'), 8.5);
  const prev = AmannSettings.bind(r);
  try {
    await r.set('lock.ringOffset', 10, { admin: true });
    assert.equal(AmannSettings.get('lock.ringOffset'), 10);
    assert.throws(() => AmannSettings.get('no.such'), /Unknown setting/);
  } finally { AmannSettings.bind(prev); }
  assert.equal(AmannSettings.get('lock.ringOffset'), 8.5);
  assert.throws(() => AmannSettings.bind({}), /needs a registry/);
});
test('callers read their settings: sortie window and seat default follow the registry at defaults and when live', async () => {
  const { RULES, windowOpen } = require('./circular/sortie.js');
  assert.equal(RULES.windowSeconds, 1200); assert.equal(RULES.closedSeconds, 1200);
  const r = createRegistry({}); await r.load(); const prev = AmannSettings.bind(r);
  try {
    await r.set('orbital.window.openMinutes', 10, { admin: true });
    assert.equal(RULES.windowSeconds, 600);
    assert.equal(windowOpen({ tick: 700, dt: 1 }), false); // 700 s is past the 600 s window
    assert.equal(windowOpen({ tick: 500, dt: 1 }), true);
  } finally { AmannSettings.bind(prev); }
  assert.equal(RULES.windowSeconds, 1200);
  assert.equal(require('./circular/scale.js').SEAT_LIMIT, process.env.AMANN_MAX_SEATS ? +process.env.AMANN_MAX_SEATS : 8);
});

// ---------------------------------------------------------------- JetStream backend
function natsUp() { return new Promise(res => { const s = net.connect(4222, '127.0.0.1'); s.setTimeout(500); s.on('connect', () => { s.destroy(); res(true); }); s.on('error', () => res(false)); s.on('timeout', () => { s.destroy(); res(false); }); }); }
test('JetStream key-value backend: a set shows in a second instance within 2 s; the value survives a fresh load()', async t => {
  if (!await natsUp()) return t.skip('no NATS at 127.0.0.1:4222');
  const { connectBus } = require('../shared/bus-nats.js');
  const bucket = 'amann_settings_test_' + process.pid + '_' + Date.now().toString(36);
  const url = 'nats://127.0.0.1:4222';
  const b1 = await connectBus(url, { prefix: 'srtest' }), b2 = await connectBus(url, { prefix: 'srtest' });
  let r1, r2, r3;
  try {
    try { r1 = createRegistry({ bus: b1, bucket }); await r1.load(); }
    catch (e) { return t.skip('JetStream not available: ' + e.message); }
    assert.equal(r1.backend, 'jetstream');
    r2 = createRegistry({ bus: b2, bucket }); await r2.load();
    assert.equal(r2.get('drop.timerSeconds'), 0);
    const changed = new Promise(res => r2.onChange('drop.timerSeconds', v => res(v)));
    const t0 = Date.now();
    await assert.rejects(r1.set('drop.timerSeconds', 9, {}), e => e.code === 'NOT_ADMIN');
    await r1.set('drop.timerSeconds', 33, { admin: true, by: 'tester' });
    assert.equal(await Promise.race([changed, wait(2000).then(() => 'timeout')]), 33, 'second instance sees it via the watch');
    assert.ok(Date.now() - t0 < 2000);
    assert.equal(r2.get('drop.timerSeconds'), 33); assert.equal(r2.version('drop.timerSeconds'), 1);
    await r2.set('drop.timerSeconds', 44, { admin: true });          // the other direction, and the version continues
    await wait(300); assert.equal(r1.get('drop.timerSeconds'), 44); assert.equal(r1.version('drop.timerSeconds'), 2);
    await assert.rejects(r1.set('drop.timerSeconds', -5, { admin: true }), e => e.code === 'INVALID_VALUE');
    await r1.set('weather.model', 'geo', { admin: true });
    await r1.reset('weather.model', { admin: true });
    r3 = createRegistry({ bus: b1, bucket }); await r3.load();        // fresh load: nothing cached
    assert.equal(r3.get('drop.timerSeconds'), 44); assert.equal(r3.version('drop.timerSeconds'), 2);
    assert.equal(r3.get('weather.model'), 'bandlab');                 // a reset survives too
    await r1.reset('drop.timerSeconds', { admin: true });
    await wait(300); assert.equal(r3.get('drop.timerSeconds'), 0); assert.equal(r2.get('drop.timerSeconds'), 0);
  } finally {
    for (const r of [r2, r3]) if (r) await r.close().catch(() => {});
    if (r1) await r1.destroy().catch(() => {});                       // deletes the test bucket
    await b1.close().catch(() => {}); await b2.close().catch(() => {});
  }
});

// ---------------------------------------------------------------- server 'settings' admin command
function connect(port, query) {
  return new Promise((resolve, reject) => {
    const c = { hello: null, settings: [], req: null };
    c.req = http.get({ host: '127.0.0.1', port, path: '/events' + (query || '') }, res => {
      let buf = ''; res.setEncoding('utf8');
      res.on('data', chunk => {
        buf += chunk; let i;
        while ((i = buf.indexOf('\n\n')) >= 0) {
          const block = buf.slice(0, i); buf = buf.slice(i + 2);
          let type = 'message', data = '';
          for (const line of block.split('\n')) { if (line.startsWith('event: ')) type = line.slice(7); else if (line.startsWith('data: ')) data += line.slice(6); }
          if (!data) continue;
          const obj = JSON.parse(data);
          if (type === 'hello') { c.hello = obj; resolve(c); }
          if (type === 'settings') c.settings.push(obj);
        }
      });
    });
    c.req.on('error', reject);
  });
}
const post = (port, id, cmd) => new Promise(resolve => { const req = http.request({ host: '127.0.0.1', port, path: '/cmd?id=' + id, method: 'POST' }, res => { res.resume(); res.on('end', () => resolve(res.statusCode)); }); req.end(JSON.stringify(cmd)); });
const getJson = (port, p) => new Promise(resolve => http.get({ host: '127.0.0.1', port, path: p }, res => { let b = ''; res.on('data', d => b += d); res.on('end', () => resolve({ status: res.statusCode, json: JSON.parse(b) })); }));

test("server: the 'settings' command is admin-only; an admin set of a live setting is seen by GET /settings and by get()", async () => {
  process.env.SEATS = process.env.SEATS || '2';
  process.env.AMANN_ADMIN = 'token'; process.env.AMANN_ADMIN_TOKEN = 'test-admin-token';
  const { createServer } = require('./server.js');
  const srv = createServer();
  delete process.env.AMANN_ADMIN; delete process.env.AMANN_ADMIN_TOKEN;
  await new Promise(r => srv.server.listen(0, '127.0.0.1', r));
  const port = srv.server.address().port;
  const plain = await connect(port), boss = await connect(port, '?admin=test-admin-token');
  try {
    let list = (await getJson(port, '/settings')).json;
    assert.equal(list.backend, 'memory');
    const row = n => list.settings.find(s => s.name === n);
    assert.deepEqual([row('drop.timerSeconds').value, row('drop.timerSeconds').default, row('drop.timerSeconds').scope, row('drop.timerSeconds').version], [0, 0, 'live', 0]);
    await post(port, plain.hello.id, { type: 'settings', op: 'set', name: 'drop.timerSeconds', value: 60 });
    await wait(150);
    assert.equal(plain.settings.length, 0, 'a non-admin gets no reply');
    assert.equal((await getJson(port, '/settings')).json.settings.find(s => s.name === 'drop.timerSeconds').value, 0, 'a non-admin cannot change a setting');
    await post(port, boss.hello.id, { type: 'settings', op: 'set', name: 'drop.timerSeconds', value: 60, ref: 'a' });
    await wait(150);
    const rep = boss.settings.find(s => s.ref === 'a');
    assert.ok(rep && rep.ok === true && rep.applies === 'live' && rep.version === 1, 'admin set is acknowledged: ' + JSON.stringify(rep));
    list = (await getJson(port, '/settings')).json;
    assert.deepEqual([row('drop.timerSeconds').value, row('drop.timerSeconds').version], [60, 1]);
    assert.equal(AmannSettings.get('drop.timerSeconds'), 60, 'get() sees a live change at once');
    await post(port, boss.hello.id, { type: 'settings', op: 'set', name: 'seats.max', value: 12, ref: 'b' });
    await post(port, boss.hello.id, { type: 'settings', op: 'set', name: 'seats.max', value: 1, ref: 'c' });
    await post(port, boss.hello.id, { type: 'settings', op: 'set', name: 'nope', value: 1, ref: 'd' });
    await post(port, boss.hello.id, { type: 'settings', op: 'get', name: 'seats.max', ref: 'e' });
    await post(port, boss.hello.id, { type: 'settings', op: 'reset', name: 'drop.timerSeconds', ref: 'f' });
    await post(port, boss.hello.id, { type: 'settings', op: 'list', ref: 'g' });
    await wait(250);
    const by = ref => boss.settings.find(s => s.ref === ref);
    assert.equal(by('b').applies, 'restart');
    assert.equal(by('c').ok, false); assert.equal(by('c').code, 'INVALID_VALUE');
    assert.equal(by('d').ok, false); assert.equal(by('d').code, 'UNKNOWN_SETTING');
    assert.equal(by('e').value, 12);
    assert.equal(by('f').ok, true); assert.equal(AmannSettings.get('drop.timerSeconds'), 0);
    assert.ok(Array.isArray(by('g').settings) && by('g').settings.length >= 10);
  } finally { plain.req.destroy(); boss.req.destroy(); srv.server.close(); }
  await wait(100);
  assert.equal(AmannSettings.get('seats.max'), 8, 'closing the server unbinds its registry');
});
