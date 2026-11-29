# Amann Assault — Mini MMO next phase: open world, AI players, garage economy, weather (review target)

Status: draft for EGM review, 2026-11-29. Nothing in Sections 4 to 7 is built. Section 2 facts were read from the Mini MMO master build 7 source and are marked with file and line. Paths are relative to the game folder (`Amann_Mini_MMO_V1`).

## 1. Owner directives that bind every option

- Reuse, do not rewrite. R15 combat, GPU renderer, NATS bus, two active simulation workers, APPLY/CALCULATE barriers, journal, coordinator, cargo store and the existing tests stay.
- Follow the MassDrift architecture: ownership by entity (each ship has exactly one owning worker), APPLY then CALCULATE with read-only ghosts, deferred cross-worker claims, a conductor that only sequences ticks, stateless input validators, workers write their own bounded recovery slices, weather services move weather and workers sample it for their own ships. The conductor must stay as fast as possible. Source: the three MassDrift transcripts supplied 2026-11-29.
- Durability rule: full fsync for anything that can duplicate or lose value (cargo, credits, receipts, parts, custody, ownership, ship purchases and repairs) and for the deterministic log. No per-tick fsync for recovery frames. Command floods must not become disk floods (buffers and per-pilot limits exist since build 7).
- Costs must be cheap (owner).
- Stability gates stay: median tick at or below 75 ms on the four-ship fixture (build 5: 40.6 ms median, 12.4 ticks per second over 30 minutes), no duplicated or lost value after any crash.

## 2. Verified facts about the current build

| Fact | Evidence |
|---|---|
| The game runs in Circular Drop mode: a fixed-roster drop session, not an open world | `START_MINI_MMO.bat` sets `CIRCULAR_DROP=1`, `CIRCULAR_DURABLE=1`, `CIRCULAR_DEPLOYMENT=manifest-v1`, `CIRCULAR_MINING=rook-v1` |
| The lobby closes for good once the first drop starts | `prototypes/02-combat/circular-lobby.js` line 47: `if (phase !== 'open') throw Error('This drop is closed.')`; a late joiner is also refused by `attach` unless already a member |
| At most 8 seats, two teams, one live stream per seat | `server.js` line 55 (`MAX_SEATS` 2 to 8); `circular-lobby.js` `attach` refuses a member who is already connected |
| The ship roster is fixed when the world starts | `circular/coordinator.js` `validateCheckpoints` compares every checkpoint to `deployment.manifest(settings, roundId)` and rejects any change (`CHECKPOINT_ROSTER_MISMATCH`) |
| AI is refused in durable mode in three places | `circular/coordinator.js` line 167 and `circular/worker-runtime.js` line 88 (`AI_NOT_SUPPORTED`); `play-shard-conductor.js` line 106 refuses the `ai` message |
| Ships get no repair, recharge or replacement | `circular/sortie.js` line 25 ("no respawns, repairs or fresh inventory"); `circular/deployment.js` line 35 sets `dropNoRecharge`; README: no automatic replacement when destroyed |
| No code buys ships | grep for repair, recharge, garage, shipyard, buyShip finds nothing in the circular code |
| A ship builder already exists outside the drop path | `prototypes/02-combat/fleet-lab.js` and `modules/fleet-blocks.js` define ship blocks, including a "fleet tender: larger capital / repair" hull; it is not connected to the durable economy |
| The command menu is a small preview | `prototypes/02-combat/command-menu.js` is 55 dense lines. Home, Contracts and Fleet are static placeholders that say "not connected". Hangar lists the player's ships and their state. Market and Manifest are data-bound to the authoritative snapshot (parts, holds, extracted ships) through `command-menu-model.js` (34 lines, `project`, `allowed`). Filters are labelled but have no ids or data bindings |
| Weather never reached the durable simulation | `circular/checkpoint.js` refuses a simulation with weather hooks; the durable conductor never called `resetWeather()` (fixed in build 7, untested live); ships are not affected |
| Workers already own weather sampling in the non-durable path | `shared/wx/geo/ship-client.js` (`shipWeather`) leases tiles around a worker's own ships; `play-shard-worker.js` line 28 creates the hooks |
| A pilot's roster is one dropship plus Rooks; there is no miner class (code read) | `circular/deployment.js` lines 18 to 20: roles `dropship` and `rook`, classes `capital` and `fighter`, `rooksPerPilot` 1 to 8 |
| A Rook mines into its own hold and cannot hand crystals to the dropship on the surface; crystals reach orbit storage only after the carrier arrives and `orbitUnload` runs in orbit (code read) | `circular/mining.js` line 6 (`holdCapacity` 60) and line 27 (one hold asset per ship); `circular/sortie.js` lines 13 and 87 to 88 |
| Rooks dock by flying into the open rear bay or by `dockOwn`; there is no command to launch a docked ship during a sortie (code read) | `circular/sortie.js` lines 39 to 49 and 59 to 70 (state `aboard`); ships leave a bay only at the start of a drop (`circular/deployment.js` lines 82 to 93) or by `redeploy` |
| Command buffers and limits exist, tested on Linux only | `circular/intake.js`, `circular/coordinator.js` (buffered intake); not run against a live broker |

## 3. Problems to review

1. **Open world.** Other players cannot join the real world: the lobby closes, the roster and seats are fixed, one stream per seat, and the unit table is fixed at world start.
2. **AI players.** AI cannot log in during play or change count: refused in three places and the roster is fixed. AI behaviour inside the simulation is not part of the recorded inputs, so it is not replayable.
3. **Weather.** Fixed in build 7 only as far as announcing the world. Ships are unaffected. Effects wanted: the existing gas effects (energy cost, range, speed, lock quality) or the new radiation rules (matched 100%, adjacent minus 33%, opposite minus 66%, unresolved 16% versus 17%).
4. **Garage economy.** All existing ships should come into the garage; buy ships; repair ships; charge returning dropships and ships (energy and repair). Costs cheap.
5. **Home screen and menus.** Make the menu real: labelled, dynamic fields bound to data.
6. **Tests.** Buffers and limits, and whatever else the review judges relevant.
7. **Launching, docking and crystal transfer.** Added by the owner at the Stage 5 checkpoint: launch docked ships; Rooks (the only fighter and miner today) keep their crystals and must get their fill and leave orbit to sell; dedicated miners with miner docks can unload on the surface and head out for more fills. See 4.6.

## 4. Proposals (for the review to attack)

### 4.1 AI players as external bots (MassDrift style)
AI players become bot clients, not code inside the simulation. A bot service joins through the same lobby and command API as a human, sends commands through the gateway, and is subject to the same validators and rate limits. Every bot command is an ordinary recorded input, so replay and recovery are unchanged. Changing the AI count means starting or stopping bots. Open question: does a bot need a seat (limit 8) or an unlimited-seat bot class.

### 4.2 Open roster instead of a fixed roster
Options: (a) pre-allocate a larger pool of ship slots at world start (for example 8 pilots times several ships) and let players claim free slots at any time; (b) allow the roster to grow, which requires the checkpoint roster check, the worker ownership rule and the manifest to accept additions. (a) keeps the fixed-roster invariants and needs no checkpoint change.

### 4.3 Garage as an orbital service on the existing economy
Ships are already in the orbit manifest after extraction. A garage action is an economic command (durable, fsynced, rate limited): repair ship, recharge ship, buy ship (activate a pre-allocated slot), pay with the existing credits through the cargo store transaction path, applied by the worker when the ship is docked. A returning dropship and its docked ships are serviced automatically on arrival for a small fee, or free. Open: price table, automatic versus manual service, what a destroyed ship costs to replace.

### 4.4 Weather on ships by the owning worker
Reuse the worker-side weather client. The conductor carries only a weather version or clock number. Per-ship multipliers are already part of unit state in the checkpoint and would be reported in the frame when they change so replay sees them.

### 4.5 Menu
Bind Home to live data (pilot, wallet, ship counts by state, world status); Hangar becomes the garage; every field gets an id or name and a data source; pages without a service keep an explicit "not connected" state.

### 4.6 Docking, launching and crystal transfer (owner requirement)
Owner's words: "add in the ability to launch docked ships, rooks the only fighter/miner cannot unload its crystals into the dropship - it has to get its fill and leave orbit to sell.. dedicated miners with miner docks can unload and head out for more fills."

Requirement as understood (owner to confirm):
1. **Launch.** A docked ship (state `aboard`) can be launched from the carrier's open bay while the carrier is on the surface, using the existing bay launch geometry. Today a docked ship stays aboard until the carrier ascends.
2. **Rooks.** A Rook keeps its crystals in its own hold. Docking does not transfer them. A full Rook rides up with the dropship and the crystals are unloaded and sold in orbit, as today.
3. **Dedicated miner.** A new ship class with a larger hold and little or no armament. It can dock at a miner dock on the dropship, transfer its crystals into the dropship's hold on the surface, and launch again for another fill. The dropship hold has a capacity, so the total hauled per sortie is bounded.

Fit with MassDrift and the economy: all of one pilot's ships belong to one worker (`worker: pilot%2`), so a transfer is local to that worker, not a cross-worker claim. A transfer moves custody between two hold assets, so it is a cargo-store transaction with an idempotent receipt and a full fsync, rate limited like other economic commands. Launch is a movement command and can use the buffered path.

Interactions the review should test: the miner class needs roster slots (open roster 4.2, buying ships 4.3: a miner is something a pilot buys); the extraction effect at carrier arrival must include miner holds and the dropship hold without double counting (`circular/mining.js` line 94); what happens to a miner still outside when the carrier ascends or is lost; the window-closing and carrier-loss rules; checkpoint roster validation of a new class.

## 5. Open questions for the owner

- Cheap prices: repair, recharge, new ship, per-use or per-drop?
- Automatic servicing on dock, or pilot chooses?
- Does a destroyed ship get replaced for a fee, and where does it appear?
- Open roster limit (total pilots) and how new players are admitted mid-world.
- Weather effects: existing gas effects or the new radiation rules, and the numbers.
- Bots: do they count against the 8 seats?
- Miner: hold size, speed, any weapons, price. How many miner docks per dropship. The dropship hold capacity.
- A miner or Rook still outside when the carrier ascends: left behind, lost, or recalled automatically.
- Can Rooks also use a miner dock, or only miners.
- Does a transfer take time (a short docking delay), and is it free.

## 6. Tests the review should require

Buffers and limits: flood of movement commands (no disk growth beyond one commit per tick); economic commands stay durable after a kill; limit values do not block normal play; slow-client memory growth at the gateway. Crash and power loss at every durable boundary with no duplicated or lost cargo. Dupe test: kill between credit and receipt. Two pilots selling at once. Garage actions repeated after a crash (idempotent receipts). Bot join and leave during play. Roster claim races. Weather versions in replay. Long idle in station. Live run with the NATS broker (not yet run on this build). Simulated pilots (`tools/sim-players.cjs`) at 8 pilots with command floods and a slow network. Launch, dock and transfer: repeated transfers are idempotent after a crash; a crash between the debit and the credit of a transfer leaves no lost or doubled crystals; dock, launch and bay-close races; ascent with miners outside; dropship hold full; transfer rate limit.

## 7. Acceptance gates

Tick budget held with the new features on; no duplicated or lost value in the crash matrix; replay from a keyframe identical with bots and weather; all new fields labelled and bound; CHANGELOG and DECISIONS updated.

## Referenced files (game folder `Amann_Mini_MMO_V1`)

`prototypes/02-combat/circular-lobby.js`, `server.js`, `play-shard-conductor.js`, `command-menu.js`, `command-menu-model.js`; `prototypes/02-combat/circular/coordinator.js`, `worker-runtime.js`, `checkpoint.js`, `deployment.js`, `sortie.js`, `intake.js`, `cargo-store.js`, `mining.js`; `prototypes/shared/wx/geo/ship-client.js`; `docs/MINI_MMO_V1_2026-11-29.md`. Review history: `docs/MINI_MMO_BASELINE_2026-11-29.md`.
