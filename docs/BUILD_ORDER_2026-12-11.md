# Build order (2026-12-11)

How we get from build 66 to the target. Each step is one or more builds, each behind a setting where it changes behaviour, with the old path kept until the owner signs off. Sources: `CODE_REUSE_MAP_2026-12-11.md`, `HANDOFF_DESIGN_BRIEF.md`, `CORE_RULES.md`, `GAME_DESIGN_RUNDOWN.md`, work order 13a-13l.

Rules for every step: no work added to the conductor, coordinator or workers beyond their MassDrift jobs; every number a setting; content from data; the owner runs anything over 5 minutes; Claude does not run long tests.

## Step 0. Owner run (optional, not blocking; decided 2026-12-11)
Optional. Step 3 rewrites the conductor and process wiring that a build 66 run would test, and build 65 already gave an 8-pilot baseline for both tick modes. Worth running only if the owner wants a 16-pilot "before" number to compare the new server core against.

- Run build 66 (both virtual players launchers) and send the two JSON files. Tells us whether the clock tick holds at 16 pilots.

## Step 1. Fix first (small, safe; 1 build)
1. Lock `restart`, `tune`, `speed`, `pause`, `ai` to an admin role (gateway `ctl` and `combat.html`).
2. Value queue never drops items when full; it pushes back instead.
3. Fix `sim.js:1270` and `:1302` (`return` → `continue`).
4. Mark superseded docs; freeze the stopgap value code (already frozen).

## Step 2. Data and settings foundation (1-2 builds)
1. Move `CLASSES` and the 68 tunables out of `sim.js` into data libraries (ship library, weapon library).
2. One settings module; replace the ~300 hard-coded numbers in the reuse map, starting with seats, worker count, tick, window, holds, beam, queue.
3. Id-keyed ship store (add, remove, move) replacing array indices.
4. Retire blob sky, Storm Lab and geo weather; delete dead client modes (~750 lines).

## Step 3. Server spine, MassDrift layout (2-4 builds, written fresh)
1. NATS JetStream on.
2. Conductor (fresh): start tick (with map version), collect "done", reassign a dead worker's shards. Nothing else.
3. Coordinator (fresh): start services, place shards, move-back, drains, live upgrades.
4. Raw-inputs stream + validators; inputs store (latest input per ship) + one-off command store.
5. Recovery stream (last 8 slices per worker); shard map in JetStream key-value.
6. Gateways that can run as many copies (seats and heartbeat per copy; weather out of the gateway).
7. Admission service (open roster, AI stand-ins and test bots join like players).
8. Worker health watcher service; Services table shows every service's load.

## Step 4. Hand-off simulation (before game code moves)
- Build the harness from `HANDOFF_DESIGN_BRIEF.md` section 10: virtual workers on real NATS, delay and loss, worker kills, big battle. Nine PASS/FAIL checks at 8, 16, 32, 64 pilots. Owner runs it.

## Step 5. Shards in the game (1-2 builds, one fresh data folder)
- Workers simulate shard-local ships; slice swap; hit claims addressed to shards; shots move with their shard; crash takeover and planned moves; 1 warm spare.

## Step 6. Take jobs off the workers (services)
- Hangar service (deploy, dock), mining service, crew service (XP from commands), damage service (part hits and part condition), missile lock service, garage stats frozen at launch, weather service + radiation service (change-driven), verifier.
- New health model in the simulation: hull + damage shield + crystal shield + energy pool.

## Step 7. Value spine (written fresh)
- Hot log on JetStream with unique ids; archiver; money (Amann), cargo and item services split by account; 1-second hold; pending items; rewind-to-tick undo.

## Step 8. First full game loop
- Contracts service: Defend contract with the 13j defaults (post, accept, drop, hold, judge from history, approve or auto-pay, refund on failure).
- Drop flow: contract → globe focuses → window and ETA → click landing point → Drop → descend through the crystal gateway inside the target rings (server-owned clock and target).
- Simple test bots (turn to nearest, shoot, rescan).
- Owner play test: post a contract, another player takes it, completes it, gets paid.

## Step 9. Players at scale
- Visibility services (server decides what each player sees); packed frames; planes in the simulation with view toggling; sensors and radar; mission ring.

## Step 10. Then the wider game
- Interior view of your own ship; crew stations in battle; boarding; scanner and line profile; artillery, AoE, bombers, anti-air; supply contracts; salvage; reputation tracks; clans and factions; ship sections; collision (fighters vs dropship test first).

## Step 11. Sign-off
- Re-measure at 8/16/32/64 pilots; crash tests with the owner; remove old code paths once signed off.

## Effort (rough)
Steps 1-2: about 2-3 sessions. Step 3: 3-4. Step 4: 1-2. Step 5: 2. Step 6: 3-4. Step 7: 2. Step 8: 2-3. Steps 9-11: many sessions. These are estimates; the reuse map's per-file sizes are the basis.
