> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Amann Assault architecture bible

Latest owner rulings and proposed architecture are in Master-interview.md, indexed to answers 1–72. The real game is one continuous shared planet with live drop-in battles. Circular Drop is a team-configurable, closed-lobby vertical slice. The standalone carrier test cannot export assets. In the real game, successful extraction across the upper atmosphere transfers ships and materials to orbit. Opening orbital menus and settling extracted cargo are distinct events.

## World persistence, player economy and service outages

Owner decisions, November 25. A drop at a new location encounters new crystals. Returning to the same location restores the crystals left there, including wreck crystals. Live-world assets persist. Standalone modes without evacuation keep test assets isolated; only successful upper-atmosphere extraction transfers live units or materials into orbit. If Contracts or Inventory goes offline, surface combat continues and affected extraction payouts wait for the service to recover.

Proposed implementation and acceptance tests:
- Key battlefield state by persistent location. Release idle simulation workers and restore the location on demand. Mine out one crystal, leave a second intact, visit a new location, then return after a worker restart. Verify the first stays depleted and the second is still present.
- Track live holdings by UID and physical location. Test that a standalone asset cannot enter orbital inventory and that one live ship cannot be deployed twice.
- Record the authoritative extraction manifest durably before acknowledging it. Deliver the pending settlement through NATS on recovery. Contracts resolves recipients before Inventory posts the award. Retry the same extraction ID after a lost reply and verify exactly one payout while unrelated combat keeps ticking. A lookup failure must never trigger the default contract.

## November 25 owner rulings from the seven-question review

1. After dropship departure the player may abandon remaining ships and return to orbit. Another player can pick them up before abandonment. Choosing abandonment self-destructs the remaining ships and ends pickup eligibility. The player may self-destruct their ships at any time. Once the player leaves the surface, they cannot return to that sortie. Market access still opens at dropship departure.
2. An unpowered surface ship crashes into the planet and crystallizes. This is an energy-depletion outcome, distinct from an unattended powered ship drifting.
3. Initial mining yields minerals. The weapon-style mining cone drains crystal health most strongly at its center. Wrecks crystallize on impact. A depleted crystal despawns. The original component-per-threshold proposal is superseded for the initial mode. Mineral quantities, recovery percentage by beam type and simultaneous-miner accounting remain tuning questions. Preserve the earlier 50% wreck-material rule pending a decision on how beam-specific percentages interact with it.
4. The earlier universal salvage rule is superseded. The owner intends Circular Drop to feature Rooks, either every ship or at least every other ship. Exact roster and other salvage-capable classes remain open. Wreck eligibility is immediate and independent of faction for capable ships, including under fire.
5. Radiant Warfront is understood as an earlier name for Amann Assault. Directional Front is a separate game; the historical handoff describes a land RTS. The specific territory-game comparison is a recollection. Current Amann Assault control is one ship at a time. Retain multi-ship selection as an option for later server-side enablement. Requiring a command module is a proposal.
6. Ships and parts vary in size. Larger ships support larger parts. Each hull has its own outline and ships must physically fit their hangars. Candidate nesting: small craft in small hangars installed in larger hulls, medium craft in medium bays installed in large hulls. Specific part tiers, multi-launch behavior and the interpretation of the historical 10×7 cavity are unconfirmed.
7. On disconnect the ship flies to the edge of its sphere and turns around. AI takeover, a circling module and a possible one-per-fleet AI limit are proposals. Any AI assistance runs server-side. Autonomous shooting is parked.

On-planet fleet-building mode (owner decision, November 25): Each player starts with one miner, mines minerals on the surface and spends them there to build additional ships during the same match. The entire mode takes place on the planet and includes a shipbuilding carrier. The owner identified the carrier when asked what builds the second ship. DECISIONS.md section 17 also records that the carrier manufactures ships. The miner must physically dock inside the carrier to unload its mineral cargo. Only delivered minerals are available to the carrier for ship construction. Each player has their own carrier, including in team play. Destroying the enemy carrier wins a one-on-one match immediately, even if enemy ships survive. In a 2v2 match, both enemy carriers must be destroyed. After the first carrier loss, its owner can keep piloting their surviving ships while their teammate's carrier is active. Destruction of the second enemy carrier wins immediately, even if other enemy ships survive. The exact launch position remains open. Build costs and construction times remain open. Circular Drop has its own orbital trading, building and synchronized redeployment rules.

Circular Drop owner decision, November 25: After a player's dropship leaves, that player can buy, sell and build in orbit while others continue playing on the surface. The next Circular Drop launches all participating players together only when everyone is ready. Departure alone does not establish readiness. Proposed acceptance test: let one player extract and build while another keeps mining. Verify that the first player cannot drop early and that the next simultaneous insertion can proceed once everyone is ready.

Proposed mining configuration: set recovery efficiency per beam type on the server and tune it separately from the rate of crystal-health drain across the cone. No numerical values approved.

Fleet-builder evidence: DECISIONS.md §23 and historical prototypes/02-combat/sim.js:327 describe a budgeted roster of whole ships. The standalone Amann_Assault_Offline_Phone_Preview.html instead defines 20 named reusable block types with compatible sockets and supported mass, including a four-craft hangar. REVIEW_FLAGS.md CON-19 calls a separate build an 18-block builder and describes a 10×7 multi-cell bay. These descriptions do not establish an 18-ship cap, a universal grid, or simultaneous launch.


## Dropship departure and trading

Owner decision, November 25: Contracts run on the server. When a player's dropship departs, that player can immediately begin selling materials and buying items. Ships left on the surface remain in the match and eventually run out of energy. Only cargo actually extracted on the departing dropship enters contract settlement. Server-side contract terms determine who may receive that material.

Proposed acceptance test: leave one ship and its cargo on the surface, then depart with a separate load. Verify market access at departure while the worker continues simulating the surface ship's energy. Verify only the departed cargo is allocated by Contracts and a repeated departure message cannot credit it twice. At zero energy the surface ship crashes and crystallizes.

## Salvage ownership at extraction

November 25 owner clarification: On successful extraction, submit the salvage on the actual extraction manifest to Contracts first. Applicable accepted salvage terms determine the recipients and amounts. With no applicable salvage contract, the default contract awards all recovered material to the extracting player. The original salvager can differ from the extractor. The 50% component recovery rule sets the material quantity before distribution.

Proposed interface: Contracts returns the allocation and rule version. Inventory commits that allocation once per extraction receipt. Test A salvaging and B extracting, both without a special contract and with accepted delivery terms. An unavailable contract lookup is pending, never evidence of a default entitlement.

## Which runtime owns the match?

Build Circular Drop inside the original shared GPU-rendered fleet battle. Preserve the experimental two-worker NATS mode as the integration baseline. The R15 local sortie supplies useful descent, recovery and settlement behavior. Its private encounter and SQLite store have a different scope. Combining the two requires choosing a single simulation owner for every physical entity and a single settlement authority for every transfer. The November 25 owner handoff sets the product direction. The evidence below identifies what the release records actually establish.

| Runtime | Start and boundary | Authority and use |
|---|---|---|
| Offline simulation | Historical combat.html, local browser | Standalone play or visual reference. No claim on networked inventory. |
| Combined LAN combat | npm start → prototypes/02-combat/server.js, default 8080 | Historical in-process gateway, deterministic simulation and weather over the bus adapter. Historical modes include skirmish, carrier, beat, stress, fleet and tutorial. |
| Combined combat with external weather | start-nats.bat, broker on 4222, game on 8080 | Combined server and separate weather service share the amann.assault namespace. Launcher requests 60 snapshot updates/s. |
| Distributed single worker | start-distributed.bat against existing NATS | Separate gateway, sim-worker and weather processes. Gateway serves clients on 8080. |
| Experimental two-worker match | start-two-workers-experimental.bat against existing NATS | One conductor starts two authoritative combat workers. Gateway and weather run separately. PLAY_TICK_MS defaults to 75. Launcher specifies AI off. Running the single-worker publisher in this namespace concurrently would create conflicting authority. |
| R15 persistent preview | START_R15_INTEGRATED.bat, loopback 8094 | Node 22.13+ with native SQLite. persistent-server.js hosts one seeded local battle per sortie. Windows launcher selects data/r15-integrated-preview.sqlite. Local session, inventory and mission ownership apply within this installation. |
| Supervisor | start-ops.bat, localhost 8091 | Manages owned processes. R15 service, when started here, uses 8095 and its own database according to the R15 README. Process controls and per-sortie flags have distinct effects. |

**Evidence.** Launcher arguments and package scripts were read directly. Original runtime and mode descriptions come from GitHub handoff §§2–4, commit 074449a. R15 behavior and ports come from R15_README_FIRST.md. This review did not execute a launcher, inspect the complete release archive, or verify a Windows playthrough. A configured interval describes the requested clock. Delivered tick latency requires measurement.

## Client, gateway and simulation

The historical browser sends semantic input for a seat. The gateway routes commands to the simulation, sends permitted state to clients and serves diagnostics. The historical core reads a frozen frame, collects ship intents, then resolves in stable ship-ID order. That in-process THINK/RESOLVE sequence and the distributed APPLY/CALCULATE barrier operate at different boundaries. The architecture handoff calls for entity ownership with an epoch, ordered commands and a conductor-defined tick. For cross-owner work, APPLY commits prior consequences and CALCULATE advances owned state and emits later effects. A worker may compute a candidate collision or visibility result. The affected entity owner decides the authoritative outcome. The old handoff documents full and interest-limited snapshots. Authorization and directional sensor filtering must be verified in the selected build before using either path for competitive matches. [H §§3–4, M, A §§3–5]

The GPU consumes state. Ship hulls, projectiles and impacts, weather, and tactical overlays have separate rendering paths. R10 records batched WebGL2 overlays in Fit/Snap, with CPU geometry preparation, a glyph atlas and Canvas fallback. Bubble and Fleet views retained Canvas overlay paths in that revision. Capture the active renderer for each view and device. Diagnostic GPU-only drawing can hide gameplay overlays. R15’s top-down local overlay provides no evidence about the fleet renderer’s frame budget. UI preferences can hide geometry while simulation, clocks and consequences continue. [C R7–R10, R]

## State ownership and delivery

| State | Authority and lifetime | Reader contract and failure behavior |
|---|---|---|
| Player intent, seats and perceived state | Gateway binds a principal/seat to permitted entities. Simulation validates commands. | Client renders last authorized revision and sends intent. Target gateway rejects stale/replayed input and resends authorized keyframes on reconnect. |
| World tick, assignment and flight | Conductor orders distributed work. Assigned worker writes each ship, projectile and encounter state for its epoch. | A proposed transfer fences old ownership, commits the checkpoint and input cursor at a tick boundary, then admits the successor. Pause on ambiguous ownership. |
| Weather | Geographic weather owns environmental fields. In R15, a deterministic target sample feeds surface drain and combat modifiers. | Target workers aggregate active-tile subscriptions, verify revision and epoch, and apply effects to their own ships. A field producer cannot directly mutate hull or credits. |
| Sortie and durable resources | R15 binds mission, inventory, cargo reservations, receipts and audit to the local persistent authority. | Validate ownership, location, capacity, energy and revision before mutation. Read the committed receipt on retry. A failed optional effect discards its mutable cache and restores the committed checkpoint. |
| Transport and durable outcomes | NATS Core carries transient messages. Architecture handoff proposes durable recovery streams and a transactional outbox. | Broker delivery alone grants no reward. Commit a unique action and its item/wallet effects together, then deliver the committed event idempotently. |
| Lifecycle and observability | Registry controls feature admission, pause and recovery. Ops manages service processes. | Pin admission per sortie. Stop new work, finish or checkpoint accepted work, fence writers, and audit the transition. Keep IDs and receipts through restart. |

These are release-reported behaviors where marked R15 and design requirements where marked target or proposed. A source declaration is insufficient to certify fencing, recovery or isolation across machines. [R, D Task 001, A §§3–5]

## Putting Circular Drop on this architecture

At admission the proposed mode coordinator records the fleet roster, configuration and common insertion tick. Both configurations physically unload ships in sequence. Unrestricted sequential unloading allows the next release as the physical exit permits. The timed option releases the first ship immediately and then allows one ship per 60 simulation seconds. The authoritative owner records the bay, queue position, release and touchdown. At touchdown the ship is immediately vulnerable. Persist queue position and elapsed simulation time across a pause or transfer. Simultaneous insertion synchronizes fleet entry while preserving each fleet’s unload sequence. [O, proposed contract]

Salvage-capable ships can contest wreck components, including the new dual-purpose combat/salvage ship. The worker adjudicates proximity, damage and component eligibility. The inventory authority records 50% of component material value in carried cargo once per claim. Station credit awaits successful extraction under the proposed custody contract. For individual extraction the worker freezes the manifest at the accepted boundary and settlement records its disposition and receipt while the other players continue. Connect existing R15 semantics through an adapter. Starting the per-sortie Sim beside live workers would allow two flight/damage histories. Making local preview credits redeemable in the match would introduce a second reward source. Simultaneous destruction/release, claim ordering, rounding and configured unload animation timing require explicit rules before payout acceptance. [O, R, proposed contract]

## Verification and recovery

Capture a four-controller original match with two worker process IDs, renderer per client, loadout, seed and script versions. Compare the same fixture with Circular Drop disabled and admitted. Measure input-to-visible latency, frame p95/p99, APPLY and CALCULATE waits, worker CPU, NATS payload volume and snapshot fan-out separately. Keep old 30 Hz simulation, launcher snapshot frequency and the 75 ms target labeled by clock. Exercise simultaneous insertion, carrier loss on release, two claims for one component, a lost settlement reply, a stale owner after restart and one player extracting while three continue. Each check needs a trace, outcome and build identity. Before rolling back, stop admissions and reconcile committed transfers. Restore the original executable and matching disposable database independently of the live ledger. Architecture acceptance still requires archive verification, runtime traces and target-device evidence. [H §4, C R7, A §§5–8, O]

## Sources

- **O** — November 25 owner handoff, Current Gameplay Priority and Performance and Token Discipline. Current direction for Circular Drop.
- **H** — BeanslyJones/Classwork at 074449a, docs/HANDOFF.md, November 22. Historical code map and bus topology.
- **R** — R15_README_FIRST.md, November 24, Module switches, Integration, Scope, Verify and Rollback. Release-author account of the local preview.
- **A** — Amann_Assault_AI_Architecture_Handoff_2026-11-24.md. Sections 2–5 distinguish existing local facilities from proposed shared-world services.
- **M** — Amann_Assault_MassDrift_Architecture_Addendum_2026-11-23.md, comparison and implementation order. Transcript-derived reference architecture, with Amann-specific extensions identified separately.
- **C / D** — CHANGELOG.md and DECISIONS.md, R7–R10 and November 24 entries. Later local Task 001 and S04 claims require matching source/build lineage.
- **Launch evidence** — package.json, start-nats.bat, start-distributed.bat, start-two-workers-experimental.bat, START_R15_INTEGRATED.bat and start-ops.bat. Shard benchmarks and live test launchers have separate entry points from the playable match.
