> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# R13 modular MMO roadmap — execution tracker
**Date:** 2026-11-24 · **Source of truth:** `docs/MASTER_GAME_BIBLE_R13.md` and original DECISIONS.

## Roadmap principle
Build and verify one vertical slice at a time; no guarantee that a full 8,000-player MMO can be completed or validated as a single engineering change. Keep the MassDrift-style two-phase simulation, NATS private fabric, and R12 GPU renderer. Test all new capabilities behind explicit module boundaries. Never treat a documented feature as implemented without tests.

| Milestone | Implementation state | Acceptance gate |
|---|---|---|
| M0: reconcile and protect R12 baseline | **Done in local build:** verified R12 ZIP used, new folder/DB, R12 untouched | Re-run owner Windows smoke, ensure rollback and asset comparability |
| M1: recover drop location-to-launch controls | **Implemented in R13:** shared navigation, browser control module, atomic align-and-launch command, persistent command adapter, tests | Owner completes location → align → descent in Windows browser |
| M2: versioned shared core contracts + identity/authorization | **Not implemented** | Validate ownership, packet envelopes, replay rules, per-role permissions, malformed and duplicate commands |
| M3: persistent sortie linked to authoritative combat | **Not implemented** | One ship travels orbit → descent → live combat → extraction → DB settlement without duplicate loot |
| M4: world/weather authority and interest replication | **Partially experimental in R12; not integrated** | Unique planet/region/tile authority, delta versioning, prewarm, failure recovery |
| M5: canonical modular ship interior/exterior blueprint | **Not implemented** | Components, Tetris geometry, corridors, heat, batteries, shields, local damage, access tests |
| M6: mission/contract/REP/faction economy | **Designed in Bible; not implemented** | Separate mission command vs voluntary job terms, escrow, disclosures, audit trail and reviews |
| M7: mobile fleet shards, cross-worker combat, 8K load | **Experimental two-worker simulation only** | Tick validity, beams/AoE stress, atomic worker migrations, owner hardware benchmarks |
| M8: boarding, full layer traversal and custom descent art | **Designed only** | One shared boarding/repair flow, air/ground/rad interactions, owner-approved art |
| M9: moderation, replay, production auth and launch safety | **Designed only** | Threat model, external security review, exploit tests, user controls, incident recovery |

### Modular contracts for next coding cycle
- **MissionService**: `start`, `command`, `advance`, `settle`, `abandon` — server-only; currently preview local and persisted.
- **OrbitalNavigation**: `advance`, `align`, `readiness` — no transport or database; command service grants authority.
- **GameGateway / Conductor / CombatWorkers**: realtime input contract, identity, single writer per ship, phase barriers. Existing R12 experimental combat modules.
- **WeatherPlane**: planet → region → local tile, versioned deltas, subscriptions. Existing R12 experimental geo-weather modules.
- **ShipBlueprint**: unbuilt common definition for ext modules, batteries, corridors, heat, doors, bulkheads, crew, damage and repair.
- **ContractService**: unbuilt independent agreements, escrow, bonus objective tracking, conflicts disclosed/approved; no command power.
- **EventJournal**: unbuilt persistent replay, item provenance, reputation evidence, moderation and journalism.

**Owner-approved direction:** 8,000 players as eventual simultaneous target, 75 ms initial tick target subject to benchmarking; massive capital beams and destruction; voluntary fractal command; no descent minigame, seamless flight eventually. R13 only fixes the current blocker, without pretending the future flight model exists.
