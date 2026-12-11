// AMANN ASSAULT - build 72: combat numbers as data.  [OURS - gap-fill]
// The numbers that used to sit inside 02-combat/sim.js: the tunables (value, min, max, tooltip), the ship class table,
// the missile / rocket / torpedo ordnance table, the lock-grade tables and the icon sizes. This is a DATA PACK: no logic.
// sim.js hands out its own mutable copy (copy()), so 'tune' commands still change the running sim and never this library.
// Everything here is deep-frozen. One file, not two: a ship row carries its gun columns (cone, cooldown, damage...), and
// the tunables mix weapon and non-weapon keys in one display order, so a separate weapon library would split rows and reorder the table.
// Owner decision 2026-12-11: everything stays tunable exactly as it was (beta). 02-combat keeps its own values; 05-extraction and
// 01-juggle keep theirs (they differ, e.g. momentumDrain 0.0275 / 0.055 / 0.065). No canonical set.
// Ships will later react from the components inside them: each class row can get a `components` list. None is invented now.
// Loads in Node (require) and in the browser (window.AmannCombatData, loaded after shared/constants.js and before sim.js).
(function (root, factory) {
  const AMC = typeof module === 'object' && module.exports ? require('../../shared/constants.js') : root.AmannConst;
  if (typeof module === 'object' && module.exports) module.exports = factory(AMC);
  else root.AmannCombatData = factory(AMC);
})(typeof self !== 'undefined' ? self : this, function (AMC) {
  'use strict';
  function deepFreeze(o) {
    if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); for (const k of Object.keys(o)) deepFreeze(o[k]); }
    return o;
  }
  // A plain mutable deep copy (numbers, strings, booleans, arrays, plain objects only).
  function copy(o) {
    if (Array.isArray(o)) return o.map(copy);
    if (o && typeof o === 'object') { const r = {}; for (const k of Object.keys(o)) r[k] = copy(o[k]); return r; }
    return o;
  }

  // name -> { value, min, max, tooltip }. Key order is the settings-panel order.
  const tunables = {
    tickRate:        { value: 30,    min: 10,  max: 120,  tooltip: 'Fixed sim ticks per second.' },
    arenaRadius:     { value: 560,   min: 200, max: 2000, tooltip: 'Soft arena radius. No boundary death.' },
    aiApmMatch:      { value: 1.0,   min: 0.25, max: 3,   tooltip: 'AI actions per minute as a multiple of its human opponent\'s APM (1 = match the player). Each AI action re-aims one ship, like one player grab.' },
    aiApmDefault:    { value: 30,    min: 5,   max: 200,  tooltip: 'APM assumed for a player before there is history (blends out over the first ~10s), and for AI vs AI.' },
    aiApmMin:        { value: 10,    min: 0,   max: 100,  tooltip: 'Floor on AI APM so an idle player still faces an opponent that moves.' },
    edgeSteer:       { value: 2.2,   min: 0,   max: 10,   tooltip: 'Corrective turn (rad/s) past the soft edge.' },
    minSpeed:        { value: 50,    min: 0,   max: 100,  tooltip: 'Speed floor while momentum > 0.' },
    momentumDrain:   { value: 0.0275, min: 0,   max: 0.5,  tooltip: 'Momentum lost per second while unpossessed (player team only): an ignored ship slows toward minSpeed and drifts. Ships never stall.' },
    driftNoise:      { value: 1.4,   min: 0,   max: 8,    tooltip: 'Heading wobble (rad/s) at zero momentum.' },
    crystallizeSec:  { value: 1.2,   min: 0.1, max: 5,    tooltip: 'Seconds from fatal blow to crystallized salvage.' },
    hazardCount:     { value: 0,     min: 0,   max: 30,   tooltip: 'Seeded crystal formations (off for now). Projectiles detonate on them (cover). Reset to apply.' },
    wreckCrystals:   { value: 0,     min: 0,   max: 1,    tooltip: '1 = dead ships leave a crystal wreck that kills on contact and blocks shots (off for now).' },
    hazardBandInner: { value: 220,   min: 50,  max: 1000, tooltip: 'Crystal-free inner disc radius.' },
    hazardRadiusMin: { value: 24,    min: 5,   max: 100,  tooltip: 'Smallest crystal radius.' },
    hazardRadiusMax: { value: 48,    min: 5,   max: 160,  tooltip: 'Largest crystal radius.' },
    unitRadius:      { value: 10,    min: 4,   max: 30,   tooltip: 'Unit collision radius (art scale decoupled).' },
    avoidRange:      { value: 90,    min: 0,   max: 300,  tooltip: 'Crystal look-ahead for unheld ships, added on top of the ship\'s own turn radius (wide turners look further ahead).' },
    avoidSteer:      { value: 1.0,   min: 0,   max: 1,    tooltip: 'Share of the hull\'s turn rate unheld ships spend evading crystals (scaled by momentum on human sides).' },
    turnRadiusScale: { value: 1.0,   min: 0.3, max: 3,    tooltip: 'Multiplies every class turnRadius. Bigger = wider, lazier turns for the whole fleet.' },
    lockTimeFull:    { value: 1.6,   min: 0.2, max: 6,    tooltip: 'Seconds held in the arc to climb from the starting lock to its ceiling.' },
    lockSpreadMax:   { value: 0.35,  min: 0,   max: 1.5,  tooltip: 'Aim error (radians) at zero lock. Spread scales down with lock quality.' },
    lockEntryFloor:  { value: 0.35,  min: 0,   max: 1,    tooltip: 'Lock ceiling for a target that entered at the very edge of the arc. Dead-centre entry = 1.' },
    lockStartFrac:   { value: 0.3,   min: 0,   max: 1,    tooltip: 'Lock starts at this fraction of its ceiling, then climbs over lockTimeFull.' },
    turretEntryArc:  { value: 1.57,  min: 0.2, max: 3.14, tooltip: 'Turrets: how far off the barrel (radians) counts as a worst-case entry.' },
    leadMax:         { value: 1.0,   min: 0,   max: 1.5,  tooltip: 'Target leading at full lock (1 = aims exactly where the target will be).' },
    fireRateBonus:   { value: 0.6,   min: 0,   max: 2,    tooltip: 'Extra fire rate at full lock (0.6 = reloads 60% faster).' },
    coneGraceSec:    { value: 0.5,   min: 0,   max: 3,    tooltip: 'Seconds a target may slip out of cone before the lock is dropped.' },
    autoFireFloor:   { value: 0.15,  min: 0,   max: 0.9,  tooltip: 'Ships hold fire below this energy fraction — shooting spends the same pool that keeps them alive.' },
    dodgeCost:       { value: 18,    min: 0,   max: 100,  tooltip: 'Flat energy cost of a barrel roll. Big on purpose.' },
    dodgeSpeedMult:  { value: 2.6,   min: 1,   max: 6,    tooltip: 'Speed multiplier during the roll. Straight line only.' },
    dodgeDurSec:     { value: 0.45,  min: 0.1, max: 2,    tooltip: 'Roll duration.' },
    dodgeLockoutSec: { value: 0.8,   min: 0,   max: 3,    tooltip: 'Turn lockout after the roll — readable and interceptable.' },
    projTtlSec:      { value: 2.2,   min: 0.5, max: 6,    tooltip: 'Projectile lifetime; flak detonates at end of life.' },
    weakCritMult:    { value: 2.5,   min: 1,   max: 6,    tooltip: 'Damage multiplier when a blast lands on a capital weak point.' },
    weakHp:          { value: 300,   min: 5,   max: 1000, tooltip: 'Damage a weak point absorbs before it is knocked out.' },
    bridgeTurn:      { value: 0.4,   min: 0,   max: 1,    tooltip: 'Bridge knocked out: turret traverse speed multiplier (fire control damaged, not dead).' },
    bridgeLockCap:   { value: 0.3,   min: 0,   max: 1,    tooltip: 'Bridge knocked out: the turret\'s lock can climb no higher than this (sloppy aim).' },
    spawnDist:       { value: 330,   min: 100, max: 1000, tooltip: 'How far from the centre each team starts. Further = the fight builds up instead of opening point-blank. Reset to apply.' },
    ventLeak:        { value: 3,     min: 0,   max: 20,   tooltip: 'Energy/sec a capital bleeds per breached reactor vent.' },
    engineCripple:   { value: 0.5,   min: 0.1, max: 1,    tooltip: 'Speed and turn multiplier once a capital loses its engines.' },
    hangarCripple:   { value: 0.5,   min: 0.1, max: 1,    tooltip: 'Carrier hangar knocked out: build speed multiplier.' },
    batteryScale:    { value: 1.0,   min: 0,   max: 3,    tooltip: 'Multiplies the Grayzer battery: its capacity, recharge and the energy it pours into friendly ships.' },
    incomePerSec:    { value: 8,     min: 0,   max: 50,   tooltip: 'Destroy the Carrier: money each side earns per second while its carrier lives.' },
    startMoney:      { value: 250,   min: 0,   max: 2000, tooltip: 'Destroy the Carrier: money each side starts with.' },
    salvageFrac:     { value: 0.4,   min: 0,   max: 1,    tooltip: 'Destroy the Carrier: a wreck is worth this fraction of the dead ship\'s cost. Any ship that flies over it collects it.' },
    wreckSec:        { value: 45,    min: 5,   max: 300,  tooltip: 'Seconds a wreck stays before drifting off.' },
    maxShips:        { value: 16,    min: 4,   max: 60,   tooltip: 'Destroy the Carrier: most ships a side may have at once (carrier and Grayzer included).' },
    beatSliceSec:    { value: 0.25,  min: 0.03, max: 1,   tooltip: 'Beat mode: ship-seconds a note gives the ships on its lane (they move, reload and fire only while their slice runs).' },
    // Missiles, rockets, torpedoes (fired with the lock mini-game). They can hit allies.
    missileSpeed:    { value: 175,   min: 60,  max: 400,  tooltip: 'Missile speed (units/s).' },
    missileTurn:     { value: 3.0,   min: 0.2, max: 8,    tooltip: 'How hard a missile can turn (rad/s) at a perfect lock. A worse lock turns less.' },
    missileDamage:   { value: 30,    min: 5,   max: 120,  tooltip: 'Missile blast damage.' },
    missileReload:   { value: 3.0,   min: 0.3, max: 12,   tooltip: 'Seconds between missiles.' },
    rocketSpeed:     { value: 280,   min: 80,  max: 600,  tooltip: 'Rocket speed. Rockets are dumb: they fly where the lock icon was.' },
    rocketDamage:    { value: 18,    min: 2,   max: 80,   tooltip: 'Rocket blast damage.' },
    rocketReload:    { value: 1.2,   min: 0.2, max: 8,    tooltip: 'Seconds between rockets.' },
    torpedoSpeed:    { value: 105,   min: 40,  max: 300,  tooltip: 'Torpedo speed.' },
    torpedoArmDist:  { value: 170,   min: 0,   max: 600,  tooltip: 'Torpedoes run dumb this far, then go active and search for a target.' },
    torpedoSearch:   { value: 280,   min: 50,  max: 800,  tooltip: 'How far an active torpedo can see a target (ahead of it).' },
    torpedoTurn:     { value: 1.3,   min: 0.1, max: 5,    tooltip: 'How hard an active torpedo turns toward its target.' },
    torpedoReload:   { value: 4.0,   min: 0.5, max: 15,   tooltip: 'Seconds between torpedoes.' },
    lockIconSpeed:   { value: 150,   min: 20,  max: 500,  tooltip: 'Lock icon speed (units/s) on a yellow lock. Green is slower, red and white faster.' },
    lockCatch:       { value: 55,    min: 10,  max: 200,  tooltip: 'Lock is 100% with the icon inside the target\'s health ring, falling to 1% this far beyond it (0 past that).' },
    fleetBudget:     { value: 2000,  min: 300, max: 10000, tooltip: 'Fleet Battle: money each player drafts their fleet with. Reset to apply.' },
    fleetDeploySec:  { value: AMC.FLEET_DEPLOY_SEC,    min: 3,   max: 120,  tooltip: 'Fleet Battle: every this many seconds, every player brings their next ship in.' },
    friendlyFire:    { value: 0,     min: 0,   max: 1,    tooltip: 'Separate toggle, off by default. AoE never hurts allies unless this is 1.' },
    gateReducedDist: { value: 700,   min: 100, max: 4000, tooltip: 'Farther than this from any foe -> Reduced tier (combat every 2nd tick).' },
    gateField:       { value: 1,     min: 0,   max: 1,    tooltip: 'TESTING, needs revisit. 1 = each ship reads its update level (Active / Reduced / Dormant) from a distance-to-enemy map spread across grid squares (cheap at any fleet size, accurate to about one square). 0 = the old exact search around every ship.' },
    gateDormantDist: { value: 1400,  min: 200, max: 8000, tooltip: 'Farther than this -> Dormant tier (no target acquisition, never fires). Only used when setting gate.dormantEnabled is 1; it is 0 by default (owner decision CMB-103), so far ships stay Reduced instead.' },
  };

  // Shared class table — the SAME rows drive player ships and opposition.
  // Tuned for time-to-kill (one attacker, sustained fire, centre entry):
  // ~3s on small ships (interceptor ~2s .. heavy ~3.5s), ~10s on a capital
  // (torpedo bomber ~5s). Re-measure with the TTK test if you change a row.
  // Unity port: one ScriptableObject per row; numbers become [Range] fields there.
  // turnRadius: world units. Ships can never turn tighter than this — angular
  // rate = current speed / turnRadius — so bigger, slower hulls swing wider.
  // turret: carries turrets (`turrets` lists each mount: hull angle, how far it
  // may swing either side of that angle, and its spot on the hull). Everything
  // else has one fixed forward gun — the cone points where the hull points.
  // size: collision radius multiplier on unitRadius.
  // cost / buildTime: what a carrier pays and how long it takes to build one.
  const classes = {
    fighter:     { speed: 150, turnRadius: 110, energyMax: 100, turret: false, gunTurn: 0, size: 1, cost: 100, buildTime: 6,
                   coneHalf: 0.65, coneRange: 230, cooldown: 0.167, shotCost: 0.67, damage: 7.2,  aoe: 26, projSpeed: 198, projTtl: 1.51 },
    bomber:      { speed: 100, turnRadius: 150, energyMax: 116, turret: false, gunTurn: 0, size: 1, cost: 150, buildTime: 9,
                   coneHalf: 0.80, coneRange: 270, cooldown: 0.533, shotCost: 2.0, damage: 26.3, aoe: 72, projSpeed: 108, projTtl: 3.25 },
    heavy:       { speed: 112, turnRadius: 160, energyMax: 125, turret: false, gunTurn: 0, size: 1, cost: 150, buildTime: 9, launcher: 'rocket', // rockets ride alongside its guns
                   coneHalf: 0.45, coneRange: 320, cooldown: 0.267, shotCost: 1.33, damage: 14, aoe: 18, projSpeed: 258, projTtl: 1.61 },
    interceptor: { speed: 215, turnRadius: 90, energyMax: 58,  turret: false, gunTurn: 0, size: 1, cost: 80, buildTime: 5,
                   coneHalf: 0.70, coneRange: 180, cooldown: 0.117, shotCost: 0.5, damage: 5.1,  aoe: 16, projSpeed: 222, projTtl: 1.05 },
    aaa:         { speed: 70,  turnRadius: 120, energyMax: 105, turret: false, gunTurn: 0, size: 1, cost: 120, buildTime: 7,
                   coneHalf: 1.40, coneRange: 210, cooldown: 0.1, shotCost: 0.4, damage: 4.25,  aoe: 36, projSpeed: 156, projTtl: 1.75 },
    // Torpedo bomber: capital killer. Slow, heavy shots that small ships can
    // sidestep but a lumbering capital can't. vsCapital multiplies damage on
    // capitals; projTtl lets the slow torpedo actually reach its range.
    torpedo:     { speed: 90,  turnRadius: 150, energyMax: 116, turret: false, gunTurn: 0, size: 1, cost: 160, buildTime: 10, launcher: 'torpedo', manualOnly: true,
                   coneHalf: 0.55, coneRange: 300, cooldown: 1.6, shotCost: 4.67, damage: 38.8, aoe: 28, projSpeed: 105, projTtl: 3.71,
                   vsCapital: 4.0 },
    // Capital (the Grayzer, the player's dropship; one per side). Two side
    // turrets, each confined to a 90-degree sector (traverse = 45 deg either side
    // of straight out). Battery: recharges friendly ships' energy in range.
    // weakPoints: spots on the hull in hull-local units of the ship's radius
    // (+x = nose). A blast landing on one does weakCritMult damage and wears
    // it down; knocked out, it costs the ship something:
    //   bridge -> turrets' fire control damaged (slow traverse, sloppy lock)
    //   engine -> speed/turn crippled      vent -> hull bleeds energy (ventLeak)
    // Different capital types are just different rows with different layouts.
    capital:     { speed: 45,  turnRadius: 200, energyMax: 678, turret: true,  gunTurn: 3.0, size: 2.2,
                   coneHalf: 0.3, coneRange: 400, cooldown: 0.9, shotCost: 1.33, damage: 16.6, aoe: 30, projSpeed: 180, projTtl: 2.9,
                   turrets: [
                     { mount:  Math.PI / 2, traverse: Math.PI / 4, ox: -0.05, oy:  0.6 },
                     { mount: -Math.PI / 2, traverse: Math.PI / 4, ox: -0.05, oy: -0.6 },
                   ],
                   battery: { max: 300, recharge: 5, range: 200, rate: 15 },
                   weakPoints: [
                     { type: 'bridge', x: 1.05,  y: 0,     r: 0.4 },
                     { type: 'engine', x: -1.0,  y: 0,     r: 0.45 },
                     { type: 'vent',   x: -0.1,  y: 0.75,  r: 0.35 },
                     { type: 'vent',   x: -0.1,  y: -0.75, r: 0.35 },
                   ] },
    // Carrier: the base in Destroy the Carrier. No guns; builds ships with the
    // side's money. Never stalls. Losing it loses the game.
    carrier:     { speed: 28,  turnRadius: 260, energyMax: 1600, turret: false, noGuns: true, noStall: true, gunTurn: 0, size: 3.2,
                   coneHalf: 0, coneRange: 0, cooldown: 1, shotCost: 0, damage: 0, aoe: 0, projSpeed: 1, projTtl: 1,
                   weakPoints: [
                     { type: 'hangar', x: 0.55,  y: 0,     r: 0.35 },
                     { type: 'engine', x: -1.0,  y: 0,     r: 0.4 },
                     { type: 'vent',   x: -0.3,  y: 0.7,   r: 0.3 },
                     { type: 'vent',   x: -0.3,  y: -0.7,  r: 0.3 },
                   ] },
    // Missile boat: no guns, only tracking missiles fired with the lock mini-game.
    missileBoat: { speed: 100, turnRadius: 140, energyMax: 110, turret: false, gunTurn: 0, size: 1.1, cost: 170, buildTime: 10,
                   launcher: 'missile', manualOnly: true,
                   coneHalf: 0.6, coneRange: 380, cooldown: 1, shotCost: 0, damage: 0, aoe: 0, projSpeed: 175, projTtl: 1 },
  };

  // Ordnance from the lock mini-game: the fixed numbers (speed, turn, damage and reload of missiles, rockets and torpedoes come from the tunables above).
  const ordnance = {
    missile: { ttl: 4.5, aoe: 30, cost: 6, vsCapital: 1.5 },
    rocket:  { turn: 0, ttl: 1.6, aoe: 24, cost: 3, vsCapital: 1 },
    torpedo: { ttl: 6, damage: 38.8, aoe: 30, cost: 6, vsCapital: 4.0 },
  };
  // Lock icon speed and lock worth by grade: none, red, yellow, green.
  const lockGrades = { speed: [1.7, 1.7, 1.0, 0.55], lock: [0, 0.5, 0.8, 1] };
  // Drawn icon size by class, as a multiple of the hit size (a class not listed draws at 1).
  const iconScale = { bomber: 1.3, heavy: 1.3, torpedo: 1.3, interceptor: 0.8 };

  return Object.freeze({
    tunables: deepFreeze(tunables), classes: deepFreeze(classes), ordnance: deepFreeze(ordnance),
    lockGrades: deepFreeze(lockGrades), iconScale: deepFreeze(iconScale),
    copy: copy, deepFreeze: deepFreeze,
  });
});
