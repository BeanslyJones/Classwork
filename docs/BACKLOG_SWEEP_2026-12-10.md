> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Backlog sweep 2026-12-10

> **Read with care (2026-12-10):** first-pass Haiku sweep, partly rebuilt from notes after a context reset, so spot-check before relying on a status. Some "MISSING" items were deliberately dropped as drift by the Stage 8 MassDrift check (two-phase hand-off, placement comparison, early warning before M3). Treat those as DROPPED unless the owner revives them.

Every idea, feature, to-do, wish and open question found in the docs in scope. Status key: DONE, PLANNED (in TODO or work order), SHELVED, DROPPED, MISSING (mentioned, not tracked), NEEDS INFO (planned or open, no decision).

## Server

| Item | Status | Source doc |
|---|---|---|
| One conductor owns world truth | PLANNED | WORK_ORDER_TARGET_ARCHITECTURE.md |
| Workers simulate ships in APPLY/CALCULATE two-phase tick | PLANNED | WORK_ORDER_TARGET_ARCHITECTURE.md |
| Ships sharded by player (frozen rule) | PLANNED | CORE_RULES.md |
| Clock tick mode AMANN_TICK=clock (build 64) | DONE | PENDING_WORK_2026-12-07.md |
| Mining settlement once per second, AMANN_SETTLE=point (build 65) | DONE | PENDING_WORK_2026-12-07.md |
| Journal process and value queue off the tick (build 66) | DONE | PENDING_WORK_2026-12-07.md |
| Recorder R1 to R3 (builds 61 to 63) | DONE | RECORDER_LEDGER_DESIGN_2026-12-07.md |
| Checkpoint slimming (build 58) | DONE | PENDING_WORK_2026-12-07.md |
| Tick pacing (build 59) | DONE | PENDING_WORK_2026-12-07.md |
| Workers and seats as settings (build 60) | DONE | PENDING_WORK_2026-12-07.md |
| Freeze stopgap value code | DONE | TODO_MASSDRIFT_COMPLIANCE.md |
| Live NATS run in build 9 container | DONE | LIVE_NATS_RUN_2026-11-29.md |
| Cargo store activate and recorder epoch fencing | DONE | RECORDER_LEDGER_DESIGN_2026-12-07.md |
| Recovery stream keeps last 8 slices per worker | PLANNED | MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md |
| Only the dead worker's shards move on failure | PLANNED | MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md |
| JetStream on | PLANNED | MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md |
| Shards setting | PLANNED | MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md |
| Visibility pods | PLANNED | MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md |
| Hot log proposal via JetStream needs owner approval | PLANNED | TODO_MASSDRIFT_COMPLIANCE.md |
| Run build 66 with virtual players | PLANNED | TODO_MASSDRIFT_COMPLIANCE.md |
| 75 ms tick: confirm with owner | NEEDS INFO | TODO_MASSDRIFT_COMPLIANCE.md |
| Conductor reassigns shards: answered in 4a, TODO still asks | NEEDS INFO | TODO_MASSDRIFT_COMPLIANCE.md |
| Collision pods | DROPPED | MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md |
| Fires | DROPPED | WORK_ORDER_TARGET_ARCHITECTURE.md |
| Location zones as shard unit | DROPPED | CORE_RULES.md |
| Network mode L | SHELVED | PENDING_WORK_2026-12-07.md |
| Early warning: drain sick worker to warm spare | MISSING | MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md |
| Two-phase hand-off protocol with rollback and timeouts | MISSING | EGM_DESIGN_CRITIC_2026-12-09.md |
| Hand-off network simulation before game changes | MISSING | MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md |
| Ledger rewind to tick T and stated max loss per crash | MISSING | EGM_DESIGN_CRITIC_2026-12-09.md |
| Reconcile restored world from ledger after rollback | MISSING | RECORDER_LEDGER_DESIGN_2026-12-07.md |
| Known mining duplication on crash between settle and verify | MISSING | PENDING_WORK_2026-12-07.md |
| Recorder R4 and R5 (reconcile, anti-dupe) | MISSING | RECORDER_LEDGER_DESIGN_2026-12-07.md |
| Keyed ledger for value (epoch fencing part 2) | NEEDS INFO | RECORDER_LEDGER_DESIGN_2026-12-07.md |
| Buffered journal lanes | MISSING | MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md |
| Shots and burst model | NEEDS INFO | MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md |
| Growth rule for cores | NEEDS INFO | MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md |
| Placement plug-in: balance first, pass/fail comparison | MISSING | MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md |
| Moving ships and gravity idea | NEEDS INFO | MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md |
| Fault list K0 to K17 still open | MISSING | PENDING_WORK_2026-12-07.md |
| Station leases on server survive restart | MISSING | PENDING_WORK_2026-12-07.md |

## Ships/garage

| Item | Status | Source doc |
|---|---|---|
| Component scales and catalogue packs (builds 9 to 17) | DONE | SHIP_COMPONENTS_AND_GARAGE_REQUIREMENTS_2026-11-29.md |
| Ship component system and garage | DONE | SHIP_COMPONENT_BIBLE_V0_2026-11-29.md |
| Hull outlines | DONE | SHIP_COMPONENT_BIBLE_V0_2026-11-29.md |
| Neighbour interaction rules between components | NEEDS INFO | SHIP_COMPONENT_BIBLE_V0_2026-11-29.md |
| Buying ships in garage (build 68) | SHELVED | TODO_MASSDRIFT_COMPLIANCE.md |
| Small craft parts, maneuvers and heat | NEEDS INFO | SMALL_CRAFT_PARTS_MANEUVERS_AND_HEAT_2026-11-30.md |
| Interior damage applyHit | MISSING | SHIP_COMPONENT_BIBLE_V0_2026-11-29.md |
| Interior damage repair and visibility | MISSING | INTERIOR_DAMAGE_REPAIR_AND_VISIBILITY_2026-11-30.md |
| Balance pass on all pack numbers | MISSING | POLISH_AUDIT_AND_PLAN_2026-11-30.md |
| Garage gaps from polish audit | MISSING | POLISH_AUDIT_AND_PLAN_2026-11-30.md |
| Replace destroyed ship | MISSING | NEXT_PHASE_REVIEW_TARGET_2026-11-29.md |
| Small-craft AI steering (D1) | MISSING | PENDING_WORK_2026-12-07.md |
| Rooks unloading crystals into dropship | DROPPED | NEXT_PHASE_REVIEW_TARGET_2026-11-29.md |
| Launch, miner and transfer flow (7.6) | MISSING | NEXT_PHASE_REVIEW_TARGET_2026-11-29.md |

## Crew/interiors/boarding

| Item | Status | Source doc |
|---|---|---|
| Crew walking and stations (builds 39 to 47) | DONE | CREW_WALKING_AND_STATIONS_2026-12-07.md |
| Station claims in battle (builds 49 to 55) | DONE | STATIONS_IN_BATTLE_DESIGN_2026-12-07.md |
| Battle fit multipliers: speed, fire rate, armour | DONE | STATIONS_IN_BATTLE_DESIGN_2026-12-07.md |
| Interiors private to owning seat | PLANNED | WORK_ORDER_TARGET_ARCHITECTURE.md |
| Automation sub-AI for stations | NEEDS INFO | STATIONS_IN_BATTLE_DESIGN_2026-12-07.md |
| Interior view (build 67) | SHELVED | TODO_MASSDRIFT_COMPLIANCE.md |
| Advanced modules need an operated station on large ships | MISSING | PENDING_WORK_2026-12-07.md |
| Separate player identity from seat | MISSING | PENDING_WORK_2026-12-07.md |
| Walking leases B1 to B4 | MISSING | PENDING_WORK_2026-12-07.md |
| Boarding in battle | NEEDS INFO | STATIONS_IN_BATTLE_DESIGN_2026-12-07.md |
| Boarding recovery helper (9a) | NEEDS INFO | WORK_ORDER_TARGET_ARCHITECTURE.md |
| Packed frames | SHELVED | PENDING_WORK_2026-12-07.md |

## Weather

| Item | Status | Source doc |
|---|---|---|
| Band model (Band Lab) (builds 22 to 38) | DONE | PLANETARY_WEATHER_LAYERS_PLAN_2026-12-04.md |
| Server weather thread | DONE | PLANETARY_WEATHER_LAYERS_PLAN_2026-12-04.md |
| Rad map | DONE | PLANETARY_WEATHER_LAYERS_PLAN_2026-12-04.md |
| Front danger meter | DONE | PLANETARY_WEATHER_LAYERS_PLAN_2026-12-04.md |
| Weather clock: 1 sky second per 23 game seconds | DONE | PLANETARY_WEATHER_LAYERS_PLAN_2026-12-04.md |
| Weather is emergent (frozen rule) | PLANNED | CORE_RULES.md |
| Planet 1,000 miles diameter | PLANNED | PLANETARY_WEATHER_LAYERS_PLAN_2026-12-04.md |
| Crystal rain from storms: durable, keyed, capped | MISSING | WEATHER_IN_THE_MMO_PLAN_2026-12-03.md |
| Storms in the MMO | NEEDS INFO | WEATHER_IN_THE_MMO_PLAN_2026-12-03.md |
| Absorbed-pocket crystals | SHELVED | WEATHER_IN_THE_MMO_PLAN_2026-12-03.md |
| Rotation and Coriolis | NEEDS INFO | WEATHER_IN_THE_MMO_PLAN_2026-12-03.md |
| Three weather plans conflict; pick one | NEEDS INFO | PLANETARY_WEATHER_LAYERS_PLAN_2026-12-04.md |
| Sensors and altitude layers | MISSING | PLANETARY_WEATHER_LAYERS_PLAN_2026-12-04.md |
| Orbital storage of 1,000 | MISSING | NEXT_PHASE_REVIEW_TARGET_2026-11-29.md |
| Weather in menu and polish (7.4) | MISSING | POLISH_AUDIT_AND_PLAN_2026-11-30.md |

## Economy

| Item | Status | Source doc |
|---|---|---|
| Cargo store fsync | DONE | PENDING_WORK_2026-12-07.md |
| Mining value counts once saved | DONE | PENDING_WORK_2026-12-07.md |
| Service-owed marker | NEEDS INFO | WORK_ORDER_TARGET_ARCHITECTURE.md |
| Hot log via JetStream (value queue) | PLANNED | TODO_MASSDRIFT_COMPLIANCE.md |
| Ledger reconcile and anti-dupe rules | MISSING | RECORDER_LEDGER_DESIGN_2026-12-07.md |
| Journal five-transaction merge | DROPPED | RECORDER_LEDGER_DESIGN_2026-12-07.md |
| Marketplace gaps | MISSING | POLISH_AUDIT_AND_PLAN_2026-11-30.md |
| Live extraction and sale check (K14) | MISSING | PENDING_WORK_2026-12-07.md |
| Absorbed crystals sell path | NEEDS INFO | WEATHER_IN_THE_MMO_PLAN_2026-12-03.md |

## Fleet/MMO identity

| Item | Status | Source doc |
|---|---|---|
| Fleet doctrine v0 | NEEDS INFO | FLEET_DOCTRINE_V0_2026-11-30.md |
| Bots (7.1) | MISSING | NEXT_PHASE_REVIEW_TARGET_2026-11-29.md |
| Open roster (7.2): TODO lists it, NEXT_PHASE rejected option (b) | NEEDS INFO | NEXT_PHASE_REVIEW_TARGET_2026-11-29.md |
| Garage flow (7.3) | MISSING | NEXT_PHASE_REVIEW_TARGET_2026-11-29.md |
| Menu (7.5) | MISSING | LATER_NOTES_2026-11-29.md |
| Gates G1 to G7 and questions Q1 to Q12 open | NEEDS INFO | NEXT_PHASE_REVIEW_TARGET_2026-11-29.md |
| Mini MMO build 3 baseline | DONE | MINI_MMO_BASELINE_2026-11-29.md |
| Coordinator: split (EGM_WEEK) vs one coordinator (STAGE8) | NEEDS INFO | EGM_WEEK_REVIEW_2026-12-09.md |

## Graphics/client

| Item | Status | Source doc |
|---|---|---|
| Menu and UI notes | MISSING | LATER_NOTES_2026-11-29.md |
| Buy-ships UI (build 68) | SHELVED | TODO_MASSDRIFT_COMPLIANCE.md |
| Dead reckoning measurement | MISSING | MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md |
| Packed frames display | SHELVED | PENDING_WORK_2026-12-07.md |

## Process/testing

| Item | Status | Source doc |
|---|---|---|
| Stage 8 MassDrift conformance review | DONE | EGM_STAGE8_MASSDRIFT_CONFORMANCE_2026-12-09.md |
| Live NATS container run | DONE | LIVE_NATS_RUN_2026-11-29.md |
| Ask owner before runs over 5 minutes | NEEDS INFO | notes/CLAUDE_MEMORY_NOTES_2026-12-09.md |
| Conflicting TODO and review docs need reconciling | NEEDS INFO | TODO_MASSDRIFT_COMPLIANCE.md |
| Build numbers for interior view and buying ships shift across docs | NEEDS INFO | TODO_MASSDRIFT_COMPLIANCE.md |
| Bible comparison follow-ups | MISSING | MASSDRIFT_BIBLE_COMPARISON_2026-12-09.md |
| Worker offload plan | PLANNED | WORKER_OFFLOAD_PLAN_2026-12-10.md |

## MISSING and NEEDS INFO

| Area | Item | Status | Source doc |
|---|---|---|---|
| Server | 75 ms tick: confirm with owner | NEEDS INFO | TODO_MASSDRIFT_COMPLIANCE.md |
| Server | Conductor reassigns shards: answered in 4a, TODO still asks | NEEDS INFO | TODO_MASSDRIFT_COMPLIANCE.md |
| Server | Early warning: drain sick worker to warm spare | MISSING | MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md |
| Server | Two-phase hand-off protocol with rollback and timeouts | MISSING | EGM_DESIGN_CRITIC_2026-12-09.md |
| Server | Hand-off network simulation before game changes | MISSING | MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md |
| Server | Ledger rewind to tick T and stated max loss per crash | MISSING | EGM_DESIGN_CRITIC_2026-12-09.md |
| Server | Reconcile restored world from ledger after rollback | MISSING | RECORDER_LEDGER_DESIGN_2026-12-07.md |
| Server | Known mining duplication on crash between settle and verify | MISSING | PENDING_WORK_2026-12-07.md |
| Server | Recorder R4 and R5 (reconcile, anti-dupe) | MISSING | RECORDER_LEDGER_DESIGN_2026-12-07.md |
| Server | Keyed ledger for value (epoch fencing part 2) | NEEDS INFO | RECORDER_LEDGER_DESIGN_2026-12-07.md |
| Server | Buffered journal lanes | MISSING | MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md |
| Server | Shots and burst model | NEEDS INFO | MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md |
| Server | Growth rule for cores | NEEDS INFO | MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md |
| Server | Placement plug-in: balance first, pass/fail comparison | MISSING | MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md |
| Server | Moving ships and gravity idea | NEEDS INFO | MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md |
| Server | Fault list K0 to K17 still open | MISSING | PENDING_WORK_2026-12-07.md |
| Server | Station leases on server survive restart | MISSING | PENDING_WORK_2026-12-07.md |
| Ships/garage | Neighbour interaction rules between components | NEEDS INFO | SHIP_COMPONENT_BIBLE_V0_2026-11-29.md |
| Ships/garage | Small craft parts, maneuvers and heat | NEEDS INFO | SMALL_CRAFT_PARTS_MANEUVERS_AND_HEAT_2026-11-30.md |
| Ships/garage | Interior damage applyHit | MISSING | SHIP_COMPONENT_BIBLE_V0_2026-11-29.md |
| Ships/garage | Interior damage repair and visibility | MISSING | INTERIOR_DAMAGE_REPAIR_AND_VISIBILITY_2026-11-30.md |
| Ships/garage | Balance pass on all pack numbers | MISSING | POLISH_AUDIT_AND_PLAN_2026-11-30.md |
| Ships/garage | Garage gaps from polish audit | MISSING | POLISH_AUDIT_AND_PLAN_2026-11-30.md |
| Ships/garage | Replace destroyed ship | MISSING | NEXT_PHASE_REVIEW_TARGET_2026-11-29.md |
| Ships/garage | Small-craft AI steering (D1) | MISSING | PENDING_WORK_2026-12-07.md |
| Ships/garage | Launch, miner and transfer flow (7.6) | MISSING | NEXT_PHASE_REVIEW_TARGET_2026-11-29.md |
| Crew/interiors/boarding | Automation sub-AI for stations | NEEDS INFO | STATIONS_IN_BATTLE_DESIGN_2026-12-07.md |
| Crew/interiors/boarding | Advanced modules need an operated station on large ships | MISSING | PENDING_WORK_2026-12-07.md |
| Crew/interiors/boarding | Separate player identity from seat | MISSING | PENDING_WORK_2026-12-07.md |
| Crew/interiors/boarding | Walking leases B1 to B4 | MISSING | PENDING_WORK_2026-12-07.md |
| Crew/interiors/boarding | Boarding in battle | NEEDS INFO | STATIONS_IN_BATTLE_DESIGN_2026-12-07.md |
| Crew/interiors/boarding | Boarding recovery helper (9a) | NEEDS INFO | WORK_ORDER_TARGET_ARCHITECTURE.md |
| Weather | Crystal rain from storms: durable, keyed, capped | MISSING | WEATHER_IN_THE_MMO_PLAN_2026-12-03.md |
| Weather | Storms in the MMO | NEEDS INFO | WEATHER_IN_THE_MMO_PLAN_2026-12-03.md |
| Weather | Rotation and Coriolis | NEEDS INFO | WEATHER_IN_THE_MMO_PLAN_2026-12-03.md |
| Weather | Three weather plans conflict; pick one | NEEDS INFO | PLANETARY_WEATHER_LAYERS_PLAN_2026-12-04.md |
| Weather | Sensors and altitude layers | MISSING | PLANETARY_WEATHER_LAYERS_PLAN_2026-12-04.md |
| Weather | Orbital storage of 1,000 | MISSING | NEXT_PHASE_REVIEW_TARGET_2026-11-29.md |
| Weather | Weather in menu and polish (7.4) | MISSING | POLISH_AUDIT_AND_PLAN_2026-11-30.md |
| Economy | Service-owed marker | NEEDS INFO | WORK_ORDER_TARGET_ARCHITECTURE.md |
| Economy | Ledger reconcile and anti-dupe rules | MISSING | RECORDER_LEDGER_DESIGN_2026-12-07.md |
| Economy | Marketplace gaps | MISSING | POLISH_AUDIT_AND_PLAN_2026-11-30.md |
| Economy | Live extraction and sale check (K14) | MISSING | PENDING_WORK_2026-12-07.md |
| Economy | Absorbed crystals sell path | NEEDS INFO | WEATHER_IN_THE_MMO_PLAN_2026-12-03.md |
| Fleet/MMO identity | Fleet doctrine v0 | NEEDS INFO | FLEET_DOCTRINE_V0_2026-11-30.md |
| Fleet/MMO identity | Bots (7.1) | MISSING | NEXT_PHASE_REVIEW_TARGET_2026-11-29.md |
| Fleet/MMO identity | Open roster (7.2): TODO lists it, NEXT_PHASE rejected option (b) | NEEDS INFO | NEXT_PHASE_REVIEW_TARGET_2026-11-29.md |
| Fleet/MMO identity | Garage flow (7.3) | MISSING | NEXT_PHASE_REVIEW_TARGET_2026-11-29.md |
| Fleet/MMO identity | Menu (7.5) | MISSING | LATER_NOTES_2026-11-29.md |
| Fleet/MMO identity | Gates G1 to G7 and questions Q1 to Q12 open | NEEDS INFO | NEXT_PHASE_REVIEW_TARGET_2026-11-29.md |
| Fleet/MMO identity | Coordinator: split (EGM_WEEK) vs one coordinator (STAGE8) | NEEDS INFO | EGM_WEEK_REVIEW_2026-12-09.md |
| Graphics/client | Menu and UI notes | MISSING | LATER_NOTES_2026-11-29.md |
| Graphics/client | Dead reckoning measurement | MISSING | MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md |
| Process/testing | Ask owner before runs over 5 minutes | NEEDS INFO | notes/CLAUDE_MEMORY_NOTES_2026-12-09.md |
| Process/testing | Conflicting TODO and review docs need reconciling | NEEDS INFO | TODO_MASSDRIFT_COMPLIANCE.md |
| Process/testing | Build numbers for interior view and buying ships shift across docs | NEEDS INFO | TODO_MASSDRIFT_COMPLIANCE.md |
| Process/testing | Bible comparison follow-ups | MISSING | MASSDRIFT_BIBLE_COMPARISON_2026-12-09.md |
