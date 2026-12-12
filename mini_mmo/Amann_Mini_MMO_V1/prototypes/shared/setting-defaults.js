// AMANN ASSAULT - build 68 part 2: every number that used to differ between places is its OWN named setting.
// Each default equals the value the code had before (no behaviour change), except three owner-approved changes:
//   weather.leadSteps 2 (WX-102), gate.dormantEnabled 0 (CMB-103), lock.ringOffset comment fixed (CMB-104).
// Rule: code calls AmannSettings.get('name') at start-up or at use time. It never copies the number.
// get() throws on an unknown name so a typo fails loudly.
// Build 69 [OURS - gap-fill]: every entry has a scope ('live' = a change applies at once, 'restart' = needs a restart,
//   'newWorld' = needs a new world) and may carry min/max (numbers). shared/settings-registry.js (Node only) holds the
//   live values; AmannSettings.bind(registry) makes get() ask the registry first. The browser never binds, so it keeps defaults.
// Build 70 [OURS - gap-fill]: an entry may carry choices (a list of allowed strings); the registry rejects any other value.
// Loads in Node (require), in the browser (window.AmannSettings) and in a Web Worker (importScripts; `self` is the worker).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AmannSettings = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  // scope: 'live' | 'restart' | 'newWorld' (default 'restart' when unsure). min/max apply to numbers only.
  const d = (value, note, scope, lim) => Object.freeze(Object.assign({ value, note, scope: scope || 'restart' }, lim || {}));
  const defaults = Object.freeze({
    'tick.ms.min.conductor': d(50, 'Shortest battle tick the play conductor accepts (PLAY_TICK_MS is clamped to this range).'),
    'tick.ms.max.conductor': d(400, 'Longest battle tick the play conductor accepts.'),
    'tick.ms.min.recorder': d(10, 'Shortest tick length the recorder accepts when it sizes restore-point spacing. Differs from the conductor range on purpose until the owner decides (OPS-102).'),
    'tick.ms.max.recorder': d(1000, 'Longest tick length the recorder accepts.'),
    'heartbeat.staleMs.table': d(3000, 'Service table: a role whose heartbeat is older than this is shown as missing (circular/service-beat.js).'),
    'heartbeat.staleMs.health': d(3500, 'Runtime host health check: cargo or journal heartbeat older than this refuses work (circular/runtime-host.js).'),
    'worker.readyWait.recovery.ms': d(5000, 'How long the play conductor waits for workers to say hello during a recovery (was 50 tries x 100 ms).'),
    'worker.readyWait.firstStart.ms': d(7000, 'How long the play conductor waits for workers on first start (was 70 tries x 100 ms).'),
    'worker.readyWait.massdrift.ms': d(12000, 'How long the MassDrift conductor waits for its workers.'),
    'worker.readyWait.live.ms': d(12000, 'How long the live-shard conductor waits for its workers.'),
    'worker.readyWait.pollMs': d(100, 'Pause between hello messages while waiting for workers; tries = wait / pollMs.'),
    'tick.phaseTimeoutMs.tickConfig': d(2000, 'Default wait for a phase ack in circular/tick-config.js (AMANN_ACK_TIMEOUT_MS overrides).'),
    'tick.phaseTimeoutMs.tickConfigFirst': d(30000, 'The same wait for the first tick after a start or recovery (AMANN_ACK_FIRST_TIMEOUT_MS overrides).'),
    'tick.phaseTimeoutMs.playShard': d(5000, 'Phase ack wait in the play-shard conductor.'),
    'tick.phaseTimeoutMs.massdrift': d(12000, 'Phase ack wait in the MassDrift conductor.'),
    'tick.phaseTimeoutMs.live': d(12000, 'Tick ack wait in the live-shard conductor.'),
    'ship.costFallback.fleetDraft': d(600, 'Fleet Battle draft price for a class that has no cost (ECO-102).', 'live'),
    'ship.costFallback.salvage': d(400, 'Salvage base value for a class that has no cost. Real salvage will later be a share of the ship value (ECO-102, design open).', 'live'),
    'weather.leadSteps': d(2, 'Weather maps sent this many steps ahead; planet weather and Band Lab both use it (WX-102). Planet weather was 1 before build 68 part 2.'),
    'lock.ringOffset': d(8.5, 'Units the health ring sits outside the icon: inside it a lock is 100%. Later this comes from each ship hull radius (CMB-104).', 'live'),
    'gate.dormantEnabled': d(0, 'LEGACY: 1 lets far ships go Dormant (tier 2, never fires). 0 (default) keeps them Reduced (tier 1). Owner decision CMB-103.', 'live'),
    'planet.seed': d(42, 'Seed of the planet weather shape (server.js, AMANN_PLANET_SEED overrides). Different job from sim.seed: planet shape vs battle random numbers. Documentation only; not read through get().', 'newWorld'),
    'sim.seed': d(4242, 'Seed of the battle random numbers (play-shard-conductor.js, massdrift-worker.js). Different job from planet.seed: planet shape vs battle random numbers. Documentation only; not read through get().', 'newWorld'),
    // build 69: names that were still baked in (owner SRT-101/SRT-102 for drop.timerSeconds)
    'orbital.window.openMinutes': d(20, 'Minutes the orbital sortie window stays open (circular/sortie.js RULES.windowSeconds = this x 60).', 'live', { min: 1, max: 1440 }),
    'orbital.window.closedMinutes': d(20, 'Minutes the orbital sortie window stays closed (circular/sortie.js RULES.closedSeconds = this x 60).', 'live', { min: 1, max: 1440 }),
    'drop.timerSeconds': d(0, 'Drop countdown in seconds; 0 = off. Defined only: nothing reads it yet (owner SRT-101, SRT-102).', 'live', { min: 0, max: 86400 }),
    'tick.ms': d(75, 'Battle tick length in ms (PLAY_TICK_MS default). Defined; the loops still read their own env var, clamped by the tick.ms.min/max settings.', 'restart', { min: 10, max: 1000 }),
    'seats.max': d(8, 'Pilot seats a world has unless AMANN_MAX_SEATS says otherwise (was SEAT_LIMIT_DEFAULT in shared/constants.js).', 'restart', { min: 2, max: 256 }),
    // build 70: weather rates. Defaults equal the old hard-coded values. 'live' = the clock re-reads it every cycle.
    'weather.model': d('bandlab', 'Which weather model the server runs: bandlab (default, Band Lab planet bands), blobSky (the older blob sky), stormLab or geo (geographic weather as the combat effect). Read by server.js (band maps start only for bandlab) and geographic-weather.js (geo). Nothing is deleted (BO 2.6); the other models stay wired as before.', 'restart', { choices: ['bandlab', 'blobSky', 'stormLab', 'geo'] }),
    'weather.stepMs': d(11500, 'Wall time of one planet-band weather step in ms (one rad map per step); independent of tick.ms. Was derived as round(1000 x dt 0.5 x 23). Read when the planet-weather thread starts.', 'restart', { min: 50, max: 600000 }),
    'weather.planetStepMs': d(5000, 'How often the geo planet state advances, ms (was PLANET_MS in shared/wx/geo/services.js). The clock re-reads it each cycle. Planet state stays fresh for 3 of these.', 'live', { min: 10, max: 600000 }),
    'weather.regionStepMs': d(750, 'Geo regional (middle) weather tick, ms (was REGIONAL_TICK.default; env WX_REGION_MS overrides and then fixes it). Re-read each cycle unless fixed by env or a timing message.', 'live', { min: 350, max: 4000 }),
    'weather.localStepMs': d(350, 'Geo local tile weather tick, ms (was LOCAL_TICK.default; env WX_LOCAL_MS overrides and then fixes it). Re-read each cycle unless fixed by env or a timing message.', 'live', { min: 16, max: 4000 }),
    'weather.cooldownMs': d(2800, 'How long a geo tile or detonation effect lingers after its last user, ms (was COOLDOWN_MS). Read each time a tile is touched.', 'live', { min: 0, max: 600000 }),
    'weather.blendWindowMs': d(5000, 'Span over which one planet state blends into the next (state.from to state.to), ms. Was tied to the planet step; now its own setting with the same default. Staleness still counts in planet steps.', 'live', { min: 10, max: 600000 }),
    'weather.viewFrameExpiryMs': d(4000, 'A regional weather frame is shown for at least this long, ms, and for this long when the frame carries no validity of its own (was 4000 in shared/wx/geo/view.js, services.js and server.js). The browser reads the default.', 'live', { min: 100, max: 600000 }),
    'weather.viewFrameExpiryMaxMs': d(6000, 'Longest a regional weather frame is shown, ms (was 6000 in shared/wx/geo/view.js and server.js). The browser reads the default.', 'live', { min: 100, max: 600000 }),
    'weather.publishMinMs': d(1700, 'The regional visual is republished at least this often even when nothing changed, ms (was 1700 in services.js). This is the publish rate floor; there is no maxHz literal in the code.', 'live', { min: 0, max: 600000 }),
    'weather.publishMaxTiles': d(64, 'Most tiles in one weather bus message or request batch (was BATCH 64 in shared/wx/geo/protocol.js). This is the publish size; there is no byte limit in the code.', 'live', { min: 1, max: 4096 }),
    // build 71 [OURS - gap-fill]: client weather smoothing (shared/wx/smooth-frames.js). The browser reads the defaults.
    'weather.smooth.enabled': d(1, 'Client weather smoothing: 1 = blend the previous and current server frame by server time, 0 = old behaviour (show each frame as it arrives). Read by shared/wx/geo/view.js.', 'live', { min: 0, max: 1 }),
    'weather.smoothDelayMs': d(0, 'How far behind server time the weather is drawn, ms, so the screen can blend two real frames. 0 = one step of the layer (middle weather.regionStepMs, local weather.localStepMs).', 'live', { min: 0, max: 600000 }),
    // build 73 [OURS - gap-fill]: open-roster caps (WO 13 "open roster"; owner step 2 plan, Build 73). Read at start-up only.
    'roster.teams': d(2, 'Teams a seat is dealt to: team = seat mod roster.teams (2 = even seats blue, odd seats red, the old seat & 1). Seats, commands, ship dealing and the distance-map gating follow it. The combat rules for a third side (spawn side, per-side money, build queue, AI budget, human/AI flag) are not designed yet: above 2, seat dealing and a plain circular world are tested, nothing more (design open).', 'restart', { min: 2, max: 64 }),
    'workers.count': d(2, 'Battle workers the play conductor starts (AMANN_WORKERS overrides). Read once at start-up by circular/scale.js; every worker-count loop (conductor, coordinator, recorder, checkpoints) follows it. 2 is the tested default; 1 and 3 restore in roster-caps.test.js.', 'restart', { min: 1, max: 16 }),
    // build 74 (step 3A) [OURS - gap-fill unless marked MD]: the spine bus and its streams (prototypes/spine/). Read at start-up.
    'bus.rpcTimeoutMs': d(2000, 'Spine bus: default wait for a request/reply and for a pull from a stream (build 74; same value as RPC_TIMEOUT_MS in shared/constants.js, kept as its own setting so the spine can differ).', 'restart', { min: 100, max: 60000 }),
    'spine.prefix': d('amann.spine', 'Subject prefix of every new spine subject, stream and bucket (dots become underscores in stream and bucket names), so the new streams never meet the old game (amann.assault). Dot-separated letters, digits, _ and -.', 'restart'),
    'streams.partitions': d(1, 'MD: one stream per purpose. Above 1 each stream is split into this many streams with partitioned subject suffixes (p<k>). Raise it only when a measurement shows one stream leader is the limit (WO 13n.1, HB 4).', 'restart', { min: 1, max: 64 }),
    'streams.storage': d('file', 'Storage of the spine streams: file (default, no per-message sync; HB 4.1) or memory (tests only).', 'restart', { choices: ['file', 'memory'] }),
    'streams.retention': d('limits', 'Retention policy of the raw-inputs, one-off and hot-log streams (limits, interest or workqueue). Recovery and changes always use limits: their keep rules are per-subject and age limits.', 'restart', { choices: ['limits', 'interest', 'workqueue'] }),
    'streams.replicas': d(1, 'JetStream replicas of the streams that have no replica setting of their own (1 on one dev server, 3 in production).', 'restart', { min: 1, max: 5 }),
    'streams.dedupWindowMs': d(120000, 'Window in which JetStream drops a repeated Nats-Msg-Id on a stream (durable publish dedup, ARC-078). Value events need ids that repeat only inside this window.', 'restart', { min: 1000, max: 86400000 }),
    'rawInputs.maxAgeTicks': d(133, 'Unvalidated raw inputs expire after this many ticks (same as inputs.oneoff.maxAgeTicks; MD gives no figure).', 'restart', { min: 1, max: 100000 }),
    'inputs.oneoff.maxAgeTicks': d(133, 'Unapplied one-off ship commands expire after this many ticks (about 10 s at 75 ms ticks; HB 4.2).', 'restart', { min: 1, max: 100000 }),
    'inputs.bucket': d('inputs', 'Key-value bucket of the inputs store, key <slotId>.<shipId> (HB 4.2, ARC-077). The spine prefix is put in front.', 'restart'),
    'inputs.history': d(1, 'Versions kept per input key; 1 = the latest input wins (HB 4.2).', 'restart', { min: 1, max: 64 }),
    'inputs.replicas': d(1, 'Replicas of the inputs bucket (1 dev, 3 prod; HB 4.2).', 'restart', { min: 1, max: 5 }),
    'recovery.keepSlices': d(8, 'MD: the recovery stream keeps this many slices per subject (max_msgs_per_subject), one subject per shard (ARC-030). HB 9 calls this recovery.slicesPerSubject; the owner brief for build 74 names it keepSlices.', 'restart', { min: 1, max: 1000 }),
    'recovery.replicas': d(1, 'Replicas of the recovery stream (1 dev, 3 prod; HB 4.1).', 'restart', { min: 1, max: 5 }),
    'changes.maxAgeTicks': d(16, 'Change packets are kept this many ticks; must exceed recovery.keepSlices so a new owner can replay what the old one missed (HB 4.4).', 'restart', { min: 1, max: 100000 }),
    'hotlog.maxAgeMs': d(0, 'Hot-log events older than this many ms are dropped; 0 = keep until the owner decides a limit (money and items count only once saved, CR-15).', 'restart', { min: 0, max: 315360000000 }),
    'hotlog.replicas': d(1, 'Replicas of the hot-log stream (1 dev, 3 prod).', 'restart', { min: 1, max: 5 }),
    'shardmap.bucket': d('shardmap', 'Key-value bucket that holds the shard map (key shards) and the slot map (key slots), HB 3.3. The spine prefix is put in front.', 'restart'),
    'shardmap.history': d(16, 'Map versions kept in the shardmap bucket (HB 4.3).', 'restart', { min: 1, max: 64 }),
    'shardmap.replicas': d(1, 'Replicas of the shardmap bucket (1 dev, 3 prod; HB 4.3).', 'restart', { min: 1, max: 5 }),
    'slots.count': d(4096, 'Number of slots a world is hashed into ("a few thousand", WO 13m.1). Changing it re-maps every player, so it is a new-world setting.', 'newWorld', { min: 1, max: 1048576 }),
    'slots.hashOffset': d(2166136261, 'FNV-1a 32-bit offset basis of the player-to-slot hash (slot = hash(playerId) mod slots.count). Changing it reshuffles every player.', 'newWorld', { min: 0, max: 4294967295 }),
    'slots.hashPrime': d(16777619, 'FNV-1a 32-bit prime of the player-to-slot hash. Changing it reshuffles every player.', 'newWorld', { min: 1, max: 4294967295 }),
    'shards.count': d(72, 'Number of shards, the placement groups of slots (MD example 72; HB 3.1). A crash moves whole shards.', 'restart', { min: 1, max: 4096 }),
    // build 75 (step 3B) [OURS - gap-fill unless marked MD]: the new conductor (prototypes/spine/conductor.js).
    'tick.ack.deadTicks': d(3, 'A gated member that has not acked a tick this many tick lengths after its start is dead (HB 5.2: 3 = 225 ms at 75 ms ticks). Until then the tick is only late and the world waits (MD slowdown, ARC-076). Owner 13l.1.', 'live', { min: 1, max: 1000 }),
    'tick.gatedRoles': d('workers, collision, visibility', 'Roles whose acks the conductor waits for, comma separated (MD 3; owner 13o, ARC-005). Validators, gateways and helper services never gate the tick. Read at start-up.', 'restart'),
    'tick.maxStretchTicks': d(4, 'Alarm when one tick takes longer than this many tick lengths (HB 9). The conductor only raises the event and counts it; judging health belongs to the health watcher.', 'live', { min: 1, max: 1000 }),
    'conductor.leaseMs': d(375, 'The active conductor renews its lease at every tick start; a standby takes over when it has seen no tick start and no lease change for this long (X-01, ARC-004). Must be longer than (tick.ack.deadTicks + 1) x tick.ms, else a slow tick looks like a dead conductor. 375 = 5 ticks at 75 ms.', 'restart', { min: 10, max: 600000 }),
    'conductor.leaseBucket': d('conductor', 'Key-value bucket that holds the conductor lease. The spine prefix is put in front.', 'restart'),
    'conductor.leaseKey': d('lease', 'Key of the conductor lease record { holder, tick, lastGoodTick, renewedAt } in the lease bucket.', 'restart'),
    'conductor.casAttempts': d(3, 'Times the conductor re-reads the shard map and tries its takeover write again after a stale revision (someone else changed the map). After that it gives up and raises an event; the next tick tries again for members still dead.', 'live', { min: 1, max: 100 }),
    // build 76 (step 3C) [OURS - gap-fill unless marked MD]: inputs, validators, one-offs and change packets (prototypes/spine/inputs.js, changes.js).
    'validator.checks': d('schema, size, rate, ownership', 'Ordered pre-checks every raw input passes before it is accepted, comma separated (WO 13p, HB 4.2). Known: schema (envelope body valid, kind known), size (payload byte cap), rate (per-player token bucket), ownership (player owns the ship), range (control values within +-validator.controlMax). A rejected input goes to anticheat.rejected with the failed check as the reason. Read when a validator copy starts.', 'restart'),
    'validator.durable': d('validators', 'Name of the ONE durable pull consumer all validator copies share on the raw-inputs stream, so each input goes to exactly one copy (MD NATS 10:31, table s3b). The spine prefix is put in front.', 'restart'),
    'validator.maxInputsPerSec': d(40, 'Rate check: inputs one player may send per rate window, refilled continuously (token bucket). Each validator copy keeps its own buckets, so the limit is per copy (the validator is stateless). Client sends about one control input per tick (13 a second at 75 ms ticks).', 'restart', { min: 1, max: 100000 }),
    'validator.burst': d(20, 'Rate check: bucket size, the most inputs a player may send at once before the rate applies.', 'restart', { min: 1, max: 100000 }),
    'validator.rateWindowMs': d(1000, 'Length in ms of the window validator.maxInputsPerSec counts over (one second by default).', 'restart', { min: 10, max: 600000 }),
    'validator.rateMaxPlayers': d(100000, 'Most per-player rate buckets one validator copy keeps; above it the idle (full) buckets are dropped.', 'restart', { min: 1, max: 100000000 }),
    'validator.maxPayloadBytes': d(2048, 'Size check: largest input payload in bytes (JSON). Larger inputs are rejected as oversize.', 'restart', { min: 16, max: 8388608 }),
    'validator.controlMax': d(1, 'Range check: continuous controls (steer, throttle, aim) must be numbers between -this and +this.', 'restart', { min: 0.001, max: 1000000 }),
    'validator.fetchBatch': d(64, 'Raw inputs one validator copy holds at once from the shared consumer (pull batch). A bigger batch means fewer round trips; copies still share the stream.', 'restart', { min: 1, max: 100000 }),
    'validator.ackWaitMs': d(5000, 'How long an unacked raw input waits before JetStream gives it to another validator copy (MD NATS 11:06: "if one fails to acknowledge"). Must exceed one input\'s handling time.', 'restart', { min: 100, max: 600000 }),
    'validator.maxDeliver': d(5, 'Deliveries of one raw input before JetStream stops redelivering it (a poison input).', 'restart', { min: 1, max: 1000 }),
    'validator.nakDelayMs': d(200, 'When the downstream write of an input failed, ask JetStream to redeliver it after this long.', 'restart', { min: 0, max: 600000 }),
    'validator.casAttempts': d(5, 'Times a validator retries the inputs-store write when the key changed under it (compare-and-set on the revision).', 'restart', { min: 1, max: 1000 }),
    'validator.kinds.continuous': d('controls', 'Input kinds that are continuous controls: latest wins, written to the inputs store key <slotId>.<shipId> (HB 4.2). Comma separated.', 'restart'),
    'validator.kinds.oneoff': d('dodge, release, refocus, ability', 'Input kinds that are one-off ship commands: go to the stream subject inputs.oneoff.<slotId>, never overwritten (HB 4.2). Comma separated.', 'restart'),
    'validator.serviceRoutes': d('launch:hangar, dock:hangar, undock:hangar, buy:market, take-station:crew, contract:contracts', 'Service-bound actions as action:service pairs, comma separated. An accepted input of that kind goes to the subject svc.<service>.<action>; any effect on a ship reaches the worker later as a change packet (HB 4.2). The service names are placeholders until each service is built.', 'restart'),
    'svcActions.maxAgeTicks': d(133, 'Service-bound actions (svc.<service>.<action>) wait this many ticks in their stream for the service to take them.', 'restart', { min: 1, max: 100000 }),
    'anticheat.maxAgeMs': d(86400000, 'Rejected inputs (anticheat.rejected) are kept this many ms; 0 = no age limit.', 'restart', { min: 0, max: 315360000000 }),
    'anticheat.maxMsgs': d(1000000, 'Most rejected inputs the anti-cheat stream keeps; the oldest go first. 0 = no count limit.', 'restart', { min: 0, max: 1000000000 }),
    'changes.appliedMemoryTicks': d(64, 'A change-packet reader remembers the ids it applied for this many ticks after their applyAtTick, to drop a repeat. Must be at least changes.maxAgeTicks, so a packet still in the stream cannot come back unnoticed. A packet older than this on arrival is dropped as expired and counted.', 'restart', { min: 1, max: 1000000 }),
    'changes.fetchBatch': d(64, 'Change packets one reader holds at once from its consumer.', 'restart', { min: 1, max: 100000 }),
    'changes.ackWaitMs': d(5000, 'How long an unacked change packet waits before it is delivered again to the same reader (a repeat is dropped by id).', 'restart', { min: 100, max: 600000 }),
    // build 77 (step 3D) [OURS - gap-fill unless marked MD]: the new coordinator (prototypes/spine/coordinator.js).
    'coordinator.leaseMs': d(3000, 'The active coordinator copy renews its lease every coordinator.renewMs; a passive copy takes over when the lease record has not changed for this long, and the epoch rises by one (SR #5, HB 3.3; HB 9 had coordinator.leaseTicks 40 = 3 s at 75 ms ticks). The active copy stops writing after leaseMs x coordinator.writeStopShare without a successful renewal, so renewMs must be well under that.', 'restart', { min: 50, max: 600000 }),
    'coordinator.writeStopShare': d(0.5, 'The active coordinator copy stops writing placement when it has gone this share of coordinator.leaseMs without renewing its lease, so it is always out before a passive copy can promote (that waits the full leaseMs).', 'restart', { min: 0.05, max: 1 }),
    'coordinator.leaseBucket': d('coordinator', 'Key-value bucket that holds the coordinator lease. The spine prefix is put in front.', 'restart'),
    'coordinator.leaseKey': d('lease', 'Key of the coordinator lease record { holder, epoch, renewedAt } in the lease bucket. The epoch is the fencing epoch: it rises on every promotion and goes into every shard-map write.', 'restart'),
    'coordinator.renewMs': d(1000, 'How often the active coordinator copy renews its lease. Must stay well under coordinator.leaseMs x coordinator.writeStopShare.', 'restart', { min: 10, max: 300000 }),
    'coordinator.reconcileMs': d(500, 'How often the active coordinator copy re-checks the roster, the shard map, the moves it owes and its service copies, even when no event woke it.', 'restart', { min: 10, max: 600000 }),
    'coordinator.debounceMs': d(50, 'After a roster change or an orphaned shard the coordinator waits this long (so a burst of heartbeats is one pass) before it runs a placement pass.', 'restart', { min: 0, max: 60000 }),
    'coordinator.casAttempts': d(5, 'Times a coordinator write is tried again after a stale revision (the conductor or another write changed the map). After that the call fails and the next pass tries again.', 'restart', { min: 1, max: 1000 }),
    'placement.takeoverListLength': d(3, 'Length of each shard\'s takeover list: other workers, live spares first, then the least loaded; never the owner (HB 9 takeover.targetsPerShard 3).', 'live', { min: 1, max: 64 }),
    'placement.takeoverBy': d('shards', 'What counts as load when the takeover lists and orphan placement pick a worker: shards (shard count, stable, no churn) or load (measured coord.load.<worker> reports when every candidate has a fresh one, else shard count).', 'live', { choices: ['shards', 'load'] }),
    'placement.leadTicks': d(2, 'A planned move is written with fromTick = the current tick + this many ticks, so the conductor and gateways see the same mapVersion at the same tick (HB 3.3, 6.1: handoff.leadTicks 2).', 'live', { min: 1, max: 100000 }),
    'placement.minWorkers': d(1, 'Live workers the coordinator waits for before it writes the very first shard map (the roster fills as workers send their first heartbeat).', 'restart', { min: 1, max: 4096 }),
    'placement.workerStaleMs': d(3000, 'A worker whose last coord.worker.<id> heartbeat is older than this is treated as gone for placement (never a takeover target). The conductor, not the coordinator, decides when it is dead.', 'live', { min: 10, max: 600000 }),
    'placement.loadStaleMs': d(5000, 'A coord.load.<worker> report older than this is ignored.', 'live', { min: 10, max: 600000 }),
    'placement.maxSlotsPerMove': d(32, 'Planned moves (drain, move-back) carry at most this many slots in one map version; more go in later versions, one tick apart (HB 6.2 handoff.maxSlotsPerTickCap 32). A single shard is never split, so one bigger shard still moves alone.', 'live', { min: 1, max: 1048576 }),
    'spares.count': d(1, 'Warm spares: workers held without shards and put first on every takeover list (ARC-046 default 1, owner WO 13).', 'live', { min: 0, max: 64 }),
    'spares.max': d(3, 'Most warm spares, whatever the warnings say (X-14).', 'live', { min: 0, max: 64 }),
    'spares.perWarning': d(1, 'Extra warm spares wanted for each worker the health watcher has warned about, up to spares.max (X-14; desiredSpares()).', 'live', { min: 0, max: 64 }),
    'spares.promote': d(1, '1 = a spare that took over shards becomes a normal live worker and keeps them (HB 5.2 handoff.promoteSpare); the coordinator then looks for a new spare. 0 = it stays a spare.', 'live', { min: 0, max: 1 }),
    'moveBack.minTicks': d(150, 'A shard taken over after a crash may go back to its first worker only after the taker has held it this many ticks (MD, HB 5.2 handoff.moveBackTicks 150).', 'live', { min: 0, max: 10000000 }),
    'moveBack.minMs': d(60000, '... and only after this much wall time as well, about one minute (MD "about a minute"; HB 5.2 handoff.moveBackMinUpTicks 800 = 60 s at 75 ms ticks). Both minimums must pass.', 'live', { min: 0, max: 86400000 }),
    'moveBack.auto': d(1, '1 = the coordinator moves shards back by itself once both minimums pass and the first worker is live again; 0 = only moveBack(shard) does. A shard held by a promoted spare never moves back by itself.', 'live', { min: 0, max: 1 }),
    'balance.enabled': d(1, '1 = the coordinator moves single slots from a worker that stays above balance.highShare to the lightest worker, by measured slot tick time (coord.load.<worker> reports; without reports nothing moves).', 'live', { min: 0, max: 1 }),
    'balance.highShare': d(0.75, 'A worker is heavy when its measured slot time is above this share of tick.ms (HB 6.3 balance.highPct 75 %, written as a share 0.75 so no percent maths is needed).', 'live', { min: 0.01, max: 100 }),
    'balance.windowTicks': d(200, '... and stays heavy for this many ticks before a slot moves (HB 6.3 balance.windowTicks).', 'live', { min: 0, max: 10000000 }),
    'balance.moveMaxGapShare': d(0.5, 'Balance moves a slot only if its measured time is at most this share of the gap between the heaviest and the lightest worker, so the move cannot just swap which one is heavy.', 'live', { min: 0.01, max: 1 }),
    'balance.minGapShare': d(0.2, 'A slot moves only when the heaviest and the lightest worker differ by at least this share of tick.ms.', 'live', { min: 0, max: 100 }),
    'placement.services': d('validator, gateway, admission, visibility, collision', 'Service types whose copies the coordinator keeps running, comma separated. Each needs placement.<service>.hosts, .cores and .copies. Add a type here and in setting-defaults.js together.', 'restart'),
    'placement.validator.hosts': d('local', 'Hosts that may run copies of the validator service, comma separated; copies are spread over them, fewest first (SR #13).', 'live'),
    'placement.validator.cores': d(1, 'Cores one validator copy is given (passed to the launcher; the launcher does the pinning).', 'live', { min: 1, max: 4096 }),
    'placement.validator.copies': d(1, 'Copies of the validator service the coordinator keeps live (0 = none). Never above placement.maxCopies.', 'live', { min: 0, max: 4096 }),
    'placement.gateway.hosts': d('local', 'Hosts that may run copies of the gateway service, comma separated; copies are spread over them, fewest first (SR #13).', 'live'),
    'placement.gateway.cores': d(1, 'Cores one gateway copy is given (passed to the launcher; the launcher does the pinning).', 'live', { min: 1, max: 4096 }),
    'placement.gateway.copies': d(1, 'Copies of the gateway service the coordinator keeps live (0 = none). Never above placement.maxCopies.', 'live', { min: 0, max: 4096 }),
    'placement.admission.hosts': d('local', 'Hosts that may run copies of the admission service, comma separated; copies are spread over them, fewest first (SR #13).', 'live'),
    'placement.admission.cores': d(1, 'Cores one admission copy is given (passed to the launcher; the launcher does the pinning).', 'live', { min: 1, max: 4096 }),
    'placement.admission.copies': d(1, 'Copies of the admission service the coordinator keeps live (0 = none). Never above placement.maxCopies.', 'live', { min: 0, max: 4096 }),
    'placement.visibility.hosts': d('local', 'Hosts that may run copies of the visibility service, comma separated; copies are spread over them, fewest first (SR #13).', 'live'),
    'placement.visibility.cores': d(1, 'Cores one visibility copy is given (passed to the launcher; the launcher does the pinning).', 'live', { min: 1, max: 4096 }),
    'placement.visibility.copies': d(0, 'Copies of the visibility service the coordinator keeps live (0 = none). Never above placement.maxCopies.', 'live', { min: 0, max: 4096 }),
    'placement.collision.hosts': d('local', 'Hosts that may run copies of the collision service, comma separated; copies are spread over them, fewest first (SR #13).', 'live'),
    'placement.collision.cores': d(1, 'Cores one collision copy is given (passed to the launcher; the launcher does the pinning).', 'live', { min: 1, max: 4096 }),
    'placement.collision.copies': d(0, 'Copies of the collision service the coordinator keeps live (0 = none). Never above placement.maxCopies.', 'live', { min: 0, max: 4096 }),
    'placement.maxCopies': d(16, 'Most copies of any one service type, live, starting or being replaced, whatever its copies setting says.', 'live', { min: 1, max: 4096 }),
    'placement.restartMaxPerMin': d(5, 'Most restarts of a stopped copy of one service type within placement.restartWindowMs (a restart storm stops here; the coordinator raises an event instead).', 'live', { min: 0, max: 100000 }),
    'placement.restartWindowMs': d(60000, 'The window placement.restartMaxPerMin counts over (one minute).', 'live', { min: 10, max: 86400000 }),
    'placement.copyStaleMs': d(3000, 'A newly promoted coordinator waits this long to hear the service copies\' coord.service heartbeats before it starts any copy (so it does not start duplicates). Nothing is ever stopped for silence: the health watcher flags copies (coord.flag.service.<copy>)', 'live', { min: 10, max: 600000 }),
    'placement.upgradeTimeoutMs': d(30000, 'Live upgrade: how long the coordinator waits for the new copy to report live before it gives up and stops the new copy (the old one keeps running).', 'live', { min: 10, max: 3600000 }),
  });
  let bound = null; // build 69: a settings registry (Node only); null in the browser
  function get(name) {
    if (bound) return bound.get(name);
    if (!Object.prototype.hasOwnProperty.call(defaults, name)) throw Error('Unknown setting: ' + name);
    return defaults[name].value;
  }
  function bind(registry) { // registry.get(name) must return the live value or the default, and throw on an unknown name; bind(null) unbinds
    if (registry !== null && (!registry || typeof registry.get !== 'function')) throw Error('bind() needs a registry with get(name)');
    const prev = bound; bound = registry; return prev;
  }
  return Object.freeze({ defaults, get, bind });
});
