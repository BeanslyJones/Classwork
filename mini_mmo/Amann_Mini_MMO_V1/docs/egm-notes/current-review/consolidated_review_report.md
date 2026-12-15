> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Amann Assault — completed Elephant–Goldfish review

November 26, 2026, owner timezone.

## Result

**All five stages completed, with ten fresh-context reviewer passes. The implementation plan did not pass readiness.** The architecture should remain centered on original R15, explicit bus contracts, modular authority and independently scalable workers. The immediate problem is that the handoff gives requirements and acceptance goals without enough concrete decisions to implement them consistently.

No game source or target-document edits occurred during this review. The two unfinished circular modules remain unconnected candidates. Their presence is not proof that dropships, mining, extraction or orbit now work. Review completion is not permission to call Playtest01 a completed vertical slice.

## Protocol and evidence

The cloud-exposed workflow was available but its supporting files could not be resolved. The complete official repository was retrieved from `https://github.com/google/elephant-goldfish-model` and pinned at `46933754e63c0424daa9c270d7e0734245d79560`. Its complete workflow adds an inventive-catalyst reviewer to stage 5, producing ten passes rather than the nine described by the earlier cloud instructions. The canonical definitions, standards, execution guide, license and hashes used here are preserved in [protocol](protocol/PROVENANCE.json).

Preset: uninterrupted, single pass per reviewer; stage order 5 → 6 → 7 → 8 → 9. This run did not invoke the interactive multi-round convergence workflow and does not claim two clean rounds. Every reviewer was spawned with `fork_turns: none`, received absolute persona/standard paths and returned explicit read receipts. Stage 6 received only its persona and the target, with no supporting context. Stage 8 also received the prior stage reports. The other stages received the five linked context records listed in [checkpoint.json](checkpoint.json).

Fresh context excludes parent conversation; it does not prove isolation from host instructions, filesystem access or configured memory. Reviewers were instructed not to retrieve memory/history and not to edit or run code. Read-only behavior was instruction-enforced, not a separate permission sandbox. All ten reported complete required reads. No reviewer failed or was counted as clean because of a missing report.

Target: [HANDOFF.md](../../HANDOFF.md), 130 lines. Feature scope 1–117; implementation scope 118–130. Target SHA-256: `889a0143c91241f27cddf66d92f87001d6608549999c9f72f1a62db592b21880`. It remained frozen throughout. Hash comparison also confirmed no changes or additions among 144 checked `.js`, `.html` and `.bat` files; see [source-hashes.json](source-hashes.json). No runtime, multiplayer, browser, benchmark, crash-recovery or Windows release test ran during this review.

## Completed stages

| Stage | Reviewers | Completion and outcome | Report |
|---|---|---|---|
| 5 — initial zoom-out | Skeptical architect; inventive catalyst | Both completed. One Major, one Nit. Catalyst: **No false compromise detected**. | [Zoom-out](zoom_out_report.md) |
| 6 — comprehension | Naive reader | Completed. Correct broad reconstruction; two Major reference/scope gaps. | [Comprehension](comprehension_report.md) |
| 7 — critique | Design; structural; style | All three completed. Three Major entries, including one duplicated issue, and three Nits. | [Critique](critic_report.md) |
| 8 — intermediate zoom-out | Fresh skeptical architect | Completed. Two Major carry-forwards and one Nit; no applied repairs assumed. | [Reassessment](intermediate_zoom_out_report.md) |
| 9 — implementation readiness | Readiness; codebase details; fresh style | All three completed. Nine Major entries and two Nits. **Readiness failed.** | [Readiness](implementation_readiness_report.md) |

There are 24 raw finding entries: 17 Major and seven Nit, including overlaps and carry-forwards. No formal reviewer labeled a finding Blocker. Nevertheless, Major findings fail the applicable readiness standard. Supplemental source audits separately identified P1 candidate-code defects; those are not counted as formal stage findings.

## Consolidated action list

### A1 — Major: name the exact baseline and minimum slice

Identify the playable R15 launcher/configuration and reference commit, distinguish the separate local-sortie preview and Task012 comparison, and state the archive-provenance limitation directly. Original-labelled and integrated archives were byte-identical; their names do not prove separate pre-integration provenance.

List the initial radiation types/order and enabled core/native/emitter cases. Include same-native starts, successful orbital arrival before window closure, manual return after missing the window, and coherent simulation/rotation/window pause. Existing local insertion alignment is not the shared extraction-window authority. Undefined field combinations must either be excluded from admission or resolved before their dependent tests; do not silently invent the missing composition table.

**Closure evidence:** a bounded slice configuration and reference map, with expected results immediately before/at/after window closure and during pause. Settled 50% wreck conversion and 17% harmful effectiveness are not reopened.

### A2 — Major: choose and document the durable command/ownership protocol

Compare viable retained-R15 approaches, including a durable stream with checkpointed consumers and an authoritative database journal/outbox. State compatibility, replay, coordination and operating-cost trade-offs. Compare initial co-location with separate cargo deployment without implementing both just to evaluate them.

Select the acceptance acknowledgement, ordering keys, owner generation, commit destination, checkpoint schema, input cursor, restart handshake and ownership-transfer sequence. Map them to the existing conductor/worker handlers. Core NATS and the existing RAM input queue do not satisfy durable acceptance by themselves; the local sortie's SQLite durability cannot be attributed to the playable two-worker path.

**Closure evidence:** a concrete bus/ownership decision record and message schemas, plus exact expected outcomes for lost acknowledgement, reordered commit, stale-owner commit and worker replacement. Preserve the two-worker regression fixture while supporting additional worker assignments through explicit ownership transfer.

### A3 — Major: finish the lifecycle and simultaneous-event rules

Define states for ship location, pilot participation, menu access, settlement and next-round readiness independently. Select a concrete Rook-equipped manifest and define physical unload clearance, the first/60/120-second release schedule, duplicate commands and pause-clock behavior. Specify ordering between release, damage/death, mining and extraction instead of choosing it while coding.

Disconnection must not silently mean abandonment. Define reconnect identity and what happens when a finished participant never returns to ready up. If the closed test intentionally waits indefinitely, state that limitation and a safe cancellation/reset route that preserves committed outcomes. Otherwise specify the permitted roster-retirement condition. Rescue remains a request/acceptance operation, not implicit authority from clan membership.

**Closure evidence:** a transition table naming owner, preconditions, tick boundary, durable fields and emitted messages, including permanent disconnect and disconnect-after-extraction-before-ready. Engineering can propose the roster policy; a new destructive gameplay rule must not be inferred.

### A4 — Major: specify cargo units, reservation and settlement

Choose mineral units and rounding compatible with the existing integer-item ledger; document fractional beam accumulation, odd-valued wreck conversion and capacity accounting. Define crystal grant/hold reservation/commit/reconciliation and how destruction intersects pending transfers. Pin immutable retry payloads, effect identity and state revisions. Define orbital overflow without silently exceeding finite storage or discarding cargo.

**Closure evidence:** exact balance fixtures for two crystal owners targeting one nearly full hold, the final stock race, lost replies, replay under distinct envelopes, destroyed cargo and extraction near storage capacity. Confirmed unencumbered cargo follows the default extractor allocation; a failed contract lookup stays pending.

### A5 — Major: select the orbit and ledger adapter without importing another game loop

Assess `InventoryStore.operation` as the reusable transaction/receipt primitive. `PersistentMissions.settle` is whole-local-mission behavior, not a drop-in API for extracting one ship while another remains controlled. The orbital UI, loopback persistent host, trusted inventory service and token/seat lobby use different identity and control models.

Select the presentation components and trusted adapter; map session token, seat, actor, hull, hold and extraction IDs. Exclude local mission advancement from the shared battle authority. Explicitly classify the existing unconnected circular modules as retain/modify/exclude candidates before writing another equivalent service.

**Closure evidence:** selected file/API map and command/response schemas, with per-ship settlement, preserved remaining-ship control, isolated test accounts and no second authoritative simulation.

### A6 — Major: provide an executable per-file plan

Replace broad “inspect/define/prove” implementation tasks with a linked plan identifying exact Create/Modify/Delete paths, symbols, migrations, flags, dependencies, tests and phase exit conditions. Each phase must leave the system buildable and testable. Later unspecified work may remain a roadmap, but must not be labeled ready to execute.

**Closure evidence:** a file allowlist and ordered phase plan referencing A1–A5 decisions, with regression fixtures and compatible rollback checks. Keep broad refactoring and new conductors outside scope.

### A7 — Nit: tighten evidence labels and acceptance wording

Distinguish configured behavior, owner observation and executed tests. Replace the vague source-identity caveat with its exact provenance consequence. Remove repeated generic “tests not passed” wording where a concrete status already exists. Replace “safe allocation” and “honest limitations” with observable allocation outcomes and named missing behavior/unpassed checks.

These edits do not close any missing implementation or runtime gate.

## Raw-finding traceability

| Raw finding | Consolidated action | Disposition |
|---|---|---|
| Z5-1 | A1 | Open scope definition |
| Z5-2 | A5 | Open reuse clarification |
| C6-1 | A1 | Open baseline mapping |
| C6-2 | A1 | Open radiation mapping/subset |
| D7-1 | A2 | Open alternatives evaluation |
| D7-2 | A3 | Open disconnected-participant outcome |
| ST7-1 | A2 | Same alternatives omission as D7-1 |
| SY7-1 | A7 | Open evidence-label calibration |
| SY7-2 | A1, A7 | Open explicit provenance wording |
| SY7-3 | A7 | Optional redundant-caveat removal |
| Z8-1 | A1 | Carries forward scope/reference gaps |
| Z8-2 | A3 | Carries forward disconnect gap |
| Z8-3 | A2, A5 | Reuse map; bound alternatives work |
| IR9-1 | A6 | Open file/phase plan |
| IR9-2 | A3 | Open manifest/tick ordering |
| IR9-3 | A2, A4 | Open economic recovery protocol |
| IR9-4 | A1 | Open executable radiation/window fixture |
| CB9-1 | A6 | Same file-boundary gap |
| CB9-2 | A5 | Open UI/identity/settlement adapter |
| CB9-3 | A2 | Open edits to actual playable protocol |
| CB9-4 | A3 | Open transitions mapped to actual lobby/sim |
| CB9-5 | A4 | Open numeric and transaction contract |
| SY9-1 | A7, A4 | Replace “safe” with allocation outcomes |
| SY9-2 | A7 | Explicit release-note contents |

Inventive Catalyst returned no finding; its exact no-false-compromise result is preserved. No finding has been silently dismissed, marked fixed or accepted as a risk. The consolidation groups repeated work without altering reviewer severity. The frozen handoff remains unchanged for traceability.

## Supplemental code defects retained separately

The [two earlier source audits](supplemental-source-audits.md) found concrete failures in the unintegrated candidates:

- `Sim._kill` rejects docked passengers, leaving carrier-loss/abandonment paths incomplete.
- Docked/extracted lifecycle states are unsupported by existing physics, transport and rendering filters.
- Fatal energy drain can still be followed by extraction or a mining grant in the same step.
- Cargo commits lack generation/sequence checks; old responses can regress the projection.
- Extraction bypasses finite orbital storage; beginning a new round replaces persistent crystals.
- Manifest validation can overdraw Rook stock or overwrite duplicate holds.
- Physical unloading uses a timer rather than verified hull clearance; rescue and depleted-crystal presentation remain incomplete.

These are source findings with proposed tests, not observed runtime failures. Preserve their IDs CA-1–7 and GA-1–6 in the supplemental report. They reinforce the need to settle lifecycle and transaction contracts before connecting the modules. The codebase reviewer independently confirmed those files exist but are not imported by the active launch paths; the five-stage run did not certify or adopt them.

## Next action

Produce the bounded module/interface specification and per-file phase plan addressing A1–A6, apply the small editorial changes in A7, and retain the current review as evidence. Most work is delegated engineering, not another broad owner questionnaire. Isolate only actual gameplay-policy gaps, notably next-round roster retirement after permanent disconnect and any undefined field combination the initial slice would admit.

Then run the relevant fresh-context readiness checks on the revised documents before wiring the candidate gameplay into R15. Full insurance, multicrew, forecasts and a production-wide autoscaler need not be implemented to close this slice. A runnable release still requires the separately listed functional, distributed, performance and Windows acceptance evidence.
