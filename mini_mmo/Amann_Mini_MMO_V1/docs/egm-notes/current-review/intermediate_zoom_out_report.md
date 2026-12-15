> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Stage 8 — intermediate zoom-out review

Mode: REVIEW. Target: `docs/HANDOFF.md`, complete file, lines 1–130.

**Disposition: root objective and architecture remain coherent; required scope and lifecycle clarifications remain open.** The frozen target has not incorporated stages 5–7 findings. Their recommendations are proposed mitigations, not completed repairs. No additional Blocker found.

The root problem is completing the missing dropship → mining → extraction → orbit loop inside the preserved combat game. The target correctly rejects a replacement game, separates module ownership from process placement, permits incremental integration, and keeps unresolved supply/insurance policies from blocking independent work. Scalable ownership, durable economic outcomes and recovery are explicit owner requirements; their presence is not itself speculative overengineering.

## Z8-1 — Major: the minimum slice remains insufficiently bounded

**Affected scope:** `HANDOFF.md:60–68,120,124`; carries forward Z5-1, C6-1 and C6-2.

**Evidence:** “Approved minimum radiation/window” still does not enumerate its included behaviors. The owner interview expressly specifies same-native-radiation starts, orbital arrival before window closure and manually controlled return after missing the window (`Master-interview-v15.md:158,191,211–214`). The target includes many broader weather and atmospheric decisions without clearly assigning them to this implementation milestone. It also requires preservation of “original R15” without directly mapping that term to the intended playable reference.

Focused source inspection reinforces the distinction: `prototypes/shared/orbit-navigation.js` implements insertion alignment, including advancement of local mission time; it is not the required shared extraction-window authority. `R15_README_FIRST.md` describes a separate integrated local-sortie preview using a different launcher and presentation. Linking that document alone would not identify the required multiplayer/rendering baseline.

**Simplicity rationale:** An undefined minimum can produce either an unnecessarily broad atmospheric implementation or a narrow loop that passes while omitting settled owner requirements. Ambiguous baseline naming can direct reuse toward the wrong executable.

**Recommendation:** Add one compact milestone boundary and reference map: identify the retained combat launch paths/defaults; distinguish the local-sortie preview and Task012 comparison; name the radiation mapping and supported cases; specify same-native starts, orbital-arrival validation, missed-window manual return and coherent planet/window pause. Explicitly defer broader behavior that is not needed by those cases. Do not require a complete composition table for combinations that the slice does not admit.

**Strongest counterargument:** Historical context contains the answers and the interface checkpoint can refine details. That justifies delegating algorithms; it does not make the included gameplay or preservation baseline sufficiently explicit for a new implementer.

## Z8-2 — Major: the repeatable loop still lacks a disconnected-participant outcome

**Affected scope:** `HANDOFF.md:30,43–48,87,121,123`; carries forward D7-2.

**Evidence:** The next drop requires everyone finished and ready. No rule resolves a participant who disconnects permanently, including after extraction but before readiness. The current `circular-lobby.js` prunes absent members only while open, freezes the roster at boarding, and merely marks connections detached afterward. This source is a useful admission starting point, not an existing completed-round solution.

**Simplicity rationale:** Finishing one sortie without a usable next-round transition does not solve the requested loop. Conversely, adding automatic abandonment or a generalized session-management framework would invent policy or inflate scope.

**Recommendation:** Specify a bounded reconnect/round-reset contract using existing participant identity. Distinguish disconnection from personal departure and abandonment. Define a permitted roster-retirement/cancellation outcome that preserves accepted cargo and settlement, or identify that precise policy as an acceptance dependency. Add the disconnect-after-extraction-before-ready case to the existing lifecycle checks.

**Strongest counterargument:** A closed friend-group test can intentionally wait for everyone. That can be an explicit limitation, provided its safe cancellation/reset outcome is stated. It should not be silently inferred as the required complete lifecycle.

## Z8-3 — Nit: make reuse explicit without expanding the architecture work

**Affected scope:** `HANDOFF.md:89–98,120,123`; carries forward Z5-2 and constrains the proposed D7-1/ST7-1 mitigation.

**Evidence:** `InventoryStore.operation` (`prototypes/shared/inventory/store.js:61–75`) already provides transactional operation fingerprinting, duplicate-result retrieval and event recording. `PersistentMissions.settle` (`prototypes/shared/inventory/mission.js:155–184`) is a whole-local-mission wrapper requiring a safe phase and processing the original manifest; it is not a drop-in API for partial ship extraction and contract-directed allocation.

A focused filename search also found `prototypes/02-combat/circular/cargo-service.js`. Its source uses `InventoryStore.operation`, serializes test-world holds/crystal stock, and records a checkpoint in its transaction. Its provenance, activation and acceptance were not established by this review. It must not be treated as proof that the frozen handoff’s implementation gates are complete, but it is an existing candidate to inspect before creating another cargo module.

**Simplicity rationale:** The stages 7 alternatives findings are valid as unresolved specification work, but their remedy should not become a requirement to implement competing persistence stacks or distribute every module immediately.

**Recommendation:** At the already scheduled interface checkpoint, name the reusable transaction primitive, incompatible lifecycle wrappers and existing cargo candidate. Compare the critical durability options briefly, select or bound the investigation, and record why the chosen route preserves command/recovery semantics. Keep co-location a deployment choice consistent with separately deployable ownership boundaries. Do not implement both alternatives merely to evaluate them.

**Strongest counterargument:** The handoff already directs inspection of inventory APIs and allows co-location. Accordingly, the missing reuse map is a Nit; the independent feature-standard alternatives finding remains open on its own terms.

## Assessment of stages 5–7

| Prior finding | Stage 8 assessment |
|---|---|
| Z5-1; C6-2 | Overlapping minimum-scope issues; consolidate their correction rather than count independent fixes. Still open. |
| C6-1 | Valid reference-navigation gap. Add the precise baseline mapping; do not replace the preserved game with the locally integrated preview. Still open. |
| Z5-2 | Useful bounded reuse clarification. Still open. |
| D7-1; ST7-1 | Same underlying alternatives omission. One short decision record or bounded investigation can address both; no dual implementation required. Still open. |
| D7-2 | Directly affects the repeatable-loop objective. Still open. |
| SY7-1; SY7-2 | Helpful evidence labels and concrete provenance qualification. Still open; do not imply runtime certification. |
| SY7-3 | Safe optional tightening if the remaining acceptance/status qualifications are retained. |
| Inventive Catalyst | No false-compromise finding is consistent with this audit. It does not close other findings. |

No pseudocode, minor-helper design or comparable altitude drop warrants a new finding. The acceptance cases are appropriately concrete because they expose the ownership and lifecycle boundaries. No complete production autoscaler, broad contract service, forecasting system or new renderer is required by this reassessment.

## Read receipts and limits

Read completely: canonical zoom-out persona and standard; checkpoint; target lines 1–130 (SHA-256 matches checkpoint: `889a0143c91241f27cddf66d92f87001d6608549999c9f72f1a62db592b21880`); all five context files; current zoom-out, comprehension and critic reports; project README and R15_README_FIRST.

Focused reuse checks: searches across inventory, orbital navigation, circular lobby, bus adapter, integration module registry and playable conductor; filename search for orbit/cargo/contracts/ledger/journal/lobby candidates. Read the complete circular lobby, orbital-navigation and circular cargo-service files, and the transaction/settlement implementations cited above. Absence of matches in the narrow bus/conductor durability search is not a repository-wide absence claim.

**Required-read failures: none.** Initial combined output truncation was addressed with bounded reads. No edits, tests, services, commits, memory or history retrieval. No implementation or runtime acceptance is certified.

Recommended next step: consolidate the overlapping findings into the minimum-slice/reference statement, disconnected-participant contract and bounded durability/reuse decision, then continue the authorized module/interface work.
