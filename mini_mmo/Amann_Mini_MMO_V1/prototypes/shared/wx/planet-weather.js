'use strict';
// THE PLANET'S WEATHER ON THE SERVER (owner 2026-12-05: "the server runs the weather before the game starts").
//
// The band model (bands.js) runs here, on a background thread so the game never waits for it. It starts with the
// server, warms up (120 steps, about 1 sky minute, a few seconds of work), and is already moving when the first player
// joins. Players never get the grid: once per weather step the thread turns it into the RAD MAP (rad-map.js) and the
// server sends that map to every screen, so every player sees the same planet.
//
// Clock: whole-number weather ticks, SUB per step. Tick n starts at epoch + n * msPerTick on the SERVER's wall clock;
// each map carries the server time it was sent (serverNow) so a screen can correct for its own clock. Map k is valid for
// ticks [k*SUB, (k+1)*SUB) and its shapes glide over that span. A map is sent LEAD steps ahead (setting weather.leadSteps, 2), so a screen always
// has the next one before it is needed; that is a forecast of LEAD steps (about 11.5 game seconds each).
// Pace: the game clock, 1 sky second = GAME_SECONDS_PER_SKY_SECOND game seconds (one 0.5 s step = 11.5 s).
//
// startPlanetWeather({ seed, onMap }) -> { latest(), stop() }. onMap({ k, tick0, swapTick, epoch, msPerTick, serverNow,
// map (base64 RAD2), storms }) is called for each new map; latest() returns the maps a newly joined screen needs.
const path = require('node:path');
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const SUB = 16, LEAD = require('../setting-defaults.js').get('weather.leadSteps'); // owner WX-102 (2026-12-11): was 1, now the shared setting (2)

if (!isMainThread && workerData && workerData.planetWeather) {
  // ---------------------------------------------------------------- the thread: runs the band model
  const B = require('./bands.js'), RM = require('./rad-map.js');
  const sim = new B.Bands(workerData.seed >>> 0, workerData.overrides || {});
  const ms = Math.max(50, workerData.msPerStep || Math.round(1000 * sim.T.dt * B.GAME_SECONDS_PER_SKY_SECOND));
  for (let i = 0; i < workerData.warmup; i++) sim.step();
  const epoch = Date.now();
  let nextK = 0;
  const publish = () => {
    const map = Buffer.from(RM.encode(RM.build(sim, { tick0: nextK * SUB, swapTick: (nextK + 1) * SUB }))).toString('base64');
    const storms = sim.eddies.filter(e => e.storm).map(e => [Math.round(e.x * 10) / 10, Math.round(e.y * 10) / 10]);
    parentPort.postMessage({ k: nextK, tick0: nextK * SUB, swapTick: (nextK + 1) * SUB, epoch, msPerTick: ms / SUB, serverNow: Date.now(), map, storms });
    sim.step(); nextK++;
  };
  const loop = () => {
    // never skips a map: if the machine stalled, the maps catch up (each is cheap: about 25 ms step + 30 ms map)
    while (nextK <= Math.floor((Date.now() - epoch) / ms) + LEAD) publish();
    setTimeout(loop, Math.max(20, epoch + (nextK - LEAD) * ms - Date.now()));
  };
  loop();
  parentPort.on('message', m => { if (m === 'stop') process.exit(0); });
} else {
  // ---------------------------------------------------------------- the server side
  module.exports.startPlanetWeather = function startPlanetWeather({ seed = 42, overrides, warmup = 120, msPerStep, onMap } = {}) {
    const kept = []; let stopped = false, worker = null;
    try {
      worker = new Worker(__filename, { workerData: { planetWeather: true, seed, overrides, warmup, msPerStep } });
      worker.unref();
      worker.on('message', m => {
        kept.push(m); while (kept.length > LEAD + 1) kept.shift();
        if (onMap) onMap(m);
      });
      worker.on('error', e => console.warn('Planet weather stopped:', e && e.message));
    } catch (e) { console.warn('Planet weather unavailable:', e && e.message); }
    return {
      latest: () => kept.map(m => Object.assign({}, m, { serverNow: Date.now() })),
      stop() { if (!stopped && worker) { stopped = true; worker.postMessage('stop'); } },
      SUB, LEAD,
    };
  };
  module.exports.SUB = SUB; module.exports.LEAD = LEAD;
  module.exports.file = path.basename(__filename);
}
