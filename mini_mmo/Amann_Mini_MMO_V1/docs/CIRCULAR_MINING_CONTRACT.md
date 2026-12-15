> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Circular Drop Rook mining — test contract v1

Implemented November 27, 2026. This extends the original R15 deployment test; it does not add extraction, orbital settlement, production accounts or general contracts.

## Ownership and bus boundary

Combat workers own ship position, heading, state and beam contact. The separate cargo worker owns crystal stock, hold quantities, mineral lots, grants and committed receipts. Clients can enable/disable an owned Rook's beam; they cannot supply a quantity, crystal hit, grant, beneficiary or successful transaction.

`CIRCULAR_MINING=rook-v1` additionally requires durable Circular Drop deployment. `settings.mining={version:1}` is frozen with the round. Initial test assets are created by the supervisor through the existing bootstrap bus endpoint using a deterministic manifest. Each test pilot has a default-extractor-v1 grant covering their own holds. Actor identities `pilot:<seat>` are local test identities, not real accounts. General accepted-contract obligations remain deferred.

| Boundary | Producer → consumer | Rule |
|---|---|---|
| mineToggle | Session-bound gateway → conductor → owning combat worker | Unit ID and explicit enabled boolean only; personal ownership and alive Rook checked again at worker |
| cargo.snapshot.cargo-1 | Current conductor → cargo | Epoch-authorized round projection of holds/crystals; gateways and stale owners rejected |
| APPLY economy | Conductor → combat workers | Frozen committed cargo snapshot, hashed with other inputs; no client quantities |
| CALCULATE mining | Combat workers → conductor | Real contact requests, beam visuals and enabled state; checkpoint/frame agreement required |
| cargo.prepare / decide | Conductor → cargo | One ordered batch of deploy, mine and loss effects, with existing sequence/idempotency/revision rules |
| Committed frame mining | Conductor → gateway → clients | Confirmed hold totals and remaining live crystals; no wallet credit |

Cargo snapshot is fetched at startup/recovery after pending decisions finish. Normal ticks use the committed cache and update it from the confirmed prepared result after receipt/finalization. Empty economic ticks make no cargo transaction request. This is not a cargo database write from combat, nor a second simulation loop.

## Beam behavior and fixture values

The starter test beam is enabled on Rooks by default and can be switched off. It checks the ship's actual post-movement position/heading and selects the nearest live crystal in its cone, with deterministic ID ordering for equal distance. Nonfatal incoming fire does not stop it. Dead or aboard ships cannot mine. Full holds stop mining based on confirmed quantities; a losing request for contested stock does not falsely disable a near-full miner.

Versioned test values, not final balance decisions:

- Range220 units; half-angle0.65 radians.
- Center rate16 mineral units per simulation second, falling linearly to25% of that rate at the cone edge.
- Fractional work stays in the worker checkpoint. Whole units become cargo requests; switching/leaving a target clears fractional carry.
- Rook capacity60 minerals; dropship test capacity240. Dropships do not mine.
- Three initial100-unit crystals per pilot; geometry is deterministic from the insertion layout. The current fixture has no terrain occlusion model or live weather response for beams.

Cargo serializes contested requests and caps each grant by available stock and remaining capacity. Within one tick, equal-time requests use the versioned effect/ship ordering; cross-tick work follows journal order. A depleted crystal disappears from presentation once the zero-stock result commits. No mineral is removed merely because a beam animation is visible.

## Deploy and loss transactions

New `deploy` effect: `{kind,workerId,order,effectId,holdId,holdRevision,grantId}`. Cargo verifies the grant and initial revision and transitions only ABOARD → SURFACE. It creates no quantity. Deploy precedes mining in the same batch; loss precedes both. Existing extract/unload/sell ordering relative to each other is retained.

Physical ship destruction is not immediately a crash crystal. When the owning simulation reports crystallized, one loss effect empties its hold and creates one wreck crystal:

`wreck minerals = existing cargo + floor(material value / 2)`

Test hull material values are100 for a Rook and400 for a dropship. This is the single50% material conversion; existing cargo is not halved again. Still-aboard passengers lost with a carrier convert separately when they finish crystallizing. Lost holds cannot grant minerals. Wreck positions come from authoritative crystallized ship positions and are available to later mining ticks. Intact component salvage is not implemented.

## Recovery and boundaries

Bootstrap uses the existing durable idempotent operation. Lost prepare/commit replies, cargo reopen and worker replacement use the existing epoch-fenced recovery path. A committed cargo receipt survives client silence and is applied once. Only after pending decisions are reconciled does recovery refresh the cargo cache and resume physics. Do not reset or delete the database to recover a failed test.

Snapshot fingerprints include mining.js. Use a new isolated directory for a new test build; older checkpoints require their compatible binary/runtime. The new launcher keeps every prior test directory. Current same-user/shared-credential trust limits remain: this is not containment against compromised server workers or a production economy.

No extraction or orbit means these minerals are not spendable. The test UI labels that limit. Production scaling, normal descent, live radiation, warm spares, sustained bus/disk performance and browser/Windows qualification remain separate gates.

Evidence: [mining report](egm-notes/mining-integration/REPORT.md).
