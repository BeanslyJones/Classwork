# Work order: target architecture (big picture, 2026-12-10)
How every part should behave and connect. No code detail. Follows `CORE_RULES.md`. [MD] = MassDrift, [OURS] = our gap-fill (owner approves). Every service runs as several copies, reports its load (time, queue depth, messages per second), and reads all of its limits from settings.

## 1. Core loop (every tick) [MD]
| Service | Does | Reads | Sends | Copies |
| :--- | :--- | :--- | :--- | :--- |
| **Conductor** | Starts each tick; waits for every "done"; on a timeout, gives a dead worker's shards to another worker | "done" reports | Tick start; shard reassignment | 1 |
| **Workers** | Simulate their shards' ships: movement, firing, hits, part damage; two-step tick; swap slices | Tick start, inputs store, other workers' slices, change inputs (section 4) | Their slice; "done"; slice to the recovery stream | Many |
| **Visibility** | Works out who can see whom | Slices | Visibility maps to gateways | Many |
| **Gateways** | Connect players; packed frames out | Slices, visibility maps | Frames to players; player inputs to the raw-inputs stream | Many (a few hundred players each) |

## 2. Inputs (as they arrive) [MD]
**Player** → **gateway** → **raw-inputs stream** (JetStream, stored) → **validator** (checks ownership and legality; keeps no state) → **inputs store** (latest input per ship) → the owning **worker** reads it next tick.
- One-off commands (dock, buy, take a station) go from the validator to the service that owns them (sections 4 and 5), never straight into a worker.
- Rejected inputs go to the **anti-cheat stream**.

## 3. Placement and recovery
| Service | Does | Rate |
| :--- | :--- | :--- |
| **Coordinator** [MD] | Starts and stops service copies; places shards on workers; adds workers under load and removes them when quiet; moves shards back after a set time | Every few seconds |
| **Recovery stream** [MD] | Keeps the last 8 slices per worker; a worker taking over loads from it plus the inputs store | Every tick (written by workers) |
| **Warm spares** [MD, planned] | Idle workers ready to take shards | Off by default |
| **Verifier** [OURS] | Checks saved slices for corruption, away from the tick | Every few seconds |

## 4. Change-driven services (they act only when something changes) [OURS]
These send a worker a small **change input** only when a value changes. Workers never poll them.
| Service | Watches | Sends to the worker when it changes |
| :--- | :--- | :--- |
| **Weather** | Its own emergent simulation | Band and radiation maps on the bus (no worker input) |
| **Radiation** | Ship positions from slices plus weather maps | "Ship entered radiation type X" |
| **Crew** | Who holds which station; accepted commands (from validators) | "Station quality changed" |
| **Hangar / admission** | Launch, dock, join and buy requests; bots | "Add ship to shard" or "remove ship" |
| **Garage** | Builds before battle; parts frozen once the ship leaves orbit | The ship's fixed stats when it launches |
| **Boarding** | Its own small world at its own rate | A shard lock on the ship while boarding; the result when it ends |
| **Interior** | Conveyors, atmosphere, droids, at its own rate | Only results that affect the ship |

## 5. Value (money and items) [OURS, owner's design]
- **Mining service:** reads which ships are mining which crystal (from slices), works out the yield, writes it.
- **Cargo service:** holds, items, parts.
- **Money service:** credits.
- **Market, contracts, reputation:** on demand, or every few seconds.
- All of them write **value events** to the **JetStream hot log**. Each event has a unique id (tick, source, sequence), duplicates are dropped, and an item is pending (unusable) until it is saved.
- **Archiver:** copies events older than X from the hot log to permanent storage.
- **Anti-cheat checker:** reads the hot log and the anti-cheat stream, looking for dupes, cloning and odd trades.
- After a crash, the value services check the hot log, so nothing applies twice.

## 6. Check frequency
- **Every tick (workers, conductor, gateways, visibility):** movement, firing, hits, part damage, slice swap, "done", frames.
- **On change only:** radiation type, station holder and quality, launch and dock, stats after damage, shard moves.
- **Every few seconds:** mining yield, crew XP, archiver, anti-cheat, reputation, verifier, coordinator load checks.
- **On demand:** garage, market, contracts, buying ships.

## 7. What stays close to the workers
Only the inputs store, the recovery stream and other workers' slices. Each is read once per tick. Everything else reaches a worker as a rare change input over the bus.

## 8. Build order
Follow `TODO_MASSDRIFT_COMPLIANCE.md`. Section 4 services come after shards and validators. Section 5 comes after the owner approves the hot-log design.
