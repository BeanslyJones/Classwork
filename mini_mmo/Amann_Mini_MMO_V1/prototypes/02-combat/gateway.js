// Standalone HTTP/SSE gateway, without a copy of the battle simulation.
'use strict';
const os = require('os');
const AMC=require('../shared/constants.js');
const { connectBus } = require('../shared/bus-nats.js');
const { createSystemMetrics } = require('./system-metrics.js');
const { startHeartbeat } = require('./circular/service-beat.js'); // build 66: the service table
const { startGateway } = require('./server.js');
(async () => {
  const url = process.env.BUS || AMC.BUS_URL;
  const bus = await connectBus(url);
  const gw = startGateway(bus, { interestRadius: +(process.env.INTEREST_RADIUS || 0) });
  createSystemMetrics(bus, 'gateway');
  startHeartbeat({ bus, role: 'gateway', n: 0 });
  const port = +(process.env.PORT || 8080);
  gw.server.listen(port, process.env.AMANN_BIND || '0.0.0.0', () => {
    console.log('NATS GATEWAY ready [' + bus.prefix + '] on port ' + port + '. No simulation runs in this process.');
    console.log('  http://localhost:' + port + '/');
    console.log('  http://localhost:' + port + '/perf.html');
    // Interface enumeration is diagnostic only; restricted hosts can deny it.
    let interfaces = {};
    try { interfaces = os.networkInterfaces(); } catch { console.warn('LAN address discovery unavailable; gateway remains listening.'); }
    for (const list of Object.values(interfaces)) for (const n of list || []) {
      if (n.family === 'IPv4' && !n.internal) console.log('  http://' + n.address + ':' + port + '/');
    }
  });
  const stop = () => gw.server.close(async () => { await bus.close(); process.exit(0); });
  process.once('SIGINT', stop); process.once('SIGTERM', stop);
})().catch(e => { console.error(e); process.exit(1); });
