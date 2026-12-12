'use strict';
// Build 68 part 2: differing numbers are named settings (shared/setting-defaults.js).
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const S = require('../shared/setting-defaults.js');
const root = path.join(__dirname, '..');
const src = f => fs.readFileSync(path.join(root, f), 'utf8');

const EXPECT = {
  'tick.ms.min.conductor': 50, 'tick.ms.max.conductor': 400, 'tick.ms.min.recorder': 10, 'tick.ms.max.recorder': 1000,
  'heartbeat.staleMs.table': 3000, 'heartbeat.staleMs.health': 3500,
  'worker.readyWait.recovery.ms': 5000, 'worker.readyWait.firstStart.ms': 7000, 'worker.readyWait.massdrift.ms': 12000,
  'worker.readyWait.live.ms': 12000, 'worker.readyWait.pollMs': 100,
  'tick.phaseTimeoutMs.tickConfig': 2000, 'tick.phaseTimeoutMs.tickConfigFirst': 30000, 'tick.phaseTimeoutMs.playShard': 5000,
  'tick.phaseTimeoutMs.massdrift': 12000, 'tick.phaseTimeoutMs.live': 12000,
  'ship.costFallback.fleetDraft': 600, 'ship.costFallback.salvage': 400, 'weather.leadSteps': 2, 'lock.ringOffset': 8.5,
  'gate.dormantEnabled': 0, 'planet.seed': 42, 'sim.seed': 4242,
  // build 69
  'orbital.window.openMinutes': 20, 'orbital.window.closedMinutes': 20, 'drop.timerSeconds': 0, 'tick.ms': 75, 'seats.max': 8, 'weather.model': 'bandlab',
  // build 70
  'weather.stepMs': 11500, 'weather.planetStepMs': 5000, 'weather.regionStepMs': 750, 'weather.localStepMs': 350, 'weather.cooldownMs': 2800,
  'weather.blendWindowMs': 5000, 'weather.viewFrameExpiryMs': 4000, 'weather.viewFrameExpiryMaxMs': 6000, 'weather.publishMinMs': 1700, 'weather.publishMaxTiles': 64,
  // build 71
  'weather.smooth.enabled': 1, 'weather.smoothDelayMs': 0,
  // build 73
  'roster.teams': 2, 'workers.count': 2,
  // build 74 (spine bus and streams)
  'bus.rpcTimeoutMs': 2000, 'spine.prefix': 'amann.spine', 'streams.partitions': 1, 'streams.storage': 'file', 'streams.retention': 'limits', 'streams.replicas': 1,
  'streams.dedupWindowMs': 120000, 'rawInputs.maxAgeTicks': 133, 'inputs.oneoff.maxAgeTicks': 133, 'inputs.bucket': 'inputs', 'inputs.history': 1,
  'inputs.replicas': 1, 'recovery.keepSlices': 8, 'recovery.replicas': 1, 'changes.maxAgeTicks': 16, 'hotlog.maxAgeMs': 0, 'hotlog.replicas': 1,
  'shardmap.bucket': 'shardmap', 'shardmap.history': 16, 'shardmap.replicas': 1, 'slots.count': 4096, 'slots.hashOffset': 2166136261,
  'slots.hashPrime': 16777619, 'shards.count': 72,
  // build 75 (new conductor)
  'tick.ack.deadTicks': 3, 'tick.gatedRoles': 'workers, collision, visibility', 'tick.maxStretchTicks': 4, 'conductor.leaseMs': 375,
  'conductor.leaseBucket': 'conductor', 'conductor.leaseKey': 'lease', 'conductor.casAttempts': 3,
  // build 76 (inputs, validators, change packets)
  'validator.checks': 'schema, size, rate, ownership', 'validator.durable': 'validators', 'validator.maxInputsPerSec': 40, 'validator.burst': 20,
  'validator.rateWindowMs': 1000, 'validator.rateMaxPlayers': 100000, 'validator.maxPayloadBytes': 2048, 'validator.controlMax': 1,
  'validator.fetchBatch': 64, 'validator.ackWaitMs': 5000, 'validator.maxDeliver': 5, 'validator.nakDelayMs': 200, 'validator.casAttempts': 5,
  'validator.kinds.continuous': 'controls', 'validator.kinds.oneoff': 'dodge, release, refocus, ability',
  'validator.serviceRoutes': 'launch:hangar, dock:hangar, undock:hangar, buy:market, take-station:crew, contract:contracts, join:admission',
  'svcActions.maxAgeTicks': 133, 'anticheat.maxAgeMs': 86400000, 'anticheat.maxMsgs': 1000000,
  'changes.appliedMemoryTicks': 64, 'changes.fetchBatch': 64, 'changes.ackWaitMs': 5000,
  // build 77 (new coordinator)
  'coordinator.leaseMs': 3000, 'coordinator.writeStopShare': 0.5, 'coordinator.leaseBucket': 'coordinator', 'coordinator.leaseKey': 'lease', 'coordinator.renewMs': 1000,
  'coordinator.reconcileMs': 500, 'coordinator.debounceMs': 50, 'coordinator.casAttempts': 5, 'placement.takeoverListLength': 3,
  'placement.takeoverBy': 'shards', 'placement.leadTicks': 2, 'placement.minWorkers': 1, 'placement.workerStaleMs': 3000,
  'placement.loadStaleMs': 5000, 'placement.maxSlotsPerMove': 32, 'spares.count': 1, 'spares.max': 3, 'spares.perWarning': 1, 'spares.promote': 1,
  'moveBack.minTicks': 150, 'moveBack.minMs': 60000, 'moveBack.auto': 1, 'balance.enabled': 1, 'balance.highShare': 0.75, 'balance.windowTicks': 200,
  'balance.moveMaxGapShare': 0.5, 'balance.minGapShare': 0.2, 'placement.services': 'validator, gateway, admission, visibility, collision', 'placement.validator.hosts': 'local',
  'placement.validator.cores': 1, 'placement.validator.copies': 1, 'placement.gateway.hosts': 'local', 'placement.gateway.cores': 1,
  'placement.gateway.copies': 1, 'placement.admission.hosts': 'local', 'placement.admission.cores': 1, 'placement.admission.copies': 1,
  'placement.visibility.hosts': 'local', 'placement.visibility.cores': 1, 'placement.visibility.copies': 0, 'placement.collision.hosts': 'local',
  'placement.collision.cores': 1, 'placement.collision.copies': 0, 'placement.maxCopies': 16, 'placement.restartMaxPerMin': 5,
  'placement.restartWindowMs': 60000, 'placement.copyStaleMs': 3000, 'placement.upgradeTimeoutMs': 30000,
  // build 78 (connection gateways and admission)
  'gateway.maxPlayersPerCopy': 300, 'gateway.frameHz': 13, 'gateway.frameWindowMs': 1000, 'gateway.missingSliceHoldTicks': 3, 'gateway.loadReportMs': 1000,
  'gateway.authTimeoutMs': 5000, 'admission.maxJoinsPerSec': 50, 'admission.burst': 10, 'admission.rateWindowMs': 1000, 'admission.idScheme': 'prefix',
  'admission.shipPrefix': 's', 'admission.idBlock': 1, 'admission.casAttempts': 10, 'admission.casBackoffMs': 5, 'admission.seqBucket': 'admission_seq', 'admission.joinsBucket': 'admission_joins',
  'admission.joinsTtlMs': 3600000, 'admission.durable': 'admission', 'admission.fetchBatch': 16, 'admission.ackWaitMs': 5000, 'admission.maxDeliver': -1,
  'admission.nakDelayMs': 200, 'admission.applyLeadTicks': 2, 'admission.beatMs': 1000,
  // build 79 (service skeleton and worker health watcher)
  'service.missTicksHold': 1, 'service.missTicksHandOut': 2, 'service.silentRestartTicks': 40, 'service.reportEveryTicks': 1, 'service.beatMs': 1000,
  'service.itemWindow': 64, 'service.depthEveryTicks': 13, 'service.concurrency': 1, 'service.workingShare': 0.5, 'service.itemTimeoutMs': 30000, 'service.pullWaitMs': 1000, 'service.maxDeliver': 5, 'service.nakDelayMs': 200,
  'service.loadLimit.queueDepth': 1000, 'service.loadLimit.tickShare': 0.8, 'service.loadLimit.cpuShare': 0.8, 'service.loadSustainTicks': 13,
  'service.forgetTicks': 400, 'service.summaryEveryTicks': 13, 'service.leaseBucket': 'service_leases', 'service.lease.maxMovesPerTick': 1,
  'visibility.partitions': 16, 'collision.partitions': 8, 'cascade.maxNewCopiesPerWindow': 4, 'cascade.windowMs': 60000,
  'cascade.maxRestartShare': 0.25, 'cascade.coolDownTicks': 400, 'cascade.backoffShare': 1, 'cascade.backoffMinCopies': 2, 'copies.globalCap': 2000,
  'workers.max': 64, 'health.baselineWindowTicks': 800, 'health.windowTicks': 40, 'health.minSamples': 40, 'health.minRecentShare': 0.5, 'health.minBaselineMs': 1,
  'health.tailShare': 0.95, 'health.tailFactor': 1.5, 'health.yellowRatio': 1.5, 'health.orangeRatio': 2, 'health.redRatio': 3,
  'health.lateAckShare': 0.9, 'health.lateAckTicks': 10, 'health.missedBeats': 2, 'health.clearTicks': 200, 'health.publishEveryTicks': 13,
  'health.forgetTicks': 800, 'health.allSlowShare': 1, 'health.allSlowMinWorkers': 2, 'health.ingestService': 'validator',
  'health.ingestQueueDepth': 1000, 'health.confirmTicks': 13, 'health.degradeStepTicks': 80, 'health.degradeMaxStep': 3,
  // build 80 (hand-off test harness)
    // Build 82 [OURS - gap-fill] virtual players and scale ladder.
  'scale.rateWindowSec': 5,
  'scale.minShare': 0.4,
  'scale.maxShare': 0.8,
  'scale.startGuessSec': 1,
  'scale.safetyFactor': 2,
  'scale.downShare': 0.4,
  'scale.downSeconds': 60,
  'scale.maxCopies': 16,
  'test.preStartCopies': 0,
  'test.scalingEnabled': 1,
  'test.scaleSampleTicks': 13,
  'test.traceAllBelowPlayers': 1000,
  'test.maxRejectShare': 0,
  'test.rejectReasons': 3,
  'test.streamLagLimitMs': 75,
  'test.oneTarget': 0,
  'test.battlePlayers': 100,
  'test.storeSteps': assert.deepEqual(S.get('test.storeSteps'), [25, 100]) || S.get('test.storeSteps'),
  'test.moveCaps': assert.deepEqual(S.get('test.moveCaps'), [1, 4, 16, 64]) || S.get('test.moveCaps'),
  'test.natsBin': 'nats-server',
  'test.restartPort': 44222,
  'test.cpuPinning': 1,
  'test.validatorBatch': 8,
  'test.validatorInputsPerSec': 450,
  'test.gatewayInputsPerSec': 750,
  'test.gatewayCopies': 2,
  'test.admissionCopies': 1,
  'test.validatorCopies': 2,
  'test.shipsPerPlayer': 3,
  'test.modes': assert.deepEqual(S.get('test.modes'), ['static', 'scripted', 'bots']) || S.get('test.modes'),
  'test.playerSteps': assert.deepEqual(S.get('test.playerSteps'), [5, 25, 50, 100, 250, 500, 1000]) || S.get('test.playerSteps'),
  'test.pctInOneArea': 50,
  'test.botRescanTicks': 10,
  'test.oneoffsPerPlayerPerMin': 12,
  'test.inputTraceShare': 0.05,
  'test.streamSampleTicks': 13,
  'test.handoffOverrunPct': 50,
  'test.inputPathP99Ms': 150,
  'recovery.ackAfterStore': 1, 'test.workers': 4, 'test.slotsCount': 24, 'test.shardsCount': 6, 'test.tickMs': 30, 'test.deadTicks': 6, 'test.leadTicks': 3,
  'test.beatMs': 100, 'test.ticks': 90, 'test.warmupTicks': 6, 'test.settleTicks': 12, 'test.timeoutFactor': 10, 'test.estimateOverheadMs': 10000,
  'test.ownerApprovalOverMin': 5, 'test.msPerMinute': 60000, 'test.mapWaitMs': 1000, 'test.loadWaitMs': 1000, 'test.loadRetryMs': 5, 'test.seed': 4242,
  'test.rngMult': 1664525, 'test.rngInc': 1013904223, 'test.rngModulus': 4294967296, 'test.ships': 36, 'test.shipPlacement': 'spread', 'test.admitLeadTicks': 3,
  'test.admitEveryTicks': 7, 'test.removeEveryTicks': 11, 'test.packetEveryTicks': 3, 'test.inputsPerTick': 3, 'test.oneoffEveryTicks': 5,
  'test.playerSearchLimit': 100000, 'test.ammoPacketRounds': 20, 'test.ship.hull': 100, 'test.ship.ammo': 50, 'test.ship.maxSpeed': 4, 'test.ship.turnRate': 0.2,
  'test.ship.spawnSpread': 400, 'test.shotsPerSecond': 2, 'test.rateWindowMs': 1000, 'test.crossShardFireShare': 0.5, 'test.projectile.ttlTicks': 4,
  'test.projectile.speed': 12, 'test.hitDamage': 7, 'test.stubCostPerShipMs': 0, 'test.balanceStubCostMs': 1, 'test.loadReportEveryTicks': 4, 'test.moveFirstTick': 30,
  'test.moveGapTicks': 25, 'test.minAcrossMoves': 1, 'test.auditDeadlineTicks': 6, 'test.violationListMax': 20, 'test.check1.maxGapTicks': 0, 'test.check2.maxViolations': 0,
  'test.check3.maxViolations': 0, 'test.check4.maxViolations': 0, 'test.handoffMaxBytesPerSlot': 65536, 'test.tickPctTail': 0.99, 'test.takeoverResumeTicks': 2, 'test.takeoverSlowTicks': 5,
  // build 81 (fault injection and HB 10.4 checks 5, 8, 9, 10, 11)
  'test.fault.rules': '', 'test.fault.delayMs': 6, 'test.fault.jitterMs': 6, 'test.fault.lossShare': 0.1, 'test.fault.firstTick': 25, 'test.fault.pauseTicks': 12,
  'test.crashDeadTicks': 3, 'test.sliceWaitMs': 25, 'test.claimKeepTicks': 12, 'test.minHits': 20, 'test.minHitsAcross': 1, 'test.fight.shotsPerSecond': 20,
  'test.fight.ammo': 400, 'test.fight.hull': 24, 'test.minLasting': 1, 'test.minZombieSlices': 1, 'test.check5.maxViolations': 0, 'test.check8.maxViolations': 0,
  'test.check9.maxViolations': 0, 'test.check10.maxViolations': 0, 'test.check11.maxViolations': 0, 'test.timingToleranceTicks': 0.5, 'test.check11.windowTicks': 8,
  'test.check11.normalTicks': 6, 'test.check11.normalToleranceTicks': 1, 'test.pods': 2, 'test.gatedType': 'visibility', 'test.conductorFailoverMaxMs': 2000,
  'test.coordinatorLeaseMs': 600, 'test.coordinatorRenewMs': 100, 'test.coordinatorFailoverMaxMs': 5000, 'test.warmTicks': 3, 'test.restartAfterTicks': 8,
  'test.moveBackMinTicks': 10, 'test.orphanResumeMaxTicks': 40, 'test.slowMs': 45, 'test.slowTicks': 6, 'test.keepMinShips': 2,
};

test('get() returns each default, every name exists, each has a note', () => {
  for (const [name, v] of Object.entries(EXPECT)) {
    assert.equal(S.get(name), v, name);
    assert.equal(S.defaults[name].value, v);
    assert.equal(typeof S.defaults[name].note, 'string'); assert.ok(S.defaults[name].note.length > 10, name);
  }
  assert.deepEqual(Object.keys(S.defaults).sort(), Object.keys(EXPECT).sort(), 'no unlisted settings');
  assert.ok(Object.isFrozen(S) && Object.isFrozen(S.defaults));
});
test('get() throws on an unknown name', () => {
  assert.throws(() => S.get('tick.ms.mni.conductor'), /Unknown setting/);
  assert.throws(() => S.get('toString'), /Unknown setting/);
});
test('the old bare numbers are gone from the sites that now read a setting', () => {
  const has = (f, re) => re.test(src(f));
  assert.ok(!has('02-combat/play-shard-conductor.js', /Math\.max\(50,Math\.min\(400/));
  assert.ok(!has('02-combat/play-shard-conductor.js', /sleep\(5000\)/));
  assert.ok(!has('02-combat/play-shard-conductor.js', /i<50&&ready|j<70&&ready/));
  assert.ok(!has('02-combat/circular/recorder-config.js', /'PLAY_TICK_MS', 75, 10, 1000/));
  assert.ok(!has('02-combat/circular/service-beat.js', /STALE_MS = 3000/));
  assert.ok(!has('02-combat/circular/runtime-host.js', /<3500/));
  assert.ok(!has('02-combat/circular/tick-config.js', /: 2000\)|: 30000\)/));
  assert.ok(!has('02-combat/massdrift-conductor.js', /<12000|sleep\(12000\)/));
  assert.ok(!has('02-combat/live-shard-conductor.js', /\+12000|pause\(12000\)/));
  assert.ok(!has('02-combat/sim.js', /\|\| 600\b|\|\| 400\b|\+ 8\.5\b/));
  assert.ok(!has('shared/wx/planet-weather.js', /LEAD = 1\b/));
  assert.ok(!has('shared/wx/bands-worker.js', /LEAD = 2\b/));
  assert.match(src('shared/wx/bands-worker.js'), /importScripts\([^)]*'\.\.\/setting-defaults\.js'\)/);
  assert.match(src('02-combat/server.js'), /'\/shared\/setting-defaults\.js'/);
  assert.ok(src('02-combat/combat.html').indexOf('setting-defaults.js') < src('02-combat/combat.html').indexOf('<script src="sim.js">'));
});
test('weather lead: planet weather and the band worker read the same setting', () => {
  assert.match(src('shared/wx/planet-weather.js'), /get\('weather\.leadSteps'\)/);
  assert.match(src('shared/wx/bands-worker.js'), /get\('weather\.leadSteps'\)/);
});
test('Dormant tier is off by default; forcing gate.dormantEnabled=1 brings it back (both gating paths)', () => {
  const run = force => {
    const k = require.resolve('../shared/setting-defaults.js'), simK = require.resolve('./sim.js');
    const saved = require.cache[k].exports, savedSim = require.cache[simK];
    delete require.cache[simK];
    if (force) require.cache[k].exports = Object.freeze({ defaults: S.defaults, get: n => n === 'gate.dormantEnabled' ? 1 : S.get(n) });
    try {
      const { Sim } = require('./sim.js'); const out = [];
      for (const gf of [0, 1]) {
        const sim = new Sim(4242, { hazardCount: 0 }, null, { mode: 'stress', count: 120 });
        sim.T.gateField = gf; sim.T.gateReducedDist = 150; sim.T.gateDormantDist = 300;
        let t1 = 0, t2 = 0;
        for (let i = 0; i < 40; i++) { sim.step(); for (const u of sim.units) { if (u.tier === 1) t1++; if (u.tier === 2) t2++; } }
        out.push({ t1, t2 });
      }
      return out;
    } finally { require.cache[k].exports = saved; delete require.cache[simK]; if (savedSim) require.cache[simK] = savedSim; }
  };
  const off = run(false), on = run(true);
  for (let i = 0; i < 2; i++) {
    assert.equal(off[i].t2, 0, 'no Dormant ships by default');
    assert.ok(on[i].t2 > 0, 'Dormant ships exist when switched on');
    assert.equal(off[i].t1, on[i].t1 + on[i].t2, 'far ships are Reduced instead of Dormant');
  }
});
