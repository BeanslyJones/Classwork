'use strict';
// Build 41: the ship builder reaches battle. Layout.fit turns neighbour pros and cons into speed and fire multipliers,
// sortie copies them onto each ship, and the battle sim uses them (one multiplication per moving ship and firing gun).
const test = require('node:test'), assert = require('node:assert/strict');
const C = require('../../shared/components/index.js'), cat = C.loadCatalogue(), L = C.Layout;
const I = (uid, type, x, y, rotation = 0) => ({ uid, type, x, y, rotation, rank: 0, size: 0 });
const g = { w: 14, h: 9, front: 'E' }, fit = items => L.fit({ grid: g, size: 0, items }, cat);

test('no engines or guns: no change', () => { assert.deepEqual(fit([]), { speed: 1, fire: 1, armor: 1 }); assert.deepEqual(fit([I('r', 'reactor', 2, 2)]), { speed: 1, fire: 1, armor: 1 }); });
test('a capacitor beside a gun raises fire rate; apart it does nothing', () => {
  const gun = I('w', 'mass-driver', 4, 4), near = fit([gun, I('c', 'capacitor', 3, 4)]), far = fit([gun, I('c', 'capacitor', 0, 0)]);
  assert.ok(near.fire > 1, 'near ' + near.fire); assert.equal(far.fire, 1);
});
test('engines crowded together lose thrust; a radiation core beside an engine gains it', () => {
  const e = I('e', 'drive-engine', 4, 4), alone = fit([e]).speed;
  assert.equal(alone, 1);
  let crowded = null, cored = null;
  for (let x = 0; x < 13 && (crowded === null || cored === null); x++) for (let y = 0; y < 9; y++) {
    const pair = [e, I('e2', 'drive-engine', x, y)]; if (L.occupancy({ grid: g, size: 0, items: pair }, cat).issues.some(i => i.level === 'error')) continue;
    const f = fit(pair).speed; if (f < 1 && crowded === null) crowded = f;
    const withCore = [e, I('k', 'radiation-core', x, y)]; if (!L.occupancy({ grid: g, size: 0, items: withCore }, cat).issues.some(i => i.level === 'error')) { const f2 = fit(withCore).speed; if (f2 > 1 && cored === null) cored = f2; }
  }
  assert.ok(crowded !== null && crowded < 1, 'crowded'); assert.ok(cored !== null && cored > 1, 'cored');
});
test('the same answer every time, kept between 0.5 and 1.6, in thousandths', () => {
  const items = [I('w', 'mass-driver', 4, 4), I('c', 'capacitor', 3, 4), I('p', 'plasma-capacitor', 5, 4)];
  const a = fit(items), b = fit(items.map(x => ({ ...x })));
  assert.deepEqual(a, b); for (const v of Object.values(a)) { assert.ok(v >= 0.5 && v <= 1.6); assert.equal(Math.round(v * 1000) / 1000, v); }
});
test('sortie copies the fit onto the ship and the battle sim uses it for gun reloads', () => {
  const S = require('./sortie.js');
  const sim = { sortie: { layouts: { 7: { grid: g, size: 0, items: [I('w', 'mass-driver', 4, 4), I('c', 'capacitor', 3, 4)] } } }, units: { 7: { id: 7 } }, shardOwns: () => true, mining: null };
  S.refreshFit(sim); assert.ok(sim.units[7].fit.fire > 1); assert.equal(sim.sortie.fit[7], sim.units[7].fit);
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'sim.js'), 'utf8');
  assert.ok(/g\.cooldown -= dt \* \(1 \+ T\.fireRateBonus \* g\.lockQ\) \* \(u\.fit\?\.fire \|\| 1\)/.test(src)); assert.equal((src.match(/u\.fit\?\.speed \|\| 1/g) || []).length, 2);
});
test('a part right behind an engine blocks its exhaust: less thrust, slower in battle; beside it, no block', () => {
  const e = I('e', 'drive-engine', 6, 4), r = cat.resolve('drive-engine', { rank: 0, size: 0 }).cells;
  const behind = fit([e, I('b', 'battery', 5, 4)]).speed, side = fit([e, I('b', 'battery', 6, 4 + Math.max(...r.map(c => c[1])) + 1)]).speed;
  assert.ok(behind < 1, 'behind ' + behind); assert.ok(side >= 1, 'beside ' + side);
});
test('armour: armour beside a reactor makes the ship take less damage from shots; heat beside fuel makes it take more', () => {
  assert.equal(fit([I('r', 'reactor', 4, 4)]).armor, 1);
  const rc = cat.resolve('reactor', { rank: 0, size: 0 }).cells, w = Math.max(...rc.map(c => c[0])) + 1;
  assert.ok(fit([I('r', 'reactor', 4, 4), I('a', 'armor-plate', 4 + w, 4)]).armor < 1, 'armoured');
  assert.ok(fit([I('f', 'fuel-tank', 3, 4), I('r', 'reactor', 4, 4)]).armor > 1, 'fragile fuel');
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'sim.js'), 'utf8');
  assert.ok(src.includes("if (cause === 'shot' && u.fit) amount *= u.fit.armor || 1;"), 'shots use it; breaches do not');
});
