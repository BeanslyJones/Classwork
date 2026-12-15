> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Stage 6: Comprehension test
- **Target:** `docs/STATIONS_IN_BATTLE_DESIGN_2026-12-07.md`, lines 1–182, focused on sections 10–12b.
- **Context files:** none. The reviewer read only this document.
- **Reviewer:** `egm-comprehension`, on Sonnet.

## What this proposes
Boarding means a fight inside a docked ship's interior. The document proposes running it in a separate "boarding world", which is a worker that steps faster than the main battle. It is meant to run 4 sub-steps of about 19 ms inside each 75 ms main tick (section 10). It owns the interior: walkers, boarders, stations, and the docked boarding ships and attached players (section 12). Only the attached players receive its traffic, over a "sub-bus". The main bus carries only a summary.

Results go to the main world once per main tick as one committed input, with a dedup key (section 11). Both sides checkpoint on main-tick boundaries. Starting and ending a boarding are main-world commands that hand ownership over. Section 12a limits what is reported outward. That is the per-role quality (`operations`), sent only when it changes, plus ship-level outcomes. A slow summary of about 5 seconds carries display and save data. Section 12b has one interior renderer fed from either the main world (not boarded) or the sub-bus (boarded). The walker is handed over at the switch.

## How the existing system works, per this document
Each ship has per-role quality (`ops`), worked out by `operations` in `shared/components/layout.js`. It is folded into the per-ship multipliers `u.fit`, refreshed in a staggered way, 1 ship in 16 per tick (sections 1–4). Crew claim stations through commands, so `crew[ship][station] = {seat, q}`. A player holds one station at a time across the whole battle (sections 7 and 9). The main tick is 75 ms, from the example in section 10. The main world owns hulls and the exterior. The checkpoint is in `sim.sortie`. The "journal" and "one-owner-per-entity" rules are mentioned as existing, but this document doesn't describe how they work. Boarding itself does not exist yet. Section 8 (hacking) and the Security role both wait for it.

## Findings
1. **U1 (Blocker). Undefined dependencies.** The design depends on terms the document never defines or links: the journal, a "committed input", the MassDrift-style architecture, the one-owner rule, the main bus, and how the two workers relate to the main world and the boarding worker. A reader can't confirm that the four rules in section 11 are sound without them.
2. **U2 (Major). Three different lists of what crosses between worlds.**
   - Section 10: everything, at every tick.
   - Section 11: station holders, part damage and deaths, on the main bus.
   - Section 12a: capabilities only, with the rest in a slow summary.

   State one list and mark the others as replaced.
3. **U3 (Major). Part damage to stations and station holders sit between the two owners.** Boarders damaging a turret is inside action with an outside effect. The document doesn't say:
   - who owns those records between boardings;
   - how the main world's fit refresh combines a boarding-supplied quality with its own crew or AI quality, for example whether the better-of rule from section 7 still applies.
4. **U4 (Major). The hand-over is underspecified.**
   - It doesn't say what state is sent at the start.
   - It doesn't say what happens to crew already holding stations, or to the main checkpoint and the journal while ownership is out.
   - It doesn't say what happens if the boarding worker fails or lags.
   - If the ship is destroyed at tick N, the boarding world still simulates it for part of that tick.
5. **U5 (Major). Section 12a's terms don't map onto section 1.**
   - "Only when it changes" has no threshold.
   - "Boarders" as a controller has no source in `operations`, which knows only crew, AI or none.
   - "Shields" is not a role in section 1.
6. **U6 (Major). Skills.** "Terminal" and "commands" are undefined, and so is who awards XP while a player is in the boarding world.
7. **U7 (Major). The HARD RULE has no acceptance test or mechanism.** Nothing says how a boarding world is placed on a worker, or how many boardings can run at once.
8. **U8 (Major). The time units are mixed up.**
   - "Boarding tick", "sub-step" and "main tick" are used together without definitions.
   - The sub-step count is only an example.
   - 5 s is about 67 ticks, not a whole number, so the summary rate isn't deterministic.
   - Nothing covers a checkpoint that falls between two summaries.
9. **U9 (Nit).** The status labels differ by section: "intended direction" (10), "design note only" (11), "owner rules" (12). A reader can't tell what is binding.
10. **U10 (Nit).** The co-simulation justification adds no design content.
11. **U11 (Nit).** "Walker", "attached", "seat", "Build N" and the "being boarded" marker are not defined.
12. **U12 (Nit, outside the focus).** `u.fit`, "lease", "wired sub-AI" and "the other server section" are used without definition.

**Summary from the reviewer:** every section can be paraphrased, so none fails on comprehension alone. The Blocker is the undefined infrastructure terms. Sections 10–12 describe overlapping, partly inconsistent contracts for what crosses between worlds.
