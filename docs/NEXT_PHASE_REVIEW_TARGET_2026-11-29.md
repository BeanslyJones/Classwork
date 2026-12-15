> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Amann Assault Mini MMO: next phase

Subtitle: open world, bots, garage economy, ship weather, real menu, launching and mining transfer.
Status: revision 2 of a draft feature spec, 2026-11-29. Revised after the Elephant-Goldfish Model (EGM, a review process that uses fresh reviewer agents) Stages 5, 6 and 7. Nothing in Sections 5 to 8 is built. The review reports (Stages 5, 6, 7 and the resolution table) are in `docs/NEXT_PHASE_REVIEW_REPORT_2026-11-29.md`.
Paths are relative to the game folder `Amann_Mini_MMO_V1` unless they start with `docs/` (repo root `Classwork`). Source facts were read from the Mini MMO master build 7 source.

## 1. Summary

The game today is a closed, fixed-roster drop session. The owner wants an open world that other players can join, bot players that log in during play, a garage that repairs, recharges and sells ships cheaply, weather that affects ships, a real menu, and a way to launch docked ships and move mined crystals from miners to the dropship on the surface. All of it must reuse the existing code and keep the tick budget and the no-lost-value rule.

## 2. Glossary and lifecycle

- **Circular Drop**: the current game mode, a fixed-roster drop session started by `START_MINI_MMO.bat`.
- **Durable mode**: `CIRCULAR_DURABLE=1`. Every tick is journaled and economic changes go through the fsynced cargo store.
- **Pilot, seat**: a human player and the numbered slot (0 to 7) they occupy. Team is the seat parity.
- **Dropship (also called carrier)**: the capital ship each pilot owns. It lands, carries ships aboard, and ascends to orbit. Hold capacity 240.
- **Rook**: the only fighter class today, and the only ship that can mine. Hold capacity 60. 1 to 8 per pilot.
- **Hold, custody, receipt**: a hold is an economy asset that stores crystals; custody says which asset holds a value; a receipt is the idempotent record that a cargo transaction was applied once.
- **Lifecycle**: drop, surface sortie (Rooks fly out and mine into their own hold, may dock back aboard), ascent (dropship leaves), arrival in orbit, extraction (holds are registered), orbit unload and sell.
- **Worker**: one of two simulation processes. Each owns its pilots' ships (`worker: pilot%2`, the seat number modulo 2).
- **Conductor**: the process that sequences ticks, runs the journal, cargo store and validation (`play-shard-conductor.js`, `circular/coordinator.js`).
- **Tick**: one 75 ms simulation step. **Keyframe**: a full saved state used as a replay starting point (not built, see F18).
- **MassDrift**: the owner's reference architecture, summarised in Section 4. Source: three transcripts supplied 2026-11-29, stored in the review session scratchpad (`mdt/`), not in the repo; the local `MassDrift` code is only a benchmark prototype.
- **Build**: a numbered delivery of the game folder. See Section 3.

## 3. Constraints and non-goals

Constraints (owner directives):
- C1 Reuse, do not rewrite: R15 combat core, GPU renderer, NATS bus, two simulation workers, APPLY/CALCULATE barriers, journal, coordinator, cargo store and existing tests stay.
- C2 Durability: full fsync for anything that can duplicate or lose value (cargo, credits, receipts, parts, custody, ownership, ship purchases and repairs) and for the deterministic log. No per-tick fsync for recovery frames. Command floods must not become disk floods.
- C3 Cheap: in-game prices are low relative to a typical sale. A number is an owner decision (Q1). Cheap does not mean compute cost.
- C4 Conductor speed: the tick gate in Section 9 governs. New features must not add work to the conductor's per-tick critical path without a stated budget.

Non-goals for this phase: more than 8 pilots at once (Q4 may change this), cross-worker transfers, player-to-player trading, replay of old worlds, migrating existing worlds (new worlds only, see R5), in-simulation AI.

## 4. MassDrift rules this spec follows

Ownership by entity (each ship has exactly one owning worker). APPLY then CALCULATE with read-only ghosts. Deferred cross-worker claims. A conductor that only sequences ticks. Stateless input validators. Workers write their own bounded recovery slices. Weather services move weather and workers sample it for their own ships (an owner directive; the transcripts do not mention weather). Existing deviation: the current conductor is a full coordinator (clones the economy, validates checkpoints, writes proposals, derives cargo effects). This spec must not widen it.

## 5. Facts from source reading

Basis: R = code read, G = grep, O = owner-reported, U = untested live.

| Id | Fact | Evidence | Basis |
|---|---|---|---|
| F1 | The game runs in Circular Drop mode | `START_MINI_MMO.bat` sets `CIRCULAR_DROP=1`, `CIRCULAR_DURABLE=1`, `CIRCULAR_DEPLOYMENT=manifest-v1`, `CIRCULAR_MINING=rook-v1` | R |
| F2 | The lobby closes when all pilots are ready (phase `boarding`) and refuses new members after that | `prototypes/02-combat/circular-lobby.js` line 47 `if (phase !== 'open') throw Error('This drop is closed.')`, line 70 | R |
| F3 | At most 8 seats, two teams, one live stream per seat | `server.js` line 55 (`MAX_SEATS` 2 to 8); `circular-lobby.js` `attach` | R |
| F4 | The roster is fixed when the world starts and checkpoints are compared with the manifest | `circular/coordinator.js` `validateCheckpoints` (line 73) against `deployment.manifest(settings, roundId)`; `CHECKPOINT_ROSTER_MISMATCH`; `start()` rejects settings changes (`ACTIVE_WORLD`, lines 150-151) | R |
| F5 | Ship ids are positional: `ownerFor` assumes a uniform stride `rooksPerPilot+1`; ship uid is `${roundId}:ship:${id}` and receipts (`lossId`, extraction, effects) are keyed on it | `circular/deployment.js` lines 18-28; `circular/mining.js` line 89 | R |
| F6 | Seats are integers 0 to 7 in several places; the cargo fixture (wallet, station, holds, grant) is built per seat at bootstrap | `circular/coordinator.js` lines 146, 168, 208; `circular/mining.js` lines 22-28 | R |
| F7 | AI is refused in durable mode in these places (list may not be exhaustive): `AI_NOT_SUPPORTED` at `circular/coordinator.js` line 167 and `circular/worker-runtime.js` line 88; the conductor refuses the `ai` message at `play-shard-conductor.js` line 106; `step` hard-codes `aiEnabled:false` | as listed | R |
| F8 | Ships get no repair, recharge or replacement | `circular/sortie.js` line 25; `circular/deployment.js` line 35 (`dropNoRecharge`); `READ_ME_MINI_MMO_FIRST.txt` line 11 | R |
| F9 | No code in `circular/` buys, repairs or recharges ships | grep for repair, recharge, garage, shipyard, buyShip in `prototypes/02-combat/circular/` finds nothing | G |
| F10 | A ship builder exists outside the drop path, not connected to the durable economy (it defines "cutter" and "hauler" presets and a "fleet tender" hull) | `prototypes/02-combat/fleet-lab.js`, `modules/fleet-blocks.js` | R |
| F11 | The menu is a small preview: `command-menu.js` is 55 lines; Home, Contracts, Fleet are static "not connected"; Hangar lists ships; Market and Manifest are bound to the authoritative snapshot through `command-menu-model.js` (34 lines, `project`, `allowed`); filters have no ids or bindings; `allowed` rejects any command whose unit is not extracted; `windowOpen` hard-codes 2400 and 1200 instead of `sortie.RULES` | files as listed | R |
| F12 | Weather never reached the durable simulation: `checkpoint.js` (lines 34, 61), `worker-runtime.js` (line 45) and `coordinator.js` (line 144) refuse weather hooks; `weatherVersion` is a constant 0 (`coordinator.js` line 190); the durable conductor never called `resetWeather()` (changed in build 7) | files as listed | R, U |
| F13 | Workers sample weather for their own ships in the non-durable path, using the wall clock and asynchronously leased tiles (not deterministic) | `shared/wx/geo/ship-client.js` (`shipWeather`); `play-shard-worker.js` line 28; `geographic-weather.js` line 47 | R |
| F14 | A pilot's roster is one dropship (`capital`) plus Rooks (`fighter`); mining is Rook-only | `circular/deployment.js` lines 18-20; `circular/mining.js` lines 35, 116 | R |
| F15 | A Rook mines into its own hold (capacity 60). The dropship has a hold (capacity 240, status SURFACE) and the station hold is 120. Crystals reach orbit storage only after arrival, when extraction registers holds and `orbitUnload` runs. The extraction effect covers the carrier and child holds | `circular/mining.js` lines 6, 27, 94; `circular/sortie.js` lines 13, 87-88 | R |
| F16 | Rooks dock by flying into the open rear bay or by `dockOwn` (Rook-only); there is no command to launch a docked ship during a sortie. Docked ships stay aboard until the carrier ascends. Ships leave a bay only at drop start (`deployment.beforeStep`, lines 78-96, blocked while ascending or arriving) or by `redeploy`. `deployment.queue` and `sortie.docked` are kept disjoint by validation (`deployment.js` line 52) | files as listed | R |
| F17 | Command buffers and limits exist. Economic types (listPart, unlistPart, buyPart, installPart, dockOwn, bayOpen, bayClose, redeploy, ascend, abortAscent, orbitUnload, orbitSell, orbitSellStation, mineToggle) are written durably at once; others are buffered. Limits: movement 60 per second burst 120, economic 3 per second burst 6, per seat | `circular/intake.js` lines 7-8; `circular/coordinator.js` | R, U (not run against a live NATS broker; unit tests passed on Linux) |
| F18 | The deterministic input log and replay are not built: designs only; one 2-ship scripted replay test passed. Crash recovery (proposal ring of 5, journal) exists | `docs/MINI_MMO_BASELINE_2026-11-29.md` | R |
| F19 | The cargo store caps assets, lots and grants at 128 (`cargo-store.js` line 67); the coordinator clones the whole economy into both workers' input every tick (`coordinator.js` line 188); `cargo-service.js` has legacy `build` and `buy` actions that must not be reused | files as listed | R |
| F20 | Stability figures: owner-reported 30-minute export of build 5: median tick 40.6 ms, 12.4 ticks per second. These measure different things (median per-tick work time versus completed ticks per second over wall time, ceiling 13.3 at 75 ms) and are not directly comparable. The pinned baseline in the repo is build 3 (41 s run, 77 samples, 12.3 ticks per second, not a certification). Build 7 has not been measured | `docs/MINI_MMO_BASELINE_2026-11-29.md`; owner export | O |
| F21 | Any change to `sim.js`, `checkpoint.js`, `worker-runtime.js`, `deployment.js`, `mining.js` or `sortie.js` changes the checkpoint `BUILD` hash and invalidates existing checkpoints (`INCOMPATIBLE_CHECKPOINT`); manifest equality is exact | `circular/checkpoint.js` line 9 | R |

## 6. Problems and the proposals that answer them

| Problem | Proposal |
|---|---|
| P1 Open world: other players cannot join the real world (F2 to F6) | 7.2 |
| P2 Bots: AI cannot log in during play or change count (F7) | 7.1 |
| P3 Weather: ships unaffected (F12, F13) | 7.4 |
| P4 Garage: all existing ships into the garage, buy, repair, recharge (F8, F9) | 7.3 |
| P5 Menu: labelled, dynamic fields (F11) | 7.5 |
| P6 Launching docked ships and crystal transfer (F14 to F16), added by the owner at the Stage 5 checkpoint | 7.6 |
| P7 Tests: buffers and limits, and what else is relevant | Section 10 |

## 7. Proposed architecture

### 7.1 Bots as external clients
Summary: a bot is a client process. It joins through the same lobby admission path and command API as a human, receives state through the same snapshot read path, and sends commands through the gateway, subject to the same validators and per-seat limits. It counts as a pilot against the 8 seats (extend `tools/sim-players.cjs` as the base). Changing the bot count means starting or stopping bot clients.
Dependencies: mid-world admission is the open-roster work (7.2). Bots need a state read path as well as commands, and an identity so they cannot impersonate a human seat (admission token per bot, issued by the service that starts it).
Determinism claim (proposed, not built): bot commands become ordinary recorded inputs once the input log exists (F18). Until then bots are covered by crash recovery only.
Alternatives considered: in-worker AI (exists in the non-durable path); rejected because it costs worker tick time (`thinkMs`), needs ghost-visibility rules, and puts non-input behaviour in the simulation. Bot class with unlimited seats; rejected, a bot is a pilot.
Open: Q5.

### 7.2 Open roster
Options:
- (a) Pre-allocate a larger pool of dormant ship slots at world start and let players claim them.
- (b) Allow the roster to grow.
Corrected claim: (a) is not free. It touches the manifest, `ownerFor` and its stride (F5), the settings immutability rule and seat range (F4, F6), and the cargo fixture and grant identity (F6, F19). It needs a dormant unit state (the simulation has none), a post-start claim path in the lobby, a wallet and station created at claim time, and a manifest version bump (F21). Every pre-allocated unit is a real simulated unit unless made dormant.
Owner answer: the pilot limit must be changeable in game for stress tests. Admission (owner answer): in the real MMO a player just chooses a valid drop location; for tests the available world is made smaller, about 20 times the default arena size, to encourage interaction (to confirm: 20 times the area or 20 times the side length). Recommendation for review: (a) with dormant slots, a pilot limit that is a runtime setting (default 8, raised for stress tests), new worlds only, and a slot generation counter in the uid for reuse (see 7.3). A runtime limit above 8 still hits the seat range, `MAX_SEATS` and the 128 asset cap (F3, F6, F19), so raising it is a measured change, not a free one. (b) rejected for this phase because it needs worker ownership changes at runtime, which is outside the reuse directive.
Bot behaviour (owner answer, 7.1): bots land in dropships, get out and try to get minerals; if players are near they attack when they think they can win, and if they have no miner ships they do that instead of mining. Gate: the tick budget is measured at the full pool size, not only the four-ship fixture (Section 9).
Open: Q4 (answered: adjustable in game; the admission path is still to be specified).

### 7.3 Garage as an orbital service
Owner answers (2026-11-29, latest): a docked ship can be repaired and recharged, chosen on the dropship's screen. Repair needs crystals of the same type from the dropship's inventory. Recharge energy comes from the dropship's batteries and is moved, not copied: the dropship's battery goes down by exactly what the ship's goes up (minus any stated efficiency loss), so energy is never created. Both take time. Repair and recharge bays or modules, fitted in the ship designer, speed them up and make them more efficient. Servicing in orbit is better (faster or more efficient) than on the surface. Today every player has access to every ship, so the fleet-access check is deferred until the Fleet screen exists. Owner answer (credits): on a planet (surface) you only have materials, so surface and dropship servicing costs crystals and battery energy and no credits. In orbit, credits can be spent to speed servicing up (the $5 starting price applies there; the price rule is deferred). Modules (new, from the ship designer): a converter module turns certain crystals into energy, and a separator module splits crystals apart. Inside a ship, materials move to and from each interior component over conveyors and pipes, laid out in the internal ship designer like Mindustry, but only inside the ship. That internal logistics system is a large design project of its own (a new simulation of items on belts per ship, with its own saved state); it is recorded here as a requirement and scheduled after the garage, not built in this phase. Summary: ships are in the orbit manifest after extraction. A garage action is an economic command (durable, fsynced, per-seat economic limit): repair ship, recharge ship, buy ship (activate a dormant slot), replace a destroyed ship.
Conservation: crystals taken from the dropship's hold are a cargo-store debit (idempotent receipt, fsynced). Energy is simulation state owned by the worker that owns both ships (same pilot, same worker, F5), so the battery transfer happens inside one APPLY step: subtract from the dropship and add to the ship in the same tick, so it cannot be copied or lost on a crash (the checkpoint holds both values or neither). Because servicing takes time, the transfer runs as a bounded amount per tick, with the same service-owed marker. Protocol (resolves the "applied by the worker" contradiction): follow the existing pattern order, effect, committed snapshot, worker consumes. The pilot's order is journaled; the conductor derives a service effect and commits a debit with a receipt through the cargo store and records a "service owed" marker keyed by an effect id; the owning worker applies the repair or recharge to its own ship in APPLY and reports an ack in its frame; the conductor then clears the marker. A crash between payment and application replays the marker and the worker applies it once (the ack makes it idempotent); the worker never repairs without a committed marker. Repairing a ship without a receipt, or paying without a marker, is the loss and duplication case the tests in Section 10 must kill.
Reuse: repair and recharge reuse the existing parts and wallet path (`buyPart`, `installPart`, components). `cargo-service.js` legacy actions are not reused (F19).
Slot reuse: a destroyed ship ends `crystallized` and its hold is terminally `LOST` (`mining.js` line 62). A replacement must be a new generation: a new uid (`${roundId}:ship:${id}:g${n}`), a new hold and a new grant, so receipts do not collide with the first ship's loss.
Prices (owner answer, 2026-11-29): dynamic, not a fixed table. Every service starts at $5. The price rule is deferred by the owner ("price tbd later"). The pilot may pick manual or automatic servicing; automatic runs only when the wallet and resources cover it, otherwise the ship is left unserviced and the pilot is told why.
Alternatives considered: separate garage service worker; rejected, more processes on the critical path. Conductor-only effect applying HP directly; rejected, only the owning worker mutates its ship.
Open: Q1, Q2, Q3.

### 7.4 Weather on ships
Summary: ship multipliers only, applied by the owning worker. Hooks for projectile launch, impact, detonation and traverse stay off in durable mode. The conductor carries only a weather version or clock number.
Determinism contract (proposed): the sample is a pure function of (seed, tick, x, y), for example the existing pure function `sampleWeather(seed, tick, target, ...)` in `prototypes/shared/inventory/weather-preview.js` (it takes lon/lat and equipment and returns zone, pressure, radiation drain and harvest energy, not ship multipliers, so the multiplier mapping and the x,y to lon,lat conversion are new work), or a recorded sample hashed into the worker input before APPLY. A worker output frame is not an input, so "reported in the frame" does not give replay. The tile-lease sampler (F13) depends on the wall clock and cannot be used unmodified. The assertions that refuse weather hooks (F12) are replaced by a guard on the multiplier values only (a per-unit `weather` value is already saved in checkpoints). Weather schedule: last, after the garage. Removing the weather-hook assertions in `checkpoint.js`, `worker-runtime.js` and `coordinator.js` changes the checkpoint `BUILD` hash (F21).
Effect choice (owner answer): the gas display is a way to visualise the radiation, so they are the same thing. One weather field drives both the picture and the ship multipliers. The existing gas effects (energy cost, range, speed, lock quality) are the effect model, with the radiation rules (matched 100%, adjacent minus 33%, opposite minus 66%, unresolved 16% versus 17%) as the numbers. Owner answer: a ship's core, made from crystals, determines its radiation effectiveness. Cores are found on the surface; a crystal fuser that combines custom cores is out of scope for now. Ships in this game mode have no core or radiation type in the code today (it requires `settings.radiation==='uniform-matched-v1'`), so a core crystal type per ship, and the matched, adjacent and opposite rule against the weather, is new work.
Alternatives considered: weather as workers sampling leased tiles (non-deterministic); weather resolved in the conductor (rejected by the owner: the conductor must stay fast).

### 7.5 Menu
Bind Home to live data (pilot, wallet, ship counts by state, world status). Hangar becomes the garage. Every field gets an id and a data source. Pages without a service keep an explicit "not connected" state. Add a surface-state projection and a new `allowed` branch for dock, launch and garage commands (F11). The authoritative snapshot lags by one tick; the menu shows its tick.
Field inventory (to be written during implementation): a test walks the menu model and asserts each field has an id and a data source.

### 7.6 Docking, launching and crystal transfer
Owner's words: "add in the ability to launch docked ships, rooks the only fighter/miner cannot unload its crystals into the dropship - it has to get its fill and leave orbit to sell.. dedicated miners with miner docks can unload and head out for more fills." Requirement as understood; owner to confirm in Q7.
1. Launch (owner answer): ships can be relaunched after docking with a dropship. A player can launch ships they own, and ships in their fleet that they have been given access to (set on the fleet screen), so launch needs an access check against fleet permissions (new work; the Fleet page is currently a placeholder). A docked ship (state `aboard`) can be launched from the open bay while the carrier is on the surface. Launch is an economic command, because it flips the hold status through the fsynced cargo path (the `deploy` effect) and its siblings are economic (F17). Implementation: reuse the release queue: launch moves the id from `sortie.docked` to `deployment.queue`; validation (F16) must accept the transition. A launch is a movement of custody state, not a buffered command.
2. Rooks: keep crystals in their own hold. Docking does not transfer them. A full Rook rides to orbit and its crystals are unloaded and sold there, as today.
3. Rooks (owner answer): fighters with a mining beam; they cannot dock at or unload into dedicated miner docks. What a ship can do depends on the components fitted in the modular ship designer; a player can fit as many miner docks as they like by giving up other components. Dedicated miner: keep `cls: 'fighter'`, add `role: 'miner'` in the manifest, bump the deployment config version (`minersPerPilot`). Differences between Rook and miner use a plain role check (Stage 8 advice: a capability table is premature for two roles). Owner answers: miner stats are three times a Rook's; the ship is modular, so its hold depends on its internal layout, namely how much storage is attached to its miner docks; a miner dock is 1.5 times the size of a small fighter hangar. So hold size is derived from attached storage modules, not a constant (the Fleet Lab block model is the place to express it). An unarmed hull needs a weapon-disable flag.
4. Transfer: a state-derived effect, like `dock`, `deploy` and `mine` in `mining.effects()`: a miner docked at a miner dock with the carrier on the surface transfers a bounded amount per tick, idempotent through the deterministic effect id, with no pilot command. A hold-to-hold move in one cargo-store transaction already exists in the `unload` effect and cannot split a debit from a credit. The transfer still goes through the conductor and journal (one fsynced commit, not worker-local). Transfers are free; the dropship hold (240) bounds a sortie. Owner decision (revised): orbital storage becomes 1000 (today 120, `circular/mining.js` line 26, a per-seat station asset), so a full 240 dropship hold unloads in one go. Changing the capacity changes the cargo fixture and the checkpoint `BUILD` hash (F21), so it ships with the other manifest changes (stage 0b).
5. Ship left behind (owner answer): it keeps going in its last direction until it runs out of energy, then crashes and crystallises. This matches the existing `loss` and crystal path (a recoverable crystal asset); the new work is coasting without a pilot until energy is zero. A miner within dock radius at ascent can still dock before the deadline; `abortAscent` remains the escape.
Stated code changes: `mining.initialize` (line 35), the `mine` effect assert (line 116), loss value, `dockOwn` (Rook-only), `manifest`, `ownerFor`, `validateCheckpoints`, and the `effects()` effect kinds. Start miner stats from the Fleet Lab "cutter" or "hauler" preset.
Interactions to test: Section 10.

## 8. Alternatives and non-chosen paths (summary)

Per-proposal alternatives are in 7.1 to 7.4. Not chosen: Rooks unloading to the dropship (owner direction), separate garage service, transfer as a pilot command (spends the per-seat economic limit and adds a second fsynced commit), unlimited-seat bots.

## 9. Gates

Stability gates (all must pass, one workload each):
- G1 Median tick at or below 75 ms and p95 at or below 75 ms on the four-ship fixture, 30 minutes, same machine as the pinned baseline (re-pin the baseline after the owner's build 6/7 run).
- G2 The same median and p95 on an 8-pilot fixture with the full roster, bots, and weather on, 30 minutes. Command: `tools/sim-players.cjs` at 8 pilots.
- G3 Conductor per-tick work does not rise by more than a budget set from the baseline stage table (owner to set, default 10 percent).
- G4 No duplicated or lost value across the crash matrix (Section 10 defines the matrix). Pass condition: the sum of all asset values and credits before and after every kill point is identical and every receipt is applied exactly once.
- G5 When the input log exists: replay from a keyframe matches the live run (state hash equal at a given tick). Until then this gate does not apply (F18).
- G6 Menu: a test walks every menu field and asserts an id and a data source.
- G7 CHANGELOG and DECISIONS updated.

## 10. Tests

Conservation: total energy across the dropship and serviced ships is unchanged by a transfer except for the declared efficiency loss; a crash mid-service leaves no created or lost energy or crystals; repair stops cleanly when the dropship runs out of matching crystals or battery; bays and modules change the rate and efficiency as specified.
Buffers and limits: movement flood (disk growth at most one commit per tick); economic commands durable after a kill; limits do not block normal play (normal play defined as the 8-pilot simulator profile); slow-client memory at the gateway stays under 64 MB per client (proposed bound). Prerequisite: a live NATS broker run, which has not happened on builds 4 to 7.
Crash matrix (kill points): between journal prepare and decide, between cargo commit and receipt, between marker and worker ack, between debit and credit of a transfer, during launch, power loss at each fsync boundary.
Garage: repeated garage actions after a crash are idempotent; paid-not-repaired and repaired-not-paid never occur; replacement does not collide with the first ship's loss receipt; two pilots selling at once.
Bots and roster: bot join and leave during play; slot claim races; bot identity cannot take a human seat.
Weather: sample is a pure function of (seed, tick, x, y); repeated runs give identical ship multipliers; a long idle in station.
Launch, dock and transfer: repeated transfers idempotent after a crash; dock, launch and bay-close races; ascent with miners outside; dropship hold full; transfer rate; economic rate limit does not throttle a miner loop.
Simulated pilots (`tools/sim-players.cjs`) at 8 pilots with command floods and a slow network (injected latency and jitter in the tool).

## 11. Risks and mitigations

| Risk | Impact | Mitigation | Test or gate |
|---|---|---|---|
| R1 Garage payment and application split across cargo store and worker | Lost or duplicated value | Service-owed marker with ack (7.3) | Crash matrix G4 |
| R2 Slot reuse collides with a prior loss receipt | Permanently LOST ship or double loss | New generation uid, hold and grant on activation | Garage test |
| R3 Per-pilot ship counts become uneven | Misrouted commands, hits, ghosts | Replace the stride with an id table in the manifest before miners or purchases | Manifest and routing tests |
| R4 Tick budget exceeded with 8 pilots, miners, bots and weather | Lag, desync risk | Measure at full pool size first, per-worker economy slices, raise the 128 cap deliberately (F19) | G2, G3 |
| R5 Checkpoint `BUILD` and manifest change | Existing worlds cannot resume | State "new worlds only"; version bump | Release note |
| R6 Bot abuse (wallet draining, repair loops, slot hoarding) | Economy exploit | Bots are pilots under the same limits and prices; claim limits; fees must exceed repair cost cycles | Bots and garage tests |
| R7 Miner stranded outside at ascent | Stuck custody | Deadline recall or loss path (7.6) | Ascent test |
| R8 Weather non-determinism | Replay mismatch | Pure function sampling (7.4) | Weather test |
| R9 Economic rate limit throttles gameplay | Pilot cannot cycle miners | Transfer is a derived effect, not a command | Transfer rate test |
| R10 Live NATS never tested on builds 4 to 7 | Hidden failures | Owner run of build 6/7; allow a broker download here if the owner permits | Prerequisite to G1 |
| R11 Two-worker split (`pilot%2`) imbalances load | Uneven tick time | Keep two workers; measure per-worker time | G2 |

## 12. Open questions for the owner

| Id | Question | Blocks | Default if unanswered |
|---|---|---|---|
| Q1 | ANSWERED: dynamic, start at $5 each; price rule deferred by the owner | 7.3 | Flat $5 until the rule exists |
| Q2 | ANSWERED: pilot chooses manual or automatic; automatic only if funds and resources allow | 7.3 | n/a |
| Q3 | Does a destroyed ship get replaced for a fee, and where does it appear | 7.3 | Yes, at the dropship, new generation |
| Q4 | ANSWERED: limit adjustable in game; players choose a valid drop location; test world about 20 times the default arena (area or side length?) | 7.2 | Area |
| Q5 | Do bots count against the seat limit (now adjustable) | 7.1 | Yes |
| Q6 | ANSWERED: gas is the radiation visual (one field); a ship's crystal core sets its radiation effectiveness; the crystal fuser is out of scope | 7.4 | n/a |
| Q7 | Confirm the launch, Rook and miner requirement as written in 7.6 | 7.6 | As written |
| Q8 | ANSWERED: left-behind ship coasts on its last heading until energy runs out, then crashes and crystallises | 7.6 | n/a |
| Q9 | PARTLY ANSWERED: stats 3 times a Rook, hold from attached storage, miner dock 1.5 times a small fighter hangar. Rooks cannot use miner docks. Dock count is whatever the designer allows; price is deferred | 7.6 | n/a |
| Q10 | Does a transfer take time (docking delay), and is it free | 7.6 | Short delay, free |
| Q12 | ANSWERED: orbital storage 1000, dropship hold 240 | 7.6 | n/a |
| Q11 | Re-pin the baseline from build 3 to a later build after a longer run | Gates | Re-pin after the owner's build 6/7 run |

## 13. Staging

0 Stabilisation: owner run of build 6/7 with a live NATS broker, re-pin baseline. Component, adjacency, hidden-interior and internal-damage requirements are in `docs/SHIP_COMPONENTS_AND_GARAGE_REQUIREMENTS_2026-11-29.md`. Built so far (build 9, plus launching docked ships, door rules and charge slots in builds 11 and 12): docked-ship recharge from the dropship battery (energy moved, not copied; loss counted), the `serviceSet` command, and the new surface HUD. Not built: repair, buy, orbit credits, miners, open roster, bots, ship weather. 0b Prerequisite refactor: id table in the manifest instead of the uniform stride, generation uid, manifest version bump. 1 Garage repair and recharge (7.3) on the current roster. 2 Open roster (7.2) with dormant slots, then garage buy and replace (needs dormant slots). 3 Bots (7.1). 4 Launch and miner (7.6). 5 Weather (7.4). 6 Menu (7.5) alongside each service. The input log (F18) is a separate work item and gate G5 waits for it.

## Referenced files

Game folder `Amann_Mini_MMO_V1`: `START_MINI_MMO.bat`, `READ_ME_MINI_MMO_FIRST.txt`, `prototypes/02-combat/` `circular-lobby.js`, `server.js`, `play-shard-conductor.js`, `play-shard-worker.js`, `command-menu.js`, `command-menu-model.js`, `fleet-lab.js`, `geographic-weather.js`, `modules/fleet-blocks.js`; `prototypes/02-combat/circular/` `coordinator.js`, `worker-runtime.js`, `checkpoint.js`, `deployment.js`, `sortie.js`, `intake.js`, `cargo-store.js`, `cargo-service.js`, `mining.js`; `prototypes/shared/wx/geo/ship-client.js`; `prototypes/shared/inventory/mission.js`; `tools/sim-players.cjs`. Repo: `docs/MINI_MMO_BASELINE_2026-11-29.md`. The game's own `docs/MINI_MMO_V1_2026-11-29.md` is in the game folder and not in this repo.
