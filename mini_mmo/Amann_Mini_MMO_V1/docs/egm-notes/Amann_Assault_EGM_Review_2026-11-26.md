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



## Reviewer reconciliation and completion

All five stages are now complete. Stage 8 S1 and stage 9's staging condition are resolved by allowing independent bus/interface work and baseline preparation alongside policy decisions. Stage 8 S2 is resolved by explicitly preserving Canvas fleet/fallback behavior. Stage 8 S3 and stage 9's assembly condition are resolved by the appendices below.

Stage 6 C1/C2/C6 are deliberately narrowed by stage 7: initial mineral mining, Circular Drop priority, market access versus departure/readiness and architectural delegation are already settled. They do not justify restarting the interview. Remaining numeric/policy gaps are isolated in the three owner-decision groups. Z1/Z2/Z6 become R5/R3/R8, Z3 becomes R2, Z4 becomes R6, Z5 becomes R4, and Z7 becomes R9; C3 becomes R7 and C4 becomes R4. Stage 7's structural critique strengthens R1/R2/R6. No runtime gate is claimed passed.

The primary reviewer also directly inspected conductor command admission/phase handling, worker command ownership, local inventory transaction receipts, Task012 writer epoch/input/commit guards, and embedded release metadata. This supports the architectural distinctions; it does not substitute for runtime verification.



## Appendix A — source links and access manifest

- [Current owner interview](https://chatgpt.com/library?file_id=libfile_53a67c73554c8191b4d10eea00db374e&account_id=personal)
- [Current integration plan](https://chatgpt.com/library?file_id=libfile_3139dd06707881919507d4f7f754d8fa&account_id=personal)
- [Current owner review](https://chatgpt.com/library?file_id=libfile_3da22cbab718819183b23a6daa683826&account_id=personal)
- [November 25 review package](https://chatgpt.com/library?file_id=libfile_9669ffa2d18c81918ab492fbd6cbbcc2&account_id=personal)
- [Original-labelled R15 archive](https://chatgpt.com/library?file_id=libfile_3aca68358c3081919b1492aa282fa931&account_id=personal)
- [Integrated R15 archive](https://chatgpt.com/library?file_id=libfile_54b5c404c0c08191b15530843069f934&account_id=personal)
- [Task012 archive](https://chatgpt.com/library?file_id=libfile_0478a8fa4d1881918e364b33f779bdc3&account_id=personal)

### Release identity

```json
[
  {
    "name": "Amann-Assault-R15-Source-Task-012.zip",
    "sha256": "f0178d103649ea750c75792027570677f8acfddbccf66d277a432fffd9fcf489",
    "bytes": 7296107,
    "members": 284,
    "root": "review/code/task012"
  },
  {
    "name": "Amann_Assault_R15_Integrated_Modular_Sortie_2026-11-24.zip",
    "sha256": "696a3af9a1ce338c19c41bbabaa02ac3253a2595a0c4c0aed97a80a0e4759d77",
    "bytes": 7010479,
    "members": 195,
    "root": "review/code/integrated"
  },
  {
    "name": "Amann_Assault_R15_Original_Source.zip",
    "sha256": "696a3af9a1ce338c19c41bbabaa02ac3253a2595a0c4c0aed97a80a0e4759d77",
    "bytes": 7010479,
    "members": 195,
    "root": "review/code/original"
  }
]
```

### Document identity

These are hashes of locally inspected review inputs; dates/versions not independently established are not inferred from filenames. The numbered target snapshot below fixes the exact review text even if a live document later changes.

```json
[
  {
    "path": "current/Integration-plan.md",
    "bytes": 17541,
    "sha256": "8eb325c327a6cc8296ccc28ec82afe3964471b4074436dc11b0295e8eaf771f3"
  },
  {
    "path": "current/Master-interview.md",
    "bytes": 56857,
    "sha256": "d9d284b26253546778a3864b060fb7a3ded74f3f552c5c4921c02e284f10a8d5"
  },
  {
    "path": "current/Owner-review.md",
    "bytes": 13289,
    "sha256": "2394dae2c61270bddcf3ae1e2cbc5e36aad90507bb25a9192c0e8cdce513a919"
  },
  {
    "path": "prior/Architecture-bible.md",
    "bytes": 18861,
    "sha256": "c0f8e7c1dc393f96395bc580fc2d24b0efe1207beeb856119365c85d04d70eb6"
  },
  {
    "path": "prior/Baseline.md",
    "bytes": 10608,
    "sha256": "9428007878f80060be633d9baaf2c0ba3a2b242ec2a8fcd6a806c9fd2dd461d9"
  },
  {
    "path": "prior/Claude-export-crosswalk.csv",
    "bytes": 88854,
    "sha256": "042a1ad30c62b07d636a914433b8cbece02079473c70c326908fd150a6519081"
  },
  {
    "path": "prior/Compatibility.md",
    "bytes": 18677,
    "sha256": "b3364e13992ad48efe338d72582ded25aae63abde037e9022ba3ac039fe23881"
  },
  {
    "path": "prior/Coverage.md",
    "bytes": 1294,
    "sha256": "ded1224a158e7ead21b625504bbf1b20f822173de3d56f8d76c6ee230bb0b1e8"
  },
  {
    "path": "prior/Decision-registry.md",
    "bytes": 20768,
    "sha256": "5b40319e032db2f50e4dc51a191dd51d42539c7af44c1c761c93f4c2769c47c1"
  },
  {
    "path": "prior/Disposition-check.md",
    "bytes": 1261,
    "sha256": "edcf90e029dbe61c1efbf36bca29c22ad2eef8e0e4cc6d300400d64db1964e6e"
  },
  {
    "path": "prior/Future-feature-registry.md",
    "bytes": 9922,
    "sha256": "95ed7180e806a9a440385688e9f63969f3ef1a81e0fdd1134ce4cd6f22b845ff"
  },
  {
    "path": "prior/Game-bible.md",
    "bytes": 15379,
    "sha256": "ff7f1aede4074e2dd7e84995aa491ee24da94a97dd5877998acbf610d0e95dc6"
  },
  {
    "path": "prior/Goldfish-game.md",
    "bytes": 5938,
    "sha256": "bcbeb9a44a5a711ebbf499506a30920762cdf4b12531fe2a4896a69f6f693dbe"
  },
  {
    "path": "prior/Goldfish-state.md",
    "bytes": 4571,
    "sha256": "a8f313a9de8a4c2294bd9a0c48885dc97fde5492e16b416cbff4057482958e06"
  },
  {
    "path": "prior/Integration-plan.md",
    "bytes": 17618,
    "sha256": "542c9fe63fe9f07dbd7fefc74a9f0135ac0c4447b063e68b772bdc833891b854"
  },
  {
    "path": "prior/Master-interview.md",
    "bytes": 15306,
    "sha256": "eacb72c40cae2ea86c5691a542aec6ec53394e4a82f549cf8453e08fb9fe771c"
  },
  {
    "path": "prior/Owner-review.md",
    "bytes": 13359,
    "sha256": "ee90e97bb11b1fcff36aa2ce9470bb9ff9d79a3cac1fe9b616bb584c87ddae6e"
  },
  {
    "path": "prior/R15-interface-map.md",
    "bytes": 16668,
    "sha256": "fdb0e8b3ea22ee971d476a7be08e49c7c9135d353a35230a3f70416920197203"
  },
  {
    "path": "prior/Review-plan.md",
    "bytes": 1742,
    "sha256": "280e06515f0cd533d697e8ddf886bb5bcd3355c9232ef34764e9fa0ed4750dce"
  },
  {
    "path": "prior/Source-access-manifest.csv",
    "bytes": 83876,
    "sha256": "6b4e73493ef89c89eb03bfa428ee4ca6d3581ea3bd22481a2a7313d2a1204467"
  }
]
```

### Embedded changed-file manifest verification

```json
[
  {
    "path": "review/code/original/Classwork/CHANGELOG.md",
    "result": "match"
  },
  {
    "path": "review/code/original/Classwork/DECISIONS.md",
    "result": "match"
  },
  {
    "path": "review/code/original/Classwork/R15_README_FIRST.md",
    "result": "match"
  },
  {
    "path": "review/code/original/Classwork/RUN_R15_TESTS.bat",
    "result": "match"
  },
  {
    "path": "review/code/original/Classwork/START_R15_INTEGRATED.bat",
    "result": "match"
  },
  {
    "path": "review/code/original/Classwork/docs/MASTER_GAME_BIBLE_R13.md",
    "result": "match"
  },
  {
    "path": "review/code/original/Classwork/docs/R15_INTEGRATED_SORTIE.md",
    "result": "match"
  },
  {
    "path": "review/code/original/Classwork/docs/R15_RELEASE_NOTES.md",
    "result": "match"
  },
  {
    "path": "review/code/original/Classwork/docs/R15_ROADMAP_EXECUTION.md",
    "result": "match"
  },
  {
    "path": "review/code/original/Classwork/ops/catalog.js",
    "result": "match"
  },
  {
    "path": "review/code/original/Classwork/ops/ops.test.js",
    "result": "match"
  },
  {
    "path": "review/code/original/Classwork/ops/supervisor.js",
    "result": "match"
  },
  {
    "path": "review/code/original/Classwork/package.json",
    "result": "match"
  },
  {
    "path": "review/code/original/Classwork/prototypes/02-combat/battle-view.js",
    "result": "match"
  },
  {
    "path": "review/code/original/Classwork/prototypes/02-combat/map-drop-view.js",
    "result": "match"
  },
  {
    "path": "review/code/original/Classwork/prototypes/02-combat/persistent-server.js",
    "result": "match"
  },
  {
    "path": "review/code/original/Classwork/prototypes/02-combat/persistent-ui.js",
    "result": "match"
  },
  {
    "path": "review/code/original/Classwork/prototypes/02-combat/persistent.html",
    "result": "match"
  },
  {
    "path": "review/code/original/Classwork/prototypes/02-combat/r15-http-integration.test.js",
    "result": "match"
  },
  {
    "path": "review/code/original/Classwork/prototypes/02-combat/sim.js",
    "result": "match"
  },
  {
    "path": "review/code/original/Classwork/prototypes/shared/integration/battle-weather.js",
    "result": "match"
  },
  {
    "path": "review/code/original/Classwork/prototypes/shared/integration/combat-checkpoint.js",
    "result": "match"
  },
  {
    "path": "review/code/original/Classwork/prototypes/shared/integration/combat-service.js",
    "result": "match"
  },
  {
    "path": "review/code/original/Classwork/prototypes/shared/integration/modules.js",
    "result": "match"
  },
  {
    "path": "review/code/original/Classwork/prototypes/shared/integration/r15-integration.test.js",
    "result": "match"
  },
  {
    "path": "review/code/original/Classwork/prototypes/shared/integration/salvage-bridge.js",
    "result": "match"
  },
  {
    "path": "review/code/original/Classwork/prototypes/shared/integration/wreck-locations.js",
    "result": "match"
  },
  {
    "path": "review/code/original/Classwork/prototypes/shared/inventory/mission.js",
    "result": "match"
  },
  {
    "path": "review/code/original/Classwork/tools/run-r15-tests.js",
    "result": "match"
  }
]
```



## Appendix B — focused inspected-source evidence


# Focused source evidence

Read-only inspection; no services or tests run. References are relative to `review/code/`; `original/` is the R15/Integrated source baseline and `task012/` is comparison evidence, not an approved replacement. Findings establish implementation presence, not runtime reliability or performance.

1. **Distinct launch paths, not one integrated distributed authority.** `original/Classwork/START_R15_INTEGRATED.bat:11` selects its SQLite database and `:23` launches `persistent-server.js`. `original/Classwork/start-two-workers-experimental.bat:13` launches `play-shards`, with separate gateway/weather on `:14` and `:15`. `original/Classwork/prototypes/02-combat/gateway.js:10` starts the HTTP gateway over NATS. The persistent host instead constructs InventoryStore, PersistentMissions and CombatService together at `original/Classwork/prototypes/02-combat/persistent-server.js:10`, and advances missions and combat locally at `:70`. No connection between these launch paths is implemented in those entrypoints.

2. **Two-worker ownership/barriers exist, with bounded prototype behavior.** `original/Classwork/prototypes/02-combat/play-shard-conductor.js:113` sends APPLY frames partitioned by `unit.id % 2`; `:119` waits before CALCULATE; `:128` merges owners and checks contiguous IDs; `:139` publishes a full state. `original/Classwork/prototypes/02-combat/play-shard-worker.js:20` enables shard ownership and `:38` filters unit commands. Tick/barrier ownership is real source behavior, but does not establish durable ownership transfer.

3. **Original playable accepted commands are volatile; core NATS is not a durable log.** `original/Classwork/prototypes/02-combat/play-shard-conductor.js:58` creates an in-memory queue, `:64` accepts seated commands, and `:110` drains the queue before sending APPLY. `original/Classwork/prototypes/shared/bus-nats.js:32`, `:53`, `:56`, and `:67` use core connect/publish/subscribe/request. No JetStream stream, durable consumer, persistence acknowledgement or accepted-command journal appears in this path. Task012's bus adds queue-group subscriptions and flush at `task012/Classwork/prototypes/shared/bus-nats.js:55` and `:71`; those additions do not themselves provide durability.

4. **Original playable replacement fencing/recovery is absent in the inspected protocol.** `original/Classwork/prototypes/02-combat/play-shard-conductor.js:13` creates a process/time subject base; phase responses at `:80` identify shard/tick only; worker exits at `:91` add faults, and `:87` throws on timeout/fault. Worker handlers at `original/Classwork/prototypes/02-combat/play-shard-worker.js:26` and `:45` have phase checks but no incarnation token or recovery checkpoint. A process-specific subject isolates runs, but is not replacement fencing. The Task012 `play-shard-conductor.js` is byte-identical to this original file.

5. **Durability exists in the separate local sortie path.** `original/Classwork/prototypes/shared/inventory/store.js:19` configures WAL/FULL; `:61` fingerprints operations, reuses committed results for duplicate IDs, rejects mismatched reuse, and transactionally writes operations/events before COMMIT at `:74`. `original/Classwork/prototypes/shared/integration/combat-service.js:40` wraps combat commands in that transaction, persists a checkpoint at `:44`, and returns accepted at `:45`. Checkpoint packing captures enumerable simulation properties at `original/Classwork/prototypes/shared/integration/combat-checkpoint.js:9`, plus unit/RNG/projectile state. This is local persisted state/idempotency, not proof of durable command replay in the two-worker conductor.

6. **Original inventory and rescue contracts have materially different authority.** Inventory item/container ownership is enforced by composite foreign key at `original/Classwork/prototypes/shared/inventory/store.js:35`, revisions at `:121`, and deployment reservations at `:53`. Rescue service constructs a separate board at `original/Classwork/prototypes/02-combat/rescue-service.js:8`; that board is an in-memory Map at `original/Classwork/prototypes/shared/mission/rescue-board.js:5`, and accepts requester/rescuer strings at `:10`–`:14`. It is not backed by inventory escrow, authenticated account ownership or durable contracts in this path.

7. **GPU route is browser presentation, with fallback and a fleet limitation.** Original server serves GPU assets at `original/Classwork/prototypes/02-combat/server.js:38`; the combat page loads them at `original/Classwork/prototypes/02-combat/combat.html:445` and `:447`, constructs renderers at `:1209`–`:1219`, and gates GPU-only mode at `:1224`–`:1230`. `original/Classwork/prototypes/02-combat/world-gpu.js:1` describes presentation-only overlays, with WebGL2 initialization at `:9`. Fleet mode requires Canvas world graphics at `combat.html:1230`. This does not move server simulation authority onto the GPU.

8. **Task012 MassDrift improvements must stay scoped to its experimental harness.** `task012/Classwork/prototypes/02-combat/massdrift-worker.js:44` restores a checkpoint and replays a newer APPLY journal; `:63` flushes the temporary file before rename; `:99` journals before acknowledgement. Instance/token checks occur at `:83` and `:105`. Its conductor validates tokens at `task012/Classwork/prototypes/02-combat/massdrift-conductor.js:43`, replaces only an initial failed instance at `:76`, and retries missing phases at `:96`. The same conductor explicitly limits support to scripted order/dodge and says not playable-gateway integrated/no JetStream recovery at `:184`–`:186`. This is meaningful recovery work, but is not a blanket replacement for the original playable protocol.

9. **Task012 also contains a separate, more relevant durable shared-world input/epoch interface.** `task012/Classwork/services/shared-world.js:66` defines ordered persisted inputs; `:344` enqueues only order/dodge, validates seat ownership, deduplicates input IDs, and commits input with its future tick. `:334` claims a writer epoch by compare-and-update. `:482` reconstructs the next tick from the checkpoint and ordered inputs. `:435` rejects stale epoch/tick/input/checkpoint/weather bases before committing remote or unlocked results. These are concrete seams for a future integration proposal; existence does not establish successful import, compatibility, scale or full command parity with original R15.

10. **Task012 integration is not a drop-in file swap, and retains explicit private/shared authority separation.** `task012/Classwork/prototypes/02-combat/persistent-server.js:6`–`:18` imports inventory/sortie/identity/outbox/shared-world/weather/world-clock services absent from the original entrypoint. Its expanded constructor at `:39` requires authenticated preview for shared-world/WebSocket at `:41`, and shared encounters for a combat executor at `:42`; shared authority is created at `:59`. `task012/Classwork/prototypes/shared/integration/combat-service.js:16` rejects private combat when the fighter belongs to a shared encounter. Task012 ledger provenance also requires item/wallet mutations to carry a ledger operation at `task012/Classwork/services/ledger-outbox.js:49`–`:54`. Preserve these boundaries in any compatibility plan; source comparison alone cannot certify database migration or cross-release checkpoint compatibility.

Recommended next step: use these scoped facts to separate confirmed original capabilities from Task012 candidate interfaces, then specify replay, fencing, command parity and persistence compatibility gates before any integration work.



## Appendix C — stage 5: zoom-out


# Stage 5 — fresh zoom-out review

Role: independent general-purpose zoom-out reviewer focused on cohesive R15 integration, bus boundaries, modularity and scope drift. The linked specialist persona and Codex integration resources were unavailable; this is an explicit-role fallback, not a claim to have followed those inaccessible resources.

Disposition: revise the current implementation projection before adopting code. The history is useful and explicitly announces precedence, but its ranked integration plan still describes materially different gameplay. The strongest existing architectural choices are one physical writer per entity, separate ledger authority, versioned agreements, bounded event-driven attempt processing, and isolation of the local sortie from the shared battle. Preserve these.

Evidence: read Target.md in full and all eight context documents named in Review-scope.md. Verified here means checked against those document bytes, not implementation. Prior coverage counts, source reads, historical benchmarks and suite claims remain historical reports. During this review the parent supplied Release-access.json; I read that file, which records identical SHA-256 `696a3af9a1ce338c19c41bbabaa02ac3253a2595a0c4c0aed97a80a0e4759d77` for original and integrated archives, 195 members each, and a distinct Task012 archive. That new archive-identity evidence removes the blanket claim that no original bytes are accessible; I did not independently hash or trace that code, and no runtime claim follows. This report makes no source changes and runs no game tests.

## Findings

### Z1 — High: the slice's integration scope excludes required weather and window behavior

Evidence: `review/Target.md:415` reserves weather and altitude layers for future interfaces only. But `review/Target.md:165` includes an orbital window in Circular Drop, `review/Target.md:193` requires a planet-wide Weather pause including the extraction countdown, and `review/Target.md:195` requires same-native-radiation starts. `review/Target.md:201` makes validated gateway passage the proposed extraction input. The ranked acceptance rows at `review/Target.md:405` through `review/Target.md:409` contain no corresponding window/pause acceptance gate.

Consequence: the documented milestone can pass while exports ignore the window or players keep moving during a Weather failure. This is a verified scope mismatch, not evidence that code currently misbehaves.

**Proposal:** publish a current slice scope row for native radiation, gateway/window validation and coherent planet pause/resume, with authoritative clock/version and owner. Add before/after closure and outage-during-ascent checks; keep broader weather reactions and detailed altitude simulation separately staged where feasible.

Strongest counterargument: implementing every later atmospheric feature would destroy the controlled slice. The correction needs only owner-required slice behavior and explicit deferral of the rest, not a complete shared planet.

### Z2 — High: the ranked salvage milestone still validates an obsolete economic primitive

Evidence: `review/Target.md:372` says initial mining yields minerals, drains crystal health and supersedes component-per-threshold recovery. `review/Target.md:26` requires natural and wreck crystals to use the same beam and prevents intact items being counted again as crystal. Yet `review/Target.md:407` tests one component consumed for 50% material credit, and the disposition at `review/Target.md:424` retains a component-claim accounting example. `review/Target.md:67` separately proposes a mineral pool and per-beam efficiency.

Consequence: passing the old gate would establish neither concurrent mineral mining nor correct wreck-pool conservation; blindly composing historical 50% wreck recovery with proposed 50% beam recovery could halve value twice.

**Proposal:** replace the active milestone with a crystal-pool → server-ordered grant → vulnerable carried minerals → extraction receipt lifecycle. Keep intact-part recovery explicitly distinct if retained. Define where any approved material conversion factor applies once, and test two beams, a nearly full hold and destruction after mining. Keep numerical efficiency unapproved until decided.

Strongest counterargument: component identities are still useful provenance. Retain them as provenance inputs to a wreck pool, not as the only successful mining acceptance test.

### Z3 — High: two independent authoritative resources lack a defined mining commit boundary

Evidence: `review/Target.md:57` gives the crystal worker stock allocation and hold-capacity checks, while `review/Target.md:60` gives Inventory custody and capacity with one ledger writer. `review/Target.md:63` provides durable commands/replay and `review/Target.md:424` requires an outcome and pending transfer to be durably written together, but neither identifies the reservation/commit protocol when crystal owner and ship/hold owner differ.

Consequence: two crystals can grant concurrently against the same stale free capacity, or a checkpoint can restore stock after cargo credit. Stable operation IDs alone deduplicate the same action; they do not arbitrate two distinct valid actions against shared capacity.

**Proposal:** name the live hold-capacity authority and define a reservation or equivalent serialized grant protocol with epochs, stock disposition, durable pending delivery and reconciliation. Demonstrate two crystal owners targeting one nearly full hold, worker loss between grant and cargo application, and replay with no overfill, double grant or unexplained material loss. Adapt this to actual R15 ownership rather than installing another simulation authority.

Strongest counterargument: current R15 may co-locate all relevant state or already provide atomic commits. If source tracing proves that, document the existing transaction boundary and avoid an unnecessary distributed protocol.

### Z4 — High: contract-only outage behavior is narrower than the newly proposed active obligations

Evidence: `review/Target.md:44` allows independent combat during settlement-only outage; `review/Target.md:69` drills Contracts failure after extraction. Later `review/Target.md:297` gives accepted energy guarantees priority over ordinary controls and `review/Target.md:338` proposes local grants while explicitly leaving contract-only outage policy pending. `review/Target.md:315` also introduces delegated pickup of reserved stock. The older disposition at `review/Target.md:428` preserves accepted work but does not resolve these new operations.

Consequence: an outage test that only checks delayed payout misses what happens to a live guarantee, pickup authorization, amendment or cancellation when Contracts is unavailable. Continuing combat can remain correct while either revoking an accepted guarantee incorrectly or honoring stale authority indefinitely.

**Proposal:** add an operation-specific outage table: already authorized physical work, new acceptance, pickup, amendments, revocation, guarantee depletion/expiry and settlement. Specify locally cached grant version/expiry and reconciliation, preserving independent battle where safe. Test a Contracts restart during guaranteed recharge and during reserved-cargo pickup separately from the existing post-extraction test.

Strongest counterargument: these features may ship after Circular Drop. Then make their admission dependencies explicit and prevent the slice from admitting obligations whose outage behavior is undefined.

### Z5 — High: chronological contract proposals do not yet provide a usable current lifecycle

Evidence: `review/Target.md:283` still describes supplier purchasing and `review/Target.md:287` releases fees against fulfilled lots; `review/Target.md:315` supersedes procurement with requester purchase/reservation, and `review/Target.md:344` supersedes single-load prorating with full payment for a genuine tracked attempt. `review/Target.md:348` correctly separates attempt evaluation and settlement but leaves criteria and timing open. Review-scope.md and the subsequently read Milestone-proposal.md identify the later milestone list as unapproved research; forced retreat and any human dispute staffing model remain unapproved.

Consequence: implementers selecting the plausible earlier first-pass template can build the wrong payer/purchaser or payment trigger. Conversely, adopting the latest research sequence as owner-approved would invent policy at the most important entitlement boundary.

**Proposal:** produce one current contract lifecycle table with state, actor, authoritative evidence, allowed transitions, funding/custody effects and explicit open decisions. Distinguish purchased/reserved, pilot acceptance, collection, attempt evidence, outcome, entitlement and settlement without declaring this proposed vocabulary approved. Keep genuine-attempt criteria, fee timing and multi-load rules visibly unresolved; preserve history as history.

Strongest counterargument: the document explicitly says latest decisions supersede earlier text. That protects interpretation in principle, but a current projection avoids requiring every implementer to independently reconstruct the same state machine from contradictory templates.

### Z6 — Medium: the preservation gate covers only one of the two requested baseline experiences

Evidence: `review/Target.md:46` requires both original-default solo-with-AI and four-player sessions; `review/Target.md:69` repeats both. The ranked certification row `review/Target.md:403` specifies only four human controllers/two workers, and `review/prior/Compatibility.md:86` preserves an AI-off baseline. Prior/Baseline.md describes historical experiments and a four-fleet gate, not a newly executed solo-AI reference session.

Consequence: the proposed gate can preserve two-worker multiplayer while regressing the original top battle mode, AI behavior or its default rendering/input path. Archive identity does not establish behavioral equivalence.

**Proposal:** name separate baseline fixtures for solo-AI at original defaults, four-player local at original defaults, and the R15 persistent sortie's reusable semantics. Pin actual entry points and hashes using the now-accessible archive; compare candidate off/on only where applicable. Preserve original performance thresholds as undecided until agreed and measured.

Strongest counterargument: general flag-off regression could include solo-AI implicitly. Make it explicit because the owner specifically named it and the launch configurations differ.

### Z7 — Medium: legacy 'fleet' routing language now collides with clan identity

Evidence: `review/Target.md:254` defines fleet as a clan and asks for personal-ship terminology; `review/Target.md:271` separates ship control from contracts. Nevertheless `review/Target.md:404` describes authenticated fleet intent, `review/Target.md:405` authorizes insertion per fleet, and `review/Target.md:57` proposes player/fleet shards.

Consequence: a future schema or authorization adapter can confuse clan membership with the personal roster admitted to a match. This is an ambiguity in design vocabulary, not a verified authorization vulnerability.

**Proposal:** use distinct player/principal, clan, personal-roster, mission-permission and admitted-roster identifiers in the current interface projection. Keep historical subject spellings untouched until traced. Add a negative check that clan membership and delivery pickup rights grant no ship control.

Strongest counterargument: existing R15 'fleet' identifiers may already mean personal rosters everywhere. Preserve that compatibility through an explicit mapping rather than renaming existing wire contracts blindly.

## Integration recommendation

Proceed to source tracing and a revised current decision/interface projection, not implementation adoption. Trace existing owner, producer, consumer, durability and failure behavior before assigning new processes. The Contracts service and replaceable attempt-policy module are coherent proposals; modularity does not require a process per policy or a second battle loop. Link each proposed slice gate to the appropriate baseline and retain verified archive identity separately from pending runtime evidence.

Recommended next step: reconcile Z1–Z7 into the current plan, then validate its authority boundaries against the extracted R15 source.



## Appendix D — stage 6: target-only comprehension


# Fresh-reader comprehension report

**Result:** A new implementer can reconstruct the broad game, but cannot derive one unambiguous current implementation contract. The precedence notice helps distinguish history from current rulings; it does not close deliberately open rules or specify which older integration requirements survive. This review uses only Target.md.

## Reconstructed current model

Amann Assault uses one persistent shared planet, with continuous consequences and live encounters. Circular Drop is the first milestone: a closed, team-configurable lobby with synchronized insertion, individual extraction, and synchronized subsequent departure once everyone is ready (13–17, 25, 47, 380). An independently described surface fleet-building mode uses personal manufacturing carriers and carrier-destruction victory conditions (378).

Ships have a selected radiation type. Native mismatch gives 100/67/34% weapon effectiveness and endurance; the starter mining beam shares that penalty (98–104, 114, 160). The oldest artificial field covering a location applies to everyone, terrain blocks it, and its successor takes over immediately (120–124, 130–132, 157). Recharge has separate adjustable, cumulative supplier-energy access tiers, with guaranteed contracts able to override ordinary controls (236–237, 252, 270).

Orbital passage requires the gateway and appropriate ship technology. The shell is otherwise impassable; missed windows require a manually controlled return. The initial schedule is twenty minutes available/twenty unavailable, and Weather failure pauses the planet and countdown (190–195, 212–218). Cargo becomes orbital inventory only after successful extraction. Requesters buy/reserve supplies and authorize a pilot's scoped pickup. A valid airdrop completes at release; one genuine single-load attempt earns the whole delivery fee, independently of ship-loss coverage (315–318, 344–346).

Server simulation certifies physical events; Contracts evaluates obligations; Inventory/wallet commits durable receipts. One writer, durable identities, replay protection and diagnostics recur throughout. Exact R15 compatibility, deployment boundaries and tests remain proposed (51–69, 301–309, 334–350).

## Findings

**C1 — High: Mining/salvage has incompatible executable descriptions.** Lines 26 and 67 describe continuous mineral extraction, capped contributions and a tentative efficiency applied once; 372 preserves a 50% wreck-material rule while superseding component-threshold mining. Yet 407 and 424–426 prescribe consuming individual components and crediting 50% each. A developer cannot tell whether these are separate recoveries or obsolete versions, or whether two efficiencies compound. **Owner decision:** define intact-part salvage versus initial mineral mining and the single material-accounting formula. **Editorial:** replace superseded integration tests with that rule; keep historical examples out of the active checklist.

**C2 — High: Milestone scope and architectural approval are unresolved.** Lines 65 and 148 propose working altitude/weather interfaces; 165 explicitly includes windows in Circular Drop, and 167 approves diagnostics. Line 415 reserves weather and altitude interfaces for the future, while 334 recommends an independent Contracts process and 350 scalable ownership. The document repeatedly marks these as proposals (49, 301, 336, 431). **Owner/engineering decision:** ratify the minimum milestone responsibilities after R15 validation. **Editorial:** publish one current milestone/deployment matrix, separating approved behavior, delegated implementation and deferred features.

**C3 — High: Artificial-field composition is not calculable.** Beneficial half-penalty examples (114) are conditional (132); harmful multiplicative behavior still leaves 16% versus 17% unresolved and the complete table open (188, 203). **Owner decision:** approve every native/core/emitter combination and numerical convention. Consolidation alone cannot supply missing cases.

**C4 — High: The paid-attempt predicate is missing.** Lines 344–350 supersede single-load proration but leave qualifying unsuccessful attempts and payment timing undefined. Multi-load fees also remain unapproved. **Owner decision:** approve qualifying evidence, cancellation/retry treatment and payment timing; explicitly defer or define multi-load contracts. **Editorial:** retire the contradictory operative recommendations/examples at 287 and 324–326.

**C5 — Medium: Outage behavior depends on an undefined classification.** Lines 44 and 361 keep combat running during settlement outages, while 338 calls contract-only outage policy pending. Contracts now also authorizes energy through grants with unspecified recovery behavior (338). **Engineering proposal/owner acceptance needed:** distinguish settlement-only failures from unavailable active guarantees, including grant validity and recovery. **Editorial:** one failure matrix should preserve the settled planet-wide Weather pause (193, 201, 222).

**C6 — Medium: Departure, leaving and readiness need distinct states.** Lines 25, 370, 380 and 389 allow market access at dropship departure, forbid return after personal departure, retain surface assets, and require everyone ready for another drop. They do not define when a pilot who stays planetside is deemed personally departed or ready. **Owner decision:** approve those transition triggers. **Editorial:** show market access, physical extraction, personal sortie exit and next-drop readiness as separate states.



## Appendix E — stage 7: critique


# Stage 7 — fresh critic review

**Disposition: revise the current integration contract; preserve R15.** Documentation-only review from explicit design, structural and style perspectives. Read Target, Review-scope, source_evidence, zoom_out_report, comprehension_report and Milestone-proposal. Source findings below rely on the scout’s scoped inspection, not independent execution. Linked specialist resources were unavailable; this is an explicit-role fallback. No code changes or tests.

## 1. High — Structural: the plan conflates durable local sortie state with the playable bus authority

**Evidence:** Target.md:403–408 assumes the existing worker and durable inventory can form one integration sequence. source_evidence.md findings 1–5 distinguish the local persistent host from the two-worker launcher; playable commands are volatile, and the inspected replacement protocol lacks epochs/checkpoints. Task012’s experimental recovery and shared-world path are separate candidates, not interchangeable replacements (findings 8–10).

**Fix:** document the exact retained two-worker command path and an incremental adapter contract: authenticated acceptance → durable record → owner-ordered APPLY → committed checkpoint/result → acknowledgment. Name durability ownership, epoch fencing at the commit destination, replay cursor and checkpoint compatibility. Reject expired controls as fresh actions while preserving accepted historical outcomes. Specify sudden-crash recovery as well as warned replacement. Keep ledger writing exclusive and reuse local transaction semantics only where their boundary actually applies.

**Counterargument:** this is a proposal, not a false implementation claim. Nevertheless, its ranked dependency graph must identify missing bridges before adoption. This is delegated engineering, not another owner architecture interview.

## 2. High — Structural: conservation needs a cross-owner commit protocol

**Evidence:** Target.md:57 gives the crystal owner stock grants and capacity checks; :60 gives Inventory custody/capacity; :424 proposes durable carried material. None specifies concurrent distinct grants from two crystals into one nearly full hold. Operation IDs deduplicate retries, not competing allocations.

**Fix:** identify the authoritative live hold and serialize or reserve capacity there. Bind the stock decrement and pending cargo delivery through durable, reconcilable records with operation IDs and owner generations. Document loss/destruction handling between reservation and receipt. Acceptance should cover two crystal owners, one hold and a crash between stock allocation and cargo application, with conservation and no overfill. Adapt to traced R15 ownership; do not add a second physical simulation.

**Counterargument:** co-location could make this one local transaction. Document that boundary if available instead of mandating a distributed coordinator. Protocol choice is engineering; mineral conversion percentages remain tuning.

## 3. High — Design: contract evidence is modular, but executable entitlement remains incomplete

**Evidence:** Target.md:315 and :344 settle requester procurement and full single-load attempted-delivery fees; :348–350 cleanly separate physical evidence, attempt policy, entitlement and settlement. :338 still leaves active guaranteed-energy recovery undefined. Milestone-proposal explicitly disclaims approved unsuccessful-attempt criteria.

**Fix:** retain the attempt-policy module inside Contracts and one writer per agreement. Publish separate entitlement and outage tables: qualify an unsuccessful attempt, cancellation/retry, payment release; then cached active grants, expiry, amendments, pickup and settlement during outage. Record policy version, evidence cursor, entitlement and retryable settlement together or with a durable outbox. Owner policy is needed for genuine-attempt eligibility and unresolved commercial terms; grant fencing, persistence and reporting are engineering recommendations. Preserve combat during settlement-only outages without assuming every contract dependency is settlement-only.

**Counterargument:** supply guarantees may follow the slice. Explicitly defer admission of unsupported obligations; do not make every future contract rule a Circular Drop blocker.

## 4. High — Design: stale acceptance rows can pass the wrong game

**Evidence:** Target.md:407/:424 still test component consumption despite initial mineral mining at :372; :415 defers weather despite the approved slice window, common native starting radiation and planet-wide pause (:165, :193, :195). :403/:409 omit the separately requested solo-AI baseline (:46).

**Fix:** replace active gates with mineral-pool conservation, valid gateway extraction and coherent pause/countdown/resume; include original-default solo-AI and four-player/two-worker comparisons. Preserve GPU presentation and silhouettes; source_evidence finding 7 cautions that fleet mode also uses Canvas. Certify the actual original rendering configuration, not an invented universal GPU-only mode. The root’s additional provenance check found the original-labelled and integrated archives identical, with an embedded manifest describing an integrated preview; accessible bytes therefore do not establish a separately preserved pre-integration baseline.

**Counterargument:** precedence resolves history logically. It does not make an obsolete runnable checklist safe. These are stale-text corrections, not renewed permission requests.

## 5. Medium — Style: unresolved labels overstate the need for owner questioning

**Evidence:** comprehension_report C1/C2/C6 broadly request owner decisions. Yet mining’s initial primitive is settled (:372), milestone choice and architectural delegation are explicit (:47/:15), and market access, personal departure and readiness are deliberately distinct (:25, :370, :380). Gimbal rates are delegated (:189); Weather pause scope is settled (:193).

**Fix:** publish a concise current decision/interface projection with approved behavior, superseded text, delegated engineering and genuinely open policy. Do not ask again whether departure grants readiness or market access. Implement explicit independent states; ask only if a specific remaining transition cannot follow existing rulings. Preserve open composition cases and unsuccessful-attempt rules without inflating them into total architectural uncertainty.

**Counterargument:** documentation alone cannot invent missing gameplay. Precisely scoped questions remain appropriate after the projection exposes an actual gap.

Recommended next step: reconcile these gates and authority contracts into the current proposal before any implementation adoption.



## Appendix F — stage 8: second zoom-out


# Stage 8 — second zoom-out review

**Disposition: architecture is coherent and preserves R15; make three bounded clarifications before finalizing the review.** Read Review-consolidated, zoom_out_report, comprehension_report, critic_report, source_evidence and Review-scope. This stage independently assessed those documents, not the underlying archives or runtime. No source changes or tests. Explicit-role review substitutes for the unavailable linked specialist resources.

The central correction succeeds. `review/Review-consolidated.md:48` preserves the conductor's phase ownership and two active simulation workers; `:52` retains GPU presentation; `:55` separates modular Contracts from worker allocation. The bus contract at `:57`, candidate dispositions at `:68`–`:71`, and ranked durability gate at `:83` prioritize durable modular integration over replacing the playable game. Local SQLite durability is no longer attributed to the distributed command path. Source coverage is appropriately qualified at `:9` and `:19`–`:25`; no fresh corpus-wide or runtime certification is claimed.

## Findings

**S1 — Medium: the closing sequence still risks blocking delegated engineering on unrelated policy.** `review/Review-consolidated.md:101` says resolve all three policy groups, then ratify bus contracts before integration. Yet `:93` and `:99` correctly distinguish settled behavior and delegated engineering, and `:81`–`:83` allow baseline/interface/recovery work independently. Artificial-field arithmetic and unsuccessful-delivery entitlement need not delay the bus specification or baseline captures. **Fix:** proceed with those engineering deliverables now; bind each unresolved policy only to its dependent acceptance gate. Supply a proposed table containing settled values and mark only missing cells for owner response (`:37`, `:97`). Counterargument: gameplay integration must not bake in unapproved economics. Preserve that restriction without imposing a blanket specification freeze.

**S2 — Medium: preserve the actual rendering configuration explicitly.** `review/Review-consolidated.md:52`, `:65` and `:87` correctly protect GPU behavior, but omit the fleet-mode Canvas requirement recorded in `review/source_evidence.md`, finding 7, and `review/critic_report.md`, finding 4. **Fix:** add “including existing Canvas fleet-mode behavior and fallback” to the preservation/baseline gate. This prevents a future implementer equating preservation with mandatory GPU-only rendering; it does not require a renderer redesign.

**S3 — Low: final-package assertions currently run ahead of assembled evidence.** `review/Review-consolidated.md:11` already describes all five stages as completed and appended; `:25` promises appendix hashes. At this stage readiness remains a subsequent review. **Fix:** verify these statements against the final assembled artifact, or use pending language until completion. This is an assembly/status issue, not evidence that the carefully limited source-coverage table overclaims code inspection.

Recommended next step: apply these clarifications, complete readiness review, and finalize the evidence appendix while advancing the authorized bus/interface specification.



## Appendix G — stage 9: readiness


# Stage 9 — fresh readiness review

**Verdict: ready to finalize as a documentation/specification review, subject to the announced assembly and S1 closing-sequence amendment; not ready to adopt candidate code or certify gameplay/performance.**

Read Review-consolidated.md, source_evidence.md, critic_report.md and zoom_out_second_report.md. Independently spot-checked the original playable conductor's command queue, phase acknowledgements and worker startup, plus combat.html's GPU/fleet-mode branch. No game edits, services, runtime tests or performance sessions. This is an explicit implementation/codebase/style review; unavailable linked specialist resources were not consulted.

## 1. Implementation — adoption gates are correctly unpassed

The report distinguishes local SQLite sortie durability from the volatile two-worker command path. The spot-check confirms RAM queue admission, shard/tick phase acknowledgements and exactly two worker spawns; it does not establish recoverable distributed ownership. The proposed durable acceptance, fencing and replay contracts are therefore necessary engineering work, not capabilities already delivered. Task012 shared-world and MassDrift interfaces remain scoped candidates. No new documentation defect found.

**Remaining condition:** demonstrate command parity, checkpoint compatibility, stale-writer rejection and crash recovery through the specified gates before adopting any adapter. Concurrent cargo grants and extraction-to-ledger reconciliation also remain implementation blockers, not merely questions settled by idempotency IDs.

## 2. Codebase/architecture — preservation is explicit and coherent

The authority table preserves current phase ownership and two active simulation workers; a passive spare and modular Contracts do not become additional simulation authorities. Rendering explicitly retains GPU presentation, Canvas fallback and fleet behavior. The inspected UI confirms that GPU-only mode excludes fleet and reports its Canvas requirement. Source provenance qualification correctly prevents the identical original-labelled/integrated archives from proving an independent pre-integration release. No renderer or wholesale replacement is recommended.

**Remaining condition:** pin actual launchers, defaults, archive hashes and rendering settings for both solo-AI and four-human reference captures. Do not infer runtime parity from this source inspection.

## 3. Staging/style — complete the bounded closing amendment

The numbered gates separate baseline, durability, custody, contracts, minimum Circular Drop and certification. Open owner policy is narrowly scoped; settled procurement, pause and fee principles are not reopened. However, the current closing sentence still says resolve all three policy groups before ratifying bus contracts. Apply the announced S1 amendment: advance independent bus/interface specification and baseline preparation in parallel, while binding unresolved gameplay policy to its dependent gates. This is the only remaining substantive wording condition observed.

Final assembly must make the report's appendix/completed-stage claims true: append stage reports, source evidence, manifest hashes, numbered target snapshot and durable archive links as planned. That known assembly step is not an unresolved architectural defect.

Recommended next step: finalize the amended review package, then proceed with independent specification/baseline preparation while keeping policy-dependent gameplay gates and all code-adoption gates unpassed.



## Appendix H — later milestone proposal, unapproved


# Delivery milestone proposal supplied to reviewers

Status is an assistant proposal discussed after the current Master-interview snapshot, not an approved milestone policy. The owner then requested this EGM review.

Proposed stages are purchased/reserved, contract accepted, cargo collected, delivery underway, progress recorded, delivery outcome and settled. Accepted single-load owner rule is full fee for a genuine tracked delivery attempt even if unsuccessful. Exact attempt eligibility and timing remain undecided. The prior assistant proposed paid successful delivery or qualifying combat loss after loaded departure, a visible review state for uncertain cases, and asked about forced retreat. The owner has not answered the retreat question or authorized a human dispute staffing model.

Research sources previously opened in this thread include EVE courier contracts (cargo packaging, collateral and failures), Star Citizen missions/contracts (acceptance and delivery), FedEx proof of delivery/attempt, Uber cancellation pickup fee guidance and DCSA common transport events. These are analogies, not Amann Assault requirements or proof of game implementation.

- https://support.eveonline.com/hc/en-us/articles/203218982-Courier-Contracts
- https://support.robertsspaceindustries.com/hc/en-us/articles/360008918933-Missions-and-Contracts
- https://www.fedex.com/en-us/tracking/guide-for-tracking-managing-deliveries.html
- https://help.uber.com/driving-and-delivering/article/cancelled-order?nodeId=1eef2f2e-192b-4eae-9aac-58e10f90cc8a
- https://dcsa.org/standards/track-and-trace

Review mechanics using the project evidence. Additional web research is unnecessary for this review. Do not infer that these services pay full fees for every failed attempt.



## Appendix I — exact numbered review target

This preserves the historical input, including superseded rules and proposals. It is evidence, not a replacement for the current disposition above. Lines 1–352 contain the decision/history target; the earlier implementation plan follows. SHA-256: `25d718f03423027f19aa5e7ff671dba8af8a5558244c659f2b266fa2c672be7d`.


**L1.** # Amann Assault review target — November 26

**L2.** 

**L3.** This is a review assembly of existing documents, not a new approved specification. The owner interview contains successive decisions and proposals. Newer explicit owner decisions supersede earlier entries on the same subject. The appended integration plan predates many interview additions and is a review target for drift. Original source documents are preserved.

**L4.** 

**L5.** # Master interview • November 25

**L6.** 

**L7.** Source: owner's numbered answers 1–72 in the EGM conversation. This record takes precedence over earlier review language wherever the scope matches. These are design decisions and recommendations; release source certification and runtime tests remain open.

**L8.** 

**L9.** ## Shared world and foundation

**L10.** 

**L11.** | Answers | Owner direction and remaining scope |

**L12.** |---|---|

**L13.** | 1–3 | One shared planet initially. The real game has a continuous surface: groups can meet, compete for the same crystals and drop into a battle already in progress. Radiation is the primary limit on travel. |

**L14.** | 4–5 | Circular Drop is the controlled vertical slice. Set teams in the lobby, land the participating players together, exclude outside entrants. The live world's drop-in rule applies outside this slice. |

**L15.** | 6–8 | Consequences continue while a location is empty, including energy depletion, crashes and crystallization. Certain weather interactions create crystals or game events. Orbit is a menu-based abstraction for now. Locate and inspect the earlier orbital GUI before designing another. |

**L16.** | 9–13 | Owner delegates service boundaries, conductor role, worker ownership and cross-worker arbitration. Use MassDrift as a reference and preserve R15. First come first served was suggested for contested outcomes; specify a reproducible server order. |

**L17.** | 14–16 | Keep a warm replacement worker ready; workers report impending instability. On broker failure the owner's preference is pause with an error until recovery. Recovery detail delegated. |

**L18.** 

**L19.** ## Economy, custody and mining

**L20.** 

**L21.** | Answers | Owner direction and remaining scope |

**L22.** |---|---|

**L23.** | 17–19 | Standalone carrier fleet mode supplies test assets. Label them and isolate their inventory. Real-game ships currently arrive by descent. If planetary manufacturing is later allowed, the suggested model gives a ship a UID and records ownership at its surface location; moving it to orbit still requires physical extraction. |

**L24.** | 20–21 | Destruction puts hull, parts and cargo at risk. Owner recalls a per-component salvage chance with remaining material crystallized; odds and exact treatment remain open. Players can sell minerals for credits or keep them in finite, expandable orbital storage. |

**L25.** | 22–24 | Direct trades are future work. Some parts may bind on installation to preserve custom builds. No second active mode or return after personally leaving the sortie. A dropship can extract a full load while its pilot stays planetside, fills another ship and requests contractual pickup. Choosing abandonment self-destructs the remaining ships. A player may instead stay until death or extraction. Crossing from upper atmosphere into orbit successfully is the sole live-world export boundary for ships and materials. Modes without evacuation export nothing. Circular Drop menu access at dropship departure is distinct from making a particular cargo spendable. |

**L26.** | 25–29 | Natural and wreck crystals use the same beam. Construction value, surviving parts and cargo all contribute to wreck accounting; avoid counting an intact recovered item a second time as crystal. Starter-beam efficiency open to recommendation. Miners earn their own contributions per second, requests granted first come first served against remaining stock. A full hold stops mining. |

**L27.** | 30–32 | Field transfers support docking, a transfer module and physical jettison/pickup. A contracted pickup by B for A binds covered cargo. Otherwise B acquires the cargo upon handoff and may give it back to A in orbit once trading is available. Conflict resolution delegated for proposal. |

**L28.** 

**L29.** ## Ships, transitions, sensors

**L30.** 

**L31.** | Answers | Owner direction and remaining scope |

**L32.** |---|---|

**L33.** | 33–37 | Hull suggested as identity. The blueprint governs visuals, spatial fit, hits, power and salvage. Component condition affects performance by percentage. Hangars account for loaded mass and nested carriers may carry ships inside them. |

**L34.** | 38–40 | Ship switching is instant. The previous ship continues along its last heading. Base commands identified: set heading, retarget, dock, self-destruct, select weapon. Additional commands invited. |

**L35.** | 41–44 | Landing sites must be physically reachable. Descending ships are present in the live world. Surface detection needs range, altitude and suitably oriented sensors or shared contacts. Descending ships use downward sensors, weapons and allied links. Preserve physical state across transitions; sensor contacts last only within valid coverage. Orbit remains abstract. |

**L36.** | 45–48 | Steer to avoid enemies or follow guidance rings, thrust to brake and rotate weapons toward threats. Multicrew can manage power, shields and guns. No descent abort for now. During ascent reduce throttle and land gently to abort. Low-altitude dropship hops burn substantial energy in high gravity; replacement energy must be delivered. Rescue requires dock request, acceptance and open doors. Number keys suggested for switching between a boosting dropship and other ships during flight. |

**L37.** | 49–52 | Four radiation types create geographic separation and affect energy drain and weapon effectiveness. All ships experience the same local field with equipment-specific consequences. Player-made permanent environmental changes deferred; possible future construction. Weather service loss freezes its last state. |

**L38.** | 53–56 | Direct visual detection works, with submerged units deferred. Include IFF. Relays extend allied sensor sharing. Owner favors primarily separate altitude layers and lower cross-layer data rates; final interface design delegated. |

**L39.** 

**L40.** ## Recovery, operations and acceptance

**L41.** 

**L42.** | Answers | Owner direction and remaining scope |

**L43.** |---|---|

**L44.** | 57–61 | Server authority. Retain pending requests durably on the bus for recovery and catch-up. Pending payouts allow other play and use of settled funds, subject to one active session and confirmed departure. Pause affected play after authoritative server failure, restore fallback, and process outstanding accepted commands oldest first before resuming. Independent combat continues during a settlement-only outage. |

**L45.** | 62–64 | Operator role needs explanation. Viewer priorities: bus congestion, command path, service failures and ownership lookup from the workers. Rollback preserves all committed player transactions. |

**L46.** | 65–68 | Two reference sessions at original defaults: top battle mode with one human and AI, and the four-player local test. Protect frame rate, motion, input responsiveness, latency and ship rendering. Preserve existing ship designs and silhouettes. Circular Drop must demonstrate landing, mining, fighting, mining again and launching ships. |

**L47.** | 69–72 | Failure-test order delegated. Adopt a candidate for demonstrable modularity, performance, capability or better behavior. Owner leads player experience/rules and wants direct bus visibility. First implementation milestone is Circular Drop. Architecture tests belong inside that milestone. |

**L48.** 

**L49.** ## Architecture recommendations for approval

**L50.** 

**L51.** Use the November 23 MassDrift Architecture Reference Addendum as a secondary transcript reference. It describes ownership-based virtual shards, typed NATS subjects, gateway, worker roles and APPLY/CALCULATE ticks. The actual original R15 ZIP and its precise live contracts still require verification. Avoid broad restructuring to imitate a reference.

**L52.** 

**L53.** | Proposed authority | Owns | Proposed handling |

**L54.** |---|---|---|

**L55.** | Gateway | Client connection, authenticated session/seat routing | Accept input from the browser, validate session and forward intent to its current owner. Deliver authorized snapshots and recovery status to the client. |

**L56.** | Conductor | Tick, shard assignments and ownership generations | Start with two active workers and a warm spare. Apply committed effects, then calculate the next step. Monitor heartbeat gaps, rising queue age, missed tick deadlines and checkpoint lag; failover also works after a sudden crash with no warning. |

**L57.** | Assigned simulation worker | Motion, hits, damage, physical docking, crystal health | Preserve current R15 allocation pending source trace. Prefer logical player/fleet shards for ships and stable location ownership for crystals. Other workers submit claims; a single crystal owner assigns a server sequence, checks hold capacity and grants only the remaining quantity. Defender's worker applies accepted damage. |

**L58.** | Weather | Versioned planet, region and tile fields | Cache the last common version during outage. Derive unattended outcomes from elapsed time and recorded field history; a sleeping region need not simulate every frame. |

**L59.** | Contracts | Accepted obligations, cargo reservations, rules for allocating settlement | Persist parties, cargo lot/quantity, destination, expiry, acceptance, splits and rule version. Reserve only available quantity. Separate physical custodian, beneficiary and extracted recipient. Reject overlapping exclusive obligations before acceptance. Allow explicit splits and consented amendments. Default assigns unencumbered cargo to its extractor. Freeze only disputed quantities if conflict is detected. |

**L60.** | Inventory | Ship and item identity, recorded custody/location, capacity, wallet and receipts | One ledger writer. The worker certifies physical events. Atomically commit transfer, allocation and receipt using a stable operation ID. Use a pending incoming manifest when attribution or storage placement is unresolved. Recommend hull UID for the ship; a core would be a replaceable internal module such as power or command. Replacing one preserves hull identity. |

**L61.** | Operations | Human administration and read-only diagnostics | The operator is the person running the server. The conductor runs game ticks. Expose message rate, bytes, oldest pending age, redeliveries, per-service backlog, failures, tick timing and sampled end-to-end command traces. Attribute congestion to actual producer, consumer or link. |

**L62.** 

**L63.** Proposed transport: ordinary NATS for replaceable snapshots; JetStream for durable commands and business events. Store and acknowledge accepted critical input before relying on replay. During broker outage, pause dependent play and surface connection status locally. Reject or visibly mark unaccepted input; never silently promise that a disconnected command was saved. Restore checkpoint, revoke the failed worker's write rights, replay accepted work in sequence per owner through the committed boundary, then resume. Never fire a stale button press as a new live shot. Give retryable transactions durable IDs. Keep replay backlog from delaying fresh visual updates. See official NATS JetStream documentation and the MassDrift addendum's recovery and input-durability rows.

**L64.** 

**L65.** Proposed layers: primary simulation per altitude band, common planet coordinates and timestamps. Exchange lower-frequency visibility summaries across quiet layers. Send crossings, sensor acquisition/loss, docking and weapon impacts promptly with one writer per ship and a confirmed ownership handoff. Reserve interfaces now for field sampling, sensor contacts, extraction, ownership transfer, contract allocation, inventory receipts and health; defer submarines, multicrew interiors, construction, dynamic scaling and the full interactive topology viewer. Include a basic bus diagnostic view with Circular Drop.

**L66.** 

**L67.** Proposed mining math: derive a mineral pool from the crystallized remainder. As a starting test let the starter beam recover 50% of mineral value removed, once. Angular falloff controls how quickly it drains crystal health. Other beams can trade efficiency against throughput. Measure concurrent beams against server-ordered contributions with the final grant capped; no material loss on a full hold. Treat the percentage and intact-component odds as unapproved tuning.

**L68.** 

**L69.** Proposed first failure drill inside Circular Drop: stop Contracts after physical extraction, continue the other players' battle, restart Contracts and replay the same receipt twice; verify one credit. Next fail an active worker mid-claim, activate the warm spare and prove one writer, one grant and consistent resumed positions. Re-run original solo-AI and four-human sessions at defaults with GPU overlays and capture paired timing. These are planned tests only.

**L70.** 

**L71.** ## Radiation owner interview

**L72.** 

**L73.** The November 23 Radiation Affinities, Seams and EVA addendum records Cinder beating Bloom, Bloom beating Brine, Brine beating Halo, and Halo beating Cinder. It attributes energy-drain multipliers of 0.25 / 0.6 / 1.0 / 1.6 to an R12 field test. These are historical test settings. The following decisions concern the desired experience before choosing numbers.

**L74.** 

**L75.** 1. How long should a fully charged starter ship survive when parked in its worst field? What fraction of that time should a pilot spend reaching safety after the first warning?

**L76.** 2. Picture a rival fighting one valley away across a hostile band. Which trip should a fresh starter ship be able to make: a one-way dash, a round trip, or a trip requiring a delivered battery or specialist escort?

**L77.** 3. Should an opening through a dangerous band always exist, or may a storm isolate a battle until it moves?

**L78.** 4. May a pilot choose to descend into a field their ship cannot survive? What does the orbital menu tell them before commitment?

**L79.** 5. At an overlap, does the pilot experience both fields at once, the stronger field, or a distinct seam hazard? What happens at equal strength?

**L80.** 6. Can a ship shelter others in its own field? If so, which ships benefit and whose battery pays?

**L81.** 7. Is protection fixed by installed gear for the sortie? Can mixed gear cover two affinities, and what capability does the ship give up?

**L82.** 8. When radiation weakens a shot, which field matters: the field at the gun, the path traveled, the target's field, or a combination? Does that rule also affect the mining beam?

**L83.** 9. Which weapons remain reliable in a hostile field? Should ammunition, weapon energy draw, range, accuracy or damage carry the disadvantage?

**L84.** 10. Can a dropship fly above a dangerous band? If so, what altitude, energy cost or exposure makes the detour a meaningful choice?

**L85.** 11. Which storm pairs make crystals, which trigger other events, and what should players see before each occurs?

**L86.** 12. Can a long-lived seam create new crystals after a miner clears it? Is fresh weather movement or a new reaction required?

**L87.** 13. How much can a pilot learn by sight, with their own sensors, and from an ally? Which warnings must reach a new player even without a sensor module?

**L88.** 14. Does exposure build up across repeated crossings or stop immediately on exit? Which effects recover, and which require repair or resupply?

**L89.** 15. If weather freezes during a service outage, should ships keep paying exposure from the last confirmed field, or should exposure and rewards pause together?

**L90.** 16. Which single radiation encounter should Circular Drop reproduce first so you can judge whether the system feels like Amann Assault?

**L91.** 

**L92.** Engineering proposal for the review: Weather publishes versioned regional field updates; each ship's owner samples its local copy. Test two ships on different workers crossing the same seam at the same tick and compare their field revision and exposure inputs. Replay the weather event and verify that only one crystal exists. The tests are pending.

**L93.** 

**L94.** ## Owner rulings on radiation, November 25 follow-up

**L95.** 

**L96.** These rulings take precedence over earlier open questions on the same subjects. The reply numbers refer to the six questions in chat, whose order differs from the sixteen-question list above.

**L97.** 

**L98.** | Ambient radiation relative to the ship's selected core | Base weapon effectiveness | Energy efficiency |

**L99.** |---|---:|---:|

**L100.** | Same color | 100% | 100% |

**L101.** | Either adjacent color | 67% | 67% |

**L102.** | Opposite color | 34% | 34% |

**L103.** 

**L104.** Players can change their core radiation type in orbit. This establishes a radiation setting for the ship and leaves its permanent identity and the physical form of its core open. The symmetric table supersedes the historical asymmetric environmental matchup for these two statistics. Separate weapon, armor and weather reaction rules require their own evidence.

**L105.** 

**L106.** Players may land during storms and see live weather during descent. Storm reactions usually occur along the front touching a different radiation type. Whether an area is effectively isolated depends on the radiation involved. Dropship modules can protect or recharge their units. Coverage can extend 360 degrees or trade arc width for longer directional support.

**L107.** 

**L108.** Weapon definitions can specify in-flight weakening or strengthening in the local radiation and bonuses for changing radiation type. Some mining beams interact with radiation. The owner's sentence ended before specifying which effect. Energy accounting, beam effects, seam-crossing qualification and stacking remain open. No balance numbers for those effects were approved.

**L109.** 

**L110.** Proposed modular boundary: Weather publishes versioned fields. The ship worker applies core efficiency and dropship module coverage. The authority simulating a projectile or beam applies its weapon-specific rules. A projectile crossing a worker boundary carries its last confirmed radiation type and crossing count. Test a field crossing during worker handoff and verify one bonus for one physical crossing. This is a proposed test.

**L111.** 

**L112.** ### Owner clarification on flight endurance, artificial protection and mining beams

**L113.** 

**L114.** At identical throttle and load, a battery that sustains 100 seconds of matched-color flight sustains 67 seconds in either adjacent color and 34 seconds in the opposite color. Artificial dropship protection preserves the underlying radiation type and halves the mismatch penalty. The resulting base weapon effectiveness and energy efficiency under one protective field are 100%, 83.5% and 67%, respectively. Recharge is a separate module effect and is excluded from these figures.

**L115.** 

**L116.** Mining-beam behavior depends on the beam model. Some deal more damage across radiation types and others deal less. The damage modifier applies to crystal health; no change in mineral yield per point of health was specified. The exact modifiers, overlap behavior of multiple protective fields and rules for repeated crossings remain open. These rulings supersede the open energy-accounting and beam-effect entries above.

**L117.** 

**L118.** ### Owner clarification on overlapping radiation fields and emitter aiming

**L119.** 

**L120.** At a location, the native radiation remains in effect. Only the first artificial radiation field already covering that location can affect a unit there. Later overlapping fields add no protection and cannot displace the first field while it still covers that location. This settles the overlap question above. In opposite radiation, two overlapping protective cones therefore give the same 67% efficiency as one. Radiation emitters turn very slowly. Their exact turn rate and the handoff behavior when the first field leaves remain open.

**L121.** 

**L122.** ### Owner ruling on field handoff

**L123.** 

**L124.** When the active artificial field stops covering a location, the next-oldest artificial field still covering it takes effect immediately. With no remaining artificial coverage, only native radiation applies. This settles the handoff question above. Exact emitter turn rate remains open.

**L125.** 

**L126.** ## Owner answers to the twenty-question radiation batch, 1-17

**L127.** 

**L128.** Source is the owner's dictated reply in this conversation. Answers 18-20 remain pending.

**L129.** 

**L130.** 1. Everyone within the dropship or its field receives the field effect, including enemies. Recharge recipient eligibility remains a separate open detail.

**L131.** 2. The first artificial field covering the location applies regardless of allegiance. The previously approved immediate handoff to the next-oldest remaining field still applies.

**L132.** 3. Emitter color can contradict the ship and produce a negative or positive effect. The earlier table treating every artificial field as beneficial is conditional and cannot serve as a universal formula. Exact composition of native and artificial effects remains unresolved.

**L133.** 4. Rotation behavior depends on the module. Hull-mounted and gimballed emitters are possible. The earlier very-slow aiming requirement needs reconciliation with hull rotation for fixed emitters.

**L134.** 5. Projection is horizontal, with no upward or downward aiming. The reply appears to allow support behind a ridge, but terrain obstruction needs confirmation because the dictated yes/no refers ambiguously to the question.

**L135.** 6. Recharge allocation depends on modules. Equal sharing, closest-first and farthest-first are proposed variants. Manual prioritization may be appropriate for larger multicrew vessels; dropships use their installed allocation behavior. The question used a total output of ten energy per second as an example, not an approved equipment rating.

**L136.** 7. Native radiation changes when a boundary passes the ship's center. Different radiation types create a mildly damaging discharge zone along their boundary. Lingering or repeatedly traversing that seam remains dangerous and discourages boundary exploits.

**L137.** 8. Core mismatch percentages remain fixed. Storm severity changes interference with surrounding types and the number of triggered effects.

**L138.** 9. Extraction depends on a passing orbital window. Missing it leaves players planetside until it returns after an unspecified interval. Repeated purchased supply deliveries can sustain survival. Radiation discourages arbitrary long-distance travel and concentration of differently outfitted fleets into one area. Window schedule, geographic footprint, delivery access and deadline trigger require definition.

**L139.** 10. The surface radiation occupies its own altitude layer. Ships may climb above it at high energy cost. This is compatible with the earlier ban on aborting descent back to orbit; exact altitude transition remains open.

**L140.** 11. Weather reactions can create small crystals. Owner asks to recover historical rules for consumption and crystal conversion. The inspected November 23 Radiation Affinities, Seams and EVA addendum sections 6 and 10 establish consuming/displacing weather and crystal formation intent, while leaving precise conversion and pair-event physics open. No verified conversion formula recovered in this targeted check.

**L141.** 12. The orbital map supports zooming into current live weather before committing. In-game forecasts are deferred. Third-party forecasting is a possible future outcome, with no API commitment.

**L142.** 13. One selected reactor/core radiation type applies across the ship for now, including weapons, shields, energy and thrusters. Mixed independently typed equipment is future scope.

**L143.** 14. Detailed mining-beam path behavior is deferred.

**L144.** 15. Special weapons primarily grow or weaken according to time spent in a radiation type. Crossing bonuses are rare and their details are delegated. Proposed review rule is a weapon-specific maximum with authoritative exposure duration and crossing records preserved on worker handoff; exact tuning remains unapproved.

**L145.** 16. The starter beam has a flat, predictable response. Its interaction with the universal ship-level weapon-efficiency penalty remains an explicit clarification point.

**L146.** 17. Selecting the generator/core radiation type in orbit is free. Equipment may respond differently to the chosen type. Selection across the whole ship remains the current model.

**L147.** 

**L148.** Architecture implications proposed for review: module data defines mounting, aiming, horizontal coverage, output and distribution policy. Weather provides native field and seam state; field arbitration identifies the oldest covering artificial emitter; the assigned simulation authority applies equipment effects. Orbital-window eligibility must be checked by the authority committing extraction, using a common schedule version and simulation time. These are design proposals pending R15 source validation.

**L149.** 

**L150.** ## Owner answers to follow-up questions 18-29

**L151.** 

**L152.** Source is the owner's numbered and sequential reply on November 25. Following answer 18, statements map in order to questions 19-29 from the preceding assistant message.

**L153.** 

**L154.** | Question | Decision |

**L155.** |---|---|

**L156.** | 18 | Try the proposed additional half-strength penalty for contradictory artificial radiation. This is provisional playtest tuning. The previously approved beneficial-field example remains. The full composition table, bounds and positive cases require explicit definition. |

**L157.** | 19 | Terrain blocks artificial projection. No terrain penetration. Supersedes the tentative interpretation that a cone could support units through a ridge. Horizontal projection still applies. |

**L158.** | 20 | Rotation is fast. The question concerned rotating the hull with a fixed emitter versus slow projected-field movement. Record fast rotation as the latest direction; whether this also supersedes slow gimballed-emitter aiming requires clarification. |

**L159.** | 21 | Recharge serves allies only. Artificial radiation effects still apply to everyone within the active field, regardless of allegiance. |

**L160.** | 22 | The starter mining beam receives the universal ship-level 100% / 67% / 34% effectiveness. It has a flat response beyond that. |

**L161.** | 23 | The planet rotates under the orbital window. Landing on its far side gives more time as planetary rotation carries the landing area toward the departure side. Delaying extraction creates a push-your-luck tradeoff with less time to call for help. Surface travel between windows and the precise map geometry remain unspecified. |

**L162.** | 24 | The ship must reach orbit before its extraction window closes. Beginning ascent before closure is insufficient. |

**L163.** | 25 | Supply ships can descend outside the extraction window, take substantial damage, and remain until the next window. Damage source, delivery ownership and control remain open. |

**L164.** | 26 | Initial timing proposal is twenty minutes of window availability followed by twenty minutes until the next availability. Additional windows may be offered according to population. Exact geographic duration, population thresholds and changes to existing schedules require confirmation. |

**L165.** | 27 | Circular Drop includes an orbital window. |

**L166.** | 28 | Pause on Weather service failure. Supersedes the prior proposal to continue movement, mining and exposure against frozen weather. Scope of the pause and whether orbital-window time also pauses require clarification. |

**L167.** | 29 | Approves the proposed bus diagnostic view, with historical timestamps showing how long a request spent at each stop. Include message traffic, queue age, failures and a ship trace with worker, latest command, native radiation and active emitter. |

**L168.** 

**L169.** ### Consequences and proposed acceptance checks

**L170.** 

**L171.** At 34% native effectiveness, applying an additional opposite-color penalty of 33 percentage points yields 1%. This follows the literal additive interpretation of the provisional trial. Confirm that severe outcome and a lower bound before adopting a complete formula.

**L172.** 

**L173.** Proposed emitter checks cover terrain occlusion, fixed versus gimballed mounting, rapid hull rotation, oldest-field priority, immediate successor handoff, and allied-only recharge alongside universal radiation effects.

**L174.** 

**L175.** Proposed window checks cover arrival just before and just after closure, an ascent started in time but completed late, a damaged out-of-window delivery, and a weather outage during final ascent. The outage/window-clock interaction must be resolved before the last case can have an acceptance result.

**L176.** 

**L177.** Proposed bus trace contract carries one trace ID through accepted input, enqueue, receipt, processing start, processing finish, acknowledgement and retry. Record server simulation tick, wall-clock timestamps, service/worker identity and attempt number. Measure local processing durations with a monotonic clock. Queue and cross-service durations require known clock synchronization or broker-derived timing. Trace history retention and recording volume remain engineering decisions. These diagnostic fields are proposals implementing the approved historical timing requirement.

**L178.** 

**L179.** All tests in this section are planned. This entry records design decisions and review implications.

**L180.** 

**L181.** 

**L182.** ## Owner answers to follow-up questions 30-37, November 26

**L183.** 

**L184.** Source is the owner's latest dictated reply. Number 30 and number 36 are explicit. Remaining answers are mapped by meaning because the reply places the missed-window outcome before its timing confirmation.

**L185.** 

**L186.** | Question | Decision and interpretation |

**L187.** |---|---|

**L188.** | 30 | Halve remaining effectiveness for the specified harmful artificial-field case, replacing the earlier additive reduction to 1%. Owner described this as 16% and requested suggestions. Exactly half of the previously agreed 34% is 17%. Recommend retaining exact values internally and treating 17% as the calculated trial value; 16% remains an unresolved numerical preference, not silently approved. The complete native/artificial interaction table remains open. |

**L189.** | 31 | Gimballed aiming is slower than hull rotation. Exact rates are delegated. Proposed module behavior is fast hull rotation, fixed emitters following the hull, and slower gimballed movement relative to the hull, with rates assigned per module and evaluated in playtests. |

**L190.** | 32 | Start with the proposed twenty minutes available and twenty minutes unavailable at a location, repeating every forty minutes. This mapping interprets the owner's 'Yes to start' as timing confirmation. |

**L191.** | 33 | A ship missing its extraction window must return to the surface. Exact control behavior on that return remains open. |

**L192.** | 34 | Supply ships are flown by other players. The outer atmospheric layer is a merged radiation field once considered impassable. A gateway made from crystals found in orbit now orbits the planet and provides passage. The dangerous outer layer explains damage outside the window. Its exact damage rate is unspecified. |

**L193.** | 35 | Pause the whole planet during the described Weather outage because it is an open world. In context this approves pausing movement, combat, mining, energy drain and the extraction countdown together. Engineering proposal is to use one planet simulation clock for rotation and extraction windows. |

**L194.** | 36 | Additional windows are available to everyone. Accept advance announcement and honor announced closing times when population falls. |

**L195.** | 37 | Start Circular Drop teams in the same native radiation type. |

**L196.** 

**L197.** ### Terminology and architecture review implications

**L198.** 

**L199.** The orbital gateway is a physical part of the game fiction and passage through the dangerous outer layer. The previously proposed server gateway is a software connection and input-routing service. Use 'orbital gateway' and 'client connection service' in subsequent design prose to avoid ambiguous contracts.

**L200.** 

**L201.** Proposed orbital-window service outputs the gateway passage region, schedule revision and planet simulation time. Simulation authorities validate physical crossing and issue an extraction event. Inventory settles only a successful extraction. A planet-wide pause also stops rotation and window progression. Diagnostics and recovery must remain active to show failures and restore play. These are proposed service responsibilities for R15 interface review.

**L202.** 

**L203.** The new radiation ruling replaces additive subtraction only for the harmful case discussed. It does not establish every positive, neutral or contradictory combination. Full mixed-field balance remains a review item.

**L204.** 

**L205.** Pending design questions include the gateway's physical aperture versus regional corridor, which ships may reach orbit, whether gateways can be attacked or blocked, damaged descent rules outside the window, and manual versus automatic return when the deadline is missed. No answers to these were inferred.

**L206.** 

**L207.** 

**L208.** ## Owner revisions and answers 38-47, November 26

**L209.** 

**L210.** These rulings supersede earlier passages allowing damaged traversal of the outer shell.

**L211.** 

**L212.** - The merged outer radiation shell is impassable outside the gateway passage. Supply crews travel sideways inside the upper atmosphere in smaller atmospheric supply ships, then land or drop cargo at the destination. The trip takes longer. Entry into the atmosphere and recovery of these specialized ships require clarification.

**L213.** - The orbital gateway consists of multiple crystal-built stations arranged in a circle. The exact passage geometry remains open.

**L214.** - Answer 39 approves ascent guidance showing a reachable corridor and estimated arrival time.

**L215.** - Answer 40 requires ships without dropship-capable ascent technology to be carried. Ships are designed for particular operating regions. Energy and thrust alone do not establish orbital capability.

**L216.** - Answer 41 preserves manual control when the window is missed. The pilot returns to the surface.

**L217.** - Answer 42 permits combat during ascent/descent. The actual gateway cannot be touched. All ships in the high-altitude transition share the same plane. Details of station collision and weapon behavior remain unspecified.

**L218.** - Answer 43 explicitly prohibits traversing the outer shell, superseding previous outside-window damage/survival proposals.

**L219.** - Answer 44 tentatively accepts mixed deliveries of replacement ships, ammunition, repair parts and energy, within cargo limits.

**L220.** - Answer 45 requests field-selectable recharge access with example thresholds of under 25 for squad, under 50 for faction, under 75 for fleet and under 99 for allies. Which ship's percentage sets the tier, cumulative eligibility, affiliation relationships and exact cutoff behavior require clarification.

**L221.** - Answer 46 confirms generation cannot keep up with planetary shield drain. Generation continues but stored energy is depleted. Net rates remain balance parameters.

**L222.** - Answer 47 approves a short synchronized countdown before resuming the planet after recovery.

**L223.** 

**L224.** ### Recharge recommendation for owner review

**L225.** 

**L226.** Interpret the thresholds as the supplying ship's remaining stored energy, pending owner confirmation. Use cumulative allowed groups: below 25% squad; 25% to below 50% squad plus faction; 50% to below 75% those groups plus fleet; 75% and above all approved allies. Stop charging an individual recipient at 99% as a separate proposed setting. This interpretation of 99% is a recommendation, not an established owner rule. Preserve custom groups because squad, faction and fleet relationships may overlap without forming one hierarchy.

**L227.** 

**L228.** The pilot selects an access policy in the field. Installed modules still determine equal, nearest-first or farthest-first distribution among eligible recipients. This reconciles selectable group access with the earlier decision to reserve manual individual-ship prioritization for larger multicrew vessels. Recommend an independently adjustable self-reserve cutoff and small hysteresis to prevent rapidly oscillating tiers. Values await approval.

**L229.** 

**L230.** ### Review implications

**L231.** 

**L232.** Lateral atmospheric delivery requires the shared high-altitude simulation to represent travel, interception and cargo release. Validate operating-region and ascent capability in the ship blueprint. The extraction authority accepts successful passage through the gateway only. Atmospheric cargo delivery updates physical custody and contract progress; orbital inventory settlement still requires successful extraction. Test shell rejection, lateral interception, manual aborted extraction, mixed-cargo delivery and synchronized pause/resume. These are proposed checks pending implementation review.

**L233.** 

**L234.** ## Owner answers 48-54, November 26

**L235.** 

**L236.** - 48. Recharge access thresholds use the supplying ship's remaining energy and are adjustable. Group accumulation was proposed but not explicitly resolved in this reply.

**L237.** - 49. The 99% figure concerns supply access. It is not an approved recipient charge ceiling. Exact eligibility at or above the configured highest threshold remains unspecified.

**L238.** - 50-51. Supply designs vary. Expensive ships can perform both atmospheric supply operations and independent orbital transit using appropriate technology. Cheaper atmospheric craft are released from carriers and rely on carriage for return. Both variants are supported in the design. The outer shell remains impassable outside the gateway passage.

**L239.** - 52. Physical supply cargo is dropped into a predesignated area and may be intercepted or collected. Existing contracts continue to govern covered cargo. Exact delivery-completion criteria remain open.

**L240.** - 53. Players may remain on the shared high-altitude plane to escort or ambush supply traffic while sustaining their energy requirements.

**L241.** - 54. The station ring creates a huge opening, miles wide, supporting broad passage. Exact dimensions are unspecified.

**L242.** 

**L243.** Proposed modular contract: a supply mission references a designated drop area, cargo manifest, accepted agreement and delivery state. Module access rules use supplier energy, configurable thresholds and approved relationships. Cargo release, arrival in the area, pickup and orbital extraction are distinct authoritative events so contracts can specify which completes delivery. These are architectural proposals, not additional gameplay approvals.

**L244.** 

**L245.** ## Owner answers 55-62, November 26

**L246.** 

**L247.** - 55. Delivery completion and method are contract-specific. Airdrops have quantity and item-type limits. Heavy items require landing and physical unloading or suffer damage/destruction. The agreement specifies multiple airdrops versus a large landed delivery, along with the completion condition. No universal default completion event was approved.

**L248.** - 56. Owner answered yes to a question offering proportional payment or contract-defined partial acceptance. Partial-delivery handling belongs in the contract; a universal proportional-payment default remains unconfirmed.

**L249.** - 57. For supply jobs, the requester makes a deposit and the delivering player purchases the supplies using that deposit. Deposit custody, spending restrictions, unused funds and loss allocation remain open.

**L250.** - 58. The requester may propose a new drop area; the delivery pilot must accept the change.

**L251.** - 59. Multiple cargo-drop designs exist, including jettison. The cheapest version uses a parachute and can be caught by a ship. If it hits the ground, it crystallizes. This specific ground-impact behavior does not establish the behavior of other pod types.

**L252.** - 60. Recharge-access tiers are cumulative, retaining the groups eligible at lower tiers.

**L253.** - 61. Support contracts may temporarily authorize recipients outside the supplier's normal allowed groups. Whether that authorization overrides energy-reserve cutoffs remains unspecified.

**L254.** - 62. Fleet means a clan of players in the social/access system. Use 'personal ships' or 'personal ship roster' where earlier prose meant one player's collection of ships. Clan membership alone does not establish permission to control another player's ships.

**L255.** 

**L256.** ### Proposed contract and cargo interfaces for review

**L257.** 

**L258.** Record the accepted cargo manifest, permitted delivery methods, drop or landing area, partial-delivery terms, requester deposit and pilot acceptance of amendments. Validate item mass/type and cargo-release limits against the chosen drop equipment. Physical arrival, interception, damage, unloading and crystallization are simulation events. Contracts evaluate those events against the accepted agreement. Inventory and wallet authority record purchases, custody and payment with stable operation IDs so replay cannot repeat a purchase or payout. These interfaces are proposals pending R15 source validation.

**L259.** 

**L260.** Recommended deposit design for owner review: reserve funds for the accepted supply manifest, allow the supplier to make eligible purchases against it, return unused funds when the job closes, and account for the delivery fee separately. Owner has not yet approved these restrictions or the loss policy. Default partial payment, diversion/theft, crash losses and recovery rights still require decisions.

**L261.** 

**L262.** ## Owner answers 63-70, November 26

**L263.** 

**L264.** - 63. Approves server-held purchase funding restricted to the agreed supplies.

**L265.** - 64. Partial delivery is acceptable only if it can be in one load. The exact meaning of this condition remains open. Owner raises reimbursement when a supplier is shot down.

**L266.** - 65. Loss and reimbursement rules must be contract-dependent. Owner requests an initial contract design pass.

**L267.** - 66. Delivery-fee reservation and release behavior is delegated for recommendation.

**L268.** - 67. An agreed airdrop fulfills its delivery obligation when correctly dropped within the designated area. Recipient absence, death or failure to catch the cargo does not invalidate that completed delivery. Subsequent ground crystallization of an uncaught cheap container does not reverse fulfillment. This supersedes the earlier suggestion that crystallization automatically fails an airdrop contract. Other delivery types retain their own completion conditions.

**L269.** - 68. Orders may specify primary, secondary and tertiary acceptable items. For power cells, lower-grade replacements may use a quantity sufficient to supply the equivalent ordered energy. If no acceptable item can be purchased, the applicable order is void. Whether one unavailable line voids a whole multi-line contract remains open. Unlisted substitutions still need an agreed amendment.

**L270.** - 69. Contractually guaranteed energy takes priority over ordinary supply controls. Contracts can supersede access and reserve settings within the accepted obligation. Allocation among conflicting contracts remains open.

**L271.** - 70. Permission to control another player's ships is a unique fleet-operation or mission permission, outside contracts. Clan membership does not grant it automatically.

**L272.** 

**L273.** ## Contracts first pass for owner review

**L274.** 

**L275.** Status is a proposed modular design informed by the owner rulings above. Defaults and commercial terms in this section are recommendations unless explicitly marked as approved. This is an in-game rules design.

**L276.** 

**L277.** ### Agreement and version

**L278.** 

**L279.** Each agreement records parties, operation type, cargo or energy quantity, location and deadline, permitted method, completion evidence, purchase budget, service fee, alternatives, partial-delivery terms, loss coverage, cancellation and amendment terms. Both parties accept the same version. Later changes require acceptance by affected parties and apply prospectively. Server-confirmed completed obligations retain their original terms. A plain-language preview explains payment triggers and each party's exposure before acceptance.

**L280.** 

**L281.** ### Funding and procurement

**L282.** 

**L283.** Approved purchase funding is restricted to accepted supplies. Recommend reserving the delivery fee at acceptance as a separate amount so a successful delivery can be paid. Authorized purchases debit the reserved budget and create identified cargo lots. Each order line has an ordered fallback list, price cap, condition and quantity basis. The power-cell example uses total usable energy, with physical cargo capacity checked for the larger quantity of smaller cells. Only preapproved alternatives can be selected automatically. No acceptable purchasable option leads to a void outcome for the scope specified in the contract and return of unused reserved funds. Purchased cargo already in transit requires the contract's cancellation/recovery terms.

**L284.** 

**L285.** ### Delivery and payment

**L286.** 

**L287.** Airdrop, landed unloading, transfer, extraction and energy supply each have their own completion event. For the approved airdrop rule, the server verifies agreed cargo, equipment, quantity and designated drop area at the agreed delivery event. Recipient pickup is unnecessary for that contract type. Landed delivery requires physical unloading if specified. Extraction requires successful entry into orbit. Energy supply counts energy actually transferred. A contract can contain several delivery lots, each with its own quantities and completion evidence. Partial-payment permission and allocation are explicit fields; the owner's one-load qualification requires clarification before a default is selected. Recommendation is to release the reserved fee against fulfilled lots and retain the remainder until the agreement ends.

**L288.** 

**L289.** ### Loss and reimbursement

**L290.** 

**L291.** Recommend configurable clauses for cargo loss, carrier damage/destruction and delivery-fee guarantees. Each clause specifies qualifying events, beneficiary, payer, payout cap and funding source. Options include customer-carried cargo risk, supplier replacement obligation, and separately funded carrier-loss coverage. As an initial proposed template, the requester bears the cost of cargo bought from their deposit, the pilot bears their own ship risk, and fulfilled delivery earns its fee. Parties may negotiate funded compensation for a shot-down pilot or a guaranteed attempt fee. This template is unapproved.

**L292.** 

**L293.** Reimbursement moves funded credits according to accepted terms. It does not automatically recreate cargo or ships. Server destruction evidence triggers the loss clause once, and later salvage/recovery uses the agreement's recovery rights to avoid settling the same value twice. Intentional destruction and self-destruct eligibility must be explicit policy fields. A failed attempt can close a contract, leave replacement delivery due, or permit retry according to its terms.

**L294.** 

**L295.** ### Guaranteed energy and permissions

**L296.** 

**L297.** Accepted guaranteed-energy obligations outrank ordinary access tiers and reserve preferences for the promised quantity and duration. Recommend reserving available energy capacity when accepting an obligation and rejecting incompatible overlapping guarantees. Physical depletion, destroyed emitters, lost range and outages produce recorded interruptions evaluated by contract terms. The system cannot transfer nonexistent energy. Fleet/mission permissions independently govern ship control and can reference operation participants without being granted by a commercial contract.

**L298.** 

**L299.** ### Service boundaries and bus evidence

**L300.** 

**L301.** Contracts owns accepted terms, amendments, obligation progress and settlement instructions. Inventory/wallet owns funds, cargo identity and durable receipts. Simulation owners certify physical release, unloading, capture, destruction, extraction and energy transfer. Market/procurement checks available items and executes authorized purchases. Fleet/mission authority owns control permissions. These proposed boundaries must be reconciled with actual R15 interfaces before integration.

**L302.** 

**L303.** Each operation carries contract ID, version, lot/obligation ID, operation ID, authoritative simulation tick and trace ID. Stable operation IDs make retrying a purchase, drop or settlement produce one result. Reserve state stays pending until the owning ledger acknowledges it; recoverable failures resume from recorded state. Bus history links request, validation, reservation, purchase, physical event and settlement with queue and processing durations. Contract deadlines tied to play use planet simulation time during the approved planet-wide pause.

**L304.** 

**L305.** ### Acceptance cases and rollback

**L306.** 

**L307.** Planned checks: a valid drop pays even when the recipient is absent and the cargo later crystallizes; a heavy item released contrary to terms fails the relevant obligation; an approved fallback supplies equivalent energy within budget and hold capacity; unavailable alternatives void the configured scope; shot-down cargo and carrier settle according to separate funded clauses; guaranteed recharge overrides ordinary cutoffs for the accepted quantity; fleet control remains permission-gated; replayed events pay once; a service restart resumes a pending purchase without a duplicate debit.

**L308.** 

**L309.** Proposed rollout is a selectable contract ruleset with version-pinned active agreements. Rollback disables new acceptance under the new ruleset while an existing compatible handler finishes or resolves already accepted obligations. Pending funds, cargo and obligations remain auditable. Source validation and runtime checks are pending.

**L310.** 

**L311.** ## Owner answers 71-76 and live procurement revision, November 26

**L312.** 

**L313.** - 71. Owner requests the relevant thread context and a recommendation before deciding partial delivery, and asks whether contracts need a worker. No partial-delivery rule was approved by this question.

**L314.** - 72. Loss reimbursement mainly concerns the pilot's ship. Owner proposes a requester-set maximum ship reimbursement amount. Recommend recording that cap explicitly for pilot acceptance and funding it separately from cargo and delivery fees.

**L315.** - 73. Orders are live and display available supply. The requester buys and reserves supplies immediately, assigns Bob in the agreement, and authorizes Bob to collect those identified items under the requester's account and deliver them. This supersedes the earlier deposit-funded supplier purchasing workflow. Pickup authority should be limited to the accepted reserved cargo. It does not give Bob general account access. Accepted fallback preferences remain relevant if supply changes before purchase confirmation.

**L316.** - 74. Ship-loss eligibility exclusions are delegated. Proposed initial coverage excludes self-destruct and deliberate destruction attributable to the covered pilot; qualifying combat loss is server-evidenced. Jettison and release are assessed against the chosen delivery or loss clause. Authorized airdrops are valid operations. Coverage edge cases remain explicit selectable terms.

**L317.** - 75. Airdrop completion is judged by where cargo is released. The accepted method, cargo, quantity, area and deadline must be satisfied. Subsequent drift, missed catch and ground crystallization do not reverse completed release-based delivery.

**L318.** - 76. Tentatively accepts proportional payment for actual guaranteed energy delivered and refund of the unearned reserved remainder after an unrecoverable interruption. Record as a proposed default subject to contract terms.

**L319.** 

**L320.** ### Decision brief for question 71

**L321.** 

**L322.** Confirmed context: requesters may specify multiple airdrops or one large landed delivery; airdrops have item and capacity limits; heavy items need landing/unloading; recipient absence/death does not invalidate a valid release; cargo may be intercepted or destroyed before delivery; different items and approved substitute quantities may have different capacities and values; latest procurement gives the requester paid, reserved stock with delegated pickup; ship-loss reimbursement is a separate negotiable obligation; all completion and payment terms are agreement-specific. The one-load qualification from answer 64 remains unresolved.

**L323.** 

**L324.** Recommendation: make each planned load a delivery lot with a specified cargo manifest, method, destination and fee share. Choose 'divisible' or 'complete lot required' per lot. A divisible lot pays the fee assigned to successfully delivered items/quantities. A complete lot pays upon delivery of the full accepted set. Weight fee shares by agreed line-item value or explicit fee allocation; avoid assuming that eight heterogeneous containers equal 80% of the job. Multiple planned trips use separately agreed lots under the same live contract. The same cargo identity can fulfill its assigned obligation once. Replacement cargo is assigned explicitly after a loss.

**L325.** 

**L326.** Illustrative proposal: requester buys ten identical power cells and reserves a 100-credit delivery fee for one divisible airdrop. Bob releases eight correctly inside the area, then loses the last two when shot down. The completed portion earns 80 credits. The remaining 20 follows the retry/close terms. The requester's loss is the two undelivered cells already purchased. Bob's ship reimbursement is evaluated separately under the accepted coverage and cap. A complete-lot agreement has its own explicit consequence for delivering eight and losing two. No example amount is an approved game balance value.

**L327.** 

**L328.** ### Live order behavior proposed for review

**L329.** 

**L330.** Display availability live, but confirm purchase only when authoritative stock allocation, debit and cargo reservation succeed consistently. An assigned pilot receives scoped pickup authorization for those cargo lots. Before acceptance the requester can revise the offer. After acceptance, live status keeps updating; changes to destination, quantity, payment, risk or cargo require the affected pilot's agreement. Completed work retains its accepted terms. Cancellation releases pickup authority and settles reserved/purchased items according to their actual location and the accepted cancellation terms. An item shown in stock can be sold before checkout; the server then offers only preauthorized alternatives or reports that purchase failed, without a duplicate debit.

**L331.** 

**L332.** ### Contracts service recommendation

**L333.** 

**L334.** Use an independently deployable server-side Contracts service with explicit APIs, durable state and bus consumers. Begin with one active contract processor and recovery capability. R15's two combat simulation workers continue owning physical simulation. Contracts evaluates agreements and emits settlement instructions. Inventory/wallet owns purchases, reservations, custody and credits. Simulation owners emit accepted release, unloading, transfer, destruction and extraction evidence. Fleet/mission permissions own ship-control authorization.

**L335.** 

**L336.** Contract ownership is one active writer per agreement. Every request carries an operation ID; physical evidence carries event ID, authoritative tick and contract version. Record the consumer position and resulting obligation update durably so replay produces one transition. Settlement requests have stable IDs and ledger acknowledgements; an unacknowledged request stays pending and can be retried without a second payout. During recovery, prevent two processors from committing the same agreement. Later capacity can partition agreements by contract ID while preserving ordering within each agreement. These are proposed implementation constraints pending R15 source review.

**L337.** 

**L338.** Keep per-frame motion and aiming on simulation workers. Guaranteed energy is authorized through a versioned local grant and accounted for through authoritative transfer records, with bounded reporting and recovery behavior to be designed. Avoid one synchronous contract request for every ship each frame. Bus diagnostics expose contract/version, operation, lot, owner, arrival/departure timestamps, wait/processing duration, retry and settlement receipt. Preserve the existing owner-approved planet-wide Weather pause separately from the pending contract-only outage policy.

**L339.** 

**L340.** Proposed tests add a stock race at checkout, pickup restricted to reserved lots, contract amendment during transit, partial delivery followed by ship loss, repeated destruction evidence, and restart between a payout request and its ledger acknowledgement. Rollback keeps active agreements pinned to their accepted rule versions. This is documentation only; implementation and runtime verification remain pending.

**L341.** 

**L342.** ## Owner correction to question 71, November 26

**L343.** 

**L344.** For a single-load contract, the delivery fee is all-or-nothing. A genuine tracked delivery attempt earns the full agreed fee even if delivery fails. It is not prorated by the fraction of cargo successfully delivered. This supersedes the proposed ten-cell/eight-delivered example and the proposed single-load partial-payment default above. A successful delivery is sufficient evidence of an attempt. The owner relies on recorded delivery activity to verify unsuccessful attempts. The exact qualifying criteria and payment timing require definition. This ruling does not approve a specific multi-load payment schedule or change the separate guaranteed-energy metering rule.

**L345.** 

**L346.** Ship-loss reimbursement remains a separate obligation with the requester-set maximum accepted by the pilot. Earning a delivery fee does not itself establish entitlement to ship reimbursement or refund purchased cargo. Owner reiterates modularity and scalability as requirements.

**L347.** 

**L348.** Proposed architecture: simulation authorities produce shipment and attempt evidence; a versioned attempt policy evaluates the agreed conditions; Contracts records one fee entitlement for the load; Inventory/wallet settles it once using a stable operation ID. Attempt policy is a replaceable module within the Contracts service initially. A module boundary does not require a separate process. Record authoritative pickup, departure, route progress, release, interception, destruction and cancellation as relevant evidence. Attempt evaluation is event-driven, with periodic bounded progress records where necessary. High-frequency movement remains in simulation.

**L349.** 

**L350.** Scale contract processing by assigning each contract to one active owner and partitioning by contract ID. Preserve event ordering within a contract, recover from persisted progress, and reject stale-owner commits. Bus diagnostics connect attempt evidence, policy version, entitlement and payment receipt. Planned checks include unsuccessful qualifying attempt paid in full, successful delivery paid in full, unqualified cancellation unpaid under its agreed terms, repeated evidence producing one fee, and ship coverage evaluated independently. Eligibility criteria and timing remain review items; tests are pending.

**L351.** 

**L352.** 

**L353.** ## Detailed Implementation Plan

**L354.** 

**L355.** # Circular Drop integration proposal for owner review

**L356.** 

**L357.** Latest owner rulings and proposed architecture are in Master-interview.md, indexed to answers 1–72. The real game is one continuous shared planet with live drop-in battles. Circular Drop is a team-configurable, closed-lobby vertical slice. The standalone carrier test cannot export assets. In the real game, successful extraction across the upper atmosphere transfers ships and materials to orbit. Opening orbital menus and settling extracted cargo are distinct events.

**L358.** 

**L359.** ## World persistence, player economy and service outages

**L360.** 

**L361.** Owner decisions, November 25. A drop at a new location encounters new crystals. Returning to the same location restores the crystals left there, including wreck crystals. Live-world assets persist. Standalone modes without evacuation keep test assets isolated; only successful upper-atmosphere extraction transfers live units or materials into orbit. If Contracts or Inventory goes offline, surface combat continues and affected extraction payouts wait for the service to recover.

**L362.** 

**L363.** Proposed implementation and acceptance tests:

**L364.** - Key battlefield state by persistent location. Release idle simulation workers and restore the location on demand. Mine out one crystal, leave a second intact, visit a new location, then return after a worker restart. Verify the first stays depleted and the second is still present.

**L365.** - Track live holdings by UID and physical location. Test that a standalone asset cannot enter orbital inventory and that one live ship cannot be deployed twice.

**L366.** - Record the authoritative extraction manifest durably before acknowledging it. Deliver the pending settlement through NATS on recovery. Contracts resolves recipients before Inventory posts the award. Retry the same extraction ID after a lost reply and verify exactly one payout while unrelated combat keeps ticking. A lookup failure must never trigger the default contract.

**L367.** 

**L368.** ## November 25 owner rulings from the seven-question review

**L369.** 

**L370.** 1. After dropship departure the player may abandon remaining ships and return to orbit. Another player can pick them up before abandonment. Choosing abandonment self-destructs the remaining ships and ends pickup eligibility. The player may self-destruct their ships at any time. Once the player leaves the surface, they cannot return to that sortie. Market access still opens at dropship departure.

**L371.** 2. An unpowered surface ship crashes into the planet and crystallizes. This is an energy-depletion outcome, distinct from an unattended powered ship drifting.

**L372.** 3. Initial mining yields minerals. The weapon-style mining cone drains crystal health most strongly at its center. Wrecks crystallize on impact. A depleted crystal despawns. The original component-per-threshold proposal is superseded for the initial mode. Mineral quantities, recovery percentage by beam type and simultaneous-miner accounting remain tuning questions. Preserve the earlier 50% wreck-material rule pending a decision on how beam-specific percentages interact with it.

**L373.** 4. The earlier universal salvage rule is superseded. The owner intends Circular Drop to feature Rooks, either every ship or at least every other ship. Exact roster and other salvage-capable classes remain open. Wreck eligibility is immediate and independent of faction for capable ships, including under fire.

**L374.** 5. Radiant Warfront is understood as an earlier name for Amann Assault. Directional Front is a separate game; the historical handoff describes a land RTS. The specific territory-game comparison is a recollection. Current Amann Assault control is one ship at a time. Retain multi-ship selection as an option for later server-side enablement. Requiring a command module is a proposal.

**L375.** 6. Ships and parts vary in size. Larger ships support larger parts. Each hull has its own outline and ships must physically fit their hangars. Candidate nesting: small craft in small hangars installed in larger hulls, medium craft in medium bays installed in large hulls. Specific part tiers, multi-launch behavior and the interpretation of the historical 10×7 cavity are unconfirmed.

**L376.** 7. On disconnect the ship flies to the edge of its sphere and turns around. AI takeover, a circling module and a possible one-per-fleet AI limit are proposals. Any AI assistance runs server-side. Autonomous shooting is parked.

**L377.** 

**L378.** On-planet fleet-building mode (owner decision, November 25): Each player starts with one miner, mines minerals on the surface and spends them there to build additional ships during the same match. The entire mode takes place on the planet and includes a shipbuilding carrier. The owner identified the carrier when asked what builds the second ship. DECISIONS.md section 17 also records that the carrier manufactures ships. The miner must physically dock inside the carrier to unload its mineral cargo. Only delivered minerals are available to the carrier for ship construction. Each player has their own carrier, including in team play. Destroying the enemy carrier wins a one-on-one match immediately, even if enemy ships survive. In a 2v2 match, both enemy carriers must be destroyed. After the first carrier loss, its owner can keep piloting their surviving ships while their teammate's carrier is active. Destruction of the second enemy carrier wins immediately, even if other enemy ships survive. The exact launch position remains open. Build costs and construction times remain open. Circular Drop has its own orbital trading, building and synchronized redeployment rules.

**L379.** 

**L380.** Circular Drop owner decision, November 25: After a player's dropship leaves, that player can buy, sell and build in orbit while others continue playing on the surface. The next Circular Drop launches all participating players together only when everyone is ready. Departure alone does not establish readiness. Proposed acceptance test: let one player extract and build while another keeps mining. Verify that the first player cannot drop early and that the next simultaneous insertion can proceed once everyone is ready.

**L381.** 

**L382.** Proposed mining configuration: set recovery efficiency per beam type on the server and tune it separately from the rate of crystal-health drain across the cone. No numerical values approved.

**L383.** 

**L384.** Fleet-builder evidence: DECISIONS.md §23 and historical prototypes/02-combat/sim.js:327 describe a budgeted roster of whole ships. The standalone Amann_Assault_Offline_Phone_Preview.html instead defines 20 named reusable block types with compatible sockets and supported mass, including a four-craft hangar. REVIEW_FLAGS.md CON-19 calls a separate build an 18-block builder and describes a 10×7 multi-cell bay. These descriptions do not establish an 18-ship cap, a universal grid, or simultaneous launch.

**L385.** 

**L386.** 

**L387.** ## Dropship departure and trading

**L388.** 

**L389.** Owner decision, November 25: Contracts run on the server. When a player's dropship departs, that player can immediately begin selling materials and buying items. Ships left on the surface remain in the match and eventually run out of energy. Only cargo actually extracted on the departing dropship enters contract settlement. Server-side contract terms determine who may receive that material.

**L390.** 

**L391.** Proposed acceptance test: leave one ship and its cargo on the surface, then depart with a separate load. Verify market access at departure while the worker continues simulating the surface ship's energy. Verify only the departed cargo is allocated by Contracts and a repeated departure message cannot credit it twice. At zero energy the surface ship crashes and crystallizes.

**L392.** 

**L393.** ## Salvage ownership at extraction

**L394.** 

**L395.** November 25 owner clarification: On successful extraction, submit the salvage on the actual extraction manifest to Contracts first. Applicable accepted salvage terms determine the recipients and amounts. With no applicable salvage contract, the default contract awards all recovered material to the extracting player. The original salvager can differ from the extractor. The 50% component recovery rule sets the material quantity before distribution.

**L396.** 

**L397.** Proposed interface: Contracts returns the allocation and rule version. Inventory commits that allocation once per extraction receipt. Test A salvaging and B extracting, both without a special contract and with accepted delivery terms. An unavailable contract lookup is pending, never evidence of a default entitlement.

**L398.** 

**L399.** Decision basis: November 25 owner handoff, Current Gameplay Priority and Performance and Token Discipline. Implementation anchors: start-two-workers-experimental.bat, R15_README_FIRST.md §§ Module switches, Integration, Scope and Verify, architecture handoff §§ 2–4. This sequence is proposed. No module names below constitute registered NATS subjects.

**L400.** 

**L401.** | Rank and dependency | Authoritative state owner; input → output | Acceptance test | Rollback point |

**L402.** |---|---|---|---|

**L403.** | 0. Certify original | Original distribution owns code identity. Pin ZIP SHA-256, member hashes, Node, GPU driver, browser version, launcher, match settings and machine configuration. Capture original match and preview separately. | Launch original game with four human fleet controllers and exactly two workers. Capture input latency, worker ticks, frame times and bus volume. Run original suites in disposable data directory. Record identical settings for comparison. | Retain unmodified distribution, database backup and boot commands. Reject an unidentified baseline. |

**L404.** | 1. Establish contracts on the existing bus, after 0 | Gateway accepts authenticated fleet intent. Conductor orders work. Existing authoritative worker owns each entity. Observe sender, subject, consumer, schema version, tick, entity owner and delivery semantics for an actual command and its frame. | Compare original vs observation enabled and disabled. Trace one cross-worker combat action. Demonstrate only one writer. Reject stale owner or repeated command. Disable observer midmatch; four clients retain control. | Disconnect observer. Restore launch configuration. No schema or database migration. |

**L405.** | 2. Admit an optional Circular Drop match, after 1 | Proposed mode coordinator owns match configuration and insertion schedule. Existing combat authority creates and simulates entities. Input: lobby/mode selection, admitted fleet manifests, selected unload rule. Output: one insertion authorization per fleet at a common simulation boundary. | Original modes with flag off reproduce baseline. Exercise four simultaneous fleet entries across two workers including late, duplicate and disconnected participants. UI exposes rule before committing fleet. | Deny new Circular Drop matches, finish/drain admitted matches; revert flag. |

**L406.** | 3. Physical unloading and touchdown, after 2 | Assigned combat worker owns carrier transform, passenger roster transition, landed ship and damage; cross-worker decisions ordered at the conductor boundary. Input: scheduled insertion, bay contents and unload action. Output: onboard → released state, wreck/loss events and authoritative snapshots. | In unrestricted mode observe ordered physical exit without forced minute delay. In timed mode release first at time zero, second no earlier than 60 simulation seconds. Shoot on touchdown. Destroy an occupied dropship on an unload boundary; reconcile every passenger exactly once. Verify both clients see the same outcome. | Drain mode, retain checkpoint with tick/roster. Restore prior mode and replay accepted commands only after fencing the old writer. |

**L407.** | 4. Components and contested salvage, after 3 | Existing combat worker owns wreck position, eligible components and adjudicated salvage attempts. Proposed durable inventory authority alone credits material against a component identity and unique operation. Clients submit intent and render progress. | Two fleets claim one component at once under fire. Test capable and incapable ships, including the Rook. A capable ship may begin immediately on any wreck. Verify one consumption, one credit of 50% material value. Resolve odd values/rounding before committing schema. Restart during reservation/commit and replay request. | Stop new claims, reconcile in-flight operations against receipts, retain wrecks and balances, revert feature admission. Never undo a completed credit by restoring a stale DB. |

**L408.** | 5. Individual extraction and orbit settlement, after 4 | Combat owner freezes an extracting player's eligible cargo/ship condition at the extraction boundary. Persistent settlement owner records reservation, transfer and receipt atomically. Input: authoritative extraction result; output: credited station inventory once. Remaining fleets continue simulation. | Extract one player while three continue; concurrent hit/claim, lost acknowledgement, reconnect and two submissions yield exactly one reproducible manifest and receipt. No local preview reward enters the live world. | Pause new settlements, keep frozen manifests and receipts, reconcile by operation ID before reopening. |

**L409.** | 6. Visual and performance acceptance, after 2–5 | Original GPU renderer consumes authoritative snapshots; UI owns only presentation and intent. Include unload order/countdown, touchdown vulnerability, contested claim result and per-player extraction status. | Four-client paired comparison on identical hardware, also on the least capable supported client; enable/disable each new layer. Verify rendering remains on the original GPU path and no second physics loop runs. Owner approves tolerances and new descent artwork separately. | Disable mode or visual layer. Preserve original multiplayer launcher, render path and individual ledger receipts. |

**L410.** 

**L411.** ## Open contract decisions

**L412.** 

**L413.** Specify ordering for simultaneous destruction/release and claim/destruction/extraction; no passenger may exist aboard and on the surface at the same tick. Determine the clock and pause behavior for the 60-second rule; simulation time above is a proposal. Define salvage rate, range, rounding, interruption semantics, and dual-purpose ship statistics. Owner approval of immediate eligibility does not determine any of those values. Simultaneous insertion does not require all ships to unload simultaneously. Normal descent remains behind its own visual review.

**L414.** 

**L415.** Weather, sensor contacts, relays, multicrew stations and altitude layers reserve future interfaces only. No changes to worker count, conductor replacement, or new independent game are proposed. Code adoption remains held until source identity, precise contracts, performance receipts and independent review findings are reconciled.

**L416.** 

**L417.** ## Disposition after independent review

**L418.** 

**L419.** The decisions below refine the ranked rows above. The original Goldfish reports retain their findings against the first draft. Acceptance tests remain unexecuted.

**L420.** 

**L421.** | Findings | Decision for the reviewed proposal |

**L422.** |---|---|

**L423.** | GAME-01 | Corrected the game bible to the owner's exact scope: players may extract individually. Test dropship departure while the same player's remaining surface ships consume energy and other players continue. |

**L424.** | GAME-02, GS-03 | Proposed custody: an accepted claim consumes the wreck component once and creates carried material aboard the claimant. The station balance changes only on successful extraction. Write the authoritative outcome and its pending transfer durably together. Deduplicate the ledger by component/disposition and stable operation ID. On a lost acknowledgment retry the same operation; after carrier loss prohibit station credit and reconcile field cargo by the approved loss rule. Test a 20-value part → 10 carried → 0 station before extraction → 10 station once on success. |

**L425.** | GAME-03, GS-02 | Pin match version, participating workers, input cutoff, epoch, committed tick and ordering. Pause the affected encounter if an acknowledgment is missing. Test three actual hull exits in each setting; on the timed path verify immediate first release and the 60/120-second boundaries on the agreed clock. Destroy the carrier between and at releases. Count every ship still aboard as lost and preserve released ships. Verify rejoining clients agree. |

**L426.** | GAME-04 | Derive recoverability and material from actual mounted instances. Use two same-class ships with different builds; reject absent parts and reconcile each recovered component with its own build record. The first test can use existing loadouts. |

**L427.** | GAME-05, GAME-06, GS-01, GS-06 | Check broker readiness, exclusive worker subscriptions, four separately bound seats, real GPU selection and the original switch-ship/steer/fire loop. Compare matched dense and quiet scenes with overlays on, including an occupied touchdown and reconnect. Use Baseline.md for the exact procedure. Predeclare acceptable tails before viewing comparative results. |

**L428.** | GS-04, GS-05 | Pin capabilities at admission, retain accepted work during drain, fence stale writers, and test restart during a pending receipt. Roll back to a matching binary, schema, checkpoint, input cursor and receipt watermark on isolated state. Reconcile committed live transfers before routing traffic. |

**L429.** | GAME-07 | Give normal descent its own owner-reviewed design sequence: configured ship, approaching live destination, camera scale, horizon, transition to original surface combat and input continuity. Circular Drop approval does not approve this sequence. |

**L430.** 

**L431.** The two domain reviews produced 13 findings. Corrections are documentation proposals awaiting owner review and implementation evidence. The reviewed architecture has not qualified for integration or passed a second independent audit.