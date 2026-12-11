# Plan docs update (2026-12-11)

The plan docs were brought into line with work order 13m-13q, the scalability review (SR) and the scenario walkthrough (D1.1-D7.6), which the owner accepted in WO 13q. Only docs were edited. Nothing was run, committed or deleted.

## HANDOFF_DESIGN_BRIEF.md (rewritten)
- **Slots are now the hand-off unit.** `slot = hash(player) mod slots.count` (default setting 4,096, a new-world-only setting). Slots are grouped into shards (`shards.count` default setting 72 [MD]). A slot holds its ships and everything they fired. Balancing uses measured slot tick time. Projectile ids are now `(slotId, ...)`. A captured ship changes slot only through the hangar (D5.2). Caps limit how big one slot can get (D7.2).
- **Two map records in one KV bucket:** a small `shards` record, which is all the crash path writes, and a `slots` record (D3.5). One map version covers both.
- **Tick-start message:** `tick, mapVersion, lastGoodTick` (13l.5, 13o). The brief explains last good tick and lifecycle value ids (D3.2).
- **Streams:** one stream per purpose with per-slot or per-shard subjects, and `streams.partitions` defaults to 1 (13n.1). The recovery stream's subjects are per shard (SR #19). There is one one-off consumer per shard, not per slot. A new change-packet stream `change.<slotId>` has `applyAtTick` and exactly-once rules (13p, D2.2).
- **Tick gating:** only workers, collision and visibility gate the tick (13o). Validators, gateways and helpers work outside the tick. The 13n queue, health, hand-off-after-2-misses, restart, scale-up and cascade rules are written out with setting names.
- **Takeover:** each shard has its own takeover list, computed by the coordinator, so a dead worker's load is spread (SR #9). The new owner applies claims from last good tick onward (D3.4). **The conductor never picks a worker:** if every target on a list is dead, the shard is marked orphaned and the coordinator places it (SR #16).
- **Attached ships** take their position from the host and stay on their own worker. The hangar service owns the dock link (D3.6). Boarding locks only the host slot (D5.8).
- **Early warning** belongs to the health watcher (`health.*` replaces `warn.*`; SR #20). There is one warm spare everywhere (`spares.count` default setting 1). Coordinator copies use an active-placer lease (SR #5).
- **All timings are in ticks**, and the budgets are percentages of `tick.ms` (SR #10). Ms values appear only as "at 75 ms ticks". `handoff.moveBackMinUpMs` became `moveBackMinUpTicks` (800). `test.takeoverMaxMs` 400 became `test.takeoverSlowTicks` 5 (375 ms at 75 ms ticks). This is a small change in value.
- **Hand-off budget math fixed (SR #8):** `handoff.maxSlotsPerTick = auto`, worked out from the measured cost per slot and capped by `handoff.maxSlotsPerTickCap` (default setting 32). The section 8 estimates were redone per slot.
- **Test ladder:** 5, 25, 50, 100, 250, 500, 1,000, 4,000, 12,000, each run as static, scripted and simple bots. A load profile was added (D7.5), plus per-stream leader measurements and two new PASS checks (no lasting effect from an unconfirmed tick; losing a gated copy).
- Replicas are now 1 in dev and 3 in prod for recovery, inputs and the shard map (SR #14). `nats.maxPayloadBytes` now has one source (the server). The settings table gives each setting a scope: live, restart or new world.

## BUILD_ORDER_2026-12-11.md (revised)
- A rules header gives the exact jobs of the conductor, coordinator and workers. It says old paths stay behind settings until sign-off. Every timing is in ticks.
- **Step 2:** the settings inventory (522 rows, duplicates fixed first) is the input. Step 2 now has a distributed registry, all weather rates as settings (TODO section 13), and a **check that fails the build on new hard-coded numbers**. Weather models now sit behind `weather.model`. **Nothing is deleted at step 2**, so the old 2.4 contradiction is gone.
- **Step 3:** single streams with per-slot subjects, the conductor's exact job, coordinator copies with a lease, placement config, the change-packet stream, gateway routing, admission copies, the **shared service skeleton (13n.2) for every service type**, and the health watcher with degrade steps.
- **Step 4:** the lower ladder, 5 to 1,000, in three modes. **Step 10:** the upper ladder, 4,000 and 12,000.
- **Step 5:** slots, change-packet apply, claims from last good tick, ammo and armour/breach on the worker, the attach rule, and an empty collision pod.
- **Step 6:** the helper services: hangar (owns the dock link; launch by packet), garage, crew, damage (after a breach only), missile lock, heat/power/abilities, **environment/hazard**, **relations**, weather with no pause, **weather smoothing on every layer**, and interior with `interior.events`.
- **Step 7:** **journal**, lifecycle value ids, escrow, **world-object service**, **appraisal/provenance**.
- **Step 8:** **accounts/roster**, **per-player data channel**, **sortie**, **orbital window**, and the contracts rules (D1.3-D1.6).
- **Step 9:** visibility by sensor group, crowd thinning, **missions** and **tether** services, and an area cap.
- **Step 12:** sign-off re-runs the full ladder, then removes old paths and the unused weather models.
- The effort estimates were redone and stay rough.

## WORK_ORDER_TARGET_ARCHITECTURE.md (older sections fixed; 13m-13q untouched except notes)
- A precedence note was added at the top.
- **Section 1:** the conductor waits for tick-gated acks only, carries map version and last good tick, and never picks a worker. Workers no longer do "part damage". They now do ammo, cooldowns, armour and breach detection, and the attach rule. A collision row was added. Gateways are outside the tick. Gateway capacity is now a setting.
- **Section 2:** launch now goes to its owning service, not to a worker.
- **Section 3:** warm spares were "off by default" and are now `spares.count` 1. Rates are now settings in ticks. The coordinator places slots and reads warnings from the health watcher.
- **Section 4:** change inputs became change packets (13p). Radiation became the environment/hazard service. The hangar owns the dock link. Boarding locks the host slot. Damage and relations rows were added.
- **Section 5:** value ids come from the item's lifecycle. Mining follows the world object. The archiver retention is now named, and a journal pointer was added.
- **Sections 6 and 7:** gating and frequencies were corrected, and change packets added.
- **Section 8:** now points to the revised build order.
- **Section 9:** interior events go to `interior.events`, not raw inputs. **9a:** ms shown as "at 75 ms ticks".
- **13 shard size, 13k.3, 13l.1, 13l.6, 13m.2, 13m.3, 13m.4:** each carries a one-line "superseded by" or "narrowed by" note.

## TODO_MASSDRIFT_COMPLIANCE.md
- Stale items were reworded, and none were ticked. Spares are now 1, not off. Hot-log ids come from the lifecycle. Mining follows the object. Re-measuring uses the ladder. Shards became slots.
- A new **section 14** has about 60 unticked items: slots and streams, tick gating, last good tick, takeover rules, change packets and the worker job, the 13n service skeleton for every type, all new services, the contracts rules, settings and weather, and the scale ladder.

## GAME_DESIGN_RUNDOWN.md (minimal)
- **Glossary:** Conductor (gated acks, last good tick, listed targets). Worker (no part damage; ammo, armour and breach; docked ships follow the host). New terms: Slot, Tick-gated, Last good tick. "Recorded history" became **Journal**. "Planet-wide pause" became **No pause**.
- **Combat:** damage goes inside only on a breach, and armour can have several layers.
- **Boarding:** a docked ship moves with its host.
- **Item history:** summary plus journal chain; how far back you can see depends on skill or technology (appraisal).
- **Section 15:** conductor, workers (slots, ammo, armour), no pause, and the scale ladder.
- **Open questions 6, 55 and 58:** marked settled where 13o/13q decided them.

## CORE_RULES.md
- No rule was changed. A dated "Clarifying notes (2026-12-11)" section maps rules 1, 2, 3, 5, 7 and 12 to 13m-13q. It covers gated acks, the tick-start contents, slots, the worker combat job with the attach rule and breach detection, single streams, and the 12,000 target.

## Findings not resolved, and why
1. **SR #15 conductor standby and the process supervisor.** This is an owner decision, and core rule 1 is involved. It is listed in HB section 12.
2. **New gap-fills that need owner approval (CR 11):** lease-held partitions for the gated visibility and collision copies (HB 5.4); the "orphaned shard" rule (HB 7.1); recovery subjects per shard instead of per worker (HB 4.1). The orphaned-shard rule adds one flag to the map write the conductor already makes during reassignment. It is not a new job, but the owner should confirm that reading.
3. **SR #6 full-world ingest per copy.** Workers reading every slice is MassDrift's frozen design. It is handled only by `slice.format` and by measuring at each ladder step, not by a design change.
4. **SR #7 line profile cost.** A cap and cache are named in build step 11, but the settings and design are not written.
5. **SR #11 copy counts and split keys for every service.** Every service gets the 13n skeleton and some split keys are named, but per-service defaults are not set.
6. **D7.6, the meaning of WO 13i.2 "gateways control population".** The suggested answer was itself a question, so the owner must state it.
7. **SR Part G 15, swappable bus vs CR 7.** Build step 3.1 adds a bus interface with NATS as the only implementation. Which rule wins is still the owner's call.
8. **SR Part G 14, weather tiers.** WO 13i (one planetary simulation) still stands. It was not reopened.
9. **Number labelling.** Most new defaults (slots 4,096, cascade limits, health thresholds, `workers.max`, test profile) are starting guesses for the harness to replace. MassDrift quotes and section 8 cost figures are marked as quotes or estimates, not settings. `hotlog.archiveAfterTicks` has no default yet (set at build step 7).
10. **One-off consumer filters during a planned slot move (HB 4.2, 6.1).** Moving a slot between two shards' consumer filters is described, but its redelivery behaviour has to be proven in the harness. The fallback `inputs.oneoff.consumerScope = slot` exists.
