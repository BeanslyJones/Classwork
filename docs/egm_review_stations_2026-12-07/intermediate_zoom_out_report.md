> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Stage 8: Intermediate zoom-out
- **Target:** `docs/STATIONS_IN_BATTLE_DESIGN_2026-12-07.md`, sections 10–12b, not edited since Stages 5–7.
- **Reviewer:** `egm-zoom-out`, on Sonnet. It audited the reports from Stages 5–7.

## Verdict
**Not approved as a build spec. Approved as a direction note after about 8 small edits that add no new machinery.**

The risk is over-building. Sections 10–12 describe a new subsystem before any boarding gameplay exists:
- a boarding worker;
- a sub-bus;
- hand-over commands;
- dedup keys.

Applying every finding from Stages 5–7 would add a protocol layer on top: sequence numbers, resend requests, hysteresis, a watchdog, snapshots and a reserved field. The over-build risk if all of it is applied is **high**.

## Needed now: small edits
1. **One boundary contract.** 12a becomes the only contract: a change-only message per main tick, plus a slow summary for display only. Mark the other lists in sections 10–12 as replaced.
2. **Two ownership sentences.**
   - While a ship is boarded, the boarding world's per-role values replace what the main world computes for that ship.
   - While a seat is attached to a boarding, the main world refuses `crewTake` and `crewLeave` for it.
3. **Problem statement and trigger.**
   - Cite `INTERIOR_DAMAGE_REPAIR_AND_VISIBILITY_2026-11-30.md` section 8. Its Phase 1 keeps the interior in the combat worker; its Phase 2 splits it out only on measured need.
   - Say what measurement triggers the boarding world.
   - Mark 10–12b as "intended direction, not scheduled".
4. **One failure rule.** If a boarding result is late or the worker dies, the main world either reuses the last known values, or forces a "boarding ended" from the last tick boundary. Pick one, and journal it.
5. **One precedence line.** Destroyed beats captured, and captured beats a pilot-station change.
6. **Who ends a boarding.** The boarding world requests it; the main world commits it.
7. **Define terms and name what is reused.**
   - The sub-bus is a subject on the existing bus (`shared/bus.js`, `bus-nats.js`).
   - Name `journal.js` and `operations`.
   - Define "worker", "world" and "sub-bus" together.
   - Cite "MassDrift-style" or drop it.
8. **Trim the 12a list to what `operations` can express.**
   - "Shields" is not a role.
   - "Captured" and "who controls the ship" become separate ship-level events, sent alongside the quality values.

## Defer, decline or move out
- **Distant skirmishes: decline here.** Keep only "nothing hardcodes the worker count" from the HARD RULE. No worker-placement mechanism until a second world exists.
- **Skills rule: move out.** It goes to section 7 or its own decision. "Terminal command" and XP farming wait for the skills redesign.
- **Rounding and hysteresis of capability values: defer.**
- **Sequence numbers and resend requests: decline.** Keep only one line: a full snapshot at boarding start and after a restore.
- **Reserved per-part field: decline.** It is a speculative hook.
- **Server snapping of the walker position: defer to build 57.** Add one sentence now: the server must authorise each sub-bus subscription and check positions.
- **A boarding that began before the restore point: defer** to the rolling-window design.
- **Duplicate key with different content:** keep one line, "refused and flagged".
- **Two data paths in 12b: keep.** Add one sentence giving the reason, which is no server cost when nobody is boarding. Then pick one key for walker state, by seat or by person.
- **Style nits: only if the section is rewritten.**
  - Drop the co-simulation analogy.
  - 4 × 19 ms is 76 ms against a 75 ms tick.
  - Use one status label.
  - "No extra traffic" should read "no boarding traffic".

## The reviewer's own findings
1. **Blocker.** Speculative machinery comes before any boarding exists. Adopt the 2026-11-30 Phase 1 as the default, with 10–12b as a direction that fits it.
2. **Major.** The document doesn't say it reuses the existing bus, journal and `operations`, so a reader assumes new infrastructure.
3. **Major.** 12a promises more than `operations` can carry.
4. **Major.** No line separates what is decided from what is intended. One status line is needed: the owner has decided the HARD RULE and the skills rule; the rest is direction.
5. **Nit.** The sub-step arithmetic, the key format and the 5-second figure are examples; label them as such.

## Main-session note (for the owner)
- **A tension the reviewer can't settle.** On 2026-12-07 the owner said boarding *can* have its own world. The 2026-11-30 decision says not before measurements show a need. The two fit together as a sequence:
  1. Phase 1: the interior stays in the ship's combat worker while boarding is first built.
  2. Phase 2: the boarding world splits out when the tick budget or the boarding pace requires it.

  The HARD RULE (nothing hardcodes the worker count or placement) keeps that split cheap later. This needs the owner's confirmation; it isn't a reviewer call.
- **Reviewer accuracy.** The reviewer only saw this repository. The game-tree facts (journal, `operations`, `tierOf`) come from the main session's checks.
