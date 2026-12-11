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
- [ ] Ships grouped into small shards by player; shards movable between workers [MD; small shards = owner decision]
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
- [ ] Separate cargo, money and mining services, split by account, several copies each
- [ ] JetStream hot log: unique event id (tick, worker, sequence), duplicate window, keep the last X
- [ ] Archiver service: copies old events to permanent storage
- [ ] Items are "pending" (unusable) until the hot log confirms them
- [ ] Crash tests with the owner

## 7. Failure handling (M4) [MD]
- [ ] Crash takeover and move-back after a set time
- [ ] Warm spares, off by default
- [ ] Crash tests with the owner

## 8. Finish (M6)
- [ ] Re-measure at 8, 16, 32+ pilots
- [ ] Remove the old paths (`AMANN_TICK=conductor`, the recorder, the 2-worker code) after owner sign-off

## 9. After the server is proven
- [ ] Weather: pick one model, run as one service
- [ ] Stations in battle, polish checks (market sale, crash to crystal)
- [ ] One fleet doctrine piece; then contracts, reputation, fractal fleets

## 10. Backlog and wish list (older to-dos not yet scheduled)
Gathered from the project review (section 2), the pending-work doc and the memory notes. These come after the server is proven unless the owner moves one up. Full detail: `PENDING_WORK_2026-12-07.md`, `EGM_PROJECT_REVIEW_2026-12-09.md`.

**MMO identity**
- [ ] Fractal fleets (leader, captains, pilots), contracts, hiring market, reputation (REP), turn mode (decisions 21, 26-30)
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
