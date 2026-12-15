> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Amann Assault — orbital loop and persistence review

## Evidence from the Windows playtest

The uploaded cargo.sqlite and its matching WAL and SHM opened together in read-only mode. SQLite quick_check returned ok. The Circular Drop event table contains 45 effects from 27 economic transactions. All 45 have an integer committedAtMs and identify pilot:0. There are 42 mining effects and three deployments, with 31 distinct millisecond timestamps. This snapshot establishes that mining into holds was recorded. It contains no Circular Drop unload, sale, second pilot, or component effect. A snapshot alone cannot certify reconnect or restart recovery. The separate events table contains 58 operation records and has its own committed_at column. Avoid adding the two tables’ counts as if each row represented a distinct player action.

The November 27 extraction source assigns docking and physical arrival to the simulation and hold, lot, storage and wallet changes to the cargo worker. It already uses transaction IDs, effects, revisions and ordered records. Its ascent is a timed test transition. The following are proposed requirements and tests, not implemented changes.

## Timestamp and identity contract

Record every authoritative state change across cargo, ships, individual components, loadouts, contracts, control, transit, world state and settlement. Record when the server accepted the request, the world tick and phase when it took effect, and the UTC time when each responsible service committed it. If the world pauses or a service catches up after an outage, preserve the original effective tick. Show local time to the player with the zone. Preserve unknown times on imported records.

Link request, transaction, effect and resulting receipt. Keep a durable player ID distinct from a round seat, current ship, pilot name and network connection. Include the initiating actor, beneficiaries, stable asset or lot IDs, quantities or changed fields, source and destination, world/round, authority epoch and asset revision. Identify system actions explicitly. Use ordering within each authoritative stream and causal links across services. Equal timestamps already occur in this save. Retries return the original receipt. Record rejected attempts and retry times separately from successful economic effects.

Store history and resulting balance in the same local transaction. An interrupted cross-service handoff must be recoverable from its pending record. Preserve both ends of splits, merges, assembly, destruction, salvage and ownership transfer. Index by player, asset and transaction. Reconcile snapshots against history. Record high-frequency motion and weather via tick-stamped inputs, deltas and checkpoints with a separate retention policy. Avoid blocking a combat frame on a fleet-wide inventory query or a database write for every rendered frame.

## Failure cases to settle before integrating screens

| Risk | Required behavior and test |
|---|---|
| Simultaneous evacuation and sales | Two pilots may sell concurrently. Apply each sale against that pilot’s available lot and wallet revision. Interrupt after debit or after commit but before reply, retry both operations and verify one receipt per sale, correct owners, and conserved stock and credits. Include a double-click from two tabs. |
| Ship switching during ascent | Possession, camera and cargo ownership are independent. Switch to another ship while the dropship spans two layers. Route input only to the newly possessed ship. Resolve boundary hits once and settle only surviving cargo on confirmed arrival. Exercise destruction and window closure on the arrival tick. |
| Zero players on the surface | Track unfinished world work independently of player count. Finish ascent, damage, contract deliveries and pending settlements when everyone leaves. Save location, wrecks, resources and outstanding work before retiring a worker. Verify restart with zero clients and re-entry by a different pilot. Define separately which clocks advance when idle and which freeze on a weather failure. |
| Refit and hull expansion | Track each physical component through storage, install, rotation, removal, damage and salvage. Saved layouts reference an arrangement and rules version. Applying a layout must revalidate available parts, hull size, corridors, bulkheads, hangar fit and reservations. Reject a stale refit racing a launch. Test moving one component and verify the editor’s signed neighbor effects and totals match server calculations. |
| MMO and Circular Drop share screens | Scope accounts, ships, lots and receipts to their approved economy. Prevent a test asset entering the live economy. Circular Drop uses a participating ready roster. MMO allows independent drop-in. Test the last pilot extracting without prematurely starting a round or resetting the planet. |
| Weather, window and destination disagree | Use the same versioned planet clock and coordinates for the hemisphere, contract marker, personal destination and descent authority. Revalidate at launch and arrival. Test a moving window, weather pause and reconnect during descent. |
| Mercenary and supply orders outlive the requester | Persist the agreement, reserved funds, destination and delivery evidence. Keep payment rules explicit for failed delivery or departure. Test a supplier arriving after all players have evacuated and an interrupted payout. |
| Shared history exposes rivals | Keep global records on the server. Authorize per-player inventory/history views and expose only agreed contract information to counterparties. Verify one pilot cannot view another’s private cargo by changing a ship or player ID. |

## First integration gate

Use an isolated copy of a known save and two stable test accounts. Give their ships different cargo quantities and identifiable components. Record opening balances. Have both lift off together, switch ships during ascent, allow the surface count to reach zero, and sell concurrently. Interrupt settlement after a durable commit but before its reply. Restart the same world, replay the requests, and reconstruct both inventories from receipts. Verify timestamps, one credit per successful sale, correct component custody, no loss or duplication, and preserved surface state. Then run the original two-worker performance fixture with history collection enabled and compare tick and frame timings.

This is a source- and save-based preliminary review. No new multiplayer or failure-injection run was performed.
