> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Stage 8: Intermediate zoom-out review

Target: `docs/PENDING_WORK_2026-12-07.md`, whole file.

The reviewer read:
- the 5 context documents;
- the Stage 5, 6 and 7 reports.

Its task was to audit what Stages 6 and 7 asked for: which changes are essential, and which add scope that is not needed.

**Verification limit:** the reviewer could not open the scratchpad game code. It used code claims from the earlier stages only where the supplied documents back them. These two are backed:
- the fleet doctrine lists GRAYZER (size 0.98) as Medium;
- the crew document lists 4 station roles.

**Document type:** this is a pending-work list that points to its source documents. It is not a feature spec. Most of the over-engineering in Stage 7 came from grading it against the feature-spec standard.

## Part 1: Requests to reject or shrink

- **R1. Blocker: Stage 7's demand for feature-spec sections is wrong.**
  - Drop S1, S2, S3, D3 and D4: do not add Alternatives, Risks, or Goals and non-goals sections.
  - Withdraw the "fail" verdict.
  - The real risks are already covered by E2 and E6 below, and by decision 12.
- **R2. Major: reject the three-level station model (C1).** It invents a game rule. Offer it only as a possible answer inside the owner question E1.
- **R3. Major: shrink lease expiry (C4, D6).** One rule is enough: a lease is released when its holder disconnects or dies, and the owner can take the role through the menu. Defer expiry windows until a playtest shows they matter.
- **R4. Major: no migration for the size scale (D8).** Ask the owner whether "4 times" means area or length. If the answer changes saved ships, apply it to new worlds only.
- **R5. Major: drop the link between G2 and the I1 input log.** That log is not built. Keep only the requirement that a replay sees the same weather.
- **R6. Major: no glossary.** Add one sentence plus a link only for the terms that block scheduling: durable tick and checkpoint, front danger and meter, arena. Write "the per-ship battle fit (build 41)" instead of `u.fit`.
- **R7. Major: do not import missing backlog items (S9).** Narrow line 3 instead (T1). The §19 danger question is already settled by the weather plan §20 meter.
- **R8. Nit: no atomic move command (C6).** Leave K7 as a recorded weak spot.
- **R9. Nit: drop the cosmetic requests and the new edge cases.**
  - Critic: S12–S15, S17, S19, S20, T13–T17, T20–T30 and D19.
  - Comprehension: #18, #20 and #21.
  - Two parts are kept: the `bench.js` path (in E7) and how crew get a grant from the lobby (in E6).
- **R10. Nit: no "Done when" line for every task.** See E11.

## Part 2: Conflicts between findings

- **X1. Station roles.** Map the new roles onto the existing station parts:
  - Sensors → Command;
  - Weapons → Gunner;
  - Engineering → Engineering.

  Only Security and Hangar need new station parts: 2 new parts, not 3.
- **X2. Solo operation.** The lease-model change (D5) and the three-level model (C1) both decide before the owner has answered. Ask the owner first (E1).
- **X3. B1 threshold.** Use the global 0.5 ms gate, not a second 0.1 ms bound.
- **X4. Completeness.** Narrow the claim on line 3 (T1) rather than adding items (S9).
- **X5. "Done when".** Decision tasks are done when the owner's answer is recorded.
- **X6. D15.** The "new worlds only" default covers interiors, not A2. D15's concern is handled in E2.

## Part 3: The smallest set of changes

- **E1. Blocker: the station rule contradicts itself.**
  - Reword decision 1: "operated by a crew player, or by the owner through a menu".
  - Turn A3's limit into an owner question: "Can a solo owner pilot and operate N stations at once?"
  - Step 2 is blocked until the owner answers.
- **E2. Blocker: A2 switches off modules on the starter ship.**
  - Ask the owner: are starter hulls exempt, or do they ship with stations already placed?
  - A1: map the roles as in X1, add Security and Hangar station parts, and count A1 done only when every role has a placeable station.
  - Use the hull's tier rank as the size threshold: Medium is rank 1 or above.
- **E3. Major: A4.** Replace it with one owner question: does "4 times" mean area or length? Done when the answer is recorded and `sizeScale` is updated for new worlds only.
- **E4. Major: C2.** State that the first crew test is same-team only. Defer C2 and link the refactor plan.
- **E5. Major: G2 and F1.**
  - G2: arena weather becomes a recorded input once per arena per weather step, holding the weather tick, radiation and danger level. Lift the `UNSUPPORTED_WEATHER` guard for that input only.
  - F1: the meter drives the existing per-ship weather multipliers. Damage is the only new effect.
  - F1 is blocked until G1 and G2 are done.
  - Add one sentence defining front danger and arena.
- **E6. Major: leases.**
  - Run the existing `crew.js` lease model on the server.
  - The interior side checks the player's position when the command arrives and records the result. Replay trusts that record. Menu claims skip the check.
  - Leases are the one exception to the outside-the-checkpoint default.
  - A lease is released on disconnect or death.
  - The owner grants a crew player a station in the lobby.
  - K8 is fixed by B1 and B2 together.
- **E7. Major: the performance gate.**
  - Name the script used for the build 43 measurement, and use the path `prototypes/03-architecture/bench.js`.
  - If that benchmark is the only tool, fix K2 first.
  - B1 is done when 8 crew walking stays within the 0.5 ms gate.
  - The interior service is a side record in the existing combat worker, not a new process.
- **E8. Major: false statements.**
  - Line 21: "another of your own ships".
  - Line 20: add "(B1 and B3 extend this to battle)".
  - Line 25: build 39 default 1 is also replaced.
  - Add one sentence on the durable tick and checkpoint, with a link.
- **E9. Major: "Done when" checks that cannot pass.**
  - B3: add "with the owner not operating Weapons".
  - E1: version 1 uses scanner range only. Add "the lobby and the shared snapshot do not show the crew count".
- **E10. Nit: scope and terms.**
  - Narrow line 3.
  - For small ships, standing orders are firing rules only.
  - Fold D2 into D1.
  - Link the persistence source.
  - Write "orbital station" in I3 and K16.
  - Give decision 3 a status.
- **E11. Nit: line 57.** "Build tasks name a 'Done when'. Decision tasks are done when the owner's answer is recorded in section 2." Add "Done when" lines only to B4 and G2.

**Net effect:**
- 4 owner questions: solo stations, starter-hull exemption, area or length, and the arena reading;
- 2 new station parts;
- about 15 one-line edits;
- no new sections, glossary or game rules.
