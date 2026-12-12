// AMANN ASSAULT - build 80 (step 4A) and build 81 (step 4B): the hand-off harness, the SCENARIOS.  [OURS - gap-fill] A TEST TOOL: never shipped.
//
// A scenario is: a description, the settings it changes, how many planned moves it must produce (expectMoves), what else it expects (expect: crashes, zombies, gatedKills, orphans:
// the auditor FAILs a check for lack of evidence when the thing did not happen), the extra world it needs (world), hooks for virtual workers (the kills), a plan (actions at ticks
// after the traffic starts) and, for the extras that are not HB 10.4 checks, extra rows (rows). Every planned move asks the REAL step 3 coordinator (HB 6.3), which writes the maps;
// the conductor, the virtual workers and the auditor do the rest. Every kill, pause and fault is told to the auditor, which uses it as evidence only.
//   BUILD 80:  steady, balance, drain, moveback ([OURS - gap-fill] a PLANNED move away and back: kept as a hand-off test; the REAL move-back is moveback-crash)
//   BUILD 81:  kill-before-apply, kill-mid-calculate, kill-after-publish, kill-after-ack      HB 10.1 four kill points of one worker (the real conductor detects, the real coordinator's list is copied)
//              slow-worker                 one worker is slow for a while (not dead)
//              zombie                      a worker is paused, its shards move, it is resumed: its late slices must be fenced (check 9)
//              conductor-kill              the active conductor dies; the standby takes over the tick (the real step 3 lease path)       [extra row F1]
//              coordinator-kill            the active coordinator dies; the standby takes the lease and places a planned move           [extra row F2]
//              gated-copy-kill             one copy of a gated service (visibility or collision) dies (check 11)
//              delay-jitter-loss           delay and jitter on slices and acks, and slices lost at the workers
//              orphan                      a worker and the only takeover target of one of its shards die together: the coordinator places the orphan  [extra row F3]
//              move-old-owner-dies         the old owner of a planned move dies at T-1
//              move-new-owner-dies         the new owner of a planned move dies at T
//              moveback-crash              a crash takeover, the worker comes back as a new incarnation, the REAL coordinator.moveBack(shard)     [extra row F4]
// Numbers come from settings (test.fault.*, test.crashDeadTicks, test.fight.*, test.restartAfterTicks, ...): this file holds none. Owner-only experiments have their own aggregate estimate.
'use strict';
const { createFaultInjector } = require('./fault-injector.js');
const { ACK_BASE } = require('../spine/conductor.js');

const wait = ms => new Promise(r => setTimeout(r, ms));
const VICTIM = 'w2', OTHER = 'w1';

// Work that lands on the hand-off itself (change packets due at T-1, T and T+1, a one-off and an input for the moving slots; traffic.aroundTick)
const across = (ctx, slots, at) => (at === undefined || !slots.length ? Promise.resolve() : ctx.world.traffic.aroundTick(slots, at));
const first = g => g('test.moveFirstTick');
const second = g => g('test.moveFirstTick') + g('test.moveGapTicks');
const faultAt = g => g('test.fault.firstTick');                       // relative to the start of the traffic
const killTick = g => g('test.warmupTicks') + g('test.fault.firstTick');  // absolute
const inj = g => createFaultInjector({ get: g, rules: '' });          // only for its hook builders; the world has its own wrapped injector

// every scenario fights: shots, ammo and hull of the fight profile (claims need hits; HB 10.1 load profile). A crash scenario also detects a dead worker sooner.
const FIGHT = g => ({ 'test.shotsPerSecond': g('test.fight.shotsPerSecond'), 'test.ship.ammo': g('test.fight.ammo'), 'test.ship.hull': g('test.fight.hull') });
const CRASH = g => Object.assign(FIGHT(g), { 'test.deadTicks': g('test.crashDeadTicks') });

// A check row that is not one of HB 10.4: an OURS gap-fill measurement
const row = (id, name, threshold, observed, problems) => ({ id, name, threshold, observed, violations: problems.length, list: problems.map(what => ({ check: id, tick: null, worker: null, what })), evidenceProblem: null, na: false, pass: !problems.length });

// The slots of a worker under the version before the newest fence of that worker, and the fence's fromTick; waits for the fence to be in the map
async function takeoverOf(ctx, worker) {
  const g = ctx.world.get, view = ctx.world.auditor.view, end = Date.now() + g('test.coordinatorFailoverMaxMs');
  for (;;) {
    await view.refresh();
    const vs = view.versions();
    for (let i = vs.length - 1; i > 0; i--) {
      const rec = view.record(vs[i]);
      if (rec.workers && rec.workers[worker] && rec.workers[worker].state === 'fenced') return { fromTick: rec.fromTick, slots: view.slotsOwnedBy(vs[i - 1], worker) };
    }
    if (Date.now() >= end) return null;
    await wait(g('test.loadRetryMs'));
  }
}
// work on the takeover itself: packets, one-off and input due at the first ticks of the new owner (the "across a kill" evidence of check 4, and claims arrive by the fight)
const acrossTakeover = (g, worker) => ({ at: faultAt(g) + g('test.crashDeadTicks') + 1, name: 'traffic across the takeover of ' + worker, run: async ctx => {
  const t = await takeoverOf(ctx, worker); if (!t) return { found: false };
  await across(ctx, t.slots, t.fromTick + 1); return { found: true, fromTick: t.fromTick, slots: t.slots.length };
} });

function killScenario(point, what, nth) {
  return { description: 'kill ' + VICTIM + ' ' + what + ' (HB 10.1); the real conductor detects it, the takeover list is copied, the new owners resume from the last good tick',
    settings: CRASH, expectMoves: 0, expect: { crashes: 1 },
    hooks: g => inj(g).killHooks(VICTIM, point, killTick(g), nth === undefined ? undefined : { index: nth }),
    plan: g => [{ at: faultAt(g) - g('test.admitLeadTicks'), name: 'lasting effects due in the kill tick', run: async ctx => {
      const view = ctx.world.auditor.view, slots = view.slotsOwnedBy(view.latestVersion(), VICTIM); await ctx.world.traffic.effectsAt(slots, killTick(g)); return { slots: slots.length };
    } }, acrossTakeover(g, VICTIM)] };
}

// an old or new owner that dies during a planned move: the move becomes a crash takeover, the auditor must not call it a planned move
function moveDeath(who) {
  const oldOwner = who === 'old';
  return { description: 'a planned move of one slot from ' + OTHER + ' to ' + VICTIM + ' while the ' + who + ' owner (' + (oldOwner ? OTHER : VICTIM) + ') dies at ' + (oldOwner ? 'T-1' : 'T') + ': the hand-off becomes a crash takeover',
    settings: CRASH, expectMoves: 0, expect: { crashes: 1 },
    hooks: (g, shared) => inj(g).killHooks(oldOwner ? OTHER : VICTIM, 'before-apply', () => (oldOwner ? shared.fromTick - 1 : shared.fromTick)),
    plan: (g, shared) => [{ at: first(g), name: 'move a slot of ' + OTHER + ' to ' + VICTIM, run: async ctx => {
      const view = ctx.world.auditor.view, v = view.latestVersion(), mine = view.slotsOwnedBy(v, OTHER);
      const withShips = Array.from(ctx.world.traffic.ships.values()).map(s => s.slot).find(s => mine.includes(s));
      ctx.state.slot = withShips === undefined ? mine[0] : withShips;
      const r = await ctx.coordinator.moveSlot(ctx.state.slot, VICTIM); shared.fromTick = r.fromTick; await across(ctx, [ctx.state.slot], r.fromTick); return r;
    } }, acrossTakeover(g, oldOwner ? OTHER : VICTIM)] };
}

const SCENARIOS = {
  steady: {
    description: 'no planned move; a quiet run with joins, leaves, packets, inputs and one-offs',
    settings: FIGHT, expectMoves: 0, plan: () => [],
  },
  balance: {
    description: 'balance by measured slot tick time: the heavy worker gives one slot to the lightest',
    settings: g => Object.assign(FIGHT(g), { 'balance.windowTicks': 0, 'test.shipPlacement': 'w1', 'test.stubCostPerShipMs': g('test.balanceStubCostMs') }), expectMoves: 1,
    plan: g => [
      { at: first(g), name: 'balance', run: async ctx => { const r = await ctx.coordinator.balance(); await across(ctx, r.moved ? [r.slot] : [], r.fromTick); return r; } },
      { at: second(g), name: 'balance', run: async ctx => { const r = await ctx.coordinator.balance(); await across(ctx, r.moved ? [r.slot] : [], r.fromTick); return r; } },
    ],
  },
  drain: {
    description: 'drain one worker to the warm spare (whole shards, same path as a crash takeover)',
    settings: g => Object.assign(FIGHT(g), { 'spares.count': 1 }), expectMoves: 1,
    plan: g => [{ at: first(g), name: 'drain w1', run: async ctx => {
      const view = ctx.world.auditor.view, slots = view.slotsOwnedBy(view.latestVersion(), 'w1');
      const r = await ctx.coordinator.drain('w1'); await across(ctx, slots, r.fromTicks[0]); return r;
    } }],
  },
  moveback: {
    description: 'move one slot away and, later, back to its first worker. [OURS - gap-fill] a PLANNED move away and back (the REAL move-back after a crash is moveback-crash)',
    settings: FIGHT, expectMoves: 2,
    plan: g => [
      { at: first(g), name: 'move a slot of w1 to w2', run: async ctx => {
        const view = ctx.world.auditor.view, v = view.latestVersion(), mine = view.slotsOwnedBy(v, 'w1');
        const withShips = Array.from(ctx.world.traffic.ships.values()).map(s => s.slot).find(s => mine.includes(s));
        ctx.state.slot = withShips === undefined ? mine[0] : withShips;
        const r = await ctx.coordinator.moveSlot(ctx.state.slot, 'w2'); await across(ctx, [ctx.state.slot], r.fromTick); return r;
      } },
      { at: second(g), name: 'move it back to w1', run: async ctx => { const r = await ctx.coordinator.moveSlot(ctx.state.slot, 'w1'); await across(ctx, [ctx.state.slot], r.fromTick); return r; } },
    ],
  },

  'kill-before-apply': killScenario('before-apply', 'before it applies anything in one tick'),
  'kill-mid-calculate': killScenario('mid-calculate', 'in the middle of the calculation of one tick (after its second slot)', 1),
  'kill-after-publish': killScenario('after-publish', 'after its slice and recovery message were published but before its ack'),
  'kill-after-ack': killScenario('after-ack', 'after its ack of one tick'),

  'slow-worker': {
    description: 'one worker is slow for a while (below the dead-worker time): the world waits for it, nothing is lost',
    settings: FIGHT, expectMoves: 0, expect: {},
    hooks: g => inj(g).slowHooks(VICTIM, killTick(g), killTick(g) + g('test.slowTicks'), g('test.slowMs')),
    plan: () => [],
  },

  zombie: {
    description: 'a worker is paused until its shards have moved, then resumed: its late slices are fenced by the map epoch and never used (check 9)',
    settings: CRASH, expectMoves: 0, expect: { crashes: 1, zombies: true },
    plan: g => [
      { at: faultAt(g), name: 'pause ' + VICTIM, run: async ctx => ctx.world.pauseWorker(VICTIM) },
      acrossTakeover(g, VICTIM),
      { at: faultAt(g) + g('test.fault.pauseTicks'), name: 'resume ' + VICTIM, run: async ctx => ctx.world.resumeWorker(VICTIM) },
    ],
  },

  'conductor-kill': {
    description: 'the active conductor dies; the standby takes the lease and the tick on (the real step 3 failover as far as step 3 built it)',
    settings: FIGHT, expectMoves: 0, expect: {}, world: { standbyConductor: true },
    plan: g => [{ at: faultAt(g), name: 'kill the conductor', run: async ctx => { const f = await ctx.world.killConductor(); ctx.state.conductorKill = f; return { tick: f.tick }; } }],
    rows: (ctx, report, g) => {
      const f = ctx.state.conductorKill, facts = report.facts, problems = []; let ms = null;
      if (!f) problems.push('the conductor was never killed');
      else {
        const ticks = Array.from(facts.tickAt.keys()).filter(n => n >= f.tick - 1).sort((x, y) => x - y); // the longest wait between two ticks from the kill on is the failover
        for (let i = 1; i < ticks.length; i++) { const gap = facts.tickAt.get(ticks[i]) - facts.tickAt.get(ticks[i - 1]); if (ms === null || gap > ms) ms = gap; }
        if (ms === null) problems.push('no tick came after the conductor was killed');
        else if (ms > g('test.conductorFailoverMaxMs')) problems.push('the longest wait between two ticks after the kill was ' + Math.round(ms) + ' ms (limit ' + g('test.conductorFailoverMaxMs') + ')');
      }
      if (facts.dupTicks) problems.push(facts.dupTicks + ' tick numbers were announced twice');
      if (facts.missingTicks.length) problems.push('tick numbers skipped: ' + facts.missingTicks.slice(0, g('test.violationListMax')).join(', '));
      return [row('F1', 'conductor failover [OURS - gap-fill]', 'longest wait between ticks after the kill <= ' + g('test.conductorFailoverMaxMs') + ' ms, none twice, none skipped', ms === null ? 'no tick' : Math.round(ms) + ' ms, ' + facts.dupTicks + ' twice, ' + facts.missingTicks.length + ' skipped', problems)];
    },
  },

  'coordinator-kill': {
    description: 'the active coordinator dies; the standby takes its lease (epoch + 1) and places a planned move; checks 1 to 4 and 6 must hold',
    settings: g => Object.assign(FIGHT(g), { 'coordinator.leaseMs': g('test.coordinatorLeaseMs'), 'coordinator.renewMs': g('test.coordinatorRenewMs') }), expectMoves: 1, expect: {}, world: { standbyCoordinator: true },
    plan: g => [
      { at: first(g), name: 'kill the coordinator', run: async ctx => { ctx.state.epochBefore = ctx.world.coordinator.epoch(); const f = await ctx.world.killCoordinator(); ctx.state.coordinatorKill = f; return { tick: f.tick, epoch: ctx.state.epochBefore }; } },
      { at: second(g), name: 'a planned move by the standby', run: async ctx => {
        const c = await ctx.world.activeCoordinator(); ctx.state.after = c ? { id: c === ctx.world.coordinator ? 'first' : 'standby', epoch: c.epoch(), ms: performance.now() - ctx.state.coordinatorKill.at } : null;
        if (!c) return { moved: false, reason: 'NO_ACTIVE_COORDINATOR' };
        const view = ctx.world.auditor.view, mine = view.slotsOwnedBy(view.latestVersion(), OTHER), slot = mine[0];
        const r = await c.moveSlot(slot, VICTIM); await across(ctx, [slot], r.fromTick); return r;
      } },
    ],
    rows: (ctx, report, g) => {
      const a = ctx.state.after, problems = [];
      if (!a) problems.push('no coordinator became active within ' + g('test.coordinatorFailoverMaxMs') + ' ms');
      else {
        if (a.id !== 'standby') problems.push('the killed coordinator is still the active one');
        if (a.epoch <= ctx.state.epochBefore) problems.push('the epoch did not rise (was ' + ctx.state.epochBefore + ', now ' + a.epoch + ')');
        if (a.ms > g('test.coordinatorFailoverMaxMs')) problems.push('the standby took ' + Math.round(a.ms) + ' ms (limit ' + g('test.coordinatorFailoverMaxMs') + ')');
      }
      return [row('F2', 'coordinator failover [OURS - gap-fill]', 'standby active, epoch up, <= ' + g('test.coordinatorFailoverMaxMs') + ' ms', a ? a.id + ' at epoch ' + a.epoch + ' after ' + Math.round(a.ms) + ' ms' : 'none', problems)];
    },
  },

  'gated-copy-kill': {
    description: 'one of two copies of a gated service (visibility or collision) dies; the world stretches by at most service.missTicksHandOut ticks, then runs normally (check 11)',
    settings: FIGHT, expectMoves: 0, expect: { gatedKills: true },
    world: g => ({ pods: { type: g('test.gatedType'), count: g('test.pods') } }),
    plan: g => [{ at: faultAt(g), name: 'kill a gated copy', run: async ctx => { const f = ctx.world.killPod(0); return { tick: f.tick, member: f.member }; } }],
  },

  'delay-jitter-loss': {
    description: 'delay and jitter on slices and acks, and slices lost at the workers (a worker reads a lost slice\'s claims from the recovery stream); no check may break',
    settings: g => Object.assign(FIGHT(g), { 'test.fault.rules': 'combat.slice=' + [g('test.fault.delayMs'), g('test.fault.jitterMs'), g('test.fault.lossShare')].join('/') + ',' + ACK_BASE + '=' + [g('test.fault.delayMs'), g('test.fault.jitterMs'), 0].join('/') }),
    expectMoves: 1, expect: {},
    plan: g => [{ at: first(g), name: 'move a slot of w1 to w2', run: async ctx => {
      const view = ctx.world.auditor.view, mine = view.slotsOwnedBy(view.latestVersion(), OTHER), withShips = Array.from(ctx.world.traffic.ships.values()).map(s => s.slot).find(s => mine.includes(s));
      const slot = withShips === undefined ? mine[0] : withShips;
      const r = await ctx.coordinator.moveSlot(slot, VICTIM); await across(ctx, [slot], r.fromTick); return r;
    } }],
    rows: (ctx, report) => { const s = ctx.world.injector.stats(); const lost = s.lost, delayed = s.delayed;
      return [row('F5', 'bus faults happened [OURS - gap-fill]', 'some messages delayed and some lost', delayed + ' delayed, ' + lost + ' lost', (delayed ? [] : ['no message was delayed']).concat(lost ? [] : ['no message was lost'])) ]; },
  },

  orphan: {
    description: 'a worker and the only takeover target of one of its shards die together: that shard is orphaned and the real coordinator places it (HB 5.1)',
    settings: g => Object.assign(CRASH(g), { 'placement.takeoverListLength': 1 }), expectMoves: 0, expect: { crashes: 2, orphans: 1 },
    hooks: (g, shared) => { const h = { killPoint: (p, n, i, id) => p === 'before-apply' && n === killTick(g) && !!shared.victims && shared.victims.includes(id) };
      return Object.fromEntries(Array.from({ length: g('test.workers') }, (_, i) => ['w' + (i + 1), h])); },
    plan: (g, shared) => [{ at: faultAt(g) - g('test.crashDeadTicks'), name: 'choose the victims: ' + VICTIM + ' and the only target of its first shard', run: async ctx => {
      const view = ctx.world.auditor.view; await view.refresh(); const rec = view.record(view.latestVersion());
      const sid = Object.keys(rec.shards).filter(s => rec.shards[s].owner === VICTIM && !rec.shards[s].orphaned).sort((a, b) => a - b)[0];
      const target = sid === undefined ? undefined : (rec.takeover[sid] || [])[0];
      shared.victims = target === undefined ? [VICTIM] : [VICTIM, target]; return { shard: sid, victims: shared.victims };
    } }, acrossTakeover(g, VICTIM)],
    rows: (ctx, report, g) => {
      const o = report.facts.orphans, problems = [];
      if (!o.length) problems.push('no shard was orphaned (the victims were not the whole takeover list)');
      for (const x of o) {
        if (!x.placedVersion) problems.push('slot ' + x.slot + ' of ' + x.worker + ' was never placed by the coordinator');
        else if (x.R === undefined) problems.push('slot ' + x.slot + ' was placed (map version ' + x.placedVersion + ') but never simulated again');
        else if (x.R - x.detected > g('test.orphanResumeMaxTicks')) problems.push('slot ' + x.slot + ' was simulated again ' + (x.R - x.detected) + ' ticks after detection (limit ' + g('test.orphanResumeMaxTicks') + ')');
      }
      const worst = o.reduce((m, x) => (x.R === undefined ? m : Math.max(m, x.R - x.detected)), 0);
      return [row('F3', 'orphaned shard placed [OURS - gap-fill: HB 5.1 says the coordinator places it, no time limit]', 'placed and simulated within ' + g('test.orphanResumeMaxTicks') + ' ticks', o.length + ' orphaned slots, slowest ' + worst + ' ticks', problems)];
    },
  },

  'move-old-owner-dies': moveDeath('old'),
  'move-new-owner-dies': moveDeath('new'),

  'moveback-crash': {
    description: 'a crash takeover, the dead worker comes back as a new incarnation (warming, then live), and the REAL coordinator.moveBack(shard) gives a shard back (HB 6.5)',
    settings: g => Object.assign(CRASH(g), { 'moveBack.minTicks': g('test.moveBackMinTicks'), 'moveBack.minMs': 0 }), expectMoves: 1, expect: { crashes: 1 },
    hooks: g => inj(g).killHooks(VICTIM, 'before-apply', killTick(g)),
    plan: g => [
      acrossTakeover(g, VICTIM),
      { at: faultAt(g) + g('test.crashDeadTicks') + g('test.restartAfterTicks'), name: 'restart ' + VICTIM + ' as a new incarnation', run: async ctx => { const w = await ctx.world.restartWorker(VICTIM); return { incarnation: w.incarnation }; } },
      { at: faultAt(g) + g('test.crashDeadTicks') + g('test.restartAfterTicks') + g('test.warmTicks'), name: 'the coordinator moves a shard back', run: async ctx => {
        const g2 = ctx.world.get, view = ctx.world.auditor.view, end = Date.now() + g2('test.coordinatorFailoverMaxMs'); let r = { moved: false, reason: 'NOT_TRIED' };
        for (;;) {
          const shards = ctx.coordinator.status().displaced;
          if (shards.length) {
            r = await ctx.coordinator.moveBack(shards[0]);
            if (r.moved) {
              const v = view.latestVersion(), slots = Array.from({ length: g2('slots.count') }, (_, i) => i).filter(i => view.shardOf(v, i) === r.shard);
              await across(ctx, slots, r.fromTick); ctx.state.moveBack = r; return r;
            }
          } else r = { moved: false, reason: 'NOTHING_DISPLACED' };
          if (Date.now() >= end) return r;
          await wait(g2('test.loadRetryMs'));
        }
      } },
    ],
    rows: (ctx, report) => {
      const r = ctx.state.moveBack, problems = [];
      if (!r) problems.push('coordinator.moveBack did not move a shard back');
      else if (r.to !== VICTIM) problems.push('the shard went back to ' + r.to + ', not to ' + VICTIM);
      return [row('F4', 'the real moveBack after a crash takeover', 'a displaced shard returns to its first worker', r ? 'shard ' + r.shard + ' back to ' + r.to + ' (map version ' + r.mapVersion + ')' : 'not moved', problems)];
    },
  },
};

// [OURS - gap-fill] The auto suite is the bounded build 80/81 set. Experiments
// expand into multiple player worlds and have their own aggregate time guard.
function battle(description, extra = {}) {
  return { description, experiment: true, expectMoves: 1, world: {},
    settings: g => ({ 'test.tickMs': g('tick.ms'), 'test.pctInOneArea': Number('100'), ...extra }), // percent
    plan: () => [] };
}
const EXPERIMENTS = {
  'big-battle': battle('One shared spawn area, all pilots firing through real gateways.'),
  'one-target': battle('Every stub ship fires at one common defender.', { 'test.oneTarget': 1 }),
  'ackAfterStore': battle('Compare recovery acknowledgements before and after storage.'),
  'stream-partitions': battle('Measure stream write rates and replica lag in one battle.'),
  'slots-per-move': {
    ...battle('Drain a worker through the coordinator at each configured slot cap.'),
    plan: g => [{ at: g('test.fault.firstTick'), name: 'drain occupied shards', run: ctx => ctx.coordinator.drain(OTHER) }]
  },
  'nats-restart': { ...battle('Owner experiment restarting a dedicated JetStream server mid-battle.'), ownerOnly: true }
};

const automatic = Object.freeze(Object.keys(SCENARIOS));
Object.assign(SCENARIOS, EXPERIMENTS);
module.exports = { automatic, EXPERIMENTS, SCENARIOS, VICTIM, OTHER };
