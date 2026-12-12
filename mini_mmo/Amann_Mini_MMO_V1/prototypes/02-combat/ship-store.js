// AMANN ASSAULT - build 73 [OURS - gap-fill]: the ship store. Ships are kept by id, not by array position.
// Owner step 2 plan (Build 73, WO 13 "open roster"): add, remove and move-slot work on ids; removing a ship never
// shifts or reuses another ship's id. Iteration is in insertion order, so a world that only ever adds ships walks them
// in exactly the old array order (id 0, 1, 2 ...) and fixed-seed results are unchanged.
// ids are whole numbers >= 0 (the ship id in the inputs-store key <slotId>.<shipId>, ARC-077).
// Slots (ARC-017): a player's ships live in one small slot, slot = hash(playerId) mod slots.count. The store only
// records a ship's slot (moveSlot). Hashing players into slots, placing slots and moving them between workers is
// step 3/5, not here; nothing in the game gives a ship a slot yet.
// Loads in Node (require), in the browser (window.AmannShipStore) and in a Web Worker (importScripts).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AmannShipStore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const isId = id => Number.isInteger(id) && id >= 0;
  // Lookups accept an id as a number or as its plain decimal text ('7', as object keys are), like the old units[id].
  const key = id => (typeof id === 'string' && /^(0|[1-9][0-9]*)$/.test(id) ? Number(id) : id);
  function badId(id) { return Error('ShipStore: ship id must be a whole number >= 0, got ' + id); }

  function ShipStore() {
    this._byId = [];   // id -> ship (holes where a ship was removed)
    this._list = [];   // ships in insertion order: the array view (sim.units)
    this._next = 0;    // next id handed out; never goes down, so ids are never reused
    this._slots = new Map(); // slot -> Set of ids (only ships that were given a slot)
  }
  // Number of ships held.
  Object.defineProperty(ShipStore.prototype, 'size', { get: function () { return this._list.length; } });
  // The next id add() would hand out (one past the highest id ever held).
  Object.defineProperty(ShipStore.prototype, 'nextId', { get: function () { return this._next; } });

  ShipStore.prototype.has = function (id) { id = key(id); return isId(id) && this._byId[id] !== undefined; };
  ShipStore.prototype.get = function (id) { id = key(id); return isId(id) ? this._byId[id] : undefined; };
  // Add a ship at the end of the order. A ship with a whole-number id keeps it (it must be free); a ship without one
  // gets the next id. Returns the ship.
  ShipStore.prototype.add = function (ship, slot) {
    if (!ship || typeof ship !== 'object') throw Error('ShipStore.add needs a ship object');
    if (ship.id === undefined || ship.id === null) ship.id = this._next;
    if (!isId(ship.id)) throw badId(ship.id);
    if (this._byId[ship.id] !== undefined) throw Error('ShipStore: id ' + ship.id + ' is already taken');
    this._byId[ship.id] = ship;
    this._list.push(ship);
    if (ship.id >= this._next) this._next = ship.id + 1;
    if (slot !== undefined) this._setSlot(ship, slot);
    else if (ship.slot !== undefined) this._index(ship.id, ship.slot);
    return ship;
  };
  // Put a new ship object in the place of the ship with this id (same id, same place in the order).
  ShipStore.prototype.replace = function (id, ship) {
    const old = this.get(id);
    if (!old) throw Error('ShipStore.replace: no ship ' + id);
    const k = this._list.indexOf(old);
    ship.id = id;
    if (old.slot !== undefined) this._unindex(id, old.slot);
    this._byId[id] = ship; this._list[k] = ship;
    if (ship.slot !== undefined) this._index(id, ship.slot);
    return ship;
  };
  // Take a ship out. Every other ship keeps its id and its order. Returns the removed ship (undefined if none).
  ShipStore.prototype.remove = function (id) {
    const ship = this.get(id);
    if (!ship) return undefined;
    this._byId[id] = undefined;
    this._list.splice(this._list.indexOf(ship), 1);
    if (ship.slot !== undefined) this._unindex(id, ship.slot);
    return ship;
  };
  // Record that a ship's owner moved it from one slot to another. fromSlot must match the ship's current slot
  // (undefined/null when it had none). Returns true when it moved.
  ShipStore.prototype.moveSlot = function (id, fromSlot, toSlot) {
    const ship = this.get(id);
    if (!ship) throw Error('ShipStore.moveSlot: no ship ' + id);
    const cur = ship.slot === undefined ? null : ship.slot, from = fromSlot === undefined ? null : fromSlot;
    if (cur !== from) throw Error('ShipStore.moveSlot: ship ' + id + ' is in slot ' + cur + ', not ' + from);
    if (!isId(toSlot)) throw Error('ShipStore.moveSlot: slot must be a whole number >= 0');
    this._setSlot(ship, toSlot);
    return true;
  };
  ShipStore.prototype.slotOf = function (id) { const s = this.get(id); return s && s.slot !== undefined ? s.slot : null; };
  // ids of the ships recorded in a slot, in id order.
  ShipStore.prototype.idsInSlot = function (slot) { const s = this._slots.get(slot); return s ? [...s].sort((a, b) => a - b) : []; };
  ShipStore.prototype._setSlot = function (ship, slot) {
    if (!isId(slot)) throw Error('ShipStore: slot must be a whole number >= 0');
    if (ship.slot !== undefined) this._unindex(ship.id, ship.slot);
    ship.slot = slot; this._index(ship.id, slot);
  };
  ShipStore.prototype._index = function (id, slot) { let s = this._slots.get(slot); if (!s) this._slots.set(slot, s = new Set()); s.add(id); };
  ShipStore.prototype._unindex = function (id, slot) { const s = this._slots.get(slot); if (s) { s.delete(id); if (!s.size) this._slots.delete(slot); } };

  ShipStore.prototype.ids = function () { return this._list.map(s => s.id); };
  ShipStore.prototype.values = function () { return this._list[Symbol.iterator](); };
  ShipStore.prototype[Symbol.iterator] = function () { return this._list[Symbol.iterator](); };
  // A copy of the ships in order (the old array view). view() is the same array live, for readers that must not copy.
  ShipStore.prototype.toArray = function () { return this._list.slice(); };
  ShipStore.prototype.view = function () { return this._list; };
  // True while ids are exactly 0..size-1 in order (no ship was ever removed): the old "id = array index" layout.
  ShipStore.prototype.dense = function () { return this._next === this._list.length; };
  // Replace everything with these ships (each keeps its id). The id counter restarts above the highest id given.
  ShipStore.prototype.reset = function (ships) {
    this._byId = []; this._list = []; this._next = 0; this._slots = new Map();
    for (const s of ships || []) this.add(s);
    return this;
  };
  // Screens that mirror a server: keep only the first n ships in order (the server started a smaller world).
  ShipStore.prototype.truncate = function (n) {
    while (this._list.length > n) this.remove(this._list[this._list.length - 1].id);
    let top = -1; for (const s of this._list) if (s.id > top) top = s.id;
    this._next = top + 1;
  };

  // Look a ship up by id on a combat Sim (its store) or on a plain test double whose `units` is keyed by id.
  function shipOf(sim, id) { return sim.ships && typeof sim.ships.get === 'function' ? sim.ships.get(id) : sim.units[id]; }


  // Open-roster teams (build 73): the team a seat plays for is seat mod teams (setting roster.teams, default 2: even seats
  // blue, odd seats red, the same as the old seat & 1). seatsOfTeam lists a team's seats below a cap, in seat order.
  function teamOfSeat(seat, teams) {
    if (!isId(teams) || teams < 1) throw Error('teamOfSeat: teams must be a whole number >= 1');
    return seat % teams;
  }
  function seatsOfTeam(team, teams, cap) {
    const out = [];
    for (let s = team; s < cap; s += teams) out.push(s);
    return out;
  }

  return { ShipStore: ShipStore, shipOf: shipOf, teamOfSeat: teamOfSeat, seatsOfTeam: seatsOfTeam };
});
