> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Crew walking, stations, suits and taking over ships (build 39, 2026-12-07)

Owner request: walk around inside the ships; pick up guns and suits; leave one ship and take over another. It must tie into the ship builder: tiles go edge to edge on the builder's grid, keep the real shapes, and crew walk the corridors. It must not slow the main game.

This build starts the parked brainstorm (branch `claude/crew-stations-interiors-brainstorm`, 9 open decisions). The owner said "just put it in", so the brainstorm's recommended defaults were used. Each one is listed below so it can be changed.

## How it ties into the ship builder

- Corridors, doors, hatches and lockers are **structure tiles** laid on the ship builder's own grid. On a ship's Inside view they are under "Corridors, doors and lockers"; drag one onto the hull and press R to rotate it.
- Each tile takes one grid cell. A tile must be **inside the hull outline** and must not overlap any part's **real footprint**. The footprints come from the part pictures (build 37), so an L-shaped part stays an L, and its empty corner is free floor.
- **Shapes are shown on the grid.** Each corridor, door or hatch draws a floor arm to every edge it opens on:
  - green: the arm meets a matching arm on the next tile, so crew can step across;
  - orange: the arm opens onto nothing, a dead end to fix;
  - cyan: a hatch's way out.

  The tile list shows each tile's shape as well.
- **Edge to edge:** crew can step from one tile to the next only where both tiles have a corridor opening on the shared edge. A gap, a corner turned the wrong way, or a straight laid across the corridor stops them.
- On a real ship, the server places tiles (`placeTile` / `removeTile`). Only the owner can do this, and only while the ship is docked in orbit. The server checks each tile against the real layout. In the sandbox, tiles are draft items like parts.

## Walking, suits, guns, stations

- The new **Walk aboard** view:
  - board through a hatch;
  - walk by clicking a corridor tile, or with the arrow keys or WASD;
  - press E to use the station, locker or hatch you are touching.
- **Suit sizes:** each suit needs room. Ship fatigues fit everywhere. An engineer rig needs a bit more room. A heavy suit needs a wide corridor, or a big hull where ordinary corridors are already wide enough. A mech needs a mech bay.
- **Lockers:**
  - suit locker: fatigues, engineer rig, heavy suit;
  - armory: sidearm, rifle, breach cutter;
  - mech bay: mech suits.
- **Stations make parts better, never make them work.** A ship flies and fights without crew. Each role counts once per ship:

  | Station | Bonus |
  |---|---|
  | Pilot | +10% thrust |
  | Gunner | +15% fire rate, +5% range |
  | Engineering | +15% cooling, +15% repair, +10% power throughput |
  | Command | +15% sensor range, +10% recharge |

- **Leave one ship and take over another.** Each player holds one thing at a time. Taking a ship's pilot seat means you are flying that ship. To switch ships:
  1. Walk to a hatch.
  2. Leave the ship.
  3. Board another of your ships.
  4. Take its helm.

  Ships you are not holding follow **standing orders**. The owner can grant a station on their ship to another player and take it back.

## Why it does not slow the main game

- Walking is each player's own interior view, outside the battle tick and the per-tick checkpoint.
- Tiles are ordinary layout data, changed only while docked, like installing parts.
- No walking happens during battle in this build.

## Defaults taken (owner can change)

1. Walking while docked comes first; walking during battle comes later.
2. A station makes a part better, never makes it work.
3. Ships nobody holds follow standing orders.
4. Interior state is kept outside the per-tick checkpoint.
5. Crew interiors apply to new worlds only.
6. The owner grants stations and can take them back.

## Still open

- Walking during battle: how boarding and interior fights reach the server.
- Battle-scale weather (from build 38): whether the whole arena takes its landing site's radiation, or battles get their own finer weather.

## Files

- `prototypes/shared/components/crew.js`: walking rules (deck, path, edge-to-edge joins, suits, lockers, stations, bonus, leases).
- `prototypes/shared/components/data/core-structure-crew.pack.json`: suit locker, armory, mech bay.
- `prototypes/shared/components/data/core-types6-stations.pack.json`: station roles and bonuses.
- `prototypes/02-combat/aa-garage-editor.js`: the Walk aboard view, the tile list, tile shapes and tile dragging.
- `prototypes/02-combat/circular/sortie.js`, `intake.js`, `server.js`, `aa-orbital-bridge.js`, `command-menu-model.js`, `orbital-command.html`: tile commands from the page to the server.

## Tests

56 pass:

| Suite | Tests | Covers |
|---|---|---|
| crew | 8 | includes hull outline and L-shaped footprints |
| tiles | 4 | server-side tile placement |
| garage editor | 4 | includes tile shapes and the walk view |
| components, command menu, install, sortie | 40 | existing suites, still passing |

The browser check on the demo carrier worked end to end, with no page errors:
1. Board through the hatch.
2. Put on the engineer rig.
3. Take a rifle.
4. Walk to the helm.
5. Take the helm: thrust shows 38.73 → 42.61.

## Build 40: smart part interactions and the grid (2026-12-07)

The owner asked for parts with smart interactions, parts that fit the grid, and more things found to do.

**Interactions.** 17 placeable parts had no neighbour effect. A new pack (`core-types7-smart-links.pack.json`) adds 20 rules, so every placeable part now has at least one. Some are cons, which makes placement a trade-off:
- heat beside a fuel tank makes the tank fragile;
- a radiation vault beside crew quarters or sensors weakens them;
- engines beside crew quarters ruin rest.

All rules only act on touching parts. A test now fails if any part is left with no effect, or if any rule matches no real parts.

**The grid.** Every hull outline fills its grid. Every part fits at least one hull of a size it is allowed on.

**Found, waiting on the owner:**
1. **Parts outgrow the grid on big hulls.** Parts scale with hull size faster than the hull grids grow, so bigger ships hold fewer big parts:

   | Hull | Room for reactor-sized parts |
   |---|---|
   | Fighter | about 17 |
   | Capital | about 8 |
   | Titan | about 5 |

   On the titan, a reactor is 26 × 26 cells and a hangar is 39 × 39.
2. **Part stats don't reach battle yet.** In battle, only recharge and repair come from the layout. Thrust, fire rate, heat and the neighbour effects show in the ship builder's totals, but battle does not use them.

## Build 41: bigger ships hold more parts; the ship builder reaches battle (2026-12-07)

The owner said "keep going", so both recommended fixes from build 40 went in.

**Part growth.** A part's cells, and its stats that scale with area, now grow with the square root of the hull's size factor. This is the data setting `defaults.partGrowth`, now 0.5; the old rule was 1.

| Hull | Room for reactor-sized parts, before | After |
|---|---|---|
| Fighter | about 17 | about 17 |
| Capital | about 8 | about 15 |
| Carrier | about 7 | about 16 |
| Battleship | about 9 | about 53 |
| Titan | about 5 | about 71 |

Output per grid cell stays about the same. A big ship's total output is similar to before; it just comes from more, smaller parts, so where you put each one matters more.

**Battle fit.** `Layout.fit` turns the neighbour pros and cons into two multipliers:
- speed: engine thrust after the effects ÷ thrust before them;
- fire rate: weapon fire rate after the effects ÷ fire rate before them.

Both are kept between 0.5 and 1.6. They are worked out only when a ship's installed parts change, and kept in the saved checkpoint. In the battle tick this costs one multiplication per moving ship and per firing gun, and nothing is added to the network snapshots. The ship builder shows the result as "In battle: speed ±%, fire rate ±%".

**New engine rules:**
- a radiation core beside an engine: +8% thrust;
- engines packed side by side: −5% thrust;
- cooling beside an engine: +4% thrust.

**Still to do:**
- Crew station bonuses (build 39) don't reach battle yet; crew walk only while docked.
- Heat, power and armour from the layout don't reach battle yet.

## Build 42: hatches on the hull skin; a walkable starter ship (2026-12-07)

- **Hatches on the skin.** A hatch or airlock leads outside only from the hull skin, a cell that touches open space. A hatch buried inside the hull is just floor. When a ship has no working way out, the Walk aboard panel says why.
- **A walkable starter ship.** The starter dropship now comes with an interior: an EVA hatch on the skin, a corridor to the pilot seat, an engineering station, a suit locker and an armory. New players can walk aboard from the start. The starter's recharge bay, battery and repair bay still place themselves around the interior.

## Build 43: blocked exhausts, a faster fit check, a smarter drag preview (2026-12-07)

- **Blocked exhausts.** A part right behind an engine blocks its exhaust: −25% thrust, which shows in the ship builder and in battle speed. Engines now want open space behind them.
- **Performance fix for build 41.** The fit check rebuilt a parts key for every ship on every tick: 3.4 ms per tick at 1,000 ships. Now it costs 0.3 ms per tick at 1,000 ships and 3,000 holds:
  - each tick checks only 1 ship in 16, chosen by ship id and tick, so every machine checks the same ships;
  - holds are found through one index;
  - a ship's fit is recomputed only when its parts change.
- **Drag preview.**
  - A corridor tile shows its turned shape and how many neighbours it joins edge to edge.
  - Any part shows how it would change battle speed and fire rate.

## Build 44: armour reaches battle (2026-12-07)

The battle fit gains a third multiplier, armour: the damage a ship takes from shots.
- It equals the ship's total part hit points before neighbour effects ÷ after them, kept between 0.6 and 1.4.
- A tougher layout takes less damage. A fragile one takes more, for example with heat beside a fuel tank.
- Breach leaks are not affected.
- A new rule: armour beside a reactor, battery or core gives that part +15% hit points.
- The ship builder shows "damage taken ±%" next to speed and fire rate.

## Build 45: crew repair reach; the starter interior can be rebuilt (2026-12-07)

- **Repair reach.** The Walk aboard view marks every part that crew can't reach for repairs: one with no corridor beside it that joins a hatch. Those parts get a red outline, and the panel lists them.
- **Rebuild the starter interior.** The owner can take up any corridor, door, hatch or locker tile, including the starter's built-in ones, and redesign the interior. Built-in parts can't be removed as tiles.

## Build 46: every non-live test passes (2026-12-07)

Two long-standing failures were stale tests, not game bugs:
- **Server test.** Its 3 spectator checks were written for a 2-seat match. The server now defaults to 8 seats, so a third player gets a seat instead of spectating. The test now runs as a 2-seat match.
- **Performance overlay test.** Its sandbox was missing newer graphics settings.

All 179 non-live combat tests now pass.

## Build 47: tidy-up and checks (2026-12-07)

- The ship builder's "In battle" line now sits on its own compact row.
- Checked in the browser: in the hull library sandbox you can lay tiles, board, walk and take the helm.
- All test folders pass: 179 non-live combat tests and 111 others.

## Waiting on the owner

1. **Walking during battle, and station bonuses in battle.** Today, walking and holding a station happen only while docked, on the player's own screen. Making them count in battle needs server-side leases, plus a rule for what holding a station means while a player commands a fleet.
2. **Crew count and crew death.** Should the number of crew be visible? Can crew have their own fleet while crewing? Where do crew go when they die?
3. **Battle-scale weather (from build 38).** Should the whole arena take its landing site's radiation, or should battles get finer weather of their own?
