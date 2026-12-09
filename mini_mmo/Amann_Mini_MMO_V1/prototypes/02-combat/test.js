// Headless verification for prototype 02 (combat). Run: node test.js
'use strict';
const { Sim: BaseSim, CLASSES, PLAYER, ENEMY, mulberry32 } = require('./sim.js');
// Legacy combat-rule scenarios predate AI-off-by-default. Explicitly opt these
// TEST fixtures into autonomy; gameplay remains AI-OFF until the player enables it.
class Sim extends BaseSim {
  constructor(...args) { super(...args); this.benchmarkNoAutonomy = false; }
}

let failures = 0;
function assert(cond, label) {
  if (cond) console.log('  PASS  ' + label);
  else { failures++; console.error('  FAIL  ' + label); }
}

const SEED = 4242;
const TICK_RATE = 30;

// Isolated duel arena: no crystals, no drift — pure combat-rule checks.
const DUEL = { hazardCount: 0, driftNoise: 0, momentumDrain: 0 };
function duel(roster, extra) {
  return new Sim(SEED, Object.assign({}, DUEL, extra || {}), roster);
}

// --- 1. Determinism with live combat. ---------------------------------------
{
  console.log('\n[determinism]');
  const a = new Sim(SEED), b = new Sim(SEED), c = new Sim(SEED + 1);
  for (let t = 0; t < 5000; t++) { a.step(); b.step(); c.step(); }
  assert(a.stateHash() === b.stateHash(), 'same seed -> identical hash after 5000 ticks of combat');
  assert(a.stateHash() !== c.stateHash(), 'different seed -> different timeline');
}

// --- 2. Cooldown only ticks with a valid target. ----------------------------
{
  console.log('\n[cooldown gating]');
  // One lone fighter: nothing to shoot at, cooldown must stay frozen.
  const s = duel([{ cls: 'fighter', team: PLAYER }]);
  const before = s.units[0].cooldown;
  for (let t = 0; t < 300; t++) s.step();
  assert(s.units[0].cooldown === before, 'no target in cone -> cooldown frozen for 10s');
  assert(s.poolStats.fired === 0, 'no target -> zero shots fired');
}

// --- 3. Targeting is enemy-only; friendly fire is a separate toggle. --------
{
  console.log('\n[enemy-only targeting + friendly fire toggle]');
  // Two allies alone: must never target or hurt each other.
  const s = duel([{ cls: 'fighter', team: PLAYER }, { cls: 'fighter', team: PLAYER }]);
  for (let t = 0; t < 600; t++) s.step();
  assert(s.units[0].targetId === -1 && s.units[1].targetId === -1, 'allies never acquire each other');
  assert(s.units[0].energy === CLASSES.fighter.energyMax && s.units[1].energy === CLASSES.fighter.energyMax,
    'allies take zero damage with FF off');

  // AoE clump rule, tested at the detonation itself: ally and foe hugging at
  // ground zero. Ships can't hold still (motion is survival), so the moving-
  // scene version of this is untestable — exercise _detonate directly.
  function splash(ff) {
    const s2 = duel(
      [{ cls: 'bomber', team: PLAYER }, { cls: 'fighter', team: PLAYER }, { cls: 'fighter', team: ENEMY }],
      { friendlyFire: ff });
    const [, ally, foe] = s2.units;
    ally.x = 0; ally.y = 30; foe.x = 0; foe.y = -30;
    s2._detonate({ active: true, x: 0, y: 0, damage: 18, aoe: 72, team: PLAYER, owner: 0 });
    return { ally: ally.energy, foe: foe.energy };
  }
  const off = splash(0), on = splash(1);
  assert(off.foe < CLASSES.fighter.energyMax, 'splash hits the enemy in the clump');
  assert(off.ally === CLASSES.fighter.energyMax, 'FF off: same splash never hurts the ally');
  assert(on.ally < CLASSES.fighter.energyMax, 'FF on: same splash hits the ally (toggle works)');
}

// --- 4. First-to-enter-cone priority + refocus. -----------------------------
{
  console.log('\n[first-in-cone priority]');
  const s = duel([
    { cls: 'aaa', team: PLAYER },      // wide 1.1-rad cone, easy to stage
    { cls: 'fighter', team: ENEMY },
    { cls: 'fighter', team: ENEMY },
  ]);
  const [aaa, e1, e2] = s.units;
  aaa.x = 0; aaa.y = 0; aaa.heading = 0; aaa.gunAngle = 0;
  // e1 inside the cone now; e2 far outside, walks in later.
  e1.x = 120; e1.y = 20; e2.x = 120; e2.y = 500;
  s.step();
  assert(aaa.targetId === e1.id, 'first entrant acquired');
  e2.x = 120; e2.y = -20; // now also in cone
  for (let t = 0; t < 30; t++) s.step();
  assert(aaa.targetId === e1.id, 'priority sticks with the FIRST entrant while it stays in cone');
  // Refocus drops the lock; with both in cone, the earlier re-entrant wins next tick.
  // Fixed guns: the cone rides the hull, so re-stage both foes ahead of the nose.
  const fwd = aaa.heading;
  e1.x = aaa.x + Math.cos(fwd) * 120; e1.y = aaa.y + Math.sin(fwd) * 120;
  e2.x = aaa.x + Math.cos(fwd + 0.3) * 120; e2.y = aaa.y + Math.sin(fwd + 0.3) * 120;
  s.command({ type: 'grab', unit: aaa.id });
  s.command({ type: 'refocus' });
  s.step();
  s.step();
  assert(aaa.targetId >= 0, 'refocus re-acquires from current cone entrants');
}

// --- 5. Spread scales with lock quality. ------------------------------------
{
  console.log('\n[lock-scaled spread]');
  const s = duel([{ cls: 'heavy', team: PLAYER }, { cls: 'heavy', team: ENEMY }]);
  const [a, b] = s.units;
  a.x = -150; a.y = 0; a.heading = 0; a.gunAngle = 0;
  b.x = 150; b.y = 0; b.heading = Math.PI; b.gunAngle = Math.PI;
  const spreads = [];
  // Fixed guns: the pilot keeps the nose on the target (held + aimed each tick),
  // and the target is kept dead ahead so turn radius doesn't break the lock.
  s.command({ type: 'grab', unit: a.id });
  for (let t = 0; t < 400; t++) {
    s.command({ type: 'aim', angle: a.heading });
    b.x = a.x + Math.cos(a.heading) * 150; b.y = a.y + Math.sin(a.heading) * 150;
    s.step();
    for (const e of s.events) if (e.type === 'fired' && e.unit === a.id) spreads.push(e.spread);
  }
  assert(spreads.length >= 3, 'duel produced shots (' + spreads.length + ')');
  assert(spreads[0] > 0 && spreads[spreads.length - 1] < spreads[0] * 0.5,
    'spread tightens as lock builds (' + spreads[0].toFixed(3) + ' -> ' + spreads[spreads.length - 1].toFixed(3) + ')');
  assert(spreads[spreads.length - 1] === 0 || spreads[spreads.length - 1] < 0.01, 'full lock -> (near) zero spread');
}

// --- 5a. Arc-entry lock: entry quality frozen, improvement capped, buys aim + rate.
{
  console.log('\n[arc-entry lock]');
  // A held heavy facing +x; one foe parked dead centre of the arc, one at the edge.
  function entry(offsetFrac) {
    const s = duel([{ cls: 'fighter', team: PLAYER }, { cls: 'heavy', team: ENEMY }],
      { lockTimeFull: 1.0 });
    const [a, b] = s.units;
    s.command({ type: 'grab', unit: a.id });
    s.command({ type: 'aim', angle: 0 });
    a.x = 0; a.y = 0; a.heading = 0; a.gunAngle = 0;
    const ang = CLASSES.fighter.coneHalf * offsetFrac;
    b.x = Math.cos(ang) * 150; b.y = Math.sin(ang) * 150; b.heading = ang; // flying straight away inside the arc
    s.step();
    const start = a.lockQ, cap = a.lockCap;
    let peak = 0;
    for (let i = 0; i < 90; i++) {
      s.command({ type: 'aim', angle: 0 });
      // keep the target pinned at its entry bearing so it stays in the arc
      b.x = a.x + Math.cos(ang) * 150; b.y = a.y + Math.sin(ang) * 150;
      s.step();
      peak = Math.max(peak, a.lockQ);
    }
    return { entryQ: a.entryQ, start: start, cap: cap, peak: peak };
  }
  const centre = entry(0.0), edge = entry(0.92);
  assert(centre.entryQ > 0.95 && edge.entryQ < 0.15, 'entry quality frozen at entry: centre ' + centre.entryQ.toFixed(2) + ', edge ' + edge.entryQ.toFixed(2));
  assert(centre.start < centre.peak, 'lock improves while held in the arc (' + centre.start.toFixed(2) + ' -> ' + centre.peak.toFixed(2) + ')');
  assert(Math.abs(centre.peak - 1) < 1e-9, 'centre entry can reach full lock');
  assert(edge.peak <= edge.cap + 1e-9 && edge.peak < 0.45, 'edge entry is capped low (peak ' + edge.peak.toFixed(2) + ')');

  // Fire rate climbs with lock: shot intervals shrink as the lock builds.
  {
    const s = duel([{ cls: 'fighter', team: PLAYER }, { cls: 'heavy', team: ENEMY }], { autoFireFloor: 0 });
    const [a, b] = s.units;
    s.command({ type: 'grab', unit: a.id });
    a.x = 0; a.y = 0; a.heading = 0; a.gunAngle = 0; a.energy = 1e6;
    const ticks = [];
    for (let i = 0; i < 300; i++) {
      s.command({ type: 'aim', angle: 0 });
      b.x = a.x + 150; b.y = a.y; b.energy = 1e6;
      s.step();
      for (const e of s.events) if (e.type === 'fired' && e.unit === a.id) ticks.push(s.tick);
    }
    const first = ticks[1] - ticks[0], last = ticks[ticks.length - 1] - ticks[ticks.length - 2];
    assert(last < first, 'reload shortens as lock builds (' + first + ' -> ' + last + ' ticks between shots)');
  }

  // Leading: against a crossing target, a full lock aims ahead of it, zero lock aims at it.
  {
    function shotAngle(lockQ) {
      // A Grayzer side turret: hull pointing -y, so its +90 deg turret looks along +x.
      const s = duel([{ cls: 'capital', team: PLAYER }, { cls: 'fighter', team: ENEMY }], { lockSpreadMax: 0 });
      const [a, b] = s.units;
      a.x = 0; a.y = 0; a.heading = -Math.PI / 2;
      const g = a.guns[0];
      g.gunAngle = a.heading + g.mount;
      b.x = 200; b.y = 0; b.heading = Math.PI / 2; // crossing across the turret's line of fire
      s.step(); // acquire
      g.lockCap = 1; g.lockQ = lockQ; g.cooldown = 0;
      a.energy = CLASSES.capital.energyMax;
      for (let i = 0; i < 40; i++) {
        if (lockQ === 0) { g.lockQ = 0; g.lockCap = 0; }
        s.step();
        for (const e of s.events) if (e.type === 'fired' && e.unit === a.id && e.gun === 0) return wrapA(g.gunAngle - (a.heading + g.mount));
      }
      return null;
    }
    function wrapA(x) { while (x > Math.PI) x -= 2 * Math.PI; while (x < -Math.PI) x += 2 * Math.PI; return x; }
    const zero = shotAngle(0), full = shotAngle(1);
    assert(zero !== null && full !== null && Math.abs(full - zero) > 0.05, 'full lock leads the target (' + (zero || 0).toFixed(3) + ' vs ' + (full || 0).toFixed(3) + ' rad off the turret line)');
  }
}

// --- 5d. Torpedo bomber: slow shots that wreck capitals. -----------------------
{
  console.log('\n[torpedo bomber]');
  assert(CLASSES.torpedo.projSpeed < Math.min(...Object.keys(CLASSES).filter(k => k !== 'torpedo' && !CLASSES[k].noGuns).map(k => CLASSES[k].projSpeed)),
    'torpedo has the slowest shots in the fleet');
  function hit(targetCls) {
    const s = duel([{ cls: 'torpedo', team: PLAYER }, { cls: targetCls, team: ENEMY }]);
    const v = s.units[1];
    v.x = 0; v.y = 0; v.heading = 0;
    for (const w of v.weak) w.out = true; // keep weak points out of the comparison
    const e0 = v.energy;
    s._detonate({ active: true, x: 0, y: 0, damage: 22, aoe: 28, team: PLAYER, owner: 0, vsCap: CLASSES.torpedo.vsCapital });
    return e0 - v.energy;
  }
  const vsCap = hit('capital'), vsHeavy = hit('heavy');
  const mult = CLASSES.torpedo.vsCapital;
  assert(Math.abs(vsCap - vsHeavy * mult) < 0.01, 'torpedo does ' + mult + 'x to capitals (' + vsCap.toFixed(1) + ' vs ' + vsHeavy.toFixed(1) + ' on a heavy)');
  // Enemy torpedo AI goes for the capital even when a small ship is closer.
  const s = duel([{ cls: 'fighter', team: PLAYER }, { cls: 'capital', team: PLAYER }, { cls: 'torpedo', team: ENEMY }]);
  const [f, cap, tb] = s.units;
  tb.x = 0; tb.y = 0; tb.heading = Math.PI / 2;
  f.x = 0; f.y = -150; cap.x = 0; cap.y = 400;
  for (let i = 0; i < 20; i++) s.step();
  assert(tb.heading > 0, 'enemy torpedo bomber turns toward the capital, not the nearer fighter');
}

// --- 5f. Time to kill: ~3s on small ships, ~10s on a capital. ----------------
{
  console.log('\n[time to kill]');
  // One attacker, nose on, target parked dead centre at 60% range, sustained fire.
  function ttk(att, tgt) {
    const s = new Sim(7, { hazardCount: 0, driftNoise: 0, momentumDrain: 0, autoFireFloor: 0 },
      [{ cls: att, team: PLAYER }, { cls: tgt, team: ENEMY }]);
    const [a, b] = s.units; a.energy = 1e6;
    const d = CLASSES[att].coneRange * 0.6;
    for (let t = 0; t < TICK_RATE * 60; t++) {
      a.x = 0; a.y = 0; a.heading = 0; a.vx = a.vy = 0; if (!CLASSES[att].turret) a.gunAngle = 0;
      b.x = d; b.y = 0; b.heading = Math.PI / 2; b.vx = b.vy = 0;
      // Torpedoes were converted to manually launched weapons after this
      // legacy fixture was written. Exercise the real hold/release controls.
      if (att === 'torpedo') {
        if (!a.ml && a.launchCd <= 0) s.command({ type:'launchHold', unit:a.id });
        else if (a.ml && a.ml.elapsed >= .45) s.command({ type:'launchRelease', unit:a.id });
      }
      s.step();
      if (b.state !== 'alive') return t / TICK_RATE;
    }
    return Infinity;
  }
  const small = ['fighter', 'interceptor', 'bomber', 'heavy', 'aaa', 'torpedo'];
  const gunships = ['fighter', 'interceptor', 'bomber', 'heavy', 'aaa']; // the Grayzer is support now: side turrets, slow fire
  let lo = Infinity, hi = 0;
  for (const a of gunships) for (const t of small) { const v = ttk(a, t); lo = Math.min(lo, v); hi = Math.max(hi, v); }
  assert(lo >= 1.5 && hi <= 4.5, 'small ships die in ~3s (range ' + lo.toFixed(1) + '-' + hi.toFixed(1) + 's)');
  const capT = ['fighter', 'interceptor', 'bomber', 'aaa'].map(a => ttk(a, 'capital'));
  const capAvg = capT.reduce((x, y) => x + y, 0) / capT.length;
  assert(capAvg > 8 && capAvg < 12, 'capital takes ~10s (avg ' + capAvg.toFixed(1) + 's)');
  const torp = ttk('torpedo', 'capital');
  assert(Number.isFinite(torp) && torp < 30, 'manual torpedo launches can defeat a capital in under 30s (' + torp.toFixed(1) + 's)');
}

// --- 5g. Turn radius: no snap turns, bigger ships swing wider. ----------------
{
  console.log('\n[turn radius]');
  // Release a ship with its aim 180 deg behind it: it must not snap round.
  const s = duel([{ cls: 'fighter', team: PLAYER }]);
  const u = s.units[0];
  u.heading = 0;
  s.command({ type: 'grab', unit: 0 });
  s.command({ type: 'aim', angle: Math.PI });
  s.command({ type: 'release' });
  s.step();
  assert(Math.abs(u.heading) < 0.2, 'release does not snap the heading (' + u.heading.toFixed(3) + ' rad after 1 tick)');
  for (let i = 0; i < 90; i++) s.step(); // ~2.3s to come about, well before the arena edge
  assert(Math.abs(Math.abs(wrap(u.heading)) - Math.PI) < 0.05, 'released ship keeps turning until it faces the set direction');
  // Measure each class's real turning circle: hold it in a full turn.
  function circle(cls) {
    const s2 = duel([{ cls: cls, team: PLAYER }]);
    const v = s2.units[0];
    s2.command({ type: 'grab', unit: 0 });
    let minX = Infinity, maxX = -Infinity;
    for (let i = 0; i < TICK_RATE * 40; i++) {
      s2.command({ type: 'aim', angle: v.heading + 1.5 }); // always ask for more turn than it can give
      s2.step();
      minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x);
    }
    return (maxX - minX) / 2;
  }
  const rF = circle('fighter'), rI = circle('interceptor'), rH = circle('heavy'), rC = circle('capital');
  assert(Math.abs(rF - CLASSES.fighter.turnRadius) < 10, 'fighter turns on its radius (' + rF.toFixed(0) + ' vs ' + CLASSES.fighter.turnRadius + ')');
  assert(rI < rF && rF < rH && rH < rC, 'bigger ships turn wider: interceptor ' + rI.toFixed(0) + ' < fighter ' + rF.toFixed(0) + ' < heavy ' + rH.toFixed(0) + ' < capital ' + rC.toFixed(0));
}
function wrap(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }

// --- 5h. AI matches the player's APM. ----------------------------------------
{
  console.log('\n[AI matches player APM]');
  function aiActions(grabEveryTicks) {
    const s = new Sim(SEED, { hazardCount: 0 });
    // Compare like with like: both sides' actions over the last 30s, per minute.
    let aiReaims = 0, playerActs = 0;
    const mine = s.units.filter(u => u.team === PLAYER);
    const T = TICK_RATE * 60, from = T - TICK_RATE * 30;
    for (let t = 0; t < T; t++) {
      if (grabEveryTicks && t % grabEveryTicks === 0) {
        const alive = mine.filter(v => v.state === 'alive');
        const u = alive[(t / grabEveryTicks) % Math.max(1, alive.length)];
        if (u) { s.command({ type: 'grab', unit: u.id }); s.command({ type: 'release' }); if (t >= from) playerActs++; }
      }
      s.step();
      if (t >= from && s.aiPick[ENEMY] >= 0) aiReaims++;
    }
    return { ai: aiReaims * 2, player: playerActs * 2 };
  }
  const slow = aiActions(TICK_RATE * 3), fast = aiActions(TICK_RATE / 2); // 20 vs 120 APM
  assert(fast.ai > slow.ai * 3, 'a faster player faces a faster AI (' + slow.ai + ' -> ' + fast.ai + ' re-aims/min)');
  assert(Math.abs(fast.ai - fast.player) < fast.player * 0.25, 'AI APM tracks the player (AI ' + fast.ai + ' vs player ' + fast.player.toFixed(0) + ')');
  const idle = aiActions(0);
  assert(idle.ai >= 10 && idle.ai < 30, 'idle player still faces a moving AI (' + idle.ai + ' re-aims/min, floor aiApmMin)');
}

// --- 5i. Dodge / refocus on a selected (not held) ship. ------------------------
{
  console.log('\n[selected-ship commands]');
  const s = duel([{ cls: 'fighter', team: PLAYER }, { cls: 'fighter', team: ENEMY }]);
  const [mine, theirs] = s.units;
  const e0 = mine.energy, h0 = mine.heading;
  s.command({ type: 'dodge', unit: mine.id });
  s.step();
  assert(mine.dodgeTimer > 0 && mine.energy < e0, 'dodge works on a selected ship without grabbing it');
  assert(Math.abs(mine.heading - h0) < 1e-9, 'and gives no turn order');
  const t0 = theirs.energy;
  s.command({ type: 'dodge', unit: theirs.id });
  s.step();
  assert(theirs.dodgeTimer === 0 && theirs.energy === t0, "can't dodge the other side's ship");
}

// --- 5j. Click-to-move orders. ------------------------------------------------
{
  console.log('\n[click-to-move orders]');
  const s = duel([{ cls: 'fighter', team: PLAYER }, { cls: 'fighter', team: ENEMY }]);
  const [mine, theirs] = s.units;
  mine.heading = 0; mine.momentum = 0.4;
  s.command({ type: 'order', unit: mine.id, angle: Math.PI / 2 });
  s.step();
  assert(mine.goal === Math.PI / 2 && mine.momentum > 0.99, 'order sets the ship turning toward the point and re-energises it');
  assert(mine.heading > 0 && mine.heading < 0.2, 'turns at its own rate, no snap');
  const hb = theirs.heading;
  s.command({ type: 'order', unit: theirs.id, angle: 1 });
  s.step();
  assert(theirs.goal !== 1, "can't order the other side's ship");
  const apmBefore = s.actions[PLAYER].length;
  s.command({ type: 'order', unit: mine.id, angle: 0 });
  s.step();
  assert(s.actions[PLAYER].length === apmBefore + 1, 'an order counts toward APM');
}

function wrapA2(x) { while (x > Math.PI) x -= 2 * Math.PI; while (x < -Math.PI) x += 2 * Math.PI; return x; }
// --- 5b. Only capitals have turrets. ----------------------------------------
{
  console.log('\n[turrets: capitals only]');
  const s = duel([{ cls: 'fighter', team: PLAYER }, { cls: 'capital', team: PLAYER },
                  { cls: 'fighter', team: ENEMY }]);
  const [f, cap, foe] = s.units;
  f.x = 0; f.y = 0; f.heading = 0; f.gunAngle = 0;
  cap.x = 0; cap.y = 200; cap.heading = 0; cap.gunAngle = 0;
  foe.x = 0; foe.y = 100; // abeam of both: off the fighter's nose, inside capital turret range
  let fighterGunOff = 0;
  for (let t = 0; t < 45; t++) {
    foe.x = 0; foe.y = cap.y - 100; foe.vx = foe.vy = 0; // keep it abeam: off the fighter's nose, beside the Grayzer
    s.step();
    fighterGunOff = Math.max(fighterGunOff, Math.abs(f.gunAngle - f.heading));
  }
  assert(fighterGunOff === 0, 'fighter gun never leaves the hull heading (fixed forward guns)');
  const tg = cap.guns.find(g => g.targetId === foe.id);
  assert(tg && Math.abs(wrapA2(tg.gunAngle - cap.heading)) > 0.3, 'a Grayzer side turret tracks a target off the hull line');
  assert(cap.guns.length === 2 && cap.guns.every(g => Math.abs(Math.abs(g.mount) - Math.PI / 2) < 1e-9 && Math.abs(g.traverse - Math.PI / 4) < 1e-9),
    'Grayzer has two side turrets, each locked to a 90 deg sector');
  // A target dead ahead is outside both side sectors.
  {
    const s3 = duel([{ cls: 'capital', team: PLAYER }, { cls: 'fighter', team: ENEMY }]);
    const [c3, f3] = s3.units;
    c3.x = 0; c3.y = 0; c3.heading = 0;
    for (let t = 0; t < 30; t++) { f3.x = 200; f3.y = 0; f3.vx = f3.vy = 0; s3.step(); }
    assert(c3.guns.every(g => g.targetId === -1), "nothing dead ahead: neither side turret can bear");
    let maxOff = 0;
    for (let t = 0; t < 60; t++) { f3.x = c3.x + 60; f3.y = c3.y + 300; s3.step(); for (const g of c3.guns) maxOff = Math.max(maxOff, Math.abs(wrapA2(g.gunAngle - (c3.heading + g.mount)))); }
    assert(maxOff <= Math.PI / 4 + 1e-6, 'turrets never leave their 90 deg sector');
  }
  for (const k in CLASSES) {
    assert(CLASSES[k].turret === (k === 'capital'), k + (k === 'capital' ? ' has a turret' : ' has no turret'));
  }
}

// --- 5c. Capital weak points. -----------------------------------------------
{
  console.log('\n[capital weak points]');
  function blastAt(localX, localY) {
    const s = duel([{ cls: 'fighter', team: PLAYER }, { cls: 'capital', team: ENEMY }]);
    const cap = s.units[1];
    cap.x = 0; cap.y = 0; cap.heading = 0.7; // rotated hull: weak points must ride with it
    const ur = s.T.unitRadius * CLASSES.capital.size;
    const c = Math.cos(cap.heading), sn = Math.sin(cap.heading);
    const bx = (localX * c - localY * sn) * ur, by = (localX * sn + localY * c) * ur;
    const e0 = cap.energy;
    s._detonate({ active: true, x: bx, y: by, damage: 10, aoe: 20, team: PLAYER, owner: 0 });
    return { s: s, cap: cap, dmg: e0 - cap.energy };
  }
  const plain = blastAt(0.0, 0.0);   // mid-hull, clear of every weak point
  const engine = blastAt(-1.0, 0.0); // right on the engines
  assert(engine.dmg > plain.dmg * 2, 'weak-point hit does crit damage (' + engine.dmg.toFixed(1) + ' vs ' + plain.dmg.toFixed(1) + ')');
  assert(engine.cap.weak.find(w => w.type === 'engine').hp < engine.s.T.weakHp, 'hit wears the weak point down');

  // Knock each one out and check its consequence.
  const s = duel([{ cls: 'fighter', team: PLAYER }, { cls: 'capital', team: ENEMY }]);
  const cap = s.units[1];
  cap.x = 0; cap.y = 0;
  for (const w of cap.weak) { w.hp = 0; w.out = true; }
  const e0 = cap.energy;
  const x0 = cap.x, y0 = cap.y;
  s.step();
  assert(cap.energy < e0, 'breached vents bleed energy');
  const moved = Math.hypot(cap.x - x0, cap.y - y0);
  assert(Math.abs(moved - CLASSES.capital.speed * s.T.engineCripple / TICK_RATE) < 0.01, 'engines out -> crippled speed');
  // Bridge out: fire control damaged, not dead — the turret still tracks and
  // fires, but traverses slower and its lock is capped.
  function traverse(bridgeOut) {
    const s2 = duel([{ cls: 'fighter', team: PLAYER }, { cls: 'capital', team: ENEMY }]);
    const [f2, c2] = s2.units;
    c2.x = 0; c2.y = 0; c2.heading = 0;
    c2.guns[0].gunAngle = c2.heading + c2.guns[0].mount - c2.guns[0].traverse; // start at the far edge of its sector
    if (bridgeOut) for (const w of c2.weak) if (w.type === 'bridge') { w.hp = 0; w.out = true; }
    let fired = 0, first = -1;
    for (let t = 0; t < 120; t++) { // 4s
      f2.x = c2.x + 150 * Math.cos(Math.PI / 2 + 0.6); f2.y = c2.y + 150 * Math.sin(Math.PI / 2 + 0.6); f2.vx = f2.vy = 0; // other side of the sector: must swing ~1.4 rad
      s2.step();
      for (const e of s2.events) if (e.type === 'fired' && e.unit === c2.id) fired++;
      if (first < 0 && s2._inCone(c2, f2, c2.guns[0])) first = t; // tick the barrel first bears on the target
    }
    const g = c2.guns[0];
    return { swung: Math.abs(wrapA2(g.gunAngle - (c2.heading + g.mount))), fired: fired, first: first, lockCap: g.lockCap };
  }
  const ok = traverse(false), hurt = traverse(true);
  assert(hurt.swung > 0.3 && hurt.fired > 0, 'bridge out -> turret still tracks and fires (' + hurt.fired + ' shots)');
  assert(hurt.first > ok.first, 'bridge out -> slower turret: on target at tick ' + hurt.first + ' vs ' + ok.first);
  assert(hurt.lockCap <= s.T.bridgeLockCap + 1e-9, 'bridge out -> lock capped at ' + s.T.bridgeLockCap);
}

// --- 5k. Grayzer battery recharges nearby friendly ships. ----------------------
{
  console.log('\n[Grayzer battery]');
  const s = duel([{ cls: 'capital', team: PLAYER }, { cls: 'fighter', team: PLAYER }, { cls: 'fighter', team: PLAYER }]);
  const [cap, near, far] = s.units;
  cap.x = 0; cap.y = 0; near.energy = 40; far.energy = 40;
  const b0 = cap.battery;
  for (let t = 0; t < TICK_RATE * 2; t++) { near.x = 60; near.y = 0; far.x = 900; far.y = 0; s.step(); }
  assert(near.energy > 40 + 25, 'a ship in range is recharged (' + near.energy.toFixed(0) + ')');
  assert(Math.abs(far.energy - 40) < 1e-6, 'a ship out of range is not');
  assert(cap.battery < b0, 'charging drains the battery (' + b0 + ' -> ' + cap.battery.toFixed(0) + ')');
  near.energy = CLASSES.fighter.energyMax;
  const bLow = cap.battery;
  for (let t = 0; t < TICK_RATE * 2; t++) s.step();
  assert(cap.battery > bLow, 'battery recharges when nobody needs it');
}

// --- 5l. Destroy the Carrier: money, building, salvage, victory. ---------------
{
  console.log('\n[Destroy the Carrier]');
  const s = new Sim(SEED, {}, null, { mode: 'carrier' });
  const carriers = s.units.filter(u => u.cls === 'carrier');
  assert(carriers.length === 2 && s.units.filter(u => u.cls === 'capital').length === 2, 'one carrier and one Grayzer per side');
  const m0 = s.money[PLAYER];
  for (let t = 0; t < TICK_RATE; t++) s.step();
  assert(Math.abs(s.money[PLAYER] - m0 - s.T.incomePerSec) < 0.5, 'earns incomePerSec while the carrier lives');
  const n0 = s.units.length, mb = s.money[PLAYER];
  s.command({ type: 'build', cls: 'fighter' });
  s.command({ type: 'build', cls: 'capital' }); // never buildable
  s.step();
  assert(Math.abs(s.money[PLAYER] - (mb - CLASSES.fighter.cost) - s.T.incomePerSec / TICK_RATE) < 0.5 && s.queue[PLAYER].length === 1, 'build charges the cost and queues; a Grayzer cannot be built');
  let built = null;
  for (let t = 0; t < TICK_RATE * (CLASSES.fighter.buildTime + 1) && !built; t++) { s.step(); for (const e of s.events) if (e.type === 'built' && e.team === PLAYER) built = e; }
  assert(built && s.units.length > n0 && s.units[built.unit].cls === 'fighter', 'carrier builds the ship after its build time');
  const myCar = s.carrierOf(PLAYER), carStart = myCar.energy;
  // carriers never stall even when ignored
  for (let t = 0; t < TICK_RATE * 50; t++) s.step();
  assert(myCar.state === 'alive' && myCar.momentum >= 0.99, 'an ignored carrier never stalls');
  // salvage
  s.wrecks.push({ x: 5000, y: 5000, value: 77, ttl: 30 });
  const fighter = s._spawn('fighter', PLAYER, 0, 0, 0); // fresh ship parked on the wreck spot
  const mS = s.money[PLAYER];
  fighter.x = 5000; fighter.y = 5000;
  s.step();
  assert(s.money[PLAYER] >= mS + 77, 'flying over a wreck salvages its value');
  // AI side builds by itself
  assert(s.units.some(u => u.team === ENEMY && u.id >= n0), 'AI carrier builds ships on its own');
  // victory
  const enemyCar = s.carrierOf(ENEMY);
  s._damage(enemyCar, 1e9, 'test');
  s.step();
  assert(s.winner === PLAYER, 'destroying the enemy carrier wins');
  // snapshot round-trip creates ships built after a client joined
  const snap = JSON.parse(JSON.stringify(s.snapshot([])));
  const c = new Sim(SEED, {}, null, { mode: 'carrier' });
  c.applySnapshot(snap);
  assert(c.units.length === s.units.length && c.units.every((u, i) => u.cls === s.units[i].cls && u.team === s.units[i].team), 'client snapshot creates mid-battle ships');
  assert(c.money[PLAYER] === Math.floor(s.money[PLAYER]) && c.winner === PLAYER, 'snapshot carries money and winner');
  const wrongMode = new Sim(SEED); // a client still on the skirmish roster
  wrongMode.applySnapshot(snap);
  assert(wrongMode.units.every((u, i) => u.cls === s.units[i].cls && u.team === s.units[i].team && u.id === i), 'snapshot repairs a client whose ships are out of step');
}

// --- 5m. Retarget cue: the next lock after a retarget is flagged. -------------
{
  console.log('\n[retarget]');
  const s = duel([{ cls: 'fighter', team: PLAYER }, { cls: 'fighter', team: ENEMY }, { cls: 'fighter', team: ENEMY }]);
  const [a, e1, e2] = s.units;
  const pin = () => { a.x = 0; a.y = 0; a.heading = 0; e1.x = 120; e1.y = 10; e2.x = 120; e2.y = -10; };
  pin(); s.step();
  const first = a.targetId;
  s.command({ type: 'refocus', unit: a.id });
  let flagged = null;
  for (let t = 0; t < 10 && !flagged; t++) { pin(); s.step(); for (const e of s.events) if (e.type === 'locked' && e.unit === a.id) flagged = e; }
  assert(first >= 0 && flagged && flagged.retarget === true, 'a lock taken after a retarget is flagged for the cue');
}

// --- 5n. Shardable architecture: order-independent two-phase tick. -------------
{
  console.log('\n[two-phase tick: order independence]');
  for (const mode of ['skirmish', 'carrier']) {
    const a = new Sim(SEED, {}, null, { mode: mode }), b = new Sim(SEED, {}, null, { mode: mode });
    b._reverseThink = true; // think about ships in the opposite order
    let same = true;
    for (let t = 0; t < 3000 && same; t++) { a.step(); b.step(); if (t % 100 === 99) same = a.stateHash() === b.stateHash(); }
    assert(same && a.stateHash() === b.stateHash(), mode + ': thinking ships in reverse order gives the identical battle (3000 ticks)');
  }
  // Grid neighbour queries match brute force.
  const s = new Sim(SEED, {}, null, { mode: 'carrier' });
  for (let t = 0; t < 600; t++) s.step();
  let ok = true;
  for (const u of s.units) {
    if (u.state !== 'alive') continue;
    const viaGrid = new Set(), brute = new Set();
    s.grid.query(u.x, u.y, 300, id => { const v = s.frame[id]; if (v.alive && Math.hypot(v.x - u.x, v.y - u.y) <= 300) viaGrid.add(id); });
    for (const v of s.frame) if (v.alive && Math.hypot(v.x - u.x, v.y - u.y) <= 300) brute.add(v.id);
    if (viaGrid.size !== brute.size || [...brute].some(id => !viaGrid.has(id))) ok = false;
  }
  assert(ok, 'spatial grid finds exactly the ships brute force finds');
  assert(s.units.every(u => typeof u.owner === 'number' && typeof u.rng === 'function'), 'every ship has an owner and its own RNG stream');
  // Interest management: a filtered snapshot only carries ships near the viewer's.
  const full = s.snapshot([]), near = s.snapshot([], { team: PLAYER, radius: 250 });
  const expect = s.units.filter(u => u.team === PLAYER || s.units.some(m => m.team === PLAYER && m.state === 'alive' && Math.hypot(m.x - u.x, m.y - u.y) <= 250)).map(u => u.id);
  assert(near.units.length < full.units.length && JSON.stringify(near.ids) === JSON.stringify(expect), 'filtered snapshot sends only ships near the viewer (' + near.units.length + ' of ' + full.units.length + ')');
  const viewer = new Sim(SEED, {}, null, { mode: 'carrier' });
  viewer.applySnapshot(JSON.parse(JSON.stringify(full)));
  viewer.applySnapshot(JSON.parse(JSON.stringify(near)));
  assert(viewer.units.filter(u => !u.hidden).length === near.units.length, 'a client hides ships it was not sent');
}

// --- 5o. Beat mode: notes hand ships time slices; cooldowns run on ship time. ---
{
  console.log('\n[beat mode]');
  const { SONGS } = require('./sim.js');
  const s = new Sim(SEED, {}, null, { mode: 'beat', song: 'assault' });
  const byCls = c => s.units.find(u => u.team === PLAYER && u.cls === c);
  const hat = byCls('fighter'), kick = byCls('capital');
  assert(hat.lane === 'hat' && kick.lane === 'kick', 'ships start on their class default lanes');
  for (let t = 0; t < TICK_RATE * 8; t++) s.step();
  assert(hat.shipTime > kick.shipTime * 1.5, 'a busy lane gives its ships more ship-time (hat ' + hat.shipTime.toFixed(1) + 's vs kick ' + kick.shipTime.toFixed(1) + 's in 8s)');
  assert(hat.shipTime < 8 + 1e-6 && kick.shipTime < 8, 'ships only live through the time their notes give them');
  // A frozen ship (no note) neither moves nor reloads.
  const s2 = new Sim(SEED, {}, null, { mode: 'beat', song: 'drift' });
  const f2 = s2.units.find(u => u.team === PLAYER && u.cls === 'fighter');
  f2.lane = 'crash'; // crash plays almost never (once at the very start of the loop)
  for (let t = 0; t < 12; t++) s2.step(); // let that opening slice run out
  const x0 = f2.x, cd0 = f2.cooldown;
  for (let t = 0; t < 20; t++) s2.step();
  assert(f2.activeLeft <= 0 && f2.x === x0 && f2.cooldown === cd0, 'between notes a ship is frozen: no movement, no reloading');
  // Lane command: own ships only, valid lanes only.
  s2.command({ type: 'lane', unit: f2.id, lane: 'keys' });
  const foe = s2.units.find(u => u.team === ENEMY);
  s2.command({ type: 'lane', unit: foe.id, lane: 'crash' });
  s2.command({ type: 'lane', unit: f2.id, lane: 'nope' });
  s2.step();
  assert(f2.lane === 'keys' && foe.lane !== 'crash', 'a side can only put its own ships on lanes');
  // Same battle whichever order ships think in.
  const a = new Sim(SEED, {}, null, { mode: 'beat' }), b = new Sim(SEED, {}, null, { mode: 'beat' });
  b._reverseThink = true;
  for (let t = 0; t < 2000; t++) { a.step(); b.step(); }
  assert(a.stateHash() === b.stateHash(), 'beat mode is order-independent too (2000 ticks)');
  assert(Object.keys(SONGS).length >= 2 && SONGS.assault.share.hat > SONGS.assault.share.kick, 'songs carry per-lane note shares for the planning screen');
}

// --- 6. Dodge: straight line, big energy cost, turn lockout after. ----------
{
  console.log('\n[dodge]');
  const s = duel([{ cls: 'fighter', team: PLAYER }]);
  const u = s.units[0];
  const e0 = u.energy;
  s.command({ type: 'grab', unit: 0 });
  s.command({ type: 'aim', angle: 0 });
  s.step();
  s.command({ type: 'dodge' });
  s.step();
  assert(u.energy === e0 - s.T.dodgeCost, 'dodge costs exactly dodgeCost energy');
  // During the roll: heading must not change even if we aim elsewhere.
  s.command({ type: 'aim', angle: Math.PI / 2 });
  const h0 = u.heading;
  for (let t = 0; t < Math.floor(s.T.dodgeDurSec * TICK_RATE) - 2; t++) s.step();
  assert(u.heading === h0, 'roll is a dead-straight line (aim ignored mid-roll)');
  // After the roll: lockout — still can't turn.
  for (let t = 0; t < 3; t++) s.step();
  assert(u.lockoutTimer > 0, 'turn lockout engaged after the roll');
  const h1 = u.heading;
  s.step(); s.step();
  assert(u.heading === h1, 'aim still ignored during lockout (readable/interceptable)');
  // Lockout expires -> control returns.
  for (let t = 0; t < Math.ceil(s.T.dodgeLockoutSec * TICK_RATE); t++) s.step();
  assert(Math.abs(u.heading - h1) > 0.01, 'control returns after lockout');
}

// --- 7. GATE: neglect visibly costs. ----------------------------------------
// Same battle, two pilots: nobody home vs. a bot that juggles — grabs the
// slowest ship and flings it nose-first at the nearest enemy (fixed guns only
// shoot what the nose points at). Neglect must lose harder and faster.
function battle(seed, useBot, ticks) {
  const sim = new Sim(seed);
  const botRng = mulberry32(seed ^ 0xF00D);
  let shipSeconds = 0;
  for (let t = 0; t < ticks; t++) {
    if (useBot && t % Math.round(1.5 * TICK_RATE) === 0 && sim.aliveCount(PLAYER) > 0) {
      let worst = null;
      for (const u of sim.units) {
        if (u.team !== PLAYER || u.state !== 'alive') continue;
        if (!worst || u.momentum < worst.momentum) worst = u;
      }
      if (worst) {
        sim.command({ type: 'grab', unit: worst.id });
        // Fling at the nearest enemy, jittered.
        let foe = null, fd = Infinity;
        for (const v of sim.units) {
          if (v.team !== ENEMY || v.state !== 'alive') continue;
          const d = Math.hypot(v.x - worst.x, v.y - worst.y);
          if (d < fd) { fd = d; foe = v; }
        }
        const at = foe ? Math.atan2(foe.y - worst.y, foe.x - worst.x) : Math.atan2(-worst.y, -worst.x);
        sim.command({ type: 'aim', angle: at + (botRng() - 0.5) * 0.4 });
        sim.command({ type: 'release' });
      }
    }
    sim.step();
    shipSeconds += sim.aliveCount(PLAYER) / TICK_RATE;
  }
  return { alive: sim.aliveCount(PLAYER), foesLeft: sim.aliveCount(ENEMY), shipSeconds: shipSeconds, energy: sim.teamEnergy(PLAYER) };
}
{
  // One battle is a coin flip at 3-second kills; judge over 10 seeds.
  console.log('\n[GATE: neglect visibly costs]  (6v6, 10 battles x 90s)');
  const N = 10;
  const sum = { n: { ss: 0, wins: 0, foes: 0 }, j: { ss: 0, wins: 0, foes: 0 } };
  for (let i = 1; i <= N; i++) {
    const seed = i * 977;
    for (const [k, bot] of [['n', false], ['j', true]]) {
      const r = battle(seed, bot, 2700);
      sum[k].ss += r.shipSeconds; sum[k].foes += r.foesLeft;
      if (r.foesLeft === 0 && r.alive > 0) sum[k].wins++;
    }
  }
  const fmt = s => 'wins ' + s.wins + '/' + N + ', avg foes left ' + (s.foes / N).toFixed(1) + ', avg ship-seconds ' + (s.ss / N).toFixed(0);
  console.log('    neglected: ' + fmt(sum.n));
  console.log('    juggled:   ' + fmt(sum.j));
  // With wide turns most battles are still going at 90s, so judge by kills.
  const killsN = 6 * N - sum.n.foes, killsJ = 6 * N - sum.j.foes;
  // Ships never stall now, so survival time no longer measures neglect — kills do.
  assert(killsJ >= killsN * 1.5, 'juggling kills far more enemies (' + (killsJ / N).toFixed(1) + ' vs ' + (killsN / N).toFixed(1) + ' per battle)');
}

// --- 8. Pool + soak. --------------------------------------------------------
{
  console.log('\n[pool + soak]');
  const a = new Sim(SEED), b = new Sim(SEED);
  for (let t = 0; t < 50000; t++) { a.step(); b.step(); }
  assert(a.stateHash() === b.stateHash(), '50k-tick combat soak: hashes identical');
  assert(a.poolStats.dropped === 0, 'projectile pool never exhausted (' + a.poolStats.fired + ' fired, 0 dropped)');
  let leaked = 0;
  for (const p of a.projectiles) if (p.active) leaked++;
  assert(leaked <= 8, 'no projectile leak after battle ends (' + leaked + ' in flight)');
}

console.log('\n' + (failures === 0 ? 'ALL TESTS PASSED' : failures + ' FAILURE(S)'));
process.exit(failures === 0 ? 0 : 1);
