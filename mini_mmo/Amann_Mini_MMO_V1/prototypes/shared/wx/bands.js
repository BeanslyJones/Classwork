// WEATHER — BANDS (Jupiter-style). Owner 2026-12-04: "bands mixing, joining up, getting pulled away by the friction of other
// bands. Not one front moving across the map. More like Jupiter than Earth."
//
// The planet is a longitude/latitude grid (wraps east-west, poles at top and bottom). Four gases are carried as concentrations,
// so they can mix. The wind is:
//   1. jets: alternating east/west streams by latitude, plus the whole planet's rotation (drift);
//   2. eddies: point vortices born where two jets shear past each other (spinning the way the shear turns), carried by the
//      jets, merging when two of the same spin come close, fading over their life.
// Nothing is re-supplied (owner): where gases are churned together they REACT and are used up, turning into crystal. Used-up gas
// leaves LOW PRESSURE (a cell holding less than full). Where pressure gets very low, the planet's LEAST ABUNDANT radiation spawns
// there and a storm (a strong eddy) is born with it. So gas totals balance themselves through crystals and storms.
// Deterministic: a seeded random stream owned only by this simulation. Server-authoritative: players get snapshots, not the state.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./rng.js'));
  else (root.Wx = root.Wx || {}).bands = factory(root.Wx.rng);
})(typeof self !== 'undefined' ? self : this, function (rng) {
  'use strict';

  const TUNABLES = {
    nx:           { value: 256,  min: 64,  max: 1024, tooltip: 'Grid cells around the planet (longitude). 256 on a 1,000-mile planet = about 20 km cells. (reset)' },
    ny:           { value: 128,  min: 32,  max: 512,  tooltip: 'Grid cells pole to pole (latitude). (reset)' },
    bands:        { value: 8,    min: 2,   max: 20,   tooltip: 'Number of jets (bands) from pole to pole. Neighbouring jets flow opposite ways. (reset)' },
    jetSpeed:     { value: 6,    min: 0,   max: 30,   tooltip: 'Jet speed, in cells per weather second.' },
    drift:        { value: -2,   min: -20, max: 20,   tooltip: 'Planet rotation: the whole pattern streams this way (negative = right to left).' },
    jetWobble:    { value: 0.25, min: 0,   max: 1,    tooltip: 'How much the jets meander north-south along their length.' },
    // VERTICAL MIXING (owner 2026-12-04: "cells that can move vertically also, to mix the bands more")
    rollCells:    { value: 6,    min: 0,   max: 24,   tooltip: 'Overturning cells around the planet (like Hadley cells): each lifts gas north on one side and pushes it south on the other. 0 = off. Never piles up or empties gas.' },
    rollStrength: { value: 0.8,    min: 0,   max: 12,   tooltip: 'North-south speed of the overturning cells (cells per weather second).' },
    rollSpan:     { value: 2,    min: 0.5, max: 8,    tooltip: 'How many bands one overturning cell spans from top to bottom.' },
    rollDrift:    { value: 1,    min: -10, max: 10,   tooltip: 'How fast the overturning cells travel east-west around the planet.' },
    rollVariety:  { value: 0.6,  min: 0,   max: 1,    tooltip: 'Breaks up the even spacing of the overturning cells with a second set of a different size, span and drift (0 = perfectly regular).' },
    eddyWander:   { value: 3,    min: 0,   max: 6,    tooltip: 'Storms also drift north or south at up to this speed, crossing bands and carrying their gas into the next band. 0 = they stay on their band edge.' },
    eddyRate:     { value: 0.6,  min: 0,   max: 10,   tooltip: 'Eddies born per weather second (all band edges together).' },
    eddyStrength: { value: 25,   min: 0,   max: 200,  tooltip: 'How hard a new eddy spins.' },
    eddyCore:     { value: 3,    min: 0.5, max: 20,   tooltip: 'Eddy core size, in cells (smaller = tighter curls).' },
    eddyReach:    { value: 0.5,  min: 0.1, max: 3,    tooltip: 'How far an eddy\'s wind reaches, as a share of one band\'s width. Small = it only rolls up its own band edge; large = it stirs neighbouring bands too.' },
    eddyLife:     { value: 60,   min: 5,   max: 600,  tooltip: 'Weather seconds for an eddy to fade away.' },
    maxEddies:    { value: 160,  min: 0,   max: 600,  tooltip: 'Most eddies alive at once (cost grows with this).' },
    mergeDist:    { value: 2.5,  min: 0,   max: 15,   tooltip: 'Two eddies of the same spin closer than this (cells) join into one bigger storm.' },
    reactMix:     { value: 0.25, min: 0.05,max: 0.5,  tooltip: 'Two gases react where each holds at least this share of a cell (lower = more of the mixing zone reacts).' },
    reactRate:    { value: 0.01, min: 0,   max: 1,    tooltip: 'How fast mixed gases are used up (per weather second).' },
    crystalYield: { value: 1,    min: 0,   max: 100,  tooltip: 'Crystals made per cell-full of gas used up.' },
    lowPressure:  { value: 0.6,  min: 0.1, max: 0.95, tooltip: 'A cell holding less than this much gas (1 = full) is very low pressure: the rarest radiation spawns there and a storm starts.' },
    spawnFill:    { value: 0.6,  min: 0,   max: 1,    tooltip: 'How much of the missing gas the spawning radiation fills in at once.' },
    spawnRadius:  { value: 2,    min: 0,   max: 10,   tooltip: 'Cells around a spawn point that also fill in.' },
    stormStrength:{ value: 90,   min: 0,   max: 400,  tooltip: 'Spin of the storm a spawn starts.' },
    stormGap:     { value: 8,    min: 0,   max: 60,   tooltip: 'No new spawn storm within this many cells of a living one.' },
    exposure:     { value: 1,    min: 0,   max: 1,    tooltip: 'How much reaction depends on exposed surface: 1 = gas with more edge touching other gas reacts faster (sprays and wisps are eaten, round bubbles survive); 0 = only how mixed a cell is.' },
    bubbleSize:   { value: 3,    min: 1,   max: 12,   tooltip: 'Condensation looks this many cells around (bigger = gas gathers into bigger bubbles instead of small specks).' },
    cohesion:     { value: 0.3,  min: 0,   max: 1,    tooltip: 'Condensation: neighbouring cells swap gas so each gas gathers where there is already more of it. Fluff condenses into bubbles; no cell gains or loses total. Too high makes speckle.' },
    sharpen:      { value: 1,    min: 0,   max: 1,    tooltip: 'Keeps edges and filaments crisp: the gas is traced back and forward and half the difference is corrected (costs about twice the carrying work). 0 = plain, blurrier.' },
    dt:           { value: 0.5,  min: 0.05,max: 2,    tooltip: 'Weather seconds per step.' },
  };
  const GASES = ['cinder', 'bloom', 'brine', 'halo'];
  const RESET = ['nx', 'ny', 'bands'];

  function Bands(seed, overrides) {
    this.seed = seed >>> 0; this.T = {};
    for (const k in TUNABLES) this.T[k] = TUNABLES[k].value;
    if (overrides) for (const k in overrides) { if (!(k in this.T)) throw new Error('unknown band tunable: ' + k); this.T[k] = overrides[k]; }
    const T = this.T, NX = this.NX = Math.round(T.nx), NY = this.NY = Math.round(T.ny), N = NX * NY;
    this.rng = rng.mulberry32(this.seed ^ 0xB4D5);
    this.tick = 0; this.time = 0; this.merges = 0; this.born = 0; this.crystals = [0, 0, 0, 0]; this.spawns = [0, 0, 0, 0]; this.events = []; this.acc = new Float32Array(NX * NY); this.accGas = new Int8Array(NX * NY);
    // which gas each band (strip between jet flanks) belongs to: cycle the four, starting point from the seed
    const off = Math.floor(this.rng() * 4); this.bandGas = []; for (let b = 0; b < Math.round(T.bands); b++) this.bandGas.push((b + off) % 4);
    this.d = [0, 1, 2, 3].map(() => new Float32Array(N)); this.d2 = [0, 1, 2, 3].map(() => new Float32Array(N));
    for (let j = 0; j < NY; j++) { const g = this.homeGas(j); for (let i = 0; i < NX; i++) this.d[g][j * NX + i] = 1; }
    // coarse eddy-velocity grid
    this.CX = Math.max(16, NX >> 2); this.CY = Math.max(8, NY >> 2);
    this.eu = new Float32Array(this.CX * this.CY); this.ev = new Float32Array(this.CX * this.CY);
    this.eddies = [];
  }
  Bands.prototype.homeGas = function (j) { const b = Math.min(this.bandGas.length - 1, Math.floor((j + 0.5) / this.NY * this.bandGas.length)); return this.bandGas[b]; };
  // zonal wind at latitude row y (cells/s): alternating jets + planet drift, meandering slowly along x
  Bands.prototype.jet = function (x, y) {
    const T = this.T, NY = this.NY, B = this.bandGas.length;
    const wob = T.jetWobble * Math.sin(x / this.NX * 6.283 * 3 + this.time * 0.05 + y * 0.3);
    return T.jetSpeed * Math.sin((y + 0.5 + wob) / NY * Math.PI * B) + T.drift;
  };
  // Overturning cells: an incompressible roll pattern (u = dpsi/dy, v = -dpsi/dx) so it moves gas north and south without
  // piling it up or emptying cells. kx: rollCells waves around the planet; ky: one roll spans rollSpan bands.
  Bands.prototype.roll = function (x, y) {
    const T = this.T; if (!T.rollCells || !T.rollStrength) return [0, 0];
    if (this.rollPhase === undefined) this.rollPhase = (this.seed % 1000) / 1000 * 6.283;
    // one roll mode: stream function A/kx sin(kx(x - drift t) + p) sin(ky y); peak north-south speed A
    const mode = (cells, span, drift, A, p) => { const kx = 6.283 * cells / this.NX, ky = Math.PI * this.bandGas.length / (span * this.NY), ph = kx * (x - drift * this.time) + p;
      return [A * (ky / kx) * Math.sin(ph) * Math.cos(ky * y), -A * Math.cos(ph) * Math.sin(ky * y)]; };
    const n = Math.round(T.rollCells), a = mode(n, T.rollSpan, T.rollDrift, T.rollStrength * (1 - 0.4 * T.rollVariety), 0);
    if (!T.rollVariety) return a;
    // a second set: a different number of cells, a taller span and its own drift, so the pattern never repeats evenly
    const b = mode(n + 2 + (this.seed % 3), T.rollSpan * 1.6, -T.rollDrift * 1.7, T.rollStrength * 0.7 * T.rollVariety, this.rollPhase);
    return [a[0] + b[0], a[1] + b[1]];
  };
  // the wind that carries gas at a point (cells per weather second): jets + eddies + overturning rolls, as in step()
  Bands.prototype.windAt = function (x, y) {
    const [eu, ev] = this.sampleEddyGrid(x, y), [ru, rv] = this.roll(x, y); return [this.jet(x, y) + eu + ru, ev + rv];
  };
  Bands.prototype.wrapDX = function (dx) { const NX = this.NX; return dx > NX / 2 ? dx - NX : (dx < -NX / 2 ? dx + NX : dx); };
  // eddy velocity at a point from all eddies (smoothed point vortices)
  Bands.prototype.eddyAt = function (x, y, skip) {
    let u = 0, v = 0; const c2 = this.T.eddyCore * this.T.eddyCore, R = this.T.eddyReach * this.NY / this.bandGas.length, R2 = R * R, cut = 9 * R2;
    for (const e of this.eddies) { if (e === skip) continue; const dx = this.wrapDX(x - e.x), dy = y - e.y, d2 = dx * dx + dy * dy; if (d2 > cut) continue;
      const k = e.g / (6.283 * (d2 + c2)) * Math.exp(-d2 / R2); u -= dy * k; v += dx * k; }
    return [u, v];
  };
  Bands.prototype.sampleEddyGrid = function (x, y) {
    const CX = this.CX, CY = this.CY, fx = ((x / this.NX * CX) % CX + CX) % CX, fy = Math.max(0, Math.min(CY - 1.001, y / this.NY * CY - 0.5));
    const ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy, ix1 = (ix + 1) % CX, a = iy * CX, b = (iy + 1) * CX;
    const u = (this.eu[a + ix] * (1 - tx) + this.eu[a + ix1] * tx) * (1 - ty) + (this.eu[b + ix] * (1 - tx) + this.eu[b + ix1] * tx) * ty;
    const v = (this.ev[a + ix] * (1 - tx) + this.ev[a + ix1] * tx) * (1 - ty) + (this.ev[b + ix] * (1 - tx) + this.ev[b + ix1] * tx) * ty;
    return [u, v];
  };

  Bands.prototype.step = function () {
    const T = this.T, NX = this.NX, NY = this.NY, dt = T.dt, B = this.bandGas.length;
    // 1) eddies are born where jets shear (the flanks between bands), spinning with the shear
    let births = T.eddyRate * dt; while (births > 0 && this.eddies.length < T.maxEddies) {
      if (births < 1 && this.rng() > births) break; births -= 1;
      const flank = 1 + Math.floor(this.rng() * (B - 1)), y = flank / B * NY + (this.rng() - 0.5) * 2, x = this.rng() * NX;
      const shear = this.jet(x, y + 1) - this.jet(x, y - 1);
      this.eddies.push({ x, y, g: -Math.sign(shear || 1) * T.eddyStrength * (0.5 + this.rng()), age: 0, wander: (this.rng() * 2 - 1) }); this.born++;
    }
    // 2) eddies move with the jets and each other, fade, and merge when two of the same spin meet
    const moves = this.eddies.map(e => { const [u, v] = this.eddyAt(e.x, e.y, e), [ru, rv] = this.roll(e.x, e.y); return [this.jet(e.x, e.y) + u + ru, v + rv + (e.wander || 0) * T.eddyWander]; });
    this.eddies.forEach((e, k) => { e.x = ((e.x + moves[k][0] * dt) % NX + NX) % NX; e.y = Math.max(0.5, Math.min(NY - 0.5, e.y + moves[k][1] * dt)); e.age += dt; e.g *= 1 - dt / T.eddyLife; });
    for (let a = 0; a < this.eddies.length; a++) for (let b = a + 1; b < this.eddies.length; b++) {
      const A = this.eddies[a], Bv = this.eddies[b]; if (Math.sign(A.g) !== Math.sign(Bv.g)) continue;
      const dx = this.wrapDX(Bv.x - A.x), dy = Bv.y - A.y; if (dx * dx + dy * dy > T.mergeDist * T.mergeDist) continue;
      const w = Math.abs(A.g) + Math.abs(Bv.g); A.x = ((A.x + dx * Math.abs(Bv.g) / w) % NX + NX) % NX; A.y += dy * Math.abs(Bv.g) / w; A.g += Bv.g; A.age = Math.min(A.age, Bv.age);
      this.eddies.splice(b, 1); b--; this.merges++;
    }
    this.eddies = this.eddies.filter(e => Math.abs(e.g) > T.eddyStrength * 0.05);
    // 3) eddy wind on the coarse grid
    const CX = this.CX, CY = this.CY;
    for (let j = 0; j < CY; j++) for (let i = 0; i < CX; i++) { const [u, v] = this.eddyAt((i + 0.5) * NX / CX, (j + 0.5) * NY / CY, null); this.eu[j * CX + i] = u; this.ev[j * CX + i] = v; }
    // 4) carry the gases with the wind (semi-Lagrangian: look back along the wind and read what was there). One wind for all
    //    gases, so it is the same for every gas (conservative). Not normalised: the total in a cell is its pressure. With
    //    sharpen, the result is traced forward again and half the error is corrected (MacCormack), clamped so nothing overshoots.
    const d = this.d, o = this.d2, N = NX * NY;
    if (!this.bk || this.bk.length !== N * 4) { this.bk = new Int32Array(N * 4); this.bw = new Float32Array(N * 2); this.fk = new Int32Array(N * 4); this.fw = new Float32Array(N * 2); this.hat = new Float32Array(N); }
    const bk = this.bk, bw = this.bw, fk = this.fk, fw = this.fw, sharpen = T.sharpen;
    const setTrace = (K, Wt, idx, x, y) => { x = ((x % NX) + NX) % NX; y = Math.max(0, Math.min(NY - 1, y)); const x0 = Math.floor(x), y0 = Math.floor(y), x1 = (x0 + 1) % NX, y1 = Math.min(NY - 1, y0 + 1);
      K[idx * 4] = y0 * NX + x0; K[idx * 4 + 1] = y0 * NX + x1; K[idx * 4 + 2] = y1 * NX + x0; K[idx * 4 + 3] = y1 * NX + x1; Wt[idx * 2] = x - x0; Wt[idx * 2 + 1] = y - y0; };
    const interp = (s, K, Wt, idx) => { const tx = Wt[idx * 2], ty = Wt[idx * 2 + 1], q = idx * 4; return (s[K[q]] * (1 - tx) + s[K[q + 1]] * tx) * (1 - ty) + (s[K[q + 2]] * (1 - tx) + s[K[q + 3]] * tx) * ty; };
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const [eu, ev0] = this.sampleEddyGrid(i + 0.5, j + 0.5), [ru, rv] = this.roll(i + 0.5, j + 0.5), u = this.jet(i + 0.5, j + 0.5) + eu + ru, ev = ev0 + rv, idx = j * NX + i;
      setTrace(bk, bw, idx, i - u * dt, j - ev * dt); if (sharpen > 0) setTrace(fk, fw, idx, i + u * dt, j + ev * dt);
    }
    for (let g = 0; g < 4; g++) {
      const s = d[g], h = this.hat, out = o[g];
      let before = 0; for (let idx = 0; idx < N; idx++) before += s[idx];
      for (let idx = 0; idx < N; idx++) h[idx] = interp(s, bk, bw, idx);
      if (sharpen > 0) for (let idx = 0; idx < N; idx++) {
        const back = interp(h, fk, fw, idx), q = idx * 4; let v = h[idx] + 0.5 * sharpen * (s[idx] - back);
        const lo = Math.min(s[bk[q]], s[bk[q + 1]], s[bk[q + 2]], s[bk[q + 3]]), hi = Math.max(s[bk[q]], s[bk[q + 1]], s[bk[q + 2]], s[bk[q + 3]]);
        out[idx] = v < lo ? lo : (v > hi ? hi : v);
      } else out.set(h);
      // carrying on a grid is not exactly conservative where the wind stretches and squeezes; rescale this gas's planet
      // total back to what it was, so the wind never makes or destroys gas
      let after = 0; for (let idx = 0; idx < N; idx++) after += out[idx];
      if (after > 1e-9) { const f = before / after; for (let idx = 0; idx < N; idx++) out[idx] *= f; }
    }
    // 4b) condensation: neighbouring cells swap gas so each gas gathers where there is already more of it (share flows
    //     uphill). The four shares sum to 1 on both sides, so what flows one way is balanced by other gases flowing back:
    //     no cell gains or loses total, no gas is made or lost. Limited so no amount goes below zero.
    if (T.cohesion > 0) {
      // smoothed share of each gas over about bubbleSize cells (separable box blur, wraps east-west); its slope decides the swap
      const R = Math.max(1, Math.round(T.bubbleSize)), S = this.S || (this.S = [0, 1, 2, 3].map(() => new Float32Array(N))), tmp = this.tmpS || (this.tmpS = new Float32Array(N));
      for (let g = 0; g < 4; g++) {
        const out = S[g];
        for (let idx = 0; idx < N; idx++) { const p = o[0][idx] + o[1][idx] + o[2][idx] + o[3][idx]; tmp[idx] = p > 1e-6 ? o[g][idx] / p : 0.25; }
        for (let j = 0; j < NY; j++) { let acc = 0; for (let di = -R; di <= R; di++) acc += tmp[j * NX + ((di % NX) + NX) % NX];
          for (let i = 0; i < NX; i++) { out[j * NX + i] = acc / (2 * R + 1); acc += tmp[j * NX + (i + R + 1) % NX] - tmp[j * NX + ((i - R) % NX + NX) % NX]; } }
        for (let i = 0; i < NX; i++) { for (let j = 0; j < NY; j++) { let acc = 0, n = 0; for (let dj = -R; dj <= R; dj++) { const jj = j + dj; if (jj < 0 || jj >= NY) continue; acc += out[jj * NX + i]; n++; } tmp[j * NX + i] = acc / n; } }
        out.set(tmp);
      }
      const k = Math.min(0.24, T.cohesion * dt), f4 = [0, 0, 0, 0];
      for (let pass = 0; pass < 2; pass++) for (let j = 0; j < NY - (pass ? 1 : 0); j++) for (let i = 0; i < NX; i++) {
        const A = j * NX + i, Bc = pass ? A + NX : j * NX + (i + 1) % NX;
        const pa = o[0][A] + o[1][A] + o[2][A] + o[3][A], pb = o[0][Bc] + o[1][Bc] + o[2][Bc] + o[3][Bc]; if (pa < 1e-6 || pb < 1e-6) continue;
        const m = Math.min(pa, pb); let scale = 1;
        // gas g moves toward the side where its smoothed share is higher; smoothed shares sum to 1 on both sides, so the moves balance
        for (let g = 0; g < 4; g++) { const f = k * (S[g][Bc] - S[g][A]) * m; f4[g] = f;
          if (f > 0 && f * scale > o[g][A]) scale = Math.max(0, o[g][A]) / f; if (f < 0 && -f * scale > o[g][Bc]) scale = Math.max(0, o[g][Bc]) / -f; }
        if (scale > 0) for (let g = 0; g < 4; g++) { const f = f4[g] * scale; o[g][A] -= f; o[g][Bc] += f; }
      }
    }
    // 5) reactions: where two gases are churned together they are used up and become crystal
    const ev = this.events = [], totals = [0, 0, 0, 0], rr = Math.min(1, T.reactRate * dt);
    if (!this.dom || this.dom.length !== N) this.dom = new Int8Array(N);
    const dom = this.dom; for (let idx = 0; idx < N; idx++) { let a = 0; for (let g = 1; g < 4; g++) if (o[g][idx] > o[a][idx]) a = g; dom[idx] = a; }
    for (let idx = 0; idx < NX * NY; idx++) {
      let a = 0, b = 1; if (o[1][idx] > o[0][idx]) { a = 1; b = 0; }
      for (let g = 2; g < 4; g++) { if (o[g][idx] > o[a][idx]) { b = a; a = g; } else if (o[g][idx] > o[b][idx]) b = g; }
      if (o[b][idx] >= T.reactMix) {
        // exposed surface: share of the 4 neighbours held by a different gas (a thin spray is all edge; a bubble's inside is none)
        const ci = idx % NX, cj = (idx / NX) | 0, me = dom[idx];
        const ex = ((dom[cj * NX + (ci + 1) % NX] !== me) + (dom[cj * NX + (ci - 1 + NX) % NX] !== me) + (cj > 0 && dom[idx - NX] !== me) + (cj < NY - 1 && dom[idx + NX] !== me)) / 4;
        const r = o[b][idx] * rr * ((1 - T.exposure) + T.exposure * 2 * ex); o[a][idx] -= r; o[b][idx] -= r;
        this.acc[idx] += 2 * r * T.crystalYield; this.accGas[idx] = this.acc[idx] >= 1 ? this.accGas[idx] : (r > 0 ? (this.tick % 2 ? a : b) : this.accGas[idx]);
        for (let guard = 0; this.acc[idx] >= 1 && guard < 8; guard++) { this.acc[idx] -= 1; const g = this.crystals[a] <= this.crystals[b] ? a : b; this.crystals[g]++; ev.push({ kind: 'crystal', gas: g, x: idx % NX + 0.5, y: Math.floor(idx / NX) + 0.5 }); }
      }
      for (let g = 0; g < 4; g++) totals[g] += o[g][idx];
    }
    this.totals = totals;
    // 6) very low pressure: the rarest radiation spawns there, and a storm starts
    let rarest = 0; for (let g = 1; g < 4; g++) if (totals[g] < totals[rarest]) rarest = g;
    const R = Math.round(T.spawnRadius), gap2 = T.stormGap * T.stormGap;
    for (let idx = 0; idx < NX * NY; idx++) {
      const p = o[0][idx] + o[1][idx] + o[2][idx] + o[3][idx]; if (p >= T.lowPressure) continue;
      const ci = idx % NX, cj = Math.floor(idx / NX);
      for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) {
        const jj = cj + dj; if (jj < 0 || jj >= NY || di * di + dj * dj > R * R + 0.5) continue; const k = jj * NX + ((ci + di) % NX + NX) % NX;
        const pk = o[0][k] + o[1][k] + o[2][k] + o[3][k]; if (pk < 1) o[rarest][k] += (1 - pk) * T.spawnFill;
      }
      this.spawns[rarest]++;
      const near = this.eddies.some(e => { const dx = this.wrapDX(e.x - ci), dy = e.y - cj; return dx * dx + dy * dy < gap2; });
      if (!near && this.eddies.length < T.maxEddies) { this.eddies.push({ x: ci + 0.5, y: cj + 0.5, g: (cj < NY / 2 ? 1 : -1) * T.stormStrength, age: 0, storm: true, gas: rarest, wander: (this.rng() * 2 - 1) }); this.born++; ev.push({ kind: 'storm', gas: rarest, x: ci + 0.5, y: cj + 0.5 }); }
      ev.push({ kind: 'spawn', gas: rarest, x: ci + 0.5, y: cj + 0.5 });
    }
    this.d = o; this.d2 = d; this.tick++; this.time += dt;
  };

  // Which gas owns a point (x in [0,NX), y in [0,NY)), and the four shares there.
  Bands.prototype.sample = function (x, y) {
    const NX = this.NX, NY = this.NY; x = ((x % NX) + NX) % NX; y = Math.max(0, Math.min(NY - 1, y));
    const x0 = Math.floor(x), y0 = Math.floor(y), tx = x - x0, ty = y - y0, x1 = (x0 + 1) % NX, y1 = Math.min(NY - 1, y0 + 1), s = [0, 0, 0, 0];
    let best = 0; for (let g = 0; g < 4; g++) { const f = this.d[g]; s[g] = (f[y0 * NX + x0] * (1 - tx) + f[y0 * NX + x1] * tx) * (1 - ty) + (f[y1 * NX + x0] * (1 - tx) + f[y1 * NX + x1] * tx) * ty; if (s[g] > s[best]) best = g; }
    return { gas: best, shares: s };
  };
  // ZOOM DETAIL (owner 2026-12-04: "How will the zoom work?"). One simulation; finer views add DETAIL LAYERS from a
  // stateless formula, so every client and shard computes the same picture for the same place and time without
  // running anything extra. Each halving of the view scale adds one layer: it nudges WHERE the coarse field is read
  // (a domain warp), so the gas that is there stays the same gas, it just gets filaments, curls and bubble edges.
  // Layers stop at DETAIL_FLOOR_M (about 25 m); below that the view is a smooth blow-up and ground effects take over.
  // Planet: 1,000 miles across (owner), so the equator is about 5,056 km round.
  // Weather clock (owner 2026-12-05: "slow the sim down"): one sky second per GAME_SECONDS_PER_SKY_SECOND game seconds.
  // One step (dt 0.5) is then 11.5 game seconds. Every view takes its pace from this one number.
  const GAME_SECONDS_PER_SKY_SECOND = 23;
  const PLANET_CIRCUMFERENCE_M = 1609344 * Math.PI, DETAIL_FLOOR_M = 25, DETAIL_MAX_LAYERS = 12;
  Bands.prototype.cellMeters = function () { return PLANET_CIRCUMFERENCE_M / this.NX; };
  // How many layers a view at metersPerPixel shows (a layer is drawn only when it is at least 2 pixels wide).
  Bands.prototype.detailLayers = function (metersPerPixel) {
    const floor = Math.max(DETAIL_FLOOR_M, 2 * metersPerPixel); let n = 0, wl = this.cellMeters();
    while (wl >= floor && n < DETAIL_MAX_LAYERS) { n++; wl *= 0.5; } return n;
  };
  // x, y in grid cells (any real numbers). Returns the same shape as sample(), plus the layer count used.
  Bands.prototype.sampleDetail = function (x, y, metersPerPixel) {
    const n = this.detailLayers(metersPerPixel), seed = this.seed ^ 0x6D2B79F5; let wx = x, wy = y, wl = 1, grain = 0;
    for (let k = 0; k < n; k++) {
      const f = 1 / wl, t = this.time * 0.03 / Math.sqrt(wl), amp = 0.5 * wl, nx = rng.noise3(seed + k * 7919, x * f, y * f, t);
      wx += amp * nx; grain = grain * 0.6 + nx * 0.4;
      wy += amp * rng.noise3(seed + k * 7919 + 3301, x * f, y * f, t);
      wl *= 0.5;
    }
    // each layer also sharpens: a blended spot splits into patches of its gases (the bubbles players fly into), while
    // the local amount of each gas stays about what the simulation holds there
    const s = this.sample(wx, wy), sh = s.shares, gam = 1 + 0.45 * n; let tot = 0, pw = 0;
    for (let g = 0; g < 4; g++) { tot += Math.max(0, sh[g]); }
    if (tot > 1e-9 && n > 0) { const q = [0, 0, 0, 0]; for (let g = 0; g < 4; g++) { q[g] = Math.pow(Math.max(0, sh[g]) / tot, gam); pw += q[g]; } for (let g = 0; g < 4; g++) sh[g] = q[g] / pw * tot; }
    s.layers = n; s.grain = grain; return s; // grain: -1..1 density ripple for drawing only
  };
  Bands.prototype.pressureAt = function (i, j) { const idx = j * this.NX + i; return this.d[0][idx] + this.d[1][idx] + this.d[2][idx] + this.d[3][idx]; };
  // Share of the planet still holding its band's own gas (1 = pure bands, about 0.25 = soup).
  Bands.prototype.bandPurity = function () {
    let ok = 0; for (let j = 0; j < this.NY; j++) { const h = this.homeGas(j); for (let i = 0; i < this.NX; i++) { const idx = j * this.NX + i; let best = 0; for (let g = 1; g < 4; g++) if (this.d[g][idx] > this.d[best][idx]) best = g; if (best === h) ok++; } }
    return ok / (this.NX * this.NY);
  };
  Bands.prototype.stateHash = function () {
    let h = 0x811c9dc5; const mix = n => { h ^= n; h = Math.imul(h, 0x01000193); };
    mix(this.tick); for (let g = 0; g < 4; g++) for (let i = 0; i < this.d[g].length; i += 97) mix(Math.round(this.d[g][i] * 1e5));
    for (const e of this.eddies) { mix(Math.round(e.x * 1e3)); mix(Math.round(e.y * 1e3)); }
    return (h >>> 0).toString(16);
  };
  return { Bands, TUNABLES, GASES, RESET, PLANET_CIRCUMFERENCE_M, DETAIL_FLOOR_M, GAME_SECONDS_PER_SKY_SECOND };
});
