// The combat arena is a flat patch on a longitude/latitude grid.
// Reflected latitude and a half-turn in longitude join the grid over each pole.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else (root.Wx = root.Wx || {}).geo = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';

const VERSION = 1;
const ROOT = 'wx.geo';
const LOCAL_TICK = Object.freeze({ min: 16, max: 4000, default: 350 });
const REGIONAL_TICK = Object.freeze({ min: 350, max: 4000, default: 750 });

function validWeatherTiming(message) {
  return !!message && typeof message === 'object' && [
    [message.localTickMs, LOCAL_TICK], [message.regionalTickMs, REGIONAL_TICK],
  ].every(([value, limits]) => value === undefined ||
    (Number.isInteger(value) && value >= limits.min && value <= limits.max));
}
const FIELDS = 5;
const GRID = 3;
const TILE_VALUES = GRID * GRID * FIELDS;
const TAU = 2 * Math.PI;
const SECOND = 1000;
const EFFECT_LIFETIME = 120 * SECOND;
const ZONES = 'ABCD';
const mod = (n, d) => ((n % d) + d) % d;
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const mix = (a, b, t) => a + (b - a) * t;

function readInt(value, fallback, min, max) {
  if (value === undefined || value === '') return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max)
    throw Error(`Expected integer between ${min} and ${max}, received ${value}`);
  return n;
}

function topology(size, env = process.env) {
  const cols = readInt(env.WX_TILE_COLUMNS, 48, 4, 96);
  const rows = readInt(env.WX_TILE_ROWS, 24, 2, 48);
  const rx = readInt(env.WX_REGION_COLUMNS, 2, 1, 8);
  const ry = readInt(env.WX_REGION_ROWS, 2, 1, 8);
  if (cols % 2 || cols % rx || rows % ry)
    throw Error('Tile columns must be even and tile counts must divide into their region counts');
  return { cols, rows, rx, ry, height: size };
}

function normalize(g, x, y) {
  y = mod(y, 2 * g.rows);
  if (y > g.rows) { y = 2 * g.rows - y; x += g.cols / 2; }
  return [mod(x, g.cols), y];
}

function location(g, x, y) {
  const [gx, gy] = normalize(g, (x / (g.height * 2) + 0.5) * g.cols, (y / g.height + 0.5) * g.rows);
  const ix = Math.floor(gx), iy = Math.min(g.rows - 1, Math.floor(gy));
  return { id: iy * g.cols + ix, u: gx - ix, v: gy - iy };
}

function tileAt(g, x, y) {
  // Offsets refer to tile centers, so north/south neighbors can cross a pole.
  const [gx, gy] = normalize(g, x + 0.5, y + 0.5);
  return Math.floor(gy) * g.cols + Math.floor(gx);
}

function regionOf(g, id) {
  return Math.floor(Math.floor(id / g.cols) * g.ry / g.rows) * g.rx
    + Math.floor((id % g.cols) * g.rx / g.cols);
}

function vicinity(g, id, radius = 1) {
  const x = id % g.cols, y = Math.floor(id / g.cols);
  const tiles = new Set();
  for (let j = -radius; j <= radius; j++) {
    for (let i = -radius; i <= radius; i++) tiles.add(tileAt(g, x + i, y + j));
  }
  return tiles;
}

function vector(g, x, y) {
  const [gx, gy] = normalize(g, x, y);
  const lon = gx / g.cols * TAU, lat = (gy / g.rows - 0.5) * Math.PI;
  const r = Math.cos(lat);
  return [r * Math.cos(lon), r * Math.sin(lon), Math.sin(lat)];
}

function planetAt(seed, age, regionalInfluence = 0) {
  const time = Math.max(0, age) / SECOND;
  const season = Math.sin(time / 220 + seed / 4294967296 * TAU);
  const storms = Array.from({ length: 12 }, (_, id) => {
    const n = (Math.imul(seed ^ (id + 1), 2654435761) >>> 0) / 4294967296;
    const lon = (id / 12 + n / 8) * TAU + time * (0.011 + n * 0.021);
    const lat = ((id % 3) - 1) * 0.58 + 0.22 * Math.sin(time / 21 + id);
    return {
      id, zone: id % 4,
      center: [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)],
      strength: 0.72 + n * 0.32 + season * (0.06 - (id % 3) * 0.04),
    };
  });
  return { season, pressure: 0.3 + season * 0.12 + clamp(regionalInfluence, 0, 0.15), storms };
}

function interpolatePlanet(planet, now) {
  const t = clamp((now - planet.from) / (planet.to - planet.from), 0, 1);
  const a = planet.climate, b = planet.next;
  return {
    season: mix(a.season, b.season, t),
    pressure: mix(a.pressure, b.pressure, t),
    storms: a.storms.map((storm, i) => ({
      id: storm.id, zone: storm.zone, strength: mix(storm.strength, b.storms[i].strength, t),
      center: storm.center.map((n, k) => mix(n, b.storms[i].center[k], t)),
    })),
  };
}

function regionFrame(g, planet, now, effects) {
  // A shared lattice spans the globe. Partitioning only affects ownership.
  const width = g.rx * 4, height = g.ry * 4;
  const nodes = [];
  const regionalPressure = Array(g.rx * g.ry).fill(0);
  for (const [id, effect] of effects) regionalPressure[regionOf(g, id)] += effectAt(effect, now);
  const ambient = regionalPressure.map(value => Math.min(0.12, value * 0.012));
  const ambientAt = (x, y) => {
    const fx = x * g.rx / width - 0.5, fy = y * g.ry / height - 0.5;
    const ix = Math.floor(fx), iy = Math.floor(fy);
    const regional = (u, v) => ambient[clamp(v, 0, g.ry - 1) * g.rx + mod(u, g.rx)];
    return mix(mix(regional(ix, iy), regional(ix + 1, iy), fx - ix),
      mix(regional(ix, iy + 1), regional(ix + 1, iy + 1), fx - ix), fy - iy);
  };
  for (let y = 0; y <= height; y++) {
    for (let x = 0; x <= width; x++) {
      const p = vector(g, x * g.cols / width, y * g.rows / height);
      const weights = [0.01, 0.01, 0.01, 0.01];
      let pressure = planet.pressure + ambientAt(x, y) * Math.cos((y / height - 0.5) * Math.PI);
      for (const storm of planet.storms) {
        const [a, b, c] = storm.center;
        const proximity = Math.max(0, 0.18 + 0.82 * (a * p[0] + b * p[1] + c * p[2]));
        const influence = proximity ** 7 * storm.strength;
        weights[storm.zone] += influence;
        pressure += influence * 0.12;
      }
      nodes.push([...weights, pressure]);
    }
  }
  return { width, height, nodes, now, regionalPressure };
}

function coarseSample(g, frame, x, y) {
  const [gx, gy] = normalize(g, x, y);
  const fx = gx * frame.width / g.cols, fy = gy * frame.height / g.rows;
  const ix = Math.floor(fx), iy = Math.min(frame.height - 1, Math.floor(fy));
  const row = frame.width + 1, start = iy * row + ix;
  const a = frame.nodes[start], b = frame.nodes[start + 1];
  const c = frame.nodes[start + row], d = frame.nodes[start + row + 1];
  return a.map((value, i) => mix(mix(value, b[i], fx - ix), mix(c[i], d[i], fx - ix), fy - iy));
}

function effectAt(effect, now) {
  return effect ? effect.amount * clamp(1 - (now - effect.at) / EFFECT_LIFETIME, 0, 1) : 0;
}

function tileFields(g, frame, id, effects) {
  const values = [], ox = id % g.cols, oy = Math.floor(id / g.cols);
  const influenceRadius = (Math.PI / g.rows) ** 2;
  for (let j = 0; j < GRID; j++) {
    for (let i = 0; i < GRID; i++) {
      const x = ox + i / (GRID - 1), y = oy + j / (GRID - 1);
      const p = vector(g, x, y);
      const valuesAtPoint = coarseSample(g, frame, x, y);
      const noise = Math.sin(p[0] * 27 + p[1] * 21 + p[2] * 9 + frame.now / 15000);
      let anomaly = 0;
      const anchor = tileAt(g, Math.floor(x), Math.min(g.rows - 1, Math.floor(y)));
      for (const tile of effects.size ? vicinity(g, anchor, 2) : []) {
        const effect = effects.get(tile);
        if (!effect) continue;
        const amplitude = effectAt(effect, frame.now);
        const [a, b, c] = vector(g, tile % g.cols + 0.5, Math.floor(tile / g.cols) + 0.5);
        const distance = 1 - (a * p[0] + b * p[1] + c * p[2]);
        // Fade tile-scale disturbances near the poles, where longitude cells converge.
        anomaly += amplitude * clamp(1 - distance / influenceRadius, 0, 1) * (1 - Math.abs(p[2])) ** 0.5;
      }
      for (let k = 0; k < 4; k++) valuesAtPoint[k] += noise * 0.022 * (k % 2 ? 1 : -1);
      valuesAtPoint[0] += anomaly * 0.24;
      valuesAtPoint[4] += anomaly * 0.4;
      // Quantization is the material-change threshold. Shared edges round identically.
      for (const value of valuesAtPoint) values.push(Math.round(clamp(value, 0, 2) * 32));
    }
  }
  return values;
}

function sampleTile(values, u, v) {
  const x = u * (GRID - 1), y = v * (GRID - 1);
  const ix = Math.min(GRID - 2, Math.floor(x)), iy = Math.min(GRID - 2, Math.floor(y));
  const start = (iy * GRID + ix) * FIELDS, row = GRID * FIELDS;
  let zone = 0, weight = -1, pressure = 0;
  for (let k = 0; k < FIELDS; k++) {
    const a = start + k;
    const value = mix(mix(values[a], values[a + FIELDS], x - ix),
      mix(values[a + row], values[a + row + FIELDS], x - ix), y - iy);
    if (k === 4) pressure = value / 32;
    else if (value > weight) { zone = k; weight = value; }
  }
  return { zone: ZONES[zone], pressure };
}

return {
  VERSION, ROOT, FIELDS, GRID, TILE_VALUES, EFFECT_LIFETIME, ZONES,
  LOCAL_TICK, REGIONAL_TICK, validWeatherTiming, clamp, normalize, readInt, topology, location, tileAt, regionOf, vicinity,
  planetAt, interpolatePlanet, regionFrame, coarseSample, effectAt, tileFields, sampleTile,
};
});
