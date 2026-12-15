> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# AMANN ASSAULT — MASTER GAME BIBLE & R13 ARCHITECTURE HANDOFF

> **Latest owner vision — player histories and in-game journalism (23 Nov 2026):** Every player has a persistent career record; participants may annotate verified battle replays and commend good teammates; journalist players publish source-linked battle reporting. Keep verified history, user opinion, faction/wanted status and confidential conduct/moderation records distinct. New §17 is **design only**.


> **Latest owner correction — target 8,000 players, faster 75 ms tick than MassDrift 400 ms reference, and area-of-effect weapons:** Treat these as unvalidated scale/performance targets and a deliberate gameplay/architecture divergence. See integrated appendix at end of this file.


> **MassDrift source review correction (23 Nov 2026):** The original three MassDrift reference transcripts have now been located and read. See `Amann_Assault_MassDrift_Architecture_Addendum_2026-11-23.md`. MassDrift uses conductor-coordinated APPLY/CALCULATE tick barriers as a correctness foundation. Our proposal for engagement-local ticks is a **later unvalidated optimization**, not a proven MassDrift feature. Maintain the coordinated baseline while validating cross-engagement causality and worker migration.

> **Latest scope and verification update (November 23, 2026):** Add scripted banking/loop maneuvers while retaining predictable base ship movement; an interactive airborne battle layer with artillery, bombing and dedicated anti-air; capital-ship missiles/beams; and fractal mercenary command. Verified seven original R12 prototype suites and seven additional focused suites in this environment. `npm test` fails with the default eight seats because an older spectator test assumes two; `SEATS=2 npm test` passes. See the appended design and verification sections. **No game code was modified.**

**Consolidation date:** November 23, 2026 · **Status:** Working synthesis for GPT-6 Extra High review and subsequent ChatGPT Work implementation  
**Former names:** Radiant Warfront / Directional Front / Radiant Warzone (historical naming; verify any naming collision in source).  
**Purpose:** A single working reference for product vision, design decisions, architecture, implementation status, trade-offs, risks, and next actions. **This is a reconstructed master bible, not a claim that all earlier private bibles or source archives were recovered.**

## 0. Executive instructions for the next agent
1. **Freeze R12 for owner testing.** Do not overwrite the working R10 renderer, R11 persistence data, or R12 preview. Make an isolated branch and independently installable release.
2. First inspect actual repository/ZIP, version, branches, `DECISIONS.md`, `CHANGELOG.md`, tests, database schema, and earlier handoffs. **Do not equate a conversation claim with verified code.**
3. Resolve contradictions using this precedence: latest explicit owner decision → source-verified behavior → dated decision log → historical proposal. Record unresolved conflicts.
4. Produce a file-by-file **reuse / adapt / refactor / replace / new** matrix with I/O contracts, dependencies, migration, rollback and acceptance tests *before* implementation.
5. Have GPT-6 Extra High review architecture and concurrency; use Work for repository edits, test runs, packaging and deliverables. Never imply Work has run unless it actually has.
6. Preserve modular opt-in services, AI off by default, known-good rollback, existing visual language, and no public exposure of insecure services.
7. Append decisions to `DECISIONS.md` and changes to `CHANGELOG.md`; keep this master bible synchronized.

## 1. Product identity and game fantasy
A top-down, GPU-rendered, real-time fleet-combat and mercenary/heist game on and around a living radiation-scarred resource planet. Player skill includes juggling direct control of **one ship at a time** among multiple ships, making tactical decisions, managing energy and directional combat, deploying from orbit, taking risks for more loot, and extracting alive. Longer missions produce greater salvage opportunity but rising battery, radiation, combat, crash and recovery risk. The longer-term ambition is a persistent multiplayer world with modular fleets, ships, stations, resource markets and contracts.

**Core connected loop:** station inventory → mission selection/creation → orbital planet scan and weather assessment → ship/equipment/loadout preparation → launch/drop window → steerable descent to a shared geographic location → combat/scanning/mining/salvage → extraction → authoritative settlement → station inventory, repair, upgrade and reputation.

**MVP constraint:** The rotating planet/orbital view and weather-informed deployment decisions belong in the MVP, not a disposable placeholder. The actual orbital destination must match the arrival region in combat.

## 2. Gameplay bible — systems and constraints
### 2.1 Fleets, control, and ships
- Fractal command: larger leaders/captains organize medium ships and smaller wings. One human can juggle control among owned ships; multiple players may crew a larger ship.
- Ship definitions are data-driven: hull, directional armor, equipment slots, hardpoints, turret arc/traverse, weapon groups, crew stations and permissions. Preserve arc-entry aiming and existing combat feel.
- Different mounts can have different rotation limits. Some larger ships permit player-operated turrets/missiles; a slow small ship able to fire independently of heading is planned, with final stats/name open.
- **Friendly fire OFF by default, separately toggleable** (newer owner decision supersedes historical always-on rule).
- Crew roles and seat permissions do not create multiple authoritative owners. Empty crew stations are not silently AI-controlled. **AI OFF by default.**
- Larger dropships transport players/ships; corporate newcomer dropships have strong defenses, but passengers can still suffer varying damage if the dropship is hit.
- Public stations are protected from attack. Private stations might be attackable in a future release; not approved for current implementation.

### 2.2 Weapons and movement
- Real-time motion, directional defense, guns, missiles/rockets/torpedoes, lock mechanics, projectiles, collision and visibility.
- Preserve deterministic combat and existing performance-oriented spatial queries.
- Server-authoritative hit resolution, damage, movement, inventory and equipment; clients submit intent.
- Cross-worker combat requires a single authoritative owner per entity and a consistent tick/interaction protocol.

### 2.3 Planet, radiation, weather and descent
- Four radiation/weather families: **Cinder, Bloom, Brine, Halo**, with different ship, energy, scanner and equipment interactions.
- Weather fronts and geographic fields persist across orbital and local views; zooming should show coherent planetary → regional → local weather.
- Planet is a rotating 3D globe; ships remain legible in the top-down combat view. Rendering should prioritize GPU batching/instancing and preserve the successful R10 combat renderer.
- Descent should be steerable in a continuous third-person 3D presentation. The ship's chosen trajectory and drift affect actual shared-world spawn. Avoid treating a detached minigame score as arrival position.
- Atmosphere/cloud/entry visuals must reflect altitude and speed; planet radius and atmosphere dimensions remain open until source/design review. Surface contact crystallization is an existing design rule; don't quietly make ordinary ground landing safe.
- Weather can affect energy drain, mining/extraction costs, scanners, engine/weapon performance and equipment mitigation; avoid exploitative stacked border-crossing bonuses.

### 2.4 Mining, salvage, cargo, economy, progression
- Crystal/resource identification by scanners; cutters, drones, moving wreck/salvage, and weather-dependent harvesting efficiency.
- Tetris-style cargo/part grid, modular LEGO-like ship parts, weight/volume, compatibility, detachment and equipment limits.
- Persistent missions, manifests, cargo, recovered commodities, sales, credits, repairs and upgrades; future escrow, player-created missions, rescue contracts, REP/reputation and corporate factions.
- **Push-your-luck** is the economic center: remain longer for more loot at growing exposure/risk.
- Settlement must be server-authoritative, transactional and idempotent. No duplicated loot on retry/reconnect, no client-provided market prices or payouts.

## 3. Technical architecture bible
### 3.1 Service topology
- **Gateway:** authenticated player connection and validated input; browser must not talk directly to NATS.
- **Conductor:** schedules ticks, owns assignments and scaling decisions, manages worker lifecycle, leases, handoff and recovery.
- **Authoritative player/ship virtual shards:** one writer per ship, deterministic simulation, semantic input, APPLY → CALCULATE coordination where appropriate.
- **Mobile combat/fleet workload territories:** follow fleets rather than being locked to static world regions; boundaries adapt to load and interactions.
- **Geographic weather:** planetary authority, regional continuous coarse simulation, local detailed tiles activated by subscriptions; independent from ship/fleet ownership.
- **Helpers:** stateless or carefully bounded validation, visibility, collision, metrics and operations.
- **Persistence/economy:** transaction-capable durable store, idempotency, outbox/inbox and recovery checkpoints; never block a combat tick on synchronous database writes.
- **NATS:** internal service bus with explicit subjects, schemas, versions, timeouts, health and error reporting. JetStream is a candidate for durable input/recovery, not an automatic guarantee of correctness.

### 3.2 Elastic worker model — latest owner direction
**All worker categories can scale on demand, including combat.** Multiple logical workers may share a CPU core/process; do not bind one worker to one core. A small process pool can host many logical shards/tiles. Scaling is constrained by *total available CPU and memory*, not magic new capacity.

**Mobile amoeba/guardian analogy:** Each combat worker has a movable logical ownership envelope around a fleet. Envelopes can expand, contract, meet and transfer responsibility. The line of demarcation is an *authority boundary*, not a physical wall. Ships/projectiles/sensors cross it; one entity has one authoritative owner at any moment. An overloaded fleet can split into multiple subgroups/workers while retaining one fleet identity.

**Proposed scaling policy (tunable, not benchmark-validated):**
- Around **78% sustained worker utilization:** signal conductor, prewarm a worker and begin preparing transfer data.
- Around **80% sustained utilization:** conductor selects a workload partition and authorizes split after readiness checks.
- Maintain **one warm spare when spare resources allow**; do not waste resources on idle processes when saturated.
- When sustained load drops toward **45–50%**, consider merging/retiring after cooldown/hysteresis.
- Measure tick deadline misses, queue age, entity interaction graph, CPU time, memory, NATS overhead and migration cost. Percent CPU alone is insufficient.

**Ownership transfer protocol:** (1) conductor selects partition using *measured cost and interaction locality*, (2) launch/prewarm target, (3) snapshot state and event/input cursor, (4) stream changes while old owner continues, (5) verify state and target readiness, (6) commit ownership at an agreed tick with monotonically increasing epoch/fencing token, (7) update routing, (8) retire old ownership after acknowledgment; replay or roll back on failure. Never have two independent authoritative simulators for the same ship.

**Top-down / bottom-up idea:** Existing worker can retain upper partition while new worker ingests lower partition in parallel. Useful for ordered, low-coupling data; *not* a universal rule for combat because arbitrary array halves may split highly interacting entities. Partition by fleet subgroup/interaction locality and measured cost first. Avoid moving the database itself as an unmanaged file copy; transfer authoritative versioned state.

### 3.3 Hierarchical geographic weather — independent ownership plane
- **Planetary:** one low-frequency authoritative global state, circulation/fronts/seasons.
- **Regional:** continuous coarse state even with zero players; storms persist across empty areas and region seams. Earlier experimental cadence: planetary ~5 s, regional ~750 ms, local ~350 ms, but all rates are tunable.
- **Local:** activate detailed tiles only near subscribed ships/players or projected movement. One worker may own multiple tiles. Prewarm neighbors and destination, cooldown after last interest and persistent effects are safely aggregated/stored.
- Authoritative ship workers know their own locations. They publish **tile enter/leave subscription deltas and interest hints**, not per-tick full ship-coordinate polls. Coordinator tracks refcounts and expiring worker leases.
- Publish initial versioned tile snapshots then **material-change deltas**; detect gaps with epoch/revision and request resync. Ship workers cache weather and sample locally during their tick.
- Preserve player-generated local weather changes across tile retirement; aggregate material effects upward; preserve seam and wake-up continuity.
- Weather services calculate environment; ship workers apply authoritative ship damage/energy/scanner/weapon effects. Client GPU draws visual weather; **no server-side weather-render worker**.
- Keep legacy sampler fallback optional while migration is validated. Geographic weather tile ownership must not be conflated with fleet/ship simulation ownership.

### 3.4 GPU, clients and performance
- Keep GPU-batched combat graphics; reported R10 Windows 1,000-ship GPU-only diagnostic median ~59.9 FPS, but the capture **did not test normal overlays with 1,000 ships**. Draw-call count is not sufficient proof of total GPU cost.
- WebGL uses an HTML canvas display surface; Canvas 2D remains acceptable for lightweight overlays. Audit obsolete Canvas 2D redraw loops before removing them.
- Monitor CPU simulation tick, GPU frame time, draw calls, NATS messages/bytes, queue backlog and dashboard overhead separately.
- Android/tablet browser compatibility matters for the game, but **tablet companion/remote display feature was declined**; do not add it to roadmap.
- Target sub-100ms configurable simulation tick; historical 75ms is a benchmark starting point, not a proven guaranteed SLA. Client interpolation/prediction is separate.

## 4. Persistence and database bible
**Important correction:** R12 was reported to use **SQLite**, *not Microsoft SQL Server*. The count of actual database files, tables, columns and migrations has **not been verified in this handoff**. A domain list is not a database count.

**Reported R12 persistent functions:** missions, cargo/inventory, station commodity sales, test-credit balances, automatic R11 schema migration. Verify source and migration tests before claiming implementation completeness.

**Logical data domains to audit/plan:** identities/sessions; characters/REP; ships/hulls/parts/loadouts/crew permissions; fleet hierarchy; inventory/cargo/item instances; missions/deployments/extractions; salvage claims; credits/ledger/markets; contracts/escrow; planet/weather state and persistent disturbances; simulation checkpoints/ownership epochs; worker config/leases; diagnostics/telemetry.

**Durability rules:** explicit schema migrations, foreign keys/invariants, idempotency keys, unique item IDs, atomic sale/transfer, concurrent claim rejection, outbox/inbox, backups and restart/replay tests. SQLite may suffice for local preview; assess PostgreSQL or SQL Server only if distributed transactional requirements justify it. Do not migrate merely because there are many services.

**First audit output:** actual `.db`/`.sqlite` paths, DDL, migration versions, table counts, relationship diagram, ownership by service, read/write APIs, durability tests and unimplemented domains.

## 5. Monitoring and visualizer roadmap
**Deferred until the next development cycle after owner tests R12**:
- Compact visualizer **collapsed by default**, busiest/highest utilization first, alternate sorting by CPU, memory, traffic, latency, errors or name; collapse/expand all and per-service details.
- Freeze live sorting while a graph is being inspected; narrow rows with status/percentage; minimize browser rendering overhead in hidden/collapsed charts.
- Separate read-only **graphical NATS bus viewer**: conductor, gateway, simulation shards, weather, helpers, directed message paths, message types, throughput, queueing, delays, bottlenecks, errors and click-through diagnostics.
- Later, authenticated operations controls may start/stop/restart services. Read-only diagnostics first; never expose admin controls publicly by default.

## 6. Status ledger — separate evidence levels
| Area | Last reported state | Required verification |
|---|---|---|
| R10 GPU combat renderer | Existing and preserved; high performance in specific GPU-only capture | Source inspection; full overlay benchmark |
| R11 persistence | Missions/cargo persisted; baseline before R12 | DDL, migration and restart tests |
| R12 weather/economy preview | Reported packaged: radiation forecasts, energy/mining modifiers, equipment mitigation, globe fronts, station sales/test credits | Locate exact ZIP/hash; inspect source; run tests; Windows user acceptance |
| R12 targeted tests | Reported 19 persistence/inventory + 9 geographic weather passed | Reproduce in current source |
| Spectator-seat tests | Three inherited failures reportedly also in R11 | Capture exact names/errors; distinguish tests vs bug |
| Experimental NATS two-shard mode | Working prototype but earlier ~22–23 ms/tick sync overhead; slower than single worker in some tests | Controlled real NATS benchmarks |
| Full live hierarchical weather workers | Not verified complete | Implement/test or audit any newer branch |
| Mobile elastic fleet worker ownership | Owner-approved direction; not verified implemented | Design spike, fencing, recovery, load tests |
| Full connected station→mission→extract loop | Not verified end-to-end | Integration and restart test |
| Multiplayer security | Not production-ready | Auth, ACL/TLS, anti-replay, audits |
| Windows installer | R12 Windows installer and visual testing pending | Test actual installer on Windows |
| Database count | Unknown | Enumerate actual files/tables |

**Source caveat:** Earlier source review explicitly said the complete original private game bible and station implementation were **not recovered**. This document unifies available decisions and conversation history, but cannot truthfully certify that every private bible has been merged.

## 7. Pros, cons and decision trade-offs
| Decision | Advantages | Costs/risks | Current direction |
|---|---|---|---|
| Mobile fleet territories vs fixed combat regions | Follow moving fleets, reduce constant geographic handoff | Complex boundary interactions and split ownership | **Mobile logical fleet territories**, geography independent for weather |
| Per-object migration vs fleet subgroup migration | Fine-grained balancing | Excessive chatter, consistency overhead | Prefer cohesive subgroups; individual transfers selectively |
| More workers per core | Efficient lightweight services, elastic deployment | Context switching, queueing, oversubscription | Dynamic pools with hard resource budgets |
| Warm spare | Faster reaction to load | Idle RAM/CPU | One when affordable; prewarm at ~78% |
| Top/bottom partition | Parallelizable bulk state preparation | Poor split for coupled entities | Optional transfer optimization, not partition authority |
| NATS microservices | Isolation, independent deployability and observability | Latency, serialization, failure modes | Keep, but benchmark and avoid full-state fanout |
| Hierarchical weather vs per-ship sampling helpers | Geographic persistence, less polling and network work | Seams, wake-up consistency, lease complexity | Hierarchical planet/region/local |
| SQLite vs server DB | Simple local durable previews | Shared-write/concurrency limits | Retain SQLite until evidence warrants migration |
| GPU renderer vs Canvas 2D redraw | Massive batch potential | Compatibility/shader complexity | Preserve WebGL for combat; audit overlays |
| One authoritative master bible | Less design drift | Risk of stale/incorrect synthesis | Keep provenance, verification and open issues explicit |

## 8. Known contradictions and unresolved design questions
- Older friendly-fire always-on design conflicts with newer **OFF by default + toggle**: newer owner decision wins; verify code.
- Older AI/neglect behavior conflicts with **AI off by default** and no neglect-induced stalling; don't silently reintroduce old behavior.
- Exact crew invites, seat switching, disconnect behavior, cameras, reward sharing and station counts remain open.
- Station code from earlier Replit/private project may not be present in current archives; recover before rebuilding.
- Original private November 20 and earlier bibles may be inaccessible; locate and compare rather than assert this file supersedes unseen text.
- Spectator-seat failures need exact diagnostics; also earlier aggregate lock-spread failure appears in older baseline notes. Don't combine these into one issue without evidence.
- Tick frequency, fleet interaction partitions, load thresholds and weather cadence require real Windows benchmarks.
- Planet physics scale, full atmospheric/descent model and multiplayer authority boundaries need specification.
- Do not assume R12's claimed ZIP links are still accessible in a different execution environment; verify artifacts before linking or shipping.

## 9. R13 plan — staged, testable, with gates
**Phase 0 — inventory and architecture audit (no game changes):** Recover latest verified R12 source and rollback, compare R10–R12, enumerate databases, map actual module I/O, capture failing tests and runtime versions. Deliver source manifest + risk ledger + reuse/refactor matrix. **Gate:** every proposed edit traces to a verified file and a test.

**Phase 1 — correctness baseline:** Diagnose spectator-seat failures, verify mission/restart/transaction invariants, establish performance baselines including full overlays and real NATS. **Gate:** no new regression, inherited failures explained.

**Phase 2 — live weather integration:** Geographic tile subscription coordinator, leases, prewarm, deterministic region/local reconstruction, versioned deltas, gap-resync, ship-side cached effects and fallback. **Gate:** no duplicate tile authority, zero-player regional continuity, seam and crash recovery tests.

**Phase 3 — elastic mobile combat prototype:** Logical fleet territories, conductor load monitor, configurable 78% prewarm / 80% split / 45–50% merge candidates, one warm spare when affordable, ownership epoch/fencing, snapshot+delta handoff and interaction-aware partitions. **Gate:** deterministic state, no double authority, bounded tick misses and measured net benefit.

**Phase 4 — persistent mission loop and economy:** Tie orbit/weather/loadout to deploy, salvage, extraction, station sale and restart. Keep transactions off the tick path. **Gate:** no duplication/loss across retries, crashes or two simultaneous claims.

**Phase 5 — next-cycle visual diagnostics:** Collapsed/sorted Visualizer and read-only live NATS topology. **Gate:** dashboard overhead measured; no operational side effects.

**Phase 6 — package and owner validation:** New ZIP, checksum, release notes, migration/rollback instructions, Windows installer if feasible, tested platforms explicitly stated. Never replace R12 in place.

**Release order is conditional:** Owner's R12 home test may reprioritize fixes. R13 should not be declared complete just because architecture docs are complete.

## 10. Required I/O contracts and integration matrix
| Module | Inputs | Outputs | Reuse / change |
|---|---|---|---|
| Gateway | authenticated commands, session/seat | validated semantic commands, client deltas | Refactor authorization and schemas; reuse transport where safe |
| Conductor | health, tick stats, ownership, demand | assignments, spawn/retire, handoff epochs | Extend existing experimental coordinator |
| Ship/fleet shard | player intents, weather cache, snapshots | authoritative ship state, weather interests, metrics | Reuse combat core; isolate shard boundary |
| Combat interaction helper | spatial entities, tick/epoch | deterministic collision/hit intents | Extract only if benchmark proves benefit |
| Planet weather | seed, time, aggregated disturbance | coarse global state | Reuse geographic generator; enforce single authority |
| Region weather | global state, regional events, subscriptions | fronts, tile initial conditions, local assignments | New/refactored coordinator |
| Local weather | regional initial state, disturbances, tile lease | revisioned deltas/snapshots | New dynamic tile workers |
| Persistence | idempotent transaction requests, events | durable inventory/ledger/checkpoint and receipts | Reuse SQLite migrations; audit and extend |
| Ops/visualizer | service health, metrics, trace summaries | compact read-only dashboard | Later patch; preserve existing page |
| NATS transport | typed/versioned envelopes | routed delivery, ack/error/trace | Reuse bus adapter; add security, telemetry, backpressure |

**Mandatory message fields where applicable:** `schemaVersion`, `messageId`, `traceId`, `source`, `destination`, `tick`, `ownershipEpoch`, `entityId` or `tileId`, `revision`, `timestamp`, `payload`, `idempotencyKey`. Not every message needs every field; define exact schemas per subject and never blindly trust client values.

## 11. Security and release constraints
- Current prototype is **local/developer-only**. Do not publicly expose gateway 8080, ops 8091, NATS 4222 or monitoring 8222.
- Closed multiplayer requires authenticated player/seat ownership, per-command authorization, rate limits, schema validation, anti-replay/tick sequencing, TLS and NATS scoped credentials/ACLs.
- Server is authoritative for scans, weather bonuses, damage, loot, cargo, escrow, credits and REP.
- Operations dashboard must remain loopback-only until authenticated and protected against CSRF/origin misuse.
- Public beta additionally needs independent security testing, incident response, backups/recovery drills and abuse protections.

## 12. Handoff prompt for GPT-6 Extra High / Work
> Review this Master Game Bible alongside the **actual** latest R12 source, `Classwork/DECISIONS.md`, `Classwork/CHANGELOG.md`, `Classwork/docs/HANDOFF.md`, weather handoffs, game-loop review, security review, MassDrift transcripts, and original private bibles **if accessible**. Preserve R12 unchanged while the owner tests it. First produce a verified code/database inventory, decision-conflict log, per-module reuse/refactor/replace/new matrix, explicit I/O and ownership contracts, architecture risk review, acceptance tests and prioritized R13 implementation plan. Include the mobile fleet-following amoeba-style combat worker territories, predictive 78%/80% scaling, optional warm spare, atomic state handoffs, independent hierarchical weather tiles, and durable economy. Distinguish verified, reported, proposed and unresolved items. Do not invent recovered files, successful tests, installed packages or database counts. Only then implement on an isolated branch through Work, with tests, rollback and a separate deliverable. Defer visualizer redesign and graphical NATS viewer until the cycle following owner R12 testing.

## 13. Source register / provenance
- `Amann_Assault_New_Chat_Handoff_2026-11-23.md` — detailed geographic weather and MassDrift design.
- `HANDOFF.md` / `Classwork/docs/HANDOFF.md` — repo map, gameplay and historical architecture.
- `Amann_Assault_Game_Loop_Review_2026-11-23.md` — connected loop, archive inventory and missing original bible/station source.
- `Amann_Assault_Crew_and_Combat_Decisions_2026-11-23.md` — friendly fire and crew decisions.
- `Amann_Assault_Security_Review_and_Release_Gates.md` — multiplayer security gates.
- Current conversation November 23, 2026 — owner decisions on mobile fleet territories, dynamic scaling thresholds, transfer strategy, deferred visualizer, GPU preservation, R12 freeze and master bible.
- `Classwork/DECISIONS.md`, `Classwork/CHANGELOG.md`, `Classwork/docs/WEATHER_PARALLEL_SAMPLERS.md`, three `MassDrift_Transcripts/` — **must be checked against actual source**; not all full text is reproduced here.
- Original private game bibles and earlier station implementation — **not verified recovered**.

**Maintenance rule:** After every approved design change, update this master bible's decision/status sections *and* the repository's DECISIONS/CHANGELOG; do not overwrite history. Every status claim needs a source or a reproducible test.


---

# Amann Assault — MassDrift Architectural Deviations: 8,000 Players, Faster Tick, Area-of-Effect Combat
**Owner correction, November 23, 2026.** This is a design target and benchmark plan, NOT demonstrated large-scale capacity. Supersedes any prior assertion that Amann Assault is intentionally slower-ticking than MassDrift.

## The quantified distinction
- **MassDrift reference:** Video transcript states 400 ms between state updates in its then-current example (~2.5 ticks/s). Creator's 16,000-player figure is a target; do not equate it with verified live production concurrency.
- **Amann Assault target:** 8,000 simultaneous players at **75 ms** authoritative combat tick (~13.33 ticks/s), a **faster** tick (shorter interval). The precise 75 ms goal is provisional and should be measured at target load, with adjustable configurations.
- **Arithmetic:** 400 / 75 = **5.33× more frequent ticks**. Nominal player-tick update pressure relative to the stated MassDrift figures is `(8,000 / 0.075) / (16,000 / 0.4) ≈ 2.67×`, *not* half the processing demand. Actual load depends on ships per player, visible contacts, active weapons, collision candidate count, number of shards, AI, and integration overhead. This ratio is illustrative only; it is not a performance forecast.
- A 75 ms tick implies a 75 ms **whole-tick budget**, including input staging, both phases, broker latency, serialization, synchronization, cross-owner interactions, and margin for scheduler jitter. Prior 1,000-ship smooth 60 FPS GPU test is a rendering observation, **not** 8,000-player simulation capacity evidence.

## Major departures from MassDrift described in the recovered three transcripts
| Dimension | MassDrift transcript model | Amann Assault intended model | Risk / design response |
|---|---|---|---|
| Player count / tick | 16,000 goal; video example ~400 ms tick | 8,000 goal, **75 ms (faster)** | Optimize p99 whole-tick critical path; never infer capacity from FPS |
| Combat character | Slower tactical ship engagement explicitly tolerating cross-shard one-tick damage delay | More responsive action fleet MMO, 75 ms cross-owner consequence | Use tick-stamped interactions, deterministic ordering and client interpolation; test responsiveness |
| Spatial/virtual partition | 72 player-based virtual shards, assigned to pods, not fixed land zones | Keep virtual single-writer entity shards but **place/migrate by moving fleet engagement affinity** (amoeba envelopes) | Do not tightly bind entity identity to process or geography; avoid cross-worker chatter for dense fights |
| Scaling | Coordinator provisions and migrates pod/shard load; future warm-spare reference | Dynamic per-resource worker pool, configurable ~78% prewarm / ~80% split / low-load consolidate, all service types | Observe tick slack and available CPU/memory, not only CPU%; new workers cannot conjure extra cores |
| Synchronization | Conductor-coordinated two-phase APPLY/CALCULATE tick barrier | Preserve baseline; **engagement-local barriers remain optional research** after causality testing | Crossing engagement boundaries and long-range projectiles can break independent clocks |
| Data exchange | Reference discusses swapping slices so workers can see others | Explore AOI/interest-limited ghost state, typed deltas and resync | Long-range weapons, sensors and AoE may need broader authoritative visibility than player UI |
| Weather | Not one of three transcript's central distributed subsystems | Planetary/regional/local weather with on-demand geographic tiles, independent of fleet workers | Seam continuity, lease recovery, cache epochs and coherent weather-sampled damage |
| Persistence and activities | Combat scaling and input recovery emphasis | Durable stations, missions, loadouts, inventory, salvage, markets, REP and transactions | Idempotent settlement and custody, independent database latency, anti-dupe auditing |
| Graphics | Creator's server architecture and video demonstrations | Proven-in-prototype WebGL2 GPU instancing/batching, desktop and Android clients | Client FPS must be measured separately from server tick performance |
| AoE/destruction | Reference includes torpedo point defense and AoE ownership interactions | Deliberate powerful AoE that can clear large visible ship groups rapidly | **Burst costs** can be worst at blast instant; optimize with spatial candidates, deterministic fanout and bounded wreck generation |
| Threat model | Validator pods and authorized server calculations | Internet MMO needs account/crew authorization, NATS ACL/TLS, anti-cheat, economic abuse controls | Do not claim validation pods alone stop exploitation |
| World topology | Shared seamless space/battle emphasis | Persistent surface + rotating globe + mission orbit/descent + weather + fleet travel | Canonical world coordinates and time, stable cross-service identity |

## AoE implementation rules
1. **One explosion event, not thousands of independent projectile entities/fragments:** `Explosion(id, ownerEpoch, tick, center, radius, damageModel, source, cause)`. Purely cosmetic shrapnel belongs to client GPU effects. Model persistent submunitions only when gameplay explicitly requires them.
2. **Spatial broad phase then narrow phase:** query only grid/BVH cells intersecting the blast radius; exact radius/cover/armor/weather attenuation per candidate. Avoid naive `explosions × every ship in world` loops.
3. **One authorized owner applies damage:** Explosion resolver creates per-victim damage claims with event ID, target ID and authoritative impact tick. Target shard deduplicates and applies once; overlapping explosions combine according to explicit deterministic rules. Preserve self/friendly-fire permissions and shields.
4. **Cap/control event storms without changing legitimate outcomes:** batch cross-shard claims, bound queue memory, use backpressure and per-tick work budgets *with deterministic scheduled completion*. Do not drop legitimate damage to improve throughput. If processing must extend, record exact logical tick/impact ordering and test fairness.
5. **Destruction is not free:** avoid instant database writes per death, collision-per-fragment debris, and unbounded physical wrecks. Convert destroyed ships into bounded authoritative wreck records through a single idempotent event; materialize detailed wrecks only where relevant. GPU debris is cosmetic unless explicitly collectible. Preserve cargo/item custody to prevent duplication.
6. **Critical fixtures:** 8,000 connected clients is not equal to 8,000 entities. Test worst-case crowded single encounter, several distant encounters, many simultaneous AoE detonations, target migration mid-blast, blast on ownership boundary, weather-zone boundary, duplicate/reordered messages, late join, disconnection and restart. Assert every legitimate hit applied exactly once, no item duplication, deterministic results on replay.

## Where this changes the integration roadmap
1. **Baseline first:** compare one-worker, 2-worker NATS and MassDrift-style APPLY/CALCULATE at 75/100/150/400 ms; report p50/p95/p99 and missed deadlines. Do not claim 75 ms until measured at representative workload.
2. **Do not fix 72 shards automatically:** start with configurable logical shard count; benchmark skew for 8,000 active players with multiple ships each. Distinguish player/ship ownership shards, affinity groups, and OS processes.
3. **Prototype AoE early as a workload spike:** before elastic combat optimization, implement collision/damage aggregation, idempotent ownership and GPU-only explosions; stress crossing shard boundaries.
4. **Handoff correctness next:** epoch/fencing, snapshot+delta, cross-owner blast resolution, exactly one authoritative ship owner. Keep source worker simulating until new owner is ready and fenced commit occurs.
5. **Capacity scaling afterward:** prewarm and split via conductor; use pressure forecast (projectile count, contact density, action rate), not only utilization thresholds. Respect node-wide spare CPU and memory. Preserve a stable tick barrier until alternative sync domains prove correctness and a net speedup.
6. **Game loop/economy integration in parallel behind explicit APIs:** station–mission–combat–extraction–sale, isolated from hot tick; recoveries must never double-settle.
7. **Security and telemetry as release gates:** turn on authenticated client→gateway only, NATS per-service credentials, privacy-scoped visibility, game/seat entitlement checks, rate limits, message expiry, load-shedding for *nonessential visuals only*, observability with bounded sampling.

## Decisions confirmed vs outstanding
**Confirmed owner directions:** 8,000 player target; **faster** authoritative tick than MassDrift; powerful AoE to reduce fleet survivability in dense combat; dynamic fleet-following workers; NATS; GPU rendering; preserve R12 for testing.
**Proposed, not yet signed off:** exact 75 ms deadline at 8,000 player target; 78/80% thresholds as benchmark defaults; interaction-affinity partitioning, engagement-local barriers, weather cadence and all per-service SLOs.
**Important:** MassDrift's claimed 16,000-player design and ~400 ms example are based on transcripts of developer videos, not source audits. Neither project's claimed maximum is a demonstrated head-to-head benchmark.

**Sources:** `MassDrift_Transcripts/massdrift_microservices_and_virtual_shards.txt`, `massdrift_two_phase_tick_and_workers.txt`, `massdrift_architecture_summary.txt` (recovered archive), the reviewed Amann Assault master bible and roadmap, and the owner correction in this conversation. Keep this as an explicit decision addendum and merge into repository `DECISIONS.md`/master bible when a verified R12 branch is established.


---
# Addendum — Air/ground battle layers, maneuver model and verified R12 simulation inventory
**Owner direction received:** 2026-11-23. Design requirements and findings. **Not implemented by this document.**

## A. Core movement: preserve cheap prediction; add sparse maneuver events
Normal ship flight should retain **fixed class speed and a bounded turn-radius / turn-rate model** instead of continuous expensive throttle/physics integration. Current combat prototype already has a straight-line dodge/barrel-roll with a speed multiplier and post-roll turn lockout, and a capital-engine cripple modifier; therefore "ships never change speed" describes the design preference for ordinary flight, **not a literal assertion about every existing code path**.

Add **authoritative maneuver actions** rather than independent per-frame client physics:
- `MANEUVER_START` has maneuver type, owning ship, validation tick, start tick, duration, initial transform, parameters/curve ID, energy/cooldown and a deterministic seed when needed. Server validates ownership and prerequisites; client predicts for smooth rendering. No client-reported endpoint or hits are trusted.
- Start with 2D-compatible **banked hard turn**, **S-turn / jink**, and **break turn**. Each follows a time-parametric heading/position curve constrained by the ship class. Ordinary dead reckoning remains unchanged between events.
- **Loop / Immelmann / split-S** moves require explicit altitude or layer transitions and a collision window; don't fake a 3D loop as a cosmetic invulnerability flag. Visual banking without actual vertical movement can be treated separately.
- Define exactly when a ship may fire, be targeted, turn, or cross altitude bands during the maneuver. End at a deterministic state shared by server/client; abort/failure/interrupt rules are versioned. Cooldowns prevent constant weaving and protect bandwidth/CPU.
- Publish maneuver start/correction/end **on change**, not a full physics state each frame. Corrections still need periodic authoritative reconciliation to prevent drift and exploits.

**Acceptance:** two clients and authoritative worker predict identical maneuver path to tolerance; start/end during shard transfer; no free teleport, hidden speed boost, invincibility, or tick-dependent result.

## B. Shared XY world, multiple interacting altitude layers
The owner envisions **a second playable aerial battlefield above the surface battle**, not a disconnected decorative map. Both use canonical world X/Y and time; add explicit altitude/layer and altitude transition rules. Conceptual bands: `SURFACE`, `LOW_AIR`, `HIGH_AIR`, with `ORBIT` linked by the existing descent system. These are *simulation domains*, not hard-coded dedicated OS cores and not the same as fleet or weather shard ownership.

- Surface and air can run distinct workloads/visibility ranges but share canonical entity IDs and one authoritative owner per entity. Cross-layer actions become tick-stamped messages, never direct mutable access to another worker's object memory.
- **Bombing runs:** air unit releases a bomb against a ground footprint; surface worker authoritatively resolves collision/damage; AA may intercept in defined altitude/time windows.
- **Dedicated anti-air guns on dropships:** weapon mount has `targetLayers`, traversing arc, ammunition/energy and line-of-sight; handles air targets without revealing all air units to every surface client.
- **Artillery:** surface guns launch ballistically over nearby troops into distant ground regions. Model shot as an analytic trajectory `(launch position, direction, muzzle speed, gravity/wind policy, launch tick, impact tick)`, with sparse checks for interceptions/obstacles. Resolve impact on authoritative target region; don't simulate every artillery projectile with a heavyweight per-frame server entity.
- **Long-range capital missiles/torpedoes:** maintain authoritative guided updates only when course/target or interception status changes materially; use bounded lifetime and sparse interest regions. Crossing air/surface/orbit and ownership boundaries must have one damage outcome.
- **Huge beams:** represent an authoritative swept volume/beam event with firing interval and server hit sampling. Batch many candidate casualties through spatial indexing and target-owner damage messages; clients render GPU beam and cosmetic devastation. Preserve meaningful warning, aiming, obstructions and countermeasures per gameplay tuning.
- **Weather:** per-altitude modifiers come from a consistent planetary/regional/local weather model. Aerial weather is derived from the same state with altitude profiles; not an independent competing generator.
- **Rendering:** one WebGL renderer can draw different layer cameras and overlays. Drawing 1,000 units is not evidence 1,000 cross-layer authority interactions are affordable. Avoid large per-object CPU canvas draw loops.

**Key principle:** topology/layer ≠ authority. A fleet-following shard may own ships at multiple altitudes; a specialized engagement worker may handle cross-layer interactions, but no second owner applies damage to the same ship.

## C. Fractal command and mercenary economy are core MMO features
Preserve the existing owner decisions 26–30 in `DECISIONS.md`:
- Command chain: capital leader → captain medium wings → pilot fighter wings; a fleet tracker is a **logical service** that tracks membership, wings, rally zones, player roles, hangars, command and contracts, but is not a permanent dedicated process.
- **Small fighters are intentionally subordinate to capitals in scale**, while retaining specialized tactical uses such as interception, scouting, weak-point attacks and covering a retreat. Large beams and missiles should impose meaningful battlefield geography and threat but must not overload the simulation when hundreds die.
- Command inputs should target wing/rally abstractions; the server validates commander permissions, contracts and fleet version. A wing formation order is one event plus durable per-member assignment, not hundreds of individually hand-authored commands per frame.
- Mercenary contracts: offer/counteroffer/accept; escrow, wage/payment shares, rescue, REP, defection/retreat terms; settlement server-side idempotent and separated from combat hot path.
- AI remains **off by default** unless an authorized mode/feature enables it. Historical 09-command bot behavior is reusable math/prototype only, not license to re-enable unattended AI.

## D. NATS I/O and cross-layer authority contracts
| Contract | Producer → Consumer | Authority and performance rule |
|---|---|---|
| `ship.maneuver.started.v1` | Gateway-validated command → owning simulation shard | Owner records tick/curve/energy; client receives compact event, not arbitrary endpoint |
| `weapon.ballistic.launch.v1` | Firing ship shard → trajectory/engagement worker | Immutable launch state; deterministic path and intended impact tick |
| `weapon.crosslayer.impact.v1` | Interaction resolver → affected entity owners | Idempotent hit ID; one owner applies damage; damage tick/epoch fixed |
| `weapon.beam.sweep.v1` | Capital owner → interaction/visibility workers | One sweep event; spatial batch candidates; no N×M global hit checks |
| `entity.layer.transition.v1` | Owning shard → routing/interest and weather | Same owner or explicitly fenced transfer; no duplicate unit instances |
| `fleet.wing.order.v1` | Authenticated commander → fleet coordinator → members | Crew/contract permission, versioned wing assignment, bounded fanout |
| `mission.contract.settled.v1` | Settlement authority → ledger/inventory/notification | Database transaction + durable outbox/idempotency; never paid by display client |

NATS subject names here are **proposed API examples**, not claims about existing subjects. Pin exact binary schemas before coding; isolate core combat tick traffic from ledger durability and administrative telemetry.

## E. Source inspection and runtime checks — 2026-11-23
**Artifact inspected:** `Amann_Assault_R12_Weather_Market_Source_2026-11-23.zip`; unmodified source tree at `Classwork/`. This inventory found **seven original standalone simulation test suites**, not a verified set of 12 completed standalone games. The `03-architecture` directory is a benchmark, `10-sharding` is an experimental conductor, and other R12 modules have their own tests/smoke checks. This does **not** rule out four or five other simulations in separate historical/private sources that were not in this archive.

| Test executed against R12 | Result | Evidence / scope |
|---|---|---|
| `node prototypes/01-juggle/test.js` | PASS | 13 printed checks; historic neglect/juggle rule suite |
| `node prototypes/02-combat/test.js` | PASS | 101 printed checks; original combat, includes legacy AI-enabled fixtures |
| `node prototypes/04-fields/test.js` | PASS | 25 printed checks; radiation behavior |
| `node prototypes/05-extraction/test.js` | PASS | 21 printed checks; extraction |
| `node prototypes/06-descent/test.js` | PASS | 21 printed checks; parts/descent |
| `node prototypes/08-weather/test.js` | PASS | 25 printed checks; weather |
| `node prototypes/09-command/test.js` | PASS | 11 printed checks; old command model, may conflict with modern AI-off rules |
| `node prototypes/02-combat/modules/fleet-modules.test.js` | PASS | Fleet parts, geometry/salvage smoke |
| `node prototypes/02-combat/modules/fleet-equipment.test.js` | PASS | Equipment/weather effects smoke |
| `node prototypes/02-combat/orbital-mission.test.js` | PASS | Local orbital/descent/extraction fixture |
| `node prototypes/shared/wx/geo/geo.test.js` | PASS | Seven Node test cases on geographic weather |
| `node prototypes/shared/inventory/r12.test.js` | PASS | Five Node test cases; SQLite upgrade and sale validation |
| `node prototypes/02-combat/play-shard-smoke.js` | PASS | Two-shard merge/ownership and AI controls, only 15 ticks |
| `node prototypes/02-combat/live-shard-smoke.js` | PASS | Cross-worker projectile claim, 15 synchronized ticks |
| `npm test` using default `SEATS=8` | FAIL | Three **legacy test assumptions** about third-player spectator status; server legitimately allows seats 0–7 |
| `SEATS=2 node prototypes/02-combat/server.test.js` | PASS | All server tests, including three spectator scenarios |
| `SEATS=2 npm test` | PASS | Complete `npm test` script under explicit two-seat test configuration |

**The spectator failure is diagnosed, not a newly confirmed gameplay regression:** `server.test.js` assumes that player #3 must spectate; `server.js` defaults to eight slots. With `SEATS=2` the expected spectator behavior is actually tested and passes. Test fixture should set its own two-seat capacity, plus add independent eight-seat assertions, rather than changing production behavior to satisfy an old test.

**Limitations:** These are headless Node tests/smoke fixtures on the extracted R12 source, **not** a Windows browser/render benchmark, an 8,000-user load test, real NATS cluster endurance, 12 distinct playable simulations, a penetration test, or a fully integrated air-ground battle. Don't substitute total assertions for feature or capacity coverage.

## F. Reuse/refactor/implement path and sequence
1. **Reuse** current `02-combat/sim.js` class speed/radius, barrel-roll lockout, projectile pool/spatial grid; **add** maneuver command-state machine and optional short parametric flight paths; **test** exact prediction after authoritative corrections.
2. **Reuse** `05-extraction` dropship, `06-descent` flight/loadout and `02-combat/orbital-mission`; **refactor** shared coordinate/altitude and owner handoff; **add** air battlefield viewer/flight routes incrementally.
3. **Reuse** `02-combat` AoE, torpedoes, turrets and `aaa` class; **add** ballistic overflight, bombs, aircraft AA, capital long-range missiles/beams as **independent weapon modules** behind one impact resolver.
4. **Reuse** GPU sprite/projectile/world batching; **add** beams/airborne trajectories GPU effects, avoiding server draw workers.
5. **Reuse** NATS bus, two-phase conductor and existing geographic weather; **add** versioned cross-layer event APIs, interactions with authoritative owner, AOI by X/Y/altitude, deterministic resync and migration fencing.
6. **Reuse/refactor** `09-command` orders and fractal fleet decisions; **add** durable role/wing permissions, contract escrow, mission lifecycle, REP without enabling AI automatically.
7. **Scale only when measured:** 8,000-player target; 75 ms target; battles with mass beams and bombing; p99 full-tick budget, cross-layer fanout, damage exact-once, 500-unit mass casualty and 1,000-missile worst cases.
8. **Do not rewrite R12 as-is.** Stage code in a separate branch and revise canonical Bible, `DECISIONS.md`, tests and rollback only after the owner reviews changes.

**Open source-recovery question:** The owner's reference to "the other 12 simulations" does not align with the seven canonical original prototype test scripts found in this R12 tree. Recover the exact twelve names or alternate archive before asserting that all have been tested or integrated.


---

# NEW OWNER VISION UPDATE: FULL SORTIE, CARRIER, BOARDING, RAD-DIVER AND PLAYER SOCIETY

# AMANN ASSAULT — Living World, Sortie Loop, Ship Systems and Player Society
**Owner vision capture / architecture addendum · November 23, 2026**

**Status key**
- **DIRECTION**: expressed as a definite intended feature/rule by the owner, for architecture planning. No claim this is coded.
- **EXPLORE**: an idea or gameplay alternative the owner is considering; do not hard-code as a settled design.
- **ENGINEERING**: recommended implementation boundary, not a gameplay decision.
- **VERIFIED SOURCE**: visible in R12 source/docs, but not necessarily shared-world, multiplayer, or Windows-tested.

**Integration instruction:** Append this addendum to the latest master Game Bible and carry its open questions into the decisions log. Preserve the archived R12 executable/source during owner testing. Treat this as gameplay requirements, not a request to implement everything simultaneously.

## 1. The complete sortie: one live, consequential experience (DIRECTION)

1. **Safe orbital staging:** Orbiting stations, ship preparation, scanning, the market, player hiring, contracts, loadout and fleet organization. **There is no combat in orbit.** Returning to orbit ends atmospheric combat danger. Decide exact boundary/transition immunity rules before implementation to prevent exploitation.
2. **Rotating planet and drop windows:** The planet rotates beneath orbital stations. Only the active orbital corridor/window allows authorized entry/exit. Enter on the **right-hand side** of the window, gaining time on the rotating world; escape near the **left-hand side** before the planet carries the mission region outside it. The purpose is to concentrate players; additional valid orbital entry windows can be activated as population grows. World longitude and window geometry must be authoritative rather than merely an effect on the background image.
3. **Actual manual descent — NO minigame:** A player flies the **real dropship** through the shared air layer toward a chosen geographic target. Steering to recover from turbulence, hostile interceptors and forced evasive maneuvers consumes mission energy. Poor control can cause a wrong landing zone or depleted arrival reserves. Attackers may destroy the craft before arrival. This uses the same live ship and its real trajectory, not a separately scored descent screen.
4. **Surface/main-field mission:** Deploy fighters, miners, infantry, mechs and support ships; interact with radiation, capital ships, resources, wrecks, repairs and boarding. Ship loss, damaged equipment and delays affect the actual extraction plan.
5. **Physical loading under fire:** Recover ships into actual hangars, pack irregular equipment/resources into hull-specific cargo grids, and choose what to leave behind when time/space/energy runs out. Players may deliberately **abandon fighters** to fit more loot. A hangar can be an active operational space, not just a number in an inventory.
6. **Contested ascent:** Extract through the air layer with the remaining energy, cargo mass, damaged components and possibly fighter escort. Enemy air mercenaries may intercept the returning dropship; players may jettison cargo to survive, bait attackers, or give allies an opportunity to recover it.
7. **Safe return and settlement:** On genuinely reaching orbit, the ship is out of atmospheric battle. Dock, sell or retain parts/cargo, repair, reconfigure, claim verified contracts/insurance and prepare another sortie.

**No new descent reserve:** Consistent with existing decision 1: the same mission resource must pay for flight decisions. **EXPLORE** exact distinction between battery/fuel, shield energy and hull health (see section 6). Never make a separate arcade-only progress or energy bank.

## 2. Three atmospheric combat layers with one world (DIRECTION)

| Realm | Who plays there | Core experience | Cross-layer interactions |
|---|---|---|---|
| **Upper air / air-combat band** | Highly responsive fighters, fighter-bombers, escorts, interceptors, rear gunners; some dropship/carrier operations | Fast twitch controls, aerial interception, radar/AA evasion, mercenary air support | Bombing main layer, escorting descent/ascent, AA fire upward, boarding/salvage of jettisoned cargo if permitted |
| **Main surface / radiation interface** | Dropships, capital fleets, miners, support ships, infantry access | Fleet combat, resource extraction, boarding and radiation shaping | Calls for air support, artillery overhead, AA corridors, torpedoes and missiles; transports to/from air |
| **Submerged radiation band** | Specialized slow stealth rad-divers (working name) and hunter ships | Concealment, ambush, terrain-like radiation navigation and pursuit | Surface/submerged transition, passive-to-active torpedoes, specialized anti-diver detection and weapon delivery |

**Ship interiors and exterior hull surfaces are nested, moving local spaces attached to individual ships, not a fourth independent world map.** Boarding and repairs may take place while the containing ship moves and is under attack.

**ENGINEERING:** One canonical planet coordinate frame, simulation time, entity ID and authority owner. Layers are motion/sensor/weapon regimes, not separate disconnected games or copies of ships. Track altitude/depth and radiation affinity. Use tiered collision broadphase and weapon interaction matrices. Weather simulation's geographic authority remains independent from fleet ownership.

**Upper-air niche:** These players are primarily paid mercenaries because upper-air craft often cannot descend into the lower resource-collection layer. Their income is escorts, interdiction, bombing, AA suppression and salvage/cargo opportunities where enabled, not routine crystal harvesting. They should have their own radar/threat and control presentation rather than the same HUD as surface capital pilots.

## 3. AA, radar, artillery and aerial weapons (DIRECTION / EXPLORE)

- **AA coverage as geometry:** Radar and weapon envelopes rendered as overlapping circles, sectors or cones on the aerial tactical map. Strength, detection certainty, targeting quality and risk vary with distance/angle/altitude and line of sight. Pilots weave between coverage zones; avoid exposing exact hidden enemy sensor data merely because UI can draw a circle.
- **AA platforms:** Dropships, medium/heavy/super-capital craft, fixed batteries where supported. Defensive weapon concepts include rotating turrets and direction-locked batteries. Fighters focus more on air-to-air roles; exact compatibility remains tunable.
- **Bombers:** distinct bombing, fighter-bomber, interceptor, escort and rear-gunner variants. Bombing the lower layer is **deliberately inaccurate**, with meaningful exposure/AA risks. Some large ships are ideal bomber targets because traditional weapons struggle against them.
- **Artillery:** indirect shots pass **over** intervening troops/units and strike distant surface targets. Physics/trajectory crossing upper-airspace is defined once, not a separate visual-only shortcut.
- **Capital weapons:** massive beams can annihilate hundreds of smaller craft; massive missiles cross large distances and potentially combat-worker boundaries. AoE outcomes must be batched and authoritative to avoid server/event storms.
- **Modules create thousands of possible effective weapon builds** through combinatorial rules and equipment quality; not thousands of hard-coded projectile subsystems.

**ENGINEERING:** weapon descriptor + installed modules + orientation + thermal/energy budget + legal firing arcs + sensor state. Batch spatial queries and cross-layer hit events; client GPU renders visuals. Detonations do not synchronously spawn arbitrary thousands of individually persistent wreck items on the combat tick.

## 4. Ship families, fractal command, hangars and carrier logistics (DIRECTION)

- The fractal hierarchy follows **leader → up to ~4 directly commanded large ships → subordinate medium craft → smaller wings**, but the exact reading of *four including the leader's own ship versus four additional ships* remains open. Existing decision 26 describes approximately four medium ships per large wing and four small ships per medium wing.
- Huge carriers may deploy **hundreds of fighters**. Different carrier and dropship configurations trade hangar bay types, fighter/large-craft capacity, launch/recovery throughput, repair slots, cargo space, shielding, crew accommodations and energy.
- Some dropships may be **fighter-only** transport/carriers unable or poorly suited to collecting loot. Others may contain a mixed assortment of small craft, medics, infantry and support vehicles. Some can deploy higher-altitude craft but not lower-altitude ones.
- Docking inside a moving friendly carrier is an active game action: **recover, repair, switch into a carried ship, relaunch**, respecting permissions, available slot, velocity, door state, crew life support and vulnerable hangar operations.
- Retain the earlier idea that ship hangar doors are damageable; emergency evacuation of carried ships has costs and risks. **Existing earlier prototype concept** is confirmed in `Classwork/DECISIONS.md`; full shared-world docking implementation is *not* verified.
- No need to ship all carrier varieties on day one: **data-driven hull and bay capabilities** should make later additions possible without rewriting the fleet subsystem.

## 5. Tetris ship construction as physical combat design (DIRECTION)

- Hull has a recognizable external silhouette/class and a **hull-specific internal cell mask**, with variable internal shapes and compartment availability, not one universal rectangular cargo bay.
- Irregular **parts, cargo, weapons, reactors, capacitors, radiators, crew rooms, life-support structures, hangars, doors, corridors and service passages** consume physical space; interference and fitting rules are authoritative.
- Neighbor effects are **directional**: a capacitor adjacent to a weapon may improve one performance dimension, while another facing/adjacent module raises heat or creates a weakness. Different size/shape, orientation, quality and rolled per-cell traits change the final ship. Avoid hidden arbitrary bonuses without a preview/explanation in the builder.
- Crew capacity is physically earned by installed life support/stations; adding crew competes with weapons, cooling, cargo and defense (earlier crew support decision).
- Corridors permit movement and combat; **crawlspaces / maintenance conduits / Jefferies tubes** provide smaller, slower, narrow routes, especially for reaching systems in walls. Large mechs cannot fit everywhere.
- A system buried without a safe access route is harder or impossible to repair internally during a battle. Designers may deliberately choose compact vulnerability vs accessible maintenance corridors.
- **EXPLORE:** mount weapons anywhere vs defined hardpoints. Do not force a rule until hull-grid collision, balance, firing-arc and external animation constraints are examined. Existing turret/capital-only restrictions are historical and may conflict with new direction.

**ENGINEERING:** Versioned canonical ship blueprint with stable hull cells, component footprints, orientation, adjacency ports/effects, structural connections, thermal/power networks, room graph, corridor graph and hangar/cargo masks. Geometry derived once on loadout save/launch rather than recomputed fully every tick. Damage alters only affected networks. Both builder and simulation use the same validated definition; instances remain uniquely identified for persistence.

## 6. Energy, shield, hull and HEAT (DIRECTION / to resolve)

**Owner's newest direction:** Split combat protection/status into **shield-energy (blue)** and **physical hull health (yellow/green)**; show them as two **semicircular status arcs on opposite sides of the ship**, rather than one undifferentiated health/energy ring. The shield draws on available energy while hull remains distinct and can persist after shield loss. Existing decision 2 keeps **battery capacity** and **shield/field strength/reach** as independently upgradeable tracks, compatible with a common battery resource.

Introduce **heat** as a separate game system:
- Weapons, engines, boosts, radiation transformations, reactors, capacitor direction bonuses and shield use generate heat.
- Hull-side radiators/heat sinks dissipate it, with placement, orientation, obstruction and damage affecting effectiveness.
- Overheating can disable or weaken systems, increase fire risk, force tactical cooldowns, damage corridors or expose external radiators as high-value targets.
- Different radiation layers/altitudes influence cooling behavior; physical thermal details should be stylized and balanced for fun, not full CFD.
- Interior fires and hidden damaged systems create repair decisions under pressure.

**ENGINEERING:** Maintain separate authoritative fields: battery energy, shield state/capacity, hull/module integrity, heat state and coolant/thermal network. Derive stats from installed modules. Use sparse graph recomputation and capped update frequencies; *never* broadcast per-cell heat per tick to everyone.

**EXPLORE:** Energy regeneration model, shield collapse and hull penetration rules, overheating outcomes, thermal stealth signature, radiators in different atmospheric layers, and how crew medics/engineers intervene.

## 7. Interior boarding, exterior EVA repair, and the live moving ship (DIRECTION / EXPLORE)

**Interior boarding (DIRECTION):** A capital ship's hull is breached. A medium boarding craft rams/seals into the opening, opens its front section and unloads infantry and slower armored mech suits. In a top-down tactical/action view, players use WASD to move and mouse to aim and fire, advancing through corridors, security turrets, bulkheads and a reactor room. Destroying a reactor or other component affects the **same ship** still fighting outside.

**Exterior repair and assault (DIRECTION / explore detailed rules):** Crew can leave through hatches and walk/tether along the **outside of the moving ship** in suits/exoskeletons to reach radiators, hull breaches and external subsystems. A mechanic may be killed by enemy fire, explosion, heat or the ship's own maneuvers. A crew loss reduces actual crew capacity until replaced/rescued. Alternatively boarding teams can land on the exterior, cut into a hatch and enter. Small hull-mounted security weapons and local defenses can guard those routes.

- **No unlimited free-flying jetpack combat** as the default vision. Movement is surface-bound or tethered; designers may allow brief controlled traversal, but not unrestricted independent aerial infantry.
- Infantry equipment spectrum: gun, laser, grenade, rocket launcher, cutting torch, medkit; mechs turn more slowly but resist frontal damage and may carry anti-small-ship launchers; medics/engineers support crews.
- Breach and repair consequences include access, fire, hull integrity, lost components, door power, life support and potentially radiation leakage.
- The camera for infantry/interiors stays **top-down**; expensive high-fidelity graphics are not the point. Gameplay density is.

**ENGINEERING:** Per-ship local interior and exterior coordinate frame, actor transforms relative to vessel, compact event bridge between exterior ship worker and dedicated/hosted interior worker, authoritative damage with versioned ownership and doors. Only fully simulate actively occupied/contested interiors; idle ships keep coarse, durable interior state. Damage/boarding must not spawn duplicate loot or multiple reactor destruction rewards. Reconnection follows prior owner decision: reclaim *your* ghost; do not remotely join an already-launched ship as a new crew member.

## 8. Radiation ecology and future bio-ship faction (DIRECTION / LONG-TERM CONCEPT)

- The four radiation types remain distinct. Specialized **rad-diver** ships (working name; not necessarily 'submarines') submerge into one or more radiation types, move slowly/stealthily, and face affinity-specific risks. Hunter/anti-diver craft use passive then active torpedoes, detectors and countermeasures.
- Radiation can be **pushed, dragged or sprayed**, opening safe paths or casting hazards into enemy formations; the existing hierarchical weather service, not the client, validates/persists effect state.
- **Future content seed:** strange unidentifiable crystallized ship shapes hint at a later **bioengineered ship/faction** encounter. Biological weapons, launched mutant boarders and living ships are speculative expansion ideas, not initial release content. Plant small optional lore/visual hints without introducing unapproved combat mechanics.

## 9. Markets, ships as assets, mercenary clans, reputation (DIRECTION)

- Returning safely to stations allows selling or storing recovered equipment/materials. Markets are intended to be dynamic. Ship building, rebuilding and repair take **time, parts and currency**, creating sinks for the economy; items shouldn't be artificially impossible to discover solely to enforce rarity.
- Clans/fleets earn collective resources, taxes and revenue, allowing groups to field expensive capitals and pay for recruits. **Insurance/ship-loss reimbursement** becomes a contract benefit that encourages players to risk their valuable ships.
- Hire mercenaries by **level, approximate material/fleet worth, and reputation**, but hidden reputation is **not published as an exact number**. Earlier decision 29 specifies separate hidden REP tracks, visible command rating, and *coarse bands* for material and level; display user-friendly badges and verifiable outcomes rather than exact hidden scores.
- REP changes **slowly over days** according to mission outcomes, behavior, completed/broken contracts, rescues and player feedback. Limit vote brigading and retaliatory mass-voting. Provide saved contract templates, negotiation, escrow, wages, repair cover and mission roles.
- Salvage under fire and optional jettison connect aircraft mercenaries to the economy. Jettisoned cargo must be a **unique authoritative world item**; owner claims, pickup restrictions, and cargo custody follow server settlement. It must never also remain in the original inventory.

**ENGINEERING:** Escrow/insurance contracts with capped payout, verified losses, fraud protections, explicit premiums and treasury solvency; transaction ledger and idempotency keys. Do not allow players to profit infinitely by self-destroying insured ships or farming allied kills. Track faction/clan budgets separately from raw character inventory. Keep marketplace manipulation under review.

## 10. Entire-world replay, watchdogs and player tribunals (DIRECTION with safeguard requirements)

- Record authoritative game actions and world-state changes so battles can be reconstructed, reviewed, spectated and replayed. Include ship movement, weapons, damage, weather interactions, command/crew changes and item custody; use compressed checkpoints plus event log, not full world snapshots for every frame for all 8,000 players.
- Owner imagines **anonymized rapid tribunals** for cheating complaints: evidence and reasons, accused player's defense, anonymous audience/juror vote, one further response, final vote. Replay can illustrate the event.
- Independent **scrutiny/watchdog workers** can examine suspicious players/groups/fleets more closely without slowing the combat loop. Server detects impossible actions outright; statistical suspicion is a prompt for review, not automatic guilt.
- **Mouse input idea (EXPLORE):** user considered recording movement speed/trajectory to detect automation and enhance replay. **Security/privacy caution:** client-side mouse telemetry is spoofable, high-volume and potentially sensitive. Do **not** assume it is reliable proof of cheating or collect raw cursor streams indefinitely. Start with bounded authoritative player-intent/aim/action timing logs; any optional short, targeted input telemetry needs clear purpose, retention limits, restricted access, transparency and legal/privacy review.
- Players in good standing may receive less *expensive optional scrutiny*, but **never weaker core server validation**. No account bypasses authorization, speed limits, hit verification or anti-duplication invariants.
- **Tribunal caution:** anonymity alone does not prevent brigading or malicious votes. Evidence redaction, juror eligibility, conflicts of interest, privacy, appeal, moderator oversight and protections against false accusations need written policy before launch. Treat a vote as one input to moderation, not direct irrevocable punishment.

## 11. Orbital UI, scanning, and game presentation (DIRECTION / VERIFIED SOURCE)

- Desired main game/mission UI: menu panels for missions and preparation, with a **slowly rotating planet** in the background; select safe drop windows and scan radiation/resource conditions.
- Render only the camera-visible hemisphere **on the client GPU** when useful; this is a **rendering optimization only**. The *server must maintain authoritative weather/regions and persistence around the entire globe*, including the far side where no player is looking.
- Orbital scanners: free/basic/local, paid/electricity-consuming station/global scans, with radiation-dependent accuracy/specialization and concealed results for unsubscribed clients. Scan outcomes are computed server-side.
- **VERIFIED SOURCE:** R12 contains `Classwork/prototypes/02-combat/orbital-mission.html`, `orbital-ui.js`, `orbital-mission.js`, plus `docs/ORBITAL_DROP_REDESIGN_AND_MODULAR_SERVICES.md`. That screen has a rotating procedural globe, 10×7 cargo bay, orbital window selection, controls for local descent and extraction; it labels itself a **local prototype**. The old flight UI/scoring are candidates for replacement, but the menu shell, cargo validation, globe presentation and route concepts are reusable after inspection. The user's final main-screen art/layout remains to be supplied.

## 12. Architecture consequences / interface rules

1. **One persistent sortie session** with authoritative transitions `ORBIT_STAGED → INBOUND → AIR_COMBAT → MAIN_LAYER → EXTRACTING → ASCENDING → ORBIT_SAFE → SETTLED`; damage and energy carry across phases. State transitions must be idempotent and reject replay/misordered client commands. Some players remain exclusively AIR_COMBAT or RAD_SUBMERGED as valid careers, with contractual association to sorties.
2. **NATS message contracts** for `ship.control`, `ship.ability`, `ship.state.delta`, `world.sensor.contact`, `air.aa.engagement`, `world.layer.transfer`, `ship.docking`, `ship.hangar.launch`, `ship.module.damage`, `interior.breach`, `interior.actor.intent`, `crew.role.assignment`, `world.cargo.jettison`, `world.cargo.claim`, `mission.extract`, `mission.settle`, `weather.field.change` and `replay.event`. Names are suggestions; versioned schema and ACLs are mandatory.
3. **Ownership:** ship/fleet worker is authoritative for motion and ship stats, interior worker for occupied local actors/doors, weather coordinator for fields, durable economy service for credits/items/contracts, gateway for authenticated input. Handoffs use epoch fencing, snapshots+deltas and once-only economic settlement. Cross-layer attacks remain server verified.
4. **Performance:** 8,000 players and 75ms target are not established capacity. Use AOI/sensor visibility, geometry/graph precomputation, event-driven cooling/internals, batch damage, capped active wrecks, stream priorities, and separate per-engagement barriers only if correctness and benchmark support them. GPU visuals must not govern simulation outcomes.
5. **Security:** No direct browser→NATS, no client authority to set weather/loot/damage/market/REP, no unsafe exposed ops ports, per-service scoped credentials and rate limits; all replay and moderation views must honor hidden-information privacy, account authorization and retention.
6. **Modularity:** Abstract layer capabilities, hull masks, mounts and per-module traits so thousands of item combinations can be added later without implementing one new microservice for every weapon or craft. Build independent processes where scale/failure isolation justify them, not per entity/room/tile by default.

## 13. Suggested prototype sequence — not a feature-freeze commitment

1. **Source and decision audit:** confirm mission menu and existing hangar/evac demos; compare this addendum with prior bibles and note superseded rules (e.g., prior capital-only turrets, older descent, one-bar ship health).
2. **Canonical ship blueprint vertical slice:** variable hull masks, one power/heat/shield network, two fitted modules with directional adjacency, one interior corridor and access hatch; validate same blueprint in builder and server.
3. **Live sortie path:** real orbit window → actual controllable inbound dropship → shared layer spawn → pickup → contested ascent → safe orbit and durable settlement. Preserve existing physics pieces where valid; replace detached minigame flow.
4. **Aerial career loop:** one hired escort/interceptor, one AA cone and a bombing run; test ground-air fairness and capped visibility.
5. **Hangar/cargo loop:** one carrier, two bay types, physical launch/recovery, repair, ship-switching and jettison claim; verify no duplicate items.
6. **Damage/crew slice:** shield + hull + heat, radiator fire, corridor/maintenance access, one outside repair and one boarding party crossing into a reactor room.
7. **Rad-diver slice:** one affinity-specific stealth ship, one detector and torpedo, one persisted pushed/sprayed weather effect.
8. **Mercenary/economy/replay slice:** escrow + insurance-loss protections, anonymized review prototype, bounded authoritative event replay.
9. **Scale/robustness:** dynamic fleet workers with warm-spare split, cross-worker beams/AoE, 75ms measurements under 8k synthetic actor patterns; security and restart gates at each step.

## 14. Open decisions — capture, do not assume

- **Four-ship command wording:** four total under the leader's direct control, or four *plus* their personal ship?
- **Flight model:** what speed/turn-rate rules distinguish air twitch fighters from steady lower-layer vessels, and how do maneuvers affect prediction?
- **Orbit:** true station orbit versus fixed windows; precise entry-right/exit-left coordinate convention and changes if orbital regions multiply; how anti-exploit safety boundaries work.
- **Shield and energy:** same battery powering shields, propulsion and equipment? Separate shield charge but coupled battery? Shield and hull status colors finalized?
- **Carrier capacity:** launch/recovery rates, repair time, mass limits, one ship per rack slot versus multi-cell hangars.
- **Cargo jettison:** ownership, public claim timer, whether airships may scoop it up and if it can safely reach lower layers.
- **AA visibility:** exact versus fuzzy radar threat regions; jammers and altitude masking.
- **Interiors:** gravity/pressure/leaks, crawlspace sizes, mechs in corridors, exterior-tether survivability, friendly security turret behavior.
- **Radiation:** rad-diver naming, submergence depth/affinities, torpedo targeting and anti-diver sensors.
- **Automation:** which turrets may be unattended, server-side only vs revocable helper proposals; fairness/trust and CPU budgets. Existing approved default is AI OFF.
- **Faction/tribunal:** insurance formula, taxation, reputation delay/smoothing and juror selection/appeal/retention policy.
- **Lore:** bioengineered faction and weapons are future seed, not initial mechanics.

## 15. Provenance and corrections

- Captured from the owner's November 23 expanded verbal design of full sortie, air mercenaries, hull interiors, repair, rad-divers, markets, tribunal, AA and UI.
- Cross-checked `Classwork/DECISIONS.md` §§1,2,9–12,23–29, `Classwork/docs/ORBITAL_DROP_REDESIGN_AND_MODULAR_SERVICES.md`, and R12 `orbital-mission.html`. Earlier decisions include fleet/hangar/capital/mercenary details; implementation status of a shared world remains incomplete.
- **Supersession candidates:** older graphical descent minigame → live manual descent; old merged health-energy bar → separate shield-energy and hull health; older capital-only turret restriction → broader mounts pending compatibility rule; existing 10×7 demo cargo bay → hull-specific layouts; original limited boarding/reconnect rules remain unless explicitly changed.
- Maintain the separate MassDrift-derived two-phase NATS design and previous 8,000 players / 75ms target. No code was modified here. Do not assert the R12 sources themselves meet these future requirements.


---

## 16. NEW — Radiation affinities, seam ecology, and exterior crew survivability

Environmental radiation, harvested crystals, weapon energies, protective shields, hull plating, fleet outfitting, and EVA survival are one **four-affinity system**. A captain can outfit an entire fleet in one color or bring mixed specialists; the chosen blend alters travel routes, weapon matchups, mining, boarding, exterior repairs, and safe operating time. Visual effects must make those distinctions visible at a glance without exposing hidden sensor data.

The four canonical names are **Cinder, Bloom, Brine, Halo**. The user's color examples (red/green/blue) are illustrative, not a renaming decision. Maintain consistent icon/pattern cues for colorblind accessibility.

### 16.2 Existing four-affinity wheel — VERIFIABLE CODE
From `04-fields/sim.js`:
- Clockwise advantage: **Cinder beats Bloom → Bloom beats Brine → Brine beats Halo → Halo beats Cinder**.
- **Same type** = strongest same-color environmental protection; **strong type** = protection beats zone; **neutral type** = opposite pair; **weak type** = zone beats protection.
- Existing field test defaults for *radiation-energy drain multipliers* (not weapon damage): same `0.25`, strong `0.6`, opposite `1.0`, weak `1.6`. Actual protection level further attenuates drain. **Do not copy these values directly into weapon-versus-armor damage without balance review.**
- Same-color fields add influence and merge, independently of allegiance. Competing colors produce a strength-dependent seam. Existing prototype includes battery-weighted boundary control, shelter, attrition, boost/maneuver cost and eventual crystallization on energy depletion.
- Existing `08-weather` prototype computes seam pressure visuals: colliding fronts spark/glow, separating fronts tear/darken. It explicitly leaves the *ten named pair events and gas weight/pressure-driven wind* from the older v12 specification unimplemented. Latest geographic weather code adds dynamic regional/local simulation and persistent disturbances, but code coverage of detailed reactions still needs an explicit test audit.

### 16.3 Four-color equipment system — OWNER DIRECTION
Weapons may use crystal affinity; shields, hull plating and equipment may likewise be specialized. Same-color protection/armor should generally resist that same kind of energy; the cycle permits a favorable, unfavorable and opposite matchup.

Suggested **separate** rule tables, all data-driven (not final damage numbers):
1. `radiationExposure[ambientType][suitShieldType]` — ambient energy drain and environmental injury.
2. `energyDamage[weaponType][shieldType]` — weapon vs shield attenuation, overload and heat transfer.
3. `hullDamage[weaponType][platingType]` — penetration, spall, module damage and heat after shield interaction.
4. `stormReaction[typeA][typeB]` — flow, consumption, mixing, boundary danger and crystal formation.

**Design guardrail:** Consistent four-way affinity language, but not necessarily identical coefficients for cloud exposure, energy damage and ballistic weapons. Physical kinetic, heat, pressure and explosion effects must still work. Gear can have blended plating, shields and modules within footprint/power/mass/thermal budgets; don't create a universally optimal color or indefinite immunity.

**Examples to verify through balance tests:** A homogeneous Cinder fleet is resistant in matching Cinder conditions but can be counter-geared; mixed-color fleets can cover more conditions at cost of storage, repair and logistical complexity. A ship's radiation-tuned shield may glow in its own affinity when absorbing a hazardous field or crystal impact.

### 16.4 Infantry, exosuits, boarding, and exterior repair — OWNER DIRECTION + OPEN BALANCE
- Exterior EVA or a breached ship interior exposes crew directly to local radiation, atmospheric conditions, fire, heat and projectile damage. Interiors may shield crew when hull/plating remains intact; a breach can open a previously protected area to radiation.
- **Infantry:** likely less physical hull/health and shorter unprotected EVA endurance. A possible differentiation is stronger personal shielding but less underlying health.
- **Exosuit/mech:** heavier armor/health, more power draw, larger reactor/battery/heat needs, possibly weaker active shield due to power competition. This is **tentative**, not an owner-locked rule.
- Both can choose affinity-specific shield/protection in mission loadout, subject to slot, power, heat and maneuverability limitations. Exterior repair is risk/reward: an exosuit might survive a storm but take longer to move through crawlspaces; a light engineer may quickly reach a radiator but only have seconds of safe exposure in the wrong cloud.
- Use **separate values** for `shieldCharge`, `powerReserve`, `health/armor`, `radiationDose` (or equivalent damage integral), `heat`, and `oxygen/lifeSupport` if included. Don't merge them into a single undifferentiated HP pool; ship-level battery and field-strength upgrades remain independent per earlier decision §2.
- EVA HUD: currently relevant radiation affinity, estimated exposure/run-time, charge, health, equipment heat, and safe return route. Exposure estimates should be imperfect in poor sensor conditions, not secretly spoofed by client scripts.

### 16.5 The seam is dangerous — OWNER DIRECTION
The boundary between radiation types is **not** an exploit-friendly resting spot. Radiation fronts can collide, exchange energy, form lightning/storms and apply persistent damage and disruption. Tactical doctrine: cross the seam approximately perpendicular, minimizing time in the dangerous band; avoid following along the seam.

Suggested authority rule: the weather service publishes `seamDanger`, `flowVector`, `fieldType`, `intensity`, `revision`, and persistent local disturbance state for each subscribed tile. Ship/infantry authorities compute *time-integrated* exposure along the actual segment of movement for each tick, including crossings (not just the endpoint). Effects might include shield drain, overload, heat, sensor interference, navigation disturbance, component damage, and transient immobilization. A ship moving fast along a seam suffers sustained exposure; crossing rapidly is less punishing, absent other risks.

**No infinite crossing bonuses:** use bounded impulse/cooldowns and integrated exposure, plus one authoritative application per tick/ownership epoch. Respect moving weather seams and regional/tile edges, even during worker migrations or service restarts.

### 16.6 Weather reactions, consumption, flow, storms and crystals — EXISTING INTENT, NEW PRIORITY
- The user's intended weather ecology includes one radiation type consuming or displacing another, rapid flow into newly opened space, pressure-driven winds, collision storms, lightning and **natural crystal formation at certain seams**.
- Preserve the four-type cycle and derive behavior from a **versioned symmetric/asymmetric pair-event matrix**, including same-type mergers, dominant/consumed relations, opposite interactions, pressure gradients, wind/circulation and reaction intensity. Older `08-weather/README.md` names ten unimplemented events: `The Forge`, `Sinkmaw`, `Overbloom`, `Flashover`, `Quench Fracture`, `Wildfire Front`, `Detonation`, `Frost Lattice`, `Squall`, `Pollen Storm`. Exact mapping/physics **must be recovered from original v12 specs or explicitly approved**, not invented.
- Derived crystals are persistent world resources, subject to the same authoritative mining, claim, value and anti-duplication rules as other salvage. Crystals should not be created from arbitrary cosmetic rendering or a client's fake seam report.
- Weather manipulation ships (pushers, tugs, sprayers) modify **authoritative local weather state** through validated energy-limited abilities; regional state absorbs consequential persistent effects. Maintain bounded energy budgets, cooldowns, total area and decay so players cannot infinitely manufacture value or force global weather through spam.
- Performance: coarse pressure/field grids with active changed-tile deltas, analytic seam computations, event-driven crystal formation and GPU-only storm particles. **No server particle-by-particle CFD** and no per-ship full weather poll. Weather worker ownership and ship worker authority remain independent.

### 16.7 Suggested NATS and data contracts (ENGINEERING, not finalized API)
- `ship.loadout.validate` → authoritative blueprint containing `crystalAffinity`, `platingAffinity`, `shieldAffinity`, mass, power, component footprints and heat constraints.
- `ship.environment.sample` is **local cached computation inside the ship authority**, not a per-tick NATS RPC. Weather sends versioned `wx.tile.snapshot` / `wx.tile.delta` and `wx.seam.event` only to interested simulation owners.
- `combat.weapon.hit` internal authoritative computation uses typed weapon payload and two-stage shield/plating resolution; produces durable module damage or actor injury when appropriate.
- `actor.eva.state` tracks `interiorRoomId` or exterior attached location, suit/exosuit protection and damage without trusting browser-submitted values.
- `wx.crystal.spawn` is a weather/resource authority proposal, validated by single-writer resource authority; idempotent spawn identity avoids seam replay duplication.
- Persist exposures, persistent storms, region reaction seed/epoch and resource creation records as needed for replay/recovery; avoid blocking combat tick on SQLite writes.

### 16.8 Reuse / refactor / new work
| System | Decision | Verification / caution |
|---|---|---|
| `prototypes/04-fields/sim.js` | **Reuse/refactor** cyclic matchup logic and energy attrition | Existing four-color wheel verified; not universal weapon damage coefficients |
| `prototypes/shared/wx/field.js`, global and geographic weather | **Reuse/extend** storm fields, seams and subscriptions | Weather pressure visuals exist; consumption/wind/crystal events remain to implement/verify |
| Ship builder and fleet templates | **Refactor** shared blueprint to support shield + plating + crystals, component power/heat/adjacency | Do not duplicate equipment schemas per UI and combat |
| Infantry / exosuit / EVA | **New bounded simulation capability** inside live ship interiors and exterior attachments | Do not spawn a process per actor/room |
| Resource economy | **Extend** unique persistent crystal formation / claims | Server authority, idempotency, anti-farming limits |
| WebGL client | **Reuse** GPU instancing and weather shaders | Effects are non-authoritative visuals; colorblind cues and LOD |

### 16.9 Prioritized vertical slice and acceptance tests
1. Build shared `RadiationAffinity` registry with four types, cycle and typed interaction tables; run data-validation, cycle and balance tests.
2. One ship + one engineer + one exosuit outside a live ship in one weather tile; show shields, health and exposure independently.
3. Move a two-color seam through them; verify same-color and weak-match endurance, perpendicular crossing vs along-seam time, and repeated boundary crossings.
4. One crystal weapon strikes a plated/shielded target; verify deterministic matchup, shield → plating → component damage, power and heat accounting and no immunity exploit.
5. Introduce one validated local pusher, active seam and persistent crystal spawn; crash/restart a weather worker; verify revisions, no duplicate crystal spawn, and continuity.
6. Benchmark 75 ms combat target with dense AoE/beam/boarding plus active storm boundary. Never infer 8,000-player capacity from an isolated demo.

### 16.10 Unresolved design choices to discuss, not silently settle
- Exosuit vs infantry active shielding, health and energy trade-off; per-faction baseline equipment.
- Can shields/plating have **hybrid affinities** or only one primary type? What is the cost of switching types mid-sortie?
- Are guns typed only when they fire crystal energy, or can kinetic rounds and thermal beams have separate damage types?
- Which seam type pairs actually generate mineable crystals, under what controlled spawn rates and depletion rules?
- How do radiation types consume each other: absolute conversion, decay, counterpressure or reactions at the overlap?
- How is crystal yield tracked and prevented from being artificially farmed by weather-shaping players?
- What happens to a crew member in an exposed corridor when a hull breach crosses a seam, and what gear can repair it?

**Status:** Game Bible addition only. No changes to R12 code or production services. Maintain this as an owner-vision entry and reconcile with original v12 weather pair-event design before implementation.


---

## 17. Player histories, replay commendations and battle journalism — OWNER DIRECTION / ENGINEERING PROPOSAL


**Date:** November 23, 2026  
**Status:** Owner vision captured; proposed design boundaries and development roadmap, NOT built or verified.  
**Priority:** Preserve schema and event foundation now; develop as optional social gameplay after the first fully integrated mission/replay vertical slice.

## Owner vision — confirmed direction

1. **Every player has a history**, not only an opaque reputation score. Their actions across missions, contracts, fleets, battles, rescues, losses, trading, salvage, bounties and faction relationships can form a long-running career record.
2. **Other players can commentate on a battle replay.** A reviewer can point to a specific moment, explain why a player was helpful or skillful, and commend/reward a good teammate.
3. **Journalists are a player role.** They can watch recorded battles and publish written accounts, reports and analysis of important wars, fleets, heroes, losses and controversies. Articles should be linkable to legitimate replay evidence.
4. These systems connect to the earlier distinct reputation concepts: *conduct/trust*, *contract reliability*, *faction standing*, and *wanted/bounty status*. Do not combine all four into a single score.
5. The owner also wants **item histories** documenting who made, owned, traded or sold an object and significant events involving it, including its owner's death or defeat. Connect item provenance and player career records through common event identifiers.

## Design principle: multiple views of the same verified history

| Record | Authoritative status | Visibility and role |
|---|---|---|
| Player career event | Derived from server-authenticated game events | Player's own history and carefully selected public highlights/statistics |
| Battle replay | Verified event stream + periodic snapshots | Player, participant, public delayed/redacted or authorized moderation scopes |
| Replay annotation | Player-authored opinion linked to tick, entities and event IDs | Clearly attributed opinion, not an authoritative verdict |
| Commendation / award | Eligible player's verifiable recognition of another player's action | Social signal; may contribute conservatively to reliability or a separate recognition badge |
| Journalistic account | Editorial narrative, authored and source-linked | Newsfeed/publication with author byline, corrections and moderation |
| Item provenance | Authoritative ownership/crafting/trade/custody event ledger | Legal trade and appraisal data, subject to personal/strategic privacy restrictions |
| Moderation evidence / conduct | Restricted trust-and-safety record | Not a public shame wall; accusations alone do not create a factual career stain |

### Career record — player history

- Stable `player_id`, account creation date, selectable profile biography, faction affiliations, fleet membership chronology (as permitted), service and contract milestones, battles participated in, major assists, defended objectives, transport/extraction, salvaged valuables, crafting discoveries, rescues, boarding feats, bounty captures and awards.
- Prefer **role-aware contributions** over kill/death alone: escort saved, radar or AA coverage, medics and engineers keeping vessels alive, cargo successfully extracted, supply/recovery contracts honored, scouting, spotting, artillery coordination and journalistic work. Support the small but consequential player roles central to the game.
- Distinguish public career highlights, private economic information, faction-only records and restricted moderation data. A player can be a famous in-world outlaw without poor *conduct* standing.
- A player can review their own record, see who wrote an article or commendation about them and challenge demonstrably false claims. Do not expose secret anti-cheat signals, private player chat or raw mouse traces.

### Replay annotations and awards

- Store an annotation against `replay_id`, deterministic tick or time range, optional actor/object identifiers, camera/world view (where permitted), author, audience scope and body. Give viewers a link that opens at exactly the referenced moment.
- Support analysis overlays such as position, commands, radar contacts **only if the viewer is entitled to that information**; use delayed replay release and/or fog-of-war redaction to avoid leaking active tactics and hidden ships.
- Distinguish a private coaching note, public match commentary, battlefield report citation, tribunal evidence annotation and personal praise. The last two have different access and abuse policies.
- Commendations: verify participation or witnessing; limit issuance and repeat awards from the same pair/network; use diminishing returns, cooldowns and anomaly detection to prevent mutual-reward farming. A commendation can attach to a timestamped action rather than vaguely rewarding the whole match.
- Possible honors include *Steadfast Escort*, *Exceptional Engineer*, *Life-Saver*, *Fleet Tactician*, *Salvage Recovery*, *Boarding Hero*, *Reliable Mercenary*. **Examples; names and eligibility not finalized.** Noncompetitive player-driven appreciation is allowed without converting all commendations into powerful game assets.

### Journalists, newspapers, history and emergent stories

- Player journalist role: bookmark battles, view eligible replays, link evidence, interview consenting participants, write an article, issue corrections, follow factions/fleets and maintain publications.
- Journalists must not get unrestricted live omniscient information. Access uses spectator/replay ACLs; public articles can link only to authorized replay slices. Optionally allow faction press credentials or battle-report rights, never automatic access to restricted evidence.
- Articles distinguish **verified events**, **participant statements**, **speculation**, and **editorial opinion**. Preserve edit/version history and correction records. Support reports of abuse, moderation and appeals.
- Global or faction-local newsfeeds could cover fleet engagements, unusual crystal-crafted items, market shocks, bounty outcomes, newly discovered radiation storms, wars, rescues, and historic capital-ship losses.
- Future optional monetization: subscriptions, publication advertisements, tips or commissions only after abuse controls, economics and content moderation are defined. No automatic currency printing from posts or commendations.
- Player fame should be possible **independently of fighting**: a celebrated mercenary commander, skilled engineer, scavenger, carrier captain, researcher or war correspondent.

### Connecting the existing systems

- **Item → Player → Battle → Journal:** The unique salvaged reactor records its production and owners; battle evidence proves its loss and recovery; the salvager's career log gains a discovery; a journalist publishes a verified story. Public information can omit hidden ownership or sensitive cargo until disclosure is safe.
- **Faction/wanted/bounty:** Warrant and bounty events are *in-world legal events*, not automatically evidence of poor player conduct. Reward captures using authoritative mission rules; don't permit self-capture, friendly collusion or throwaway-alt bounty farming.
- **Tribunal and scrutiny:** A cited replay may support due process, but anonymous juror votes/accusations should not automatically become permanent public-history facts. Preserve review access controls, appeal/correction paths and evidence retention limits.
- **Reliability:** Fulfilled accepted contracts, punctual rescues and credible commendations may influence contracting trust. Refusing a voluntary order or merely being an outlaw should not lower conduct reputation.

## Technical / architecture notes — recommended, not yet approved API

- One durable, idempotent **gameplay event backbone** with versioned event IDs (`event_id`, `event_type`, `tick`, `authority_epoch`, `actor_ids`, `target_ids`, `causation_id`, `world_id`, `visibility_scope`, `payload_schema_version`). Hashes or checkpoints can detect corruption; do not claim perfect tamper-proofing merely from hashing.
- Event sources are authoritative simulation, mission, contract, commerce and moderation services. Player-authored notes/news are separate moderated content, never accepted as simulation authority.
- Derived/materalized data: `player_career_events`, `player_career_views`, `replays`, `replay_checkpoints`, `replay_annotations`, `commendations`, `publications`, `articles`, `article_revisions`, `article_citations`, `item_custody_events`, `bounty_cases`. **Illustrative logical schema**, not a request to create all database tables now.
- Links should be stable despite ship-worker migration or object deletion. Keep stable identifiers; archived replay views should not require the original worker to be alive.
- Durable event recording must not put media uploads, article writes or full-world history queries in the 75 ms combat critical path. Use transactional outbox and asynchronous indexing/aggregation. Restrict retention and cost: periodic snapshots plus event deltas and optional derived short clips; archives and privacy policies to be designed.
- Avoid turning one common 8,000-player world into multiple incompatible authoritative timelines. Low-conduct player pools and journalism are overlay/matchmaking policies, not a second factual event authority.

## Suggested vertical slice / acceptance gate

1. Complete one authoritative combat encounter, one escort objective and one cargo transfer, with stable event IDs.
2. Reconstruct the encounter from checkpoint + events, including ship state, weather, action times and damages, with deterministic test assertions.
3. Display a private player career timeline containing the relevant achievements and losses.
4. Allow a participant to attach a timestamped commendation: 'saved the dropship at tick X' and show a replay jump to evidence.
5. Allow a journalist to publish a short credited recap with two replay citations and one correction revision.
6. Run abuse tests for fabricated events, duplicate awards, alt-farming, replay hidden-info leaks, replay redaction, deleted/retired objects and reconnect/crash recovery.

## Unresolved owner choices

- Which public career history categories should be mandatory, optional or private? Can participants hide fleet membership or trade information before a battle is declassified?
- Can any player be a journalist, or is a license/contract required? What publication and moderation rules apply?
- Are commendations symbolic honors, slowly weighted hiring reliability evidence, direct material rewards, or a mixture? How are awards prevented from becoming a coordinated farming economy?
- How soon after an encounter can outsiders access full replays? Should there be multiple delay levels for participants, press, and the public?
- Does every past item custody event remain visible to buyers, or do only legitimate inspectors and sellers see full provenance when smuggling/contraband is involved?

**Implementation status:** Planning only. No change to R12 gameplay, connected repository, or databases.


---

## 18. Rank, bounties, levies and cloning — owner directions and open recovery design

**Date:** 2026-11-23 (design conversation; local ET)
**Status:** Owner-proposed requirements plus clearly marked engineering recommendations. **Not implemented in R12.**
**Source precedence:** Owner's latest direction > preserved owner decisions > verified code > suggestions. Do not silently treat recommendations as confirmed rules.

## Owner directions, confirmed in conversation

- Preserve a distinct **fleet mass** signal, **command rank**, and **experience rank** alongside previously discussed conduct, reliability, faction REP, and wanted/bounty status.
- Credit **levies/fines** are a possible in-world penalty mechanism.
- A bounty target should be worth **more captured alive than killed**.
- Define the consequence of player death. **Cloning** is under consideration, not yet explicitly approved.
- Every player retains a verifiable career history; events link to battle replays, item provenance and contracts.
- An outlaw career is legitimate gameplay and must not automatically count as disruptive player behavior.

## Reconciliation with prior decisions

Historical Decision 29 already lists **visible Command**, **Material**, and **Level from XP**, plus hidden, slow-changing REP and broad display bands. Proposed terminology mapping:

| New label | Historical vocabulary | Recommended semantics |
|---|---|---|
| Fleet Mass | Related to **Material** | Measured deployed, owned, and entrusted ship mass / materiel with separate totals; do **not** replace existing broader Material value until user decides |
| Command Rank | **Visible Command** | Earned leadership competence/authority; evidence from completed accepted command duties and outcomes, not simple ownership of capital ships |
| Experience Rank | **Level from XP** | Persistent experience/qualifications; regulates official station market purchase/licenses, not whether planet-salvaged equipment physically functions |

**Avoid conflation:** a player can have enormous purchased fleet mass, low Command, high personal Experience, lawful faction status, and poor Reliability, all at once. Display meaningful bands where needed; do not expose hidden REP precision. A fractal fleet must not multiply-count the same hull at every chain-of-command level. Store `owned_mass`, `currently_deployed_mass`, `assigned_command_mass`, and `allied_mass` separately and identify whose ships the totals contain.

## Proposed credits, fines and levy policy

- Authorities and faction legal systems may levy credits for **verified in-world offenses** (contraband violations, unpaid docking fees, contract breach, destruction of protected assets where game law applies). Fees depend on faction jurisdiction, license status, evidence, and offense severity; not a universal penalty merely for being an outlaw.
- Prefer an auditable `charge -> adjudication/appeal -> payment / lien` sequence with a bounded schedule and opportunity to contest. Item/ship liens and docking restrictions can have greater gameplay flavor than instant forced balance confiscation.
- Avoid unplayable debt spirals. Protect a basic recovery path. Fines may fund restitution to affected player(s), legitimate bounty rewards, or faction budgets according to explicit anti-inflation rules; no accidental double payment.
- **Real-world misconduct** such as harassment, cheating, or abuse is handled through conduct moderation, not a pay-to-grief credits tax. A wealthy player must not buy immunity from sanctions.
- Anti-farming: server-authoritative offenses, capped/controlled warrants, immutable adjudication events, idempotent transactions, no rewards for staged alt captures or friendly collusion.

## Bounty hunters: alive > dead

- Issue authenticated faction or player-funded bounty contracts with lawful target criteria, payout escrow, warrant validity and anti-farming controls.
- Reward verified **alive, delivered/custody-secured** capture more than verified lethal neutralization. Ensure bounty hunters have reasons to invest in disabling weapons, boarding, medics, containment, and transport.
- Capture is not permanent player-initiated imprisonment. Prisoners require bounded, rule-driven escape/custody/settlement choices and a timely way back into gameplay. Release and legal outcomes may influence wanted and faction records, not conduct reputation.
- Do not create an exploit in which a target dies/respawns to avoid a verified outstanding case, duplicates collateral, or is repeatedly captured for duplicate rewards. A warrant has a unique adjudicable lifecycle.

## Death and clone handling — RECOMMENDATION, requires owner choice

A single player identity is persistent across bodies. Separate **character/player identity** from **physical body**, **current ship seat**, **inventory location**, and **crew authority**.

### Outcome A: critical injury / incapacitation
- When health reaches a defined critical threshold, players may enter a bounded incapacitated state instead of dying instantly where physically plausible; armor/exosuit catastrophic hits or reactor explosions may be instantly lethal.
- Time-limited rescue by medic, ally or enemy. The body remains at a real world position and may be evacuated or secured for a bounty. No invulnerability or arbitrary freeze of larger battle.

### Outcome B: captured alive
- A living, secured target can be transferred into a bounded custody flow that awards higher bounty payout only after custody/claim validation.
- Preserve player agency through defined rescue/escape or settlement mechanics; avoid forced hours of spectator time or indefinite incarceration.
- The player cannot use suicide, disconnect or cloning to duplicate their body, drop a second loot bag, erase a valid capture, or obtain a free teleport. Reconnect resumes the authoritative current state of their same character/body, consistent with the existing ghost-reclaim decision.

### Outcome C: death and cloning
- **Proposed lore:** a recorded neural identity enables a replacement body at an authorized clone facility. This is **not yet owner-confirmed**; alternatives include medical reconstruction/insurance, backup bodies or a different fictional mechanism.
- Experience, Command record, earned accomplishments, faction relations, legal warrants, career history, and item histories persist. Death and clone activation are new append-only history events, not a reset of identity.
- Real ship, wreck, cargo and physical gear stay at their authoritative world locations. Replacement loadout comes only from real insured/reserved inventory, crafted items, or earned purchases. Do not create duplicate gear or cargo during cloning.
- Available facilities: lawful orbital station for eligible players; neutral or independent clinics/outlaw bases where supported. Criminal status can limit facility access but must not strand the player permanently.
- Material costs and delay should matter (cloning fee, insurance policy, replacement armor, travel) without permanent rank-loss by default. A clone at the station cannot instantly rejoin a mission; physical launch/descent, joining, and boarding rules still apply.
- During mass AoE/capital beam casualties, enqueue clone/career/insurance accounting outside the 75 ms combat tick. Authoritative death is recorded once; money/items are settled idempotently, with enough evidence for replay and dispute review.

## Security and consistency requirements

- Atomic, server-authoritative lifecycle transitions: active -> incapacitated -> rescued/captured/dead; dead -> clone-authorized -> clone-activated. Use a stable `player_id`, unique `body_id` per body/clone, `death_event_id`, unique warrant/claim IDs and a single authoritative state.
- Event stream enables replays, legal appeals, item custody, career statistics and anti-dupe audits. Never process an externally supplied 'I died' or 'I captured player X' message as authoritative.
- Bounty reward release and credit levy must never block combat tick or cause duplicate payouts during NATS retries, worker recovery or concurrent transfers.
- Anti-spawncamp, insurance abuse, staged bounties, strategic death teleportation, clone hopping, and reconnect exploit tests are required before opening multiplayer broadly.

## Open design questions, not locked

1. Is cloning the canonical in-world recovery mechanism, or just one candidate? Is neural identity transfer automatic or tied to a registered facility/insurance contract?
2. Does incapacitation exist for all infantry/exosuit hits, or only when equipment and damage type allow? Can ships recover bodies after catastrophic loss?
3. What exactly does **Fleet Mass** count: fleet tonnage, component/material value, or both? Should the existing **Material** indicator remain separate?
4. What acts as evidence of **Command Rank**: fulfilled issued orders, subordinate commendations, successful contract command, time commanding, or qualified instruction?
5. Which factions may issue monetary levies, enforce warrants, license cloning, and allow lawful versus outlaw transfers?
6. How is custody made dramatic without turning into unbounded loss of play time?

## Suggested minimum vertical slice

- One infantry defeat, one medic rescue, one capture with an alive bounty, one confirmed death with cloned recovery; verify replay, wallet entries, legal states, and immutable history events.
- Test no gear duplication, no clone-to-frontline teleport, no connection-based escape from capture, idempotent bounty payout and low-latency large-scale deaths.

**Implementation status:** Architecture/design documentation only; R12 code, GitHub main, production data and previously verified builds are unchanged.


---

# Owner decision — Missions, independent contracts, and disclosure (2026-11-23)

**Authority boundary — confirmed:** A **mission** is a voluntary group operation with an explicit fractal chain of command. **Only missions confer command authority** to a designated leader over mission participants' accepted duties. Players remain in control of their units; not joining missions or declining unaccepted commands carries no reputation penalty. A **contract** is an independent, enforceable agreement to deliver specified results or services. Contracts **never grant tactical command authority** to the buyer. Players can work entirely independently, taking contracts without being a mission subordinate.

**Contract structure — owner examples:** A contract might promise 1,000 credits total: 500 credits guaranteed for signing on / committing the agreed service, and up to 500 more for measurable objectives (e.g., remain within a defined distance of an escort vessel for a specified interval, destroy hostile units within an area, deliver item X to location Y). Define sign-on vesting and cancellation explicitly rather than allowing a recruit to receive money and immediately abandon every obligation. Reserve payment and bonuses via escrow before acceptance; disbursement is server-authoritative, idempotent, and auditable. Bonus predicates should use combat, position, mission, cargo and event records, never client self-report.

**No-opportunity situation — confirmed direction:** If a hired defender remains on station and no enemy appears to fight, objectively fulfilled service obligations still pay. Kill-dependent bonuses may remain unearned; the contractor can voluntarily pay some/all of those bonuses anyway. Mercenaries can review the employer as cheap or generous, but **fulfilling written terms** is distinct from **subjective generosity**. Conversely, employers can review factual reliability and conduct of the hire. Reviews refer to verified contracts and relevant replay events, with anti-retaliation / anti-collusion controls; reviewing is not itself proof of wrongdoing.

**Concurrent contracts — confirmed:** A mercenary can hold more than one compatible contract **only when the other active commitments are disclosed to the relevant contractors**. New employers see overlaps before approval; existing employers must approve newly created conflicts when an agreement requires it. Disclose relevant beneficiary/objectives/time/location without disclosing classified information unnecessarily. The server flags opposing interests, time conflicts, mutually exclusive tasks, and hostile targets, and does not quietly allow contradictory promises. Standard terms can support Strict (no overlap), Approval Required (default), or Open (declared permissive overlaps); any undisclosed conflicting contract violates a disclosure obligation and may have in-world contractual/reputational consequences. Secret/espionage contracts remain an optional future mechanic and require explicit in-world contract rules; secrecy is not an automatic conduct or anti-cheat violation.

**Market/leadership context — confirmed:** People can participate in missions for Fleet REP, and commanders can gain or lose visible Command Rank for demonstrable leadership and verified outcomes. Mission creation quotas/day and hires/mission depend on rank; numerical caps are undecided. Both recruits and commanders accumulate histories/reviews, and employers with poor reputations may need to offer more money or escrow to recruit. New pilots with little history must not be automatically categorized as bad. All contract rewards and mission payments need to connect to durable wallets/escrow, history, and replay records.

**Implementation status:** This is the owner-approved design direction, not a claim that R12 supports multiplayer contracts or live missions yet.

# R12 owner home-test finding — blocking orbital drop flow (2026-11-23)

**Observed by owner:** The R12 preview's drop experience is unusable at the **choose a drop location** stage. Owner **did not reach the descent gameplay** and therefore has **not evaluated actual descent playability**. Treat this as a blocking navigation/interaction problem, not as evidence that descent flight mechanics specifically fail. Do not assert a root cause without a reproduction.

**Source-inspection findings:** In `prototypes/02-combat/persistent-ui.js`, the R12 persistent view only registers globe clicks while phase is `orbit` (`pointerdown`, lines 56–60). The selection triggers `/api/command` action `choose` without a separate explicit confirm button. An always-present `Drop through orbital window` button calls action `drop`, but the authoritative `Mission.launchCorridor()` rejects it unless alignment is within about ±15 degrees (`Math.abs(alignment()) <= 0.26` radians). R12 persistent view does **not** offer the `Advance orbit +10s` / `Align automatically` buttons found in the older `orbital-ui.js` standalone lab. Orbit progresses automatically via the server background tick. These are credible UX/blocker hypotheses; the owner's exact click/feedback outcome remains to be confirmed.

**Next triage:** Establish whether clicking the rotating globe updates the target marker and mission log, whether the `Drop through orbital window` button appears and reports an 'Outside launch window' error, or whether the browser stays at an earlier loading/launch stage. Capture browser console and `/api/state` only if needed. Add explicit selected-target confirmation, window status/countdown or alignment assistance, disabled/enabled launch state with explanation, and a Windows browser integration test of the **full click -> select -> align -> drop** path. Do not spend effort polishing obsolete descent minigame: owner has specified that final descent will be continuous physical ship flight in the shared world, not a disconnected minigame. Preserve R12 baseline, local DB, and other working features during corrective work.


## R13 execution note — 2026-11-24

R13 restores the old orbital navigation controls in a separate locally hosted persistent preview. It does NOT implement the new seamless flight-through-atmosphere vision, shared-world combat connection, or production identity. Use `docs/R13_ORBITAL_RESTORATION.md` and `docs/R13_ROADMAP_EXECUTION.md` for implementation state. Preserve R12 as a rollback.

## R14 implementation note — 2026-11-24
The owner has deferred orbital navigation in favor of a direct-click planetary destination map. R14 ships enter the canonical 06 descent simulation immediately after a map click; the client renders that ship on a top-down map, smoothly zooming from 100x wide view to close view by landing time. Current terrain is illustrative; preserve latitude/longitude targeting, energy, mission persistence and eventual shared-world combat integration. Old orbital window remains in code for rollback but is not presented in R14. See `docs/R14_MAP_DROP.md`.

## R15 implementation milestone — 2026-11-24: one integrated local sortie
The owner ordered continuation of the full integration roadmap with every optional module disableable. The first *actual* integrated playable vertical slice connects: click map -> 100×-to-1× descent -> deterministic server-combat from the original 02 Sim -> weather effects -> moving cutter salvage -> vulnerable extraction -> station cargo and preview commodity sale. Combat checkpoints, salvage state, item reservations, condition changes and currency transactions survive restarts with idempotent operations. Wreck recovery uses persistent proximity filtering and remains optional. Mission feature capabilities are pinned at start, while currently opted-in modules can be paused/resumed by the operator. The eight current switches are combat, salvage, weather, rescue drafts, wreck recovery, commodity market, map terrain, and tactical visual overlay. Essential identity binding, command authority, mission truth and settlement stay active. Older optional distributed NATS/weather workers are independently operated via the ops console; they are **not yet connected to the R15 local combat session**. This does NOT mark cross-player MMO, capital-ship multi-layer live combat, interiors, crew, trading, mercenaries, reputation or 8,000-player target as built. See `docs/R15_INTEGRATED_SORTIE.md`.

## 2026-11-28 — Command-menu design update
The approved command-menu order and screen responsibilities, revised storage/fleet requirements, faction/ancient-crystal concepts, and Circular Drop integration gates are recorded in [Command menu design addendum](COMMAND_MENU_DESIGN_2026-11-28.md). This newer addendum supersedes older navigation descriptions; it does not supersede established gameplay, bus, persistence or recovery guarantees. Only the menu shell and specified existing test adapters are implemented in this preview.

## 2026-11-29 — Owner decisions: persistent MMO vertical slice and carrier HUD
Supersedes older isolated-sortie-only UI direction. The new seven-tab menu is the direct entry to the game; existing legacy modes and garage should be accessible from that launcher. The initial game server is a miniature persistent MMO with repeat deployment, independent orbital activity when zero pilots remain on the surface, and no arbitrary economy or ship resets. When a dropship is selected, a compact bottom status panel exposes bay and cargo/ship status without obscuring the tactical area. Authorized ships may dock by entering an opened bay. Fleet-owned ships require configurable minimum fleet rank. Keep the bus and services modular; new systems use explicit authority and separate feature gates. Implementation scope, risks and unresolved features: MINI_MMO_V1_2026-11-29.md. Do not conflate the experimental fixed-roster implementation with future open MMO admission or live weather.
