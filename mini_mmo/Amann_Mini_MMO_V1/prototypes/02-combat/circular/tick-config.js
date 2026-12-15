'use strict';
// M1 (docs/MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md, section 7): who drives the tick.
//   AMANN_TICK            conductor | clock                      [conductor]
//       conductor: build 63 path, unchanged. The conductor builds every worker's input, merges the frames and publishes state.full.
//       clock:     the conductor only starts ticks and collects acknowledgements; workers build their own input and swap
//                  slices on the bus; the gateway merges the slices. Needs CIRCULAR_DURABLE=1 and AMANN_RECORDER=on.
//   AMANN_ACK_TIMEOUT_MS  how long the conductor (and a worker waiting for a slice) waits before the tick fails  [2000]
//   AMANN_ACK_FIRST_TIMEOUT_MS  the same wait for the FIRST tick after a start or a recovery  [30000]
//       (build 66, section 9.4: every worker builds its world on that tick, which with 16 pilots can take longer than the normal timeout on
//       Windows; each timeout then triggered a recovery back to tick 0 that timed out again, so no tick ever completed)
// Read once from the environment, like recorder-config.js and scale.js, so every process started by one launcher agrees.
// Nothing here throws on load: call validate() at process start-up (the conductor, the workers and the gateway do).
const AMS = require('../../shared/setting-defaults.js');
const MODE = (process.env.AMANN_TICK || 'conductor').toLowerCase();
const ACK_TIMEOUT_MS = (v => Number.isInteger(v) && v >= 50 && v <= 600000 ? v : AMS.get('tick.phaseTimeoutMs.tickConfig'))(Number.parseInt(process.env.AMANN_ACK_TIMEOUT_MS, 10));
// Subjects are written without the NATS prefix: the bus adds NATS_PREFIX to every subject it publishes or subscribes to
// (shared/bus-nats.js), exactly as it does for `${base}.durable.<shard>.<method>`. Durable mode already refuses the default prefix,
// so two games on one NATS server never share these. Names follow the design, section 3.1.
const ACK_FIRST_TIMEOUT_MS = (v => Number.isInteger(v) && v >= 50 && v <= 600000 ? v : AMS.get('tick.phaseTimeoutMs.tickConfigFirst'))(Number.parseInt(process.env.AMANN_ACK_FIRST_TIMEOUT_MS, 10));
const SUBJECTS = Object.freeze({
  tick: 'combat.sync.tick',
  ack: shard => `combat.sync.ack.worker.${shard}`, acks: 'combat.sync.ack.>',
  applied: shard => `combat.applied.${shard}`, appliedAll: 'combat.applied.*',
  slice: shard => `combat.slice.${shard}`, slices: 'combat.slice.*',
  economy: 'combat.economy',
});
function validate(env = process.env) {
  const mode = (env.AMANN_TICK || 'conductor').toLowerCase();
  if (!['conductor', 'clock'].includes(mode)) throw Error('AMANN_TICK must be conductor or clock (got ' + env.AMANN_TICK + ')');
  if (mode !== 'clock') return mode;
  if (env.CIRCULAR_DURABLE !== '1') throw Error('AMANN_TICK=clock needs the durable game (CIRCULAR_DURABLE=1). Set AMANN_TICK=conductor, or start the durable game.');
  if ((env.AMANN_RECORDER || 'off').toLowerCase() !== 'on') throw Error('AMANN_TICK=clock needs the recorder in its final form (AMANN_RECORDER=on, got ' + (env.AMANN_RECORDER || 'off') + '). Set AMANN_RECORDER=on, or AMANN_TICK=conductor.');
  return mode;
}
module.exports = {MODE, CLOCK: MODE === 'clock', ACK_TIMEOUT_MS, ACK_FIRST_TIMEOUT_MS, SUBJECTS, validate};
