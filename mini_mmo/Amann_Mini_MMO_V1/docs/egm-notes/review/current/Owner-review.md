> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Amann Assault • November 25 owner review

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

**Recommendation:** retain the original GPU fleet game as the Circular Drop host. Take the first integration decision only after a trace confirms who owns a command and a ship on the actual two-worker bus. The local sortie offers useful settlement semantics. Its private battle and its database cannot certify the multiplayer path.

## How to read this package

| Question | Evidence and deliverable |
|---|---|
| What was accessible? | Source-access-manifest.csv lists release dates as available in filenames, modification times, source IDs, size, purpose, versions and access state. Claude-export-crosswalk.csv preserves the exporter's dates, original locations, hashes, duplicate groups and confidence, with independent verification in the last columns. |
| What carries forward? | Review-plan.md amends the existing Layer 1 manifest and flags. Game-bible.md, Architecture-bible.md and Future-feature-registry.md give the current design, obligations and deferred work. |
| Which rule wins? | Decision-registry.md reconciles 31 numbered entries, subsequent decisions and the exporter's AUT/CON/SUP/DUP/GAP flags. Date alone does not establish approval. |
| What actually runs? | R15-interface-map.md separates historical source behavior, directly read launcher configuration, preview release claims and proposed contracts. Baseline.md records historical metrics and a reproducible comparison protocol. |
| Which Codex pieces can enter? | Compatibility.md evaluates Tasks 001–016 and five Circular Drop packages. Entries awaiting a task-specific diff remain deferred. No module is cleared for direct adoption. |
| What did independent reviewers find? | Goldfish-game.md and Goldfish-state.md retain the 13 original findings against the first draft. Integration-plan.md records each disposition, owner, inputs/outputs, test and rollback. Fixes in the plan await verification. |

## Coverage and limits

The source catalog contains 180 top-level project-related records. The Claude export has a separate 154-row internal manifest. These populations overlap. Matching a historical Git blob verifies the bytes of that content; it cannot prove that the downloaded R15 archive contains it. Export members and references are distinguished by their original paths. Standalone text digests are of the retrieved representation and should not be compared with raw ZIP digests unless byte equivalence is established. Files with matching names or byte counts alone remain candidate duplicates.

The November 25 owner handoff is the current authority for Circular Drop, preservation of original multiplayer/GPU/two workers, the visual review of normal descent and review-only scope. The November 23 friendly-fire decision explicitly supersedes DEC §5 for damage. The inherited exporter’s direct reading of Claude documents is useful secondary evidence for this review. Direct reads of the Claude PDF/DOCX originals, original bus-map HTML and their extracted text remain outstanding. The GitHub predecessor was accessible at 074449a. A probe of main for the R15 launcher returned 404. The source export and R15 materialization requests reached the file service, but both signed downloads failed DNS resolution. Current project documents and launchers could be read individually.

The original R15 ZIP, the Task 001–012 package chain and later source variants still require archive inspection. The R15 kickoff identifies its full master bible and Task 001 specification inside a package. The similarly titled R13 bible and roadmap are available separately. The newer standalone package.json includes Task 001 scripts, making it unsafe to attribute its entire script list to the original release. Four human-controlled fleets on two workers is an owner observation. The recorded local suite result and historical performance traces cover different workloads. No original-release multiplayer test, GPU benchmark, or Windows owner playthrough ran during this review.

Historically absent sources identified by the exporter include original Bible, Build Order, GDD, Backlog, Addendum parts, COWORK/weather/hub handoffs named in the Radiant Warfront bible, earlier artifact revisions, weather v12 pair-event specification and July 2–3 reputation conversation. Some later documents reuse similar titles. Their identity with an earlier missing revision is unverified. Preserve both the package-only and genuinely unrecovered categories. The existing standalone Layer 1 manifest and review flags remain available under their original identifiers.

## Decision requested

The owner clarified salvage allocation above. Verify the original shared fleet battle as the live combat authority. Player-by-player extraction is already approved. The departing dropship can leave ships on the surface. Keep implementation held until the exact release and candidates can be compared, the broker subjects and writers traced, and the four-human baseline captured.
