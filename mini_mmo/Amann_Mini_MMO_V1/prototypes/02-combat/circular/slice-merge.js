'use strict';
// M1: the one copy of the frame merge (it used to be written out in coordinator.js stepOld and stepR3, and the gateway needs it
// in clock mode). Takes one calculated frame (a "slice") per worker, in worker order, and the world settings, and gives back
// exactly what the conductor's merge gave: the shared owner list, the cross-worker claims and the client frame.
// Pure: no I/O, no clocks, and it never changes its inputs.
const P = require('./protocol');
const {WORKER_COUNT} = require('./scale');

// Skill levels per seat (build 54) come from each section; a seat that crewed on both shows the higher level per role.
function mergeSkills(frames) {
  let out = null;
  for (const f of frames) for (const [seat, roles] of Object.entries(f.deployment?.skills || {})) {
    out = out || {}; const r = out[seat] || (out[seat] = {});
    for (const [role, l] of Object.entries(roles)) r[role] = Math.max(r[role] || 0, l);
  }
  return out ? {skills: out} : {};
}
// Every worker's owned ships, by id. Ids must run 0..n-1 with no gap or repeat.
function mergeOwners(frames) {
  const owners = frames.flatMap(f => f.owners).sort((a, b) => a.id - b.id);
  P.assert(!owners.some((u, i) => u.id !== i), 'OWNER_MISMATCH');
  return owners;
}
// Hit claims that name a target ship; they become the next tick's "deferred" list.
const mergeDeferred = frames => frames.flatMap(f => f.claims).filter(c => Number.isInteger(c.target));
// The client frame. owners (optional) is the result of mergeOwners(frames), when the caller already has it.
function mergeFrame(frames, settings, owners = mergeOwners(frames)) {
  const units = Array(owners.length); for (const f of frames) for (const [id, arr] of f.units) units[id] = arr;
  const head = {...frames[0].head};
  if (settings.deployment) {
    // Each pilot's held ship is owned by its family's worker. Do not take every pilot's control indicator from shard zero.
    head.held = head.held.map((held, seat) => { const pilot = settings.dropSeats.indexOf(seat); return pilot < 0 ? held : frames[pilot % WORKER_COUNT].head.held[seat]; });
  }
  return {...head, ...(settings.deployment ? {deployment: {version: 1, unload: settings.deployment.unload, ...mergeSkills(frames), ships: frames.flatMap(f => f.deployment.ships).sort((a, b) => a.id - b.id)}} : {}),
    events: head.events.concat(frames.slice(1).flatMap(f => f.head.events.filter(e => e.unit !== undefined || e.type === 'detonation'))),
    units, proj: frames.flatMap(f => f.proj), projIdx: frames.flatMap(f => f.projIdx), count: owners.length, full: true, sharded: true};
}
function mergeSlices(frames, settings) {
  const owners = mergeOwners(frames);
  return {owners, deferred: mergeDeferred(frames), frame: mergeFrame(frames, settings, owners)};
}
module.exports = {mergeSkills, mergeOwners, mergeDeferred, mergeFrame, mergeSlices};
