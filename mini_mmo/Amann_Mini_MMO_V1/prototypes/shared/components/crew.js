// CREW: walking aboard a ship, stations, lockers, boarding, and who controls what (owner 2026-12-07: "implement the walking
// around the ships and the other parked options ... pick up guns and suits, leave one ship and take over another ... tie into
// the ship builder, the tiles have to be edge to edge, and the crew walking corridors"). Pure functions over plain data: the
// same code on the server and in the browser. Interior state (who stands where, what they carry) is NOT part of the battle
// tick or its checkpoint (parked brief: "interiors off the checkpoint"), so walking costs the main game nothing.
//
//  - deck(layout, cat, Layout, actor): the tiles this actor can walk on. Only structure tiles placed in the ship builder
//    (corridors, open doors, hatches) wide enough for the actor (a tile's clearance grows with the hull's size). Parts, pipes,
//    bulkheads and closed doors are not walkable.
//  - step rule: you move to a neighbouring tile only if BOTH tiles have a corridor port on the shared edge (edge to edge),
//    the same rule the layout's reach() uses. A corridor that ends in a wall, or a corner facing the wrong way, stops you.
//  - path(deck, from, to): shortest walk along joined tiles, or null.
//  - stations / lockers / exits: what you can use from the tile you stand on (a tile touching that part or tile).
//  - suits change who you are (crew, engineer, heavy suit, mech): wider suits fit fewer corridors. Guns are carried.
//  - bonus(): a held station makes its parts BETTER, never makes them work (decision 4, default taken).
//  - createLeases(): one thing per player (a ship or a station); the owner grants and can take back; boarding another
//    ship and taking its pilot seat is taking over that ship.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.AmannCrew = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const N4 = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] }, EDGES = ['N', 'E', 'S', 'W'], key = (x, y) => x + ',' + y;
  const turn = (edge, r) => EDGES[(EDGES.indexOf(edge) + (((r || 0) % 360) + 360) % 360 / 90) % 4], opposite = e => turn(e, 180);
  // Suits: the catalogue's actors (how wide they are) plus what they do. Guns: carried, used by interior fights later.
  const SUITS = {
    crew: { name: 'Ship fatigues', note: 'fits every corridor' },
    engineer: { name: 'Engineer rig', note: 'tools: stations and repairs work better; a little wider' },
    'heavy-suit': { name: 'Heavy suit', note: 'armoured; only fits wide corridors and cargo hatches (or a big hull)' },
    mech: { name: 'Mech', note: 'very wide: big hulls only' },
  };
  const WEAPONS = {
    sidearm: { name: 'Sidearm', damage: 6, range: 4 },
    rifle: { name: 'Rifle', damage: 14, range: 8 },
    'breach-cutter': { name: 'Breach cutter', damage: 30, range: 1, note: 'cuts through closed doors' },
  };
  const EXIT_TILES = new Set(['eva-hatch', 'cargo-hatch', 'bulkhead-airlock']);
  const DEFAULT_NEEDS = { crew: 0.6, engineer: 0.8, 'heavy-suit': 1.4, mech: 2.5 };
  const needsOf = (cat, actor) => (cat.actor && cat.actor(actor) ? cat.actor(actor).needs : DEFAULT_NEEDS[actor] ?? 0.6);

  function tilesOf(layout, cat) { // every structure tile by cell, with its ports turned to the tile's rotation
    const out = new Map();
    for (const it of layout.items || []) {
      const t = cat.structureTile ? cat.structureTile(it.type) : null; if (!t) continue;
      out.set(key(it.x, it.y), { it, t, ports: (t.ports || []).map(p => ({ ...p, edge: turn(p.edge, it.rotation) })) });
    }
    return out;
  }
  function deck(layout, cat, Layout, actor = 'crew') {
    const need = needsOf(cat, actor), all = tilesOf(layout, cat), cells = new Map();
    for (const [k, v] of all) {
      const t = v.t; if (t.walkable === false || t.gate === 'closed' || v.it.state === 'closed') continue;
      if (cat.lengthAt(t.clear ?? 1, v.it.size ?? layout.size ?? 0) + 1e-9 < need) continue;
      cells.set(k, v);
    }
    // the edge-to-edge rule: a step needs a matching corridor port on both sides of the shared edge
    const joins = (x, y, edge) => { const a = cells.get(key(x, y)), [dx, dy] = N4[edge], b = cells.get(key(x + dx, y + dy)); if (!a || !b) return false;
      return a.ports.some(p => p.edge === edge && b.ports.some(q => q.edge === opposite(edge) && q.system === p.system)); };
    // a hatch only leads outside from the hull's skin: its cell must touch open space (build 42)
    const skin = (x, y) => !Layout || !Layout.exposed || Layout.exposed(layout.grid || {}, x, y);
    return { w: layout.grid.w, h: layout.grid.h, cells, all, actor, need, has: (x, y) => cells.has(key(x, y)), joins, skin };
  }
  function neighbours(d, x, y) { const out = []; for (const e of EDGES) if (d.joins(x, y, e)) out.push([x + N4[e][0], y + N4[e][1], e]); return out; }
  function path(d, from, to) {
    const s = key(...from), t = key(...to); if (!d.cells.has(s) || !d.cells.has(t)) return null; if (s === t) return [];
    const prev = new Map([[s, null]]), q = [from];
    while (q.length) {
      const [x, y] = q.shift();
      for (const [nx, ny] of neighbours(d, x, y)) { const k = key(nx, ny); if (prev.has(k)) continue; prev.set(k, key(x, y));
        if (k === t) { const out = []; for (let c = k; c !== s; c = prev.get(c)) out.push(c.split(',').map(Number)); return out.reverse(); }
        q.push([nx, ny]); }
    }
    return null;
  }
  const touching = (cells, d) => { const own = new Set(cells.map(c => key(...c))), out = [];
    for (const [x, y] of cells) for (const e of EDGES) { const k = key(x + N4[e][0], y + N4[e][1]); if (!own.has(k) && d.cells.has(k) && !out.includes(k)) out.push(k); }
    return out.map(k => k.split(',').map(Number)); };

  const stationOf = (cat, type) => { const t = cat.data.types.find(x => x.id === type); return t && t.station ? t.station : null; };
  function stations(layout, cat, Layout, d) {
    const { info } = Layout.occupancy(layout, cat), out = [];
    for (const it of layout.items || []) {
      const st = stationOf(cat, it.type), ic = info.get(it.uid); if (!st || !ic) continue;
      out.push({ uid: it.uid, type: it.type, name: ic.resolved.name, role: st.role, label: st.label, verb: st.verb, boosts: st.boosts || [], cells: ic.cells, access: touching(ic.cells, d) });
    }
    return out;
  }
  function lockers(layout, cat, d) {
    const out = [];
    for (const v of tilesOf(layout, cat).values()) if (v.t.locker) out.push({ uid: v.it.uid, type: v.it.type, name: v.t.name, suits: v.t.locker.suits || [], weapons: v.t.locker.weapons || [], access: touching([[v.it.x, v.it.y]], d) });
    return out;
  }
  function exits(layout, cat, d) { // hatches and airlocks you can step off the ship from (you stand on them)
    const out = []; for (const [k, v] of d.cells) if (EXIT_TILES.has(v.it.type) || v.t.exit) { const at = k.split(',').map(Number); if (!d.skin || d.skin(...at)) out.push({ uid: v.it.uid, name: v.t.name, at }); }
    return out;
  }
  // everything usable from where you stand
  function around(d, list, x, y) {
    const at = a => a.some(([ax, ay]) => ax === x && ay === y);
    return { stations: list.stations.filter(s => at(s.access)), lockers: list.lockers.filter(l => at(l.access)), exit: list.exits.find(e => e.at[0] === x && e.at[1] === y) || null };
  }
  const survey = (layout, cat, Layout, actor) => { const d = deck(layout, cat, Layout, actor); return { d, stations: stations(layout, cat, Layout, d), lockers: lockers(layout, cat, d), exits: exits(layout, cat, d) }; };

  // ---------------------------------------------------------------- a crew member: suit, gun, where they are
  function createCrewMember(id) { return { id, suit: 'crew', weapon: null, ship: null, at: null, station: null }; }
  // put on a suit from a locker you stand next to. The new suit must still fit the tile you stand on.
  function wearSuit(m, layout, cat, Layout, suit) {
    const s = survey(layout, cat, Layout, m.suit), here = around(s.d, s, ...m.at);
    if (suit !== 'crew' && !here.lockers.some(l => l.suits.includes(suit))) return { ok: false, reason: 'no locker with that suit next to you' };
    const fit = deck(layout, cat, Layout, suit); if (!fit.has(...m.at)) return { ok: false, reason: (SUITS[suit] || {}).name + ' does not fit this corridor' };
    m.suit = suit; return { ok: true };
  }
  function takeWeapon(m, layout, cat, Layout, weapon) {
    const s = survey(layout, cat, Layout, m.suit), here = around(s.d, s, ...m.at);
    if (weapon !== null && !here.lockers.some(l => l.weapons.includes(weapon))) return { ok: false, reason: 'no locker with that gun next to you' };
    m.weapon = weapon; return { ok: true };
  }
  // board a ship through one of its hatches (the first one your suit fits); leave through the hatch you stand on
  function board(m, shipId, layout, cat, Layout) {
    const s = survey(layout, cat, Layout, m.suit); if (!s.exits.length) return { ok: false, reason: s.d.cells.size ? 'this ship has no hatch your suit fits' : 'this ship has no corridors yet: build some in the ship builder' };
    m.ship = shipId; m.at = s.exits[0].at.slice(); m.station = null; return { ok: true };
  }
  function leave(m, layout, cat, Layout, leases) {
    const s = survey(layout, cat, Layout, m.suit), here = around(s.d, s, ...m.at);
    if (!here.exit) return { ok: false, reason: 'walk to a hatch or airlock to leave' };
    if (m.station && leases) leases.release(m.id); m.ship = null; m.at = null; m.station = null; return { ok: true };
  }

  // What the manned stations add, per stat, for every part of the boosted categories (each role counts once).
  function bonus(layout, cat, Layout, manned) {
    const { info } = Layout.occupancy(layout, cat), best = new Map();
    for (const it of layout.items || []) { if (!manned.has(it.uid)) continue; const st = stationOf(cat, it.type); if (!st || !info.get(it.uid)) continue;
      for (const b of st.boosts || []) { const k = b.category + '|' + b.stat; if (!best.has(k) || best.get(k).mul < b.mul) best.set(k, { ...b, from: st.label }); } }
    const ev = Layout.evaluate(layout, cat), lines = [];
    for (const b of best.values()) {
      let base = 0, parts = 0;
      for (const e of Object.values(ev.items)) { if (!e || !e.resolved || e.resolved.category !== b.category) continue; const v = e.stats[b.stat]; if (!Number.isFinite(v) || v === 0) continue; base += v; parts++; }
      if (parts) lines.push({ stat: b.stat, category: b.category, mul: b.mul, from: b.from, parts, base, boosted: base * (1 + b.mul) });
    }
    return lines;
  }

  // ---------------------------------------------------------------- control leases: one thing per player
  // A controllable is a string: 'ship:<id>' or 'station:<shipId>:<uid>'. owners: shipId -> identity.
  function createLeases(owners = {}) {
    const holds = new Map(), byThing = new Map(), grants = new Map();
    const shipOf = thing => thing.split(':')[1], isOwner = (who, thing) => owners[shipOf(thing)] === who;
    function release(who) { const t = holds.get(who); if (t) { holds.delete(who); byThing.delete(t); } return t || null; }
    return {
      setOwner(shipId, who) { owners[shipId] = who; },
      grant(by, thing, who) { if (!isOwner(by, thing)) return { ok: false, reason: 'only the ship\'s owner can grant it' };
        if (!grants.has(thing)) grants.set(thing, new Set()); grants.get(thing).add(who); return { ok: true }; },
      revoke(by, thing, who) { if (!isOwner(by, thing)) return { ok: false, reason: 'only the ship\'s owner can take it back' };
        grants.get(thing)?.delete(who); if (byThing.get(thing) === who) release(who); return { ok: true }; },
      take(who, thing) {
        const holder = byThing.get(thing); if (holder === who) return { ok: true, released: null };
        if (holder !== undefined) return { ok: false, reason: 'someone is already there' };
        if (!isOwner(who, thing) && !grants.get(thing)?.has(who)) return { ok: false, reason: thing.startsWith('ship:') ? 'not your ship' : 'the owner has not given you this station' };
        const released = release(who); holds.set(who, thing); byThing.set(thing, who); return { ok: true, released };
      },
      release,
      held: who => holds.get(who) || null,
      holder: thing => byThing.get(thing) ?? null,
      standingOrders(who) { return Object.entries(owners).filter(([id, o]) => o === who && byThing.get('ship:' + id) === undefined).map(([id]) => id); },
    };
  }
  // Take a station you stand next to. A pilot seat is the ship itself: holding it is flying (taking over) that ship.
  function takeStation(m, st, leases) {
    const thing = st.role === 'pilot' ? 'ship:' + m.ship : 'station:' + m.ship + ':' + st.uid, r = leases.take(m.id, thing);
    if (r.ok) m.station = st.uid; return { ...r, thing };
  }

  return { SUITS, WEAPONS, EXIT_TILES, deck, path, neighbours, stations, lockers, exits, around, survey, bonus, createLeases, stationOf,
    createCrewMember, wearSuit, takeWeapon, board, leave, takeStation };
});
