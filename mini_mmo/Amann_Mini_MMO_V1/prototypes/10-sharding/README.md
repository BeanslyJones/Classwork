> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Two-worker NATS conductor — isolated proof of concept

This **does not yet partition production `sim.js`**. That would require transferring per-ship AI state, RNG, frame reads, projectile ownership, collision and intent resolution while preserving replay determinism. Calling this a production two-worker game would be misleading.

With `nats-server` running, open three PowerShell terminals from `Classwork`:

```powershell
$env:BUS="nats://localhost:4222"; node prototypes/10-sharding/worker.js 0
$env:BUS="nats://localhost:4222"; node prototypes/10-sharding/worker.js 1
$env:BUS="nats://localhost:4222"; node prototypes/10-sharding/conductor.js
```

The conductor waits for both workers, publishes 120 ticks, requires ACKs from both, and passes simulated hit claims to the owning worker for application on the **next** tick. Workers own disjoint ID sets (`id % 2`), each with 500 entities. Subjects are namespaced by the normal NATS adapter as `amann.assault.exp.*`.

**Limitations:** The example uses trivial synthetic movement and a deterministic cross-worker hit; it is a protocol/ownership demo, not a load benchmark or game integration. The proof uses NATS Core and cannot recover missed apply messages. Before migrating combat, add deterministic input replay and durable event storage, and avoid conflicting conductor instances.
