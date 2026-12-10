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
