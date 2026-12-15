> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Claude Code memory notes (copy, 2026-12-09)

A copy of the 8 notes Claude Code keeps in cloud memory for this repository, so they are in git too. The live notes can change; manage them at claude.ai Settings.

## Feedback (how to work)
**Ask before long runs.** Ask the owner before running anything (tests, browser checks, simulations, profiling) that may take longer than 5 minutes. Owner, 2026-12-05: "dont run anything longer than 5 min without asking, can burn tokens". Estimate run time first; prefer short targeted checks.

**Conductor does one job.** Owner, 2026-12-09: keep the conductor to one job (start ticks, collect acks) and stop burdening it. Workers must grow dynamically, the MassDrift way (a coordinator spins up workers and hands them shards). Before adding code to the conductor (`play-shard-conductor.js`, `coordinator.js` step path), put it in another service: coordinator (spawn, shard map, scaling, pinning, services), ledger (journal, cargo, value), validators (intake), recorder (reads slices itself), gateway. Check each proposal against the MassDrift transcripts and say where we differ.

**Modular and scalable (hard rule).** Owner, 2026-12-07: everything must be modular and scalable. No code may bake in "exactly 2" workers or tie a system to a fixed core, process or machine; where a system runs is configuration. Boarding or distant skirmishes may run as their own worlds at their own rates. Use lists of participants, not shard 0/1 literals; point out existing 2-shard assumptions (e.g. `coordinator.js validateCheckpoints` loops over `[0,1]`).

**Subagent standing orders.** Owner, 2026-12-07: do small edits directly; delegate only large or parallel work and set the model. Haiku: search, reads, log analysis, docs. Sonnet: implementation, refactors, integrations, tests. Opus: architecture, hard debugging, risky decisions. Escalate a tier if tests fail twice or results conflict. Run tests and review diffs before finishing. Subagents don't push, delete or run migrations.

## Project
**Two persistence models (owner, 2026-11-29 onward).**
1. Restore = crash recovery only: a rolling window of recent frames, not an archive.
2. Game-state log = deterministic history: start positions plus each validated action (plus projectile data and a few keyframes). Rejected inputs go to a separate anti-cheat log.
- Durability rule: full disk commit for anything that could cause duping or value loss (cargo, credits, receipts, parts, custody, ownership) and for the game-state log. Recovery data does not commit per tick. Anti-cheat log is batched off the tick.
- 2026-12-07: restore data need not be real time (5-10 s old is fine); move per-tick durability out of the conductor into a lagging service. Ledger must cover inventory, crystals, crystallized parts and surface items. Replay = log every tick's inputs and rebuild from a picture.
- 2026-12-08 (MassDrift alignment, supersedes 1-per-second/keep-5): recovery slice every tick, keep last 8 per worker; on worker death move only its shards; virtual shards as a setting; JetStream on; tick stays 75 ms; no collision pods; build visibility pods; new performance screens link with the existing ones.
- Never delete the owner's old database.

**Mini MMO baseline, master build 3 (2026-11-29).** Pinned as workable: `releases/Amann_Mini_MMO_V1_Master_3.zip`, `docs/MINI_MMO_BASELINE_2026-11-29.md`. Owner-measured (Windows, SSD, 4 ships, AI off): median tick 40.6 ms, p95 69 ms, 12.3 ticks/s, conductor CPU ~30%. A D: HDD durable commit cost ~28 ms. Wins: journal hotfix, SSD, 5-proposal ring, removing duplicated checkpoint work.

**Crew and interiors.** Parked 2026-12-03 (brief on branch `claude/crew-stations-interiors-brainstorm`, `docs/designs/crew_stations_interiors.md`), resumed 2026-12-07 as Mini MMO build 39 (`docs/CREW_WALKING_AND_STATIONS_2026-12-07.md`). Still open: walking during battle, crew count visible, crew's own fleet while crewing and where crew go on death.

**Crew skills per mission, by commands.** Owner, 2026-12-07: skills last one mission and grow from commands actually given at the station's terminal, not time held. As of build 56, `sortie.js` `crewStep` still gives +16 XP every 16 ticks; replace it with XP on accepted role commands, kept in mission state.
