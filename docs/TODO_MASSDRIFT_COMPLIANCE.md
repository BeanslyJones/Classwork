# To do: MassDrift compliance and our own changes

One checklist from build 66 to the target. [MD] = copies MassDrift; [OURS] = our own addition, needs owner approval; [OWNER] = owner action.
Detail: `HANDOFF_2026-12-09.md` (order), `MASSDRIFT_SERVICE_MAP_2026-12-10.md` (per service), `MASSDRIFT_REFERENCE_ARCHITECTURE.md` (source of truth).

## 0. Owner actions and decisions
- [ ] [OWNER] Run `START_VIRTUAL_PLAYERS.bat` and `START_VIRTUAL_PLAYERS_CLOCK.bat` on build 66; send both `virtual-lan-*.json` files
- [ ] [OWNER] Hot-log design: step back and review options (no money during play; destroyed ship drops cargo; WO 13)
- [x] [OWNER] Collision: on hold, built so it can switch on; first test fighters vs dropship (WO 13)
- [x] [OWNER] 75 ms tick kept (WO 13)
- [x] [OWNER] Conductor hands a dead worker's shards to another worker, as MassDrift (WO 13)
- [x] [OWNER] Value holds 1 s each as a setting; 1 warm spare; bursts = one line per gun burst, later (WO 13)
- [ ] [OWNER] Settle the conflicts in `BACKLOG_SWEEP_MERGED_2026-12-10.md` section 3

## 1. Clean-up
- [ ] Mark superseded docs (NEXT_PHASE, RECORDER_LEDGER, INTERIOR sections 4 and 8)
- [x] Freeze the stopgap value code (mining tally, value queue, `AMANN_SETTLE`, `AMANN_JOURNAL`)
- [ ] Short load table: what each service owns, and its load metric [OURS, owner rule]

## 2. Foundation
- [ ] Turn on JetStream in NATS [MD]
- [ ] Hand-off brief: on ack timeout the conductor reassigns shards; the new worker loads from the recovery stream and the inputs store; shards move back after a set time; a live move uses the same path; pass/fail numbers [MD]
- [ ] Recovery stream: last 8 slices per worker, replacing the recorder [MD]
- [ ] Inputs store: latest input per ship, JetStream key-value [MD idea; our tool choice instead of Valkey]
- [ ] Coordinator service: starts service copies, places shards, runs as several copies [MD]
- [ ] Settings for shard count, shard size (small by default), move-back delay; nothing hard-coded [OWNER rule]
- [ ] Remove the exactly-2-workers restore limit [MD]

## 3. Shards and hand-off (M3), one fresh data folder
- [ ] Ships grouped by player into small slots, slots grouped into shards; slots movable between workers (WO 13m.1) [MD shards + OURS slots]
- [ ] Any number of workers; add and remove with load [MD]
- [ ] Shots in flight and hit claims move with their shard; claims carry the map version [MD + detail ours]
- [ ] Measure slice bytes and parse time; fix only what fails a threshold

## 3b. Worker audit (core rule 3)
- [ ] List every job the build 66 workers do beyond MassDrift's (simulate ships, two-step tick, swap slices). Known so far: mining effects (`mining.js`), crew stations and timer XP (`sortie.js crewStep`), deployment and docking (`deployment.js`, `sortie.js`), the per-tick fingerprint added in build 64, and the garage fit bonuses. For each, move it to its own service or get the owner's approval to keep it.

## 4. Conductor back to one job (ticks, "done" reports, reassignment) [MD]
- [ ] Gateway publishes inputs to the raw-inputs stream [MD]
- [ ] Validators (stateless, many copies) check inputs and feed workers and the inputs store (M2) [MD]
- [ ] Spawning and the Services table move to the coordinator [MD]
- [ ] Economy publishing, journal client, value queue and mining tally leave the conductor (see section 6)

## 5. Players at scale [MD]
- [ ] Several gateway copies, a few hundred players each
- [ ] Visibility services (M7): only send each player what they can see
- [ ] Packed frames later (12-16 bytes per ship, as in the fan-out video)
- [ ] Collision services, if the owner approves

## 6. Money and items (M5) [OURS, owner's idea]
- [ ] Separate cargo, money and mining services, several copies each (money and cargo split by account; mining follows the world object, D4.1)
- [ ] JetStream hot log: unique event id from the item's life, not the tick (revised 2026-12-11, WO 13o), duplicate window, retention as a setting
- [ ] Archiver service: copies old events to permanent storage
- [ ] Items are "pending" (unusable) until the hot log confirms them
- [ ] Crash tests with the owner

## 7. Failure handling (M4) [MD]
- [ ] Crash takeover and move-back after a set time
- [ ] Warm spares: `spares.count` default setting 1 (revised 2026-12-11; WO 13, 13c; "off by default" superseded)
- [ ] Crash tests with the owner

## 8. Finish (M6)
- [ ] Re-measure on the full scale ladder (see section 14) (revised 2026-12-11)
- [ ] Remove the old paths (`AMANN_TICK=conductor`, the recorder, the 2-worker code) after owner sign-off

## 9. After the server is proven
- [ ] Weather: pick one model, run as one service
- [ ] Stations in battle, polish checks (market sale, crash to crystal)
- [ ] One fleet doctrine piece; then contracts, reputation, fractal fleets

## 10. Backlog and wish list (older to-dos not yet scheduled)
Gathered from the project review (section 2), the pending-work doc and the memory notes. These come after the server is proven unless the owner moves one up. Full detail: `PENDING_WORK_2026-12-07.md`, `EGM_PROJECT_REVIEW_2026-12-09.md`.

**MMO identity**
- [ ] Fractal fleets (leader, captains, pilots), contracts, hiring market, reputation (REP), ~~turn mode~~ (dropped 2026-12-11, register s8)
- [ ] Escort contracts, insurance, after-action reports and ratings, "call in supplies"

**Ships and economy**
- [ ] Buy ships in game, carrier first; test money; hangar placement in the builder (shelved build 68)
- [ ] Heat, power and manoeuvre abilities simulated (data only today)
- [ ] Miners and miner docks, surface repair from crystals, station shop, price rule
- [ ] Colour on ships and crystal cores (radiation effects on ships depend on them)
- [ ] Value-hold tiers for buying, selling and trades
- [ ] Live market sale and crash-to-crystal checks

**Crew and interiors**
- [ ] Interior view in battle: see inside owned ships, damage shown (shelved build 67)
- [ ] Walking during battle; crew count visible; crew death; crew's own fleet while crewing
- [ ] Crew skills earned from commands, not time (`sortie.js` `crewStep` still gives timer XP)
- [ ] Boarding on its own sub-bus; droids; scanner; sightlines; interior sim; conveyors and pipes; atmosphere

**Open-ended content**
- [ ] Move the ship class and weapon table hard-coded in `sim.js` (`CLASSES`, about lines 115-175) into data packs, so new ships and weapons need no code change (core rule 14)

- [ ] Expandable 2.5D combat planes (`docs/design/MULTIPLANE_COMBAT_2026-12-10.md`): design only; after the MassDrift compliance steps; plane-aware hits need owner approval (core rule 10)

- [ ] **Shield types (owner idea, 2026-12-11), ship idea box:** directional shields as a natural job for a dedicated crew member. Many types: 360°, 90°, 4° (narrow) arcs; shields that can change their coverage at a cost in efficiency or strength; some stop missiles, some don't; some can harden into a small area to take a missile hit. Shield type, arc, efficiency, missile-stop and harden values are data in the parts library. Needs design; ties to the two-shield model (13e) and crew stations.
- [ ] Ship zones (owner idea): hulls divided into zones such as Engineering, Propulsion, Weapons, Command, Hangar, Cargo and Crew/Life support. A part placed in a matching zone gets a bonus (for example heat or power). Zones and bonuses come from hull data; the garage service computes them at build time. A hit to a zone hits its systems. Proposal in chat 2026-12-10; needs design.

**Server extras**
- [ ] Deterministic input log and replay (gate G5); separate anti-cheat log
- [ ] Open roster: join mid-game, bots; remove the 8-seat and 128-player caps
- [ ] Projectile bursts (fast guns as one object)
- [ ] Server-side hiding of what players can't see
- [ ] Live NATS runs and crash tests with the owner

**Weather and graphics**
- [ ] Pick one weather model; weather affects ships in durable mode; battle-scale weather
- [ ] WebGL weather path, low-graphics toggle, tablet testing

## 11. Fitting the backlog into the MassDrift layout (proposal, 2026-12-10)
Rule (see `CORE_RULES.md`): each new feature is a **new service** of its own; workers keep only MassDrift's worker job. Never add it to the conductor or the coordinator. Every service reports its load and can run as several copies.

| Backlog item | Conflict with the MassDrift layout | Where it goes |
| :--- | :--- | :--- |
| Buying ships, mid-game join, bots, no seat caps | Today's fixed roster and 8 seats | New **admission service**: adds players and ships to shards; bots connect through a gateway like players |
| Market, station shop, price rule | Needs the value path | New **market service** on the hot log |
| Contracts, hiring, escort and insurance | Needs the value path | New **contracts service** on the hot log |
| Reputation, ratings, after-action reports | None | New **reputation service** that reads the hot log and battle events |
| Boarding (its own rate) | Two writers to one ship | New **boarding service** (its own small world); the hull's shard is locked while a boarding is active |
| Crew and interior systems (conveyors, atmosphere, droids) | Per-tick cost on workers | New **interior service** at its own rate |
| Replay log | None: the raw-inputs stream already is one | The archiver keeps the raw-inputs stream |
| Anti-cheat log | None | Validators publish rejects to a stream; a new **anti-cheat checker service** reads it and the hot log |
| Hiding what players can't see | None | Visibility services (MassDrift) |
| Weather affecting ships | Must use the shard model | **Owner decision first** (core rule 10): the weather service publishes maps; ships feeling weather is a change to the workers' simulation |
| Heat, power, abilities, bursts | They change ship simulation | **Owner decision first** (core rule 10): a ship-systems service, or an approved worker change |
| Skills from commands | None | **Crew service** counts accepted commands |

## 12. From the full backlog sweep (2026-12-10)
Every genuinely missing item is grouped in `BACKLOG_SWEEP_MERGED_2026-12-10.md` section 2 (server safety, bots, early design decisions, descent/ascent flow, weather and crystals, interiors and repair, boarding, ship moves, MMO flow, client, tests). Each group gets placed into a step above when the game design rundown is written. Conflicts for the owner: section 3 of that file.
- [ ] Value queue must never drop items when full (build 66 drops the oldest).
- [ ] Scale proof at 12,000 simulated players.
- [ ] First full game loop test: post a contract in game with payment, another player accepts, drops in, completes it, rest of the money transfers (WO 13d)
- [ ] Simple test bots: turn to nearest target, shoot, keep scanning (WO 13c)
- [ ] Out of energy: ship crashes and turns into surface crystal (WO 13c)

## 13. Weather smoothing and adjustable rates (owner, 2026-12-11)
Finding: build 56's "Interpolate weather" only covers the older `wxClient` path. Battle uses the geographic weather view whenever it is active (`combat.html:1543`), and `shared/wx/geo/view.js` replaces the frame on arrival with no blending, so local (350 ms) and middle (750 ms) weather visibly jump. The globe (`map-drop-view.js`) shows procedural preview art, not live planetary weather.
- [ ] Interpolate every weather layer on the client (previous + current frame, blended by server timestamps, same moment for every player); covers local, middle and, once built, the globe.
- [ ] Every weather rate is a setting, adjustable at runtime: planet tick (`PLANET_MS` 5000, hard-coded), middle (`WX_REGION_MS`, already a setting), local (`WX_LOCAL_MS`, already a setting), `COOLDOWN_MS` 2800, view frame expiry (4-6 s), blend window. Into the master settings list.
- [ ] Optional adaptive rates: faster where storms move fast or players are near, slower in quiet areas, within owner-set limits.
- [ ] Live planetary weather on the globe, interpolated (new work).

## 14. From the reviews and owner decisions WO 13m-13q (2026-12-11)
All unticked. Order and detail: `BUILD_ORDER_2026-12-11.md` (BO) and `HANDOFF_DESIGN_BRIEF.md` (HB). Every number is a default setting; [OURS — gap-fill] unless marked [MD].

**Slots, streams and the tick**
- [ ] Small slots: `slot = hash(player) mod slots.count` (default setting 4,096); slots grouped into shards; slot is the hand-off unit; a slot includes its ships' fired projectiles; balance by measured slot tick time (WO 13m.1; HB 3)
- [ ] Shard map + slot map in one JetStream key-value bucket; crash path writes only the small shard record (D3.5; HB 3.3)
- [ ] One stream per purpose with per-slot or per-shard subjects; `streams.partitions` default setting 1 [MD] (WO 13n.1)
- [ ] Recovery stream subjects per shard (`recovery.subjectBy` default `shard`); owner to confirm (HB 4.1)
- [ ] Tick gated only by workers, collision and visibility (`tick.gatedRoles`); validators, gateways and helpers outside the tick [MD 3] (WO 13o)
- [ ] Visibility and collision work split into partitions held by lease; a dead copy's partition is re-claimed after 2 missed ticks (default setting) (HB 5.4)
- [ ] "Last good tick" in the tick-start message, next to the map version; services that create anything act only up to it (WO 13o)
- [ ] Value ids from the item's lifecycle, not the tick (WO 13o, D3.2)
- [ ] Takeover applies every claim addressed to the moved slots from last good tick onward (D3.4; HB 5.2)
- [ ] Per-shard takeover lists computed by the coordinator; the conductor never picks a worker; all-dead list = shard marked orphaned for the coordinator (SR #9, #16; HB 5.1, 7.1)
- [ ] Coordinator copies with one active placer by lease (SR #5)
- [ ] Hand-off budget: `handoff.maxSlotsPerTick` = auto from measured per-slot cost, capped by `handoff.maxSlotsPerTickCap` (default setting 32) (SR #8; HB 6.2)
- [ ] All tick-relative timings in ticks or percent of `tick.ms` (SR #10; HB 8, 9)
- [ ] Replicas dev 1 / prod 3 (default settings) for recovery, inputs and shard map (SR #14)
- [ ] Placement config `placement.<service>.*` and a named process supervisor (SR #13)
- [ ] Gateways: `gateway.maxPlayersPerCopy`, client-to-gateway routing, hold the last frame on a missing slice; no seats (SR #17)
- [ ] Admission copies with a ship-id scheme and join-rate limit (SR #18)
- [ ] Collision service as an empty gated pod so collision never lands in workers (SR #22)

**Change packets and the worker job (WO 13p)**
- [ ] Change-packet stream `change.<slotId>`: `applyAtTick`, unique id, applied once at the apply step in MassDrift order; per-source sequence in the recovery section
- [ ] Launch goes validator → hangar → "add ship" packet (not a worker one-off)
- [ ] Worker keeps ammo, cooldowns and weapon heat; helpers change ammo only by packet (resupply, ammo type, magazine offline)
- [ ] Armour layers and breach detection on the worker; damage service only after a breach (WO 13o)
- [ ] Attach rule: docked and boarding ships derive position from the host each tick, on their own worker [owner-approved, CR 10] (WO 13o)
- [ ] Dock link owned by the hangar service; attach/detach to both workers with the same `applyAtTick` (D3.6)
- [ ] Validator first-pass checks as a configurable list; the worker re-checks (WO 13p)

**Every service type: queue and health (WO 13n.2)**
- [ ] Shared service skeleton: durable queue in front of each type; health reports to the health watcher
- [ ] Missed 1 tick: work stays queued; missed a 2nd: handed to other copies of the type
- [ ] Silent past `service.silentRestartTicks`: flagged; coordinator restarts or replaces it
- [ ] Scale-up request when a type nears its load limit (queue depth, time per tick, CPU)
- [ ] Cascade limits: new copies per minute, share restarting at once, cool-down, global copy cap, back-off when all slow together
- [ ] Health watcher owns early warning and every `health.*` threshold (replaces the coordinator's `warn.*`) (WO 13l.8; SR #20)
- [ ] Worker maximum and degrade steps when adding workers does not help (D7.3)

**New services**
- [ ] Journal: log of everything, lags behind the game, sortable by tick, player, ship, item, contract, area; archives old entries (WO 13o)
- [ ] Relations service (friend/foe, side tags, uplink groups) (D2.1, D6.1)
- [ ] World-object service: crystals, rain crystals, wrecks and pools, jettison, claims; single writer per object (D4.1, D4.3)
- [ ] Environment / hazard service: radiation type, storm drain and damage, radar blank, danger meter, seam discharge, fields (D4.2; owner confirms CR 10)
- [ ] Per-player non-frame data channel: board, balances, approvals, notifications, part conditions, boarding subscriptions (D1.2)
- [ ] Accounts / roster service: identity, sessions, ship ownership; capture changes ownership here (D1.7, D5.2)
- [ ] Sortie service: stages exactly once, one active sortie, deployment on the hot log (D1.7)
- [ ] Orbital-window service: window clock, ETA, Drop gating, extra windows (D1.7)
- [ ] Missions service: rings, arrows, assignments, hires (D6.6)
- [ ] Tether service: steering inputs through validators at the ring edge (D6.5)
- [ ] Appraisal / provenance service: item and association history depth by skill or technology, appraisal as a paid service (WO 13p)
- [ ] Heat, power and abilities service (WO 13)
- [ ] Damage service and interior service each with their own recovery stream (D2.5); `interior.events` stream, never `raw_inputs` (D5.7)
- [ ] Missile lock as a per-tick reader partitioned by shooter slot (D2.6)

**Contracts and first loop (D1.x)**
- [ ] Escrow account per contract; release and refund mutually exclusive (D1.4)
- [ ] Single writer per contract by compare-and-set (D1.6); hold-for starts on the taker's arrival in the COP (D1.3); COP ring visible to poster and takers only (D1.5); durable timers
- [ ] Area population cap `area.maxPlayers` (D7.1); deployed-ship and launched-fighter caps per player (D7.2)
- [ ] Visibility partitioned by sensor group; other planes at a lower rate on request; crowd thinning (D6.3, D6.4, D7.4)

**Settings and weather**
- [ ] `SETTINGS_INVENTORY_2026-12-11.md` (522 rows) is the input to BO step 2; fix its duplicates and conflicts first
- [ ] Distributed settings registry with live / restart / new-world scope (SR #23)
- [ ] A check that fails the build on new hard-coded numbers in server and sim code (BO 2.4)
- [ ] `weather.model` choice (default `bandlab`); old weather models kept until sign-off, not deleted at step 2 (SR #25, Part G 10)
- [ ] `weather.*` block: step independent of `tick.ms`, grid, publish rate, copies, save and restart (SR #12)
- [ ] No planet-wide pause: on a weather outage keep the last maps and alarm (WO 13o)

**Scale ladder (WO 13n.3)**
- [ ] Ladder 5, 25, 50, 100, 250, 500, 1,000 (BO step 4)
- [ ] Ladder 4,000 and 12,000 (BO step 10; owner runs)
- [ ] Three modes per step: static, scripted, simple bots
- [ ] Load profile settings: ships per player, shots per second, share in one area (D7.5)
- [ ] Per-stream leader load measured at each step; partitions raised only where measured


## 15. Dropped handoff items put back (from `HANDOFF_NEXT_STEPS_AUDIT_2026-12-11.md`)
- [ ] Ship size step 4x area (owner 2026-12-07); `core-scales.pack.json` still says 5. Make it a setting (register X-11).
- [ ] Cargo-hold reservation when two crystal owners feed one hold.
- [ ] Wreck encase chance is always 100% in code; make it the data-driven rule.
- [ ] Process isolation and authenticated service responses.
- [ ] Expandable orbital storage.
- [ ] GPU visual validation; launch exhaust effects.
- [ ] Zero-player world and idle throttle (an idle world slows itself).
- [ ] Bay authorization check on the legacy `dockOwn` path.
- [ ] Storage-growth measurement.
- [ ] Owner live runs never done: Rook part install, restart mid-repair, long idle in station, the two live weather tests.
- [ ] Atomic part or tile move.
- [ ] Hacking enemy stations (design).
- [ ] New performance screens link up with the existing ones (owner rule).
- [ ] Fold the second sweep's missing rows (`SWEEP2_MERGED_2026-12-10.md`) into this list.
- [ ] Mark "bible only, unverified" claims in `MASSDRIFT_REFERENCE_ARCHITECTURE.md`.
- [ ] Answer "0 cargo saves in clock mode" (build 65 report).
- [ ] Ascent flight design.
- [ ] Plan-change rules at helper boundaries (decision 31).
- [ ] Server decides what enemies each player sees (the browser decides today; code reuse map fix-first item 2). Belongs with the visibility service (build order step 9).
- [ ] Renumber the shelved interior-view and buy-ships builds (old "build 67/68"); 67 is now the fix-first build.
- [ ] TODO s10 "WebGL weather path" is built (`shared/wx/gpu.js`); confirm and tick.
