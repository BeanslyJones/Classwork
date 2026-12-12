// AMANN ASSAULT - build 80 (step 4A): the hand-off harness, STUB SHIPS.  [OURS - gap-fill] A TEST TOOL: never shipped.
//
// Pure functions that give a virtual worker something to carry through a hand-off: a stub ship (position, heading, hull, ammo, the latest
// input it applied), stub projectiles that live in the SHOOTER's slot (HB 7.5) and fly until landsAt. The defender's worker
// alone decides hits from the previous slices (PRC-017). It is not the game: no part damage, no armour, no weapons. Every number is a setting (test.*, CR-14).
//
//   const sim = createStubSim(get);
//   sim.newSlot(slot)                          an empty slot state { slot, ships, projectiles, rng, shotSeq, ... }
//   sim.applyChange(state, packet)             one service change packet: add-ship, remove-ship, ammo   -> true when it did something
//   sim.applyInput(state, shipId, input)       the latest level input { seq, controls }               -> true when it was newer
//   sim.applyOneoff(state, shipId)             a one-off ship command (a stub counter)
//   sim.applyHits(state, hits)               hits -> damage -> kills, in that order (HB 4.4 order)        -> { hit, killed, missed }
//   sim.takeEvents(state, tick)                the lasting-effect events made since the last call (build 81, check 10): a wreck when a ship is killed, a custody move when
//                                              a ship is removed, a journal entry when a ship joins. Ids come from the item's life, never the tick (HB 4.5), so a rolled
//                                              back and repeated event has the same id and the hot log drops the duplicate
//   sim.calculate(state, tick, ghosts)         move ships by their input, fly projectiles, fire new ones; publish even shots landing now
//   sim.sectionOf(state)                       the JSON-safe recovery section (full state, HB 3.4)
// A "kill" in the stub is a respawn in place (hull back to full): ships are never lost to damage, so check 3 (ship count) is about hand-offs only.
'use strict';

function createStubSim(get) {
  const nextRand = st => { st.rng = (Math.imul(st.rng, get('test.rngMult')) + get('test.rngInc')) >>> 0; return st.rng / get('test.rngModulus'); };
  const tickMs = () => get('tick.ms');

  function newSlot(slot) { return { slot, ships: {}, projectiles: [], rng: (get('test.seed') + slot * get('test.rngMult')) >>> 0, shotSeq: 0, lastTick: -1, kills: 0, events: [] }; }

  function newShip(id, change) {
    return { id, player: change.player, x: change.x || 0, y: change.y || 0, heading: change.heading || 0, hull: get('test.ship.hull'), ammo: get('test.ship.ammo'),
      controls: { steer: 0, throttle: 0 }, inputSeq: 0, shotAcc: 0, maneuvers: 0, dmgTaken: 0, deaths: 0, pk: 0 };
  }
  function applyChange(st, p) {
    const c = p.change || {}, ship = p.ship, kind = c.kind || c.op;
    if (kind === 'add-ship') { if (st.ships[ship]) return false; st.ships[ship] = newShip(ship, { ...c.spec, ...c }); st.events.push({ kind: 'journal', id: 'journal.join.' + ship, ship }); return true; }
    if (kind === 'remove-ship') {
      if (!st.ships[ship]) return false;
      // [OURS - gap-fill] Preserve the final damage counter in the slice even when the ship leaves in this APPLY.
      st.events.push({ kind: 'custody', id: 'custody.' + ship + '.hangar', ship, dmg: st.ships[ship].dmgTaken });
      delete st.ships[ship]; st.projectiles = st.projectiles.filter(q => q.shooter !== ship);
      return true;
    }
    if (kind === 'ammo') { if (!st.ships[ship]) return false; st.ships[ship].ammo += c.rounds; st.ships[ship].pk++; return true; }
    return false;
  }
  function applyInput(st, shipId, input) { // latest wins; an input no newer than the one applied is nothing
    const s = st.ships[shipId];
    if (!s || !input || !(input.seq > s.inputSeq)) return false;
    s.inputSeq = input.seq; s.controls = { steer: input.controls.steer || 0, throttle: input.controls.throttle || 0 };
    return true;
  }
  function applyOneoff(st, shipId) { const s = st.ships[shipId]; if (!s) return false; s.maneuvers++; return true; }

  // hits -> damage -> kills (HB 4.4 / the brief's apply order). A hit for a ship that is no longer here is "missed" (counted, not an error).
  function applyHits(st, hits) {
    const out = { hit: 0, killed: 0, missed: 0 }, damage = {};
    for (const c of hits) { if (!st.ships[c.ship]) { out.missed++; continue; } damage[c.ship] = (damage[c.ship] || 0) + get('test.hitDamage'); out.hit++; }
    for (const id of Object.keys(damage)) { st.ships[id].hull -= damage[id]; st.ships[id].dmgTaken += damage[id]; }
    for (const s of Object.values(st.ships)) if (s.hull <= 0) { s.hull = get('test.ship.hull'); s.deaths++; st.kills++; out.killed++; st.events.push({ kind: 'wreck', id: 'wreck.' + s.id + '.' + s.deaths, ship: s.id }); }
    return out;
  }

  function pickTarget(st, shooter, ghosts) {
    // Build 83 [OURS - gap-fill] One-target load case. Every shooter (even the target itself)
    // picks the first ship in the lowest occupied slot of the previous, shared slice roster.
    // In-place respawn keeps that id stable, including when its slot moves.
    if (get('test.oneTarget')) {
      let target = null;
      for (const [slot, ids] of ghosts) {
        if (ids.length && (!target || slot < target.slot)) target = { slot, ship: ids[0] };
      }
      return target;
    }
    const cross = nextRand(st) < get('test.crossShardFireShare');
    if (cross) {
      const slots = Array.from(ghosts.keys()).filter(s => s !== st.slot && ghosts.get(s).length).sort((a, b) => a - b);
      if (slots.length) { const slot = slots[Math.floor(nextRand(st) * slots.length)], list = ghosts.get(slot); return { slot, ship: list[Math.floor(nextRand(st) * list.length)] }; }
    }
    const mine = Object.keys(st.ships).filter(id => id !== shooter);
    return mine.length ? { slot: st.slot, ship: mine[Math.floor(nextRand(st) * mine.length)] } : null;
  }

  // One tick of CALCULATE for one slot: move, fly, fire. [OURS - gap-fill] TTL zero is the landing snapshot. Retire after SWAP.
  function calculate(st, tick, ghosts) {
    const perTick = get('test.shotsPerSecond') * tickMs() / get('test.rateWindowMs');
    for (const s of Object.values(st.ships)) {
      s.heading += s.controls.steer * get('test.ship.turnRate');
      s.x += Math.cos(s.heading) * s.controls.throttle * get('test.ship.maxSpeed');
      s.y += Math.sin(s.heading) * s.controls.throttle * get('test.ship.maxSpeed');
    }
    const keep = [];
    for (const q of st.projectiles) {
      q.x += q.vx; q.y += q.vy; q.ttl = q.landsAt - tick;
      if (q.ttl >= 0) keep.push(q);
    }
    st.projectiles = keep;
    for (const s of Object.values(st.ships)) {
      s.shotAcc += perTick;
      while (s.shotAcc >= 1) {
        s.shotAcc -= 1;
        if (s.ammo <= 0) continue;
        s.ammo--; st.shotSeq++;
        st.projectiles.push({ id: 'p.' + s.id + '.' + st.shotSeq, shooter: s.id, x: s.x, y: s.y, vx: Math.cos(s.heading) * get('test.projectile.speed'), vy: Math.sin(s.heading) * get('test.projectile.speed'),
          ttl: get('test.projectile.ttlTicks'), landsAt: tick + get('test.projectile.ttlTicks'), target: pickTarget(st, s.id, ghosts) });
      }
    }
    st.lastTick = tick;
  }

  // The recovery section of a slot: FULL state (HB 3.4: ships, projectiles in flight, rng, applied marks). `extra` carries what the worker adds
  // (applied change-packet state, applied one-off ids).
  function sectionOf(st, extra) {
    return Object.assign({ slot: st.slot, tick: st.lastTick, ships: st.ships, projectiles: st.projectiles, rng: st.rng, shotSeq: st.shotSeq, kills: st.kills }, extra || {});
  }
  function fromSection(sec) {
    return { slot: sec.slot, ships: sec.ships || {}, projectiles: sec.projectiles || [], rng: sec.rng, shotSeq: sec.shotSeq || 0, lastTick: sec.tick, kills: sec.kills || 0, events: [] };
  }
  function takeEvents(st, tick) { const out = st.events.map(e => Object.assign({ tick, slot: st.slot }, e)); st.events = []; return out; }
  return { takeEvents, nextRand, newSlot, newShip, applyChange, applyInput, applyOneoff, applyHits, calculate, sectionOf, fromSection };
}

module.exports = { createStubSim };
