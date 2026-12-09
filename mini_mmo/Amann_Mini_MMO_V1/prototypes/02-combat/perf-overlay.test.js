'use strict';
// Regression: two-worker sim.perf omits legacy weather and network fields.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, 'combat.html'), 'utf8');
const start = html.indexOf('function updatePerf() {');
const end = html.indexOf("\ndocument.getElementById('garageBack')", start);
assert(start !== -1 && end > start);
const source = html.slice(start, end);
function check(name, perf, network, expected) {
  const perfEl = { innerHTML: '', classList: { toggle() {} } };
  const ctx = {
    NET: network,
    netPerf: perf,
    perfShow: true,
    sim: { mode: 'stress', units: [{state:'alive'}] },
    perfEl,
    fps: 50, frameMs: 12,
    wxVisible: () => false,
    wxGPU: null, wxRenderer: { stats: { ms: 0 } }, useGPUWeather: false,
    wxAgent: null, wxClient: { stats: { bakes: 0 } },
    localStepMs: 10,
    gpuProjectilesActive: false, fxGPU: null, gasVeilOn: false,
    gpuOnlyWorld: false, gpuWorldActive: false, worldOverlayStats: null, gpuOverlayActive: false,
  };
  vm.runInNewContext(source + '\nupdatePerf();', ctx, {timeout: 1000});
  for (const fragment of expected) assert(perfEl.innerHTML.includes(fragment), `${name}: expected ${fragment}`);
  assert(!perfEl.innerHTML.includes('undefined'), `${name}: undefined printed in overlay`);
  assert(!perfEl.innerHTML.includes('NaN'), `${name}: NaN printed in overlay`);
  console.log('PASS',name);
}
check('two-worker stress', {
  ships:1000,alive:972,stepMs:40.33,stepMax:55,budgetMs:75,ticksPerSec:13.3,
  snapHz:13.3,shards:2, workerPerf:[{shard:0,stepMs:16.2},{shard:1,stepMs:19.4}],behind:0
}, true, ['WORKERS','shard 0 step 16.20','shard 1 step 19.40','zone counts and weather-service timing not reported']);
check('two-worker incomplete telemetry', {ships:1000,shards:2},true,['WORKERS','waiting for per-worker samples']);
check('legacy with zones', {ships:1000,alive:812,stepMs:19,stepMax:30,budgetMs:33.3,ticksPerSec:30,
  zones:[200,202,210,200],snapKB:34,snapHz:30,perScreenKBs:220,outKBs:220,screens:1,
  wxKf:22,wxLog:20,wxActive:true,wxReady:true,wxReceived:22},true,['200 / 202 / 210 / 200','WEATHER']);
check('legacy missing zones', {ships:1000,alive:812,stepMs:25,budgetMs:33.3},true,['ships in zones not reported']);
check('waiting telemetry',null,true,['waiting for numbers']);
check('local simulator',null,false,['SIM','WEATHER']);
