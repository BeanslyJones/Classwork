# Core rules (frozen, owner 2026-12-10)
These rules hold at all times. Breaking one breaks the design. A change to a rule needs the owner's explicit approval, written here with a date.
Source of truth for MassDrift: `MASSDRIFT_REFERENCE_ARCHITECTURE.md`.

## A. The MassDrift layout is frozen
1. **One conductor.** It starts each tick, collects every service's "done", and hands a dead worker's shards to another worker. Nothing else, ever.
2. **One coordinator role** (run as copies). It starts service copies and places shards. Nothing else, ever.
3. **Workers do only MassDrift's worker job:** simulate their shards' ships in the two-step tick (apply, then calculate) and swap slices. Nothing else, ever.
4. **Everything else is its own service,** run as many copies as needed: gateways, validators, visibility, inputs store, raw-inputs stream, recovery stream, and every one of our own features.
5. **Ships are sharded by player.** Shards move between workers only at a tick boundary, by MassDrift's mechanism (recovery stream plus inputs store).
6. **Inputs flow one way:** client, then gateway, then raw-inputs stream, then validator, then inputs store or worker. State flows back: workers, then gateways, then players.
7. **NATS and JetStream** carry all messages and streams.

## B. Adding anything new
8. **A new feature is a new service,** never extra work for the conductor, coordinator or workers.
9. **Services are easy to add; overloading one is not allowed.**
10. **If a feature seems to need a change inside the workers' simulation,** stop and get the owner's decision first.
11. **Anything not in MassDrift is labelled "our gap-fill"** and needs the owner's approval.

## C. Scale
12. **Built for thousands of players.** No service may become a bottleneck. Every service reports its load (time per tick, queue depth, messages per second).
13. **Everything is scalable and modular.** Every part can run as more copies, be swapped out, or be moved to another core or machine without a rewrite.
14. **Nothing is hard-coded.** Every count, size, limit, timeout, rate and threshold is a setting with a default, so changing it never means redoing code. This covers worker, shard, seat and player counts, tick length, batch sizes, retention windows and caps. Small shards are the default.

## D. Value safety
15. **Money and items count only once saved** to the JetStream hot log, each with a unique event id. Duplicates are rejected. Pending items cannot be used.

## E. Game
16. **Weather is emergent.** Performance comes first.

## Clarifying notes (2026-12-11, from owner decisions in WO 13m-13q; the rules above are unchanged)
- **Rule 1, "every service's done":** read as MassDrift's tick-gated pods only: workers, collision and visibility. Validators, gateways and every helper service work outside the tick and never make the world wait (WO 13o; MassDrift reference section 3). The tick-start message also carries the map version and "last good tick", both copied from what the conductor already holds (WO 13l.5, 13o). The conductor copies the coordinator's takeover lists and never picks a worker itself.
- **Rule 2:** "places shards" includes placing slots (WO 13m.1). Early warning is read from the worker health watcher, its own service (WO 13l.8).
- **Rule 3:** MassDrift's combat job includes movement, firing, cooldowns, ammo, projectiles, hit claims, and hull, shields, energy and armour layers (WO 13p). Two owner-approved additions under rule 10: the attach rule for docked or boarding ships, and breach detection (WO 13o). Part damage after a breach is the damage service's job.
- **Rule 5:** players are hashed into small slots grouped into shards; a crash moves whole shards, a planned move can move one slot, by the same recovery-stream path (WO 13m.1). A live single ship never moves on its own.
- **Rule 7:** one stream per purpose with per-slot or per-shard subjects, as MassDrift; the partition count is a setting, default 1 (WO 13n.1).
- **Rule 1 (X-01, owner 2026-12-11):** one active conductor; the standby is passive until promoted.
- **Rule 14 (X-02, owner 2026-12-11):** "small shards are the default" reads as "small slots are the default, grouped into shards".
- **Rule 3, fourth owner-approved addition (CMB-102, owner 2026-12-11):** the per-weapon heat level stays on the worker, like ammo. Power, abilities and bursts stay with the heat/power service.
- **Rule 3, third owner-approved addition (X-08, owner 2026-12-11):** the radiation stat change on a ship runs on the worker, **only when that ship's radiation type changes**, never every tick.
- **Rule 12:** the scale target is `scale.targetPlayers` (default setting 12,000), proven by the test ladder in WO 13n.3.
