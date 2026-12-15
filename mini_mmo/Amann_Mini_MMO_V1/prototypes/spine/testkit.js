// AMANN ASSAULT - build 74: shared set-up for the spine tests (not a test itself). Connects to a NATS server with JetStream if one
// answers at 127.0.0.1:4222 and gives every test run its own prefix, so tests never meet each other or the old game.
'use strict';
const crypto = require('node:crypto');
const { connectBus } = require('../shared/bus-nats.js');
const { createSpineBus } = require('./bus.js');
const { createRegistry } = require('../shared/settings-registry.js');
const C = require('../shared/constants.js');

const URL = process.env.SPINE_TEST_NATS || 'nats://127.0.0.1:4222'; // override only to point at another server

// Returns { raw, bus, registry, prefix, close() } or null (with a message) when there is no usable server.
async function setup(o) {
  o = o || {};
  const prefix = 'spine-t74.' + crypto.randomUUID().replace(/-/g, '');
  let raw;
  try { raw = await connectBus(URL, { prefix: 'spine-test-legacy' }); }
  catch (e) { console.log('SKIP: no NATS server at ' + URL + ' (' + e.message + '). Start one with -js to run the spine tests.'); return null; }
  try { await raw.nc.jetstreamManager(); }
  catch (e) { await raw.close().catch(() => {}); console.log('SKIP: NATS at ' + URL + ' has no JetStream (' + e.message + '). Start it with -js.'); return null; }
  const registry = o.settings ? createRegistry({}) : null;
  if (registry) { await registry.load(); for (const [k, v] of Object.entries(o.settings)) await registry.set(k, v, { admin: true }); }
  const bus = createSpineBus({ bus: raw, prefix, registry, source: 'test#1' });
  return { raw, bus, registry, prefix, async close() { await bus.close(); await raw.close().catch(() => {}); } };
}
const wait = ms => new Promise(r => setTimeout(r, ms));
async function until(fn, ms) { const end = Date.now() + (ms || C.RPC_TIMEOUT_MS); while (Date.now() < end) { if (await fn()) return true; await wait(1); } return false; }
module.exports = { setup, wait, until };
