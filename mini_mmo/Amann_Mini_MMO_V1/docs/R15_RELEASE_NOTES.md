> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# R15 — Integrated Modular Sortie (2026-11-24)

R15 is a separately installable local-playable integration of the map click, descent, existing combat engine, moving salvage, weather modifiers, extraction, item condition and station settlement. Eight optional modules have independent disable/enable gates, persistent configuration, boot-time mandatory-off overrides and mission-pinned capabilities. Core auth/ownership/inventory/settlement are never disableable. A local wreck requires proximity to retrieve and preview-market sales have their own kill switch. Separate ops controls may start/stop the R15 host and NATS-style service processes independently.

Verified: R15 Node integration suites, HTTP service checks, standalone existing combat, fleet and weather tests; browser DOM rendering against a no-network in-memory source fixture. The archive contains a Windows batch launcher, NOT a Windows-verified executable installer. R12-R14 archives/DBs remain unchanged.

Not present: production 8k-player distributed simulation, real multiplayer identities, live region-tile weather authority, shared 3-layer battles, real economics, boarding/interiors, faction systems, and final descent artwork. See `docs/R15_INTEGRATED_SORTIE.md` for precise scope.
