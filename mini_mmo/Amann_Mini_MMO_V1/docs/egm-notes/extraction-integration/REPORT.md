> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Docking, extraction and orbital settlement checkpoint

November 27, 2026. Original R15 simulation, existing two-worker conductor and separate cargo worker retained. This is a local Circular Drop test extension, not a production readiness clearance.

## Delivered

- `circular/sortie.js`: same-owner physical proximity docking, returned passengers, ascent/abort/window phases, pending-arrival damage barrier and terminal extracted state, all checkpointed.
- `circular/mining.js`, `protocol.js`, `cargo-store.js`: durable return-docking custody, verified arrival extraction, finite storage/unload/sell effects and confirmed asset/lot cache. Cargo stays the only economic writer. No per-frame cargo snapshot reads.
- Gateway filters privileged fields; worker validates ownership. UI shows orbital balances, window status, own docking, ascent/abort and unload/sell controls.
- `START_CIRCULAR_EXTRACTION_TEST.bat` launches the new local fixture. Dynamic lobby remains 1–8 pilots for this two-worker test.

[Contract, exact test values and limitations](../../CIRCULAR_EXTRACTION_CONTRACT.md).

## Independent review and corrections

An existing independent reviewer performed bounded read-only source reviews, without changing files or running tests. Its context was reused; this was not a fresh full-project EGM run, nor OS-enforced source isolation.

1. **P1, fixed:** final-tick opposing-worker hits could be deferred until after cargo had entered orbit. Arrival now enters `arriving` during CALCULATE, then the following APPLY consumes remote hits and passenger loss before confirming extraction. A real two-worker runtime regression fires a fatal opposing projectile on the last ascent tick and verifies passenger loss with no extraction effect. The bounded re-audit found this fix addresses the blocker.
2. **P2, fixed:** a crystallizing passenger still aboard could generate a misleading deploy event. Deploy now requires physically alive surface state or the same frame's verified release event when already crystallizing. A coordinator regression docks a ship, destroys its carrier, and verifies its cargo remains ABOARD until LOST, never SURFACE.

No new conservation or receipt-replay blocker was identified in the scoped reviews. Prior full EGM records and failures remain unchanged in the archive; this report does not supersede their production/security limitations.

## Verification

[Complete circular suite](tests.txt): 85 tests, zero failures/skips, with actual NATS 2.11.8 and Node 24.22.3 on Linux.

[Focused lifecycle tests](sortie-tests.txt): proximity/ownership, returned passenger loss, window/abort, checkpoint restoration, confirmed arrival, lost receipt/cargo reopen, overflow retained, sale replay, no reentry, cross-worker final-tick fatal damage and durable docking custody.

The real HTTP/NATS test in `deployment-live.test.js` admits three pilots, mines, replaces cargo/combat processes, rejects another pilot's ascent, confirms orbital arrival while a Rook remains on the surface, restarts cargo after arrival and rejects reentry. It uses actual gateway, conductor, workers and broker. Deterministic coordinator tests seed a mineral lot to exercise orbital overflow and sales independently of pilot steering.

[Original simulation suite](sim-tests.txt) passed, including deterministic 50,000-tick soak. [Original server suite](server-tests.txt) and [1/3/4/8-pilot lobby tests](lobby-tests.txt) passed. Three inline combat HTML scripts parse successfully. These results establish automated correctness checks, not browser/GPU/Windows acceptance or measured four-player performance parity.

## Remaining and rollback

Final descent/ascent visuals, altitude flight and continuous throttle/energy rules, cross-player contract pickup, purchases/building, and a next-round lobby cycle remain open. Twelve-second ascent is explicitly a test abstraction; it does not implement final atmospheric flight. Default grants cover unencumbered same-owner test assets only. Existing security and deployment isolation gaps remain; this is not a hardened public-server build.

Pause admission and drain accepted durable decisions before rollback. Preserve the cargo database, journal, world proposals and runtime-compatible source. Do not discard stores or disable economic integration mid-round to bypass recovery. New launcher sessions are isolated and do not restore a prior production account.
