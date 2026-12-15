> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Circular Drop — owner resolutions after EGM review

## CD-DISCONNECT-01 — approved

Source: owner replied “Yes” to the proposed five-point disconnect rule in this conversation after the completed EGM review. This is a design approval, not an implementation/test result.

- Disconnected players’ ships remain in the world and follow the existing unattended-flight rules.
- The player may reconnect and regain control, subject to the existing personal-exit rule. Reconnection does not authorize a new drop after personal departure.
- Disconnecting never automatically abandons or destroys ships.
- Once all of a disconnected participant’s ships are extracted or destroyed, that participant no longer blocks the next round’s readiness check. This removes their readiness requirement; it does not automatically enroll or ready them for another drop.
- Cargo settlement continues independently. Disconnection and readiness retirement never erase pending cargo, receipts or settlement obligations.

Connections, current-sortie participation, physical ship state, settlement and next-round readiness must be separate fields. Remaining players still need to finish and explicitly ready up. A connection loss is not an abandon command.

### Acceptance cases to implement

1. Disconnect with ships still active: ships continue; no automatic self-destruct; the participant still blocks next-round completion.
2. Reconnect before personal departure: regain authorized control without duplicate ships, actors or cargo.
3. Permanently disconnect; all ships subsequently extract or are destroyed: remove the disconnected participant from the next-round readiness barrier without deleting records.
4. Disconnect after extraction but before pressing Ready: other finished, ready participants may proceed; pending settlement remains recoverable and idempotent.
5. Attempt reconnect after personal departure: preserve menu access and history but deny re-entry to that sortie.
6. Replay the final-ship outcome and retirement event: one retirement, no duplicate receipt or automatic enrollment.

### Review disposition

This decision supplies the previously missing gameplay rule behind D7-2 and Z8-2. Its implementation transition schema, reconnect tests and bus integration remain to be specified and verified under A3/CB9-4. It does not close the entire lifecycle finding or certify candidate code.

Other EGM findings remain open. No changes to game source are made by this record.


## CD-RADIATION-01 — initial slice scope approved

Source: owner replied “Yes” to the proposed initial Circular Drop radiation scope. The prior attempt to save this decision failed because the workspace disconnected; this entry records that existing approval.

- All participants start in the same native radiation type.
- Native/core efficiency is 100% matching, 67% adjacent and 34% opposite, using the established four-type ordering.
- The extraction window is 20 minutes open, followed by 20 minutes closed.
- Artificial protection and recharge emitters are deferred from the initial slice until their remaining interactions are settled. This is a scope deferral, not removal from the long-term architecture.
- Previously approved orbital-arrival validation and coordinated planet/window pause still apply. Starting ascent does not itself establish successful extraction.

This resolves the initial inclusion/exclusion policy behind A1; concrete field fixtures, schedule origin and crossing validation remain engineering specification and test work. No runtime behavior or performance is certified.

## CD-CARGO-BUS-01 — cargo remains bus-tracked

Source: owner explicitly confirmed “So yes we need to keep it on the bus then,” after discussing hacks, exploits and duplication.

Authoritative cargo changes, reservations, transfers, destruction and extraction must be tracked through the bus and durably recorded by the cargo authority. Cargo state resides in authoritative storage; transient bus delivery alone is not a durable receipt. Cargo workers remain independently deployable and scalable, with one active writer per owned hold/lot. Clients request actions and cannot assert quantities, custody or successful extraction.

Engineering constraints carried into the specification:

- Retry identifiers and immutable operation payloads return one result, never an additional grant.
- Reservations serialize competing stock/capacity claims. Source and destination custody cannot both make the same cargo spendable.
- Ownership generations reject stale worker commits; state revisions reject old projections.
- Durable accepted work and pending transfers survive crashes and lost replies; unconfirmed acceptance must not be displayed as committed.
- Batching may reduce message overhead but must preserve individual effect identities, authoritative order and a complete audit trail. It must not become a validation bypass.
- High-frequency ship motion remains with combat owners. Contract evaluation is a separate event-driven server module, not a synchronous per-frame dependency. Relevant cargo/contract outcomes pass through explicit bus interfaces.
- Diagnostics must expose backlog age, retries, rejects, owner generation, transaction identity and per-hop timing.

Acceptance cases: replayed operation, competing claimants, nearly full hold, source/destination crash, duplicate extraction, stale-worker commit, reordered response and reconnect during settlement. Require conserved stock/custody and exactly one economic effect. These are required future checks, not passed tests.

## CD-OVERFLOW-01 — orbital storage overflow approved

Source: owner replied “Yes” to allowing extraction to succeed while excess cargo remains aboard the extracted ship, available for sale or later transfer after freeing or expanding orbital storage.

- Full orbital storage does not prevent otherwise valid extraction.
- Unloaded quantities must fit available orbital storage. Excess cargo remains in the extracted ship’s existing hold, within its capacity, rather than being duplicated into station storage or discarded.
- The player may sell eligible retained cargo, free station space or expand storage before unloading it. Existing contract entitlement and confirmed-settlement checks still apply; this decision does not override a beneficiary’s rights or allow spending an unconfirmed extraction.
- Every unload, sale and custody change passes through the authoritative bus-tracked transaction path with durable receipts. Showing the same cargo in ship and station views must never make two spendable copies.
- Pending extraction confirmation, disconnect or service recovery preserves custody and outstanding operations. A retry must return the original result, not credit the cargo again.

### Acceptance cases to implement

1. Station at 990/1000 with 60 units successfully extracted: at most 10 units enter station storage; at least 50 remain aboard until sold or transferred. No loss and no capacity overrun. Automatic versus explicit unloading is a UI/engineering choice, not required by this ruling.
2. Station already full: extraction completes and all cargo stays aboard; no hidden overflow container or unlimited storage is created.
3. Sell retained eligible cargo: debit its ship hold and credit the entitled wallet once; retry does not repeat either effect.
4. Two extracted ships request the same remaining station capacity: serialized reservations prevent overfill and retain all untransferred quantities aboard.
5. Crash before/after transfer or sale acknowledgement: recover one custody outcome and one receipt, with no duplicate minerals or credits.
6. Expand/free storage then unload: move only the available quantity once and preserve the remainder in the hold.

### Review disposition

This closes the owner-policy question for orbital overflow associated with supplemental CA-4 and consolidated A4. It does not close transaction, capacity, recovery or implementation acceptance gates; those remain engineering work. No game source changed in recording this ruling.
