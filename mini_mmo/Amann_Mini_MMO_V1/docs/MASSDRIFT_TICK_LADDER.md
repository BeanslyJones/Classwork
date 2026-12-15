> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# MassDrift-style Apply/Calculate and incremental tick testing

## Goal
Follow the architecture described in the MassDrift transcripts supplied by the user: assign ownership by entity (not geography), prevent concurrent writes through single authoritative ship owners, calculate from read-only ghosts, defer inter-owner effects to the next tick, and synchronize the game clock through a conductor. Start at MassDrift's approximately 400 ms tick and cautiously decrease it.

## Install and execute (Windows)
1. Keep `nats-server.exe` running on localhost:4222.
2. Extract the archive into a new directory, then in `Classwork` run `npm install`.
3. Run `./test-massdrift-ladder.bat` (PowerShell `./test-massdrift-ladder.bat`). The playable game does not need to be running.
4. Send `bench-reports/amann-massdrift-ladder-*.json` and individual `amann-massdrift-*-*.json` reports to ChatGPT.

The default ladder is 400, 300, 200, 150, 100, 75, 50, 33.333 milliseconds. The default test length is 120 ticks per stage with 10 initial ticks excluded. At 400 ms, 120 ticks represents roughly 48 seconds of simulated scheduling time. Testing ends at the **first** failed p95 or correctness check; it does not automatically change the playable game's tick rate.

Optional settings:
```
$env:SHARD_SHIPS='1000'
$env:SHARD_TICKS='120'
$env:TICK_LADDER='400,300,200,150,100,75,50,33.333'
./test-massdrift-ladder.bat
```

## Protocol
1. Conductor broadcasts **APPLY(t)** with previous committed ship states as ghosts and deferred hits for each owner.
2. Each worker applies its events only to locally authoritative ships, freezes remote ghosts, then acknowledges **applied(t)**.
3. After all applied ACKs arrive, conductor broadcasts **CALCULATE(t)**. Workers update only their own ships, emit next-tick cross-worker claims, and ACK with authoritative owned states.
4. Conductor merges state by immutable ship ID, checks that every ID has exactly one owner, queues claims for tick t+1, and optionally sleeps the remainder of the target tick duration.
5. If processing exceeds the target, the conductor runs late rather than executing overlapping ticks or skipping changes. The stage fails the p95 budget check.

## Critical limitations / deferred work
- The **full 1,000-ship JSON ghost state is still exchanged each tick**, through the conductor. This preserves the previous benchmark's bottleneck; longer 400 ms ticks do not make transfer cheaper per tick. Next major step is true worker-slice swap, compact binary deltas, and message size / serialization timing.
- Real player input validation, per-shard durable JetStream queues, worker crash recovery, collision and visibility services, missile transfer, gateway merged views, and full deterministic single-worker parity are **not** implemented. Claims being deduplicated does not prove correct combat outcomes.
- The conductor does not yet allocate arbitrary virtual shard IDs independently of physical workers; entity ID modulo worker count is still used for this experimental prototype.
- MassDrift's 400 ms server tick is distinct from a 60 FPS renderer and is not a recommendation to slow the eventual Amann Assault combat experience without measuring responsiveness and interpolation.
- Running a stage successfully means only its p95 end-to-end wall time meets its budget, not that all ticks meet the budget, nor that it scales across machines.
