'use strict';

const { createHash } = require('node:crypto');
const { ROOT, VERSION } = require('./model.js');
const AmannSettings = require('../../setting-defaults.js'); // build 70: weather.publishMaxTiles
const LEASE_MS = 4500;
const token = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(value);
const tileId = (g, id) => Number.isInteger(id) && id >= 0 && id < g.cols * g.rows;

function fieldSignature(values) {
  return createHash('sha256').update(Buffer.from(values)).digest('base64url').slice(0, 16);
}

function fingerprint(tiles, cache) {
  const versions = [...tiles].sort((a, b) => a - b).map(id => [id, cache.get(id)?.rev || 0]);
  const digest = createHash('sha256').update(JSON.stringify(versions)).digest('hex');
  return { versions, digest };
}

function watchWorld(bus, update) {
  const accept = world => {
    if (world?.v === VERSION && token(world.id) && Number.isFinite(world.started)
      && Number.isInteger(world.seed) && world.grid) update(world);
  };
  const off = bus.subscribe(ROOT + '.world', accept);
  bus.request(ROOT + '.world.get', {}, 400).then(accept, () => {});
  return off;
}

module.exports = { LEASE_MS, get BATCH() { return AmannSettings.get('weather.publishMaxTiles'); }, batch: () => AmannSettings.get('weather.publishMaxTiles'), token, tileId, fieldSignature, fingerprint, watchWorld };
