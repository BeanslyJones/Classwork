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
