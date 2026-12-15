> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Elephant Goldfish week review, 2026-12-09 (big picture only)

Trimmed review to fit the token budget: Stage 5 only (zoom-out + inventive-catalyst reviewers, Sonnet, docs only, no code). Stages 6-9 skipped.
Inputs: `HANDOFF_2026-12-09.md`, `SESSION_SUMMARY_2026-12-09.md`, `MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md`, headings of `PENDING_WORK_2026-12-07.md`.

## Done this week
- Builds 64-66: clock tick (median 24.5 ms vs 38.3, p95 passes at 8 pilots), mining saved once a second, journal process, value saves off the tick, Services table.
- MassDrift alignment decided (recovery every tick x8, shards by player, JetStream, key-value inputs, 75 ms, visibility yes, collision no).
- Design talk on paper: hand-off, gravity placement, early warning, value holds, bursts.
- Everything committed to git, including the build 66 tree.
**Unproven:** build 66 has not been run by the owner; the 16-pilot clock fix is a guess.

## Problems found
1. **Throwaway interim work.** The mining tally, value queue, journal process and the `AMANN_SETTLE` / `AMANN_JOURNAL` switches all get replaced by the ledger (M5). Two or three code paths live at once.
2. **Design ahead of need.** Gravity, early warning, warm spares, pinning, value tiers, write lanes and bursts are designed in detail while the hand-off they all depend on does not exist.
3. **The coordinator risks becoming the next conductor** (spawn, map, growth, moves, spares, pinning, health, services table all in one).
4. **Missing from the order:** the per-worker recovery stream (hand-off reads from it), removing the exactly-2-workers restore limit, the deferred crash tests, and M6 (sign-off and removing old paths).
5. **One data-folder break, not many.** Hand-off must change the save-fingerprint files; plan a single fresh-data-folder switch.
6. **Doc nits:** session summary still asks what "geographic workers" means (answered in section 15); section 4 still lists the intents store as open (decided in 4b); the M2-M5 table shows the pre-reset order.

## Contradictions and ways out (inventive catalyst)
| Conflict | Way out instead of a compromise |
| :--- | :--- |
| Fast ticks vs value safe on disk | "Saved" = acknowledged by 2 in-memory replicas (JetStream); disk flush behind it once a second. Risk: losing both replicas at once. |
| Group fighters vs spread load | Make shards small cells of 5-10 pilots by default; gravity packs cells while they fit and splits when not. No bystanders dragged. |
| Seamless moves vs crash takeover | Give each shard a synced hot standby; a planned move and a crash takeover become the same "promote the standby" step. Costs memory and traffic. |
| Conductor one job vs lots of coordination | Split the coordinator into a map keeper plus separate placement, health and spawn services; workers pull their assignment from a versioned map. |
| Per-shot objects vs network and hand-off cost | Bursts as one object; send "fires from tick A to B"; clients rebuild shots. Missiles stay separate. |
No false compromise in the reset itself (it picks MassDrift openly).

## Recommended order from here
1. **Owner runs build 66** (both virtual players launchers). Everything assumes the clock path works at 16 pilots.
2. **Freeze the interim value path.** No new conductor-side value work; the ledger replaces it.
3. **Hand-off design on paper**, built on one idea: a versioned, pull-based ownership map over small cells, where planned move and crash takeover are the same operation. Include the recovery stream and remove the 2-worker limit here.
4. **Hand-off network simulation** (no game files touched): cell size 5 / 10 / 50 pilots first; measure hand-off time vs one tick, double-owned or lost ships, lost inputs, shots in flight, bytes between workers.
5. **One fresh-data-folder switch** to bring shards and hand-off into the game; conductor diet can happen alongside.
6. Validators (M2), then ledger (M5) with crash tests, then spares/early warning (M4), visibility (M7), M6 sign-off.

## Decisions for the owner
- Make small cells the default instead of testing it as an option?
- "Saved" for value = 2 memory replicas, with disk behind?
- Hot standby per shard (one path for moves and crashes)?
- Freeze interim value work now?
- Still open: write lanes (sec 14), value-hold tiers (sec 15), bursts (sec 16).

## Owner decisions (2026-12-09, after the review)
- **Small shards are the default.** Shard size is a setting like everything else; no hard-coded counts or sizes anywhere in the game.
- **Value "saved" rule: Claude's call, modular.** A durability setting with pluggable modes: `disk` (batched disk commit about once a second, the agreed rule) and `replicas:N` (acknowledged by N in-memory copies on different machines, disk behind). Default `disk`: on one PC, two in-memory copies die together in a power cut, so replicas add no safety until there are several machines.
- **Standby copies: not decided.** Owner unsure. Default off, as a setting. The hand-off design should first check whether the slices workers already swap every tick carry enough state to act as a free standby.
- **Freeze the stopgap value code** (mining tally, value queue, `AMANN_SETTLE`, `AMANN_JOURNAL` interim paths). No new work on them; the ledger (M5) is where value goes.
