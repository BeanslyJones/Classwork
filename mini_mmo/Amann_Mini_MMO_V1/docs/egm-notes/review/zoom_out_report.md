> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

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
