'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs');
const { weatherTick } = require('./weather-time.js');
const { validate } = require('./settings-ui.js');
const Bus = require('../shared/bus.js');
const agents = require('../shared/wx/agents.js');
const { startWeatherService } = require('./server.js');

test('weatherTick spreads the last tick step across the snapshot gap', () => {
  const b = { tick: 100, prevTick: 97, sampleAt: 1000, gap: 75, enabled: true, paused: false };
  assert.equal(weatherTick({ ...b, now: 1000 }), 100);
  assert.equal(weatherTick({ ...b, now: 1037.5 }), 101.5);
  assert.equal(weatherTick({ ...b, now: 1075 }), 103);
  assert.equal(weatherTick({ ...b, now: 5000 }), 103, 'never beyond the next expected tick');
  assert.equal(weatherTick({ ...b, now: 900 }), 100, 'clamped at the low end');
});
test('weatherTick falls back to the whole tick', () => {
  const b = { tick: 100, prevTick: 97, sampleAt: 1000, gap: 75, now: 1050 };
  assert.equal(weatherTick({ ...b, enabled: false, paused: false }), 100, 'option off');
  assert.equal(weatherTick({ ...b, enabled: true, paused: true }), 100, 'paused');
  assert.equal(weatherTick({ ...b, enabled: true, paused: false, gap: 0 }), 100, 'no gap yet');
  assert.equal(weatherTick({ ...b, enabled: true, paused: false, prevTick: undefined }), 100, 'no previous tick');
  assert.equal(weatherTick({ ...b, enabled: true, paused: false, prevTick: 100 }), 100, 'no step');
});
test('weatherInterpolation survives the settings round trip and rejects non-booleans', () => {
  for (const v of [true, false]) {
    const out = validate({ format: 'amann-assault-settings-v1', visual: { weatherInterpolation: v } }, {}, {});
    assert.equal(out.visual.weatherInterpolation, v);
  }
  assert.throws(() => validate({ format: 'amann-assault-settings-v1', visual: { weatherInterpolation: 1 } }, {}, {}), /Invalid/);
});
test('combat.html wires the weather option like networkInterpolation', () => {
  const html = fs.readFileSync(__dirname + '/combat.html', 'utf8');
  assert.match(html, /<input id="weatherInterpolation" type="checkbox" checked>/);
  assert.match(html, /<script src="weather-time\.js"><\/script>/);
  assert.match(html, /\['weatherInterpolation','weatherInterpolation'\]/);
  assert.match(html, /weatherInterpolation:interpolateWeather\.checked/);
  assert.match(html, /\['weatherInterpolation','Weather interpolation'/);
  assert.match(html, /weatherInterpolation:!NET/);
});
test('durable conductor branch publishes wx.clock and keeps the weather base at zero', () => {
  const src = fs.readFileSync(__dirname + '/play-shard-conductor.js', 'utf8');
  const durable = src.slice(src.indexOf('if(durableHost){\n     if(mode'), src.indexOf('if(needsReset)resetWeather();'));
  assert.ok(durable.length > 500);
  assert.match(durable, /legacyActive&&Date\.now\(\)-legacyClockAt<1800\)bus\.publish\('wx\.clock',\{t:\(tick-weatherCycleStart\)\/AMC\.WX_PER_TICK\}\)/);
  assert.match(src, /weatherCycleStart=durableHost\?0:tick/);
});
test('legacy weather client fieldRevision changes with time', async () => {
  const bus = Bus.createBus();
  const client = agents.createWeatherClient(bus);
  const log = agents.startKeyframeLog(bus);
  const agent = agents.startGlobalAgent(bus, { seed: 7, overrides: agents.skyForArena(1000), kfEvery: 5, lead: 2 });
  agent.advanceTo(0);
  await new Promise(r => setTimeout(r, 30));
  const r0 = client.fieldRevision;
  assert.equal(typeof r0, 'number');
  assert.ok(client.setTime(1.0));
  const r1 = client.fieldRevision;
  assert.notEqual(r1, r0);
  assert.ok(client.setTime(1.0));
  assert.equal(client.fieldRevision, r1, 'same time, same revision');
  assert.ok(client.setTime(1.1));
  assert.notEqual(client.fieldRevision, r1);
  log.stop();
});
test('weather service keeps producing keyframes while wx.clock advances', () => {
  const bus = Bus.createBus();
  const svc = startWeatherService(bus);
  const got = [];
  bus.subscribe('wx.global.kf', kf => got.push(kf.kf));
  bus.publish('wx.ctl', { type: 'reset', seed: 123, sky: agents.skyForArena(1000), kfEvery: 5, lead: 2 });
  assert.equal(Math.max(...got), 2, 'first lead only');
  bus.publish('wx.clock', { t: 20 });
  assert.equal(Math.max(...got), 6);
  bus.publish('wx.clock', { t: 100 });
  assert.equal(Math.max(...got), 22);
  svc.stop();
});
test('server serves weather-time.js for combat.html', () => {
  const src = fs.readFileSync(__dirname + '/server.js', 'utf8');
  assert.match(src, /'\/weather-time\.js': \['weather-time\.js', JS\]/);
});
test('GPU weather re-samples on time change, capped at 30 Hz', () => {
  const src = fs.readFileSync(__dirname + '/../shared/wx/gpu.js', 'utf8');
  assert.match(src, /revision !== lastRevision && now - lastSampleAt >= minResampleMs/);
  assert.match(src, /options\.minResampleMs === undefined \? 33/);
});
