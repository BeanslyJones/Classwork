> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Consolidated review: pending work (2026-12-07)

- **Target:** `docs/PENDING_WORK_2026-12-07.md`.
- **Mode:** uninterrupted, stages 5 to 9.
- **Context:** the 5 linked documents (no other context was given).

Stage reports in this folder:
- `zoom_out_report.md` (stage 5);
- `comprehension_report.md` (stage 6);
- `critic_report.md` (stage 7);
- `intermediate_zoom_out_report.md` (stage 8);
- `implementation_readiness_report.md` (stage 9).

**Overall:**
- The task list (lines 1–161) needs about 15 one-line corrections and 4 owner answers.
- The implementation plan (lines 162–183) is not ready to build.
- Stage 8 rejected Stage 7's demand for feature-spec sections (Alternatives, Risks, Goals), because this is a backlog document. The tasks below follow Stage 8.

## Owner questions (needed before building)

| # | Question | Blocks |
|---|---|---|
| Q1 | Can a solo owner pilot and run several stations at once, or one station plus piloting? | A3, step 2 |
| Q2 | The starter dropship (GRAYZER, size 0.98) counts as medium. Should it be exempt from "stations required", or ship with stations placed? | A2, step 1 |
| Q3 | Does "4 times bigger" mean 4× the area or 4× the length (16× the area)? Today the game uses 5× the area. | A4 |
| Q4 | Did "Are a?" mean "arena" (the whole battle takes its landing site's weather)? | G1, F1, step 6 |
| Q5 | Security and Hangar have no station part. Should they get new station parts, or use an existing one? | A1 |

## Prioritised tasks

### 🔴 Blocker
1. **T1. Fix the station rule's contradictions.**
   - Reword decision 1 as "operated by a crew player or by the owner through a menu".
   - Turn A3's limit into Q1.
2. **T2. Map each station role to its battle effect.**
   - Battle has no module objects; weapons come from `CLASSES`.
   - For each role, give the `CLASSES` feature it disables and the `sim.js` function where the check goes.
   - Reuse the `bridgeOut` knocked-out flag pattern.
3. **T3. Reconcile the roles with the catalogue.**
   - Mapping: Sensors → Command, Weapons → Gunner, Engineering → Engineering.
   - Add Security and Hangar station parts, depending on Q5.
   - Define "advanced" by a tag or category.
   - Set the size test: `size >= 1`, or tier rank 1 or higher. List the hulls on each side.
   - Settle the starter ship (Q2).
4. **T4. Add file lists and named tests to every build step.**
5. **T5. Crew seats.**
   - Define the crew seat kind, the identity a lease holds, and the authorisation rule before the owner check.
   - Declare the first crew test same-team only, and defer C2.

### 🟡 Major
1. **T6. Define leases as plain records in `sim.sortie.crew`.**
   - Add `takeStation`, `leaveStation`, `grantStation` and `revokeStation` to `ECONOMIC`.
   - The handler writes `u.ops` directly, not through the staggered refresh.
   - A lease is released on disconnect or death.
   - Leases are the one interior item inside the checkpoint; say so.
   - Lease ownership follows the shard that owns the ship.
2. **T7. Position check for crew.**
   - The interior side checks the player is next to the station and records the result in the command.
   - Replay trusts the recorded result.
   - Menu claims skip the check.
3. **T8. The walking path (B1).**
   - Positions live in a side record in the existing worker, not a new service.
   - Name the channel, the rate limit (`createBucketSet`), the layout copy and when it refreshes, the step check (`deck().joins`) and the correction message.
4. **T9. Weather (G2 and F1).**
   - Arena weather becomes a recorded, checkpointable input once per arena per weather step.
   - Lift the three weather blocks for that input only.
   - The meter drives the existing per-ship weather multipliers; damage is the only new effect.
   - Give amounts.
   - Order: G1, then G2, then F1.
5. **T10. Small ships (D1).**
   - State the size test, which code path changes (durable mode already bans AI), and the rule for holding course.
   - For small ships, standing orders are firing rules only.
6. **T11. The performance gate.**
   - Name the test command and the timing script, with a baseline taken after warm-up.
   - Fix K2 first if `bench.js` is the only timing tool.
   - Use one limit: 0.5 ms.
7. **T12. Step order.**
   - Put the step 1 gate behind a settings flag until step 2 lands.
   - Move the two-player and 8-crew checks to step 4.
   - Fix line 164.
   - Move owner-blocked steps to a "blocked on owner" list.
8. **T13. Size scale (A4).**
   - Replace A4 with Q3.
   - If the answer changes the data, update `sizeScale` for new worlds only.
9. **T14. Corrections in the task list (lines 1–161).**
   - Line 21: "another of your own ships".
   - Line 20: walking is docked only today; B1 and B3 extend it to battle.
   - Line 25: build 39 default 1 is also replaced.
   - Line 3: narrow the scope claim.
   - Add one-sentence definitions with links for durable tick/checkpoint, front danger/meter and arena.
10. **T15. Fix "Done when" checks that cannot pass.**
    - B3: the owner is not operating the weapons station.
    - E1: scanner range only at first; no crew count in the lobby or the snapshot.
    - Line 57: decision tasks are done when the owner's answer is recorded.
11. **T16. Out-of-scope list.** H, I, C2 (deferred), D2, J and K.

### 🟢 Nit
1. **T17.** Write "orbital station" in I3 and K16, and link the 2026-11-29 persistence and baseline sources.
2. **T18.** Fold D2 into D1. Give decision 3 a status. K8 is fixed by B1 and B2 together.
3. **T19.** A lease survives a restart only within the same build. Until A5 is decided, the old bonus code stays as it is.
4. **T20.** Plan wording: style N1–N10.

## Rejected or deferred requests (stage 8)
- **Feature-spec sections:** Alternatives, Risks and Goals (critic S1–S3, D3, D4). Rejected: this is a backlog document.
- **Three-level station model:** zoom-out C1. Held as a possible answer to Q1.
- **Lease expiry windows:** C4 and D6. Deferred until a playtest needs them.
- **Size-scale migration:** D8. Not needed; any change applies to new worlds only.
- **Weather tied to the I1 input log:** C2's resolution. Dropped; only the replay requirement is kept.
- **Glossary:** comprehension #9 and #17. Dropped; T14 adds one-line definitions instead.
- **Importing missing backlog items:** S9. Rejected; T14 narrows line 3 instead.
- **Atomic part move:** C6. Deferred; K7 stays as a recorded weak spot.
- **Cosmetic nits:** listed in stage 8, R9. Dropped.

## Traceability matrix

| Task | Raw findings |
|---|---|
| T1 | Z1, C1, comprehension #3, S6, T3, T19, D5 (in part), E1 |
| T2 | readiness 2, codebase B2 |
| T3 | Z9, D1, D2, D9, D10, S7, T7, comprehension #14, readiness 9, codebase B3, E2, X1 |
| T4 | readiness 1 and 10, codebase B1 |
| T5 | Z5, C5, comprehension #8, T11, readiness 4, codebase M6, E4 |
| T6 | Z2, Z13, C4, D6, comprehension #10, T18, readiness 3, 5 and 6, codebase M1–M3, style M5, E6, R3 |
| T7 | C3, D7, codebase M5, E6 |
| T8 | Z7, readiness 7, codebase M4, E7 |
| T9 | Z3, C2, D13, D20, comprehension #5 and #6, readiness 11, codebase M7, E5, R5 |
| T10 | Z8, D11, comprehension #19, readiness 8, codebase M9, E10 |
| T11 | Z6, comprehension #7, readiness 13, codebase M8, style M8, D14, E7, X3 |
| T12 | style M1, M2, M4 and M6, readiness 14 and 15, codebase N2 |
| T13 | Z4, D8, comprehension #13, S8, T5, T8, E3, R4 |
| T14 | comprehension #1, #4 and #9, S9, S10, T1, T2, E8, E10, R6, R7 |
| T15 | Z10, D14, D18, D12, S4, T6, T9, comprehension #15, E9, E11 |
| T16 | style M7, readiness 12, E10 |
| T17 | Z12, D17, comprehension #2 and #11, S11, T12 |
| T18 | Z11, D16, S5, comprehension #16 |
| T19 | codebase N1 and N2 |
| T20 | style N1–N10 |
