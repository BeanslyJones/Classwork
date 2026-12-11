'use strict';
// Build R1: recorder settings, read once from the environment. The conductor, the workers and the recorder all
// load this, so they agree on which ticks are restore points (docs/RECORDER_LEDGER_DESIGN_2026-12-07.md).
//   AMANN_RECORDER              off | shadow | r2 | on               [off]
//       shadow: recorder runs beside the old journal path (build 61, R1)
//       r2:     the conductor stops its per-tick checkpoint check and saves a slim proposal (build 62, R2)
//       on:     build 63 (R3): workers save only restore points, the journal runs only on ticks that move value,
//               and recovery restores from the recorder's newest checked restore point
//   AMANN_RECORDER_EVERY_TICKS  ticks between restore points         [1 s of ticks, from PLAY_TICK_MS]
//   AMANN_RECORDER_KEEP         restore points kept                  [5]
//   AMANN_RECORDER_FLUSH_MS     how often the recorder writes to disk [500]
const AMS = require('../../shared/setting-defaults.js');
const envInt = (name, def, min, max) => { const v = Number.parseInt(process.env[name], 10); return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def; };
const MODE = (process.env.AMANN_RECORDER || 'off').toLowerCase();
if (!['off', 'shadow', 'r2', 'on'].includes(MODE)) throw Error('AMANN_RECORDER must be off, shadow, r2 or on (got ' + process.env.AMANN_RECORDER + ')');
const TICK_MS = envInt('PLAY_TICK_MS', 75, AMS.get('tick.ms.min.recorder'), AMS.get('tick.ms.max.recorder'));
const EVERY = envInt('AMANN_RECORDER_EVERY_TICKS', Math.max(1, Math.round(1000 / TICK_MS)), 1, 100000);
const KEEP = envInt('AMANN_RECORDER_KEEP', 5, 1, 1000);
const FLUSH_MS = envInt('AMANN_RECORDER_FLUSH_MS', 500, 50, 60000);
const ID = 'recorder-1';
const SUBJECTS = {tick: `circular.v1.recorder.tick.${ID}`, slice: shard => `circular.v1.recorder.slice.${ID}.${shard}`, slices: `circular.v1.recorder.slice.${ID}.*`, status: `circular.v1.recorder.status.${ID}`};
// Tick numbers here are checkpoint ticks: the checkpoint a worker calculates during step N carries tick N+1.
const isPoint = tick => Number.isInteger(tick) && tick > 0 && tick % EVERY === 0;
module.exports = {MODE, ENABLED: MODE !== 'off', SLIM: MODE === 'r2' || MODE === 'on', R3: MODE === 'on', EVERY, KEEP, FLUSH_MS, ID, SUBJECTS, isPoint};
