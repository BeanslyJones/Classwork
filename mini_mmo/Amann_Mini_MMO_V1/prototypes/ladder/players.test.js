'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { setTimeout: delay } = require('node:timers/promises');
const { createPlayers } = require('./players');
const { createWorld } = require('../harness/world');
const { TICK_SUBJECT } = require('../spine/conductor');

for (const mode of ['static', 'scripted', 'bots']) {
  test(mode + ' clients authenticate, join and see admitted ships through the real gateway', async t => {
    const world = await createWorld({ settings: {
      'tick.ms': 75,
      'test.ships': 0,
    } });
    if (!world) return t.skip('no test NATS server with JetStream');
    let players, unsubscribe;
    try {
      await world.start();
      players = await createPlayers(world, { players: 5, shipsPerPlayer: 3, mode, inOneAreaShare: 1, gatewayCopies: 2, validatorCopies: 2 });
      await players.join();
      unsubscribe = world.tickBus.subscribe(TICK_SUBJECT, env => players.tick(env.body.tick));
      await world.startConductors();
      const end = Date.now() + world.get('test.estimateOverheadMs');
      while (Date.now() < end) {
        const stats = players.stats();
        if (stats.frameShipsSeen && (mode === 'static' || [...world.workers.values()].some(worker => worker.metrics().inputsApplied))) break;
        await delay(world.get('test.loadRetryMs'));
      }
      await world.stopConductors();
      const stats = players.stats();
      assert.equal(stats.welcomed, 5);
      assert.equal(stats.joined, 15);
      assert.equal(stats.gateways.length, 2);
      assert.ok(stats.gateways.every(copy => copy.connected > 0 && copy.inputs > 0));
      assert.equal(stats.admissions.reduce((sum, copy) => sum + copy.joined, 0), 15);
      assert.equal(stats.badClientMessages, 0);
      assert.ok(stats.frameShipsSeen > 0, 'gateway frames include ships applied by virtual workers');
      if (mode === 'static') assert.equal(stats.inputsSent, 0);
      else {
        assert.ok(stats.inputsSent > 0);
        assert.ok(stats.validators.some(copy => copy.continuous > 0));
        assert.ok([...world.workers.values()].some(worker => worker.metrics().inputsApplied > 0), 'workers applied validated controls');
      }
    } finally {
      if (unsubscribe) unsubscribe();
      if (players) await players.stop();
      await world.close();
    }
  });
}
