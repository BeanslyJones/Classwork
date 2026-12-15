> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Stage 7: Critic review

- **Target:** `docs/PENDING_WORK_2026-12-07.md`, FeatureRange (lines 1–161).
- **Context:** the 5 linked documents.
- **Reviewers:** design critic, structural reviewer and style reviewer, run in parallel. The design and structural reviewers used the feature-spec standard. The design reviewer checked its claims against the game code.
- **Mode:** uninterrupted, single pass.

**Verdict:** fail against the feature-spec standard. The range has no Alternatives section and no Risks section. The design critic also found two problems in the game rules themselves: the A1/A2 station rule as written would switch off most modules, including on the starter ship.

## Design critic

### Blockers
- **D1. Three of the five A1 roles have no station part (lines 59–73).**
  - The catalogue has only `pilot-cockpit`, `command-station`, `gunner-station` and `engineering-station`, in `core-types6-stations.pack.json`.
  - There is no part for the Sensors, Security or Hangar roles. A2 would therefore switch off scanners, hangars and security on every medium ship.
  - *Change:* add a task to create those station parts, and give the mapping from the old roles to the new ones. A1 is done only when every role has a placeable station.
- **D2. The starter dropship is a medium ship (lines 71–76).**
  - The starter hull is `capital` (GRAYZER, `size.class` 0.98). It has flank turrets, hangars and a scanner.
  - Under A2 and A3, a solo new player could run only one of these. This contradicts the owner's scenario of "two autonomous cannons" (weather plan §8). The HIVE carrier would also need someone on its hangar.
  - *Change:* list the effect on GRAYZER and HIVE, and say which parts count as advanced. Then decide, with the owner, whether starter hulls are exempt or come with stations already placed.
- **D3. There are no alternatives.** A2, A3, B1/B2, D1 and G2 each give a single path with no rejected options or trade-offs.
- **D4. There is no Risks and Mitigations section.**

### Major
- **D5. The lease model cannot let the owner pilot and run a station at once (line 74).** `crew.js:143-166` `take()` calls `release(who)` first, so taking a station drops the pilot lease. *Change:* change the lease model, and add a "Done when" for it.
- **D6. Leases never expire (lines 86–88).** If a crew player disconnects, the module stays dead for the whole battle. *Change:* set expiry rules (on disconnect, after N seconds idle, on death), with a fallback to owner menu control.
- **D7. The durable simulation would depend on non-durable state (B1 vs B2).** This happens if `takeStation` checks the player's position. *Change:* choose (a) no position check, or (b) check before the command and log only the accepted result.
- **D8. A4 would break existing saved ships, and "4 times" is ambiguous.**
  - `size.step` and `factorFromPrev` are 5, and every part's size and stats come from `sizeFactor`.
  - *Change:* confirm whether the owner means area or length. Then add a migration for saved layouts, or apply the change to new worlds only. Fix the "Done when".
- **D9. "Medium and above" has no data threshold (line 71).** Hull classes are continuous: 0.98, 1.1, 1.445, 1.8, 2.2 and 3.2. *Change:* name the exact test, and list which hulls fall on each side.
- **D10. "Advanced module" has no rule (lines 60–70).** *Change:* use a data tag or category rule, and name the pilot's exempt weapon.
- **D11. Remote steering of several small ships is undefined (lines 101–103).**
  - Only one ship can be held at a time, so the rest hold their course. Under F1 that could carry them into a front.
  - *Change:* decide whether movement orders and waypoints count as remote steering.
- **D12. The crew count can leak through other channels (lines 107–109).** It can show through the lobby, the shared state snapshot, or modules visibly firing, and scanner grades are not built yet. *Change:* add the dependency on scanners, plus "Done when" checks for leaks and for the in-range case.
- **D13. F1 depends on G, has no numbers, and does not address determinism (lines 111–118).**
  - Weather runs on a background thread, and there are `UNSUPPORTED_WEATHER` guards in `coordinator.js:144` and `worker-runtime.js:45`.
  - *Change:*
    - order the work G1, then G2, then F1;
    - give starting amounts and a way out of the arena;
    - say how the tick picks the weather map and how replay gets it back.
- **D14. Tasks are missing "Done when" lines, and B1's cannot be tested.** *Change:* for B1, use "p95 rises by less than 0.1 ms with 8 crew walking on 3 ships".
- **D15. A2 conflicts with the "new worlds only" default (lines 52, 71).** *Change:* limit A2 to new worlds, or add a migration.

### Nits
- **D16. K8:** B1 and B2 fix this, not B2 alone.
- **D17. I3:** say "orbital station".
- **D18. B3 "Done when":** the owner must not be operating weapons during the test.
- **D19. B4/C1:** say what happens to an EVA crew member when the ship dies, whether the owner dies, and how a crew player from the lobby gets a grant.
- **D20. F1:** mark it as blocked on G1.

## Structural reviewer

### Blockers
- **S1. There is no Alternatives Considered section.** A4, A5, B2, G, J1 and H4 are open choices with obvious alternatives. *Change:* add a section 4 with option, rejected options and trade-off. Link the owner source where the owner made the choice.
- **S2. There is no Risks and Mitigations section.** Unstated risks include:
  - leases add to the checkpoint, which is already the largest tick stage;
  - after a crash, walking state may not match the leases;
  - crew use up the 8 seats;
  - a weather front hits the whole arena at once;
  - existing medium ships lose their modules.

  *Change:* add a section 5 as a table with columns Risk, Task, Mitigation and Measured by.

### Major
- **S3. There are no Goals and Non-goals.** Supported non-goals:
  - no stations on small ships;
  - no adaptive AI in the durable simulation;
  - no finer battle weather;
  - interiors on new worlds only;
  - polish no longer blocks crew.
- **S4. Line 57's "Done when" promise is broken.** For decision-only tasks, use "the owner's answer is recorded in section 2 with a date".
- **S5. Decisions and tasks do not map cleanly.** Decision 3 has no task. Section B's heading should cite decisions 6 and 10.
- **S6. Decision 1 conflicts with decision 2 and with A3.**
- **S7. The A1 role table does not match the build 39 roles,** and the role names are not used consistently. *Change:* add a "Replaces build 39 role" column.
- **S8. A4: area or length?** 4 is already inside the allowed data range of 4 to 6.
- **S9. "All the work still open" is not true.** Missing items:
  - from the polish audit:
    - the check that stops descending with parts for sale;
    - another player mining a wreck;
    - the 30-minute performance run;
    - the §5 open list;
    - the §6 data freeze;
  - from the weather plan:
    - decisions 2–4 in §10;
    - the §19 question on danger growing towards the middle of a front.
- **S10. Line 25 understates what changed.** Decision 6 also replaces build 39 default 1 ("walking during battle comes later").
- **S11. Cited sources are not linked:** the owner decisions of 2026-11-29, the baseline, and HANDOFF.

### Nits
- **S12.** Heading style changes at line 162.
- **S13.** The K list uses bold labels where it should use H4 headings.
- **S14.** K8, K10 and K15 duplicate tasks.
- **S15.** K13–K17 have no titles.
- **S16.** B1 and D1 have "Done when" checks that cannot be measured.
- **S17.** The path for `bench.js` lacks the `prototypes/` prefix.
- **S18.** "Another's pilot seat" should say whose ship.
- **S19.** A5 leaves out that the old bonuses never reach battle.
- **S20.** K11 does not say why the labelled local fallback is a bug.

## Style reviewer

### Major
- **T1. Line 3 overclaims "all the work".** *Change:* say "the open work on crew, stations, weather, polish, persistence and known bugs", or add the missing sources.
- **T2. Lines 19 and 21:**
  - "each is tested" overclaims;
  - "another's pilot seat" is misleading, because the source allows only another of your own ships.
- **T3. Decisions 1 and 2 contradict each other,** and "the other crew roles" repeats the scanners already named.
- **T4. "Makes a ship better" states no mechanism.**
- **T5. "4 times bigger" does not say what is measured.** "More area to cover" adds nothing.
- **T6. Line 57 is false** (see S4).
- **T7. The role names do not match,** and "Engineering | Engineering parts" defines the role by itself. "Advanced module" is undefined.
- **T8. A4's "Done when" assumes the answer.**
- **T9. B3's check fails once solo menu operation exists.**
- **T10. "Seat" is used for both a lobby slot and a ship position.** *Change:* use "player slots" for the lobby.
- **T11. "The planned refactor" is unlinked,** and nothing says whether crew can serve on opposing teams.
- **T12. The persistence section has no source** and leaves keyframes, the anti-cheat log and the idle throttle undefined.
- **T13. K7 is vague about where the item ends up** after a failed place.

### Nits
- **T14.** "Where things stand" is casual.
- **T15.** "Defence cannon battery" and "defence batteries" are both used.
- **T16.** "Usually has one weapon" is vague.
- **T17.** "Planet disrupts AI" is story reasoning written as a rule.
- **T18.** The lease exception to the checkpoint default is not stated.
- **T19.** "As well as piloting" could mean at the same time or instead.
- **T20.** "Cost nothing" contradicts a check that measures cost, and "a few frames" needs a number.
- **T21.** B4's lobby return does not say what the player sees.
- **T22.** "Simple, predictable rules" does not name which rules.
- **T23.** "The meter's limit" should give the value 1.0.
- **T24.** J1 should cite the repair tiers in the interior document §3.
- **T25.** Line 137: drop the "none stops tests" sentence, and fix "either…or", since there are 3 groups.
- **T26.** K4 and K5 have no sources.
- **T27.** "Harmless today" is unsupported.
- **T28.** "Is broken" gives no symptom.
- **T29.** "Fights are slow" gives no target, and the carrier economy should be its own item.
- **T30.** K15 duplicates I2.

## Consolidated themes (all 3 reviewers, with Stages 5–6)
1. **Station rule:**
   - roles with no station parts;
   - the starter ship is medium;
   - solo operation of one station at a time conflicts with decision 2 and with the lease model;
   - no "advanced" tag and no "medium" threshold in the data.

   Owner input is needed.
2. **Leases:** no expiry, an undefined position check, and an unstated exception to the checkpoint default.
3. **Weather and front danger:** F1 depends on G; arena weather should be a logged input per arena; amounts are missing.
4. **Size scale:** area or length? A migration or new worlds only.
5. **Document form:** add goals and non-goals, alternatives and risks; fill in every "Done when"; add a glossary for durable, checkpoint, fit and station.
