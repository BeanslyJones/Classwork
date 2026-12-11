// Standalone authoritative battle simulation (real NATS Core).
// Separates the existing deterministic simulation from the HTTP gateway process.
'use strict';
const { connectBus } = require('../shared/bus-nats.js');
const AMC=require('../shared/constants.js');
const { createSystemMetrics } = require('./system-metrics.js');
const { startSimService } = require('./server.js');
(async () => {
  const url = process.env.BUS || AMC.BUS_URL;
  const bus = await connectBus(url);
  const worker = startSimService(bus, { interestRadius: +(process.env.INTEREST_RADIUS || 0) });
  createSystemMetrics(bus, 'simulation');
  console.log('SIM WORKER ready via ' + url + ' [' + bus.prefix + ']; authoritative battle 30 Hz; snapshots ' + (process.env.SNAP_HZ || 30) + ' Hz.');
  const stop = async () => { worker.stop(); await bus.close(); process.exit(0); };
  process.once('SIGINT', stop); process.once('SIGTERM', stop);
})().catch(e => { console.error(e); process.exit(1); });
