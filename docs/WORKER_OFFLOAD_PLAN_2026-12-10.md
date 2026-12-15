> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Worker offload plan (draft, 2026-12-10)
Goal (owner): workers keep only MassDrift's job (simulate ships, two-step tick, swap slices). Everything else is read from the bus. Changes reach a worker only as inputs, and only when something changes.

## Each extra job in build 66 workers
| Job today | Moves to | What the worker still does |
| :--- | :--- | :--- |
| Mining effects (`mining.js`) | **Mining service** reads slices (beam on, which crystal), works out the yield, writes to the hot log | Nothing beyond the ship's beam state |
| Crew stations and timer XP (`sortie.js crewStep`) | **Crew service**: who holds which station; XP from accepted commands (sent by validators) | Receives a "station quality changed" input only when it changes |
| Deployment and docking | **Hangar or admission service** decides launches and docks | Adds or removes the ship from its shard when told (an input) |
| Per-tick fingerprint (build 64) | **Verifier service** checks slices from the recovery stream | Nothing |
| Garage fit bonuses | **Garage service**, before battle. Parts are frozen once the ship leaves orbit | Uses the ship's fixed numbers; only damage changes them, and hits are already the worker's job |
| Weather and radiation | **Weather service** publishes band changes; a **radiation service** spots when a ship enters a new radiation type | Receives a "radiation type changed" input only on a change |

## How often each check runs
- **Every tick (workers only):** movement, firing, hits and part damage, the slice swap, "done" reports.
- **Only on change (event-driven):** radiation type, station holder or quality, deploy and dock, stats after damage.
- **Every few seconds (services):** mining settlement, crew XP, the archiver, the anti-cheat checker, reputation.
- **On demand (services):** garage builds, market, contracts.

## Next: big-picture EGM (not run; budget)
Run a Stage-5 zoom-out over `CORE_RULES.md`, `MASSDRIFT_SERVICE_MAP_2026-12-10.md`, `TODO_MASSDRIFT_COMPLIANCE.md` and this file. Ask it to:
- confirm each move;
- find anything else on the workers;
- draw how all the services connect;
- rank checks by how often they run;
- mark what must stay close to the workers.
