'use strict';
// Build 60: the one place for scale limits (owner HARD RULE: modular and scalable; nothing may
// hardcode the seat count or the worker count). Read once from the environment at start-up, so every
// process started by the same launcher agrees.
//   AMANN_MAX_SEATS  pilots a world may seat (2-256, default the seats.max setting, 8).
//   AMANN_WORKERS    battle workers (1-16, default the workers.count setting, 2; build 73). 1 and 3 restore in
//                    02-combat/roster-caps.test.js; real-game runs have used 2.
// Build 73: TEAMS is the roster.teams setting (team = seat mod TEAMS; 2 is the old seat & 1).
function envInt(name, fallback, min, max) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < min || n > max) throw Error(`${name} must be a whole number from ${min} to ${max}`);
  return n;
}
const SEAT_LIMIT = envInt('AMANN_MAX_SEATS', require('../../shared/setting-defaults.js').get('seats.max'), 2, 256); // build 69: default is the seats.max setting, read once at start-up
const WORKER_COUNT = envInt('AMANN_WORKERS', require('../../shared/setting-defaults.js').get('workers.count'), 1, 16); // build 73: default is the workers.count setting, read once at start-up
const SHARDS = Object.freeze(Array.from({length: WORKER_COUNT}, (_, i) => i));
const TEAMS = require('../../shared/setting-defaults.js').get('roster.teams'); // build 73: open-roster team count, read once at start-up
module.exports = {SEAT_LIMIT, WORKER_COUNT, SHARDS, TEAMS, envInt};
