> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Circular Drop extraction test contract

November 27, 2026. Extends the deployment and mining contracts. This is an isolated test economy in the original R15 conductor/worker path, not the final descent presentation or a replacement game.

## Authority and interfaces

- `circular/sortie.js`: checkpointed physical docking, ascent, abort, pending arrival and extracted ship state. Uses the existing family combat owner; no additional simulation loop.
- `circular/mining.js`: converts verified physical frames into economic effects, then updates its confirmed cache only after cargo and worker receipts. No direct inventory writes.
- `circular/cargo-store.js`: sole hold/lot/storage/wallet writer. Commands and receipts use the existing authenticated, epoch-fenced NATS adapters and durable conductor journal. Cargo remains a separate process.
- `server.js`: authenticated session seat supplies the actor; public commands cannot supply quantities, grants, arrival proof or balances.
- `combat.html`: dock/ascent/abort and orbital unload/sell controls; displays confirmed storage, credits and Rook hold quantities. Selling is one test credit per mineral.

Commands: `dockOwn`, `ascend`, `abortAscent`, `orbitUnload`, `orbitSell`, `orbitSellStation`. Public payload contains type and unit only. Commands are owner-checked by the combat worker; economic effects additionally validate grants, revisions and lot beneficiaries. Repeated sell/unload orders for a source in one tick are coalesced; repeated requests on later ticks operate only on remaining stock.

## Physical lifecycle

Dock requires an alive Rook physically within 85 world units of its alive, surface-phase original dropship. Same-pilot ownership authorizes both sides. Returned ships remain aboard and are not automatically unloaded again. A revision- and grant-checked `dock` effect records SURFACE → ABOARD custody in cargo through the same durable bus transaction. Carrier death destroys returned passengers as well as unreleased passengers. Dock/extraction clears held controls and active launch gestures.

Ascent is a **12-simulation-second abstract test transition**. The carrier remains vulnerable and uses existing surface movement during this transition. This is not implemented high-altitude combat, altitude physics, ascent energy balancing or final ascent/descent visuals. Begin/abort controls are discrete test controls, not the final continuous-throttle mechanic.

The window is open for 1,200 simulation seconds, closed for 1,200, starting open. Pauses freeze it. Closing the window during ascent returns the phase to surface without an orbital transfer. After the duration, the carrier becomes `arriving`, still physically alive. On the next APPLY boundary, preceding-tick remote hits and passenger losses resolve first. Only a surviving carrier becomes `extracted`, before the next ghost exchange. This prevents fatal last-tick hits from being discarded after economic settlement.

Arrival includes the carrier, remaining launch queue and returned docked ships only. Ships left on the surface continue playing. Extracted ships cannot abort back to the surface or re-enter this round. Ordinary pilot controls cannot operate extracted ships. Cross-pilot pickup and the contract system are deliberately not connected through a default grant shortcut.

## Orbital economy

Each pilot has a finite test station (120 minerals) and wallet. Extracted cargo remains in its original finite hold. Arrival does not automatically empty holds or overflow storage. Explicit unload moves only available station capacity; the rest stays aboard. The pilot may sell aboard cargo or stored cargo, then unload again. These operations can occur while other ships/players remain on the surface.

The conductor's recovery snapshot contains assets and lots; only the role-authorized conductor may request that world projection. Ordinary ticks update the cache from committed changed/deleted records, without per-frame cargo reads. Client presentation includes balances and hold status, not the private lot/grant records.

No purchases, building, multi-round lobby reset or cross-session account economy is implemented by this checkpoint. The launcher creates a separate test data directory; relaunching it creates a new test rather than restoring a persistent production account. In-process worker/cargo replacements recover the current journal and stores.

## Acceptance and rollback

See `circular/sortie.test.js` for physical distance/ownership checks, carrier loss, window/abort rules, checkpoint restoration, arrival receipt loss/reopen, overflow, sale replay and final-tick opposing-worker damage. `deployment-live.test.js` adds real HTTP/NATS ascent, denied foreign ascent, cargo restart after arrival and no reentry.

Use `START_CIRCULAR_EXTRACTION_TEST.bat`. Windows execution and browser/GPU visual acceptance remain unverified. Existing source/runtime-pinned checkpoints are not compatible across builds: preserve them and resume with their matching build. For rollback, pause admission and drain durable decisions, retain all cargo/journal/world history, and switch only to compatible code. Never delete stores or bypass pending receipts to resume a round.

Production identity isolation, authenticated worker responses, bounded command queues and world-scale partitioning remain open; the fixture is not hardened against a compromised server process. This checkpoint makes no production scalability or performance-parity claim.
