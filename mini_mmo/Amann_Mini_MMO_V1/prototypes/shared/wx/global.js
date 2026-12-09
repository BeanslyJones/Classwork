// WEATHER — GLOBAL layer: the one stateful weather sim (was 08's skeleton).
//   - four immiscible gases (the same four radiation types as 04's fields),
//     planet always fully partitioned
//   - self-cohesion per gas is STRUCTURAL (without it: soup by ~tick 1200);
//     Bloom's cohesion deliberately weak
//   - deterministic seeded sim: same seed = same sky
//   - publishes KEYFRAMES (plain data) — never pixels, never effects
// Only the global agent runs this; everyone else reads its logged keyframes.
// ⚠ The ten named pair-events and pressure/weight wind need the v12 spec.
// Domain is a torus standing in for the sphere.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./rng.js'), require('./field.js'));
  else (root.Wx = root.Wx || {}).global = factory(root.Wx.rng, root.Wx.field);
})(typeof self !== 'undefined' ? self : this, function (rng, field) {
  'use strict';

  const TUNABLES = {
    tickRate:       { value: 10,   min: 1,   max: 60,   tooltip: 'Weather ticks per second. The sky moves slower than the battle.' },
    worldSize:      { value: 1000, min: 200, max: 5000, tooltip: 'Torus edge length (sphere stand-in for the skeleton).' },
    parcelsPerGas:  { value: 12,   min: 3,   max: 40,   tooltip: 'Vector parcels per gas. The whole planet sim is 4x this many points.' },
    cohesion:       { value: 14,   min: 0,   max: 80,   tooltip: 'Pull toward same-gas neighbors. STRUCTURAL: at 0 the sky is soup by ~tick 1200.' },
    bloomCohesionMult:{ value: 0.35,min: 0.05,max: 1,   tooltip: 'Bloom\'s cohesion fraction — deliberately the weak gas.' },
    cohesionRange:  { value: 320,  min: 50,  max: 2000, tooltip: 'Neighbor radius for cohesion.' },
    sameGasSpace:   { value: 55,   min: 0,   max: 200,  tooltip: 'Short-range same-gas separation — keeps a gas a REGION, not a dot.' },
    spaceRange:     { value: 120,  min: 20,  max: 500,  tooltip: 'Radius of the same-gas separation push.' },
    windShear:      { value: 3,    min: 1,   max: 8,    tooltip: 'Spatial cycles of the flow field across the world. Higher = more shear tearing at blobs.' },
    repulsion:      { value: 26,   min: 0,   max: 120,  tooltip: 'Push away from other-gas parcels. Immiscibility.' },
    repulsionRange: { value: 150,  min: 20,  max: 1000, tooltip: 'Range of the immiscible push.' },
    windStrength:   { value: 25,   min: 0,   max: 60,   tooltip: 'Seeded global flow field strength. Zones drift; players never mutate this.' },
    windTurn:       { value: 0.05, min: 0,   max: 1,    tooltip: 'How fast the flow field itself evolves (rad/sec-ish).' },
    damp:           { value: 0.8,  min: 0,   max: 5,    tooltip: 'Parcel velocity damping.' },
    frontRes:       { value: 40,   min: 12,  max: 96,   tooltip: 'Sampling resolution for front extraction (director output only — clients upscale).' },
    // STIR (owner 2026-12-03: "stir up the weather sim, rotation helps"). All default to off, so the sky is unchanged until turned up.
    rotation:       { value: 0,    min: -80, max: 80,   tooltip: 'Planetary rotation: the whole sky, storms included, turns with the planet. Negative = right to left. 0 = off.' },
    differential:   { value: 1,    min: 0,   max: 3,    tooltip: 'How much the stream speed changes with latitude. Above 1, neighbouring bands flow in opposite directions (jet streams), grinding the gases together.' },
    bands:          { value: 2,    min: 1,   max: 8,    tooltip: 'Number of fast/slow band pairs from pole to pole.' },
    rotationGrip:   { value: 0.6,  min: 0,   max: 3,    tooltip: 'How strongly the gas is carried by the rotation (versus its own motion).' },
    coriolis:       { value: 0,    min: 0,   max: 0.2,  tooltip: 'Coriolis effect from the planet\'s rotation: moving gas is turned sideways, strongest at the poles, nothing at the equator, opposite ways in the north and south. Strength = this x rotation. Storms spin with it.' },
    spin:           { value: 0,    min: -3,  max: 3,    tooltip: 'Extra sideways curl, the same everywhere (not tied to latitude). Usually leave at 0 and use coriolis.' },
    vortexCount:    { value: 0,    min: 0,   max: 12,   tooltip: 'Number of travelling vortices (storm cells) that stir the gases. Alternate ones spin opposite ways.' },
    vortexStrength: { value: 40,   min: 0,   max: 200,  tooltip: 'How hard a vortex spins the gas around it.' },
    vortexRadius:   { value: 220,  min: 40,  max: 1000, tooltip: 'How far a vortex reaches.' },
    vortexDrift:    { value: 12,   min: 0,   max: 80,   tooltip: 'How fast vortices travel across the world.' },
    gust:           { value: 0,    min: 0,   max: 1,    tooltip: 'Wind gusts: the flow field strength swells and drops by this fraction.' },
    gustPeriod:     { value: 40,   min: 5,   max: 300,  tooltip: 'Seconds between gust peaks.' },
  };

  const GASES = ['cinder', 'bloom', 'brine', 'halo'];

  // PLACEHOLDER — the ten named pair-events from the design. Conditions are
  // TODO pending the v12 spec; detection below reports raw (pair, length,
  // intensity, drift) and this table is where names will bind to conditions.
  const PAIR_EVENTS = [
    { name: 'The Forge', pair: null, condition: 'TODO (v12 spec)' },
    { name: 'Sinkmaw', pair: null, condition: 'TODO (v12 spec)' },
    { name: 'Overbloom', pair: null, condition: 'TODO (v12 spec)' },
    { name: 'Flashover', pair: null, condition: 'TODO (v12 spec)' },
    { name: 'Quench Fracture', pair: null, condition: 'TODO (v12 spec)' },
    { name: 'Wildfire Front', pair: null, condition: 'TODO (v12 spec)' },
    { name: 'Detonation', pair: null, condition: 'TODO (v12 spec)' },
    { name: 'Frost Lattice', pair: null, condition: 'TODO (v12 spec)' },
    { name: 'Squall', pair: null, condition: 'TODO (v12 spec)' },
    { name: 'Pollen Storm', pair: null, condition: 'TODO (v12 spec)' },
  ];

  function Sim(seed, overrides) {
    this.seed = seed >>> 0;
    this.T = {};
    for (const k in TUNABLES) this.T[k] = TUNABLES[k].value;
    if (overrides) for (const k in overrides) {
      if (!(k in this.T)) throw new Error('unknown tunable: ' + k);
      this.T[k] = overrides[k];
    }
    this.rng = rng.mulberry32(this.seed); // the ONLY stateful weather RNG
    this.tick = 0;
    this.dt = 1 / this.T.tickRate;
    const S = this.T.worldSize;
    // Parcels: each gas seeded in its own loose quadrant blob so the sky starts
    // structured, then the forces own it from there.
    this.parcels = [];
    for (let g = 0; g < 4; g++) {
      const cx = (g % 2) * S / 2 + S / 4, cy = Math.floor(g / 2) * S / 2 + S / 4;
      for (let i = 0; i < this.T.parcelsPerGas; i++) {
        this.parcels.push({
          gas: g,
          x: (cx + (this.rng() - 0.5) * S * 0.4 + S) % S,
          y: (cy + (this.rng() - 0.5) * S * 0.4 + S) % S,
          vx: 0, vy: 0,
          strength: 0.7 + this.rng() * 0.6,
        });
      }
    }
    this.windPhase = this.rng() * 6.283;
  }

  // Vortex v at the current tick: start point and heading from the seed, then straight travel (wrapping).
  Sim.prototype.vortexAt = function (v) {
    const S = this.T.worldSize, t = this.tick * this.dt;
    const hx = rng.hash32(this.seed, 7001, v, 1) / 4294967296, hy = rng.hash32(this.seed, 7001, v, 2) / 4294967296, ha = rng.hash32(this.seed, 7001, v, 3) / 4294967296;
    const a = ha * 6.283, drift = this.T.vortexDrift;
    // Storms are carried round by the planet's rotation (east-west) while their own drift takes them across the bands.
    const carried = this.T.rotation || 0;
    const x = ((hx * S + (Math.cos(a) * drift + carried) * t) % S + S) % S, y = ((hy * S + Math.sin(a) * drift * t) % S + S) % S;
    // With Coriolis on, a storm spins the way its hemisphere turns it and fades toward the equator (as real cyclones do).
    if (this.T.coriolis && this.T.rotation) { const s = this.coriolisAt(y) / (this.T.coriolis * Math.abs(this.T.rotation)); return { x, y, dir: s >= 0 ? 1 : -1, power: Math.min(1, Math.abs(s) * 2) }; }
    return { x, y, dir: v % 2 ? -1 : 1, power: 1 };
  };

  // Coriolis parameter at a map row: strength x rotation x sin(latitude); latitude runs from the north pole (top) to the south pole (bottom).
  Sim.prototype.coriolisAt = function (y) {
    return this.T.coriolis * this.T.rotation * Math.cos(Math.PI * y / this.T.worldSize);
  };

  // Torus-shortest delta.
  Sim.prototype._d = function (a, b) {
    const S = this.T.worldSize;
    let d = b - a;
    if (d > S / 2) d -= S;
    if (d < -S / 2) d += S;
    return d;
  };

  // Ownership: summed influence per gas (field.js's kernel — ONE definition
  // of "who owns this point", shared by the sim, the map and the battlefield).
  // Every point always has an owner: the planet is fully partitioned.
  Sim.prototype.gasAt = function (x, y) {
    const S = this.T.worldSize, w = this._w || (this._w = [0, 0, 0, 0]);
    w[0] = w[1] = w[2] = w[3] = 0;
    for (const p of this.parcels) {
      const dx = field.wrapD(p.x - x, S), dy = field.wrapD(p.y - y, S);
      w[p.gas] += p.strength / (dx * dx + dy * dy + field.KC);
    }
    return field.argmax4(w);
  };

  // Keyframe: the whole sky as plain data for the bus and the log. Values
  // are rounded so the message stays small (~2 KB); everyone downstream uses
  // the rounded copy, so they all agree exactly.
  const q = (v, k) => Math.round(v * k) / k;
  Sim.prototype.keyframe = function () {
    const p = [];
    for (const c of this.parcels) p.push(c.gas, q(c.x, 100), q(c.y, 100), q(c.vx, 100), q(c.vy, 100), q(c.strength, 1000));
    return { v: field.VERSION, seed: this.seed, tick: this.tick, size: this.T.worldSize, p: p };
  };

  Sim.prototype.step = function () {
    const T = this.T, dt = this.dt, S = T.worldSize;
    this.windPhase += T.windTurn * dt;
    for (const p of this.parcels) {
      let fx = 0, fy = 0;
      for (const q of this.parcels) {
        if (q === p) continue;
        const dx = this._d(p.x, q.x), dy = this._d(p.y, q.y);
        const d2 = dx * dx + dy * dy;
        const d = Math.sqrt(d2) + 1e-6;
        if (q.gas === p.gas) {
          if (d < T.spaceRange) {
            // Boids-style separation: a gas is a region, never a dot.
            const k = T.sameGasSpace * (1 - d / T.spaceRange);
            fx -= (dx / d) * k;
            fy -= (dy / d) * k;
          } else if (d < T.cohesionRange) {
            const k = T.cohesion * (p.gas === 1 ? T.bloomCohesionMult : 1); // gas 1 = bloom
            fx += (dx / d) * k * (d / T.cohesionRange);
            fy += (dy / d) * k * (d / T.cohesionRange);
          }
        } else if (d < T.repulsionRange) {
          const k = T.repulsion * (1 - d / T.repulsionRange);
          fx -= (dx / d) * k;
          fy -= (dy / d) * k;
        }
      }
      // Seeded global flow: a smooth rotating field, same for everyone.
      const wa = Math.sin(p.x / S * 6.283 * T.windShear + this.windPhase) +
                 Math.cos(p.y / S * 6.283 * T.windShear - this.windPhase * 0.7);
      const gust = 1 + T.gust * Math.sin(this.tick * dt * 6.283 / T.gustPeriod);
      fx += Math.cos(wa * 3.1) * T.windStrength * gust;
      fy += Math.sin(wa * 3.1) * T.windStrength * gust;
      // Travelling vortices: positions are a pure function of seed and time (no extra state).
      for (let v = 0; v < T.vortexCount; v++) {
        const c = this.vortexAt(v), dx = this._d(c.x, p.x), dy = this._d(c.y, p.y), d = Math.sqrt(dx * dx + dy * dy) + 1e-6;
        if (d < T.vortexRadius) { const k = T.vortexStrength * c.dir * c.power * (1 - d / T.vortexRadius); fx += (-dy / d) * k; fy += (dx / d) * k; }
      }
      // Planetary rotation: the sky streams east-west at a speed that changes with latitude (bands); the gas is pulled toward it.
      if (T.rotation) { const u = T.rotation * (1 + T.differential * Math.sin(6.283 * T.bands * p.y / S)); fx += (u - p.vx) * T.rotationGrip; }

      p.vx += fx * dt; p.vy += fy * dt;
      p.vx -= p.vx * T.damp * dt; p.vy -= p.vy * T.damp * dt;
      // Coriolis (f = strength x rotation x sin(latitude); north pole at the top) and the extra uniform curl turn the velocity
      // sideways. Applied as an exact turn of the velocity by angle -(f + spin) x dt, so it can never overshoot or blow up
      // however fast the planet spins (a push added each step went unstable at high rates).
      const turn = ((T.coriolis && T.rotation) ? this.coriolisAt(p.y) : 0) + (T.spin || 0);
      if (turn) { const a = -turn * dt, c = Math.cos(a), sn = Math.sin(a), vx = p.vx; p.vx = vx * c - p.vy * sn; p.vy = vx * sn + p.vy * c; }
    }
    for (const p of this.parcels) {
      p.x = ((p.x + p.vx * dt) % S + S) % S;
      p.y = ((p.y + p.vy * dt) % S + S) % S;
    }
    this.tick++;
  };

  // Director output: fronts as parameter sets. Sample a coarse grid, find
  // cells whose right/down neighbor is a different gas, bucket by pair, and
  // reduce each pair to {pair, cells, cx, cy, intensity}. Clients upscale;
  // this sim never renders.
  Sim.prototype.fronts = function () {
    const T = this.T, S = T.worldSize, n = Math.floor(T.frontRes);
    const cell = S / n;
    const own = new Int8Array(n * n);
    for (let gy = 0; gy < n; gy++) for (let gx = 0; gx < n; gx++) {
      own[gy * n + gx] = this.gasAt(gx * cell + cell / 2, gy * cell + cell / 2);
    }
    const buckets = {};
    for (let gy = 0; gy < n; gy++) for (let gx = 0; gx < n; gx++) {
      const a = own[gy * n + gx];
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        const b = own[((gy + dy) % n) * n + ((gx + dx) % n)];
        if (a === b) continue;
        const key = Math.min(a, b) + '-' + Math.max(a, b);
        if (!buckets[key]) buckets[key] = { pair: [GASES[Math.min(a, b)], GASES[Math.max(a, b)]], cells: 0, sx: 0, sy: 0 };
        const bk = buckets[key];
        bk.cells++;
        bk.sx += gx * cell; bk.sy += gy * cell;
      }
    }
    const out = [];
    for (const key in buckets) {
      const b = buckets[key];
      out.push({
        pair: b.pair,
        length: b.cells * cell,                 // rough front length
        cx: b.sx / b.cells, cy: b.sy / b.cells, // centroid (torus-naive; fine for params)
        intensity: b.cells / (n * n),           // how much of the sky is this seam
      });
    }
    out.sort((a, b) => b.length - a.length);
    return out;
  };

  // Structure metric for tests: connected clusters per gas on the sample grid
  // (wrap-aware 4-connectivity). Cohesion holds this low; soup sends it high.
  Sim.prototype.clusterCounts = function (res) {
    const S = this.T.worldSize, n = res || 40;
    const cell = S / n;
    const own = new Int8Array(n * n);
    for (let gy = 0; gy < n; gy++) for (let gx = 0; gx < n; gx++) {
      own[gy * n + gx] = this.gasAt(gx * cell + cell / 2, gy * cell + cell / 2);
    }
    const seen = new Uint8Array(n * n);
    const counts = [0, 0, 0, 0];
    const areas = [0, 0, 0, 0];
    for (let i = 0; i < n * n; i++) areas[own[i]]++;
    for (let start = 0; start < n * n; start++) {
      if (seen[start]) continue;
      const gas = own[start];
      counts[gas]++;
      const stack = [start];
      seen[start] = 1;
      while (stack.length) {
        const i = stack.pop();
        const gx = i % n, gy = (i / n) | 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const j = (((gy + dy + n) % n) * n) + ((gx + dx + n) % n);
          if (!seen[j] && own[j] === gas) { seen[j] = 1; stack.push(j); }
        }
      }
    }
    return { counts: counts, areaFrac: areas.map(a => a / (n * n)) };
  };

  Sim.prototype.stateHash = function () {
    let h = 0x811c9dc5;
    const mix = str => { for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); } };
    mix('t' + this.tick);
    for (const p of this.parcels) mix(p.gas + ':' + p.x.toFixed(3) + ',' + p.y.toFixed(3) + ',' + p.vx.toFixed(4));
    return (h >>> 0).toString(16);
  };

  return { Sim: Sim, TUNABLES: TUNABLES, GASES: GASES, PAIR_EVENTS: PAIR_EVENTS };
});
