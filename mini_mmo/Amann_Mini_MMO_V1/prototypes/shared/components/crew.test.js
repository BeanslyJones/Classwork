'use strict';
// Walking aboard on builder corridors (edge to edge), stations, suits and guns, boarding, and control leases (crew.js).
const test = require('node:test'), assert = require('node:assert/strict');
const F = require('./index.js'), cat = F.loadCatalogue(), Layout = F.Layout, Crew = require('./crew.js');
const T = (uid, type, x, y, rotation = 0) => ({ uid, type, x, y, rotation, rank: 0, size: 0 });
// y = 3 is the corridor: hatch at x 0, straights to x 7, an end cap at x 8. Stations and lockers touch it from above and below.
function ship(extra = [], drop = [], size = 0) {
  const items = [T('h', 'eva-hatch', 0, 3), ...[1, 2, 3, 4, 5, 6, 7].map(x => T('c' + x, 'corridor-straight', x, 3)), T('end', 'corridor-end', 8, 3),
    T('gun', 'gunner-station', 5, 2), T('cp', 'pilot-cockpit', 8, 2), T('suits', 'suit-locker', 3, 4), T('arms', 'armory-locker', 4, 4),
    T('w1', 'rail-cannon', 9, 0), T('w2', 'mass-driver', 9, 4), ...extra].filter(i => !drop.includes(i.uid));
  return { grid: { w: 10, h: 6, front: 'E' }, size, items: items.map(i => ({ ...i, size })) };
}

test('crew walk only on corridor tiles from the builder: open hull and parts are not floor', () => {
  const d = Crew.deck(ship(), cat, Layout);
  assert.ok(d.has(1, 3) && d.has(0, 3) && d.has(8, 3), 'corridors and the hatch'); assert.ok(!d.has(1, 1) && !d.has(5, 2) && !d.has(3, 4), 'open hull, a station, a locker');
  const p = Crew.path(d, [0, 3], [8, 3]); assert.equal(p.length, 8); for (const [x, y] of p) assert.ok(d.has(x, y));
});

test('tiles must join edge to edge: a gap or a corner turned the wrong way stops you', () => {
  assert.equal(Crew.path(Crew.deck(ship([], ['c6']), cat, Layout), [0, 3], [8, 3]), null, 'gap');
  const wrong = Crew.deck(ship([T('x6', 'corridor-elbow', 6, 3, 180)], ['c6']), cat, Layout); // an elbow with S and E ports: no W port facing x 5
  assert.equal(Crew.path(wrong, [0, 3], [8, 3]), null, 'corner faces away');
  const across = Crew.deck(ship([T('x6', 'corridor-straight', 6, 3, 90)], ['c6']), cat, Layout); // turned N-S: no E-W ports
  assert.equal(Crew.path(across, [0, 3], [8, 3]), null, 'a straight turned across the corridor');
  const tee = Crew.deck(ship([T('x6', 'corridor-tee', 6, 3, 0), T('up', 'corridor-end', 6, 2, 270)], ['c6']), cat, Layout); // tee W N E + a cap above, its port turned to face down
  assert.ok(Crew.path(tee, [0, 3], [6, 2]), 'a tee lets you turn into the side branch');
});

test('from a corridor tile you can use the station, locker or hatch you touch', () => {
  const s = Crew.survey(ship(), cat, Layout, 'crew');
  assert.equal(Crew.around(s.d, s, 5, 3).stations[0].role, 'gunner');
  assert.deepEqual(Crew.around(s.d, s, 3, 3).lockers[0].suits, ['crew', 'engineer', 'heavy-suit']);
  assert.ok(Crew.around(s.d, s, 4, 3).lockers[0].weapons.includes('rifle'));
  assert.ok(Crew.around(s.d, s, 0, 3).exit, 'the hatch'); assert.equal(Crew.around(s.d, s, 2, 3).stations.length, 0);
});

test('suits change where you fit: a heavy suit needs wide corridors (or a big hull); guns are carried', () => {
  const L = ship(), m = Crew.createCrewMember('kurt');
  assert.equal(Crew.board(m, 1, L, cat, Layout).ok, true); assert.deepEqual(m.at, [0, 3]);
  m.at = [2, 3]; assert.equal(Crew.wearSuit(m, L, cat, Layout, 'engineer').ok, false, 'no locker here');
  m.at = [3, 3]; assert.equal(Crew.wearSuit(m, L, cat, Layout, 'engineer').ok, true); assert.equal(m.suit, 'engineer');
  assert.equal(Crew.wearSuit(m, L, cat, Layout, 'heavy-suit').ok, false, 'a heavy suit does not fit a normal corridor on a small hull');
  m.at = [4, 3]; assert.equal(Crew.takeWeapon(m, L, cat, Layout, 'rifle').ok, true); assert.equal(m.weapon, 'rifle');
  const wide = ship([T('x3', 'corridor-wide-straight', 3, 3)], ['c3']), h = Crew.createCrewMember('h'); h.ship = 1; h.at = [3, 3];
  assert.equal(Crew.wearSuit(h, wide, cat, Layout, 'heavy-suit').ok, true, 'fits on the wide tile');
  assert.equal(Crew.path(Crew.deck(wide, cat, Layout, 'heavy-suit'), [3, 3], [4, 3]), null, 'but cannot squeeze into the normal corridor next to it');
  const big = ship([], [], 0.98); assert.ok(Crew.deck(big, cat, Layout, 'heavy-suit').has(4, 3), 'on a big hull the same corridor is wide enough');
});

test('leave one ship and take over another: off at a hatch, on at the other ship\'s hatch, take its pilot seat', () => {
  const A = ship(), B = ship(), leases = Crew.createLeases({ 1: 'kurt', 2: 'kurt', 3: 'sam' }), m = Crew.createCrewMember('kurt');
  Crew.board(m, 1, A, cat, Layout); m.at = [7, 3];
  const sA = Crew.survey(A, cat, Layout, m.suit); assert.equal(Crew.takeStation(m, Crew.around(sA.d, sA, 8, 3).stations[0], leases).thing, 'ship:1', 'the pilot seat is the ship');
  m.at = [3, 3]; assert.equal(Crew.leave(m, A, cat, Layout, leases).ok, false, 'not at a hatch');
  m.at = [0, 3]; assert.equal(Crew.leave(m, A, cat, Layout, leases).ok, true); assert.equal(leases.held('kurt'), null, 'let go of ship 1: standing orders');
  assert.equal(Crew.board(m, 2, B, cat, Layout).ok, true); m.at = [7, 3];
  const sB = Crew.survey(B, cat, Layout, m.suit), r = Crew.takeStation(m, Crew.around(sB.d, sB, 8, 3).stations[0], leases);
  assert.equal(r.ok, true); assert.equal(leases.held('kurt'), 'ship:2', 'now flying ship 2'); assert.deepEqual(leases.standingOrders('kurt'), ['1']);
  const other = Crew.createCrewMember('kurt'); Crew.board(other, 3, ship(), cat, Layout); other.at = [7, 3];
  const s3 = Crew.survey(ship(), cat, Layout, 'crew'); assert.equal(Crew.takeStation(other, Crew.around(s3.d, s3, 8, 3).stations[0], leases).ok, false, 'sam\'s ship: not without a grant');
  const none = { grid: { w: 6, h: 4 }, size: 0, items: [] }; assert.match(Crew.board(Crew.createCrewMember('x'), 9, none, cat, Layout).reason, /no corridors/);
});

test('a station makes parts better, never makes them work; one role counts once', () => {
  const L = ship(); assert.deepEqual(Crew.bonus(L, cat, Layout, new Set()), []);
  const fr = Crew.bonus(L, cat, Layout, new Set(['gun'])).find(l => l.stat === 'fireRate');
  assert.ok(fr && fr.parts === 2 && Math.abs(fr.boosted - fr.base * 1.15) < 1e-9);
  const two = ship([T('gun2', 'gunner-station', 6, 2)]);
  assert.equal(Crew.bonus(two, cat, Layout, new Set(['gun', 'gun2'])).find(l => l.stat === 'fireRate').boosted, Crew.bonus(two, cat, Layout, new Set(['gun'])).find(l => l.stat === 'fireRate').boosted);
});

test('one thing per player: the owner grants and can take back', () => {
  const L = Crew.createLeases({ 1: 'kurt', 2: 'sam' }), gun = 'station:1:gun';
  assert.equal(L.take('sam', gun).ok, false); assert.equal(L.grant('sam', gun, 'sam').ok, false);
  assert.equal(L.grant('kurt', gun, 'sam').ok, true); assert.equal(L.take('sam', gun).ok, true); assert.deepEqual(L.standingOrders('sam'), ['2']);
  assert.equal(L.revoke('kurt', gun, 'sam').ok, true); assert.equal(L.held('sam'), null);
});

test('tiles sit on the ship builder grid and respect real shapes: the hull outline and each part\'s footprint (an L stays an L)', () => {
  const g = cat.hullGrid('battleship'), err = items => Layout.occupancy({ grid: g, size: 0, items }, cat).issues.filter(i => i.level === 'error');
  let inside = null, outside = null;
  for (let y = 0; y < g.h && !(inside && outside); y++) for (let x = 0; x < g.w; x++) { const bad = err([T('t', 'corridor-straight', x, y)]).length > 0; if (bad && !outside) outside = [x, y]; if (!bad && !inside) inside = [x, y]; }
  assert.ok(outside, 'a cell outside the hull outline refuses a tile'); assert.ok(inside, 'a cell inside takes one');
  // the side pod is an L ([0,0],[0,1],[1,1]): its empty corner [1,0] is free floor, its filled cells are not
  let at = null;
  for (let y = 1; y < g.h - 2 && !at; y++) for (let x = 1; x < g.w - 2 && !at; x++) if (!err([T('p', 'side-pod', x, y)]).length && !err([T('t', 'corridor-straight', x + 1, y)]).length) at = [x, y];
  assert.ok(at, 'found room for the pod');
  const [px, py] = at, pod = T('p', 'side-pod', px, py);
  assert.equal(err([pod, T('t', 'corridor-straight', px + 1, py)]).length, 0, 'a corridor fits in the L\'s empty corner');
  assert.ok(err([pod, T('t', 'corridor-straight', px, py)]).length > 0, 'but not on the pod itself');
  assert.ok(err([pod, T('t', 'corridor-straight', px + 1, py + 1)]).length > 0, 'nor on the foot of the L');
  assert.ok(Crew.deck({ grid: g, size: 0, items: [pod, T('t', 'eva-hatch', px + 1, py)] }, cat, Layout).has(px + 1, py), 'and the corner is walkable');
});

test('a hatch leads outside only from the hull skin: buried inside the hull it is just floor (build 42)', () => {
  const g = cat.hullGrid('capital'), sz = cat.hull('capital').size.class, I = (uid, type, x, y) => ({ uid, type, x, y, rotation: 0, rank: 0, size: sz });
  assert.ok(Layout.exposed(g, 1, 5) && !Layout.exposed(g, 3, 5), 'the capital hull: x 1 is skin, x 3 is inside');
  const on = { grid: g, size: sz, items: [I('h', 'eva-hatch', 1, 5), I('c', 'corridor-straight', 2, 5)] };
  const buried = { grid: g, size: sz, items: [I('c', 'corridor-straight', 2, 5), I('h', 'eva-hatch', 3, 5)] };
  assert.equal(Crew.survey(on, cat, Layout, 'crew').exits.length, 1);
  assert.equal(Crew.survey(buried, cat, Layout, 'crew').exits.length, 0);
  assert.match(Crew.board(Crew.createCrewMember('x'), 1, buried, cat, Layout).reason, /hatch|exit|corridor/i);
});
