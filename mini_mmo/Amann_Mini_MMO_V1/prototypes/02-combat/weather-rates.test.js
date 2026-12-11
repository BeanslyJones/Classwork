'use strict';
// Build 70: weather rates are named settings. Defaults equal the old hard-coded values; a live change through a bound
// registry changes the next cycle of the weather clock; weather.model is a real choice.
const test = require('node:test'), assert = require('node:assert/strict');
const S = require('../shared/setting-defaults.js');
const { createRegistry } = require('../shared/settings-registry.js');
const { createBus } = require('../shared/bus.js');
const { VERSION, ROOT, topology } = require('../shared/wx/geo/model.js');
const services = require('../shared/wx/geo/services.js');
const protocol = require('../shared/wx/geo/protocol.js');
const { createView } = require('../shared/wx/geo/view.js');

const OLD = {
  'weather.stepMs': 11500, 'weather.planetStepMs': 5000, 'weather.regionStepMs': 750, 'weather.localStepMs': 350,
  'weather.cooldownMs': 2800, 'weather.blendWindowMs': 5000, 'weather.viewFrameExpiryMs': 4000, 'weather.viewFrameExpiryMaxMs': 6000,
  'weather.publishMinMs': 1700, 'weather.publishMaxTiles': 64, 'weather.model': 'bandlab',
};
const sleep = ms => new Promise(r => setTimeout(r, ms));

test('defaults equal the old values and get() works for every new name', () => {
  for (const [name, v] of Object.entries(OLD)) {
    assert.equal(S.get(name), v, name);
    assert.ok(S.defaults[name].note.length > 10, name);
  }
  assert.equal(S.get('tick.ms'), 75, 'weather.stepMs is its own setting, not tick.ms');
  assert.deepEqual(S.defaults['weather.model'].choices, ['bandlab', 'blobSky', 'stormLab', 'geo']);
  for (const n of ['weather.planetStepMs', 'weather.regionStepMs', 'weather.localStepMs', 'weather.cooldownMs', 'weather.blendWindowMs']) assert.equal(S.defaults[n].scope, 'live', n);
});

test('the old exports still read the defaults', () => {
  assert.equal(services.PLANET_MS, 5000); assert.equal(services.REGION_MS, 750); assert.equal(services.COOLDOWN_MS, 2800);
  assert.equal(services.BATCH, 64); assert.equal(protocol.batch(), 64);
});

test('weather.model accepts only the four choices; limits are enforced', async () => {
  const reg = createRegistry({});
  await reg.load();
  assert.equal((await reg.set('weather.model', 'blobSky', { admin: true })).value, 'blobSky');
  await assert.rejects(reg.set('weather.model', 'nonsense', { admin: true }), e => e.code === 'INVALID_VALUE');
  await assert.rejects(reg.set('weather.regionStepMs', 100, { admin: true }), e => e.code === 'INVALID_VALUE');
  await reg.close();
});

test('a live change of weather.planetStepMs changes the next cycle of the planet clock', async () => {
  const reg = createRegistry({});
  await reg.load();
  const prev = S.bind(reg);
  const bus = createBus(), stamps = [];
  try {
    await reg.set('weather.planetStepMs', 100, { admin: true });
    bus.subscribe(ROOT + '.planet.state', () => stamps.push(Date.now()));
    const planet = services.startPlanet(bus); // timer on, period follows the setting
    bus.publish(ROOT + '.world', { v: VERSION, id: 'w', seed: 1, started: Date.now(), grid: topology(2400, {}) });
    await sleep(380);                              // first state at once, then about every 100 ms
    const before = stamps.length;
    assert.ok(before >= 3 && before <= 5, 'slow clock ran: ' + before);
    await reg.set('weather.planetStepMs', 10, { admin: true });
    await sleep(250);                              // the pending 100 ms timer ends, then 10 ms cycles
    planet.stop();
    const after = stamps.length - before;
    assert.ok(after >= 8, 'fast clock ran after the live change: ' + after);
    const gaps = stamps.slice(-4).map((t, i, a) => i ? t - a[i - 1] : 0).slice(1);
    assert.ok(gaps.every(g => g < 60), 'late gaps are short: ' + gaps);
  } finally { S.bind(prev); await reg.close(); }
});

test('regional and local clocks re-read their settings each cycle', async () => {
  const reg = createRegistry({});
  await reg.load();
  const prev = S.bind(reg);
  const bus = createBus();
  try {
    await reg.set('weather.regionStepMs', 350, { admin: true });
    await reg.set('weather.localStepMs', 16, { admin: true });
    const region = services.startRegion(bus, { timer: true });
    assert.equal(region.status().regionalTickMs, 350);
    assert.equal(region.status().localTickMs, 16);
    await reg.set('weather.regionStepMs', 1000, { admin: true });
    await reg.set('weather.localStepMs', 500, { admin: true });
    assert.equal(region.status().regionalTickMs, 1000, 'status reports the live value');
    assert.equal(region.status().localTickMs, 500);
    region.stop();
    // an explicit period (env or a timing message) fixes the clock
    const fixed = services.startRegion(bus, { timer: false, period: 800, localPeriod: 40 });
    assert.equal(fixed.status().regionalTickMs, 800);
    assert.equal(fixed.status().localTickMs, 40);
    fixed.stop();
  } finally { S.bind(prev); await reg.close(); }
});

test('view frame expiry reads weather.viewFrameExpiryMs and weather.viewFrameExpiryMaxMs', async () => {
  let now = 0;
  const view = createView(() => now);
  const frame = { grid: { height: 10 }, nodes: [[0]] };
  view.accept(frame);
  now = 3999; assert.equal(view.setTime(), true);
  now = 4001; assert.equal(view.setTime(), false);
  view.accept({ ...frame, validForMs: 9000 });
  now += 5999; assert.equal(view.setTime(), true, 'capped at the max, still valid');
  now += 2; assert.equal(view.setTime(), false);
});
