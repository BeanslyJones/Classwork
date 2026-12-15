> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Experimental shared-world two-worker NATS combat (2026-11-22)

## Run

Keep `nats-server.exe` running, then in the extracted `Classwork` directory:

```powershell
npm install
.\test-live-shards.bat
```

The **existing playable game remains single-worker**: run it normally with `start-distributed.bat`. The new launch script runs a **separate real two-process shared-battle experiment**, not independent arenas. A `bench-reports/amann-live-shards-*.json` file is produced with wall times, unique-authority validation, cross-shard hit counts and a merged final unit snapshot.

Recommended first trial: 1,000 ships, 180 ticks. To change the trial:

```powershell
$env:SHARD_SHIPS='1000'
$env:SHARD_TICKS='180'
.\test-live-shards.bat
```

`node prototypes/02-combat/live-shard-smoke.js` runs an offline correctness test without NATS.

## What is actually implemented

- Two **separate Node.js combat processes** initialize an identical deterministic shared roster of 1,000 global ship IDs. Each owns `id % 2 === shard` (500 owned ships per worker).
- Every tick, the conductor sends all *other-owner* ship states as read-only **ghosts**. Each worker only thinks, steers, fires, launches missiles, recharges itself, and updates owned ships. Each worker is the authoritative source of its half of the global unit IDs.
- Both workers calculate concurrently after a NATS tick broadcast; the conductor must receive both ACKs, merges one authoritative record per ID, and checks there are no missing or duplicate IDs.
- Projectiles stay with the shooter worker. They detect collision with ghosts; damage and battery charge crossing ownership are sent as *claims*. Only the defender's authoritative worker applies a remote claim, at the **next tick**, including weak-point checks.
- The first tick injects a deterministic projectile at an enemy ship owned by the other worker. The conductor asserts the enemy lost energy at tick one. Claims use deterministic unique identifiers and the conductor checks duplicate claims.
- Report contains tick wall times, per-worker step times, cross-owner damage claims, owner count, duplicates, errors and merged final snapshot.
- Existing modular GPU ships, optimized weather, performance history, existing server, and the previous isolated-arena shard benchmark are unchanged.

## Known correctness and performance limitations

This is **not yet a fully playable sharded MMO** and must not replace the single-worker production path:

1. Player input routing, multiplayer joining, disconnect handling, shard migration, gateway snapshot streaming and rendering the merged state in browsers are not integrated.
2. The conductor sends **full ghost records every tick**—correct for simple read-only awareness but heavy for scale. Interest-management and binary deltas are needed.
3. Experimental stress-mode reinforcements are disabled to avoid conflicting global ID allocation. Dynamic entity spawn/destruction, persistent salvage, and wreck ownership still need partitioned authority.
4. Cross-shard damage takes effect **on the following tick** (up to ~33.3 ms of extra simulated delay at 30 Hz). Collision/beam arbitration, missile transfer ownership, cross-shard knockback, and several special interaction types still need parity tests.
5. The combat code has existing single-process tests and an existing torpedo-bomber failure. Simulation parity against a single-worker baseline **has not been proven**.
6. NATS Core has no durable replay. Missing ACKs stop rather than silently proceeding. A durable input log, snapshots, checkpoints, recovery, and coordinator leader election are future work.
7. This conductor runs steps as fast as the NATS barrier permits. It is **not** a live scheduled 30 Hz service; FPS/browser latency is not tested here.
8. The global full-frame payload includes per-ship visual arrays, chosen for inspecting consistency, not optimal bandwidth.

## Engineering rationale

Keep ownership single-writer, frozen ghosts read-only, damage delivered once to the owner, and global tick barriers explicit. This is a stepping stone to MassDrift-style distributed simulation; ship movement and auto-gunnery remain real Amann Assault behavior rather than synthetic entity movement. Benchmark against the older isolated-arena upper bound. If this experiment is slower, measure ghost serialization / NATS round-trip / encounter load before adding workers.
