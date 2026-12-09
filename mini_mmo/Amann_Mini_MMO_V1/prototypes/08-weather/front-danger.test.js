'use strict';
// Front danger: passable in a short straight run, dangerous to ride or weave along. Same answer on every machine.
const test = require('node:test'), assert = require('node:assert/strict');
const B = require('../shared/wx/bands.js'), R = require('../shared/wx/rad-map.js'), F = require('../shared/wx/front-danger.js');
const map = (() => { const s = new B.Bands(42); for (let i = 0; i < 120; i++) s.step(); return R.decode(R.encode(R.build(s, { tick0: 0, swapTick: 16 }))); })();
const T = F.TUNABLES, run = (seq) => { const st = F.fresh(); let dmg = 0, peak = 0; for (const [rad, level, ms] of seq) for (let t = 0; t < ms; t += 50) { F.step(st, { rad, level }, 50); dmg += st.damage; peak = Math.max(peak, st.meter); } return { st, dmg, peak }; };

test('the map gives all three levels, and a front is exactly where no radiation leads', () => {
  const seen = [0, 0, 0];
  for (let py = 0; py < map.ny * R.Q; py += 7) for (let px = 0; px < map.nx * R.Q; px += 11) {
    const s = F.sense(map, px, py, 0); seen[s.level]++;
    if (s.level === 2) assert.equal(R.radAtQ(map, px, py, 0), -1);
  }
  assert.ok(seen[0] > seen[1] && seen[1] > 0 && seen[2] > 0, 'clear > edge > 0 and fronts exist: ' + seen);
});

test('every boundary is dangerous: a point next to a different radiation is an edge even with no black strip', () => {
  let found = false;
  for (let py = 40; py < map.ny * R.Q - 40 && !found; py += 3) for (let px = 0; px < map.nx * R.Q - 1 && !found; px++) {
    const a = R.radAtQ(map, px, py, 0), b = R.radAtQ(map, px + 1, py, 0);
    if (a >= 0 && b >= 0 && a !== b) { found = true; assert.equal(F.sense(map, px, py, 0).level, 1); assert.equal(F.sense(map, px + 1, py, 0).level, 1); }
  }
  assert.ok(found, 'found a clean boundary');
});

test('the same answer every time and on every copy of the map (whole numbers only)', () => {
  const copy = R.decode(R.encode(map));
  for (let k = 0; k < 3000; k++) { const px = (k * 97) % (map.nx * R.Q), py = (k * 31) % (map.ny * R.Q - R.Q); assert.deepEqual(F.sense(copy, px, py, 8), F.sense(map, px, py, 8)); }
});

test('piercing a narrow front in a straight line is survivable', () => {
  // edge 0.35 s, front 0.3 s, edge 0.35 s, coming out in a different radiation
  const r = run([[0, 0, 2000], [0, 1, 350], [-1, 2, 300], [1, 1, 350], [1, 0, 3000]]);
  assert.ok(r.peak < T.FULL, 'peak ' + r.peak); assert.equal(r.dmg, 0); assert.equal(r.st.meter, 0, 'drains back to empty');
});

test('riding an edge does damage within a few seconds', () => {
  const r = run([[0, 1, 2000]]); assert.equal(r.dmg, 0, 'not yet at 2 s');
  const r2 = run([[0, 1, 6000]]); assert.ok(r2.dmg > 0, 'damage by 6 s');
});

test('sitting in a front does damage after about a second', () => {
  assert.equal(run([[-1, 2, 950]]).dmg, 0); assert.ok(run([[-1, 2, 2000]]).dmg > 0);
});

test('weaving between radiations builds up shocks and does damage', () => {
  const seq = []; for (let i = 0; i < 6; i++) seq.push([i % 2, 1, 300]);
  assert.ok(run(seq).dmg > 0);
});
