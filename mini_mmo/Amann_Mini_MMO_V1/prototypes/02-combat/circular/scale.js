'use strict';
// Build 60: the one place for scale limits (owner HARD RULE: modular and scalable; nothing may
// hardcode the seat count or the worker count). Read once from the environment at start-up, so every
// process started by the same launcher agrees.
//   AMANN_MAX_SEATS  pilots a world may seat (2-256, default 8). Seat & 1 is still the team.
//   AMANN_WORKERS    battle workers (1-16, default 2). Only 2 has been run so far; other values are untested.
function envInt(name, fallback, min, max) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < min || n > max) throw Error(`${name} must be a whole number from ${min} to ${max}`);
  return n;
}
const SEAT_LIMIT = envInt('AMANN_MAX_SEATS', require('../../shared/setting-defaults.js').get('seats.max'), 2, 256); // build 69: default is the seats.max setting, read once at start-up
const WORKER_COUNT = envInt('AMANN_WORKERS', 2, 1, 16);
const SHARDS = Object.freeze(Array.from({length: WORKER_COUNT}, (_, i) => i));
module.exports = {SEAT_LIMIT, WORKER_COUNT, SHARDS, envInt};
