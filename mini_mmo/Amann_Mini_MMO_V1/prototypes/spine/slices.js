'use strict';
// MassDrift 11:48. [OURS - gap-fill] Keep the combat namespace and carry
// slot-level audit data alongside ship state, including empty slots.
const KINDS = Object.freeze(['loc', 'state', 'salvo']);
function prefix(kind) {
  if (!KINDS.includes(kind)) throw Error('Unknown slice kind: ' + kind);
  return 'combat.' + kind + '.shard.';
}
function subjectOf(kind, shard) {
  if (!Number.isSafeInteger(shard) || shard < 0) throw Error('Invalid shard');
  return prefix(kind) + shard;
}
const wildcard = kind => prefix(kind) + '*';
function parse(subject) {
  const m = typeof subject === 'string' && /^combat\.(loc|state|salvo)\.shard\.(0|[1-9]\d*)$/.exec(subject);
  return m && Number.isSafeInteger(+m[2]) ? { kind: m[1], shard: +m[2] } : null;
}

function splitSlice(slice, shardOf) {
  const out = { loc: {}, state: {}, salvo: {} };
  const owners = new Map();
  const { slots, shards, audit, events, projectiles, ...meta } = slice;
  function ensure(slot) {
    const shard = shardOf(slot);
    if (!out.loc[shard]) {
      out.loc[shard] = [];
      out.state[shard] = [{ meta, shard, slots: {}, audit: {}, events: [] }];
      out.salvo[shard] = [];
    }
    return shard;
  }
  for (const [key, value] of Object.entries(slots)) {
    const h = out.state[ensure(+key)][0];
    h.slots[key] = value;
    if (audit?.slots[key]) h.audit[key] = audit.slots[key];
    for (const ship of value.ships) owners.set(ship.id, +key);
  }
  for (const group of Object.values(shards)) for (const ship of group.ships) {
    const { id, slot, x, y, heading, vx, vy, ...rest } = ship;
    const shard = ensure(slot);
    const loc = { id, slot, x, y, heading };
    if (vx !== undefined) loc.vx = vx;
    if (vy !== undefined) loc.vy = vy;
    out.loc[shard].push(loc);
    out.state[shard].push({ id, slot, ...rest });
    owners.set(id, slot);
  }
  for (const e of events) out.state[ensure(e.slot)][0].events.push(e);
  for (const q of projectiles) {
    const slot = q.slot ?? owners.get(q.shooter);
    if (slot == null) throw Error('Unknown projectile slot: ' + q.id);
    out.salvo[ensure(slot)].push({ ...q, slot });
  }
  return out;
}
function joinShard({ loc, state, salvo }) {
  const [h, ...ships] = state;
  const byId = new Map(ships.map(s => [s.id, s]));
  return { ...h.meta, slots: h.slots, audit: { slots: h.audit }, events: h.events,
    shards: { [h.shard]: { ships: loc.map(s => ({ ...s, ...byId.get(s.id) })) } },
    projectiles: salvo.map(({ slot, ...q }) => q) };
}
module.exports = { KINDS, subjectOf, wildcard, parse, splitSlice, joinShard };
