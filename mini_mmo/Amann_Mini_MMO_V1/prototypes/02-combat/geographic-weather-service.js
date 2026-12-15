'use strict';

const path = require('node:path');
const AMC=require('../shared/constants.js');
const { createServer } = require('node:net');
const { createHash } = require('node:crypto');
const { connectBus } = require('../shared/bus-nats.js');
const { readInt, ROOT, LOCAL_TICK, REGIONAL_TICK } = require('../shared/wx/geo/model.js');
const { startPlanet, startRegion, startLocal } = require('../shared/wx/geo/services.js');
const { createSystemMetrics } = require('./system-metrics.js');
const AmannSettings = require('../shared/setting-defaults.js');
const { createRegistry } = require('../shared/settings-registry.js');

function claimLocalRole(url, prefix, role) {
  // Kernel-owned endpoint releases when the process crashes or is stopped.
  // This prototype has one process host. Multi-host election is separate.
  if (!['win32', 'linux'].includes(process.platform)) return Promise.resolve(null);
  const key = createHash('sha256').update(JSON.stringify([new URL(url).port || '4222', prefix, role]))
    .digest('hex').slice(0, 24);
  const endpoint = process.platform === 'win32'
    ? String.raw`\\.\pipe\amann-weather-` + key : '\0amann-weather-' + key;
  return new Promise((resolve, reject) => {
    const lock = createServer(socket => socket.destroy());
    lock.once('error', err => reject(err.code === 'EADDRINUSE'
      ? Error(`Geographic weather role ${role} is already running in this namespace`) : err));
    lock.listen(endpoint, () => resolve(lock));
  });
}

async function main() {
  const role = process.argv[2];
  const slot = Number(process.argv[3]);
  if (!['planet', 'region', 'local'].includes(role)) throw Error('Expected planet, region, or local <0|1>');
  if (role === 'local' && ![0, 1].includes(slot)) throw Error('Expected local slot 0 or 1');
  const url = process.env.BUS || AMC.BUS_URL;
  const prefix = process.env.NATS_PREFIX ?? 'amann.assault';
  const id = role === 'local' ? 'wx-local-' + (slot + 1) : 'wx-' + role;
  const lock = await claimLocalRole(url, prefix, id);
  const bus = await connectBus(url);
  // Build 70: the weather clocks read their rates from the settings registry (JetStream KV), so an admin change applies live.
  // If the registry cannot start, the defaults apply, same as before.
  let registry = null;
  try { registry = createRegistry({ bus }); await registry.load(); AmannSettings.bind(registry); }
  catch (err) { console.warn('Weather settings registry unavailable, using defaults: ' + err.message); registry = null; }
  const directory = path.resolve(process.env.WX_STATE_DIR || path.join(__dirname, '..', '..', 'weather-state'),
    bus.prefix || 'unprefixed');
  const service = role === 'planet' ? startPlanet(bus)
    : role === 'region' ? startRegion(bus, {
      // an env var fixes the period; left unset, the clock follows weather.regionStepMs / weather.localStepMs live
      directory, period: readInt(process.env.WX_REGION_MS, undefined, REGIONAL_TICK.min, REGIONAL_TICK.max),
      localPeriod: readInt(process.env.WX_LOCAL_MS, undefined, LOCAL_TICK.min, LOCAL_TICK.max),
    })
      : startLocal(bus, slot);
  const stopMetrics = createSystemMetrics(bus, id);
  let lastStatus = Date.now(), cpu = process.cpuUsage(), resourceAt = process.hrtime.bigint();
  function withResources(message) {
    const usage = process.cpuUsage(cpu), now = process.hrtime.bigint();
    const seconds = Math.max(0.001, Number(now - resourceAt) / 1e9);
    cpu = process.cpuUsage();
    resourceAt = now;
    return { ...message, cpu: (usage.user + usage.system) / (seconds * 10000),
      rss: process.memoryUsage().rss / 1048576 };
  }
  const status = bus.subscribe(role === 'local' ? ROOT + '.local.status.' + slot
    : role === 'region' ? ROOT + '.region.status' : ROOT + '.planet.state', message => {
    lastStatus = Date.now();
    if (role === 'planet') message = { state: 'ACTIVE', revision: message.rev, pressure: message.climate.pressure };
    console.log('WX_STATUS ' + JSON.stringify(withResources(message)));
  });
  const idle = role === 'planet' && setInterval(() => {
    if (Date.now() - lastStatus > 6000) console.log('WX_STATUS ' + JSON.stringify(withResources({ state: 'IDLE' })));
  }, 3000);
  console.log(`Geographic weather ${id} ready`);
  async function stop() {
    service.stop();
    stopMetrics();
    status();
    clearInterval(idle);
    lock?.close();
    if (registry) { AmannSettings.bind(null); await registry.close(); }
    await bus.close();
  }
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
}

main().catch(err => { console.error(err.message); process.exit(1); });
