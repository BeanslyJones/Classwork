'use strict';
// Build 65 (docs/MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md, section 8): when mining is settled in the cargo store.
//   AMANN_SETTLE   point | tick                                  [point]
//       point: mining grants are added to an in-memory tally and settled as one value transaction at the restore point (about once a
//              second), or earlier when the same tick has another value effect (dock, loss, deploy, sell, ...). A crash can lose up to
//              about a second of mining, which matches the recorder's window (owner decision 2026-12-08).
//              Build 66 (section 9.2): the tick no longer waits for any of this. It puts {frames, key, inputHashes} on a serial value queue
//              and a background loop computes the effects against the economy as it is when the item's turn comes, tallies the mining,
//              and runs the transactions (journal and cargo) outside the tick.
//       tick:  build 64 behaviour: every tick with a mining contact is a value transaction, inside the tick.
//   AMANN_VALUE_QUEUE_MAX   most ticks waiting on the value queue; when full the tick waits for room (build 67: never drops)  [600]
//   AMANN_VALUE_ABANDON_MS  how long a recovery waits for the transaction in flight before it abandons it          [3000]
// Read once from the environment, like tick-config.js and recorder-config.js. It only changes the shared value path in coordinator.js
// (the conductor tick and the clock tick); the old non-recorder tick (AMANN_RECORDER off/shadow/r2) always settles per tick.
const MODE = (process.env.AMANN_SETTLE || 'point').toLowerCase();
const envInt = (name, def, min, max) => { const v = Number.parseInt(process.env[name], 10); return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def; };
const VALUE_QUEUE_MAX = envInt('AMANN_VALUE_QUEUE_MAX', 600, 8, 100000);
const VALUE_ABANDON_MS = envInt('AMANN_VALUE_ABANDON_MS', 3000, 0, 120000);
function validate(env = process.env) {
  const mode = (env.AMANN_SETTLE || 'point').toLowerCase();
  if (!['point', 'tick'].includes(mode)) throw Error('AMANN_SETTLE must be point or tick (got ' + env.AMANN_SETTLE + ')');
  return mode;
}
module.exports = {MODE, POINT: MODE === 'point', TICK: MODE === 'tick', VALUE_QUEUE_MAX, VALUE_ABANDON_MS, validate};
