> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Circular Drop deployment contract — version 1

This is an implemented deployment-only test in the original R15 simulation. It is not the complete Circular Drop economy/extraction loop. Current source: `prototypes/02-combat/circular/deployment.js` and the existing durable conductor adapter.

## Configuration and ownership

Enable `CIRCULAR_DURABLE=1`, `CIRCULAR_DROP=1`, `CIRCULAR_DEPLOYMENT=manifest-v1`, `CIRCULAR_RADIATION=uniform-matched-v1`, an isolated NATS_PREFIX and CIRCULAR_DATA_DIR. The gateway and conductor must share the same settings. The lobby defaults to three Rooks per pilot and supports the existing1–8 seat capacity and two teams. Unload selection is shared; changing it clears every pilot's readiness. Admission freezes the chosen configuration.

The persisted deployment configuration is `{version:1,rooksPerPilot:3,unload:'sequential'|'timed'}`. The module validates1–8 Rooks per pilot for engineering fixtures; the lobby currently exposes three. Stable identities are `<roundId>:ship:<id>`. IDs are dense, grouped as dropship followed by its Rooks. Each family has exactly one combat owner, currently alternating families between the existing two workers. This is an ownership table, not the former per-unit ID modulo assignment. Projectile slots retain worker parity ownership.

The dropship uses the existing capital/Grayzer hull. Rooks currently use the existing fighter silhouette and combat stats; the mining loadout is the next stage. The inherited capital recharge effect is disabled for this test because artificial emitters are deferred. Other modes keep their original behavior.

## Physical lifecycle and ordering

Ships begin at the common surface insertion boundary. This is not a normal-descent presentation. The dropship is alive and damageable immediately. Passengers are `aboard`, are not simulated as independent surface targets, follow their carrier position, and are hidden by both existing render paths through the normal hidden flag.

1. APPLY restores previous peer state and applies deferred hits, then accepts authorized commands.
2. Deployment processes self-destruction and pre-existing carrier deaths before considering release.
3. A released Rook becomes alive at the rear opening inside the hull envelope, with an outward heading and ordinary R15 motion. No spawn-immunity timer exists.
4. APPLY replies include authoritative post-release owner state. The conductor shares it with the opposite worker before CALCULATE. Projectile contact on the release tick therefore generates the normal cross-worker claim. Its damage debit follows R15's existing next-tick boundary.
5. CALCULATE runs the original simulation once. Carrier deaths during that calculation also kill every passenger still aboard before checkpointing. Released ships survive carrier loss unless independently damaged.
6. Cargo protocol, journal decision and worker finalization rules remain unchanged. No frame is published before successful commit/finalization.

Sequential release waits until the previous live release clears the hull-plus-ship radius. It has no arbitrary minute delay. Timed release uses that same clearance condition plus at least60 simulation seconds between release starts. First release is at tick0 in both schedules. A pause freezes this clock because no simulation step runs. Configurable conductor pacing is separate from simulation time; test wall-clock duration can be longer.

`dropDestruct` carries only a unit ID from the client. Gateway binds the session seat, conductor routes to the manifest owner, and the worker checks personal ship ownership. Passengers are destroyed with their carrier at the same committed boundary. The test UI allows selecting an available ship and explicitly confirming self-destruction.

## Interfaces and persistence

| Interface | Responsibility |
|---|---|
| deployment.config / manifest / ownerFor | Validate versioned policy; generate dense stable identities and authority mapping |
| deployment.initialize | Instantiate one dropship and its passengers per admitted pilot using original Sim._spawn |
| deployment.command / beforeStep / afterStep | Owner-only physical transitions; release, destruction and passenger attachment |
| deployment.validate / view | Validate restored manifest/queue state; emit owned presentation records |
| worker APPLY | Return keyed receipt plus staged owned state for deployment worlds |
| worker CALCULATE | Accept peer staged ghosts; reject conflicting duplicate ghost inputs; produce checkpoint and manifest projection |
| coordinator | Route commands/hits by family ownership; persist calculationGhosts with the proposal; validate checkpoint/frame correspondence |
| full frame deployment | `{version,unload,ships}`; ships carry stable identity, role, owner, worker, parent, state, remaining aboard count and next release tick |

Both complete checkpoints include deployment state and explicit shard ownership. Source fingerprint now includes deployment.js as well as the simulation and runtime. Older checkpoint binaries must remain paired with their older code. Incompatible recovery fails closed. New launcher sessions use separate data directories and never delete old history.

No cargo quantity, mineral stock, loot grant or orbital credit is created here. Physical ship state is bus-tracked and checkpointed by combat; cargo remains a separate process and sole economic authority. Do not connect the old cargo-service.js/round.js candidates. Future mining must seed test holds through the authorized cargo API and produce validated effects from real contact. Do not infer that the current cargo database already contains these manifests.

## Acceptance and remaining gates

See [deployment evidence](egm-notes/deployment-integration/REPORT.md). Verified:1/3/4/8 pilots, stable IDs, owner enforcement, sequential exit clearance, releases at0/60/120 simulation seconds, death before/after first release, same-tick remote projectile contact, checkpoint recovery, peer-held control indication, and exact client roster replacement.

Still open: actual mining and salvage, economic loss outcomes, docking/extraction/orbit settlement, normal descent, live radiation, production security isolation, warm spares/arbitrary repartitioning, sustained disk/bus retention and four-human GPU performance. The original durable fixture still disables autonomous combat logic; deployment tests do not certify the final fighting experience.

Rollback: stop new admission, pause/drain accepted work, retain the test directory and receipts, and restore compatible source/runtime/checkpoints together. Do not revert only the ownership mapping on an active manifest. Legacy launchers remain separate, unchanged entry points.
