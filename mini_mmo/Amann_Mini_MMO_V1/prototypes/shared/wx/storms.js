// WEATHER — STORMS: where two gases drive into each other hard enough for long enough, a storm charges and then breaks,
// dropping crystals of both gases along the seam (owner decisions 2026-12-03: four crystal types, both gases drop,
// opposite seams storm too, crystals only on high-strength events, every number a handle).
//
//   push    = how hard two gases are driving into each other right now: for every pair of parcels of the two gases
//             within pushRange, their closing speed, weighted by how close they are.
//   charge  = builds from push above pushFloor, leaks away at chargeLeak per second.
//   break   = when charge reaches threshold (and the seam is off cooldown): drops are made along the seam, charge resets.
//
// Deterministic: everything is a function of the sky (itself seeded) and the seed. Drop positions use the stateless
// hash, so two workers stepping the same sky get the same storms and the same crystals, and a replay matches.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./rng.js'));
  else (root.Wx = root.Wx || {}).storms = factory(root.Wx.rng);
})(typeof self !== 'undefined' ? self : this, function (rng) {
  'use strict';

  const TUNABLES = {
    pushRange:     { value: 150,  min: 20,  max: 800,  tooltip: 'How close parcels of two gases must be to count as pushing on each other.' },
    pushFloor:     { value: 4,    min: 0,   max: 60,   tooltip: 'Push below this does nothing. Raise it so only strong clashes build charge.' },
    chargeRate:    { value: 1,    min: 0,   max: 10,   tooltip: 'Charge gained per second for each unit of push above the floor.' },
    chargeLeak:    { value: 0.08, min: 0,   max: 1,    tooltip: 'Fraction of charge lost per second when the clash eases.' },
    threshold:     { value: 120,  min: 5,   max: 2000, tooltip: 'Charge needed for the storm to break.' },
    cooldown:      { value: 30,   min: 0,   max: 600,  tooltip: 'Seconds after a break before that seam can break again.' },
    relative:      { value: 0,    min: 0,   max: 1,    tooltip: '0 = every seam judged on the same scale (strong seams storm more, their colours are commoner). 1 = each seam judged against its own normal level (every colour storms about as often).' },
    normalSeconds: { value: 120,  min: 10,  max: 1200, tooltip: 'With relative on: how many seconds of history make a seam\'s normal level.' },
    neighbours:    { value: 1,    min: 0,   max: 1,    tooltip: '1 = wheel-neighbour seams storm (cinder+bloom, bloom+brine, brine+halo, halo+cinder).' },
    opposites:     { value: 1,    min: 0,   max: 1,    tooltip: '1 = opposite seams storm too (cinder+brine, bloom+halo).' },
    dropsPerCharge:{ value: 0.05, min: 0,   max: 1,    tooltip: 'Crystals dropped per unit of charge when a storm breaks (both gases together).' },
    maxDrops:      { value: 12,   min: 0,   max: 200,  tooltip: 'Most crystals one storm can drop.' },
    winnerShare:   { value: 0.5,  min: 0,   max: 1,    tooltip: 'Share of the drops in the colour that beats the other on the wheel. 0.5 = both gases drop equally. Opposite pairs always split evenly.' },
    seamRes:       { value: 48,   min: 12,  max: 128,  tooltip: 'Grid used to find where along the seam crystals land (only sampled when a storm breaks).' },
    // ABSORPTION (owner 2026-12-03): a pocket of one gas, fully surrounded by another, that gets swallowed also drops crystals.
    pockets:       { value: 0,    min: 0,   max: 1,    tooltip: 'SHELVED (owner 2026-12-03). 1 = look for enveloped pockets that disappear. The sky does not absorb gas yet (pockets re-merge instead), so this finds nothing until a consumption rule is added.' },
    pocketEvery:   { value: 5,    min: 1,   max: 60,   tooltip: 'Sky steps between pocket checks (lower = catches more, costs more).' },
    pocketRes:     { value: 48,   min: 16,  max: 128,  tooltip: 'Grid used to find pockets.' },
    pocketMin:     { value: 2,    min: 1,   max: 50,   tooltip: 'Smallest pocket that counts, in grid cells (ignores flicker).' },
    pocketMax:     { value: 60,   min: 2,   max: 600,  tooltip: 'Largest region that still counts as a pocket, in grid cells.' },
    pocketSearch:  { value: 3,    min: 0,   max: 12,   tooltip: 'How far (in cells) a pocket may have drifted and still count as alive. Raise it if fast rotation causes false absorptions.' },
    pocketDrops:   { value: 0.3,  min: 0,   max: 3,    tooltip: 'Crystals per cell of the absorbed pocket.' },
    pocketMaxDrops:{ value: 8,    min: 0,   max: 100,  tooltip: 'Most crystals one absorption can drop.' },
    absorberShare: { value: 0.5,  min: 0,   max: 1,    tooltip: 'Share of an absorption\'s crystals in the colour of the gas that swallowed the pocket; the rest are the swallowed gas\'s colour.' },
  };
  const GASES = ['cinder', 'bloom', 'brine', 'halo'];
  // All six pairs. kind: neighbour pairs have a winner (cinder beats bloom beats brine beats halo beats cinder); opposites do not.
  const PAIRS = [
    { a: 0, b: 1, kind: 'neighbour', winner: 0 }, { a: 1, b: 2, kind: 'neighbour', winner: 1 },
    { a: 2, b: 3, kind: 'neighbour', winner: 2 }, { a: 0, b: 3, kind: 'neighbour', winner: 3 },
    { a: 0, b: 2, kind: 'opposite', winner: -1 }, { a: 1, b: 3, kind: 'opposite', winner: -1 },
  ];
  const pairName = p => GASES[p.a] + '+' + GASES[p.b];

  function Storms(sky, overrides) {
    this.sky = sky; this.T = {};
    for (const k in TUNABLES) this.T[k] = TUNABLES[k].value;
    if (overrides) for (const k in overrides) { if (!(k in this.T)) throw new Error('unknown storm tunable: ' + k); this.T[k] = overrides[k]; }
    this.charge = PAIRS.map(() => 0); this.cool = PAIRS.map(() => 0); this.normal = PAIRS.map(() => 1); this.push = PAIRS.map(() => 0);
    this.breaks = 0; this.absorptions = 0; this.dropped = [0, 0, 0, 0]; this.log = []; this.pocketsPrev = []; this.sinceCheck = 0;
  }
  Storms.prototype.enabled = function (i) { return PAIRS[i].kind === 'neighbour' ? this.T.neighbours >= 0.5 : this.T.opposites >= 0.5; };

  // Push for all six pairs from the current parcels (one pass over parcel pairs).
  Storms.prototype.measure = function () {
    const sky = this.sky, P = sky.parcels, R = this.T.pushRange, out = [0, 0, 0, 0, 0, 0];
    const index = (a, b) => { const lo = Math.min(a, b), hi = Math.max(a, b); return PAIRS.findIndex(p => p.a === lo && p.b === hi); };
    const idx = [];
    for (let a = 0; a < 4; a++) { idx[a] = []; for (let b = 0; b < 4; b++) idx[a][b] = a === b ? -1 : index(a, b); }
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      for (let j = i + 1; j < P.length; j++) {
        const q = P[j]; if (q.gas === p.gas) continue;
        const dx = sky._d(p.x, q.x), dy = sky._d(p.y, q.y), d = Math.sqrt(dx * dx + dy * dy) + 1e-6;
        if (d >= R) continue;
        const closing = -((q.vx - p.vx) * dx + (q.vy - p.vy) * dy) / d;
        if (closing > 0) out[idx[p.gas][q.gas]] += closing * (1 - d / R);
      }
    }
    return out;
  };

  // Call once after every sky step. Returns the storms that broke on this step.
  Storms.prototype.step = function () {
    const T = this.T, dt = this.sky.dt, push = this.measure(), broke = [];
    this.push = push;
    for (let i = 0; i < PAIRS.length; i++) {
      if (!this.enabled(i)) { this.charge[i] = 0; continue; }
      // relative mode: a seam is judged against its own recent normal level
      this.normal[i] += (push[i] - this.normal[i]) * Math.min(1, dt / T.normalSeconds);
      const level = T.relative >= 0.5 ? push[i] / Math.max(0.5, this.normal[i]) * 10 : push[i];
      this.charge[i] += Math.max(0, level - T.pushFloor) * T.chargeRate * dt;
      this.charge[i] -= this.charge[i] * T.chargeLeak * dt;
      if (this.cool[i] > 0) { this.cool[i] = Math.max(0, this.cool[i] - dt); continue; }
      if (this.charge[i] >= T.threshold) { broke.push(this.breakStorm(i)); this.charge[i] = 0; this.cool[i] = T.cooldown; }
    }
    if (T.pockets >= 0.5 && ++this.sinceCheck >= T.pocketEvery) { this.sinceCheck = 0; broke.push(...this.checkPockets()); }
    return broke;
  };

  // Seam cells of one pair on a coarse grid, in a fixed order (only computed when a storm breaks).
  Storms.prototype.seamCells = function (i) {
    const sky = this.sky, S = sky.T.worldSize, n = Math.max(4, Math.round(this.T.seamRes)), cell = S / n, pr = PAIRS[i];
    const own = new Int8Array(n * n), out = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) own[y * n + x] = sky.gasAt(x * cell + cell / 2, y * cell + cell / 2);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const a = own[y * n + x];
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        const b = own[((y + dy) % n) * n + ((x + dx) % n)];
        if ((a === pr.a && b === pr.b) || (a === pr.b && b === pr.a)) { out.push([(x + 0.5 + dx * 0.5) * cell, (y + 0.5 + dy * 0.5) * cell]); break; }
      }
    }
    return { cells: out, cell };
  };

  Storms.prototype.breakStorm = function (i) {
    const T = this.T, sky = this.sky, pr = PAIRS[i], charge = this.charge[i];
    const n = Math.min(Math.round(T.maxDrops), Math.round(charge * T.dropsPerCharge));
    const { cells, cell } = this.seamCells(i), drops = [];
    const share = pr.kind === 'opposite' ? 0.5 : T.winnerShare, winner = pr.winner, loser = winner === pr.a ? pr.b : pr.a;
    const nWin = pr.kind === 'opposite' ? Math.ceil(n / 2) : Math.round(n * share);
    for (let k = 0; k < n && cells.length; k++) {
      const h = rng.hash32(sky.seed, sky.tick, i, k), c = cells[h % cells.length];
      const jx = (rng.hash32(sky.seed, sky.tick, i, k + 1000) / 4294967296 - 0.5) * cell, jy = (rng.hash32(sky.seed, sky.tick, i, k + 2000) / 4294967296 - 0.5) * cell;
      const gas = pr.kind === 'opposite' ? (k % 2 ? pr.b : pr.a) : (k < nWin ? winner : loser);
      drops.push({ id: sky.seed + ':' + sky.tick + ':' + i + ':' + k, gas, colour: GASES[gas], x: (c[0] + jx + sky.T.worldSize) % sky.T.worldSize, y: (c[1] + jy + sky.T.worldSize) % sky.T.worldSize });
      this.dropped[gas]++;
    }
    this.breaks++;
    const ev = { tick: sky.tick, pair: pairName(pr), kind: pr.kind, charge: Math.round(charge), seamCells: cells.length, drops };
    this.log.push(ev); if (this.log.length > 200) this.log.shift();
    return ev;
  };

  // Pockets: connected regions of one gas (on a wrap-around grid) that touch only ONE other gas. If a pocket seen at the last check
  // has no cell of its gas left anywhere near where it was, it was absorbed: drop crystals there.
  Storms.prototype.checkPockets = function () {
    const T = this.T, sky = this.sky, S = sky.T.worldSize, n = Math.max(8, Math.round(T.pocketRes)), cell = S / n, own = new Int8Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) own[y * n + x] = sky.gasAt(x * cell + cell / 2, y * cell + cell / 2);
    const events = [], r = Math.round(T.pocketSearch);
    // 1) which earlier pockets are gone?
    this.pocketsPrev.forEach((p, idx) => {
      let alive = false;
      for (let dy = -r - p.rad; dy <= r + p.rad && !alive; dy++) for (let dx = -r - p.rad; dx <= r + p.rad && !alive; dx++) {
        const x = ((p.cx + dx) % n + n) % n, y = ((p.cy + dy) % n + n) % n; if (own[y * n + x] === p.gas) alive = true;
      }
      if (!alive) events.push(this.absorb(p, idx, cell));
    });
    // 2) find this check's pockets
    const label = new Int32Array(n * n).fill(-1), pockets = [];
    for (let s = 0; s < n * n; s++) {
      if (label[s] >= 0) continue;
      const gas = own[s], stack = [s], cells = [], around = new Set(); label[s] = s;
      while (stack.length) {
        const i = stack.pop(); cells.push(i); const x = i % n, y = (i / n) | 0;
        for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const j = (((y + ay + n) % n) * n) + ((x + ax + n) % n);
          if (own[j] === gas) { if (label[j] < 0) { label[j] = s; stack.push(j); } } else around.add(own[j]);
        }
      }
      if (cells.length < T.pocketMin || cells.length > T.pocketMax || around.size !== 1 || cells.length > n * n / 2) continue;
      // wrap-aware centre
      const x0 = cells[0] % n, y0 = (cells[0] / n) | 0; let sx = 0, sy = 0;
      for (const i of cells) { let dx = (i % n) - x0, dy = ((i / n) | 0) - y0; if (dx > n / 2) dx -= n; if (dx < -n / 2) dx += n; if (dy > n / 2) dy -= n; if (dy < -n / 2) dy += n; sx += dx; sy += dy; }
      pockets.push({ gas, by: [...around][0], size: cells.length, cx: ((Math.round(x0 + sx / cells.length)) % n + n) % n, cy: ((Math.round(y0 + sy / cells.length)) % n + n) % n, rad: Math.ceil(Math.sqrt(cells.length) / 2) });
    }
    this.pocketsPrev = pockets;
    return events;
  };
  Storms.prototype.absorb = function (p, idx, cell) {
    const T = this.T, sky = this.sky, S = sky.T.worldSize;
    const count = Math.min(Math.round(T.pocketMaxDrops), Math.max(1, Math.round(p.size * T.pocketDrops))), nBy = Math.round(count * T.absorberShare), drops = [];
    if (T.pocketMaxDrops < 1 || T.pocketDrops <= 0) { this.absorptions++; const ev0 = { tick: sky.tick, kind: 'absorbed', pair: GASES[p.by] + ' absorbed ' + GASES[p.gas], size: p.size, drops }; this.log.push(ev0); return ev0; }
    for (let k = 0; k < count; k++) {
      const a = rng.hash32(sky.seed, sky.tick, 90000 + idx, k) / 4294967296 * 6.283, d = Math.sqrt(rng.hash32(sky.seed, sky.tick, 91000 + idx, k) / 4294967296) * (p.rad + 0.5) * cell;
      const gas = k < nBy ? p.by : p.gas;
      drops.push({ id: sky.seed + ':' + sky.tick + ':p' + idx + ':' + k, gas, colour: GASES[gas], x: (((p.cx + 0.5) * cell + Math.cos(a) * d) % S + S) % S, y: (((p.cy + 0.5) * cell + Math.sin(a) * d) % S + S) % S });
      this.dropped[gas]++;
    }
    this.absorptions++;
    const ev = { tick: sky.tick, kind: 'absorbed', pair: GASES[p.by] + ' absorbed ' + GASES[p.gas], size: p.size, drops };
    this.log.push(ev); if (this.log.length > 200) this.log.shift();
    return ev;
  };

  return { Storms, TUNABLES, PAIRS, GASES, pairName };
});
