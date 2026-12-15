> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Stage 9: Implementation readiness test

- **Target:** `docs/PENDING_WORK_2026-12-07.md`, DetailedRange (lines 162–183).
- **Context:** the 5 linked documents.
- **Reviewers:** the implementation-readiness reviewer and the codebase-details reviewer, both checked against the scratchpad game code, plus the style reviewer.
- **Mode:** uninterrupted, single pass.
- **Path convention:** code paths are relative to `Amann_Mini_MMO_V1/prototypes`.

**Verdict:** not ready to implement. Both technical reviewers independently found the same 3 blockers.

## Blockers

### IR1. No step lists its files, the change in each, or its tests
*Source: readiness 1 and 10; codebase B1.*
- **Files the steps would touch:**
  - Step 1:
    - `shared/components/data/core-types6-stations.pack.json` and other packs;
    - `catalogue.js`;
    - `02-combat/sim.js`;
    - `circular/sortie.js`;
    - `aa-garage-editor.js`.
  - Step 2:
    - `circular/intake.js`;
    - `sortie.js`;
    - `aa-orbital-bridge.js`;
    - `command-menu-model.js`;
    - `orbital-command.html`.
  - Step 3: a new module, plus `play-shard-conductor.js` or `server.js`.
  - Step 6: `worker-runtime.js` and `checkpoint.js`.
- **Change:** each step gets:
  - its files, marked create, modify or delete;
  - the functions it changes;
  - a test file with happy-path and edge cases. For steps 1–2 these are:
    - an unoperated battery does not fire;
    - a small ship is not gated;
    - a non-granted lease is rejected;
    - a lease survives save and restore;
    - a lease clears on death.

### IR2. Battle has no module objects to gate
*Source: readiness 2; codebase B2.*
- **Problem:** guns, turrets, launchers and battery come from the hard-coded `CLASSES` table (`sim.js:119-174`). The layout reaches battle only as `u.fit` speed, fire and armour (`sim.js:790, 1141, 1325`). Battle has no scanner, battery or hangar object.
- **Change:** add a table with one row per role, giving:
  - the `CLASSES` feature it disables when no one operates it;
  - the function and line where the check goes. For example: turrets in `_gun` (`sim.js:1137-1153`), `launcher` (`sim.js:133, 170, 174`), `_battery` (`sim.js:1158`).
- **Reuse:** the per-unit knocked-out flag pattern (`bridgeOut`, `sim.js:1116, 1130`).

### IR3. The roles do not match the catalogue, and station parts are missing
*Source: codebase B3; readiness 9.*
- **Problem:** the catalogue has 4 station roles: pilot, gunner, engineer and command (`core-types6-stations.pack.json:6-9`). A1 names 5 roles, and 3 of them (Sensors, Security, Hangar) have no station part.
- **Undefined:**
  - "advanced module";
  - "large weapons";
  - "medium and above". Size class is a real number: anchors small = 0 and medium = 1 (`core-scales.pack.json:53-63`); hulls are 0.98, 1.45, 2.2 and 3.2.
- **Change:** give the role ids, the mapping from old roles, the new station type ids, the rule for "advanced" (a tag or category), and the size test (for example `layout.size >= 1`, from `sortie.js:41`), with the list of hulls on each side.

### IR4. Step 4 needs a crew seat kind and C2, and neither is scheduled
*Source: readiness 4; codebase Major 6.*
- **Problem:**
  - Commands from seats not in `dropSeats` are dropped (`play-shard-conductor.js:83-95`; `coordinator.js:168`).
  - Team is fixed as `seat & 1` (`play-shard-conductor.js:98`).
  - Server commands check `u.owner !== c.ctl` (`sortie.js:95, 107`).
- **Change:** define a crew seat kind, the identity a lease records, and the authorisation rule. Schedule C2, or limit the first test to crew on the same team.

## Major

- **IR5. `u.ops` has no defined shape or timing** (readiness 3; codebase Major 1).
  - **Problem:** copying `refreshFit` (`sortie.js:230-244`, which checks 1 ship in 16 per tick) would delay a lease change by up to 16 ticks, about 1.2 s.
  - **Change:** write `u.ops` directly in the `takeStation` and `leaveStation` handlers. Give its shape. Rebuild it from `sim.sortie.crew` on restore. `checkpoint.js:40-44` already copies unit keys.
- **IR6. The commands have no fields, checks, durability class or grant command** (readiness 5; codebase Major 2).
  - **Change:**
    - add `takeStation` and `leaveStation` to `ECONOMIC` (`intake.js:7-8`), so they are written to disk at once, limited to 3 per second;
    - in `sortie.command`, put the station branch before the owner check;
    - add `grantStation` and `revokeStation`;
    - add the invariants to `sortie.validate` (`sortie.js:286-295`) and initialise the leases in `sortie.initialize` (`sortie.js:73`).
- **IR7. `sim.sortie.crew` has no defined layout, and `crew.js` leases live in closure `Map`s** (readiness 6; codebase Major 3).
  - **Problem:**
    - The checkpoint saves plain data only (`checkpoint.js:37`), and Maps inside a closure are not plain data.
    - `take()` releases the previous hold (`crew.js:145-160`), so the owner cannot pilot and hold a station at once.
  - **Change:**
    - store leases as plain records with pure functions over them;
    - state the rule for owner plus one station;
    - say which shard owns each lease.
- **IR8. There is no fast path for walking that skips the save to disk** (readiness 7; codebase Majors 4 and 5).
  - **Problem:** every `cmd.*` goes through `coordinator.enqueue`, is saved to disk, and is applied in the tick (`play-shard-conductor.js:95-101`; `coordinator.js:156-164`; `worker-runtime.js:122`).
  - **Change:** name:
    - the module that holds positions;
    - its message channels;
    - its rate limit (reuse `createBucketSet`, `intake.js:11-21`);
    - its copy of the layout and when that copy refreshes;
    - the step check (`deck(...).joins`, `crew.js:49-62`);
    - the correction message sent to the client;
    - how often positions are saved.

    Decide who checks that the player is next to the station (`around()`, `crew.js:98-101`).
- **IR9. Step 5 leaves out the durable-mode AI ban** (codebase Major 9; readiness 8).
  - **Problem:** `coordinator.js:167` asserts `aiEnabled === false`, and `play-shard-conductor.js:106` answers `AI_NOT_SUPPORTED`. Auto-fire is separate from AI (`sim.js:1143`).
  - **Change:** state which code path D1 changes, the test for "small", and the rule for holding course.
- **IR10. Step 6 does not mention the three places that block weather** (readiness 11; codebase Major 7).
  - **Problem:** the blocks are `worker-runtime.js:45`, `checkpoint.js:16, 34, 61` (no `weatherHooks`), and `weather:{uniform:true}` at `worker-runtime.js:148` with `play-shard-conductor.js:82, 168`.
  - **Change:** weather enters the tick as data that can be checkpointed, not as hooks. Give amounts for the effects.
  - **Reuse:** "scrambled instruments" can use `u.weather.quality`.
  - **Order:** mark the step as blocked on G1.
- **IR11. Step 4 describes outcomes, not code** (readiness 8).
  - **Change:** split it into sub-steps. B4 ship death goes in `sortie.afterStep` (`sortie.js:245-271`).
- **IR12. Step 9 and the unscheduled tasks** (readiness 12; style M7).
  - **Change:** add an out-of-scope list: H, I, C2 if deferred, D2, J and K.
- **IR13. The checks have no commands** (readiness 13; codebase Major 8; style M8).
  - **Problem:**
    - `npm test` covers only 3 suites (`package.json:10`), so no single command runs the full test set;
    - `bench.js` times out (K2);
    - "under 3 minutes" has no source;
    - the 0.5 ms gate conflicts with B1's "no measurable time".
  - **Change:** name both commands, the scenario and the baseline, and say the measurement is taken after warm-up.
  - **Reuse:** `tools/bench-interior.cjs`.
- **IR14. Step order** (style M1, M2, M4, M6; readiness 15).
  - **Problems:**
    - line 164 promises the crew test first, but it is step 4;
    - step 1 alone would switch off modules on medium ships until step 2 lands;
    - A3's two-player check needs step 4;
    - B1's 8-crew check needs step 4.
  - **Change:** put the step 1 gate behind a settings flag, off until step 2 lands. Move the two-player checks to step 4.
- **IR15. Leases break the default that interior state stays outside the checkpoint** (style M5). Say so explicitly.

## Nit
- **IR16.** "A lease survives a restart" holds only within the same build: the `BUILD` hash is at `checkpoint.js:9` and 58.
- **IR17.** Until A5 is decided, state that `crew.js:15`, `bonus()` and the pack notes stay unchanged.
- **IR18.** Items waiting on the owner (steps 6 and 8) should move to a "blocked on owner" list.
- **IR19.** Wording: style N1–N10. These are the heading, "battle sim" and "gate", the check frequency, line 170's phrasing, "fast", the duplicate at line 174, line 175, step 5's phrasing, how owner dependencies are worded, and "go on".

## Claims verified as correct
- `sim.sortie` is checkpointed.
- `u.fit` is stored in `sim.sortie.fit`.
- The size step is 5.
- Durable mode refuses weather.
