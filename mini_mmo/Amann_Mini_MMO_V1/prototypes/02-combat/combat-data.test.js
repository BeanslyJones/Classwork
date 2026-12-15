'use strict';
// Build 72 [OURS - gap-fill]: combat numbers live in data/combat-data.js; sim.js reads them and keeps its own mutable copy.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const D = require('./data/combat-data.js');
const sim = require('./sim.js');

test('library values equal the numbers that were in sim.js (pinned from the build 71 file)', () => {
  const tv = (k, v, min, max) => { assert.equal(D.tunables[k].value, v, k); assert.equal(D.tunables[k].min, min, k + ' min'); assert.equal(D.tunables[k].max, max, k + ' max'); };
  tv('tickRate', 30, 10, 120); tv('arenaRadius', 560, 200, 2000); tv('momentumDrain', 0.0275, 0, 0.5); tv('crystallizeSec', 1.2, 0.1, 5);
  tv('missileSpeed', 175, 60, 400); tv('torpedoReload', 4.0, 0.5, 15); tv('fleetBudget', 2000, 300, 10000); tv('gateDormantDist', 1400, 200, 8000);
  assert.equal(D.tunables.fleetDeploySec.value, require('../shared/constants.js').FLEET_DEPLOY_SEC);
  assert.equal(D.tunables.lockCatch.tooltip, 'Lock is 100% with the icon inside the target\'s health ring, falling to 1% this far beyond it (0 past that).');
  assert.equal(Object.keys(D.tunables).length, 68);
  assert.deepEqual(Object.keys(D.classes), ['fighter', 'bomber', 'heavy', 'interceptor', 'aaa', 'torpedo', 'capital', 'carrier', 'missileBoat']);
  const c = D.classes;
  assert.equal(c.fighter.speed, 150); assert.equal(c.fighter.turnRadius, 110); assert.equal(c.fighter.damage, 7.2); assert.equal(c.fighter.projTtl, 1.51);
  assert.equal(c.bomber.aoe, 72); assert.equal(c.bomber.cooldown, 0.533); assert.equal(c.interceptor.energyMax, 58);
  assert.equal(c.heavy.launcher, 'rocket'); assert.equal(c.torpedo.vsCapital, 4.0); assert.equal(c.torpedo.manualOnly, true);
  assert.equal(c.capital.energyMax, 678); assert.equal(c.capital.size, 2.2); assert.equal(c.capital.turrets.length, 2);
  assert.equal(c.capital.turrets[0].traverse, Math.PI / 4); assert.deepEqual(c.capital.battery, { max: 300, recharge: 5, range: 200, rate: 15 });
  assert.deepEqual(c.capital.weakPoints[0], { type: 'bridge', x: 1.05, y: 0, r: 0.4 });
  assert.equal(c.carrier.energyMax, 1600); assert.equal(c.carrier.noStall, true); assert.equal(c.missileBoat.launcher, 'missile');
  assert.deepEqual(D.ordnance.torpedo, { ttl: 6, damage: 38.8, aoe: 30, cost: 6, vsCapital: 4.0 });
  assert.deepEqual(D.lockGrades, { speed: [1.7, 1.7, 1.0, 0.55], lock: [0, 0.5, 0.8, 1] });
});
test('sim.js hands out the same numbers, in the same order, with the same export names', () => {
  assert.deepEqual(sim.TUNABLES, D.tunables); assert.deepEqual(sim.CLASSES, D.classes);
  assert.deepEqual(Object.keys(sim.TUNABLES), Object.keys(D.tunables)); assert.deepEqual(sim.CLASS_LIST, Object.keys(D.classes));
  for (const k of ['Sim', 'TUNABLES', 'CLASSES', 'CLASS_LIST', 'BUILDABLE', 'SONGS', 'iconRadius', 'lockZoneRadius', 'drPredict', 'mulberry32', 'PLAYER', 'ENEMY'])
    assert.ok(k in sim, k);
  assert.equal(sim.iconRadius({ unitRadius: 10 }, 'bomber'), 10 * 1 * 1.3); assert.equal(sim.iconRadius({ unitRadius: 10 }, 'interceptor'), 10 * 0.8);
});
test('the library is deep-frozen; sim.js has its own mutable copy that tune commands can change', () => {
  assert.ok(Object.isFrozen(D) && Object.isFrozen(D.tunables) && Object.isFrozen(D.tunables.tickRate) && Object.isFrozen(D.classes.capital.weakPoints[0]) && Object.isFrozen(D.lockGrades.speed));
  assert.throws(() => { D.tunables.tickRate.value = 99; }, TypeError);
  assert.notEqual(sim.TUNABLES, D.tunables); assert.notEqual(sim.CLASSES.capital, D.classes.capital);
  const before = sim.TUNABLES.minSpeed.value;
  sim.TUNABLES.minSpeed.value = before + 1; sim.CLASSES.fighter.speed += 1;
  try { assert.equal(D.tunables.minSpeed.value, before); assert.equal(D.classes.fighter.speed, 150); assert.equal(new sim.Sim(1).T.minSpeed, before + 1); }
  finally { sim.TUNABLES.minSpeed.value = before; sim.CLASSES.fighter.speed -= 1; }
  const m = D.copy(D.tunables); m.tickRate.value = 5; assert.equal(D.tunables.tickRate.value, 30);
});
test('sim.js no longer holds the moved literals', () => {
  const src = fs.readFileSync(path.join(__dirname, 'sim.js'), 'utf8');
  for (const re of [/momentumDrain:\s*\{/, /0\.0275/, /turnRadius:\s*110/, /weakPoints:\s*\[/, /energyMax:\s*678/, /38\.8/, /\[1\.7, 1\.7/, /clsName === 'bomber'/, /Lock is 100% with the icon/])
    assert.ok(!re.test(src), String(re));
  assert.match(src, /data\/combat-data\.js/);
});
test('page and server load the library before sim.js', () => {
  const html = fs.readFileSync(path.join(__dirname, 'combat.html'), 'utf8');
  assert.ok(html.indexOf('data/combat-data.js') > html.indexOf('constants.js') && html.indexOf('data/combat-data.js') < html.indexOf('<script src="sim.js">'));
  assert.match(fs.readFileSync(path.join(__dirname, 'server.js'), 'utf8'), /'\/data\/combat-data\.js': \['data\/combat-data\.js', JS\]/);
});
