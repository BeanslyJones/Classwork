'use strict';
// Deterministic preview adapter using the SAME geographic radiation field model
// as the distributed wx.geo hierarchy. This is not a subscription to its live
// coordinator; a later shared-world host must inject authoritative tile samples.
const geo = require('../wx/geo/model.js');
const GRID = geo.topology(1024, { WX_TILE_COLUMNS: '48', WX_TILE_ROWS: '24', WX_REGION_COLUMNS: '2', WX_REGION_ROWS: '2' });
const TYPES = Object.freeze({
  A: { name: 'Cinder', hazard: 1.45, harvest: 1.50 },
  B: { name: 'Bloom', hazard: 0.85, harvest: 1.15 },
  C: { name: 'Brine', hazard: 1.12, harvest: 1.33 },
  D: { name: 'Halo', hazard: 1.30, harvest: 1.40 },
});
function sampleWeather(seed, tick, target, { support = false, equipment = false } = {}) {
  if (!Number.isInteger(seed) || !Number.isFinite(tick) || !target ||
      !Number.isFinite(target.lon) || !Number.isFinite(target.lat)) throw Error('Invalid mission weather coordinates');
  const age = Math.max(0, tick) * 1000 / 30;
  const planet = geo.planetAt(seed, age);
  const frame = geo.regionFrame(GRID, planet, age, new Map());
  const x = target.lon / Math.PI * GRID.height;
  const y = target.lat / Math.PI * GRID.height;
  const loc = geo.location(GRID, x, y);
  const field = geo.sampleTile(geo.tileFields(GRID, frame, loc.id, new Map()), loc.u, loc.v);
  const type = TYPES[field.zone];
  const pressure = Math.round(field.pressure * 1000) / 1000;
  // Preview rates intentionally mild. They are game-balance parameters,
  // NOT radiation dose calculations or final contract/equipment economics.
  const radiationDrain = Math.round((0.028 + pressure * 0.065) * type.hazard * (support ? 0.55 : 1) * 1000) / 1000;
  const harvestEnergy = Math.round(Math.max(3, 3 * type.harvest * (equipment ? 0.8 : 1)) * 100) / 100;
  return { zone: field.zone, name: type.name, pressure, radiationDrain, harvestEnergy,
    source: 'deterministic-preview', mitigatedBy: {support, equipment} };
}
module.exports = { sampleWeather, TYPES };
