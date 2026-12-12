# Step 3 build plan: the server spine in smaller builds (2026-12-12)

Source: `docs/BUILD_ORDER_2026-12-11.md` step 3 (items 1 to 9), `docs/STEP3_PROPOSALS_2026-12-11.md` (approved: ARC-076 to ARC-081), `docs/HANDOFF_DESIGN_BRIEF.md`, register PRC-013. Everything is written fresh next to the old code, behind settings, and **nothing is deleted before the step 12 sign-off** (the old conductor and worker path stay the default until the harness in step 4 says otherwise).

Rules that apply to every build: frozen core rules (`CORE_RULES.md`); every number is a setting (registry from build 69); anything not from MassDrift is labelled `[OURS - gap-fill]`; one rules check per build (`docs/compliance/BUILD_<n>.md`); the owner runs anything over 5 minutes.

| Build | Step 3 items | What it adds | Depends on |
| :--- | :--- | :--- | :--- |
| 74 (3A) | 1, 5 | Bus interface in code (NATS the only implementation) and the JetStream streams with per-slot and per-shard subjects: raw inputs, inputs store, one-offs, recovery (8 per subject), changes, maps, hot log. Shard map and slot map in key-value. `streams.partitions` default 1. | build 69 registry |
| 75 (3B) | 2 | New conductor: starts the tick with `mapVersion` and `lastGoodTick`, collects acks from `tick.gatedRoles` only, copies a dead worker's shards from the takeover list, marks an all-dead list orphaned. Nothing else. Runs next to the old conductor, chosen by a setting. | 74 |
| 76 (3C) | 4 | Raw-inputs stream, validators (configurable pre-check list), inputs store keyed `<slotId>.<shipId>` (ARC-077), one-off stream, change-packet stream `change.<slotId>` with `applyAtTick` and unique ids (ARC-078, ARC-079 envelope). | 74 |
| 77 (3D) | 3 | New coordinator as copies with one active placer by lease: places slots and shards, keeps takeover lists, starts and stops service copies, move-back, drains, `placement.<service>` settings. | 75 |
| 78 (3E) | 6, 7 | Gateways as many copies (`gateway.maxPlayersPerCopy`, missing-slice hold), admission service as copies with a ship-id scheme and `admission.maxJoinsPerSec`; test bots join like players. | 76 |
| 79 (3F) | 8, 9 | Service skeleton for every service type (durable queue, health reports, the missed-tick rules, cascade limits) and the worker health watcher (`health.*` thresholds, green/yellow/orange/red). | 77 |

Order: 74, then 75 and 76 (independent), then 77 and 78, then 79. One build at a time, each committed and pushed before the next.

## Known open points (not blocking 74)
- ARC-078 asks workers to ack only after their slice is stored (`recovery.ackAfterStore`); its time cost is measured in step 4, not guessed here.
- "Missed tick" for services that never ack ticks is defined in build 79 (heartbeat per tick or queue lag in ticks); decide there with the owner.
- Standby conductor (X-01): passive until promoted; built in 75 only as far as the setting and the lease, not the supervisor.

## Done when (step 3 as a whole)
The new spine starts, ticks and recovers a killed worker on a test bus with the old game loop unchanged and still the default. The step 4 harness (11 PASS/FAIL checks) is what proves it; step 3 only makes it testable.
