> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# R12 — Mission Radiation and Station Market Preview
**2026-11-23. Separate local integration build; R10 combat and R11 package remain untouched.**

## Start and play
- Requires Node.js 22.13+ or Node.js 24. From `Classwork`, run `start-persistent.bat` on Windows, or `npm run persistent` on macOS/Linux.
- Open **http://127.0.0.1:8092/** in the same computer's browser. This host intentionally binds only to `127.0.0.1`; it is not a public multiplayer login.
- New local test profiles start with a fighter, harvester and energy cell loaded into the hold; optional support battery and mining tools are staged at the station. Load or unload modules before launching. Earlier R11 profiles keep their saved possessions; nothing is silently granted to existing accounts.
- Select a target on the rotating globe. Weather fronts are visible on the globe. After alignment, drop, steer the corridor, mine crystals, extract, dock, then sell cargo at the station. Browser cookie stores the *local test profile identifier*, while equipment and balance reside in the SQLite database.

## Implemented in this release
- Reuses the exact `prototypes/shared/wx/geo/model.js` model to generate deterministic geographic Cinder/Bloom/Brine/Halo radiation by target coordinates, mission seed and mission tick. Front visuals use the same planetary model.
- The authoritative local mission adapter applies a zone-dependent radiation drain during surface operations and evacuation, and zone-dependent mining-energy costs. Optional support halves most radiation drain; optional mining equipment reduces harvest cost. The server recomputes weather, gear and costs; the browser cannot submit a zone, equipment flag, or energy price. Costs and radiation exposure persist with the mission.
- Owned crystals and salvage can be sold at a local test market **only while located at the station**. Fixed server-only preview values: crystal = 24 test credits/unit, salvage = 32 test credits/unit. No cash value, tax, reputation, contracts, or market orders are represented. Sale is atomic, idempotent by operation ID, ownership/revision checked, and persists across restart.
- SQLite schema **v4** adds `wallets`; R11 schema v3 migrates automatically inside the initialization transaction. Never copy the database while the server is running; stop first, back up the *whole* `data` directory, then launch R12. R11 code cannot reopen a migrated v4 database. Existing v1/v2 experimental databases remain explicitly rejected rather than silently migrated.
- Station/mission UI now shows selected radiation condition and its energy effects, and shows the test balance and commodity sale action. Shared R10 combat, graphics, weather coordinator, and player-shard code are not modified.

## Validation performed in Linux
- `npm run test:inventory`: **19/19 pass** (R11 persistence and five new R12 cases, including profile/HTTP auth, migration, weather continuity, sale-price spoofing and duplicate sale/restart).
- `npm run test:weather:geo`: **9/9 pass**.
- `node prototypes/02-combat/test.js`: **pass** after updating the *legacy test harness* to opt into AI, and changing its outdated automatic-torpedo expectation to simulate manually launched torpedoes. Gameplay still defaults to AI off. With manual hold/release, the tested capital kill was ~19.8s; balance is not claimed complete.
- `npm run test:mission`, `node prototypes/08-weather/test.js`, `npm run test:ops`: **pass**.
- `npm test`: **does not pass overall**. `server.test.js` fails three pre-existing spectator-seat cases (`third player spectates`, `spectator cannot grab`, `spectator takes over the empty red seat`). The unmodified R11 archive was separately run and produced the *same three failures*. No seat semantics were changed in this release.
- Automated Chromium visual smoke attempt did not complete in this environment; the UI was not declared visually verified. Windows validation has not occurred. **No Windows installer is included**.

## Limitations and next architecture step
This is **not** the distributed geographic weather service talking to the persistent mission: it is a deterministic adapter to the *same radiation-field mathematics*, intentionally isolated to prevent accidental multi-process state inconsistencies. Future integration must subscribe the authoritative mission/ship worker to the live local tile cache and regional coarse forecast, preserve revision/epoch resync, apply radiation to shared combat and physical cargo, and enforce forecast-controlled extraction windows. Current wreck salvage is still a record selection/settlement path, not physical towing. Test credits are provisional and must not be treated as final contract payouts or a player debt system. R10 and R11 remain rollback points.
