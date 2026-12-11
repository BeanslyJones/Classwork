// AMANN ASSAULT - build 68 part 2: every number that used to differ between places is its OWN named setting.
// Each default equals the value the code had before (no behaviour change), except three owner-approved changes:
//   weather.leadSteps 2 (WX-102), gate.dormantEnabled 0 (CMB-103), lock.ringOffset comment fixed (CMB-104).
// Rule: code calls AmannSettings.get('name') at start-up or at use time. It never copies the number.
// get() throws on an unknown name so a typo fails loudly. Build 69 wraps get() with a live registry.
// Loads in Node (require), in the browser (window.AmannSettings) and in a Web Worker (importScripts; `self` is the worker).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AmannSettings = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const d = (value, note) => Object.freeze({ value, note });
  const defaults = Object.freeze({
    'tick.ms.min.conductor': d(50, 'Shortest battle tick the play conductor accepts (PLAY_TICK_MS is clamped to this range).'),
    'tick.ms.max.conductor': d(400, 'Longest battle tick the play conductor accepts.'),
    'tick.ms.min.recorder': d(10, 'Shortest tick length the recorder accepts when it sizes restore-point spacing. Differs from the conductor range on purpose until the owner decides (OPS-102).'),
    'tick.ms.max.recorder': d(1000, 'Longest tick length the recorder accepts.'),
    'heartbeat.staleMs.table': d(3000, 'Service table: a role whose heartbeat is older than this is shown as missing (circular/service-beat.js).'),
    'heartbeat.staleMs.health': d(3500, 'Runtime host health check: cargo or journal heartbeat older than this refuses work (circular/runtime-host.js).'),
    'worker.readyWait.recovery.ms': d(5000, 'How long the play conductor waits for workers to say hello during a recovery (was 50 tries x 100 ms).'),
    'worker.readyWait.firstStart.ms': d(7000, 'How long the play conductor waits for workers on first start (was 70 tries x 100 ms).'),
    'worker.readyWait.massdrift.ms': d(12000, 'How long the MassDrift conductor waits for its workers.'),
    'worker.readyWait.live.ms': d(12000, 'How long the live-shard conductor waits for its workers.'),
    'worker.readyWait.pollMs': d(100, 'Pause between hello messages while waiting for workers; tries = wait / pollMs.'),
    'tick.phaseTimeoutMs.tickConfig': d(2000, 'Default wait for a phase ack in circular/tick-config.js (AMANN_ACK_TIMEOUT_MS overrides).'),
    'tick.phaseTimeoutMs.tickConfigFirst': d(30000, 'The same wait for the first tick after a start or recovery (AMANN_ACK_FIRST_TIMEOUT_MS overrides).'),
    'tick.phaseTimeoutMs.playShard': d(5000, 'Phase ack wait in the play-shard conductor.'),
    'tick.phaseTimeoutMs.massdrift': d(12000, 'Phase ack wait in the MassDrift conductor.'),
    'tick.phaseTimeoutMs.live': d(12000, 'Tick ack wait in the live-shard conductor.'),
    'ship.costFallback.fleetDraft': d(600, 'Fleet Battle draft price for a class that has no cost (ECO-102).'),
    'ship.costFallback.salvage': d(400, 'Salvage base value for a class that has no cost. Real salvage will later be a share of the ship value (ECO-102, design open).'),
    'weather.leadSteps': d(2, 'Weather maps sent this many steps ahead; planet weather and Band Lab both use it (WX-102). Planet weather was 1 before build 68 part 2.'),
    'lock.ringOffset': d(8.5, 'Units the health ring sits outside the icon: inside it a lock is 100%. Later this comes from each ship hull radius (CMB-104).'),
    'gate.dormantEnabled': d(0, 'LEGACY: 1 lets far ships go Dormant (tier 2, never fires). 0 (default) keeps them Reduced (tier 1). Owner decision CMB-103.'),
    'planet.seed': d(42, 'Seed of the planet weather shape (server.js, AMANN_PLANET_SEED overrides). Different job from sim.seed: planet shape vs battle random numbers. Documentation only; not read through get().'),
    'sim.seed': d(4242, 'Seed of the battle random numbers (play-shard-conductor.js, massdrift-worker.js). Different job from planet.seed: planet shape vs battle random numbers. Documentation only; not read through get().'),
  });
  function get(name) {
    if (!Object.prototype.hasOwnProperty.call(defaults, name)) throw Error('Unknown setting: ' + name);
    return defaults[name].value;
  }
  return Object.freeze({ defaults, get });
});
