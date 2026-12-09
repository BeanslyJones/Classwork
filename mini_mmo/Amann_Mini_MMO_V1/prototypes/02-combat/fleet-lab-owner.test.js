'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createBus } = require('../shared/bus.js');
const { makeAssembly } = require('./modules/fleet-blocks.js');
const { scannerRange } = require('./modules/fleet-equipment.js');
const { createFleetLabOwner } = require('./fleet-lab-owner.js');

const config = { craft: 'cutter', mode: 'cutter', blueprint: makeAssembly('cutter'),
  zoneId: 'A', scannerId: 'seam', cutterId: 'resonant', engineId: 'sealed', weaponId: 'seam' };

test('owning ship worker applies cached zones to live scans and completed cutting passes', async t => {
  const bus = createBus();
  let now = 0, zone = 'B', cuts = 0;
  const owner = createFleetLabOwner(bus, 0, () => ({
    sample: () => ({ source: 'geo', zone }),
    disturb: () => { cuts++; },
  }), () => now);
  const other = createFleetLabOwner(bus, 1, () => ({}), () => now);
  t.after(() => { owner.stop(); other.stop(); });
  const open = await bus.request('fleet.lab.0', { action: 'open', ...config });
  assert.equal(open.ok, true);
  assert.equal(open.snapshot.environment.zone, 'B');
  const contact = (action, rest = {}) => bus.request('fleet.lab.0', { action, token: open.token, ...rest });
  assert.equal(owner.interests().length, 1);
  assert.equal((await bus.request('fleet.lab.1', { action: 'state', token: open.token })).ok, false);

  const bloom = (await contact('scan')).result;
  zone = 'C';
  const brine = (await contact('scan')).result;
  assert.equal(bloom.range, scannerRange('seam', 'B'));
  assert.equal(brine.range, scannerRange('seam', 'C'));
  assert(bloom.range > brine.range && bloom.cost < brine.cost && bloom.signal > brine.signal);

  zone = 'B';
  for (let i = 0; i < 80; i++) {
    now += 100;
    owner.advance();
  }
  assert((await contact('state')).snapshot.cargo > 0);
  assert(cuts > 0);
  await contact('state', { paused: true });
  assert.equal(owner.interests().length, 0);
  now += 31000;
  owner.advance();
  assert.equal((await contact('state')).ok, false);
});

test('client cannot supply power, cargo, installed equipment or a fabricated scan target', async t => {
  const bus = createBus();
  const owner = createFleetLabOwner(bus, 0, () => ({ sample: () => null }));
  t.after(() => owner.stop());
  assert.equal((await bus.request('fleet.lab.0', { action: 'open', ...config, scannerId: '__proto__' })).ok, false);
  const request = { ...config, blueprint: {
    nodes: config.blueprint.nodes.filter(n => n.type !== 'scanner'),
  }, hasScanner: true, cargo: 999, energy: 999999, action: 'open' };
  const open = await bus.request('fleet.lab.0', request);
  assert.equal(open.snapshot.environment.source, 'manual');
  assert.equal(open.snapshot.cargo, 0);
  assert.equal(open.snapshot.energy, 100);
  const scan = await bus.request('fleet.lab.0', { action: 'scan', token: open.token,
    target: { distance: 0, signature: 20 }, hasScanner: true });
  assert.equal(scan.result.ok, false);
});
