> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Amann Assault — EGM re-review

November 26, 2026. Documentation and source inspection only. No game source changed; no services, runtime tests or performance sessions run.

**Verdict: continue architecture/specification work; do not adopt or merge candidate code yet.** The intended game remains cohesive, but the active implementation plan trails the owner's decisions. Bus durability, recovery ownership and persistent settlement are not yet one verified playable system. The existing R15 rendering and two-worker simulation remain the preservation baseline, not Task012.

## What this review establishes

This is a focused re-review of the current decision record and earlier integration plan, reconciled with newly opened release archives. It preserves the November 25 review rather than replacing its history. It does not claim to have freshly reviewed every Claude export, Task001–011 or R10–R14 archive. Their older coverage records remain historical evidence. A filename or historical reviewer claim is not fresh access verification.

Five sequential independent review stages were used: zoom-out, target-only comprehension, critique, second zoom-out and readiness. A separate source scout inspected narrowly scoped architecture seams. The EGM review instructions were available; linked specialist persona/integration resources were not resolvable. Fresh general-purpose reviewers therefore received explicit stage roles. Stage reports and inspected-source evidence are appended, with disagreements retained and reconciled below.

## Source access and reliability

| Source | Fresh access | Reliability and limits |
|---|---|---|
| Current Master-interview, Integration-plan, Owner-review | Downloaded and read | Owner interview is a decision/history record; proposed architecture remains a proposal. Plan contains superseded requirements. |
| November 25 EGM package | Downloaded, extracted; relevant reports read | Prior findings and coverage are retained, not automatically reverified. |
| Amann_Assault_R15_Original_Source.zip | Downloaded, hashed, extracted, selected code read | Byte-identical to integrated archive. Filename alone does not establish separate pre-integration provenance. |
| Amann_Assault_R15_Integrated_Modular_Sortie_2026-11-24.zip | Downloaded, hashed, extracted | Embedded R15 manifest identifies R14 base and November 24 integrated preview. All 29 listed changed-file hashes match; this is not a full historical provenance audit. |
| Amann-Assault-R15-Source-Task-012.zip | Downloaded, hashed, extracted, selected code read | Distinct experimental source with useful candidate recovery and persistence seams. Not replacement baseline. |
| Other Claude/Radiant Warfront/Directional Front/R10–R14/Task001–011 material | Prior crosswalk and manifest available | Full underlying corpus not reopened this pass; missing descriptions/digest-only records remain unresolved until actual bytes are inspected. |
| Four-player GPU/two-worker performance and solo-AI defaults | Owner report and historical documents | No new reproducible runtime baseline or performance certification this pass. |

Archive hashes, document hashes and filenames appear in the appendix. Source-code references below use archive-relative paths, as identified in the source-evidence appendix. These establish what the inspected code contains, not that its runtime behavior has passed acceptance tests.

## Consolidated findings

| ID | Priority | Finding and evidence | Disposition |
|---|---|---|---|
| R1 | Blocker for recovery adoption | Playable R15 uses RAM commands/core NATS and lacks replacement fencing in the inspected conductor. Separate local sortie durability cannot be attributed to that path. Source evidence 1–5. | Specify durable acceptance, owner epochs, checkpoints and replay at the existing conductor boundary; preserve two active simulation workers. |
| R2 | Blocker for persistence integration | Crystal stock, live cargo capacity and persistent inventory lack a single defined cross-owner commit boundary. Target lines 57–63, 424; Z3. | Name live cargo authority; serialize or reserve capacity and define durable transfer reconciliation. Operation IDs alone cannot stop two distinct grants overfilling a hold. |
| R3 | High | Active salvage tests still consume components for 50% credit, while current mining yields minerals from crystal health. Target 26, 67, 372, 407, 424; Z2/C1. | Retire obsolete operative tests. Decide the remaining conversion/efficiency formula and intact-part scope; do not silently apply two 50% factors. |
| R4 | High | Supply procurement and fee examples contradict latest owner decisions. Target 283, 287 versus 315, 344; Z5/C4. | Requester purchases/reserves; pilot receives scoped pickup authority. Single-load fee is all-or-nothing for a genuine tracked attempt. Exact qualifying attempt and payout timing remain open. |
| R5 | High | Slice plan defers interfaces needed by later Circular Drop decisions on radiation/window/global pause. Target 165, 193, 195 versus 415; Z1/C2. | Publish minimum slice behavior and tests. Do not use this correction to implement every future weather/altitude feature. |
| R6 | High | Contracts outage policy covers delayed settlement but not live energy guarantees, pickup grants or amendments. Target 297, 315, 338; Z4/C5. | Define a per-operation failure matrix and versioned grants. Contracts must not become a synchronous combat-tick dependency. |
| R7 | High | Artificial-field composition still lacks a complete approved numeric table, including harmful 16% versus arithmetic 17%. Target 114, 132, 188, 203; C3. | Keep oldest-field/native-type rules; request only unresolved effect values and rounding, not already-approved behavior. |
| R8 | High | No fresh solo-AI and four-human GPU/two-worker baselines; original-labelled ZIP duplicates integrated release. Source access table, Z6. | Pin launchers/settings/hashes for each baseline; retain provenance qualification and measure before candidate adoption. |
| R9 | Medium | Fleet now means clan, while historical wire vocabulary may mean personal ship roster. Target 254, 271, 404–405; Z7. | Distinguish clan, personal roster, pilot principal and mission permissions in documentation; map existing interfaces rather than blindly rename them. |

## Proposed architecture: bus and modularity first

These are engineering recommendations for review, not claims of current integration or additional owner-approved gameplay.

| Boundary | Sole authority | Inputs / outputs | Recovery constraint |
|---|---|---|---|
| Gateway/admission | Authenticated admission and command validation | Player intent → authenticated, versioned command | An acceptance acknowledgement must have an explicit durability meaning; reject stale actor/ship authority. |
| Existing conductor and two simulation workers | Physical state, movement, damage, docking, mining contact, delivery location | Ordered commands/weather versions → physical outcomes/checkpoints | Preserve current phase ownership; use epochs to fence replacements and deterministic recovery. A warm spare is passive until ownership transfer, not a third active simulation authority. |
| Weather/world clock | Radiation state and authoritative planet time | Weather updates/pause controls → versioned environment/time | Owner requires planet-wide pause on relevant weather failure; pause simulation/window clocks together and resume from a consistent boundary. |
| Contracts | Versioned agreements, grants and entitlement decisions | Accepted terms + server-certified evidence → grants/settlement instruction | Persist agreement/evidence progress; evaluate events outside the combat loop. No contract module may mutate ship position or independently credit wallets. |
| Inventory/settlement | Persistent item custody, reservations, wallets and committed receipts | Reservation/transfer/extraction operations → durable receipts | One ledger writer per affected aggregate; idempotent operations, atomic local commits and explicit reconciliation across owners. |
| Rendering/UI | Presentation and player intent only | State/sensor views → display; commands → gateway | Preserve the existing rendering configuration and silhouettes, including the GPU path and required Canvas fallback/fleet behavior. No parallel authoritative simulation in the UI. |
| Operations/diagnostics | Observation; explicitly authorized lifecycle controls | Correlated traces/health → status and restart requests | Show queue depth, oldest age, per-hop timestamps, retries, rejects, owner epoch and replay backlog; observers must not become hidden writers. |

A logical Contracts service does **not** require a dedicated simulation worker. Start with a separately testable module and explicit API; deployment into an independent process is a measured isolation decision. Keep two active combat workers. Scale event consumers by ownership key while preserving ordering and one entitlement/ledger writer. Never run competing replacement conductors against the same world without fencing.

The bus must distinguish durable commands and economic outcomes from disposable rendering updates. Define for each subject: producer, consumer, schema version, authority key, ordering key, acknowledgement point, deduplication key, expiry, retry/backpressure and dead-letter handling. Oldest-first recovery applies within each authoritative ordering scope. Reconstruct accepted history against its original logical tick, pinned policy and recorded authority; do not discard an accepted historical action merely because recovery wall time advanced. After reconstruction, validate pending new execution against cancellation, expiry and current ownership, recording each rejection. Never present an old command as new authority. Preserve accepted economic obligations durably. Whether the durable record is a stream or a database/outbox is an implementation choice requiring compatibility evidence; core NATS publish alone is not sufficient.

Live cargo and orbital inventory need a precise custody handoff. Successful gateway extraction authorizes settlement; returning to a menu or starting ascent does not. Persist the physical extraction outcome and its pending transfer together, then deliver it idempotently. A contract chooses entitlement; it does not make unextracted cargo safe.

## Codex-to-R15 disposition

| Candidate | Current disposition | Required adoption gate |
|---|---|---|
| Original playable conductor, workers and GPU path | Keep baseline | Solo-AI and four-human reference captures; preserve command and rendering behavior. |
| Original inventory operation receipts/checkpoints | Reuse semantics; assess adapter | Prove compatible custody, schema and transaction boundaries for shared battle. |
| Original rescue board | Keep only as historical/UI prototype | It is an in-memory board, not durable escrow or authenticated contract authority. |
| Task012 shared-world ordered inputs/writer epochs | Adapt candidate | Full original command parity, checkpoint compatibility, stale-writer rejection and two-worker integration tests. |
| Task012 MassDrift journal/recovery | Reference/adapt narrowly | Its harness limitations must remain explicit; do not swap in benchmark code as playable conductor. |
| Task012 ledger/outbox/private-versus-shared guards | Adapt candidate | Migration, replay and no-double-writer tests; preserve authority separation. |
| Standalone persistent game or wholesale Task012 replacement | Reject as integration approach | Conflicts with the R15 preservation directive. |

Any adopted public module/API must use verified R15 conventions through a documented old→new mapping. Names and schemas should be finalized after tracing consumers; this review makes no source renames.

## Ranked integration sequence and acceptance gates

All implementation below is proposed future work. No gate is marked passed merely because a test file exists.

| Order | Deliverable | Acceptance evidence | Rollback point |
|---|---|---|---|
| 0 | One current decision projection and source-qualified baseline | Superseded rules removed from active tests; original-labelled/integrated provenance noted; unresolved policy separated from engineering decisions | Preserve all prior documents; version the new projection. |
| 1 | Reproducible baseline and bus/interface map | Solo-AI original defaults and four humans/two workers; frame times, input delay, tick timings, motion/ship counts; pinned hardware/settings/hash | Unmodified reference release and captured fixtures. |
| 2 | Durable command/recovery contract | Kill at acceptance/apply/checkpoint boundaries; recover ordered valid commands once; reject stale worker replies; bounded backlog; no extra active sim owner | Disable new admission, quiesce/drain, restore compatible checkpoint and reference path. Never silently discard accepted obligations. |
| 3 | Cargo/crystal/ledger authority bridge | Two miners/owners compete for one nearly full hold; no duplication/overfill; crash after extraction before receipt; repeat settlement | Freeze new grants, reconcile pending transfers, restore compatible data snapshot or use explicit compensating receipts. A code flag alone cannot undo economics. |
| 4 | Contract lifecycle and configurable attempt policy | Requester stock reserved once; scoped pickup; genuine-attempt cases; failed delivery separated from capped ship coverage; duplicate evidence yields one fee; admit only obligation types with defined outage behavior | Stop new contracts, honor/reconcile accepted grants, retain ledger history. |
| 5 | Circular Drop with required minimum radiation/window/pause | Team lobby, simultaneous insertion, both unloading options, vulnerability, current mining, individual extraction; window closure and pause during ascent; no test-asset export exploit | Mode admission off; drain/settle existing sessions under pinned rules. |
| 6 | Candidate-on versus baseline certification | Repeat same solo/four-human fixtures; GPU and input behavior preserved; explicit agreed performance budgets and fault drills | Revert adapters/config only after state-schema compatibility and outstanding obligations are resolved. |

Do not infer a numeric performance budget from a historical mixed benchmark. Record distributions and tail latency under the same scenario and agree acceptance thresholds before implementation is certified.

## Decisions that still need the owner

Most contradictions are already resolved by your newer decisions and need editing, not another interview. The remaining policy questions are:

1. **Attempt entitlement:** what objectively qualifies an unsuccessful one-load attempt, especially retreat, cancellation, deliberate loss or repeated retries? When is the full fee released? The full-fee/all-or-nothing rule itself is already confirmed.
2. **Mineral accounting:** how the historical 50% wreck-material conversion relates to crystal stock/beam yield, and whether intact-component recovery belongs in the initial slice. Apply each chosen factor exactly once.
3. **Artificial fields:** the complete positive/negative effect table and rounding, including your 16% choice versus a literal half of 34%.

Lifecycle vocabulary can be clarified without reopening your decisions: dropship departure, personal extraction/abandonment, market access and next-drop readiness are separate states. Prepare explicit examples before asking any additional question. Engineering should propose deployment, transaction and failure protocols rather than ask you to design database machinery. Full supply insurance, multi-load contracts and active energy guarantees need not block a smaller slice if their admission is explicitly deferred; the slice must never accept an obligation it cannot honor.

Recommended next step: advance the authorized bus/interface specification and baseline preparation now. Resolve the three policy groups against concrete examples in parallel; each blocks only its dependent gameplay acceptance gate. Present the resulting concrete contracts and test fixtures for owner review before game-code integration.
