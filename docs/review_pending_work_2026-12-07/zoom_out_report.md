> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Stage 5: Initial zoom-out review

Target: `docs/PENDING_WORK_2026-12-07.md`, lines 1–183, read in full.

Context documents:
- crew walking and stations;
- polish audit;
- planetary weather plan;
- interior damage;
- fleet doctrine.

Two reviewers ran in parallel. The zoom-out reviewer checked scope and simplicity. The inventive catalyst looked for false compromises: trade-offs the plan accepts but does not need. Both checked their claims against the game code in the scratchpad master build. Both passed the context-sufficiency check.

## Part 1: Zoom-out reviewer

### Z1. Major: the solo-operation rule is a false compromise (lines 37, 74–76, 170)
- **Problem:** Decision 2 lets one player run every station through menus. A3 narrows that to "one station at a time, as well as piloting" and presents it as the owner's rule. It also clashes with the code: `crew.js:143-169` allows one lease per player, and the pilot seat counts as one.
- **Proposed change:** Mark A3's limit as a reading of decision 2 that the owner must confirm. State the lease rule exception explicitly.

### Z2. Major: B2 and step 2 describe leases that already exist (lines 86–88, 169–171)
- **Problem:** `crew.js` already has `takeStation`, take, release, grant and standing orders, with tests in `crew.test.js:54-76`.
- **Proposed change:** Reword B2 as: run the existing lease model on the server and persist its holds and grants in `sim.sortie.crew`.

### Z3. Major: F1 and G2 ignore the per-ship weather hook already in the battle sim (lines 111–118, 178)
- **Problem:** `sim.js` already reads the per-ship weather values `u.weather.range`, `quality`, `energy` and `speed` (lines 638, 808, 910–911, 1139, 1142, 1234). Fuel drain and scrambled instruments map onto these values. The arena is uniform, so the durable tick needs only one input per arena per weather step.
- **Proposed change:**
  - G2: lift the `UNSUPPORTED_WEATHER` guard (`coordinator.js:144`, `worker-runtime.js:45`) only for that per-arena input.
  - F1: drive the existing multipliers from the meter, and add damage as the only new effect.

### Z4. Major: A4 asks the wrong question (lines 77–79, 180)
- **Problem:**
  - The size ratio is already data (`sizeScale` in `core-fleet.pack.json`), and fleet doctrine allows values from 4 to 6.
  - The current 5× step is in area. The owner's "4 times bigger" may mean length, which would be 16× in area.
- **Proposed change:** Ask the owner one question: area or length? Then A4 becomes a data change plus test numbers.

### Z5. Major: C2 is never scheduled, and may not be needed (lines 98, 164–181)
- **Problem:** No owner decision asks for cross-team crewing.
- **Proposed change:** State whether the C1 test works with same-team seats. If it does, defer C2. If not, schedule C2 before step 4.

### Z6. Major: the performance gate names no working tool (line 183, K2)
- **Problem:** K2 says the 1,000-ship benchmark times out, so the gate has no named measuring script.
- **Proposed change:** Name the script used for the build-43 measurement, or fix K2 first.

### Z7. Major: "interior service" reads as a new process (lines 83–85, 172–175)
- **Problem:** The interior design puts interior state in a side record owned by the existing combat worker, with no new services.
- **Proposed change:** Say that explicitly.

### Z8. Major: the standing-orders default conflicts with decision 4 (line 50 vs lines 39, 101–103)
- **Problem:** Small-ship AI cannot steer, so an unheld small ship cannot follow a standing order that involves movement.
- **Proposed change:** Qualify the default: for small ships, standing orders are firing rules only.

### Z9. Nit: the A1 roles ignore the existing station roles (lines 60–70, 80, 166)
- **Problem:** `core-types6-stations.pack.json` already has the roles pilot, gunner, engineer and command. The old bonuses never reach battle.
- **Proposed change:**
  - Extend that pack.
  - Recommend removing the old bonuses (A5).
  - Gate on the existing hull size class.

### Z10. Nit: tasks are missing their "Done when" lines
- **Problem:** Line 57 says every task has one. A5, B4, C2, D2, G1, G2, H, I and J have none.
- **Proposed change:** Add the lines, or soften line 57.

### Z11. Nit: D2 is a rationale, not a task (line 104)
- **Proposed change:** Fold it into D1.

### Z12. Nit: the persistence items lack context (lines 127–130)
- **Proposed change:** Link the source document. Say "orbital station" to avoid confusion with crew stations.

### Z13. Nit: the lease exception to the checkpoint default is not stated (lines 51, 171)
- **Proposed change:** Add one sentence on it.

## Part 2: Inventive catalyst (REVIEW mode)

### C1. Major: solo operation, one station at a time (A3, A5, step 2)
- **False compromise:** Treating each station as simply on or off makes "crew makes it better" mean "without crew, most modules are off". Under the one-lease rule in `crew.js`, taking a station drops the helm.
- **Resolution (dynamics):** Give each role a level:
  - no station: the module is off;
  - owner menu: reduced;
  - crewed: full.

  `u.ops` holds these levels. The gap between menu and crewed is the crew benefit, which replaces the old flat bonuses and closes A5. Physical seat leases and menu claims become separate kinds of lease.
- **Liabilities:**
  - one more balance number per role;
  - a three-state indicator in the ship builder;
  - two lease kinds to test.

### C2. Major: weather in the durable tick conflicts with replay (G2, F1, step 6, I1)
- **False compromise:** `shared/wx/planet-weather.js` runs on the wall clock (`epoch = Date.now()`, lines 27 and 37). After a restart, weather steps line up with different ticks, so a replay applies different weather.
- **Resolution:** Treat arena weather as an input. Each weather step, a small durable command `{arena, weatherTick, rad, dangerLevel}` goes into the I1 input log. The tick reads only the last applied input. If the weather thread dies, the arena keeps its last input rather than falling back to uniform weather.
- **Liabilities:**
  - battle weather lags the planet map by up to one weather step (about 11.5 s);
  - the log grows by one record per arena per step;
  - a dead weather thread can go unnoticed unless it is reported.

### C3. Major: durable leases depend on positions that are not durable (B1/B2, steps 2–3, K8)
- **False compromise:** `takeStation` is reached through `Crew.around`, that is, by standing next to the station. B2 does not say whether the server checks position. If it does, a durable decision depends on state that is not durable. If it does not, walking has no effect in battle.
- **Resolution (extraction):** The interior side checks "at station X" when the command arrives and records the result in the command. The durable sim and replay trust that recorded fact. Walking gates physical claims only; menu claims skip it.
- **Liabilities:**
  - stations cannot be taken while the interior side is down (menu claims still work);
  - a position may look wrong on screen within the crash window.

### C4. Major: lease failure handling is not defined (B2, B4, A2)
- **False compromise:** A lease that survives a restart, with no expiry, keeps a module working after its crew disconnect. Dropping the lease on disconnect switches the module off in the middle of a fight.
- **Resolution (self-service):** Give leases an expiry, renewed by presence and kept off the durable path. When a lease expires, the role falls back to the owner menu level. Add a "Done when": disconnect leads to fallback within N seconds, and a rejoin within that window keeps the lease.
- **Liabilities:**
  - flapping on laggy connections, so the window needs tuning;
  - a new durable event type;
  - a visible indicator for the fallback state.

### C5. Major: "a seat with no fleet" works around the coupled seat, team and identity (C1/C2, plan)
- **False compromise:** C2 names the root cause but is not scheduled. Step 4 builds around it.
- **Resolution (segmentation):** Schedule C2 before step 4, or declare the first crew test same-team only and add C2 later with its own "Done when". Make "no fleet" a property of the player's role, not of the seat.
- **Liability:** a refactor touching the lobby, the server and snapshot ownership.

### C6. Nit: non-atomic part moves are accepted (K7)
- **Resolution:** One `movePart`/`moveTile` command that checks the target first and rejects the whole move if the place would fail.
- **Liabilities:**
  - a third command path;
  - more test cases for rotation and overlap.

**Not a false compromise:** B1 accepting that walking positions may be a few frames behind after a crash fits the rolling crash-restore model. Keeping `u.ops` in the checkpoint like `u.fit` is consistent with that.

## Overlap between the two reviewers
- Z1 and C1 both flag the solo-operation rule as a false compromise.
- Z3 and C2 both move weather into the durable tick as one input per arena.
- Z5 and C5 both flag that C2 is unscheduled.
