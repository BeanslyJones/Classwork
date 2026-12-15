> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Mini MMO v1 — pinned baseline (master build 3), 2026-11-29

Pinned by the owner as "workable for now". File: `releases/Amann_Mini_MMO_V1_Master_3.zip` (sha256 `ae9b355e60162e32867c3ddf1185f555c687050dddc0a6cd8dc2bb19a940efa3`).
It is the original Mini MMO v1 + performance hotfix 1 + hotfix 2 + master build 2/3 changes, `nats` dependency bundled. Fresh worlds only.

## Measured by the owner (Windows, SSD data folder, 4 ships, AI off, 1 screen)
| Run | Median tick | p95 | Over 75 ms | Ticks/s |
|---|---|---|---|---|
| D: drive, original journal (302 ms log) | 302 ms | 975 ms | 100% | 2.8 |
| SSD, no hotfix | 212 ms | 274 ms | 100% | 5.0 |
| SSD, hotfix 1+2 | 68.8 ms | 108 ms | 39% | 11.6 |
| **Master build 3 (41 s, 77 samples)** | **40.6 ms** | **69 ms** | **1%** | **12.3** |
Conductor CPU about 30% (was 90%+). Client 59.9 fps. Short run: not yet a certification.
Stage medians (build 3): validate checkpoints 9.8, worker calculate 8.4, proposal write 6.6 (p95 33), journal commits about 9, rest about 7.

## What changed vs the original (all in the zip's CHANGELOG.md / DECISIONS.md)
- Journal hotfix: indexed lookups instead of re-reading every past tick each tick.
- Proposal ring (`AMANN_PROPOSAL_RING=5`): coordinator database stops growing; receipts and FULL fsync untouched.
- Worker apply reuses the previous tick's checkpoint (about 0.2 ms instead of about 3.8); big strings not re-encoded; native clone.
- Server Load page shows durable stages (no NaN); ops server started by the launcher; dashboard links use the real game port.
- `SET_DATA_FOLDER.bat`: keep world data on an SSD. A durable commit costs about 28 ms on the owner's D: drive.

## Not done / known
- Not verified: Windows end-to-end with the real NATS broker under this build, extraction/sale with the economy on, crash and power-loss tests, long idle-in-station runs.
- Proposal write p95 33 ms spikes (suspected WAL flush), validate and calculate about 18 ms combined.
- Weather is not started by the launcher and durable mode rejects weather settings by design.
- Deterministic input log, anti-cheat log, station service and idle throttle are designs only. Replay feasibility test passed on a 2-ship scripted game (tools/replay-test.cjs).

## Reproduce
`node tools/coord-bench.cjs prototypes/02-combat/circular 1000` (real coordinator + 2 real in-process workers), `node tools/fsync-bench.cjs <data folder>`.
Review history and findings: `.claude/` EGM install; review reports were kept in the session scratchpad.
