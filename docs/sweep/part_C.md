> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Sweep part C

## NEXT_PHASE_REVIEW_TARGET_2026-11-29.md

| Item | Status | Where in TODO/work order | Note |
|---|---|---|---|
| C1 Reuse combat core, NATS, journal, coordinator, cargo store | SUPERSEDED | WO §13 | Two-worker limit replaced by any-number workers (TODO §3) |
| C2 Full fsync for value; no per-tick fsync for recovery | PLANNED | TODO §6 | Hot log for money and items; design awaits owner approval |
| C3 Cheap in-game prices | PLANNED | TODO §10 | Listed as price rule under ships and economy; no number |
| C4 Conductor speed: no new work on its critical path | PLANNED | TODO §4, §0 | Conductor back to one job; 75 ms tick to confirm |
| Non-goal: more than 8 pilots this phase | SUPERSEDED | TODO §10; WO §13 | Caps become settings; open roster is the plan |
| Non-goal: cross-worker transfers | SUPERSEDED | TODO §3 | Shards movable between workers now planned |
| Non-goal: player-to-player trading | NEEDS INFO | WO §13 | Only off-map station trading stated; P2P not addressed |
| Non-goal: replay of old worlds | DROPPED | - | Non-goal for this phase; not in TODO |
| Non-goal: migrating existing worlds (new worlds only) | PLANNED | TODO §3 | One fresh data folder for the shard build |
| Non-goal: in-simulation AI | SUPERSEDED | WO §13 | AI stand-ins join through admission service instead |
| MassDrift rules: conductor only sequences; stateless validators; worker slices | PLANNED | TODO §2, §4; WO §2 | Conductor one job; validators stateless; recovery stream |
| Weather services move weather; workers sample it for ships | SUPERSEDED | WO §4, §13 | Weather publishes maps; workers get change inputs only |
| Gate G1: median and p95 at or below 75 ms, four ships, 30 min | PLANNED | TODO §8 | Re-measure at 8, 16, 32+ pilots |
| Gate G2: 8 pilots with bots and weather, 30 min | PLANNED | TODO §8 | Bots and weather not yet built |
| Gate G3: conductor per-tick work within 10 percent of baseline | MISSING | - | No conductor work budget in TODO or work order |
| Gate G4: no duplicated or lost value across crash matrix | PLANNED | TODO §6, §7 | Crash tests with the owner |
| Gate G5: deterministic input log and keyframe replay match | PLANNED | TODO §10 | Server extras: deterministic input log and replay |
| Gate G6: every menu field has an id and data source (test) | MISSING | - | Menu not in TODO or work order |
| Gate G7: CHANGELOG and DECISIONS updated | MISSING | - | Documentation gate not in TODO |
| P1 Open world: players join mid-game | PLANNED | TODO §10; WO §11 | Open roster; admission service |
| P2 Bots log in during play and change count | PLANNED | TODO §10; WO §11, §13 | Bots connect through gateway and admission service |
| P3 Weather affects ships | PLANNED | TODO §9, §10 | Weather model and ship weather; owner decision first |
| P4 Garage: repair, recharge, buy, replace ships | PLANNED | TODO §10 | Buy and surface repair listed; garage not named |
| P5 Menu with labelled, dynamic fields | MISSING | - | Not in TODO or work order |
| P6 Launch docked ships and crystal transfer | PLANNED | TODO §10 | Miner docks listed; launch not named |
| P7 Tests for buffers, limits and related checks | MISSING | - | Flood and limit tests not in TODO |
| 7.1 Bots as external clients through admission and command API | PLANNED | TODO §10; WO §11 | Same path as players; counts as pilots |
| 7.1 Bot identity: admission token so bots cannot take human seats | MISSING | - | Impersonation guard not in TODO |
| 7.1 Bot commands become recorded inputs once input log exists | PLANNED | TODO §10 | Tied to deterministic input log |
| 7.1 Bot behaviour: land, gather minerals, attack when they can win | MISSING | - | Bot behaviour not in TODO |
| 7.1 Q5: bots count against the seat limit (default yes) | NEEDS INFO | WO §13 | WO implies bots join like players; no explicit answer |
| 7.1 In-worker AI for bots (rejected alternative) | DROPPED | - | Rejected: costs worker tick time |
| 7.1 Bot class with unlimited seats (rejected alternative) | DROPPED | - | Rejected: a bot is a pilot |
| 7.2 Option a: pre-allocated dormant ship slots claimed later | SUPERSEDED | WO §13 | Open roster with no fixed seats is the plan |
| 7.2 Option b: roster grows at runtime | PLANNED | TODO §10; WO §13 | Remove 8-seat and 128-player caps |
| 7.2 Pilot limit as a runtime setting (default 8) | PLANNED | WO §13 | Caps are settings; build for final MMO |
| 7.2 Players choose a valid drop location in the real MMO | MISSING | - | Admission rule not in TODO |
| 7.2 Q4: test world about 20 times default arena (area or side?) | NEEDS INFO | - | Area or side length still unclear |
| 7.2 Tick budget measured at full pool size | PLANNED | TODO §8 | Re-measure at 8, 16, 32+ pilots |
| 7.3 Recharge docked ship from dropship battery, energy moved | DONE | - | Staging says built in build 9; not verified here |
| 7.3 Repair docked ship with same-type crystals | PLANNED | TODO §10 | Listed as surface repair from crystals |
| 7.3 Servicing conservation tests (energy, crystals, crashes) | MISSING | - | Not in TODO or work order |
| 7.3 Repair and recharge bays or modules speed servicing | MISSING | - | Designer modules not in TODO |
| 7.3 Orbit servicing faster than surface; credits speed it up | SUPERSEDED | WO §13 | No money during play |
| 7.3 Converter and separator modules for crystals | MISSING | - | Not in TODO or work order |
| 7.3 Conveyors and pipes inside ships, laid out in designer | PLANNED | TODO §10 | Listed under crew and interiors |
| 7.3 Q2: pilot chooses manual or automatic servicing | MISSING | - | Answered; not in TODO |
| 7.3 Service-owed marker with ack for crash-safe servicing | MISSING | - | Not in TODO; compare pending items in TODO §6 |
| 7.3 Destroyed ship replaced as new generation (uid, hold, grant) | MISSING | - | Replacement after loss not in TODO |
| 7.3 Q3: replacement fee and where it appears | NEEDS INFO | WO §13 | Default yes at dropship; WO says no money in play |
| 7.3 Fleet access check for servicing and launch | MISSING | - | Fleet screen not in TODO |
| 7.3 Dynamic service prices from $5; price rule deferred | SUPERSEDED | WO §13 | No money during play |
| 7.3 Sell ships cheaply at the garage (Section 1) | SUPERSEDED | WO §13 | No money during play; off-map station trading |
| 7.3 Buy ship in game, carrier first | PLANNED | TODO §10 | Shelved hangar placement, build 68 |
| 7.3 Separate garage service worker (rejected alternative) | SUPERSEDED | WO §4 | Garage now a change-driven service |
| 7.3 Conductor applies HP repairs directly (rejected) | DROPPED | - | Only the owning worker mutates its ship |
| 7.4 Ship multipliers applied by the owning worker | SUPERSEDED | WO §4, §13 | Radiation sends change inputs; ship weather needs owner decision |
| 7.4 Weather sample as pure function of seed, tick, position | MISSING | - | Determinism contract not in TODO |
| 7.4 Weather hooks (projectile, impact) off in durable mode | MISSING | - | Not in TODO or work order |
| 7.4 Weather model choice (Band Lab bands, answered in WO §13) | PLANNED | TODO §9, §10 | WO answers the model; TODO still says pick one |
| 7.4 Gas display and ship multipliers from one weather field | PLANNED | WO §11 | Orbital view shows radiation layout; multipliers not covered |
| 7.4 Radiation match rules: 100, minus 33, minus 66 percent | MISSING | - | Radiation numbers not in TODO or work order |
| 7.4 Ship core crystal sets radiation effectiveness (Q6) | PLANNED | TODO §10 | Colour on ships and crystal cores |
| 7.4 Crystal fuser combining custom cores | DROPPED | - | Out of scope for now |
| 7.4 Weather schedule: last, after the garage | PLANNED | TODO §9 | After server is proven |
| 7.5 Home bound to live pilot, wallet, ship and world data | MISSING | - | Menu not in TODO or work order |
| 7.5 Hangar becomes the garage | MISSING | - | Garage menu not in TODO |
| 7.5 Explicit not-connected state for pages without a service | MISSING | - | Not in TODO or work order |
| 7.5 Menu shows the authoritative snapshot tick | MISSING | - | Not in TODO or work order |
| 7.5 Allowed branch for dock, launch and garage commands | MISSING | - | Not in TODO or work order |
| 7.6 Relaunch docked ship from open bay on surface | DONE | - | Staging says built in builds 11 and 12; not verified here |
| 7.6 Launch access check against fleet permissions | MISSING | - | Fleet screen not in TODO |
| 7.6 Rooks keep crystals; docking transfers none (Q7) | NEEDS INFO | - | Owner confirmation still open |
| 7.6 Rooks cannot unload into miner docks | PLANNED | TODO §10 | Miners and miner docks |
| 7.6 Dedicated miner role, stats three times a Rook | PLANNED | TODO §10 | Miners and miner docks; sizes answered in Q9 |
| 7.6 Miner hold from attached storage; dock 1.5 times hangar | PLANNED | TODO §10 | Designer-derived hold; Q9 partly answered |
| 7.6 Unarmed hull weapon-disable flag | MISSING | - | Not in TODO or work order |
| 7.6 Miner to dropship transfer: bounded per tick, no command | PLANNED | TODO §10 | Under miner docks |
| 7.6 Transfers go through conductor and fsynced journal | PLANNED | TODO §6 | Hot log design awaits owner approval |
| 7.6 Orbital storage 1000 (from 120) per seat | MISSING | - | Q12 answered; not in TODO or work order |
| 7.6 Ship left behind coasts on last heading, then crystallises | MISSING | - | Q8 answered; coasting not in TODO |
| 7.6 Miner in dock radius at ascent docks before deadline | MISSING | - | Ascent recall or loss path (R7) not in TODO |
| 7.6 Q10: transfer delay and cost (default short, free) | NEEDS INFO | - | Owner answer still open |
| 7.6 Economic rate limit must not throttle a miner loop (R9) | MISSING | - | Transfer as derived effect; not in TODO |
| 8 Rooks unloading into the dropship (rejected) | DROPPED | - | Owner direction; rejected |
| 8 Transfer as a pilot command (rejected) | DROPPED | - | Spends economic limit; rejected |
| 10 Crash matrix kill points for garage and transfers | PLANNED | TODO §6, §7 | Crash tests with the owner |
| 10 Conservation tests for energy and crystals | MISSING | - | Not in TODO or work order |
| 10 Buffer and limit tests: movement floods, economic bursts | MISSING | - | Not in TODO or work order |
| 10 Eight-pilot simulator with command floods and injected latency | MISSING | - | TODO §8 re-measures pilots only |
| 10 Gateway memory bound of 64 MB per slow client | MISSING | - | Proposed bound; not in TODO |
| 10 Bot and roster race tests (join, leave, slot claim) | MISSING | - | Not in TODO or work order |
| 10 Weather repeated-run determinism test | MISSING | - | Not in TODO or work order |
| 10 Launch, dock, bay race and ascent tests | MISSING | - | Not in TODO or work order |
| 10 Live NATS broker run before gate G1 | PLANNED | TODO §0, §10 | Owner live NATS runs and crash tests |
| R5 Existing worlds cannot resume; new worlds only | PLANNED | TODO §3 | One fresh data folder |
| R6 Bot abuse: wallet drain, repair loops, slot hoarding | MISSING | - | Not in TODO or work order |
| R10 Live NATS never tested on builds 4 to 7 | PLANNED | TODO §2, §10 | Turn on JetStream; live NATS runs |
| R11 Two-worker split imbalances load | SUPERSEDED | TODO §3 | Any number of workers replaces fixed pilot modulo 2 split |
| Q11 Re-pin the performance baseline after a longer run | MISSING | - | Not in TODO or work order |
| Stage 0 owner run of build 6/7 with live NATS; re-pin baseline | PLANNED | TODO §0 | Owner run listed for build 66 instead |
| Stage 0b id table, generation uids, manifest version bump | SUPERSEDED | WO §3 | Shards replace positional ids |
| Stage 1 garage repair and recharge on current roster | PLANNED | TODO §10 | Repair listed; recharge reported built |
| Stage 2 dormant slots, then garage buy and replace | SUPERSEDED | WO §13 | Dormant slots dropped with open roster design |
| Stage 3 bots | PLANNED | TODO §10 | Open roster and bots |
| Stage 4 launch and miners | PLANNED | TODO §10 | Miners listed; launch reported built |
| Stage 5 weather | PLANNED | TODO §9 | After server proven |
| Stage 6 menu alongside each service | MISSING | - | Not in TODO or work order |
| Input log as separate work item | PLANNED | TODO §10 | Deterministic input log and replay |
| Hidden-interior and internal-damage component requirements | MISSING | - | Referenced doc not covered in TODO or work order |

## HANDOFF.md

| Item | Status | Where in TODO/work order | Note |
|---|---|---|---|
| Decision 1: descent energy bank | DONE | - | 06-descent prototype in code map; not re-verified |
| Decision 2: battery vs shield tracks | MISSING | - | Not named in HANDOFF feature list or TODO |
| Decision 3: shield crowding | MISSING | - | Not named in HANDOFF feature list or TODO |
| Decision 4: part grid shapes | DONE | - | Part-grid builder in 06-descent; not re-verified |
| Decision 5: IFF and friendly fire | MISSING | - | Not named in HANDOFF feature list or TODO |
| Decision 6: artillery | MISSING | - | Not named in HANDOFF feature list or TODO |
| Decision 7: camera modes | MISSING | - | Not named in HANDOFF feature list or TODO |
| Decision 8: multiplayer world and salvage | MISSING | - | Salvage not in HANDOFF feature list or TODO |
| Decision 9: descent on the live map | MISSING | - | Not named in HANDOFF feature list or TODO |
| Decision 10: weighted-random parts | MISSING | - | Not named in HANDOFF feature list or TODO |
| Decision 11: capitals as dropships with weak points | MISSING | - | Carrier mode playable; weak points not confirmed |
| Decision 12: arc-entry locks | DONE | - | Built per HANDOFF section 4.1 |
| Decision 13: pacing | MISSING | - | Slow fights listed as known issue; no plan |
| Decision 14: turning radius | MISSING | - | Not named in HANDOFF feature list or TODO |
| Decision 15: APM-matched AI | MISSING | - | Not named in HANDOFF feature list or TODO |
| Decision 16: name Amann Assault | DONE | - | Name in use across HANDOFF and docs |
| Decision 17: cones, carrier, tutorial batch | DONE | - | Carrier and tutorial playable; cones built, untested |
| Decision 18: ships never stall | MISSING | - | Not named in HANDOFF feature list or TODO |
| Decision 19: MMO-ready architecture | SUPERSEDED | TODO §2 to §5; WO §1 to §3 | MassDrift layout replaces the earlier architecture |
| Decision 20: beat mode | DONE | - | Beat Battle playable; browser-tested per HANDOFF |
| Decision 21: turn mode (planned) | PLANNED | TODO §10 | Turn mode listed under fractal fleets and REP |
| Decision 22: weather architecture, effects off | SUPERSEDED | WO §4, §9, §13 | Owner now wants ship effects; change-driven weather |
| Decision 23: missiles, Fleet Battle, 8 players | DONE | TODO §10 (caps) | Built; missiles untested; 8-seat cap superseded |
| Decision 24A: player shards (scaling option A) | SUPERSEDED | TODO §3 | Shards adopted as the MassDrift layout |
| Decision 24B: location cells and hand-off (option B) | SUPERSEDED | TODO §2 | Hand-off brief covers shard moves |
| Decision 24C: fleet trackers that merge in engagements | MISSING | - | Not in TODO or work order |
| Decision 25: distance-map update levels (testing) | MISSING | - | Marked needs revisit; not in TODO or work order |
| Decision 26: fractal fleets (leash, rally, tethers, hangars) | PLANNED | TODO §10 | Fractal fleets listed; leash on by default (WO §13) |
| Decision 27: contracts and negotiation | PLANNED | TODO §10 | Contracts listed with escort and insurance |
| Decision 28: hiring market | PLANNED | TODO §10 | Hiring market listed under MMO identity |
| Decision 28: rescue alerts and blind bids | MISSING | - | Not in TODO or work order |
| Decision 29: REP reputation system | PLANNED | TODO §10 | Reputation (REP) listed; turn mode and REP gates open |
| Decision 30: ship sizes, roles, part customisation | PLANNED | TODO §10; WO §10 | Ship class data packs; size table held as data |
| Decision 31: network traffic plan, built part | DONE | - | Gzip and dead reckoning built; measurement not done |
| Decision 31: send only what each player can see | PLANNED | TODO §5; WO §1 | Visibility services (M7) |
| Decision 31: binary format for updates | PLANNED | TODO §5 | Packed frames later, 12 to 16 bytes per ship |
| Decision 31: hidden things never sent (anti-cheat) | PLANNED | TODO §10 | Server-side hiding of what players cannot see |
| Decision 31: slower updates for far or overhead units | MISSING | - | Not in TODO or work order |
| Decision 31: plan-change rules at helper boundaries | MISSING | - | Not in TODO or work order |
| Weather: global sky sim, regional bake, local sampling | DONE | - | Built in shared/wx per HANDOFF section 4.3 |
| Weather: WebGL shader for drawing, CPU fallback | PLANNED | TODO §10 | WebGL weather path listed under graphics |
| Radiation zones on a colour wheel (four types) | DONE | - | Zones built as look and feel only |
| Extraction with loot | MISSING | - | Not in TODO or work order |
| Deterministic battle core (seeded, two-phase tick) | DONE | - | sim.js per HANDOFF section 4.1 |
| Gzip per screen stream | DONE | - | Built and measured per HANDOFF section 6 |
| Dead reckoning on the screens | DONE | - | Built; server start verified; not measured |
| NATS adapter and separate weather program | PLANNED | TODO §2 | Adapter built; JetStream turn-on still planned |
| Turn-based mode | PLANNED | TODO §10 | Listed as turn mode; not started |
| Design: REP gates besides commanding (prices, deposits?) | NEEDS INFO | - | Owner to decide; open in HANDOFF section 8 |
| Design: what Level unlocks | NEEDS INFO | - | Owner to decide; open in HANDOFF section 8 |
| Design: exact size-class list, counters, exceptions | PLANNED | WO §10 | Collision size table has unknowns marked |
| Design: how much more of the map bigger ships see | NEEDS INFO | WO §11 | Orbital view and sensors partly cover it |
| Design: final ship names (placeholders) | NEEDS INFO | - | Owner to choose names |
| Design: weather v12 spec (never received) | SUPERSEDED | WO §13 | Latest Band Lab weather model chosen instead |
| Design: turn length for turn mode | NEEDS INFO | - | Owner to decide; open in HANDOFF section 8 |
| Next step 1: play session of untested features on HP and tablets | PLANNED | TODO §10 | Tablet testing listed; untested-feature sessions not named |
| Next step 2: measure dead reckoning | MISSING | - | Not in TODO or work order |
| Next step 3: distance map cautious reading, auto-switch, buffer reuse | MISSING | - | Decision 25 revisit not in TODO |
| Next step 4: WebGL shader for weather | PLANNED | TODO §10 | WebGL weather path |
| Next step 5: low-graphics toggle for tablets | PLANNED | TODO §10 | Listed under weather and graphics |
| Next step 6: hide hidden things server-side | PLANNED | TODO §10 | Server-side hiding of what players cannot see |
| Next step 7: gateway onto own process over NATS | PLANNED | TODO §1, §4 | Gateway copies and raw-inputs stream |
| Next step 8: first fractal-fleet slice | PLANNED | TODO §10 | Fractal fleets |
| Next step 9: docs/design notes per system | PLANNED | WO §11 | Single game design doc rundown planned |
| Known issue: 1,000-ship benchmark times out | SHELVED | - | Set aside per HANDOFF section 8 |
| Known issue: slow moving fights, one kill per 30 to 45 s | MISSING | - | Pacing not in TODO or work order |
| Known issue: carrier economy numbers are first guesses | PLANNED | TODO §10 | Price rule and carrier-first buying |
| Known issue: settings not sent until a change | MISSING | - | Harmless today; not in TODO |
| Convention: record every owner decision in DECISIONS.md | MISSING | - | Not in TODO; WO §11 only asks for a design doc |
| Convention: no sims or tests unless asked, cap 1 minute | SUPERSEDED | Memory note | Later owner rule: ask before runs over 5 minutes |
| MassDrift: recovery stream, last 8 slices per worker | PLANNED | TODO §2; WO §3 | Replaces the recorder |
| MassDrift: conductor tick barrier with acks | PLANNED | TODO §4 | Conductor waits for every done report |
| MassDrift: 400 ms tick (ours is 75 ms) | PLANNED | TODO §0 | Owner to confirm 75 ms |
| MassDrift: 72 shards and live shard migration | PLANNED | TODO §3 | Shard size copies MassDrift; moves between workers |
| MassDrift: JetStream raw inputs stream | PLANNED | TODO §4 | Gateway publishes inputs to raw-inputs stream |
| MassDrift: collision and visibility pods | PLANNED | TODO §5 | Visibility services; collision on hold |
| MassDrift: CPU-pinned pods | MISSING | - | Deployment detail not in TODO or work order |
| MassDrift: about 3 ms p99 bus latency at 4,000 players | MISSING | - | Target not in TODO or work order |
| Free hosting options for the server | NEEDS INFO | - | Options listed; owner has not chosen |

## RECORDER_LEDGER_DESIGN_2026-12-07.md

| Item | Status | Where in TODO/work order | Note |
|---|---|---|---|
| Move durability off the conductor into recorder and ledger | SUPERSEDED | TODO §2, §4 | MassDrift layout: recovery stream and hot log replace it |
| Recorder process with rolling crash-restore slices | SUPERSEDED | TODO §2, §8 | Recovery stream (last 8 slices) replaces the recorder |
| Recorder steps R1 to R3 (shadow, on, journal off tick path) | DONE | TODO §8 | Built in builds 61 to 63; old path removal planned |
| Recorder may lag; restore point 5 to 10 s old acceptable | SUPERSEDED | TODO §2 | Recovery stream keeps last 8 slices per worker |
| Restore point: one per second, keep 5 (Q1 answer) | SUPERSEDED | TODO §2 | Replaced by last 8 slices per worker |
| Recorder checks slices: dataHash, cursor, roster and owners | PLANNED | WO §3 | Verifier checks saved slices away from the tick |
| Frame-vs-checkpoint check sampled every 100 ticks | DONE | - | AMANN_FRAME_CHECK_EVERY built in R2 |
| Check every restore point (Q2) | PLANNED | WO §3 | Verifier, every few seconds |
| Log every tick's inputs for replay (Q2) | PLANNED | TODO §10 | Deterministic input log and replay |
| Failed check marks tick unusable and raises alarm | MISSING | - | Not in TODO or work order |
| Scaling: recorder groups, shards by modulo | SUPERSEDED | TODO §3 | Any number of workers; recorder removed |
| Ledger: value stays in one place (cargo store) | PLANNED | TODO §6 | Separate cargo, money and mining services |
| Ledger R4: keyed effects, epoch fencing, reconcile on restore | PLANNED | TODO §6, §7 | Not started; hot log design awaits owner review |
| Unique effect keys that survive replay (not tick number) | PLANNED | TODO §6 | Hot log unique event id (tick, worker, sequence) |
| Command keys (actor, request id) move to conductor intake | MISSING | - | Not in TODO or work order |
| Fencing epoch: old conductor and workers refused | MISSING | - | Not in TODO or work order |
| One owner per item (ledger owns value, workers own ships) | PLANNED | TODO §6; WO §5 | Value services split from workers |
| Reconcile on restore: patch holds and credits from ledger | PLANNED | TODO §7 | Crash takeover; ledger patch rule not stated |
| Replayed effects refused, never paid twice | PLANNED | TODO §6 | Hot log duplicate window |
| Accepted loss: ticks of movement and commands after restore point | MISSING | - | Owner accepted (Q3 yes); not in TODO |
| Replay the command log from the restore point (later option) | PLANNED | TODO §10 | Deterministic input log, gate G5 |
| Conductor keeps tick, orders commands, runs APPLY to FINALIZE | PLANNED | TODO §4 | Conductor one job |
| Conductor sends small tick record per tick to recorder | SUPERSEDED | WO §1 | Conductor sends tick start and reads done reports only |
| Conductor does not wait for recorder; waits for ledger on value ticks | PLANNED | WO §5 | Value events to hot log |
| Expected gain of about 50 to 75 ms per tick at 72 ships | PLANNED | TODO §3 | Measure slice bytes and parse time |
| Q4: ledger value list (credits, cargo, holds, parts, ownership, receipts) | PLANNED | TODO §6 | Value services for money, cargo and mining |
| Q4 extra: inventory, crystals, crystallized parts, planet items | MISSING | - | Not in TODO or work order |
| Async ledger effects shown as pending until receipt | PLANNED | TODO §6 | Items pending until hot log confirms |
| New save format needs fresh data folder; no migration | PLANNED | TODO §3 | One fresh data folder |
| Crash tests: kill conductor, recorder, ledger, worker | PLANNED | TODO §6, §7 | Crash tests with the owner |
| Remove old path after crash tests pass (R5) | PLANNED | TODO §8 | Remove recorder and 2-worker code after sign-off |
| Owner rule: fsync only what can dupe or lose value | PLANNED | TODO §6 | Hot log for money and items only |
| Owner rule: crash restore is a rolling window, not history | PLANNED | TODO §2 | Recovery stream |
| Scale settings: no hardcoded worker or seat counts | PLANNED | TODO §2 | Settings for shard count and move-back delay |
| Delegation: Sonnet builds R1 to R4, main session reviews | NEEDS INFO | - | Standing orders memory may replace this; not checked |

## POLISH_AUDIT_AND_PLAN_2026-11-30.md

| Item | Status | Where in TODO/work order | Note |
|---|---|---|---|
| Owner request: stop adding features, polish what exists | SUPERSEDED | TODO §2 to §10 | MassDrift rebuild and new feature backlog replace it |
| Marketplace: list a part for a price, cancel | DONE | - | Tested in install.test.js; not run live |
| Marketplace: buy at listed price, one receipt | DONE | - | Tested; real-coordinator effect test passes |
| Marketplace: durable economic path, 3 per second | DONE | - | Tested in intake tests |
| Marketplace: market page buttons list, buy, cancel | DONE | - | Built; not verified live |
| Live real sale between two browsers | PLANNED | TODO §10 | Live market sale check listed under ships and economy |
| Test-only fixture: world starts with a part in orbit storage | MISSING | - | Needed for the live market test; not in TODO |
| Rule: cannot descend while parts are for sale | MISSING | - | Earlier owner rule; not in TODO or work order |
| Crash to crystal: fatal damage gives wreck crystal (tested) | DONE | - | sortie and deployment tests; not real fire |
| Ships left outside at ascent crystallize | DONE | - | Tested in deployment tests |
| Real shot-down ship in a live game | PLANNED | TODO §10 | Crash-to-crystal live checks listed |
| Out-of-energy ship drifts, then crashes and crystallizes | MISSING | - | Owner rule; not checked; not in TODO |
| Destroyed ship's parts and cargo: loss receipt or wreck | PLANNED | WO §13 | Destroyed ship drops its cargo; uses item history |
| Another player mines a wreck | MISSING | - | Not in TODO or work order |
| Weather in the durable MMO (replace uniform stub) | PLANNED | TODO §9, §10 | Weather model and service listed; not yet in MMO |
| Crystal rain in colour combinations | MISSING | - | Not in TODO or work order |
| Weather as pure function of seed, tick, position | MISSING | - | Determinism route; not in TODO |
| Weather first effect: existing wheel drain only | PLANNED | TODO §9 | Weather affects ships in durable mode |
| Rain as keyed durable effect with per-window cap | MISSING | - | Not in TODO or work order |
| Interpolation so zones move smoothly between samples | MISSING | - | Owner asked earlier; not in TODO |
| Owner decision: which colour combination rains crystals | NEEDS INFO | - | Owner has not named the combination |
| Owner decision: rained crystals are ordinary minable crystals? | NEEDS INFO | - | Owner has not answered |
| Garage: big inside view, hull outline, grid, totals | DONE | - | Built and browser-checked |
| Garage: drag and drop from parts list with live ghost | DONE | - | Built this build; browser-checked |
| Garage: rotate while dragging (R key) and by button | DONE | - | Built and checked |
| Garage: move installed part; drop off hull to remove | DONE | - | Sandbox checked; real-ship move not live |
| Garage: ghost shows totals and neighbour effect changes | DONE | - | Built and checked |
| Garage: views Parts, Heat, Energy, Armour, Supply, Links | DONE | - | Built and checked |
| Garage: hover shows what affects a part and what it affects | DONE | - | Built and checked |
| Garage: views for crew coverage, repair and charge reach, scanner depth | MISSING | - | Those parts have no proximity rules yet |
| Garage: touch screen support tested on tablets | PLANNED | TODO §10 | Tablet testing listed under weather and graphics |
| Garage: very large grids (cruiser and up, titan canvas) | MISSING | - | SVG limit; not in TODO or work order |
| Open: pricing rule | PLANNED | TODO §10 | Price rule under ships and economy |
| Open: mid-world admission | PLANNED | TODO §10 | Open roster removes caps |
| Open: miner price and docks per dropship | PLANNED | TODO §10 | Miners and miner docks |
| Open: repair with crystals on the surface | PLANNED | TODO §10 | Surface repair from crystals |
| Open: station shop that creates parts | PLANNED | TODO §10 | Station shop under ships and economy |
| Open: per-Rook install and hull choice | MISSING | - | Not in TODO or work order |
| Open: miners, open roster, bots, ship weather | PLANNED | TODO §9, §10 | Listed in backlog |
| Open: weather interpolation pass | MISSING | - | Duplicate of interpolation row above; not in TODO |
| Open: owner's 30-minute run with Performance History export | PLANNED | TODO §8 | Re-measure at 8, 16, 32+ pilots |
| Failing tests: three server spectator tests, perf-overlay | MISSING | - | Fix or retire; not in TODO or work order |
| Tests needing a running broker: diagnostics-live, geographic-weather-live | MISSING | - | Fail without a broker; not in TODO |
| Live run: live install of an owned part into a Rook | MISSING | - | Never done; not in TODO |
| Live run: restart in the middle of a repair | MISSING | - | Never done; not in TODO |
| Data only: weapon roles, shields, field projection | MISSING | - | Not read by the simulation; not in TODO |
| Data only: scanner depth | PLANNED | WO §9 | Scanner service in the main world |
| Data only: manoeuvre modules and heat parts | PLANNED | TODO §9, §10 | Heat, power and manoeuvre abilities to simulate |
| Data only: condition rules, auto-rebooter, droid bay, minSize | PLANNED | TODO §10 | Droids listed; auto-rebooter not named |
| Huge and Titan size tiers and their two hulls | NEEDS INFO | WO §12 | Titan size is to decide per WO §13 |
| Freeze catalogue data until unused items are finished | MISSING | - | Recommendation; not in TODO or work order |
| Acceptance: re-runnable script and changelog saying live or tested | MISSING | - | Not in TODO or work order |
| Suggested order step 1: fixture and live market test | PLANNED | TODO §10 | Same as live market sale item |
| Suggested order step 2: live crash to crystal with real fire | PLANNED | TODO §10 | Same as real shot-down ship item |
| Suggested order step 5: owner 30-minute run to re-pin baseline | PLANNED | TODO §8 | Re-pin after the MassDrift builds |

## EGM_PROJECT_REVIEW_2026-12-09.md

| Item | Status | Where in TODO/work order | Note |
|---|---|---|---|
| Server goal: MassDrift shards, growing workers, ticking-only conductor, ledger | PLANNED | TODO §2 to §6 | Core server plan |
| Build 66 not yet run by owner | PLANNED | TODO §0 | Owner actions: run both launchers on build 66 |
| Conductor still has about nine jobs | PLANNED | TODO §4 | Conductor back to one job |
| No hand-off design yet; restore needs exactly 2 workers | PLANNED | TODO §2 | Hand-off brief and removal of 2-worker limit |
| Ships: heat, power, manoeuvre, condition rules are data only | PLANNED | TODO §9, §10 | Heat, power and manoeuvre abilities to simulate |
| Ships: live market test unconfirmed | PLANNED | TODO §10 | Live market sale check |
| Crew: stations in battle designed (builds 50 to 55) | PLANNED | TODO §9 | Stations in battle |
| Crew: walking in battle, boarding, droids, scanner design only | PLANNED | TODO §10 | Crew and interiors backlog |
| Weather: Band Lab, server thread, front-danger rule built | DONE | - | Built in builds 27 to 38 per review |
| Weather: durable mode rejects weather, ships unaffected | PLANNED | TODO §9 | Weather affects ships in durable mode |
| Fleet doctrine: v0 draft, placeholder numbers | PLANNED | TODO §9 | One fleet doctrine piece |
| Polish: failing tests fixed in build 46 | DONE | - | Per review; live checks still open |
| Parked: fractal fleets, contracts, hiring, REP, turn mode | PLANNED | TODO §10 | Backlog, after server proven |
| Parked: escort contracts, insurance, after-action, call in supplies | PLANNED | TODO §10 | MMO identity list |
| Parked: deterministic input log and replay (G5) | PLANNED | TODO §10 | Server extras |
| Parked: anti-cheat log | PLANNED | TODO §10 | Separate anti-cheat log |
| Parked: open roster, mid-world admission, bots, caps | PLANNED | TODO §10 | Server extras |
| Parked: miners, docks, surface repair, station shop, price rule | PLANNED | TODO §10 | Ships and economy |
| Parked: crew count and death, crew own fleet, battle-scale weather | PLANNED | TODO §10 | Crew and weather backlog |
| Parked: colour on ships and crystal cores | PLANNED | TODO §10 | Radiation effects depend on it |
| Parked: ability and heat sim, droids, interior sim, conveyors, atmosphere | PLANNED | TODO §10 | Crew and interiors backlog |
| Parked: server-side hiding of hidden things | PLANNED | TODO §10 | Server-side hiding |
| Parked: WebGL weather path | PLANNED | TODO §10 | Weather and graphics |
| Parked: low-graphics toggle | PLANNED | TODO §10 | Weather and graphics |
| Parked: weather interpolation | MISSING | - | Not in TODO or work order |
| Parked: tablet testing | PLANNED | TODO §10 | Weather and graphics |
| Parked: live NATS runs on builds 4 to 66 | PLANNED | TODO §0, §10 | Live NATS runs and crash tests |
| Parked: deferred crash tests | PLANNED | TODO §6, §7 | Crash tests with the owner |
| Skills rule: crewStep still gives time-based XP | PLANNED | TODO §10 | Crew skills from commands, not time |
| Contradiction: fixed two-worker and fixed roster assumptions | SUPERSEDED | TODO §3; WO §13 | Any-number workers and open roster replace them |
| Contradiction: old recovery model (1 per second or 200-tick ring) | SUPERSEDED | TODO §2 | Last 8 slices per worker is the decision |
| Re-decide interior and crew recovery sections | PLANNED | TODO §1 | Mark INTERIOR sections 4 and 8 superseded |
| Conductor-side work moved under one job and ledger | PLANNED | TODO §4, §6 | Garage markers and journal capture move |
| Shard size: 72 default versus owner wants small shards | SUPERSEDED | WO §13 | Dozens of shards, as a setting |
| Shard by player, never location, versus gravity placement | NEEDS INFO | - | Gravity placement section not covered here |
| Order conflict: ledger before shards versus hand-off first | SUPERSEDED | WO §8; TODO §2 | Follow TODO; hand-off first |
| Three weather models (storm, planet, Band Lab) | SUPERSEDED | WO §13 | Latest Band Lab model chosen |
| Weather: every worker steps the sky versus one server thread | SUPERSEDED | WO §4 | Weather service publishes maps |
| Crystals from scripted storms versus emergent gas-to-crystal | NEEDS INFO | - | Two plans conflict; owner has not chosen |
| Weather effects: handoff says off, front danger assumes on | SUPERSEDED | WO §13 | Ship effects now wanted; change-driven checks |
| Data freeze: POLISH freezes unused data, builds 39 to 47 added more | MISSING | - | Freeze not in TODO or work order |
| Hard-coded numbers: fit refresh, automation runs, clamps, caps, timeouts | PLANNED | TODO §2; WO §1 | Nothing hard-coded; settings for each limit |
| Superseded docs not marked (11-22 HANDOFF, NEXT_PHASE) | PLANNED | TODO §1 | HANDOFF banner exists; TODO item unchecked |
| Roadmap 1: owner runs build 66 with both launchers | PLANNED | TODO §0 | Same as build 66 owner action |
| Roadmap 2: freeze stopgap value code | DONE | TODO §1 | Checked in TODO §1 |
| Roadmap 2: mark superseded docs | PLANNED | TODO §1 | Still unchecked |
| Roadmap 3: hand-off design on paper, versioned pull-based map | PLANNED | TODO §2 | Hand-off brief and recovery stream |
| Roadmap 4: hand-off network simulation, no game files touched | PLANNED | WO §9 | Hand-off simulation for measurements |
| Roadmap 5: conductor diet, coordinator split into map keeper and services | MISSING | TODO §2 | Single coordinator in TODO; split not planned |
| Roadmap 6: shards and hand-off in game, one fresh data folder | PLANNED | TODO §3 | One fresh data folder |
| Roadmap 7: validators (M2) scale with players | PLANNED | TODO §4 | Validators stateless, many copies |
| Roadmap 8: ledger (M5), crash tests with owner | PLANNED | TODO §6, §7 | Money and items hot log |
| Roadmap 9: takeover and spares (M4), visibility (M7), M6 sign-off | PLANNED | TODO §5, §7, §8 | Failure handling and finish |
| Roadmap 10: Band weather as one bus service, after step 6 | PLANNED | TODO §9 | Weather model and service |
| Roadmap 11: re-measure tick budget, stations, walking, live checks | PLANNED | TODO §8, §9 | Re-measure and polish checks |
| Roadmap 12: one doctrine slice, then contracts, REP, fractal fleets | PLANNED | TODO §9 | After server proven |
| Risk: unproven base, build 66 not run, hand-off missing | PLANNED | TODO §0, §2 | Owner run and hand-off brief |
| Risk: coordinator or ledger becomes overloaded component | MISSING | - | Split of coordinator not in TODO |
| Risk: feature sprawl on a moving server | PLANNED | TODO §9 | Contracts and fractal fleets wait |
| Owner: dated docs are history; mark superseded, do not rewrite | PLANNED | TODO §1 | Same action as superseded docs item |
| Owner: copy MassDrift; any difference must be stated and justified | PLANNED | WO §10 | MassDrift architecture is the core |
| Owner: no component may become next bottleneck | PLANNED | WO §1; TODO §1 | Every service reports load |
| Owner: every service reports load to Services table | PLANNED | TODO §1; WO §1 | Short load table |
| Owner: write what grows with player count per service | PLANNED | TODO §1 | Short load table item |
| Owner: no job that grows with players without many copies | PLANNED | WO §1 | Workers and gateways run many copies |
| Comprehension-test fixes in HANDOFF_2026-12-09 | DONE | - | Per review: order, glossary, build location, open questions |
| Hand-off brief pass criteria and first task | PLANNED | TODO §2 | Pass or fail numbers listed |
