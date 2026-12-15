> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Stage 7: Critic review (one round, light pass)
- **Target:** `docs/STATIONS_IN_BATTLE_DESIGN_2026-12-07.md`. Sections 1–9 were background; the findings cover sections 10–12b.
- **Reviewers:**
  - `egm-design` and `egm-structural`, both against the feature-spec standard;
  - `egm-style`, using its persona only.

  All on Sonnet, and all completed. A full loop of up to 5 rounds was not run.

## Blockers
- **D-B1 and S-1. No alternatives were considered.** The feature-spec standard rejects a single path with no reasons why others were dropped. The missing options:
  - interior sub-steps inside the existing battle worker, with no new worker or bus;
  - boarding at the main tick rate with interest filtering;
  - boarding resolved abstractly by formula until walker fights are needed;
  - one bus with per-player filtering instead of a sub-bus.
- **D-B2. What happens at the tick boundary is undefined, and determinism depends on it.**
  - It doesn't say whether the main world waits for the boarding worker (one slow boarding stalls the whole battle) or moves on without it (replay is no longer identical).
  - It doesn't say who assigns the sub-step number to an interior input.
  - A restore needs the boarding world's full state at that tick, but section 12 says it keeps the detail to itself and saves every 5 seconds. That can't give an identical rollback.
  - The duplicate-key journal breaks on rollback. Legitimate replayed results get rejected, or different content under the same key is silently dropped. A repeated key whose content differs must be refused and flagged.
- **D-B3. The ownership and data-flow rules contradict each other.**
  - Who owns the docked ships is unclear (lines 125, 140, 146).
  - The boarding world "publishing station holders and part damage into the main world" breaks rule 1.
  - It doesn't say who handles `crewTake`, `crewLeave` and `crewRelease`, and the one-station rule, while a ship is boarded.
  - Fix: one table with columns for item, owner, direction, timing and key.
- **D-B4 and S-2. No risks or failure modes.**
  - A boarding worker crash or hang.
  - A half-finished hand-over.
  - A lost capability message.
  - A player disconnecting while boarded.
  - The cost of many boardings at once: walker counts, message rates, worker budget.
  - Who may subscribe to the sub-bus.
- **S-3. No problem statement and no goals or non-goals for sections 10–12,** and no line between what gets built now and later.

## Major
- **Timing contradicts itself.** Flagged by all three reviewers (S-4, Style 1, Design B3): every tick (line 127), a main-bus summary (line 135), every 5 s (line 146), only when changed (line 163).
- **S-5. Who ends a boarding is unclear.** Section 11 says the main world ends it; section 12 says the boarding world sends "boarding ends" and "captured".
- **D-M1, S-6 and Style 6. The 12a format can't carry the 12a list.**
  - Per-role quality can't express "who controls the ship", "captured" or individual turrets.
  - "Shields" isn't a role; Security and hacked stations are missing.
  - On small and medium ships the tier rules mean boarders couldn't disable anything through this channel.
  - It doesn't say who computes `operations`.
- **D-M2. Sending only changes has no recovery.** There's no sequence number, no acknowledgement and no periodic full update, and values that vary continuously need rounding or hysteresis. "Pilot station taken" is sent on two channels.
- **D-M3. Simultaneous events across worlds have no tie-break,** for example destroyed against captured in the same tick. "Shot through the hull" has no contents. Capture is not defined, and nothing says who validates a start-boarding command.
- **D-M4 and S-13. Identity:** walker state is keyed by seat in one place and by person in another, and a seat is only a slot for one battle.
- **D-M5. Security of the sub-bus:**
  - The server must authorise each subscription.
  - It doesn't say whether defenders and boarders see each other's walkers.
  - The walker position from the client at hand-over must be checked or snapped on the server.
- **D-M6. The HARD RULE has no mechanism:**
  - nothing says how worlds are assigned to workers or how many can exist;
  - "4 sub-steps" should be configuration;
  - skirmishes need a design of their own or should be listed as a non-goal.
- **D-M7, S-7 and Style 11. Skills:**
  - The rule clashes with section 7: one mission against one battle, and terminal commands against a timer.
  - "Command at the terminal" is undefined.
  - It doesn't say which world counts XP while a player is boarded.
  - Nothing stops spamming commands to farm XP.
  - It doesn't belong in a boarding section.
- **S-8.** The title and intro (lines 1–3) are out of date for this scope.
- **Style 2 and 3. Sections 10–12 repeat each other.**
  - "Worker", "sub-bus" and "world" are never tied together.
  - "MassDrift-style" is not defined.
- **Style 4. Unbuilt behaviour is stated as fact.** "Rejects", "cannot", "never": use "must" instead.
- **Style 5. "No extra traffic"** is contradicted by take and leave going to the server. Say "no boarding traffic".
- **Style 7. Timing figures:**
  - 4 × 19 ms is 76 ms, more than the 75 ms tick;
  - "runs fast" has no number;
  - the 5-second summary isn't tied to ticks, which conflicts with replay.

## Nits
- **Line 124:** padding and analogies. Drop them, or make each a single line.
- **Labels:**
  - "Scaling:" doesn't match its bullet;
  - the HARD RULE wording can't be checked as written, so keep only the "nothing hardcodes" part, and say whether the boarding worker counts toward the 2;
  - status labels differ between sections, so use one status field.
- **Informal wording:** contractions and "you" in a spec; "so nothing jumps"; "shot through the hull"; "details nobody outside acts on" (list them instead).
- **Claims and references:**
  - "needs no rewrite" is a claim about the future;
  - "Build 57" is referenced without saying it isn't built yet.
- **Structure:**
  - 12b would read better as its own section;
  - sections 10–12 have no open-questions list (detail level, the 5-second figure).

## Overlap with Stages 5 and 6
- **Seen at every stage:** the single boundary contract (Z5, C1, U2) and the ownership of crew data and capability values (Z6, C6, U3).
- **A theme across stages:** failure handling (C2, C4, U4).
- **Raised again here:** scope, meaning skills and skirmishes (Z2, Z7).

## Main-session note
- **Why so many Blockers:** sections 10–12 were written as quick answers to the owner's questions, not as a feature spec, so most of them come from the spec template.
- **What's actually wrong in the design:** three things are real problems, not template gaps:
  1. there is no single boundary contract;
  2. ownership of crew data during a boarding is unclear;
  3. a stalled boarding worker and simultaneous conflicting events aren't handled.
- **Reviewer coverage:** one round, not the full loop.
