> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Amann Assault · decision registry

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
25 November 2026. Each numbered heading below is transcribed from the 24 November Library copy of DECISIONS.md. The row's number identifies the exact section in that file. The original GitHub log and handoff describe earlier states. Scope and changes in the right column are this review's reconciliation.

## Governing decisions recovered after the original log

| Source | Decision and scope |
|---|---|
| Owner, Updated EGM Master Handoff, 25 Nov · Circular Drop | Simultaneous fleet insertion, physical unloading, immediate vulnerability on touchdown. Destroyed transport loses still-embarked ships. |
| Same · deployment | Unrestricted sequential unloading or first ship immediately followed by one ship per 60 seconds. Both settings are in scope. |
| Same · salvage | Salvage-capable ships can immediately salvage any wreck while under fire. Recoverable components return 50% of material value. A single ship may fight and salvage. |
| Same · extraction | Extraction is individual. Preserve multiplayer surface gameplay and GPU rendering. Review future normal descent visuals independently. |
| Friendly Fire Decision and Crew and Combat Decisions, 23 Nov | Friendly fire defaults off, independently toggleable. Applies to damage. Preserve arc-entry control, player-operated turrets and hull/mount-specific traverse. |
| Turret Class Decision, 23 Nov | A very slow new small ship may fire independently of its heading. Existing small fixed-gun hulls retain their behavior. Exact name, stats, traverse and weapon open. |
| Boarding and Reconnect Decision, 23 Nov | New crews must physically board before launch. Later arrivals travel. Same-player ghost reclaim restores current surviving state. Timeout, docking transfers and unattended behavior open. |
| Crew Support Decision, 23 Nov | Installed life support and emplacements enable crew and consume build resources. More crew trades combat build capacity for multitasking. Numeric cost and damage rules open. |
| AI Trust and Scrutiny Decision, 23 Nov | Optional AI remains off by default. When enabled, default execution is server-side. Future trusted client help can be individually revoked. Optional scrutiny workers are a design direction, with thresholds and policies open. |
| DEC R13 planning, 24 Nov | Voluntary missions alone grant player command. Contracts specify independent deliverables, sign-on pay, bonuses and disclosure/conflict terms. Command Rank relates to verified performance. |
| DEC R14 and R15, 24 Nov | One-click map drop bypassed orbital navigation for the interim. R15 local persistent sortie added independently switchable optional modules. Mandatory ownership, inventory, idempotency, audit and settlement survive module disablement. Preserve older rollback. |

## Original decisions

| DECISIONS.md section | Historical title | Current use or limit |
|---|---|---|
| 1 | Descent energy-bank — NO | No extra descent energy bank. Fuel, hull and real geographic arrival matter in normal flight. |
| 2 | Battery vs. field upgrade path — TWO SEPARATE TRACKS | Battery capacity and shield/field strength remain separate upgrade tracks. |
| 3 | Third no-drain condition in friendly field — THREE MECHANICS | Crowded fields can share load, charge latecomers, drain the field or suspend recharge. Some shields lose shelter at low battery. Cargo drains the hauling ship and loads the field. |
| 4 | Per-class dodge specials — CHOSEN MODULES | Dodge choices are fitted grid modules, with separate footprints and costs. |
| 5 | Outfit shared IFF — OPTIONAL PART, FF ALWAYS ON | IFF target filtering survives separately. The historical damage rule is superseded by the explicit November 23 toggle. |
| 6 | Artillery circle — PER-WEAPON TRAIT | Artillery aim circle is a mount/weapon property. Do not impose one universal spread curve. |
| 7 | Camera — THREE SELECTABLE MODES (replaces quadrant-split vs overlay) | Fit-all, snap-to-unit and bubble magnifier each have adjustable camera settings. Normal descent camera requires separate visual review. |
| 8 | Opposition cap + economy | Ground gathering and mission pay are historical economy rules. Circular Drop also recovers components from any wreck. |
| 9 | Scatter radius — DESCENT ON THE LIVE MAP (replaces fixed scatter numbers) | Shared geographic destination governs normal descent. Circular Drop is a separate mission entry. |
| 10 | Part attributes — WEIGHTED RANDOM, PER CELL | Weighted per-cell part attributes. The original builder was accepted at the time. Multiple prototype grids still need reconciliation. |
| 11 | Capital ships | Capital as player dropship, carrying a wing. Preserve relationship with named carrier roles. |
| 12 | Aiming — ARC-ENTRY LOCK (same as the tank game) | First enemy entering arc establishes lock quality. November 23 turret rules preserve the combat feel. |
| 13 | Combat pacing | No auto-turn toward enemies. Historical automatic gunnery is conditional on later AI-off policy. |
| 14 | Turning | Turning radius and ship-specific turn speed. No instant heading change. |
| 15 | AI pace and gunfire | AI action pacing is historical. Optional AI and empty stations default off. |
| 16 | Name and ships | Current name is Amann Assault. Retain contemporary class catalogue evidence for names and stats. |
| 17 | Grayzer, carrier mode, UI | Grayzer/carrier rules and their UI are mode-specific. Carrier construction and flyover loot cannot override Circular Drop. |
| 18 | No stalling | Neglect causes cruising drift. Supersedes historical stall/death mechanic. |
| 19 | Architecture: massively-multiplayer ready (Massdrift-style) | Two-phase simulation, player-oriented partitioning and independently owned services remain architecture direction. |
| 20 | Beat mode (planned, after the architecture) | Beat variant is distinct from core real-time play. GitHub handoff describes a playable prototype. |
| 21 | Turn-based mode (planned) | Turn-based order planning is a future mode. |
| 22 | Weather architecture (zones first, effects later) | Four-field weather advances zones first. Relative layer scope changes under R13. Exact v12 pair matrix still missing. |
| 23 | Missiles, Fleet Battle, more players | Lock-release missiles, Fleet Battle and additional seats are mode/revision-specific. Timed Circular Drop follows the newer rule. |
| 24 | Scaling to thousands of players — OPTIONS (logged, not decided) | Alternative scaling schemes are recorded options. R13 adopts a coordinated baseline. The 8k / 75 ms target remains unvalidated. |
| 25 | Update levels from a distance map — TESTING, NEEDS REVISIT | Distance-map update levels are experimental. Validate quality and measured cost. |
| 26 | Fractal fleets (design direction — details still open) | Nested wings and voluntary mission command are design direction. Numerical wing sizes remain illustrative. |
| 27 | Contracts and negotiation (concept — to refine) | Independent contracts and negotiation are refined by R13 guaranteed sign-on, bonus and disclosure rules. |
| 28 | Finding work and rescue alerts (concept — to refine) | Job board, offers, rescue and blind reverse-auction concept. Final detailed rescue pricing remains open. |
| 29 | REP (reputation) | Multiple hidden reputation tracks, visible signals and Command Rank. Distinguish reviews from verified breach. |
| 30 | Ship sizes, roles and customisation | Carried ship tiers, role and build customization. Crew station and life-support rules constrain capacity. |
| 31 | Network traffic plan (cutting what the server sends to each player) | Interest filtering, sequenced future-tick plan changes, refresh and low-frequency distant updates form the target. Original full-frame paths require measurement. |

## Reconciliation of the first-pass review flags
The Claude export REVIEW_FLAGS.md lists the conflicting claims and their original source locations. Rows below retain its IDs. An interpretation applies only to the named design or revision.

| Flags | Disposition and basis |
|---|---|
| AUT-01–05 | Current explicit owner direction governs its scope. Use DEC numbered sections and named owner supplements for decisions, the original R15 payload for its code, earlier bibles for historical vision. A newer filename alone cannot establish authority. Build-only notes never automatically become owner policy. |
| CON-01, 02, 04 | Use Amann Assault and the original browser surface baseline (DEC #16, HAND §§1–2, Nov 25). Directional Front is a separate game. A separately branded RTS mode or a Unity port has no current approval. |
| CON-03 | One active pilot ship and voluntary mission hierarchy can coexist (R13 §2.1 and contracts addendum). Amann Assault currently uses single-ship control. Multi-ship control is a future server option. |
| CON-05–08 | Friendly fire independently switchable, default off. Real travel distinguishes late arrivals from instant reinforcement. Carrier-build income and ground mineral gathering are scoped to their own modes. Circular Drop explicitly grants immediate access to wrecks for salvage-capable ships, irrespective of faction. |
| CON-09–11 | DEC #18 supersedes death by neglect. Optional AI off by default. Same-player ghost reclaim preserves current state. Reservation lifetime remains open. The disconnected ship flies to the edge of its sphere and turns around. |
| CON-12–14 | Use DEC #29 plus R13 rank/contract refinements. DEC #28 preserves reverse-auction concept with terms open. DEC #16 and the original catalogue govern baseline hull names. Historical roster remains reference. |
| CON-15–16 | 4× versus 2.9× torpedo multiplier and 6v6 versus 7v7 skirmish reflect conflicting artifacts. Recheck exact active original preset and configuration before proposing balance. |
| CON-17–18 | Visual color blending alone cannot establish gas mixing. Ten event names do not recover a missing pair matrix. Keep physical interactions open. |
| CON-19–20 | DEC #10, 10×7 orbital bay and 18-block fleet builder serve different prototypes. Reconcile catalogues before integration. Directional Front merge-default dispute stays parked. |
| CON-21–23 | 30 Hz original, 75 ms conductor target and historical 400 ms reference have separate contexts. Two-worker implementation is an experiment. DEC #31's delta plan requires separate verification from full-frame paths. |
| CON-24–26 | Prefer subject spelling observed at active publisher/subscriber in the pinned original. R13 records recovery of MassDrift transcripts. Preserve seat, torpedo and auto-gunnery failures by revision/configuration. No test rerun in this review. |
| SUP-01–05 | Record stated removal of boundary death, anchoring and listed early rules. DEC #1–9 address the historical forks to their documented extent. Arc-sweep radar remains open. DEC #22–31 extend the older GDD. |
| SUP-06–09 | Spectator assumptions depend on configured seats. Beat status, extrapolation behavior and benchmark timing depend on source revision, load and measurement method. |
| SUP-10–13 | Later GPU drawing, broker/launcher variants, orbital-flow changes and sharding experiments supersede some handoff descriptions only for the builds that include them. The original GPU surface path remains the integration target. |
| SUP-14–16 | Historical edited REP/hangar/weather wording, missing prototypes in backfill and older bible chronology are provenance issues. Use the later named decision only where its scope is explicit. |
| DUP-A–C | Different representations and overlapping design documents remain traceable. Restatement carries no additional owner vote. Original export exact-hash groups remain inherited evidence unless recomputed. |
| GAP-01–04 | Later review can supply original ZIP and task evidence missing from Claude export. Source availability is reported in the inventory. Install timestamps, local/UTC dates and single available PDF revisions limit chronology. |
| GAP-05–08 | Unrecovered prior originals, v12 matrix and July reputation chat remain gaps. Documented baseline failures are not certification. OpenFront is comparative research only. |

Design review scope ends at reconciliation. Implementation findings, hashes, measured performance and launcher verification belong to the architecture and baseline records.

