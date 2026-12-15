> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Amann Assault — R15 Integration Execution Tracker
**2026-11-24**. Implementation status, not an assurance of production readiness.

| Milestone | Status | Evidence / next connection |
|---|---|---|
| R14 map click and 100× descent camera | **Implemented** | Map/camera and HTTP tests; preserved in R15 |
| Mission/manifest/SQLite reservations | **Implemented** | Existing store and missions tests; restart-safe |
| Combat inside same persistent sortie | **Implemented, local** | Existing 02 Sim, owner commands, checkpoint/reload and battle ticks |
| Weather affects both sortie and battle | **Implemented, preview** | R12 geographic sample at mission target, modifiers and runtime on/off; live per-ship tiles pending |
| Moving cutter / drone salvage and extraction | **Implemented, local** | Existing salvage run and persistent recovered cargo; server gate before packing |
| Wreck location and transfer safety | **Implemented, approximate** | Angular proximity, server-verified pickup and idempotent settlement; detailed in-battle pickup pending |
| Station test market, operator module registry | **Implemented** | Commodity sale toggle, SQLite settings, boot guard, all-modules-off sortie test |
| Separate independent process control | **Implemented in old ops** | R15 preview optional start/stop; NATS, geo weather and rescue remain separate |
| Direct live shared battlefield / 8,000 players / 75 ms | **NOT IMPLEMENTED** | Replace local adapter with multi-host conductor, authority migration, measured benchmarks |
| Cross-layer upper aircraft, rad-submersibles, AA | **NOT IMPLEMENTED** | Unified world coordinates, visibility/engagement targeting |
| Ship builder, energy/heat/interiors/boarding | **NOT IMPLEMENTED** | Canonical ship blueprint and component-network tests |
| Fleet/Mission/Contracts/REP, market/trading | **NOT IMPLEMENTED AS MMO** | Domain model + database events, actor authority and economy safeguards |
| Replay, tribunal, journalism, item provenance | **NOT IMPLEMENTED** | Durable event log exists locally but not full authoritative replays or social features |
| Windows live gameplay + tablet/performance | **NOT VERIFIED** | Run R15 owner playtest; profile under large real battle workloads |

**Next development priority:** owner tests the integrated R15 slice; then implement the full shared world gateway and conductor by extracting interfaces from R15 combat/checkpoint + inventory, without breaking rollback. Keep all optional worker services independently stoppable with visibility/error status. Plan later stages as separate release trains, never mark an unbuilt MMO feature done.
