'use strict';
// Build 73 [OURS - gap-fill]: the id-keyed ship store (ship-store.js) and the Sim paths that use it.
const test = require('node:test'), assert = require('node:assert/strict');
const { ShipStore, shipOf } = require('./ship-store.js');
const { Sim } = require('./sim.js');

test('add hands out ids in order and keeps an id a ship already has; duplicates are refused', () => {
  const s = new ShipStore();
  const a = s.add({ name: 'a' }), b = s.add({ name: 'b' }), c = s.add({ id: 7, name: 'c' }), d = s.add({ name: 'd' });
  assert.deepEqual([a.id, b.id, c.id, d.id], [0, 1, 7, 8]);
  assert.equal(s.size, 4); assert.equal(s.nextId, 9);
  assert.deepEqual(s.ids(), [0, 1, 7, 8]);
  assert.equal(s.get(7), c); assert.ok(s.has(1)); assert.ok(!s.has(2)); assert.equal(s.get(2), undefined);
  assert.equal(s.get('7'), c, 'an id as object-key text works, like units[id] did'); assert.equal(s.get('07'), undefined); assert.ok(s.has('1'));
  assert.throws(() => s.add({ id: 1 }), /already taken/);
  assert.throws(() => s.add({ id: -1 }), /whole number/);
  assert.throws(() => s.add({ id: 1.5 }), /whole number/);
});

test('remove never shifts another id and an id is never handed out again', () => {
  const s = new ShipStore();
  for (let i = 0; i < 5; i++) s.add({ k: i });
  assert.ok(s.dense());
  const gone = s.remove(2);
  assert.equal(gone.k, 2); assert.equal(s.remove(2), undefined, 'removing twice is a no-op');
  assert.ok(!s.dense());
  assert.deepEqual(s.ids(), [0, 1, 3, 4]);
  for (const id of [0, 1, 3, 4]) assert.equal(s.get(id).k, id, 'id ' + id + ' still names the same ship');
  assert.equal(s.add({ k: 'new' }).id, 5, 'the next id is past the old top, not the freed 2');
  s.remove(5); assert.equal(s.add({}).id, 6);
  assert.deepEqual(s.toArray().map(x => x.id), [0, 1, 3, 4, 6]);
});

test('iteration is insertion order; toArray copies, view is live; replace keeps the place', () => {
  const s = new ShipStore();
  s.add({ id: 3 }); s.add({ id: 1 }); s.add({ id: 2 });
  assert.deepEqual([...s].map(x => x.id), [3, 1, 2]);
  assert.deepEqual([...s.values()].map(x => x.id), [3, 1, 2]);
  const copy = s.toArray(), live = s.view();
  s.add({ id: 9 });
  assert.equal(copy.length, 3); assert.equal(live.length, 4);
  const fresh = { tag: 'new' };
  s.replace(1, fresh);
  assert.equal(fresh.id, 1); assert.equal(s.get(1), fresh); assert.deepEqual(s.ids(), [3, 1, 2, 9]);
  assert.throws(() => s.replace(5, {}), /no ship 5/);
  s.reset([{ id: 4 }, { id: 0 }]);
  assert.deepEqual(s.ids(), [4, 0]); assert.equal(s.nextId, 5);
});

test('moveSlot records the owning slot, checks the from-slot and keeps a per-slot index', () => {
  const s = new ShipStore();
  s.add({}); s.add({}, 12); s.add({ slot: 12 });
  assert.equal(s.slotOf(0), null); assert.equal(s.slotOf(1), 12);
  assert.deepEqual(s.idsInSlot(12), [1, 2]);
  assert.ok(s.moveSlot(0, null, 40));
  assert.ok(s.moveSlot(1, 12, 40));
  assert.deepEqual(s.idsInSlot(12), [2]); assert.deepEqual(s.idsInSlot(40), [0, 1]);
  assert.throws(() => s.moveSlot(2, 7, 40), /is in slot 12, not 7/);
  assert.throws(() => s.moveSlot(9, null, 1), /no ship 9/);
  assert.throws(() => s.moveSlot(2, 12, -3), /slot must be/);
  s.remove(1); assert.deepEqual(s.idsInSlot(40), [0]);
  assert.equal(s.get(0).slot, 40, 'the slot is kept on the ship, so it is saved with it');
});

test('shipOf reads a Sim through its store and a plain test double through units', () => {
  const sim = new Sim(4242, { hazardCount: 0 }, null, { mode: 'skirmish' });
  assert.equal(shipOf(sim, 3), sim.units[3]);
  assert.equal(shipOf({ units: { 7: { id: 7 } } }, 7).id, 7);
});

test('Sim: units is the store view, ids equal positions until a removal, removeShip lets go of every reference', () => {
  const sim = new Sim(4242, { hazardCount: 4 }, null, { mode: 'skirmish' });
  sim.benchmarkNoAutonomy = false; sim.human = [true, false];
  assert.ok(sim.units.every((u, i) => u.id === i && sim.ship(i) === u));
  assert.ok(!Object.keys(sim).includes('ships'), 'the store is not a saved property');
  for (let i = 0; i < 60; i++) sim.step();
  const victim = sim.units.find(u => u.team === 1);
  for (const u of sim.units) for (const g of u.guns) if (u.team === 0) { g.targetId = victim.id; g.entered[victim.id] = 1; }
  sim.command({ type: 'grab', team: 0, ctl: 0, unit: 0 }); sim.step();
  const before = sim.units.map(u => [u.id, u.cls, u.team]);
  sim.removeShip(victim.id);
  assert.equal(sim.ship(victim.id), undefined);
  assert.ok(sim.units.every(u => u.guns.every(g => g.targetId !== victim.id && g.entered[victim.id] === undefined)));
  for (const [id, cls, team] of before) if (id !== victim.id) assert.deepEqual([sim.ship(id).cls, sim.ship(id).team], [cls, team]);
  sim.removeShip(0);
  assert.equal(sim.held[0], -1, 'a seat holding a removed ship lets go');
  const added = sim._spawn('fighter', 0, 0, 0, 0);
  assert.equal(added.id, before.length);
  for (let i = 0; i < 120; i++) sim.step();
  assert.ok(sim.units.every(u => sim.ship(u.id) === u));
});

test('a world with a removal and an addition runs the same every time (determinism)', () => {
  const run = () => {
    const sim = new Sim(7, { hazardCount: 4 }, null, { mode: 'carrier' });
    sim.benchmarkNoAutonomy = false;
    const hashes = [];
    for (let i = 0; i < 240; i++) {
      if (i === 80) sim.removeShip(2);
      if (i === 120) sim._spawn('heavy', 1, 100, 50, 0);
      sim.step();
      if (i % 40 === 39) hashes.push(sim.stateHash());
    }
    return hashes.join(',') + '|' + sim.units.map(u => u.id).join(',');
  };
  const a = run(), b = run();
  assert.equal(a, b);
  assert.ok(!a.split('|')[1].split(',').includes('2'));
});

test('screens follow a server through a removal: full snapshots carry ids and the client drops the removed ship', () => {
  const server = new Sim(4242, { hazardCount: 0 }, null, { mode: 'skirmish' });
  for (let i = 0; i < 20; i++) server.step();
  assert.equal(server.snapshot([]).ids, undefined, 'no ids while ids are positions (unchanged wire format)');
  const client = new Sim(1, { hazardCount: 0 }, [], { mode: 'skirmish' });
  client.applySnapshot(server.snapshotDelta([], true));
  server.removeShip(5); server.step();
  const snap = server.snapshotDelta([]);
  assert.ok(snap.full && snap.roster, 'a removal forces a full update with the roster');
  client.applySnapshot(snap);
  assert.deepEqual(client.units.map(u => u.id), server.units.map(u => u.id));
  assert.ok(client.units.every(u => !u.hidden));
  server._spawn('fighter', 0, 10, 10, 0); server.step();
  client.applySnapshot(server.snapshotDelta([]));
  assert.deepEqual(client.units.map(u => u.id), server.units.map(u => u.id));
});
