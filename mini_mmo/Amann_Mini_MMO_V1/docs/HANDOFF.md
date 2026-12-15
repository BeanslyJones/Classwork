> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Amann Assault — current implementation handoff

Updated November 27, 2026 (owner timezone). Read this before resuming development.

Post-review owner rulings: [Circular Drop resolutions](CIRCULAR_DROP_OWNER_RESOLUTIONS.md). The completed review refers to the [preserved handoff snapshot](egm-notes/current-review/HANDOFF-reviewed-snapshot.md).

## Latest docking, extraction and orbital settlement checkpoint

Own-carrier docking, a checkpointed test ascent, confirmed orbital arrival and orbital unload/sell controls are connected to the separate cargo worker through the existing NATS/conductor path. Ships left on the surface remain playable; full storage retains overflow in the ship. Return docking is a durable cargo custody effect. Arrival waits for final-tick cross-worker hits before granting orbit custody.

Use [START_CIRCULAR_EXTRACTION_TEST.bat](../START_CIRCULAR_EXTRACTION_TEST.bat). The full regression results and independent findings are in [the extraction report](egm-notes/extraction-integration/REPORT.md); exact boundaries and test values are in [the extraction contract](CIRCULAR_EXTRACTION_CONTRACT.md). This checkpoint supersedes earlier statements below that docking/extraction/orbital settlement are absent; those sections preserve their historical scope.

**Remaining:** cross-player contract pickup, purchasing/building, next-round lobby reset, final altitude/throttle/energy gameplay and descent visuals. The test ascent is an explicit 12-simulation-second abstraction, not final flight design. Windows execution and browser/GPU visual validation remain open. No production-security/scaling/performance claim is made. Existing two combat workers and separate cargo process remain the fixture.

## Prior Rook mining checkpoint

Rook mining now uses actual cone contact from the original simulation and the separate cargo worker for stock/capacity grants. Committed cargo totals drive the UI; full holds stop, depleted crystals disappear, and crashed ships create once-only mineral wrecks. Startup/recovery fetches an authoritative cargo projection; ordinary ticks update a confirmed cache instead of querying cargo every frame.

**80 tests pass with real NATS**, plus original server and1/3/4/8-pilot lobby checks. Real HTTP tests include foreign-command rejection, cargo restart, worker replacement and mineral conservation. [Evidence/review](egm-notes/mining-integration/REPORT.md), [mining contract](CIRCULAR_MINING_CONTRACT.md).

Run [START_CIRCULAR_MINING_TEST.bat](../START_CIRCULAR_MINING_TEST.bat) from the complete repository for the new local test. Rook beams start enabled and can be switched off. Minerals remain test assets aboard ships; **docking/extraction and orbital settlement are not implemented**. Windows/browser visual verification and production security/performance remain open. Older checkpoints require compatible code; the launcher creates a separate test directory without deleting old history.

## Prior physical deployment checkpoint

Dropship manifests and physical unloading now run in the opt-in durable two-worker path. The team lobby selects sequential exit-clearance or timed60-second unloading; first Rook releases immediately. Each pilot has one original Grayzer/capital dropship and three Rook test ships using the existing fighter hull. Carrier loss destroys remaining passengers, and release state reaches both workers before projectile calculation. Stable identities and queues survive recovery.

**72 tests pass with real NATS**, plus the original simulation soak, server and1/3/4/8-pilot lobby suites. [Evidence and independent findings](egm-notes/deployment-integration/REPORT.md), [deployment contract](CIRCULAR_DEPLOYMENT_CONTRACT.md). Use [START_CIRCULAR_DEPLOYMENT_TEST.bat](../START_CIRCULAR_DEPLOYMENT_TEST.bat) from the complete repository for the new isolated test. Windows and browser visual checks remain unverified; the existing launcher is unchanged.

Mining, docking/extraction and orbital settlement are still missing. No test ship manifests have been converted into economic cargo holds yet; no minerals or credits are created by deployment. Next is Rook mining through the separate cargo authority, not an alternate simulation or the old unconnected candidates.

## Latest adapter audit and repair

A fresh-context independent audit found two recovery/validation defects and a credential-isolation gap. The two correctness defects are repaired: reply and checkpoint validation now precede commit, and cargo can recover before a round exists. **60 tests pass with zero skips**, including real NATS and injected invalid worker results. [Findings and disposition](egm-notes/conductor-integration/adapter-audit.md).

Combat workers no longer receive the supervisor token in their configured trust file, but shared conductor verification secrets and same-user filesystem access remain. This is a trusted-process local fixture, not containment against compromised workers. Production isolation/authenticated responses remain open. The bounded re-audit confirmed the first two fixes and identified a pause-during-recovery race; that is also fixed, with all3 affected real-NATS tests passing afterward. Physical dropship/mining/extraction gameplay has not been added in this repair pass.

## Latest existing-conductor checkpoint

The opt-in Circular Drop path now uses the existing two-worker conductor, real simulation checkpoints and a separate cargo worker over NATS. **48 tests pass with zero skips**, including real-NATS worker replacement, clean conductor restart and lost cargo receipt recovery. Original server tests and 1/3/4/8-pilot lobby checks pass. [Evidence, limits and rollback](egm-notes/conductor-integration/REPORT.md).

This supersedes the earlier statement that no playable entry point imports the new modules: integration now requires explicit CIRCULAR_DURABLE configuration. The normal launcher remains unchanged. Uniform radiation and trusted test economic outcomes are fixtures; physical dropships, mining, extraction and orbit are still incomplete. No performance parity, production scaling or final independent EGM clearance is claimed. See [configuration and tests](../prototypes/02-combat/circular/README.md).

## Prior isolated harness checkpoint

The four remaining bus/cargo contracts were independently checked and implemented in an isolated harness. **28 new tests pass**, the existing1/3/4/8-pilot lobby checks pass, and `SEATS=2` original server tests pass on Node24.22.3. [Results and scope](egm-notes/harness-review/REPORT.md), [canonical harness API](CIRCULAR_DROP_HARNESS_CONTRACT.md), [test command](../prototypes/02-combat/circular/README.md).

All144 previously present JavaScript/HTML/batch files, including original R15 and both old candidates, remain unchanged. Ten new harness JavaScript files use temporary test data, the existing bus API, separate journal/cargo databases and the existing transaction primitive. No launcher imports them. The old playable build still lacks the requested physical dropship/mining/extraction loop.

Independent review found and confirmed repair of a wrong-partition database initialization defect. These bounded contract/code reviews and tests do not clear the complete implementation plan or establish NATS/worker/GPU/Windows/Node22 readiness. Next: the existing-conductor adapter and recovery checkpoint, then physical mode/UI integration. Do not treat fixture contact proofs or worker acknowledgements as production implementations.

## Prior bus specification checkpoint

The documentation pass produced [bus/cargo/recovery specification](CIRCULAR_DROP_BUS_SPEC.md) and [baseline procedure](CIRCULAR_DROP_BASELINE.md). It selects a separate cargo worker, existing conductor with durable journal, transactional receipts/outbox, explicit partition sequence and ownership epochs. Contracts retain a separate module; no per-frame contract RPC. Extra cargo workers initially own separate planet/economy partitions; splitting one planet is a later gated design.

The first three fresh Stage9 reviewers found 13 entries (one Blocker source-description error, ten Major protocol gaps, two Nits). Documentation repairs are in Appendix B and [disposition report](egm-notes/bus-review/goldfish_review_report.md). The fresh re-audit confirmed the original codebase fixes but retained four Major protocol details. Final B7 corrections are documented but not independently cleared; the [focused report](egm-notes/bus-review/REPORT.md) preserves that FAIL verdict and the next bounded verification gate. Neither drafted contract nor review completion means the runtime loop is implemented.

Phases C–F still require physical transition/renderer mapping, orbit UI extraction details, distributed recovery and measured acceptance. Do not start those from an assumed clean Phase B result. Existing unconnected source candidates are unchanged.

## Immediate checkpoint

The owner ran `START_CIRCULAR_DROP.bat` and correctly reported that it only produces one ship per pilot: no dropship, mining, extraction or orbital loop. The next authorized work is to complete that loop within original R15, with a dynamic-player team lobby. **Playtest01 is an admission/touchdown scaffold, not the requested completed vertical slice.** This update changes documentation only, before further implementation.

The bus, modularity and scalability are the highest architectural priorities. Preserve original combat, ship silhouettes, GPU presentation, Canvas fallback and existing fleet rendering behavior. Do not replace R15 with Task012 or a standalone persistent game.

Repository: `BeanslyJones/Classwork`. Local branch `codex/circular-drop-playtest-01`, current implementation commit `adca3fc`; baseline import `c274222`; prior repository base `074449a`. A remote-head query during this update returned no matching branch: publication is not verified. The owner authorized publishing this branch; do not infer approval to merge or force-push other branches. Do not claim a downloadable corrected build exists yet.

## Reading order and complete notes

1. This current projection and the acceptance sequence below.
2. [EGM notes index](egm-notes/README.md): all available local review notes preserved in full, including independent dissent, source evidence and older plans.
3. [Latest owner interview, version 15](egm-notes/Master-interview-v15.md), read from the latest rulings backward when history conflicts.
4. [Assembled November 26 EGM review](egm-notes/Amann_Assault_EGM_Review_2026-11-26.md), including stage reports and evidence appendices.
5. [Historical November 22 handoff](HANDOFF_2026-11-22_ARCHIVED.md), preserved unchanged; it is not the current implementation contract.

Source precedence: latest explicit owner decision; earlier unsuperseded owner decision; authoritative specification; verified implementation as evidence of present behavior; proposal/experiment. The retained notes contain superseded rules deliberately. A proposed test is not a passed test; a resolved design question is not implemented code.

The archive covers all 34 local review/interview/evidence records discovered for this update plus the separately retrieved latest interview (Library version 15). Hashes and byte counts are in [archive-manifest.json](egm-notes/archive-manifest.json). This is not a claim that every historically mentioned Claude document or unavailable agent conversation was recovered. See the preserved coverage and source-access records for missing material. No new independent EGM verdict was commissioned in this documentation update.

## What actually runs

| Area | Verified source/current checkpoint | Limitation |
|---|---|---|
| Windows launch | Root `START_CIRCULAR_DROP.bat`, Node 22, port 8080; `CIRCULAR_DROP=1` | Uses in-process bus, not distributed workers |
| Lobby | `prototypes/02-combat/circular-lobby.js` and `.html`; join, team, ready, frozen roster, SSE admission | In-memory; no completed-round reset/recovery |
| Player count | Roster-derived spawn positions, 1/3/4/8-client test cases | Current R15 seat capacity 2–8, four slots/team at default 8; not unlimited scaling |
| Circular combat | `sim.js` maps each admitted seat to one existing fighter at a ring position | No dropship/Rook mining/extraction loop implemented |
| Client | Existing `combat.html`; token admission and roster passed into snapshot setup | Must preserve renderer and controls while adding mode UI |
| Distributed route | `play-shard-conductor.js` and `play-shard-worker.js` propagate roster | Existing fixed pair; live NATS Circular Drop acceptance unverified |
| Persistence | Original separate `persistent-server.js`, inventory and integration modules | Not already connected to this multiplayer Circular Drop path |

Prior work recorded passing `node --test prototypes/02-combat/circular-drop.test.js` and `SEATS=2 node prototypes/02-combat/server.test.js`. These were not rerun for this documentation-only update. The first suite verifies admission and fighter spawning only. It cannot demonstrate unloading, mining, extraction, insurance, recovery or performance. Existing server tests assume two seats; their default-eight configuration mismatch is not fixed by describing them as universally passing. Browser/LAN hardware, live NATS, four-human GPU comparisons and Windows release acceptance remain pending.

## Current owner decisions and supersessions

### Game scope and round lifecycle

- One persistent shared planet is the long-term game; players can drop into existing battles. Circular Drop is a closed team-configurable test slice: participating players insert together, extract independently and cannot start the next drop until everyone has finished and readied up.
- Orbit is menu-based. Reuse and inspect the original orbital GUI before inventing another. Required loop: orbit/lobby → dropship insertion → physical unloading → original surface combat and mining → extraction → orbital settlement and next lobby.
- Preserve unrestricted sequential unloading and timed one-ship-per-60-seconds unloading, with the first ship immediately eligible. Test physical exits, not just changing passenger flags. Ships still aboard are lost if their dropship is destroyed; released ships remain independently simulated. Touchdown is immediately vulnerable.
- Rooks provide mining capability. The earlier “every ship can salvage” statement was corrected to Rooks for all or at least alternate ships in the test roster. Do not grant universal mining to every hull; choose a documented Rook-equipped test manifest.
- Control one ship at a time; switching is instant and unattended ships continue their last heading. Multi-ship command and AI control/shooting are deferred/module candidates. Keep existing designs and silhouettes.
- Dropship departure opens buying/selling/building menu access while others continue. Menu access does not settle unextracted cargo and is not personal departure or next-round readiness. A pilot may remain with other ships and arrange rescue. Personal extraction or abandonment ends return eligibility for that sortie. Abandonment self-destructs remaining ships; rescue is possible before abandonment. Self-destruct remains available.
- Unpowered ships crash and crystallize. Wrecks crystallize after crashing. Locations retain depleted/remaining crystals and world consequences persist when unattended.
- The separate on-planet mining/building carrier mode has no orbit and is parked. It is not Circular Drop or a replacement baseline. Its test assets cannot enter the live economy. Directional Front is a separate game according to the later owner clarification; the old handoff's claim that all names are identical is superseded. Radiant Warfront is associated with this project's earlier vision.

### Mining, cargo and orbital settlement

- Initial mining produces minerals. A weapon-cone-style beam removes crystal health, stronger at its center; depleted crystals despawn. A full cargo hold stops mining. Detailed beam models remain configurable.
- Owner-approved wreck conversion: 50% of destroyed material value forms the mineral pool, applied once. A 100-value destroyed part creates 50 mineral units; do not halve it again without a separately approved beam rule. Intact-part survival odds and natural-crystal tuning are not thereby settled. Do not count intact recovered items again as crystallized material.
- Cargo remains vulnerable in the carrying ship. Only successful extraction into orbit creates orbital holdings; launch, menu access and mining claims do not. Finite orbital storage can be expanded. Modes with no evacuation export no live assets.
- Contracts are checked first for allocation. Confirmed unencumbered cargo defaults to the extractor; a failed contract lookup is not proof that no contract exists. Separate physical custody, beneficiary and settlement recipient.
- Docking, transfer equipment and physical jettison/pickup are distinct transfer paths. Docking another player's ship requires request and acceptance. Ship-control permission is separate from commercial contracts and clan membership.

### Radiation, weather, window and transition

- Four radiation types. Matching core: 100% weapon effectiveness/energy efficiency; adjacent: 67%; opposite: 34%. Core type can change in orbit; one ship-wide type initially, future equipment variation reserved.
- Native radiation plus only the earliest artificial field covering the location applies. Next-oldest takes over immediately when the first leaves. No additive stacking. Protection and recharge are separate effects; field effects can affect enemies, recharge is allies-only under supply access rules.
- Beneficial half-penalty examples are 100/83.5/67%. Harmful halving of 34% is **17%**, owner accepted and must be visible. This does not approve the missing full native/core/emitter composition table. Terrain blocks projection; no vertical projection. Hull rotation is faster than emitter gimbals; exact rates delegated/configurable.
- Seams are dangerous; storm severity changes interactions/events, not the base efficiency percentages. Weather can create crystals. Live weather is visible before and during descent; no player forecast initially. Ship sensors/range/orientation and allied links govern contacts; future relays and multicrew remain modular extensions.
- The outer shell is impassable except through the enormous gateway opening formed by stations in a circle. The gateway itself cannot be attacked. Transition ships share the high-altitude plane. Atmospheric supply ships may travel sideways then descend/drop supplies; this is not permission to cross the shell elsewhere.
- Only ascent-capable ships can extract themselves; other ships must be carried. No normal descent abort. Ascent can be aborted under player control to return to the surface. Expensive low-altitude hops and delivered energy are part of the design.
- Initial window: 20 minutes available/20 unavailable, planet rotating beneath it; later population-based windows are configurable. Circular Drop also needs a window. Pause the whole planet and window clock for the approved authoritative/weather failure case; diagnostics/recovery continue. Normal descent needs a separate visual/design approval and must not reuse the rejected simplified presentation as final.

### Contracts, delivery and insurance

- Server-side, live contracts with versioned terms, visible milestones and simple explanations; advanced terms remain available. Color coding must also have text/icons. The existing contract-concepts preview is exploratory UI, not a working contract service.
- Latest procurement supersedes deposit-funded supplier shopping: requester buys/reserves actual available stock immediately, assigns a pilot, and grants pickup rights to those specific lots. Never general account access. Primary/secondary/tertiary substitutions, budget and capacity are explicit terms.
- Delivery method, quantity, area, deadlines and heavy-cargo restrictions belong to the contract. Valid airdrop completes at release within its agreed area. Recipient absence/death/missed catch and subsequent cheap-pod crystallization do not reverse fulfilled release-based delivery. Heavy cargo may require landing and unloading. Pilot must accept destination amendments.
- Single-load delivery fee is all-or-nothing for a genuine tracked delivery attempt, even if unsuccessful. Exact unsuccessful-attempt qualification, approach threshold, exclusions and fee-release timing remain open. Do not reintroduce single-load cargo-percentage fee proration.
- **Later thread clarification:** optional ship-loss insurance compensation increases with progress toward the delivery target. The 25%/75% examples illustrate a configurable progress-linked coverage type, not automatic cash payments on reaching milestones. Keep delivery fee, ship reimbursement, purchased-cargo risk and completion separate. Record a requester-set coverage cap accepted by the pilot. Distance/progress measurement, loss eligibility, anti-farming rules and funding need versioned policies and tests.
- Contractually guaranteed energy may override ordinary access/reserve controls for the accepted obligation, but cannot create nonexistent energy. Adjustable cumulative supply tiers use squad/faction/clan/allies. “Fleet” means clan in social policy; legacy personal-fleet wire names require mappings, not blind renames.

Sources: version-15 interview and its supersession sections, preserved review target, and owner messages following that interview in this conversation (progress-linked insurance, scalable workers, authorized Circular Drop implementation and missing-loop report). Later messages are recorded here as decisions, not attributed to older reviewers.

## Bus-first module and worker responsibilities

**Two combat workers is a regression fixture, not a permanent maximum.** Production must support independently scaling combat, cargo and other service workers. Historical “keep two” statements preserve that fixture; they must not prohibit the owner's later scaling requirement. Player count is independent of worker count.

| Module/role | Sole authoritative responsibility | Required boundary |
|---|---|---|
| Gateway/lobby | Session/seat admission and round readiness | Authenticated intent routed to current owner; no wallet or physics writes |
| Conductor/combat owners | Tick barriers, ownership assignment; motion/hits/docking/mining contact | Versioned outcomes, committed tick, owner generation; no duplicate live simulation |
| Cargo workers | Live hold capacity, lots/custody, reservations and transfers | One active owner per hold/load; reconcile grants from multiple crystal owners |
| Weather/world clock | Versioned fields and planet/window time | Common revision and coherent pause/resume |
| Contracts workers | Accepted terms, evidence progress, entitlement | Event-driven, partitionable by agreement; no synchronous call per combat frame |
| Inventory/settlement | Orbital custody, funds, purchases and durable receipts | One writer per ledger aggregate; idempotent commit and pending-transfer recovery |
| Client/renderer | Presentation and player input | Original GPU/Canvas behavior; never an economic authority |
| Diagnostics | Bus and owner visibility | Trace IDs, queue depth/age, per-hop historical timestamps, retries, failed commands, owner epochs and recovery backlog |

These are target boundaries, not claims that worker autoscaling/cargo authority has shipped. Independent modules may be co-located in a clearly labeled local test, but their APIs/ownership must support separate deployment. Scaling/migration requires fenced ownership, checkpoints and replay; merely starting more processes is not scaling safely. Keep a warm spare and worker health signals as recovery requirements.

For each bus contract document producer/consumer, schema version, authority/ordering key, acknowledgement boundary, durable record, operation/event ID, expiry, retry/backpressure and dead-letter behavior. Use disposable snapshots for presentation; critical accepted commands/economic events need durable retention. Core NATS publish does not provide that. Replay accepted history in owner order at its original logical boundary; don't fire stale input as a fresh command after restart.

## EGM findings carried forward

| Finding group | Current disposition |
|---|---|
| R1; critic 1; GS-01/02/04/05 | Open engineering gates: playable RAM/core-NATS path lacks demonstrated durable acceptance, replacement fencing and recovery. Separate SQLite sortie persistence does not solve that path. |
| R2; critic 2; GS-03; GAME-02 | Open: serialize live hold reservations across distinct crystal grants and reconcile stock/cargo/ledger commits. Deduplication alone cannot prevent two different grants overfilling one hold. |
| R3; C1; GAME-04 | 50% mineral basis resolved by later owner decision; implementation conservation, mounted-part provenance and intact-part scope remain unverified. Historical component-consumption tests must be revised. |
| R4; C4; critic 3 | Procurement and full-fee principle resolved; unsuccessful-attempt predicate/timing remain open. Later progress-linked insurance is a distinct policy, not a reviewer-approved implementation. |
| R5; C2; GAME-01/03/05/07 | Full playable slice, physical release, independent ship/player lifecycle, window/pause and UI continuity remain undelivered. Normal descent remains separate approval. |
| R6; C5 | Open: operation-specific outages for cached guarantees, pickup, amendments and settlement. Settlement-only outage can delay payout while unrelated battle continues; authoritative/weather outage has planet pause policy. |
| R7; C3 | 16 versus 17 closed at 17; full field-composition table still open. |
| R8; GS-06; GAME-06 | No fresh matched four-human/two-worker GPU baseline. Source identity caveat remains. HTTP tests cannot close performance findings. |
| R9; Z7 | Clan/personal roster terminology corrected here; interface mapping still required for adoption. |
| C6; critic 5 | Model menu access, dropship departure, personal departure, settlement and readiness separately. Do not reopen settled rules as a blanket questionnaire. |
| S1/S2/S3; readiness | Advance independent bus/baseline work without waiting for unrelated policy; preserve Canvas behavior; archive evidence before claiming completeness. Documentation readiness never certified gameplay. |

Read original GAME-01–07, GS-01–06, Z/C/critic/stage reports in the index; they are retained verbatim including their historical verdicts. This table does not silently mark their proposed tests passed. Later owner authorization permits implementation, but does not waive evidence gates or certify candidates.

## Next implementation and acceptance sequence

1. Pin the existing launch paths, command/renderer fixtures and bus contracts. Inspect existing orbit UI and inventory APIs. Preserve R15 defaults and an isolated reference. Add mode work incrementally behind explicit admission/configuration.
2. Implement round/lobby lifecycle and dropship manifests with stable ship IDs. Validate 1/3/4/8 pilots, teams, common insertion, three physical unloads in both schedules, vulnerability and carrier destruction on a release boundary. Define the simulation-time ordering and pause semantics in code/contracts.
3. Add Rook mineral mining and the cargo authority seam. Test contested final stock, full holds, two stock owners targeting one near-full hold, damage while mining, destruction and replay. Enforce mineral conservation and the single 50% conversion rule.
4. Integrate extraction with the existing orbital UI and ledger. Keep extraction event/pending settlement durable; retry yields one receipt. Test one ship extracted while another remains controlled; abandonment; no personal return; no unextracted spending; menu activity while others play; all-finished/all-ready next round. Use isolated test inventory, never silently export test assets to live holdings.
5. Include the approved minimum radiation/window and pause behavior; show effective percentages. Defer undefined contract templates rather than accepting obligations the test cannot honor. Full supply/insurance system need not block the core slice; default allocation must still be explicit and safe.
6. Prove distributed execution and failure boundaries: ownership fences, lost acknowledgements, worker death, pending cargo transfer, pending extraction settlement, checkpoint/schema compatibility and replay. Preserve two-worker comparisons while designing additional-worker handoff tests. Do not label local-only code distributed-ready without these checks.
7. Run matched solo-AI and four-human scenarios with original rendering/settings, visible overlays, frame/input/tick/barrier distributions and bus bytes/backlog. Agree performance thresholds before claiming parity. Package the complete Windows tree with its launcher, revision and honest limitations; publish the approved feature branch, not a replacement default branch.

Rollback: disable new mode admission, drain or pause affected work consistently, finish/reconcile accepted transfers and preserve receipts. Restore only a compatible binary/schema/checkpoint/input cursor/receipt watermark. A code revert must never erase committed player transactions. Keep active contract rules version-pinned. Baseline import and Playtest01 commits are code comparison points, not universal database rollback images.

Next step: implement physical docking/extraction and durable orbital-arrival settlement, including overflow retained aboard. Deployment and mineral mining are implemented in the test; the complete loop is not. Do not present Playtest01 as that completed loop again.
