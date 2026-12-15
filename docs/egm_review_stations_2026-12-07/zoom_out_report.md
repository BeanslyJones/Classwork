> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Stage 5: Initial zoom-out review
- **Target:** `docs/STATIONS_IN_BATTLE_DESIGN_2026-12-07.md`, focused on sections 10–12b.
- **Context files:** none.
- **Mode:** feature spec only, a light pass. The reviewers ran on Sonnet.

## Fact check by the main session (read this first)
The zoom-out reviewer could only see this repository's `prototypes/` folder. That is an older copy. The current game, Master 55/56, lives in a separate game tree, so two of its "does not exist" claims are wrong:
- **Journal:** a journal exists. The game tree has `prototypes/02-combat/circular/journal.js` (SQLite WAL, synchronous FULL) and a durable coordinator. Finding Z4 below is about naming that journal, not about inventing one.
- **Capability values:** the game tree has `operations` in `shared/components/layout.js` (builds 50–53) and `tierOf` in `circular/sortie.js`.

Its point that the earlier interior decision is not cited still stands: `docs/INTERIOR_DAMAGE_REPAIR_AND_VISIBILITY_2026-11-30.md` section 8, Phase 1 and Phase 2.

---

## Part A: zoom-out reviewer (`egm-zoom-out`)
**Verdict: do not approve as written.**

1. **Z1 (Blocker). Sections 10 and 12 reverse a standing decision without a measurement.**
   - `INTERIOR_DAMAGE_REPAIR_AND_VISIBILITY_2026-11-30.md` section 8 keeps the interior in the ship's own combat worker (Phase 1). A separate interior worker (Phase 2) comes "only if measured need".
   - Section 12 makes a separate boarding world the default, and widens it to the docked ships and the attached players, without citing or retiring that decision.
   - Needed: give a measured trigger, or mark sections 10–12 as the intended future direction.
2. **Z2 (Blocker). Section 12, "Distant skirmishes", is speculative.**
   - The HARD RULE (nothing hardcodes the worker count or where a system runs) is a reasonable constraint.
   - Turning that rule into a skirmish feature is out of scope here. Move it to a "not now" note.
3. **Z3 (Major). Section 11: say whether the sub-bus is a new bus or a subject on the existing bus.**
   - The existing bus (`shared/bus.js`, `bus-nats.js`) already filters by subject, for example `boarding.<id>`.
   - Say the gateway limits who receives it using the existing private-channel mechanism.
4. **Z4 (Major). Section 11 rule 2 is implementation detail.** Name the journal it relies on. Or reduce it to "ignore a boarding update whose tick is not newer than the last one taken", stored with rule 3's "last boarding tick" field.
5. **Z5 (Major). Sections 10, 11, 12 and 12a give three different timing contracts.**
   - The paths described: every main tick; a slow summary every 5 seconds; changes only at the next tick.
   - Part damage and station holders appear in both the fast and the slow lists.
   - Reduce to one statement: 12a's change-only message per main tick, plus a slow display summary.
   - Also: the "4 sub-steps" figure has no stated reason.
6. **Z6 (Major). 12a does not say who owns the authoritative capability values for a boarded ship.** Say that the boarding world's values overwrite `sim.sortie.ops[id]` in the main world while that ship is boarded. Otherwise both sides compute the values and they conflict.
7. **Z7 (Major). The skills rule in section 12 has nothing to do with boarding.** Move it to section 7, or to its own owner decision.
8. **Z8 (Major). 12b has two data paths and two walker authorities.**
   - The simpler option is one server interior channel per seat, whose rate rises during boarding.
   - If both modes are kept, state why the local mode exists: no server cost when nobody is boarding.
9. **Z9 (Nit).** The co-simulation justification in section 10 should be one line.
10. **Z10 (Nit).** The sub-step and millisecond figures and the key format belong in a build note.
11. **Z11 (Nit).** One owner, tick-boundary results and tick-boundary saves are each repeated in three places. Merge them into one section.

---

## Part B: alternative-ideas reviewer (`egm-inventive-catalyst`, review mode)
1. **C1 (Major). Same issue as Z5, plus a new point: 12a's "only when it changes" sends continuous quality values almost every tick.**
   - Send a capability only when its quantised value changes, for example using the 0–4 damage level and the skill levels as steps.
   - Add a few ticks of hysteresis so values don't flap.
   - The slow summary is for display and saving only.
   - **Cost:** the outside view is coarser, and the step size needs replay tests.
2. **C2 (Major). Nothing covers a slow, stalled or crashed boarding worker.**
   - Apply boarding results one tick late, so a late worker never blocks the main tick, and reuse the last known capabilities when a result is late.
   - Add a watchdog: after N missed ticks, the main world forces a "boarding ended" hand-over from the last boundary checkpoint and journals it.
   - Without this, "never two owners" can become "zero owners".
   - **Cost:** one tick of extra delay, and a threshold to tune.
3. **C3 (Major). Events that cannot wait can conflict, and no precedence is set.** For example, the main world reports the ship destroyed while the boarding world reports it captured in the same window.
   - Resolve such conflicts in the main journal, in a fixed order: destroyed beats captured, and captured beats a pilot-station change.
   - Within a tick, order events by type priority, then boarding id, then sequence.
4. **C4 (Major). Change-only updates have no way to recover from a missed message, or after a restore.**
   - Give each update a sequence number per boarding world, and request a resend when one is missing.
   - Make the slow summary carry a full capability snapshot, and send the same snapshot at boarding start and after a restore.
   - Make "last boarding tick taken" a map per world, to meet the HARD RULE.
5. **C5 (Nit). Per-role values cannot express individual turrets.** Reserve an optional field in the message for per-part overrides, empty today, with one test.
6. **C6 (Major). Ownership of crew data during boarding is unclear.**
   - Crew holds, skills and the `crewTake` command live in the main world, but the boarding world owns the attached players.
   - That gives two answers to "who holds this station". It also leaves a path that breaks the one-station rule, by taking a station on another ship through the main command path.
   - Use leases: attaching a seat moves its holds and skills to the boarding world, the main world rejects `crewTake` and `crewLeave` for that seat, and the end hand-over returns them.
   - The same leases would work for skirmishes.
7. **C7 (Nit). 12b trusts the walker position the client sends at boarding start.**
   - Snap it to a valid layout cell on the server.
   - Blend the screen to the corrected position.
   - Send a full snapshot when a player joins, then changes.
8. **Missing:** what happens to a boarding that began before the restore point of the rolling crash-restore window.

**False compromise:** found (C1–C4, C6), not "none detected".

---

## Where the two reviewers agree
- **One boundary contract:** both want 12a as the single contract (Z5 and C1).
- **Ownership is the gap:** the authoritative capability values (Z6) and crew data (C6) during a boarding are not assigned to either side.
- **Scope:** sections 10–12 should be marked as a future direction, or justified with a measurement (Z1). The skills and skirmish material should move out of section 12 (Z2 and Z7).
