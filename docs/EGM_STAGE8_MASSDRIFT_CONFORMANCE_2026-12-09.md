> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# EGM Stage 8: plan vs MassDrift conformance, 2026-12-09

One Sonnet reviewer read `MASSDRIFT_REFERENCE_ARCHITECTURE.md` first. It then checked the handoff, the project review and the design critic against it. No code was read.

**Source conflict for the owner to confirm.** Section 0 of the reference says the conductor "only ticks and collects acks". Sections 2.1 and 5 also give it ack-timeout detection and shard reassignment. The reviewer's reading, adopted here: detection and reassignment are MassDrift's conductor jobs, so a separate "health" service is drift.

## Classification
**MassDrift:**
- the conductor's tick, acks, ack timeout and shard reassignment;
- the move-back delay;
- workers and the two-phase tick (M1);
- the recovery stream of the last 8 slices **per worker**;
- the full all-to-all slice swap;
- validators and the raw inputs stream;
- the intents store;
- N gateways;
- visibility pods;
- collision pods (missing from our roadmap: check whether our workers do collision);
- warm spares (planned by MassDrift, not yet built by them);
- NATS and JetStream.

**Our gap-fill** (MassDrift is silent; each needs owner approval):
- the ledger;
- the recorder and restore points beyond 8 slices;
- the coordinator split;
- the map storage protocol;
- live-move detail;
- the binary slice format;
- the `balance` rule;
- level vs event inputs;
- the Services table and load metrics;
- standby copies;
- spare health checks;
- weather as a service;
- journal lanes, bursts and early warning (all deferred).

**Owner decision that differs from MassDrift (approved):** small shards by default, with size as a setting. MassDrift's 72 was only a "let's say" example.

**Drift to remove:**
- interest-filtered per-shard slices and a binary format as prerequisites (measure first; MassDrift swaps full slices and reached 12k players);
- a shard-keyed recovery stream;
- a separate health service;
- per-machine ack aggregators;
- `gravity` placement;
- a replicated key-value map with diffs (start with one versioned map in the coordinator);
- a partitioned ledger with escrow and rewind before any problem is measured;
- value tiers, bursts, early warning and the weather service before the server is proven;
- keeping `AMANN_TICK=conductor` and the 2-worker paths past M6.

## Simplest MassDrift-consistent options for open gap-fills
| Gap | Option |
| :--- | :--- |
| Ledger | One service on the journal pattern; add copies only if queue depth shows a limit; owner signs off the design. |
| Persistence beyond 8 slices | None for now; 8 slices plus the intents store. |
| Live move | The same path as takeover: the old worker stops, the new one loads from the recovery stream and the intents store, and the map version bumps. Add prepare/commit only if a test shows double ownership. |
| Coordinator | One coordinator, run as copies; split only if a measurement shows it limits scale. |
| Conductor or NATS death | Restart it under the process supervisor; no election logic. |
| Inputs | Everything goes through the raw inputs stream, which is durable. |
| Spares and standby | Spares as a setting, off by default; no standby. |
