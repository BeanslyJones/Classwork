'use strict';
// Build 46: crew stations and AI automation reach battle (docs/STATIONS_IN_BATTLE_DESIGN_2026-12-07.md). Layout.operations works out who runs
// each station, Layout.battleFit folds that into the fit, sortie.refreshFit keeps it fresh (staggered, budgeted), the sim reads it.
const test = require('node:test'), assert = require('node:assert/strict');
const C = require('../../shared/components/index.js'), cat = C.loadCatalogue(), L = C.Layout;
const S = require('./sortie.js'), {Sim} = require('../sim'), D = require('./deployment'), M = require('./mining');
const {saveCheckpoint, restoreCheckpoint} = require('./checkpoint');
const I = (uid, type, x, y) => ({uid, type, x, y, rotation: 0, rank: 0, size: 0});
const g = {w: 14, h: 9, front: 'E'}, PLAIN = {speed: 1, fire: 1, armor: 1};
// a station at (0,y) with a sub-AI module, two data cables and a master core wired to it (an automated station)
const auto = (uid, type, y) => [I(uid, type, 0, y), I(uid + 's', 'sub-ai-module', 1, y), I(uid + 'a', 'data-cable', 2, y), I(uid + 'b', 'data-cable', 3, y), I(uid + 'm', 'master-ai-core', 4, y)];
const GUN = 'gunner-station', PILOT = 'pilot-cockpit';
function mkSim(ships, extra = {}) {
  const sim = {sortie: {layouts: {}}, units: {}, shardOwns: () => true, mining: null, tick: 0, ...extra};
  for (const [id, s] of Object.entries(ships)) { sim.sortie.layouts[id] = {grid: g, size: s.size, items: s.items}; sim.units[id] = {id: Number(id), energy: 100}; }
  return sim;
}
const fitOf = (size, items, crew, radiation) => {
  const sim = mkSim({7: {size, items}}); if (crew) sim.sortie.crew = {7: crew}; if (radiation) sim.sortie.radiation = radiation;
  S.refreshFit(sim, true); return sim.units[7].fit;
};

test('tier comes from data thresholds (core-scales defaults.tiers): small < 0.5 <= medium < 1.4 <= large', () => {
  assert.deepEqual([0, 0.118, 0.49].map(S.tierOf), [0, 0, 0]);
  assert.deepEqual([0.73, 0.98].map(S.tierOf), [1, 1]); assert.equal(S.tierOf(1.445), 2, 'the carrier (1.445) is large (build 53)');
  assert.deepEqual([2.2, 3.2].map(S.tierOf), [2, 2]);
  assert.equal(S.tierOf(undefined), 0);
});

test('with no stations, or on small ships, or on medium ships nobody runs, the fit is exactly as before', () => {
  for (const size of [0, 0.118, 0.98, 1.445, 2.2]) assert.deepEqual(fitOf(size, [I('d', 'drive-engine', 4, 4)]), PLAIN, 'no stations ' + size);
  const sim = mkSim({7: {size: 0.118, items: [...auto('g', GUN, 0), ...auto('p', PILOT, 2)]}}); sim.sortie.crew = {7: {g: 'x', p: 'x'}};
  S.refreshFit(sim, true); assert.deepEqual(sim.units[7].fit, L.fit({grid: g, size: 0.118, items: sim.sortie.layouts[7].items}, cat)); assert.equal(sim.sortie.ops?.[7], undefined, 'small ships keep no ops');
  assert.deepEqual(fitOf(0.98, [I('g', GUN, 0, 0), I('p', PILOT, 0, 2)]), L.fit({grid: g, size: 0.98, items: [I('g', GUN, 0, 0), I('p', PILOT, 0, 2)]}, cat), 'medium, nobody there: every module still works');
  const base = {speed: 1.2, fire: 1.1, armor: 0.9}, ops = L.operations({grid: g, size: 0, items: [I('g', GUN, 0, 0)]}, cat, {tier: 1, crew: {}});
  assert.equal(L.battleFit(base, ops, cat), base, 'same object when nothing changes');
});

test('medium gunner: crewed fire x1.15, automated 1 + 0.15 x 0.6; large: the same bonus on top of the role', () => {
  assert.equal(fitOf(0.98, [I('g', GUN, 0, 0)], {g: 'pilot:0'}).fire, 1.15);
  assert.equal(fitOf(0.98, auto('g', GUN, 0)).fire, 1.09);
  assert.equal(fitOf(2.2, [I('g', GUN, 0, 0)], {g: 'pilot:0'}).fire, 1.15);
  const f = fitOf(2.2, auto('g', GUN, 0)); assert.equal(f.fire, Math.round(0.6 * 1.09 * 1000) / 1000);
});

test('an unmanned large gunner never fires and its launchers are refused; a crewed one is at full lock and traverse', () => {
  const none = fitOf(2.2, [I('g', GUN, 0, 0)]); assert.equal(none.fire, 0);
  const crewed = fitOf(2.2, [I('g', GUN, 0, 0)], {g: 'pilot:0'}); assert.equal(crewed.lockCap ?? 1, 1); assert.equal(crewed.traverse ?? 1, 1); assert.equal(crewed.fire, 1.15);
  const half = L.battleFit(PLAIN, {tier: 2, roles: {gunner: {q: 0.5, src: 'ai', uid: 'g', type: GUN}}}, cat, {bridgeLockCap: 0.3, bridgeTurn: 0.4});
  assert.equal(half.lockCap, 0.65); assert.equal(half.traverse, 0.7);
  const run = fit => { // real sim: count gun turns and try a launcher
    const sim = new Sim(1, {}, null, {mode: 'skirmish'}), cap = sim.units.find(u => u.cls === 'capital' && u.team === 0);
    sim.step(); sim.benchmarkNoAutonomy = false; cap.fit = fit; let n = 0; const gun = sim._gunnery;
    sim._gunnery = function (u, ...a) { if (u === cap) n++; return gun.call(this, u, ...a); };
    cap.tier = 0; sim._think(cap); const guns = n;
    const mb = sim.units.find(u => u.cls === 'missileBoat' && u.team === 0); mb.fit = fit; mb.launchCd = 0; sim.command({type: 'launchHold', unit: mb.id, ctl: 0}); sim.step();
    return {guns, launcher: !!mb.ml};
  };
  assert.deepEqual(run(undefined), {guns: 2, launcher: true}); assert.deepEqual(run(none), {guns: 0, launcher: false});
});

test('a large ship: an automated pilot is slower than a crewed one and faster than none; unmanned engineer drains the battery and weakens armour', () => {
  const pilot = items => items, crew = fitOf(2.2, [I('p', PILOT, 0, 0)], {p: 'pilot:0'}).speed;
  const ai = fitOf(2.2, pilot(auto('p', PILOT, 0))).speed, none = fitOf(2.2, [I('p', PILOT, 0, 0)]).speed;
  assert.equal(crew, 1.1); assert.equal(none, 0.5); assert.ok(none < ai && ai < crew, `${none} < ${ai} < ${crew}`);
  const eng = fitOf(2.2, [I('e', 'engineering-station', 0, 0)]); assert.equal(eng.battery, 0); assert.equal(eng.armor, 1.25);
  const ec = fitOf(2.2, [I('e', 'engineering-station', 0, 0)], {e: 'pilot:0'}); assert.equal(ec.battery, 1.1); assert.equal(ec.armor, 1);
  const cmd = fitOf(2.2, [I('c', 'command-station', 0, 0)]); assert.equal(cmd.lockRate, 0);
  assert.equal(fitOf(2.2, [I('c', 'command-station', 0, 0)], {c: 'x'}).lockRate, 1.15);
  const hg = fitOf(2.2, [I('h', 'hangar-control-station', 0, 0)]); assert.equal(hg.hangar, 0);
  assert.equal(fitOf(2.2, [I('h', 'hangar-control-station', 0, 0)], {h: 'x'}).hangar, 1.1);
  assert.equal(fitOf(2.2, [I('s', 'security-station', 0, 0)]).speed, 1, 'security has no battle effect');
  assert.deepEqual(fitOf(2.2, [I('s', 'security-station', 0, 0)]), PLAIN);
});

test('radiation lowers automation quality, and the setting is read as a number (0 when absent)', () => {
  const items = auto('p', PILOT, 0), calm = fitOf(2.2, items).speed, rad = fitOf(2.2, items, null, 3).speed;
  assert.ok(rad < calm, `${rad} < ${calm}`);
  assert.ok(L.operations({grid: g, size: 0, items}, cat, {tier: 2, extra: {ship: {radiation: 3}}}).roles.pilot.q < L.operations({grid: g, size: 0, items}, cat, {tier: 2}).roles.pilot.q);
  assert.equal(Number('uniform-matched-v1') || 0, 0);
  const sim = new Sim(73, {}, null, {mode: 'circular', dropSeats: []}), st = {mode: 'circular', seed: 73, dropSeats: [0, 1], radiation: 'uniform-matched-v1', deployment: {version: 1, rooksPerPilot: 1, unload: 'timed'}, mining: {version: 1}, overrides: {tickRate: 2}};
  sim.enableShard(0, 2, D.initialize(sim, st, 'ops-rad')); M.initialize(sim, st, 'ops-rad'); assert.equal(sim.sortie.radiation, undefined);
});

test('operations recompute when the crew, radiation or damage level change, and only on the ship\'s own turn', () => {
  const sim = mkSim({7: {size: 2.2, items: auto('p', PILOT, 0)}}); sim.units[7].cls = 'capital'; sim.units[7].energy = 678;
  S.refreshFit(sim); const first = sim.units[7].fit, k0 = sim.sortie.opsKeys[7]; assert.ok(first.speed < 1 && first.speed > 0.5);
  sim.sortie.crew = {7: {p: 'x'}}; sim.tick = 1; // (1 + 7) % 16 != 0: not its turn
  S.refreshFit(sim); assert.equal(sim.units[7].fit, first); sim.tick = 9; // (9 + 7) % 16 == 0
  S.refreshFit(sim); assert.equal(sim.units[7].fit.speed, 1.1); assert.notEqual(sim.sortie.opsKeys[7], k0);
  delete sim.sortie.crew; sim.units[7].energy = 678 * 0.3; sim.tick = 25; S.refreshFit(sim);
  assert.ok(sim.sortie.opsKeys[7].endsWith('|2'), sim.sortie.opsKeys[7]); assert.ok(sim.units[7].fit.speed < first.speed, 'damage lowers the automation');
});

test('recomputes are staggered 1 in 16 and automation is budgeted: at most 4 runs per tick, in id order', () => {
  const ships = {}; for (let i = 0; i < 40; i++) ships[i] = {size: i % 2 ? 0.98 : 2.2, items: auto('g', GUN, 0)};
  const sim = mkSim(ships), done = () => Object.entries(sim.sortie.opsKeys).filter(([, k]) => k !== '').map(([id]) => Number(id));
  S.refreshFit(sim); assert.deepEqual(done(), [0, 1, 2, 3], 'first tick: four runs, lowest ids first');
  for (let i = 0; i < 40; i++) assert.ok(sim.units[i].fit, 'every ship has a fit at once');
  let seen = 4;
  for (let t = 1; t < 20; t++) { sim.tick = t; S.refreshFit(sim); const n = done().length; assert.ok(n - seen <= 4, `tick ${t}: ${n - seen} new runs`); seen = n; }
  assert.equal(seen, 40, 'everyone is done within a few turns');
  // staggered: a change shows only on the ship's own turn
  sim.sortie.crew = {5: {g: 'x'}}; sim.tick = 100; const before = sim.units[5].fit; // (100 + 5) % 16 = 9
  S.refreshFit(sim); assert.equal(sim.units[5].fit, before); sim.tick = 107; S.refreshFit(sim); assert.notEqual(sim.units[5].fit, before);
});

function physics(roundId) {
  const settings = {mode: 'circular', seed: 73, dropSeats: [0, 1], radiation: 'uniform-matched-v1', deployment: {version: 1, rooksPerPilot: 3, unload: 'timed'}, mining: {version: 1}, overrides: {tickRate: 2}};
  const sim = new Sim(73, {}, null, {mode: 'circular', dropSeats: []}), owners = D.initialize(sim, settings, roundId);
  sim.enableShard(0, 2, owners); M.initialize(sim, settings, roundId); D.beforeStep(sim); D.afterStep(sim); return sim;
}
const stationUid = (sim, id, role) => S.layoutFor(sim, id).items.find(i => L.stationOfType(cat, i.type)?.role === role).uid;

test('the crewStation command: owner only, docked or extracted only, real stations only; operations survive a checkpoint restore', () => {
  const sim = physics('ops-crew'), carrier = sim.units[0], uid = stationUid(sim, 0, 'pilot');
  S.refreshFit(sim, true); const plain = carrier.fit; assert.equal(S.tierOf(sim.sortie.layouts[0].size), 1);
  assert.deepEqual(sim.sortie.crew, undefined, 'no crew until someone sits down');
  S.command(sim, {type: 'crewStation', unit: 0, uid, on: true, ctl: 0}); assert.equal(sim.sortie.crew, undefined, 'alive in battle: refused');
  carrier.state = 'extracted';
  S.command(sim, {type: 'crewStation', unit: 0, uid, on: true, ctl: 1}); assert.equal(sim.sortie.crew, undefined, 'not the owner');
  S.command(sim, {type: 'crewStation', unit: 0, uid: 'nope', on: true, ctl: 0}); assert.equal(sim.sortie.crew, undefined, 'not a station');
  S.command(sim, {type: 'crewStation', unit: 0, uid: S.layoutFor(sim, 0).items.find(i => !L.stationOfType(cat, i.type)).uid, on: true, ctl: 0}); assert.equal(sim.sortie.crew, undefined, 'a part that is not a station');
  S.command(sim, {type: 'crewStation', unit: 0, uid, on: true, ctl: 0}); assert.deepEqual(sim.sortie.crew, {0: {[uid]: {seat: 'pilot:0', q: 0.7}}}, 'crew value is {seat, q}: everyone starts at skill level 1 (q 0.7)');
  S.refreshFit(sim, true); assert.equal(carrier.fit.speed, Math.round(plain.speed * 1.07 * 1000) / 1000); assert.equal(sim.sortie.ops[0].roles.pilot.src, 'crew');
  const restored = restoreCheckpoint(saveCheckpoint(sim, {roundId: 'ops-crew', tick: sim.tick, shard: 0, count: 2}));
  assert.deepEqual(restored.sortie, sim.sortie); assert.deepEqual(restored.units[0].fit, carrier.fit);
  assert.equal(restored.units[0].fit, restored.sortie.fit[0], 'the unit still shares the stored fit');
  S.refreshFit(restored); assert.deepEqual(restored.units[0].fit, carrier.fit); assert.deepEqual(restored.sortie.opsKeys, sim.sortie.opsKeys);
  S.command(sim, {type: 'crewStation', unit: 0, uid, on: false, ctl: 0}); assert.deepEqual(sim.sortie.crew, {}); S.refreshFit(sim, true); assert.deepEqual(carrier.fit, plain);
});

test('a docked ship cannot be relaunched while its large carrier has nobody in the hangar; a better hangar launches faster', () => {
  const sim = physics('ops-hangar'), carrier = sim.units[0], rook = sim.units[1], state = sim.sortie.carriers[0];
  S.command(sim, {type: 'dockOwn', unit: 1, ctl: 0}); state.bayOpen = true; assert.equal(rook.state, 'aboard');
  carrier.fit = {speed: 1, fire: 1, armor: 1, hangar: 0}; S.command(sim, {type: 'launch', unit: 1, ctl: 0}); assert.deepEqual(state.docked, [1], 'refused');
  carrier.fit = {speed: 1, fire: 1, armor: 1, hangar: 0.5}; S.command(sim, {type: 'launch', unit: 1, ctl: 0}); assert.deepEqual(state.docked, [], 'accepted');
  const gap = hangar => { const s = physics('ops-gap'), c = s.units[0]; c.fit = hangar === undefined ? undefined : {hangar}; const d = s.deployment.carriers[0]; d.queue = [1, 2, 3]; for (const i of d.queue) s.units[i].state = 'aboard'; d.previous = null; d.nextReleaseTick = 0; s.tick = 5; D.beforeStep(s); return s.deployment.carriers[0].nextReleaseTick - s.tick; };
  const slow = gap(0.5), normal = gap(undefined), fast = gap(2), none = gap(0);
  assert.equal(normal, Math.ceil(60 / physics('ops-dt').dt)); assert.ok(slow > normal && fast < normal && none >= slow, `${slow} ${normal} ${fast} ${none}`);
});

test('the sim reads lock rate, battery and hangar build from the fit', () => {
  const sim = new Sim(1, {}, null, {mode: 'skirmish'}), cap = sim.units.find(u => u.cls === 'capital' && u.team === 0); cap.dropNoRecharge = false;
  const cls = require('../sim').CLASSES.capital; cap.battery = 0; sim._battery(cap, cls, 1); const normal = cap.battery;
  cap.battery = 0; cap.fit = {battery: 0}; sim._battery(cap, cls, 1); assert.equal(cap.battery, 0); assert.ok(normal > 0);
  cap.battery = 0; cap.fit = {battery: 0.5}; sim._battery(cap, cls, 1); assert.equal(cap.battery, normal / 2);
});

test('performance: 1,000 ships, the average refresh costs under 0.5 ms per tick once warmed up', () => {
  const ships = {};
  for (let i = 0; i < 1000; i++) ships[i] = i % 3 === 0 ? {size: 0, items: [I('r', 'reactor', 6, 4)]} : i % 3 === 1 ? {size: 0.98, items: [...auto('g', GUN, 0), ...auto('p', PILOT, 2)]} : {size: 2.2, items: [...auto('g', GUN, 0), ...auto('p', PILOT, 2), I('h', 'hangar-control-station', 0, 4)]};
  const sim = mkSim(ships); for (const u of Object.values(sim.units)) { u.cls = 'capital'; u.energy = 678; }
  for (let i = 0; i < 1000; i += 7) (sim.sortie.crew || (sim.sortie.crew = {}))[i] = {g: 'x'};
  let t = 0; const step = () => { sim.tick = t++; S.refreshFit(sim); };
  for (let i = 0; i < 600; i++) step(); // warm-up: every ship has its operations (4 runs a tick)
  assert.ok(Object.values(sim.sortie.opsKeys).every(k => k !== ''), 'warmed up');
  const N = 320, t0 = process.hrtime.bigint();
  for (let i = 0; i < N; i++) { sim.units[1 + 3 * (i % 300)].energy = 678 * (0.4 + 0.6 * ((i * 7) % 10) / 10); step(); } // a few ships change damage level each tick
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / N; console.log(`ops refresh: ${ms.toFixed(3)} ms per tick, 1000 ships`);
  assert.ok(ms < 0.5, `${ms} ms per tick`);
});
