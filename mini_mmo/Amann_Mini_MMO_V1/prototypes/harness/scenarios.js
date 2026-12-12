// AMANN ASSAULT - build 80 (step 4A): the hand-off harness, the SCENARIOS.  [OURS - gap-fill] A TEST TOOL: never shipped.
//
// Each scenario is a name, the settings it changes, how many planned moves it must produce, and a plan: actions at ticks after the traffic starts.
// Every action asks the REAL step 3 coordinator for a planned move (HB 6.3), which writes the maps; the conductor, the virtual workers and the auditor do the rest.
//   steady     no move at all: the checks must hold on a quiet run (and the report shows the baseline)
//   balance    one worker holds every ship and REPORTS a heavy load; the coordinator moves a slot to the lightest worker (HB 6.3 balance by slot tick time)
//   drain      one worker is drained to the warm spare, whole shards at once (HB 6.1 "a whole-shard planned move", 6.4)
//   moveback   one slot goes to another worker and later back to the first one. [OURS - gap-fill] MassDrift's move-back follows a CRASH takeover (the
//              coordinator's moveBack(shard) needs a fenced worker), which is build 81; here the same hand-off path runs the other way by a planned slot move
// Numbers come from settings: test.moveFirstTick, test.moveGapTicks, test.balanceStubCostMs.
'use strict';

// Work that lands on the hand-off itself (change packets due at T-1, T and T+1, a one-off and an input for the moving slots; traffic.aroundTick)
const across = (ctx, slots, at) => (at === undefined ? Promise.resolve() : ctx.world.traffic.aroundTick(slots, at));
const first = g => g('test.moveFirstTick');
const second = g => g('test.moveFirstTick') + g('test.moveGapTicks');

const SCENARIOS = {
  steady: {
    description: 'no planned move; a quiet run with joins, leaves, packets, inputs and one-offs',
    settings: () => ({}), expectMoves: 0, plan: () => [],
  },
  balance: {
    description: 'balance by measured slot tick time: the heavy worker gives one slot to the lightest',
    settings: g => ({ 'balance.windowTicks': 0, 'test.shipPlacement': 'w1', 'test.stubCostPerShipMs': g('test.balanceStubCostMs') }), expectMoves: 1,
    plan: g => [
      { at: first(g), name: 'balance', run: async ctx => { const r = await ctx.coordinator.balance(); await across(ctx, r.moved ? [r.slot] : [], r.fromTick); return r; } },
      { at: second(g), name: 'balance', run: async ctx => { const r = await ctx.coordinator.balance(); await across(ctx, r.moved ? [r.slot] : [], r.fromTick); return r; } },
    ],
  },
  drain: {
    description: 'drain one worker to the warm spare (whole shards, same path as a crash takeover)',
    settings: () => ({ 'spares.count': 1 }), expectMoves: 1,
    plan: g => [{ at: first(g), name: 'drain w1', run: async ctx => {
      const view = ctx.world.auditor.view, slots = view.slotsOwnedBy(view.latestVersion(), 'w1');
      const r = await ctx.coordinator.drain('w1'); await across(ctx, slots, r.fromTicks[0]); return r;
    } }],
  },
  moveback: {
    description: 'move one slot away and, later, back to its first worker',
    settings: () => ({}), expectMoves: 2,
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
};

module.exports = { SCENARIOS };
