'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createBus } = require('../../bus.js');
const {
  VERSION, ROOT, GRID, FIELDS, topology, location, tileAt, vicinity, regionOf, planetAt, regionFrame, tileFields, sampleTile,
} = require('./model.js');
const { startPlanet, startRegion, startLocal, LEASE_MS, COOLDOWN_MS } = require('./services.js');
const { shipWeather } = require('./ship-client.js');
const { createView } = require('./view.js');

async function setup(t, options = {}) {
  let now = 100000, drop = false;
  const inner = createBus();
  const bus = { ...inner, publish(subject, message, reply) {
    if (!drop || !subject.startsWith(ROOT + '.tile.')) inner.publish(subject, message, reply);
  } };
  const grid = topology(2400, {});
  const world = { v: VERSION, id: 'test-world', seed: 4259, started: now, grid };
  const clock = () => now;
  const proto = { clock, timer: false };
  const planet = startPlanet(bus, proto);
  let region = startRegion(bus, { ...proto, ...options });
  const locals = new Map();
  const clients = [];
  const announce = () => bus.publish(ROOT + '.world', world);
  announce();
  await Promise.resolve();
  const setupLocal = slot => {
    const local = startLocal(bus, slot, proto);
    locals.set(slot, local);
    return local;
  };
  const makeClient = (worker, opts = {}) => {
    const client = shipWeather(bus, world, { ...proto, worker, radius: 0, ...opts });
    clients.push(client);
    return client;
  };
  t.after(() => {
    clients.forEach(c => c.stop());
    locals.forEach(l => l.stop());
    region.stop();
    planet.stop();
  });
  return {
    grid, world, bus, planet, makeClient, setupLocal,
    drop(value) { drop = value; },
    jump(ms) { now += ms; },
    get now() { return now; },
    get region() { return region; },
    async restartRegion() {
      region.stop();
      region = startRegion(bus, { ...proto, ...options });
      announce();
      for (const l of locals.values()) l.hello();
      await Promise.resolve();
      region.report();
    },
    async step(ms = 0) {
      now += ms;
      planet.advance();
      await region.advance();
      region.report();
    },
  };
}

function ship(id, x = 0, y = 0, vx = 0, vy = 0) {
  return { id, x, y, vx, vy, state: 'alive' };
}

test('regions evolve with no ships and no local processes', async t => {
  const a = await setup(t);
  await a.step();
  const before = a.region.frame();
  assert.equal(a.region.status().regions, 4);
  assert.equal(a.region.status().tiles, 0);
  await a.step(25000);
  assert.notDeepEqual(a.region.frame().nodes, before.nodes);
  assert.equal(a.region.status().tiles, 0);
  assert.equal(a.region.status().ready, false);
  const seeds = planetAt(a.world.seed, 0).storms;
  const later = planetAt(a.world.seed, 90000).storms;
  const stormRegion = storm => {
    const [x, y, z] = storm.center;
    const lon = Math.atan2(y, x) / (2 * Math.PI), lat = Math.asin(z) / Math.PI;
    return regionOf(a.grid, tileAt(a.grid, Math.floor(lon * a.grid.cols), Math.floor((0.5 + lat) * a.grid.rows)));
  };
  assert(seeds.some((storm, i) => storm.id === later[i].id && stormRegion(storm) !== stormRegion(later[i])));
});

test('500 ships sharing a tile send one interest per worker, with prewarm and lease cleanup', async t => {
  const a = await setup(t);
  a.setupLocal(0);
  const one = a.makeClient('one'), two = a.makeClient('two');
  await a.step();
  one.observe(Array.from({ length: 1000 }, (_, id) => ship(id)), id => id % 2 === 0);
  two.observe([ship(1)], () => true);
  await Promise.all([one.pump(), two.pump()]);
  await a.step();
  assert.equal(one.status().occupiedShips, 500);
  assert.equal(one.status().updates, 1);
  assert.equal(a.region.status().occupied, 1);
  assert.equal(a.region.status().subscriptions, 2);
  assert(one.sample(0, 0));
  assert(two.sample(0, 0));

  const leaving = ship(1, 0, 0, 600);
  two.observe([leaving], () => true);
  await two.pump();
  await a.step();
  assert(a.region.status().occupied > 1, 'projected tiles activate before the ship enters');
  assert.equal(one.status().updates, 1);

  a.jump(LEASE_MS - 100);
  await one.pump();
  a.jump(200);
  await a.step();
  assert.equal(a.region.status().workers, 1);
  assert.equal(a.region.status().occupied, 1);
  assert.equal(two.sample(0, 0), null);
  one.observe([], () => true);
  await one.pump();
  await a.step(COOLDOWN_MS + 1);
  assert.equal(a.region.status().tiles, 0);
});

test('durable disturbances outlive tile retirement, duplicate sends and coordinator restart', async t => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'amann-weather-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const a = await setup(t, { directory });
  a.setupLocal(0);
  const c = a.makeClient('owner');
  await a.step();
  c.observe([ship(0)], () => true);
  await c.pump();
  await a.step();
  const id = location(a.grid, 0, 0).id;
  const prior = a.region.tile(id);
  c.disturb(50, 50, 1);
  await c.pump();
  const repeat = { v: VERSION, world: a.world.id, worker: 'owner', seq: 1, effects: [[id, 1]] };
  await a.bus.request(ROOT + '.effect', repeat);
  const saved = JSON.parse(fs.readFileSync(path.join(directory, 'test-world.json'), 'utf8'));
  assert.equal(saved.effects[0][1].amount, 1);
  await a.step(800);
  assert(a.region.frame().regionalPressure.some(n => n > 0));
  assert.notDeepEqual(a.region.tile(id).values, prior.values);
  c.observe([], () => true);
  await c.pump();
  await a.step(COOLDOWN_MS + 1);
  assert.equal(a.region.status().tiles, 0);
  assert.equal(a.region.status().effects, 1);

  await a.restartRegion();
  c.observe([ship(0)], () => true);
  await c.pump();
  await a.step();
  const fresh = a.region.tile(id);
  const undisturbed = tileFields(a.grid, a.region.frame(), id, new Map());
  assert.notDeepEqual(fresh.values, undisturbed);
  assert(c.sample(50, 50));
});

test('lost final deltas, version gaps and coordinator epochs recover without accepting stale state', async t => {
  const a = await setup(t);
  a.setupLocal(0);
  const c = a.makeClient('recover');
  await a.step();
  c.observe([ship(0)], () => true);
  await c.pump();
  await a.step();
  assert(c.sample(0, 0));
  a.drop(true);
  c.disturb(50, 50, 1.5);
  await c.pump();
  await a.step(2000);
  a.drop(false);
  await c.pump();
  assert(c.status().resyncs > 0, 'lease fingerprint detects a gap even if there is no later delta');

  const epoch = a.region.status().epoch;
  await a.restartRegion();
  assert.notEqual(a.region.status().epoch, epoch);
  assert.equal(c.sample(0, 0), null);
  await c.pump();
  await a.step();
  assert(c.sample(0, 0));

  const id = location(a.grid, 0, 0).id;
  a.bus.publish(ROOT + '.tile.recover', { v: VERSION, world: a.world.id, epoch,
    updates: [[id, 99999, 0, Array(GRID * GRID * FIELDS).fill(64)]] });
  assert(c.sample(0, 0).pressure < 2, 'old epoch is fenced');
  const currentEpoch = a.region.status().epoch, old = a.region.tile(id);
  a.drop(true);
  for (const [seq, amount] of [[1, 0.25], [2, 0.95]]) {
    await a.bus.request(ROOT + '.effect', { v: VERSION, world: a.world.id, worker: 'extra', seq, effects: [[id, amount]] });
    await a.step(1100);
  }
  const current = a.region.tile(id);
  assert.equal(current.rev, old.rev + 2);
  a.drop(false);
  a.bus.publish(ROOT + '.tile.recover', { v: VERSION, world: a.world.id, epoch: currentEpoch,
    updates: [[id, current.rev, current.rev - 1, [4, current.values[4]]]] });
  assert.equal(c.sample(0, 0), null);
  assert(c.status().gaps > 0);
  a.bus.publish(ROOT + '.tile.recover', { v: VERSION, world: a.world.id, epoch: currentEpoch,
    updates: [[id, old.rev, 0, old.values]] });
  assert.equal(c.sample(0, 0), null, 'an arrival older than the gap cannot make the tile usable');
  await c.pump();
  assert(c.sample(0, 0));
});

test('longitude, regional seams and both poles are continuous including disturbances', () => {
  const g = topology(2400, {});
  const ids = [tileAt(g, -1, 7), tileAt(g, 0, 7), tileAt(g, 23, 7), tileAt(g, 24, 7)];
  const effects = new Map(ids.map(id => [id, { amount: 1, at: 0 }]));
  const f = regionFrame(g, planetAt(241, 5000), 10000, effects);
  for (const [left, right] of [[ids[0], ids[1]], [ids[2], ids[3]]]) {
    const a = tileFields(g, f, left, effects), b = tileFields(g, f, right, effects);
    for (let row = 0; row < GRID; row++) {
      const edgeA = (row * GRID + GRID - 1) * FIELDS, edgeB = row * GRID * FIELDS;
      assert.deepEqual(a.slice(edgeA, edgeA + FIELDS), b.slice(edgeB, edgeB + FIELDS));
    }
    assert.deepEqual(sampleTile(a, 1, 0.4), sampleTile(b, 0, 0.4));
  }
  assert.equal(tileAt(g, 0, -1), tileAt(g, 24, 0));
  assert.equal(tileAt(g, 0, 24), tileAt(g, 24, 23));
  assert(vicinity(g, 0).has(24));
  assert.deepEqual(tileFields(g, f, 0, effects).slice(0, GRID * FIELDS),
    tileFields(g, f, 24, effects).slice(0, GRID * FIELDS));
  const view = createView(() => f.now);
  view.accept({ ...f, grid: g });
  assert(view.setTime());
  const sample = view.sampleLocal(0, 0, new Float64Array(12));
  assert(Math.abs(sample[8] + sample[9] + sample[10] + sample[11] - 1) < 1e-10);
});

test('one and two workers produce identical results and commit 1152 unique tiles', async t => {
  const a = await setup(t);
  const first = a.setupLocal(0), ids = Array.from({ length: a.grid.cols * a.grid.rows }, (_, i) => i);
  await a.step();
  let updates = [];
  a.bus.subscribe(ROOT + '.tile.load', packet => updates.push(...packet.updates));
  await a.bus.request(ROOT + '.interest', { v: VERSION, world: a.world.id, seq: 1, worker: 'load', full: ids });
  await a.step();
  assert.equal(new Set(updates.map(tuple => tuple[0])).size, 1152);
  assert.equal(updates.length, 1152);
  const values = ids.map(id => a.region.tile(id));
  updates = [];
  a.setupLocal(1);
  await a.step();
  assert.deepEqual(ids.map(id => a.region.tile(id)), values);
  assert.equal(updates.length, 0, 'unchanged tiles do not send a delta');
  first.stop();
  await a.step();
  assert.deepEqual(ids.map(id => a.region.tile(id)), values);
  assert.equal(a.region.status().slots, 1);
});


test('workers divide active geographic regions even when the active regions share a column', async t => {
  const a = await setup(t);
  a.setupLocal(0);
  a.setupLocal(1);
  const ids = [tileAt(a.grid, 0, 1), tileAt(a.grid, 1, 2), tileAt(a.grid, 0, 19)];
  await a.bus.request(ROOT + '.interest', { v: VERSION, world: a.world.id, seq: 1, worker: 'geography', full: ids });
  await a.step();
  const regions = a.region.status().regionAssignments;
  assert.deepEqual(regions.map(([id]) => id), [0, 2]);
  assert.notEqual(regions[0][1], regions[1][1]);
  assert(ids.every(id => a.region.tile(id)));
});
