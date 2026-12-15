> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Stage 6: Comprehension test

- **Target:** `docs/PENDING_WORK_2026-12-07.md`
- **Ranges:** the FeatureRange is lines 1–161; the DetailedRange is lines 162–183.
- **Reviewer:** a naive reader who saw only the target, with no other documents and no document standard. Any term defined only in a linked document counts as undefined.

## Paraphrase of the FeatureRange (lines 1–161)

**What this proposes:** This is a single list of open work on a multiplayer space-ship game called the Mini MMO, as it stands after build 47. The owner has replaced the old rule that "stations only improve parts". On medium and larger ships, an advanced module (scanner, weapon battery, missile launcher, security, engineering, hangar) now works only when someone operates a station of the matching role. A crew player or the ship owner can do this, and the owner can do it alone through a menu. Small ships have no stations, are steered by remote control, and their AI only shoots. The remaining tasks are:
- Crew can walk ship interiors during battle.
- Station "leases" move to the server.
- Crew take one of the 8 player seats without bringing a fleet, and die with their ship.
- Scanners reveal crew counts.
- "Front danger" damages ships, drains fuel and scrambles instruments.
- A battle arena takes the weather of its landing site, if the owner confirms the "arena" reading.
- Polish, persistence, small follow-ups and a list of known bugs (K1-K17) round it out.

**How the existing system works, per this document:** Crew can walk corridor tiles inside ships, apparently only while docked. Hatches go on the hull, and suits and guns come from lockers. Ship layout sets speed, fire rate and damage-taken multipliers in battle. Stations currently give flat bonuses while manned, for example pilot +10% thrust. A "durable simulation" with a per-tick checkpoint exists. Interior and crew state lives outside it, in fact only in the browser, so a page refresh loses it. Durable mode currently refuses weather. Battle radiation is uniform, and the front danger meter does not affect ships yet. There are 290 non-live tests. Live tests need a NATS broker.

## Paraphrase of the DetailedRange (lines 162–183)

**What this proposes:** The work ships as a sequence of builds, smallest crew test first. The order is:
1. Tag modules and gate them by operated role. Battle reads a per-ship role set `u.ops` that changes only when a lease changes.
2. Add server-side station leases (`takeStation`/`leaveStation`), stored in the checkpointed `sim.sortie.crew`.
3. Add a non-durable, rate-limited walking service that is validated with `crew.js`.
4. Crew join from the lobby, walk and work a station in battle, and die with the ship.
5. Small ships stop AI steering.
6. Weather and front-danger effects in the durable tick.
7. Scanner-based crew counts.
8. Size scale and old bonuses, after the owner confirms.

Polish and persistence run in parallel. Each step must pass the non-live tests (under 3 minutes) and add at most 0.5 ms per tick at 1,000 ships.

**How the existing system works, per this document:** Battle already keeps a per-ship structure `u.fit`. The simulation has a checkpointed `sim.sortie` object. A browser walk view from build 39 and a `crew.js` module already exist. A 1,000-ship tick timing can be measured.

## Findings

### Major

**1. Persistence vocabulary is never defined** (lines 51, 83, 86, 104, 114, 118, 169, 171, 173–174).
- *Problem:* These terms are never explained: "per-tick checkpoint", "durable simulation", "durable tick", "durable mode", "durable commands", "checkpointed" and "not durable". It is also unclear why durable mode refuses weather.
- *Fix:* Add a short paragraph on the simulation and persistence model, or link the document that defines it.

**2. "Station" has two meanings** (lines 25, 31, 53, 130, 159).
- *Problem:* It means a crew position on a ship, and also a space station in I3 ("station and ledger service") and K16 ("idle-in-station").
- *Fix:* Define station as used here. Rename or explain the other meaning.

**3. Decision 1 contradicts decision 2** (line 33 vs line 37).
- *Problem:* Decision 1 says a module works "with another player's help". Decision 2 says one player can run every station alone.
- *Fix:* Reword decision 1 as "operated by a crew player or by the owner through a menu".

**4. "Docked only" conflicts with decision 6** (line 20 vs line 41).
- *Fix:* Say that walking currently works only while docked, and that B1 and B3 extend it to battle.

**5. Front danger and the meter are undefined** (lines 46, 112, 118, 151, 178).
- *Problem:* Neither is explained, nor where "the proposed effects" were proposed. Radiation is never introduced as a weather element.
- *Fix:* Add a one-sentence definition and link the weather plan there.

**6. The landing site and the arena are undefined** (lines 47, 118).
- *Fix:* Say in one line how a battle arena relates to a planet location.

**7. The 0.5 ms acceptance check may depend on a broken benchmark** (line 183 vs K2 at line 141).
- *Fix:* Name the exact timing command. If it is `bench.js`, schedule K2 first.

**8. C2 is not scheduled, though C1 and step 4 seem to need it** (lines 98, 176).
- *Problem:* "The planned refactor" is not linked.
- *Fix:* Schedule C2 before step 4, or declare the first crew test same-team only. Link the refactor plan.

**9. `u`, `u.fit` and "fit" are undefined** (lines 144, 167).
- *Fix:* Say what `u` is, what the fit holds, and when it is recomputed.

**10. Leases are checkpointed, but interior state lives outside the checkpoint** (line 51 vs lines 86, 171).
- *Fix:* State that leases are an exception, or that they are not interior state. Define "sortie".

**11. Section I is opaque** (lines 127–130).
- *Fix:* Add one sentence per item saying what problem it solves. Link the 2026-11-29 decisions.

**12. Several sources are cited but not linked** (lines 98, 140–142, 153).
- *Problem:* These are HANDOFF, the 2026-11-29 baseline and the planned refactor.
- *Fix:* Add links or file paths.

**13. Ship size classes are never listed** (lines 40, 77, 124).
- *Problem:* "4 times bigger" and "5 times per size step" do not say whether they mean length, area or grid cells.
- *Fix:* List the classes in order and state the dimension.

### Nits

**14. Role names differ** between line 34 and the A1 table (lines 34, 62–68).
- *Fix:* Use the table's names on line 34, and write "other than the pilot".

**15. Many tasks lack a "Done when" line** (line 57).
- *Problem:* A5, B4, C2, D2, G1, G2, H, I and J have none.
- *Fix:* Add the lines, or soften line 57.

**16. Decision 3 has no task** (line 38).
- *Fix:* State its status.

**17. Many game terms are undefined:**
- hull skin;
- neighbour effects;
- standing orders;
- "holds" a ship;
- orbit storage;
- crystals and crystal rain;
- the out-of-energy crash rule;
- Rook;
- repair reach;
- the `hello` message, seed and mode;
- walk view;
- Orbital Command;
- carrier economy;
- extraction.

*Fix:* Add a short glossary, or a one-clause gloss at first use.

**18. "Pilot" is used for both a ship role and a player** (line 121).
- *Fix:* Say "two-player".

**19. "Remote control" does not say who steers** (lines 39, 101).
- *Problem:* D2 turns a story justification into an engineering rule without saying so.
- *Fix:* Name who steers small ships. State that D2 is a design constraint.

**20. The DetailedRange has several smaller gaps:**
- it does not say which step delivers the first crew test (it appears to be step 4);
- the "fast, rate-limited path" has no named transport;
- `crew.js` has no location;
- "step" means both a walking step and a plan step.

**21. "Live" and "non-live" tests are explained only at line 160,** but the terms are first used at line 19.
- *Fix:* Add "(tests that do not need the NATS broker)" at line 19.
