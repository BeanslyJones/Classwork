'use strict';
// Measures how rad-map edges move between maps: real weather motion, versus the wobble that rebuilding the outlines adds,
// versus what is left after moving shapes predict the motion (the jump players would see at each map swap).
// Usage: node tools/rad-map-motion.cjs [seed] [warmupSteps]
const B = require('../prototypes/shared/wx/bands.js'), R = require('../prototypes/shared/wx/rad-map.js');
const seed = Number(process.argv[2] || 42), warm = Number(process.argv[3] || 600);
const P = []; for (let k = 0; k < 40000; k++) P.push([(k * 7.31) % 256, 4 + (k * 3.17) % 120]);
const changed = (a, ta, b, tb) => { let c = 0; for (const p of P) if (R.radAt(a, p[0], p[1], ta) !== R.radAt(b, p[0], p[1], tb)) c++; return c / P.length; };
const edgeLen = m => { let L = 0; for (const r of m.rings) { const q = r.pts; for (let i = 0; i < q.length; i += 2) { const j = (i + 2) % q.length; L += Math.hypot(q[j] - q[i], q[j + 1] - q[i + 1]) / R.Q; } } return L / 2; };
const shiftKm = (frac, m) => frac * 256 * 120 / edgeLen(m) * 19.75; // mean edge shift: changed area / edge length
const s = new B.Bands(seed), t = new B.Bands(seed); for (let i = 0; i < warm; i++) { s.step(); t.step(); }
const SPAN = 16, rows = []; let clamps = 0;
for (let k = 0; k < 20; k++) {
  for (let g = 0; g < 4; g++) for (let i = 0; i < t.d[g].length; i += 1) t.d[g][i] = s.d[g][i] * (1 + 1e-4 * Math.sin(i * 12.9898 + k)); // a copy with tiny noise
  t.tick = s.tick;
  const a = R.build(s, { tick0: k * SPAN, swapTick: (k + 1) * SPAN }), w = R.build(t, { tick0: k * SPAN, swapTick: (k + 1) * SPAN });
  s.step(); t.step(); const b = R.build(s, { tick0: (k + 1) * SPAN, swapTick: (k + 2) * SPAN }); clamps += a.clamped || 0;
  rows.push({ wobble: changed(a, k * SPAN, w, k * SPAN), real: changed(a, k * SPAN, b, (k + 1) * SPAN), swap: changed(a, (k + 1) * SPAN, b, (k + 1) * SPAN), m: a });
}
const avg = f => rows.reduce((x, r) => x + f(r), 0) / rows.length, m = rows[0].m;
const wob = avg(r => r.wobble), real = avg(r => r.real), swap = avg(r => r.swap);
console.log(`seed ${seed}, after ${warm} steps, ${rows.length} map pairs, ${P.length} points`);
console.log(`rebuild wobble (same weather, rebuilt): ${(wob * 100).toFixed(2)}% of points flip, edge shift ${shiftKm(wob, m).toFixed(2)} km`);
console.log(`one step, maps swapped (no motion):   ${(real * 100).toFixed(2)}% of points flip, edge shift ${shiftKm(real, m).toFixed(2)} km`);
console.log(`one step, moving shapes, at the swap: ${(swap * 100).toFixed(2)}% of points flip, edge shift ${shiftKm(swap, m).toFixed(2)} km`);
console.log(`share of the per-step change that is rebuild wobble: ${(wob / real * 100).toFixed(0)}%; removed by moving shapes: ${((1 - swap / real) * 100).toFixed(0)}%; point speeds clamped: ${clamps}`);
