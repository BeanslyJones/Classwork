> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Backlog sweep, merged (2026-12-10)

Replaces the first-pass `BACKLOG_SWEEP_2026-12-10.md`. Five Haiku reviewers read every doc line by line; their full tables are in `docs/sweep/part_A.md` to `part_E.md` (about 1,640 rows; some ideas repeat across docs). "DONE" in those tables means a doc says it was built; nobody checked the code.

| Part | Docs | Rows | Missing |
| :--- | :--- | ---: | ---: |
| A | MassDrift alignment design, this week's reviews | 275 | 49 |
| B | Pending work, early notes, baseline, memory copy | 266 | 70 |
| C | Old 11-22 handoff, next-phase review, recorder/ledger, polish plan, project review | 346 | 94 |
| D | Weather plans, fleet doctrine, multi-plane, bible comparison | 350 | 86 |
| E | Interiors, stations, crew walking, component bible, small craft, garage requirements | 402 | 76 |

## 1. "Missing" that is really dropped (drift removed by Stage 8, or replaced by owner answers)
Not added to the to-do. Listed so nobody re-adds them by mistake.
- Two-phase prepare/commit hand-off, ack aggregators, map keeper as its own service, separate health service, recovery stream keyed by shard (Stage 8: copy MassDrift's mechanism first).
- ~~Early-warning levels and drain~~ Re-approved by the owner 2026-12-10 (WO 13c): planned with spares.
- Gravity placement and battle workers on fastest cores (kept as a later plug-in idea only; balance first).
- Up-front binary or filtered slice swap (measure first).
- Small 5-10 pilot shards (superseded: copy MassDrift's shard size, WO 13).
- Recorder 1/s keep-5 restore points (superseded by the recovery stream).
- Fleet doctrine's older radiation wheel (superseded by the planetary plan: own 100%, neighbours -33%, opposite -66%; owner to confirm).

## 2. Genuinely missing, grouped (add to the to-do, section 12)
**Server and safety**
- Value queue: build 66 drops the oldest item when its 600 queue is full; must instead stay pending (core rule 15).
- Crash between settlement and restore check can pay up to 1 s of mining twice.
- Ledger "world rewound to tick T": void pending value; state the most value a crash can lose.
- Fencing: refuse messages from an old conductor or worker after a restart.
- Stale hit claims retried against the current shard map; idempotent by tick, shooter, shot id.
- Conductor or NATS death: restart under a supervisor, no election.
- Spare proves healthy before it takes shards.
- NATS cluster plan and per-subject message budgets before shards.
- Scale proof at 12,000 simulated players (MassDrift's figure); today's ladder stops at 32+ pilots.
- Known bugs: clock mode at 16 pilots sent 0 frames; clock run recorded 0 cargo saves; `gatewayMergeMs` missing from perf; monitoring dashboard broken; first `hello` lacks seed and mode; part move is remove-then-place, not atomic.
- Cost fixes: stop repeated full-frame copies; hash only commands and cursors.
- Never delete the owner's old database (memory rule).
- Save changes need a migration plan, never a silent reset.

**Bots and roster**
- Admission token so bots cannot take human seats; bots land, mine, attack only when they can win; bot abuse limits (wallet drain, repair loops, slot hoarding); join/leave race tests.

**Early design decisions never carried forward** (old handoff 11-22)
- IFF and friendly fire; artillery; camera modes; salvage and extraction with loot; descent on the live map; weighted-random parts; turning radius; ships never stall; APM-matched AI; fleet trackers that merge; rescue alerts and blind bids; slower updates for far units.
- Out-of-energy ship drifts, then crashes and crystallises; another player can mine the wreck; a destroyed ship's replacement is a new generation.

**Descent, surface and ascent flow** (planetary plan and doctrine walkthrough)
- Landing ring with distance ticks and cargo range; wind on descent and ascent; safe-landing and safe-ascent burns; energy-to-clear readout; choose a drop point near crystals; automatic soft landing; deploy and recall Rooks; doors, lift-off countdown; climb through the planes; ground cannons silent in the air; atmosphere, space and dual ratings on hulls and engines; surface phase blocked without an atmosphere rating.

**Weather and crystals**
- Storms blank radar; storm damage over time; hunkering down in a closed dropship; crystal rain at seams, once per window, with caps; rain crystals minable in the durable game; natural crystal formation (authority only); weather as a pure function of seed, tick and position.

**Interiors, damage and repair** (interior doc, Nov 30)
- Damage traced as a line through the tile grid; part condition %; hit direction in the ship frame; sector armour and penetration; shield damage classes; seeded roll per tick and shot.
- Field repair to 90%, dock repair to 100%, costs from the hold; radiation vaults, canisters and pumps; reactor chain risk; flight-computer shutdown; failure modes (chain, cook-off, stall).
- Repair droids (battery, pathing, scuttle ways, can be shot).
- Boarders start with no map; sightline cones; defenders' internal sensors and sabotage.

**Boarding** (stations doc)
- Board only when the target's shield is down and power low; command station held for a set time transfers ownership; defender scuttles by core overload; captured ship keeps damaged parts; attacker pays on loss.
- Warm-up when a troop ship comes near; cap on warm boarding worlds; forced end of a dead boarding world; "being boarded" marker; same-tick conflict precedence.

**Ship systems and moves**
- Brake-boost, drift, vent burst, phase hop, seam slingshot, jink, overcharge, cloak or radar mask.
- Hull hardpoints; engine-type effects on descent; colour affinity tags; radiation core efficiency by alignment.

**MMO flow** (doctrine walkthrough)
- Gain a level from play; market filtered by level and colour; contract bids sorted by price and reputation; drop-group chat; final payout approval; scrap destroyed parts at a station.

**Client and graphics**
- Max zoom-out per ship type, changed by parts; tiny fighters become icons; screen-space level of detail; stateless GPU particles; engine flame from component data; send only changed shapes; weather interpolation pass.

**Tests and gates**
- Conservation tests (energy, crystals); command floods with injected latency; gateway memory cap per slow client; launch, dock and ascent races; weather determinism; every menu field has an id and data source.

## 3. Conflicts for the owner to settle
1. ~~Orbit servicing costs credits, but there is no money during play.~~ Resolved: money exists and is tracked from the start; trading happens off-map (WO 13b).
2. Resolved (WO 13c): every owner can zoom in and see their own ship's modules and damage; verify in code.
3. Resolved (WO 13c): AI modules can man stations, run as an AI service.
4. Cloning stations: small craft or medium hulls and up?
5. Component-driven rates: build 13 says not built, build 15 says built.
6. Radiation wheel numbers: doctrine vs planetary plan (later plan assumed).
7. To-do still asks two questions already answered (conductor reassigns shards: yes; collision: on hold, fighters vs dropship test). Fixed in the to-do now.

## 4. Next
- The "DONE" claims are unchecked; the code reuse review will verify them.
- The game design rundown doc is written from this list plus the work order.
