'use strict';
// Build 53: server station claims, crew skills and the access policy (docs/STATIONS_IN_BATTLE_DESIGN_2026-12-07.md). Stations are claimed through
// sim.sortie (crew, crewPolicy, crewGrants, holds, skills, opsDirty: plain data, checkpointed); skills are earned by use; Layout.operations reads q.
const test = require('node:test'), assert = require('node:assert/strict');
const C = require('../../shared/components/index.js'), cat = C.loadCatalogue(), L = C.Layout;
const S = require('./sortie.js'), {Sim} = require('../sim'), D = require('./deployment'), M = require('./mining'), I = require('./intake');
const {saveCheckpoint, restoreCheckpoint} = require('./checkpoint'), P = require('./protocol');
const it = (uid, type, x, y) => ({uid, type, x, y, rotation: 0, rank: 0, size: 0});
const g = {w: 14, h: 9, front: 'E'}, GUN = 'gunner-station', PILOT = 'pilot-cockpit';
const auto = (uid, type, y) => [it(uid, type, 0, y), it(uid + 's', 'sub-ai-module', 1, y), it(uid + 'a', 'data-cable', 2, y), it(uid + 'b', 'data-cable', 3, y), it(uid + 'm', 'master-ai-core', 4, y)];
// ships: {id: {size, items, owner?, team?, state?}}; seats: ctl 0 and 2 are team 0 (id 7's owner is 0), ctl 1 and 3 are team 1
function mk(ships) {
  const sim = {sortie: {version: 1, carriers: {}, orders: [], layouts: {}, crewPolicy: {}, crewGrants: {}, holds: {}, skills: {}, opsDirty: {}}, units: {}, shardOwns: () => true, mining: null, tick: 1,
    deployment: {ships: []}};
  for (const [id, s] of Object.entries(ships)) {
    sim.sortie.layouts[id] = {grid: g, size: s.size, items: s.items};
    sim.units[id] = {id: Number(id), energy: 100, owner: s.owner ?? 0, team: s.team ?? 0, state: s.state ?? 'alive'};
  }
  return sim;
}
const three = () => mk({7: {size: 2.2, items: [it('g', GUN, 0, 0), it('p', PILOT, 0, 2), it('e', 'engineering-station', 0, 4)]}});
const cmd = (sim, type, ctl, o = {}) => S.command(sim, {type, unit: 7, ctl, team: ctl & 1, ...o});
const crew = (sim, id = 7) => Object.fromEntries(Object.entries(sim.sortie.crew?.[id] || {}).map(([k, v]) => [k, v.seat]));
const valid = sim => S.validate(sim);

test('tiers: the carrier (1.445) is large, the dropship (0.98) and hauler (0.73) are medium, small below 0.5', () => {
  assert.deepEqual([0.118, 0.49, 0.5, 0.73, 0.98, 1.399, 1.4, 1.445, 2.2].map(S.tierOf), [0, 0, 1, 1, 1, 1, 2, 2, 2]);
  assert.deepEqual(cat.data.defaults.tiers, {medium: 0.5, large: 1.4}, 'the thresholds are data');
  assert.equal(cat.data.defaults.skills.start, 1);
});

test('policy grant (default): only a seat granted that station can take; the owner always can; an enemy never can', () => {
  const sim = three();
  assert.equal(sim.sortie.crewPolicy[7], undefined, 'default is grant');
  cmd(sim, 'crewTake', 2, {uid: 'g'}); assert.deepEqual(crew(sim), {}, 'a teammate without a grant');
  cmd(sim, 'crewGrant', 2, {seat: 2, uid: 'g', on: true}); assert.deepEqual(crew(sim), {}, 'only the owner can grant');
  cmd(sim, 'crewGrant', 0, {seat: 2, uid: 'g', on: true}); assert.deepEqual(sim.sortie.crewGrants, {7: {'pilot:2': ['g']}});
  cmd(sim, 'crewTake', 2, {uid: 'p'}); assert.deepEqual(crew(sim), {}, 'granted that station only');
  cmd(sim, 'crewTake', 2, {uid: 'g'}); assert.deepEqual(crew(sim), {g: 'pilot:2'});
  cmd(sim, 'crewTake', 0, {uid: 'p'}); assert.deepEqual(crew(sim), {g: 'pilot:2', p: 'pilot:0'}, 'the owner always may');
  cmd(sim, 'crewGrant', 1, {seat: 1, on: true}); cmd(sim, 'crewTake', 1, {uid: 'e'}); assert.deepEqual(crew(sim), {g: 'pilot:2', p: 'pilot:0'}, 'the enemy cannot grant itself, or take');
  cmd(sim, 'crewGrant', 0, {seat: 1, on: true}); cmd(sim, 'crewTake', 1, {uid: 'e'}); assert.equal(crew(sim).e, undefined, 'even when granted: not on the same team');
  cmd(sim, 'crewGrant', 0, {seat: 2, uid: 'g', on: false}); assert.deepEqual(crew(sim), {p: 'pilot:0'}, 'taking a grant back removes the seat from the station');
  cmd(sim, 'crewTake', 0, {uid: 'g', unit: 99}); assert.deepEqual(crew(sim), {p: 'pilot:0'}, 'no such ship');
  valid(sim);
});

test('policy team: any teammate can take a free station, an enemy cannot; only the owner changes the policy', () => {
  const sim = three();
  cmd(sim, 'crewPolicy', 2, {mode: 'team'}); assert.equal(sim.sortie.crewPolicy[7], undefined, 'not the owner');
  cmd(sim, 'crewPolicy', 0, {mode: 'nonsense'}); assert.equal(sim.sortie.crewPolicy[7], undefined, 'unknown mode');
  cmd(sim, 'crewPolicy', 0, {mode: 'team'}); assert.equal(sim.sortie.crewPolicy[7], 'team');
  cmd(sim, 'crewTake', 2, {uid: 'g'}); assert.deepEqual(crew(sim), {g: 'pilot:2'});
  cmd(sim, 'crewTake', 1, {uid: 'p'}); cmd(sim, 'crewTake', 3, {uid: 'e'}); assert.deepEqual(crew(sim), {g: 'pilot:2'}, 'enemies refused');
  cmd(sim, 'crewPolicy', 0, {mode: 'grant'}); assert.deepEqual(crew(sim), {}, 'tightening the policy sends seats that may no longer take home');
  sim.sortie.holds = {}; valid(sim);
});

test('policy invite: only invited seats take, then any free station; un-inviting removes them', () => {
  const sim = three(); cmd(sim, 'crewPolicy', 0, {mode: 'invite'});
  cmd(sim, 'crewTake', 2, {uid: 'g'}); assert.deepEqual(crew(sim), {}, 'not invited');
  cmd(sim, 'crewGrant', 0, {seat: 2, on: true}); assert.deepEqual(sim.sortie.crewGrants, {7: {'pilot:2': true}});
  cmd(sim, 'crewTake', 2, {uid: 'p'}); assert.deepEqual(crew(sim), {p: 'pilot:2'});
  cmd(sim, 'crewTake', 2, {uid: 'e'}); assert.deepEqual(crew(sim), {e: 'pilot:2'}, 'any free station (and the first is let go)');
  cmd(sim, 'crewGrant', 0, {seat: 2, uid: 'g', on: true}); cmd(sim, 'crewGrant', 0, {seat: 'pilot:3', uid: 'g', on: true}); cmd(sim, 'crewTake', 3, {uid: 'g'});
  assert.deepEqual(crew(sim), {e: 'pilot:2'}, 'a single-station grant is not an invitation');
  cmd(sim, 'crewGrant', 0, {seat: 2, on: false}); assert.deepEqual(crew(sim), {}, 'uninvited: leaves the station');
  assert.equal(sim.sortie.holds['pilot:2'], undefined); valid(sim);
});

test('one hold per seat: taking a second station releases the first; two seats cannot share a station; crewLeave frees', () => {
  const sim = three(); cmd(sim, 'crewPolicy', 0, {mode: 'team'});
  cmd(sim, 'crewTake', 2, {uid: 'g'}); cmd(sim, 'crewTake', 2, {uid: 'p'});
  assert.deepEqual(crew(sim), {p: 'pilot:2'}); assert.deepEqual(sim.sortie.holds, {'pilot:2': '7:p'});
  cmd(sim, 'crewTake', 0, {uid: 'p'}); assert.deepEqual(crew(sim), {p: 'pilot:2'}, 'taken: the owner cannot take it from them');
  assert.deepEqual(sim.sortie.holds, {'pilot:2': '7:p'});
  cmd(sim, 'crewTake', 2, {uid: 'p'}); assert.deepEqual(crew(sim), {p: 'pilot:2'}, 'taking the same one again is harmless');
  cmd(sim, 'crewTake', 0, {uid: 'g'}); assert.deepEqual(sim.sortie.holds, {'pilot:2': '7:p', 'pilot:0': '7:g'});
  cmd(sim, 'crewLeave', 2); assert.deepEqual(crew(sim), {g: 'pilot:0'}); assert.deepEqual(sim.sortie.holds, {'pilot:0': '7:g'});
  cmd(sim, 'crewLeave', 2); cmd(sim, 'crewLeave', 1); assert.deepEqual(crew(sim), {g: 'pilot:0'}, 'leaving with nothing held, or another seat leaving, changes nothing');
  cmd(sim, 'crewLeave', 0, {unit: 5}); assert.deepEqual(crew(sim), {g: 'pilot:0'}, 'leave names the ship the seat holds');
  // the legacy owner command still works, through the same rules
  sim.units[7].state = 'extracted'; cmd(sim, 'crewStation', 0, {uid: 'e', on: true}); assert.deepEqual(crew(sim), {e: 'pilot:0'}); assert.deepEqual(sim.sortie.holds, {'pilot:0': '7:e'});
  cmd(sim, 'crewStation', 0, {uid: 'e', on: false}); assert.deepEqual(crew(sim), {}); assert.deepEqual(sim.sortie.holds, {}); valid(sim);
  sim.units[7].state = 'dead'; cmd(sim, 'crewTake', 0, {uid: 'g'}); assert.deepEqual(crew(sim), {}, 'a dead ship cannot be crewed');
});

test('a damaged station cannot be taken, and a part that is not a station cannot be either', () => {
  const sim = mk({7: {size: 2.2, items: [it('g', GUN, 0, 0), {...it('p', PILOT, 0, 2), damage: 3}, it('r', 'reactor', 6, 4)]}});
  cmd(sim, 'crewTake', 0, {uid: 'p'}); assert.deepEqual(crew(sim), {}, 'damaged');
  cmd(sim, 'crewTake', 0, {uid: 'r'}); cmd(sim, 'crewTake', 0, {uid: 'zzz'}); assert.deepEqual(crew(sim), {}, 'not stations');
  cmd(sim, 'crewTake', 0, {uid: 'g'}); assert.deepEqual(crew(sim), {g: 'pilot:0'});
  sim.sortie.layouts[7].items[1].damage = 0; cmd(sim, 'crewTake', 0, {uid: 'p'}); assert.deepEqual(crew(sim), {p: 'pilot:0'}, 'repaired');
});

test('disconnect: crewRelease frees the seat; a wired sub-AI takes over (src ai), without one the station is free for another seat', () => {
  const sim = mk({7: {size: 2.2, items: auto('g', GUN, 0)}, 8: {size: 2.2, items: [it('g', GUN, 0, 0)]}});
  const take = (unit, ctl) => S.command(sim, {type: 'crewTake', unit, uid: 'g', ctl, team: ctl & 1});
  for (const id of [7, 8]) S.command(sim, {type: 'crewPolicy', unit: id, mode: 'team', ctl: 0});
  take(7, 2); take(8, 4); S.refreshFit(sim, true);
  assert.equal(sim.sortie.ops[7].roles.gunner.src, 'crew'); assert.equal(sim.sortie.ops[8].roles.gunner.src, 'crew');
  assert.deepEqual(sim.sortie.holds, {'pilot:2': '7:g', 'pilot:4': '8:g'});
  S.command(sim, {type: 'crewRelease', seat: 2, ctl: 2, team: 0}); S.command(sim, {type: 'crewRelease', seat: 4, ctl: 4, team: 0});
  assert.deepEqual(sim.sortie.holds, {}); assert.equal(sim.sortie.crew?.[7], undefined); assert.equal(sim.sortie.crew?.[8], undefined);
  S.refreshFit(sim, true);
  assert.equal(sim.sortie.ops[7].roles.gunner.src, 'ai', 'wired sub-AI runs the station'); assert.ok(sim.units[7].fit.fire > 0);
  assert.equal(sim.sortie.ops[8].roles.gunner.src, 'none', 'no AI: nobody runs it'); assert.equal(sim.units[8].fit.fire, 0);
  take(8, 6); assert.deepEqual(sim.sortie.holds, {'pilot:6': '8:g'}, 'another seat takes the free station');
  S.command(sim, {type: 'crewRelease', seat: 2, ctl: 6, team: 0}); assert.deepEqual(sim.sortie.holds, {}, 'a seat can only release itself, whatever the message says');
  valid(sim);
});

test('ship death clears the crew and holds; a lost unit too', () => {
  const sim = mk({7: {size: 2.2, items: [it('g', GUN, 0, 0), it('p', PILOT, 0, 2)]}, 8: {size: 2.2, items: [it('g', GUN, 0, 0)]}});
  sim.sortie.crewPolicy = {7: 'team', 8: 'team'}; sim.tick = 3;
  S.command(sim, {type: 'crewTake', unit: 7, uid: 'g', ctl: 0, team: 0}); S.command(sim, {type: 'crewTake', unit: 8, uid: 'g', ctl: 2, team: 0});
  S.command(sim, {type: 'crewTake', unit: 7, uid: 'p', ctl: 4, team: 0}); S.afterStep(sim); assert.deepEqual(Object.keys(sim.sortie.holds).sort(), ['pilot:0', 'pilot:2', 'pilot:4']);
  sim.units[7].state = 'dead'; S.afterStep(sim);
  assert.equal(sim.sortie.crew[7], undefined); assert.deepEqual(sim.sortie.holds, {'pilot:2': '8:g'}, 'the survivor on the other ship keeps hers');
  sim.units[8].state = 'crystallized'; S.afterStep(sim); assert.deepEqual(sim.sortie.crew, {}); assert.deepEqual(sim.sortie.holds, {}); valid(sim);
});

test('skills: xp grows only while holding a station (+16 every 16 ticks, per role); level-ups raise q (0.7 -> 0.8)', () => {
  const sim = three(); cmd(sim, 'crewPolicy', 0, {mode: 'team'});
  sim.tick = 16; S.afterStep(sim); assert.deepEqual(sim.sortie.skills, {}, 'nobody holds anything');
  cmd(sim, 'crewTake', 2, {uid: 'p'});
  for (const t of [1, 2, 15, 17, 31]) { sim.tick = t; S.afterStep(sim); } assert.deepEqual(sim.sortie.skills, {}, 'only on the batch ticks');
  sim.tick = 16; S.afterStep(sim); assert.deepEqual(sim.sortie.skills, {'pilot:2': {pilot: 16}});
  sim.tick = 32; S.afterStep(sim); assert.deepEqual(sim.sortie.skills, {'pilot:2': {pilot: 32}});
  cmd(sim, 'crewLeave', 2); sim.tick = 48; S.afterStep(sim); assert.deepEqual(sim.sortie.skills, {'pilot:2': {pilot: 32}}, 'no hold, no xp');
  cmd(sim, 'crewTake', 2, {uid: 'g'}); sim.tick = 64; S.afterStep(sim); assert.deepEqual(sim.sortie.skills['pilot:2'], {pilot: 32, gunner: 16}, 'xp is per role');
  assert.deepEqual([0, 599, 600, 1799, 1800, 9000, 99999].map(S.skillLevel), [1, 1, 2, 2, 3, 5, 5]); assert.deepEqual([1, 2, 3, 4, 5].map(S.skillQuality), [0.7, 0.8, 0.9, 0.95, 1]);
  // level-up: 600 xp is level 2
  sim.sortie.skills['pilot:2'].gunner = 592; assert.equal(sim.sortie.crew[7].g.q, 0.7);
  sim.tick = 80; S.afterStep(sim); assert.equal(sim.sortie.skills['pilot:2'].gunner, 608); assert.equal(sim.sortie.crew[7].g.q, 0.8, 'the crew value follows the level');
  assert.equal(sim.sortie.opsDirty[7], undefined, 'refreshed in the same step'); valid(sim);
  // and q reaches the fit: gunner fire = q x the station boost
  const fire = (q) => L.battleFit({speed: 1, fire: 1, armor: 1}, L.operations({grid: g, size: 2.2, items: sim.sortie.layouts[7].items}, cat, {tier: 2, crew: {g: {seat: 'pilot:2', q}}}), cat, {}).fire;
  assert.ok(fire(0.8) > fire(0.7) && fire(1) > fire(0.8), `${fire(0.7)} < ${fire(0.8)} < ${fire(1)}`);
  assert.equal(S.skillLevel(0), 1, 'everyone starts at level 1: earning by use is possible');
});

test('Layout.operations: a crew value is {seat, q} (or truthy for 1); the better of crew and automation is used', () => {
  const items = auto('g', GUN, 0), run = crew => L.operations({grid: g, size: 2.2, items}, cat, {tier: 2, crew}).roles.gunner;
  const ai = run({}).q; assert.ok(ai > 0 && ai < 1 && run({}).src === 'ai');
  assert.deepEqual(run({g: {seat: 'pilot:0', q: 0.9}}), {q: 0.9, src: 'crew', uid: 'g', type: GUN});
  assert.equal(run({g: 'x'}).q, 1, 'legacy truthy value is q 1'); assert.equal(run({g: true}).src, 'crew');
  const low = run({g: {seat: 'pilot:0', q: 0.3}}); assert.equal(low.src, 'ai', 'a poor crew member is no better than the wired AI'); assert.equal(low.q, ai);
  assert.equal(run({g: {seat: 'pilot:0', q: 0.7}}).src, 'crew', 'level 1 crew (0.7) beats the AI (at most 0.6)');
  const bare = L.operations({grid: g, size: 2.2, items: [it('g', GUN, 0, 0)]}, cat, {tier: 2, crew: {g: {seat: 'pilot:0', q: 0.3}}}).roles.gunner; assert.deepEqual([bare.q, bare.src], [0.3, 'crew'], 'no AI: the crew q stands');
});

test('timing: a crew change applies on the next refresh (dirty), not after the 16-tick stagger; recomputes stay within the automation budget in id order', () => {
  const sim = mk({7: {size: 2.2, items: [it('p', PILOT, 0, 0)]}}); sim.sortie.crewPolicy = {7: 'team'}; sim.units[7].cls = 'capital'; sim.units[7].energy = 678;
  S.refreshFit(sim, true); const before = sim.units[7].fit; sim.tick = 1; // (1 + 7) % 16 != 0: not this ship's turn
  S.refreshFit(sim); assert.equal(sim.units[7].fit, before);
  cmd(sim, 'crewTake', 2, {uid: 'p'}); assert.equal(sim.sortie.opsDirty[7], 1, 'any crew change marks the ship');
  S.refreshFit(sim); assert.notEqual(sim.units[7].fit, before, 'applied on the very next refresh'); assert.equal(sim.units[7].fit.speed, 0.91, 'pilot q 0.7: lerp(0.5, 0.7) x (1 + 0.1 x 0.7)'); assert.equal(sim.sortie.opsDirty[7], undefined);
  cmd(sim, 'crewLeave', 2); assert.equal(sim.sortie.opsDirty[7], 1); S.refreshFit(sim); assert.deepEqual(sim.units[7].fit, before, 'back to nobody there');
  // budget: ten dirty ships with automation to run; four per tick, lowest ids first
  const ships = {}; for (let i = 0; i < 10; i++) ships[i] = {size: 2.2, items: [it('p', PILOT, 0, 0), ...auto('g', GUN, 2)]};
  const big = mk(ships); S.refreshFit(big, true); for (let i = 0; i < 10; i++) big.sortie.crewPolicy[i] = 'team';
  big.tick = 1; for (let i = 0; i < 10; i++) { big.sortie.crew = big.sortie.crew || {}; big.sortie.crew[i] = {p: {seat: 'pilot:' + i, q: 0.7}}; big.sortie.opsDirty[i] = 1; }
  const pending = () => Object.keys(big.sortie.opsDirty).map(Number).sort((a, b) => a - b);
  S.refreshFit(big); assert.deepEqual(pending(), [4, 5, 6, 7, 8, 9], 'four ran: ids 0 to 3'); S.refreshFit(big); assert.deepEqual(pending(), [8, 9]); S.refreshFit(big); assert.deepEqual(pending(), []);
});

test('checkpoint: a restore with claims, grants, policy and skills gives the same state hash and the same fit', () => {
  const settings = {mode: 'circular', seed: 73, dropSeats: [0, 1], radiation: 'uniform-matched-v1', deployment: {version: 1, rooksPerPilot: 3, unload: 'timed'}, mining: {version: 1}, overrides: {tickRate: 2}};
  const sim = new Sim(73, {}, null, {mode: 'circular', dropSeats: []}), owners = D.initialize(sim, settings, 'crew-ck');
  sim.enableShard(0, 2, owners); M.initialize(sim, settings, 'crew-ck'); D.beforeStep(sim); D.afterStep(sim);
  assert.deepEqual([sim.sortie.crewPolicy, sim.sortie.crewGrants, sim.sortie.holds, sim.sortie.skills], [{}, {}, {}, {}], 'initialised empty');
  const st = S.layoutFor(sim, 0).items.filter(i => L.stationOfType(cat, i.type)), pilot = st.find(i => L.stationOfType(cat, i.type).role === 'pilot'), eng = st.find(i => L.stationOfType(cat, i.type).role === 'engineer');
  assert.ok(pilot && eng);
  const c = (type, ctl, o) => S.command(sim, {type, unit: 0, ctl, team: ctl & 1, ...o});
  c('crewPolicy', 0, {mode: 'team'}); c('crewGrant', 0, {seat: 2, uid: eng.uid, on: true}); c('crewTake', 0, {uid: pilot.uid}); c('crewTake', 2, {uid: eng.uid});
  sim.tick = 16; S.afterStep(sim); sim.tick = 32; S.afterStep(sim);
  assert.deepEqual(sim.sortie.skills, {'pilot:0': {pilot: 32}, 'pilot:2': {engineer: 32}}); valid(sim);
  const meta = {roundId: 'crew-ck', tick: sim.tick, shard: 0, count: 2}, saved = saveCheckpoint(sim, meta), restored = restoreCheckpoint(saved);
  assert.deepEqual(restored.sortie, sim.sortie); assert.equal(P.hash(restored.sortie), P.hash(sim.sortie), 'same state hash'); assert.equal(saveCheckpoint(sim, meta).dataHash, saved.dataHash, 'saving is repeatable'); valid(restored);
  assert.deepEqual(restored.units[0].fit, sim.units[0].fit);
  // both go on identically: xp and levels continue from the restored claims
  for (const x of [sim, restored]) { x.tick = 48; S.afterStep(x); }
  assert.deepEqual(restored.sortie.skills, sim.sortie.skills); assert.equal(P.hash(restored.sortie), P.hash(sim.sortie), 'still the same hash after more steps');
});

test('validate rejects claims with no ship, station, seat or matching hold', () => {
  const bad = f => { const sim = three(); cmd(sim, 'crewPolicy', 0, {mode: 'team'}); cmd(sim, 'crewTake', 2, {uid: 'g'}); valid(sim); f(sim); assert.throws(() => valid(sim), /INVALID_SORTIE/); };
  bad(s => { s.sortie.crew[7].zz = s.sortie.crew[7].g; });                    // not a station
  bad(s => { s.sortie.crew[9] = s.sortie.crew[7]; });                          // no such ship
  bad(s => { s.sortie.holds['pilot:2'] = '7:p'; });                            // hold does not match the crew entry
  bad(s => { s.sortie.holds['nobody'] = '7:g'; });                             // not a seat
  bad(s => { s.sortie.crew[7].g.seat = 'pilot:5'; });                          // crew entry with no hold
  bad(s => { s.sortie.crewPolicy[7] = 'open'; });                              // unknown mode
  bad(s => { s.sortie.crewPolicy[9] = 'team'; });                              // policy for no ship
  bad(s => { s.sortie.crewGrants[7] = {'pilot:3': 'yes'}; });                  // grant that is not true or a list
  bad(s => { s.sortie.crewGrants[9] = {'pilot:3': true}; });
  bad(s => { s.sortie.skills['pilot:2'] = {pilot: 1.5}; });                    // xp is a whole number
  bad(s => { s.sortie.skills.bob = {pilot: 1}; });
  bad(s => { s.sortie.opsDirty[9] = 1; });
});

test('wiring: intake treats the crew commands as economic; the bridge translates crew.*; the command menu allows them', () => {
  for (const t of ['crewTake', 'crewLeave', 'crewPolicy', 'crewGrant', 'crewRelease']) assert.equal(I.isEconomic(t), true, t);
  const fs = require('node:fs'), path = require('node:path');
  const bridge = fs.readFileSync(path.join(__dirname, '../aa-orbital-bridge.js'), 'utf8');
  for (const a of ['crew.take', 'crew.leave', 'crew.policy', 'crew.grant']) assert.ok(bridge.includes(`'${a}'`), a);
  // run the real bridge in a sandbox: translate is private, so go through provider.command with a stub fetch
  const sent = [], ctx = {window: {}, document: {}, fetch: async (u, o) => { sent.push(JSON.parse(o.body)); return {ok: true, status: 204, text: async () => '', json: async () => ({})}; }, console, setTimeout, clearTimeout, URL};
  ctx.globalThis = ctx.window; require('node:vm').createContext(ctx);
  const src = bridge.match(/function translate\(c\)\{[\s\S]*?\n\}\n/)[0];
  const num = null; void num;
  const translate = new Function('latest', 'M', src + '; return translate;')({snap: {deployment: {ships: []}}, seat: 0, tickRate: 2}, {project: () => ({ships: []})});
  assert.deepEqual(translate({action: 'crew.take', payload: {shipId: 'S7', uid: 'g'}}), {type: 'crewTake', unit: 7, uid: 'g'});
  assert.deepEqual(translate({action: 'crew.leave', payload: {shipId: 7}}), {type: 'crewLeave', unit: 7});
  assert.deepEqual(translate({action: 'crew.policy', payload: {shipId: 7, mode: 'invite'}}), {type: 'crewPolicy', unit: 7, mode: 'invite'});
  assert.deepEqual(translate({action: 'crew.grant', payload: {shipId: 7, seat: 2, uid: 'g', on: true}}), {type: 'crewGrant', unit: 7, seat: 2, uid: 'g', on: true});
  assert.throws(() => translate({action: 'crew.policy', payload: {shipId: 7, mode: 'free-for-all'}}));
  assert.throws(() => translate({action: 'crew.take', payload: {shipId: 7, uid: ''}}));
  const menu = require('../command-menu-model.js'), model = menu.create ? menu : menu;
  const v = {eligible: true, mining: true, extracted: [], ships: [{id: 7}]}, allowed = (model.allowed || model.default?.allowed);
  assert.equal(allowed(v, {type: 'crewTake', unit: 7, uid: 'g'}), true, 'in battle too: not only extracted ships'); assert.equal(allowed(v, {type: 'crewTake', unit: 8, uid: 'g'}), false);
});

test('wiring: server.js routes crewTake, crewLeave, crewPolicy and crewGrant to the seat\'s cmd subject, trimmed and typed', async () => {
  const {once} = require('node:events'), prev = process.env.CIRCULAR_DROP; process.env.CIRCULAR_DROP = '1';
  const {createServer} = require('../server'), game = createServer(); process.env.CIRCULAR_DROP = prev ?? ''; if (prev === undefined) delete process.env.CIRCULAR_DROP;
  game.bus.publish('ctl', {type: 'pause', value: true}); game.server.listen(0, '127.0.0.1'); await once(game.server, 'listening');
  const base = 'http://127.0.0.1:' + game.server.address().port, abort = new AbortController(), got = [];
  const post = (op, t, b) => fetch(base + '/drop/' + op, {method: 'POST', headers: {'x-drop-token': t || ''}, body: JSON.stringify(b)});
  try {
    const pilot = await (await post('join', '', {name: 'Crew', team: 0})).json(); await post('ready', pilot.token, {ready: true});
    const stream = await fetch(base + '/events?dropToken=' + pilot.token, {signal: abort.signal, headers: {'accept-encoding': 'identity'}}), reader = stream.body.getReader(), dec = new TextDecoder();
    let text = ''; while (!/"id":"([0-9a-f]+)"/.test(text)) text += dec.decode((await reader.read()).value);
    const id = text.match(/event: hello\s+data: \{"id":"([0-9a-f]+)"/)[1];
    game.bus.subscribe('cmd.0', m => got.push(m)); game.bus.publish('sim.settings', {mining: {version: 1}, dropSeats: [0]});
    const send = body => fetch(base + '/cmd?id=' + id, {method: 'POST', body: JSON.stringify(body)});
    await send({type: 'crewTake', unit: 7, uid: 'g'.repeat(60), extra: 'dropped'}); await send({type: 'crewLeave', unit: 7}); await send({type: 'crewPolicy', unit: 7, mode: 'invite'});
    await send({type: 'crewGrant', unit: 7, seat: 2, uid: 'g', on: true}); await send({type: 'crewTake', uid: 'g'}); await send({type: 'crewGrant', unit: 7, seat: 'pilot:3', on: 1});
    assert.deepEqual(got, [{type: 'crewRelease', except: 7}, {type: 'crewTake', unit: 7, uid: 'g'.repeat(32)}, {type: 'crewLeave', unit: 7}, {type: 'crewPolicy', unit: 7, mode: 'invite'},
      {type: 'crewGrant', unit: 7, seat: 2, uid: 'g', on: true}, {type: 'crewGrant', unit: 7, seat: 'pilot:3', on: false}], 'a command with no ship is dropped');
  } finally { abort.abort(); game.server.closeAllConnections(); await new Promise(r => game.server.close(r)); }
});

test('wiring: a seat that disconnects enqueues the system command crewRelease for that seat (the conductor source)', () => {
  const fs = require('node:fs'), path = require('node:path'), src = fs.readFileSync(path.join(__dirname, '../play-shard-conductor.js'), 'utf8');
  assert.match(src, /human===false[\s\S]{0,200}type:'crewRelease',seat,ctl:seat,team:teamOfSeat\(seat,TEAMS\)/); // build 73: team = seat mod roster.teams (was seat&1)
});

test('snapshot: layoutView carries the policy and who holds each station; skillsView gives levels per seat, not xp', () => {
  const sim = three();
  assert.deepEqual(S.layoutView(sim, 7).crew, {policy: 'grant', held: {}});
  cmd(sim, 'crewPolicy', 0, {mode: 'team'}); cmd(sim, 'crewTake', 2, {uid: 'g'});
  assert.deepEqual(S.layoutView(sim, 7).crew, {policy: 'team', held: {g: 'pilot:2'}});
  sim.sortie.skills['pilot:2'] = {gunner: 600, pilot: 10};
  assert.deepEqual(S.skillsView(sim), {'pilot:2': {gunner: 2, pilot: 1}});
});

test('battle HUD model: lists team ships with stations, my hold and skills; builds crewTake and crewLeave', () => {
  const HM = require('../aa-combat-model.js');
  const st = (held = {}) => ({policy: 'team', held, stations: [{uid: 'g', role: 'gunner', damaged: false}, {uid: 'p', role: 'pilot', damaged: true}, {uid: 'e', role: 'engineer', damaged: false}]});
  const snap = h => ({tick: 1, deployment: {skills: {'pilot:2': {gunner: 3}}, ships: [
    {id: 7, owner: 0, state: 'alive', layout: {crew: st(h)}}, {id: 8, owner: 1, state: 'alive', layout: {crew: st()}}, {id: 9, owner: 2, state: 'dead', layout: {crew: st()}}]}});
  const io = {getSeat: () => 2, connected: () => true, getSelection: () => null, getUnit: () => null, energyMax: () => 1, tickRate: () => 15};
  let m = HM.project(snap({e: 'pilot:0'}), io);
  assert.deepEqual(m.crewShips.map(c => c.id), [7], 'own team, alive, with stations');
  assert.equal(m.myHold, null); assert.deepEqual(m.skills, {gunner: 3});
  assert.deepEqual(HM.command(m, 'crewTake', {unit: 7, uid: 'g'}), {type: 'crewTake', unit: 7, uid: 'g'});
  assert.throws(() => HM.command(m, 'crewTake', {unit: 7, uid: 'p'}), /damaged/);
  assert.throws(() => HM.command(m, 'crewTake', {unit: 7, uid: 'e'}), /taken/);
  assert.throws(() => HM.command(m, 'crewLeave'), /Not eligible/);
  m = HM.project(snap({g: 'pilot:2'}), io);
  assert.deepEqual(m.myHold, {unit: 7, uid: 'g', role: 'gunner'});
  assert.deepEqual(HM.command(m, 'crewLeave'), {type: 'crewLeave', unit: 7});
});

test('snapshot: layoutView lists stations (with damage) only for ships whose stations count', () => {
  const sim = three(); assert.equal(S.layoutView(sim, 7).crew.stations, undefined, 'before the first operations run');
  S.refreshFit(sim, true);
  sim.sortie.layouts[7].items[1].damage = 2;
  assert.deepEqual(S.layoutView(sim, 7).crew.stations.map(t => [t.uid, t.role, t.damaged]), [['g', 'gunner', false], ['p', 'pilot', true], ['e', 'engineer', false]]);
});

test('one person, one station: crewRelease{except} drops the hold on sections that do not run that ship, and is skipped on the one that does', () => {
  const sim = three(); cmd(sim, 'crewPolicy', 0, {mode: 'team'}); cmd(sim, 'crewTake', 2, {uid: 'g'});
  S.command(sim, {type: 'crewRelease', except: 7, ctl: 2, team: 0}); assert.deepEqual(crew(sim), {g: 'pilot:2'}, 'this section runs ship 7: its crewTake swaps');
  sim.shardOwns = id => id !== 40; // ship 40 is run by the other section
  S.command(sim, {type: 'crewRelease', except: 40, ctl: 2, team: 0}); assert.deepEqual(crew(sim), {}, 'taking on another section leaves this station');
  assert.deepEqual(sim.sortie.holds, {}); valid(sim);
});

test('a damaged station keeps its crew; a destroyed one (damage reaches its hp) frees them at the next batch', () => {
  const sim = three(); cmd(sim, 'crewTake', 0, {uid: 'g'});
  const g = sim.sortie.layouts[7].items[0];
  g.damage = 1; sim.tick = 16; S.afterStep(sim); assert.deepEqual(crew(sim), {g: 'pilot:0'}, 'damaged: stays');
  g.damage = 0; sim.tick = 32; S.afterStep(sim); assert.deepEqual(crew(sim), {g: 'pilot:0'}, 'repaired while held');
  const hp = cat.resolve(GUN, {rank: 0}).stats.hp ?? 10; g.damage = hp; sim.tick = 48; S.afterStep(sim);
  assert.deepEqual(crew(sim), {}, 'destroyed: freed'); assert.deepEqual(sim.sortie.holds, {}); valid(sim);
  cmd(sim, 'crewLeave', 0); valid(sim);
});

test('wiring: server.js sends crewRelease{except} before crewTake; the coordinator merges skill levels from both sections', () => {
  const fs = require('fs'), src = fs.readFileSync(require.resolve('../server.js'), 'utf8'), co = fs.readFileSync(require.resolve('./coordinator.js'), 'utf8');
  assert.match(src, /type:'crewRelease',except:cmd\.unit/);
  assert.match(co, /\.\.\.mergeSkills\(frames\)/);
});

test('performance: 1,000 ships with crew and skills, the average refresh stays under 0.5 ms per tick', () => {
  const ships = {};
  for (let i = 0; i < 1000; i++) ships[i] = i % 3 === 0 ? {size: 0, items: [it('r', 'reactor', 6, 4)]} : i % 3 === 1 ? {size: 0.98, items: [...auto('g', GUN, 0), ...auto('p', PILOT, 2)]} : {size: 2.2, items: [...auto('g', GUN, 0), ...auto('p', PILOT, 2), it('h', 'hangar-control-station', 0, 4)]};
  const sim = mk(ships); for (const u of Object.values(sim.units)) { u.cls = 'capital'; u.energy = 678; }
  for (let i = 0; i < 1000; i += 7) { const m = (sim.sortie.crew || (sim.sortie.crew = {}))[i] = {g: {seat: 'pilot:' + (i % 8), q: 0.7}}; sim.sortie.holds['pilot:' + (i % 8)] = i + ':g'; void m; }
  sim.shardOwns = () => true;
  let t = 0; const step = () => { sim.tick = t++; S.refreshFit(sim); };
  for (let i = 0; i < 600; i++) step();
  assert.ok(Object.values(sim.sortie.opsKeys).every(k => k !== ''), 'warmed up');
  const N = 320; let ms = Infinity; // best of three rounds: the average cost of the code, not of a busy machine
  for (let round = 0; round < 3; round++) {
    const t0 = process.hrtime.bigint();
    for (let i = 0; i < N; i++) {
      sim.units[1 + 3 * (i % 300)].energy = 678 * (0.4 + 0.6 * ((i * 7) % 10) / 10);
      if (i % 4 === 0) { const k = 1 + 3 * ((i * 5) % 300); const m = sim.sortie.crew[k] || (sim.sortie.crew[k] = {}); m.g = {seat: 'pilot:' + (k % 8), q: i % 8 ? 0.7 : 0.8}; sim.sortie.opsDirty[k] = 1; } // a crew or skill change every fourth tick
      step();
    }
    ms = Math.min(ms, Number(process.hrtime.bigint() - t0) / 1e6 / N);
  }
  console.log(`crew ops refresh: ${ms.toFixed(3)} ms per tick, 1000 ships, with crew changes`);
  assert.ok(ms < 0.5, `${ms} ms per tick`);
});
