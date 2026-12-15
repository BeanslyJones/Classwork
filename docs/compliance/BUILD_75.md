# Build 75 compliance (new conductor, step 3B), 2026-12-12

Format follows `docs/COMPLIANCE_CHECK.md`. Reviewer: a read-only review agent (verdict conditional PASS); the file below was written by the main session, which also re-checked the reviewer's race findings against the code.

| # | Rule | Result | Notes |
| :--- | :--- | :--- | :--- |
| 1 | CR-1/CR-2: the conductor does one job (start ticks, collect gated acks, copy takeover lists, mark all-dead lists orphaned) plus the passive standby lease (X-01) | PASS | `conductor.js` (283 lines) has no health, placement, money, validation or game logic. Two small acts sit inside the copy: it takes the first LIVE worker from the coordinator's takeover list, and it marks a dead worker `fenced` in the map. Neither is a choice outside the list. The stretch alarm only raises an event and a counter. |
| 2 | No game code imported | PASS | Only `./maps.js` and an injected bus. A test checks the requires. |
| 3 | CR-14: no hard-coded numbers | PASS | All numbers are settings in `shared/setting-defaults.js` (`tick.ack.deadTicks`, `tick.gatedRoles`, `tick.maxStretchTicks`, `conductor.leaseMs`, `conductor.leaseBucket`, `conductor.leaseKey`, `conductor.casAttempts`). `node tools/check-new-numbers.js` passes at 4151. |
| 4 | ARC-076: the world waits, no tick skipped, a dead-closed tick not re-run | PASS | Tick numbers stay consecutive in test (b). |
| 5 | `[OURS - gap-fill]` labels | PASS | Ack subjects for collision and visibility, role token `worker`, the lease record, the roster rule, the dead-rule timing. Listed in register row ARC-086. |
| 6 | Register and index | PASS | ARC-086 and the `BUILD_75.md` index row. |
| 7 | Old conductors and coordinator untouched | PASS | No change to `play-shard-conductor.js`, `massdrift-conductor.js`, `live-shard-conductor.js` or `circular/coordinator.js`. The old path stays the default. |
| 8 | Test-only hook `opts.hooks.beforeMapWrite` | PASS | Defaults to `{}`; nothing runs without it. |
| 9 | Races | NOTE | See below. |

## Races (reviewer's list, checked by the main session)

- `stop()` waits for the tick loop (`loopDone`), so a tick in flight is finished before it returns. The reviewer's claim that it does not was wrong.
- After `conductor.casAttempts` tries the conductor emits `takeoverGaveUp`; it is an event, not silent. Dead members stay dead until the next tick tries again.
- A lease renewal already in flight when `stop()` runs can still complete; it only updates the lease record, and no new renewal starts once the mode is stopped. Minor.
- `lastGood` is read in `reassign` and published at tick start; safe only because the loop runs one tick at a time. Keep it that way.

## Tests

`spine/conductor.test.js` 7 of 7 (four consecutive runs, no flakes), bus 8, streams 8, maps 5; `setting-defaults`, `settings-registry`, `new-numbers`, `server.test.js` pass; every `circular/*.test.js` passes except the two known baseline failures (`checkpoint-codec`, `crew-leases`). Independently re-run by the main session against a JetStream test server.

## Decisions for the owner

1. `lastGoodTick`: the builder followed HB 5.2 (a tick closed by the dead rule is skipped over; the next fully acked tick becomes good), not "all lower ticks must be good".
2. Does a spare that owns shards ack ticks? Built as yes.
3. `conductor.leaseMs` must exceed `(deadTicks + 1) * tick.ms`; default 375. A timer-based renewal may be safer than per-tick renewal.
4. The role token is `worker` on the wire and `workers` in `tick.gatedRoles`.
5. Not built: `tick.catchUp`, `tick.ack.deadMode`, map-version history lookup (HB 3.3).

No fresh data folder needed.
