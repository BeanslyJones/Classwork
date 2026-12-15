> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Live NATS run of build 9 (2026-11-29, container)

Setup: Linux container, nats-server 2.11.8 downloaded from the official release, launcher environment (durable, buffered intake, limits, idle maintenance, passwords), 75 ms tick, data on the container's disk. `tools/sim-players.cjs`, 8 pilots, 40 to 50 s per run. Short runs, not a certification, and not the owner's machine.

| Run | Median tick | p95 | Max | Over 75 ms | Notes |
|---|---|---|---|---|---|
| Normal (5 cmd/s per pilot) | n/a | n/a | n/a | n/a | 13.4 frames/s per pilot, 0 failed commands |
| Flood 60 cmd/s per pilot | 35.4 ms | 43.6 ms | 48.5 ms | 0 of 58 | 21,483 buffered, 0 dropped |
| Flood 250 cmd/s per pilot | 33.0 ms | 46.0 ms | 48.6 ms | 0 of 39 | gateway limit drops the excess (60/s per seat) |

Other results: broker tests all pass (5 of 5); lobby login after the roster closed works live; idle maintenance mean about 2 ms; proposal about 190 KB with 32 ships. The container's disk is faster than the owner's D: drive, so absolute numbers will differ.
