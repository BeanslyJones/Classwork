> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Code review part O: shared libraries, weather, standalone prototypes

Date 2026-12-11. Read-only review. Root: `mini_mmo/Amann_Mini_MMO_V1/prototypes` (written `P/` below).
Target read: `CORE_RULES.md`, `WORKER_OFFLOAD_PLAN_2026-12-10.md`, `GAME_DESIGN_RUNDOWN.md` sections 4, 5, 8, 15 and Appendix C.
Tests run: `node --test 08-weather/{bands,rad-map,front-danger,storms}.test.js` = 34 of 34 pass (139 s). A long Band Lab run (seed 42) was measured for the "74%" claim (see Built-claims).

Effort key: "adapt" = effort to adapt the existing code to the target; "fresh" = effort to write it new. S/M/L.
Verdicts: KEEP (use as is), MOVE (into a named service or library), REWRITE (breaks a named rule), OBSOLETE (superseded).

## 0. Headline

1. `shared/components/*` (catalogue, scale, layout, status, crew) is the strongest asset: pure, data-driven, same code on server and browser, 18 data packs, 34 passing tests. It becomes the **Parts and hulls library** (data) plus the **Garage service** (build and freeze) plus the **Crew service** (stations, leases). Keep.
2. `shared/wx/bands.js` + `rad-map.js` + `front-danger.js` + `planet-weather.js` are the target weather: the Band Lab run as one planetary simulation, publishing a rad map. Keep, but the publish path is **per-tick whole-map broadcast, not change-driven per ship**, and the radiation service (tell a ship only when its radiation type changes) does not exist yet. That is the main gap.
3. Three older weather models are still wired into the live combat server and must go: the blob sky (`global.js`, `field.js`, `agents.js`, `render.js`, `gpu.js`), Storm Lab (`storms.js`), and the 3x3-tile "geo" weather (`geo/*`, `geographic-weather*.js`) with fixed zones A to D. All three break "one planetary weather simulation". The geo weather's **transport design** (interest sets, revisions, delta patches, leases) is worth keeping as a pattern for the radiation service.
4. Standalone prototypes: 06-descent contradicts the rundown (a separate mini-game; the rundown says the real descent is flown in the live world). 04-fields is a different attrition model from Appendix C. 09-command's TTL order model is the nearest thing to hired-AI-as-input but is a different (provisional) mechanic. 10-sharding is a 59-line NATS tick-barrier demo, not MassDrift. Little is reusable as code; some is reusable as test data and ideas.
5. Much is hard-coded (section "Hard-coded numbers"): geo weather, crew suits and guns, 02-combat weather effect profiles, layout fit clamps, Band Lab clock constants.

---

## 1. shared/components (the parts library)

Data packs in `P/shared/components/data` (18 files, 187 KB, loaded alphabetically, later packs override earlier): core-art, core-art2-ext, core-descriptions (147 texts), core-fleet, core-hulls (14 hulls, `gridPerUnit` 3.5), core-hulls2-square (7 hulls), core-loadouts, core-loot, core-scales (size and rarity scales, 5 actors, 15 interaction rules, skills, tiers, statScaling, aggregate), core-structure-crew (3 structure tiles), core-types (97 parts, 42 structure tiles, 6 hangars), core-types2-roles (22), core-types3-small-craft (23 parts, 12 interactions), core-types4-condition (11 condition rules), core-types5-art-footprints (112 footprints), core-types6-stations (6 station types), core-types7-smart-links (25 interactions), core-types8-ai (3 types, automation and status defaults); plus `index.json`. No pack has hull "sections" or zones (see claims).

### 1.1 catalogue.js (167 lines)

| Unit | What it does | Verdict | Target | Effort | Note |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `deepMerge`, `mergeList`, `mergeScale`, `mergePacks` (l.23-53) | Layers packs: replace, `$merge`, `$remove` by id | KEEP | Ship library (parts, hulls data library) | adapt S, fresh M | Exactly "data packs can add, change or remove anything" |
| `validate` (l.55-70) | Reports problems, never rejects by size | KEEP | Library loader / garage validator | S / M | Good: warns not limits |
| `cellsOfFootprint`, `normalize`, `rotateCells`, `scaleCells` (l.72-91) | Footprint cells, rotation, area scaling by sqrt(factor) | KEEP | Library | S / M | `scaleCells` has dead fallback code after an early `return` (l.83-90) |
| `createCatalogue` (l.94) with `resolve` (l.108-128) | A part resolved at a rarity rank and size rank: stats scale by area/linear/flat, rarity effect | KEEP | Garage service (freeze point) | S / L | Core of "stats are frozen at launch": output is a plain stats object. See hard-coded list for the `15`, `1`, `30` structure numbers |
| `hangar*` (l.131-147) | Hangar area derives from another hangar x multiplier; `canDock` slack | KEEP | Hangar service data | S / M | Data-driven |
| `conditionFor` (l.151-156) | Condition-percentage rules merged general to specific | KEEP | Garage and repair services | S / M | Supports "condition scales performance" |
| `hull`, `hullForClass`, `hullGrid` (l.158-160) | Hull lookup, class to default hull, grid and outline | KEEP | Library | S / M | Grid size comes from hull data, good |
| `rollLoot` (l.163-173) | Deterministic loot from seed hex | MOVE | Loot or contract service | S / M | Not part of garage |
| `lengthAt`, `structureTile`, `actor` | Linear sizing; interior tiles; actor widths | KEEP | Library, Interior service | S / M | |

### 1.2 scale.js (61 lines)

| Unit | What it does | Verdict | Target | Effort | Note |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `locate`, `colorAt`, `nameAt`, `anchorAtOrBelow` | Open-ended scales: any real rank resolves, colour blends | KEEP | Library | S / M | |
| `areaFactor`, `linearFactor` | Size scale: each class about 5x area of the one below, geometric in between | KEEP | Library | S / M | Default step `5` at l.45 and range `[4,6]` at l.56 are code defaults (settings in `scale.step`) |
| `stepWarnings` | Reports steps outside 4 to 6 | KEEP | Library validator | S / S | |

### 1.3 layout.js (270 lines)

| Unit | What it does | Verdict | Target | Effort | Note |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `gridMap`, `cellInside`, `exposed`, `pointInPoly` (l.13-32) | Hull outline to buildable cells; "touches open space" | KEEP | Library, Garage | S / M | Radiators only work on exposed cells |
| `itemCells`, `occupancy`, `findPlacement` (l.34-56, l.205) | Placement, overlaps, min hull size, auto-place | KEEP | Garage service | S / M | Server-side validation reuse |
| `matches`, `contacts`, `sideRelative`, `evaluate` (l.58-120) | Neighbour pros and cons from interaction rules (`when`, `effect`, `stack`, `rankScale`) | KEEP | Garage service | S / L | All numbers in interaction packs. This is the "garage fit bonuses" engine |
| `fit` (l.110-116) | speed, fire, armor multipliers from layout; clamps 0.5 to 1.6 and 0.6 to 1.4 | MOVE | Garage service (run before launch, freeze result) | S / M | Clamps hard-coded (l.113, 115). Today the **battle** recomputes it (see 1.6), which breaks "frozen at launch" |
| `walkableTiles`, `reach`, `serviceAccess` (l.122-156) | Interior reachability for an actor by ports | KEEP | Interior service, Repair | S / L | Duplicated in crew.js `deck` (two copies of the same edge-to-edge rule) |
| `applyHit` (l.158-186) | Directional damage inward through the grid, soak per cell | MOVE | Needs owner decision (worker job: hits and part damage). Library function the worker may call | M / L | Constants `0.25` step, `0.5` lane, `10` default hp, `0.5*hp` soak (l.158-170). Do not change the worker without owner approval (rule 10) |
| `totals` (l.200-210) | Sum or mean of installed stats, `defaults.aggregate` | KEEP | Garage service | S / M | Data-driven aggregate |
| `automation` (l.219-244) | Sub-AI to master AI wiring, widest path quality, status loss | MOVE | AI service (station automation) plus Garage preview | M / L | Defaults `0.6`, `0.2` have data override (`defaults.automation`) |
| `operations`, `battleFit`, `stationOfType`, `ROLE_FIELDS` (l.246-275) | Who runs each station (crew or AI or none) and the stat effect | MOVE | Crew service (quality per role). Worker gets only "station quality changed" input | M / L | `ROLE_FIELDS` role to stat map is code (l.236). Fallbacks `0.5, 0.5, 0.3, 0.4` and `0.25` (l.256, 264) are code, not data |

### 1.4 status.js (34 lines)

| Unit | What it does | Verdict | Target | Effort | Note |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `levels`, `efficiency`, `definitions` | Per-part heat, radiation, damage levels (data `defaults.statuses`) and efficiency loss per level | KEEP | Garage preview; Radiation service output (`extra.ship.radiation`) | S / M | Radiation is one integer level per ship here, not the core-type match table (see claims) |

### 1.5 crew.js (175 lines)

| Unit | What it does | Verdict | Target | Effort | Note |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `SUITS`, `WEAPONS`, `DEFAULT_NEEDS`, `EXIT_TILES` (l.26-38) | Suits (crew, engineer, heavy-suit, mech), three guns, exit tile names | REWRITE | Data pack (actors and weapons) | M / M | Breaks "nothing hard-coded". Guns `damage 6/14/30`, `range 4/8/1` in code. `core-scales` already has an `actors` list, so suits duplicate it |
| `deck`, `path`, `neighbours`, `touching` (l.49-77) | Walkable tiles by suit width, edge-to-edge port rule, BFS path | KEEP | Interior service | S / M | Duplicates `Layout.reach` |
| `stations`, `lockers`, `exits`, `around`, `survey` (l.79-102) | What can be used from a tile | KEEP | Interior and Crew service | S / M | |
| `createCrewMember`, `wearSuit`, `takeWeapon`, `board`, `leave` (l.105-127) | Crew member state mutators | KEEP | Interior service (interior world state, off the tick) | S / M | Mutates objects in place; fine for a service |
| `bonus` (l.130-141) | Manned station boost per category stat | KEEP | Crew service | S / M | Boost values in data (`boosts` per station) |
| `createLeases` (l.145-166), `takeStation` (l.168-171) | One thing per player; owner grants and revokes; pilot seat = the ship | MOVE | Crew service (state in a stream, so it survives restart) | M / M | Matches "a player holds one thing at a time" and "policy who may take a station". In-memory only; needs persistence and event ids |

### 1.6 index.js, art.js, tests

| Unit | What it does | Verdict | Target | Effort | Note |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `index.js` `loadPacks`, `loadCatalogue` | Node loader reading `data/*.pack.json` from disk | MOVE | Library delivery: serve packs from a data service or hot log, not a local folder | S / M | Hard-wired folder and `assets/components` manifest path |
| `art.js` | Layered tinted icon, browser only | KEEP | Client only | S / S | |
| `components.test.js` (251), `crew.test.js` (104) | Tests | KEEP | Reuse as acceptance tests | | |

**Cross-cutting finding.** `02-combat/circular/sortie.js:255-300` calls `Layout.fit` and `Layout.operations` inside the battle tick (spread over 16 ticks, recomputed when installed parts, crew, radiation or damage level change). That is garage and crew work running in the worker, against `WORKER_OFFLOAD_PLAN` (garage fit and crew stations leave the worker; stats frozen once the ship leaves orbit). The library functions are fine; where they are called is wrong.

---

## 2. shared/wx (weather)

Three generations of weather live in this folder. Only the first is the target.

| Generation | Files | Status |
| :--- | :--- | :--- |
| Band Lab (grid of four gases, jets, eddies, crystals) | `bands.js`, `rng.js`, `rad-map.js`, `front-danger.js`, `bands-worker.js`, `planet-weather.js`, `planet-globe.js` | Target |
| Blob sky (48 gas parcels, keyframes, bus agents) | `global.js`, `field.js`, `agents.js`, `render.js`, `gpu.js` | Obsolete |
| Storm Lab (push, charge, break) | `storms.js` | Obsolete |
| Geo weather (3x3 tiles, 12 fixed storms, zones A to D) | `geo/*` (model, services, protocol, ship-client, view) | Obsolete as weather; pattern worth keeping |

### 2.1 bands.js (276 lines): the Band Lab

| Unit | What it does | Verdict | Target | Effort | Note |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `TUNABLES` (l.19-52) | 31 settings with value, min, max, tooltip | KEEP | Weather service settings | S / S | Good shape for rule 14. Move defaults to a settings file and let the service read overrides |
| `Bands` constructor, `homeGas`, `RESET` | Grid nx x ny (256 x 128), 8 band strips, gases cycle from seed | KEEP | Weather service | S / L | |
| `jet`, `roll`, `windAt`, `eddyAt`, `sampleEddyGrid`, `wrapDX` | Jets, overturning rolls, eddy wind on a coarse grid | KEEP | Weather service | S / L | Pure functions of state; `windAt` also feeds the rad map motion |
| `step` (l.109-224) | One sim step: eddy birth, movement, merge, carry gases (semi-Lagrangian with MacCormack sharpen and rescale), condensation, reactions to crystal, low-pressure spawn plus storm | KEEP | Weather service (the one planetary sim) | S / L | About 23 ms per step on this machine at 256 x 128. One 115-line function; fine, but split for profiling |
| `sample`, `pressureAt`, `bandPurity`, `stateHash` | Reads and diagnostics | KEEP | Weather service (metrics, replay check) | S / M | `stateHash` samples every 97th cell: good for a determinism check |
| `cellMeters`, `detailLayers`, `sampleDetail` (l.241-262) | Stateless zoom detail layers down to 25 m | KEEP | Client and Radiation service (see note) | S / M | Detail is not part of the rad map. Judged radiation uses the rad map only, so zoom detail is visual unless the owner wants it judged |
| `GAME_SECONDS_PER_SKY_SECOND` (23), `PLANET_CIRCUMFERENCE_M`, `DETAIL_*` (l.239-240) | Clock and size constants | REWRITE | Settings | S / S | Rule 14: constants not settings |

### 2.2 rad-map.js (179 lines), bands-worker.js, planet-weather.js

| Unit | What it does | Verdict | Target | Effort | Note |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `leads`, `contours`, `simplify`, `build` | Blurs shares, marching squares per gas, outline per radiation, moving outlines from the wind | KEEP | Weather service (publisher) | S / L | Deterministic, integer maths. About 30 ms per map |
| `encode`, `decode` (RAD2 binary) | Wire format, about 6 bytes a point; maps under 12 KB (test) | KEEP | Message schema on NATS | S / M | Needs a NATS subject and a JetStream retention setting |
| `at`, `index`, `radAt`, `radAtQ` | Whole-number point-in-polygon with even-odd rule; same answer on server and client | KEEP | **Radiation service** (the missing one) | S / L | The judge. Today it is polled by whoever calls it, not event-driven |
| `draw` | Canvas fill from same outlines | KEEP | Client only | S / S | |
| `Q=16`, `SIMPLIFY`, `MIN_AREA`, `LEAD` (l.23-26) | Map precision and thresholds | REWRITE | Settings | S / S | Rule 14 |
| `bands-worker.js` | Browser worker that stands in for the server; `SUB=16`, `LEAD=2` | OBSOLETE | Replaced by the weather service | | Local preview only, "two players' planets only match if started together" |
| `planet-weather.js` | Node worker thread that runs Bands, publishes a map every step with clock `SUB=16`, `LEAD=1`, warmup 120 | MOVE | The weather service process (its own service, not a thread of the game server) | M / L | Today it runs inside `02-combat/server.js:317`. Needs: its own process, publish on NATS/JetStream, shared-clock pause on failure |

Does it publish change-driven? **No.** It publishes a full map every step (11.5 game seconds at the default clock) to every screen. Rundown: "the radiation service checks radiation only when it changes under a ship, never by polling". Nothing in `shared/wx` does that yet. `radAt` plus a per-ship "last radiation" cache would be a small service (adapt M, fresh M), but it must also schedule a re-check when a boundary crosses a ship, which the moving-outline design (`mv` per point, whole-number ticks) makes computable: the crossing tick can be solved per edge.

### 2.3 front-danger.js (56 lines)

| Unit | What it does | Verdict | Target | Effort | Note |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `sense`, `step`, `label` | Danger meter: front fills 1000/s, margin 450/s, drain 400/s, shock 250 on a radiation change, damage over FULL | MOVE | Radiation service (seam discharge and danger margin) | S / M | Matches "fronts and boundaries carry a danger margin" and "seam discharge". `step` is per-tick; as a service it can run only on ships on or near a boundary |
| `TUNABLES` (l.19-27) | MARGIN 2, FRONT_FILL, MARGIN_FILL, DRAIN, SHOCK, FULL, CAP, DAMAGE_PER_S | KEEP | Settings | S / S | Already named defaults; load from settings |

### 2.4 rng.js, planet-globe.js

| Unit | What it does | Verdict | Target | Effort | Note |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `mulberry32`, `hash32`, `noise3` | Seeded stream, stateless hash, value noise | KEEP | Shared library | S / M | |
| `planet-globe.js` | Orthographic globe renderer for orbit menu | KEEP | Orbit menus (client) | S / M | Display only |

### 2.5 Obsolete weather: blob sky and Storm Lab

| File | What it is | Verdict | Target | Effort | Note |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `global.js` (280) | Sky of 48 vector parcels on a torus, keyframes every 5 ticks | OBSOLETE | Band Lab | | A second weather simulation; the rundown allows one |
| `field.js` (138) | Keyframe to grid regions, local warp | OBSOLETE | Rad map | | Still in `combat.html` and `server.js` static routes |
| `agents.js` (191) | Bus adapters for the blob sky: global agent, keyframe log, client | OBSOLETE | Weather service plus radiation service | | Pattern of "log answers `wx.kf.get` for missed keyframes" is good; JetStream replaces it |
| `render.js`, `gpu.js` (156, 237) | Draw blob sky (Canvas, WebGL2) | OBSOLETE | Client draws rad map (`rad-map.draw`) | M for new GPU rad-map shader | gpu.js may be reused as a shader skeleton |
| `storms.js` (185) | Charge and break storms from parcel push; ten pair-event names are NOT implemented | OBSOLETE | Band Lab already births storms at low pressure | | `TUNABLES` shows a "wheel" winner rule (cinder > bloom > brine > halo) usable as data when pair events are recovered from the old spec |

Still referenced: `02-combat/server.js:54-57` serves these, `combat.html:448-454` loads them, `play-shard-conductor.js:9` and `geographic-weather.js:5` require `agents.js`. Removing the blob sky means touching all of those (not done here).

### 2.6 shared/wx/geo (geo weather, 1,000 lines with tests)

| Unit | What it does | Verdict | Target | Effort | Note |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `model.js` `planetAt`, `interpolatePlanet`, `regionFrame`, `coarseSample`, `tileFields`, `sampleTile` | A second planet: 12 fixed storms placed by seed and sin/cos, 4 zones "A to D", pressure, effect anomalies | OBSOLETE | Band Lab | | Fixed-count storms, zone letters, `sin` noise. Not emergent; not the Band Lab |
| `model.js` `topology`, `normalize`, `location`, `tileAt`, `regionOf`, `vicinity` | Tile grid with pole reflection, region ownership, neighbour sets | MOVE | Radiation service (spatial index of ships to rad-map cells) | S / M | Pole join logic is useful; Band Lab grid is plain lat/lon, so adapt |
| `protocol.js` | Lease 4500 ms, batch 64, token checks, `fingerprint` of tile revisions | KEEP (pattern) | Radiation service protocol | S / M | Versioned messages, epochs, seq numbers are good practice |
| `services.js` `startPlanet`, `startRegion`, `startLocal` | Three services: planet state every 5 s, region frame, local tile compute with slots; ledger of player effects (weather manipulation) | OBSOLETE as built; MOVE the ideas | Weather service; weather-manipulation ships (idea) | M / L | Ledger of player-made effects with receipts is the nearest code to "weather manipulation ships". `LOCAL_SLOTS=2` is hard-coded and caps the service at two compute workers (rule 13) |
| `ship-client.js` `shipWeather` | Per-worker interest sets (current, projected and midpoint tile), ref counts, delta cache, effects batching | MOVE | Radiation service client (a worker should NOT hold this; it should receive "radiation type changed" inputs) | M / L | It is the right idea (interest, delta, revision) but placed inside the worker process, which the offload plan forbids |
| `view.js` | Browser adapter that exposes the geo frame through the old blob-sky sampler interface | OBSOLETE | | | Bridge between two obsolete models |
| `geo.test.js` (277) | Tests | KEEP as examples | | | |

### 2.7 02-combat/geographic-weather.js (98) and geographic-weather-service.js (77)

| Unit | What it does | Verdict | Target | Effort | Note |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `profiles` (l.11-16) | Builds per-zone effect factors from the survey scanner and sealed engine affinity (A to D) | REWRITE | Data: radiation effect table (core type x zone type) | M / M | Weather effect derived from equipment affinity numbers (0.68 to 1.31), not the core-type 100/67/34 table; hard-coded factors 0.35 and 0.65 |
| `combatWeather` hooks `begin`, `end`, `sample`, `launch`, `traverse`, `impact`, `detonation` (l.18-96) | Runs inside the combat shard: samples weather per ship per tick, sets `ship.weather`, scales projectile damage, disturbs weather on detonation | REWRITE | Radiation service (type change input) plus Weapons data | M / L | Per-tick sampling in the worker; weather effect math in the worker; falls back to the old blob sky ("compatibility"). Breaks rule 3 and the offload plan |
| `geographic-weather-service.js` | Launches `planet`, `region`, `local <0|1>` as separate processes with a local lock | KEEP (the launcher idea) | Weather service launcher | S / M | Good: separate processes, metrics, status. Hard-coded defaults (see list); roles are fixed to three |
| `02-combat/geographic-weather-live.test.js` (211) | Live test | OBSOLETE with geo | | | |

---

## 3. Standalone prototypes

All five sims share the same tick skeleton (`TUNABLES` map with min, max, tooltip; `mulberry32`; `command()`; `step()`; `stateHash()`), which is a good pattern to keep for service settings. They are pure and headless, so reuse as test fixtures is cheap. The 02 class table (`CLASSES`, speed, turn, energy, cone, damage) is duplicated verbatim in 05 and 09; the target wants this as ship data.

| Folder | What it is | Reusable for the target | Verdict | Effort |
| :--- | :--- | :--- | :--- | :--- |
| 01-juggle (243-line sim, momentum drain, stall, crystallise) | The original juggle: possess one ship, others lose momentum | The rundown still calls the juggle the core skill but uses **standing orders** (the last heading is kept), not momentum decay. Ideas only: stall grace, soft edge steer | OBSOLETE (as code) | adapt L, fresh not needed |
| 04-fields (245) | Radiation emitters as circles with battery-weighted influence, same-colour merge, friendly field zero-loss rule, matchup factors | Closest code to **Appendix C artificial fields** (circular fields, seam where influences tie, merge by colour). But the rules differ: 04 has four matchup factors (same 0.25, strong 0.6, neutral 1.0, weak 1.6), friendly zero-loss unless acting, merged same-colour fields; Appendix C says the first field wins, helpful field halves the mismatch, harmful halves what remains, horizontal arcs blocked by terrain, recharge tiers by supplier energy | REWRITE as the Field service (new rules) | adapt M (geometry `zoneAt`, `seamBetween`), fresh L (rules) |
| 05-extraction (678) | Dropship battery as mission clock, harvester mines crystal, battery vessel, extraction climb, shootable, strand crystallises | Concepts match rundown ("extraction is the settlement point", "out of energy a ship crashes and turns to crystal"). Reusable as data: climb time = `climbBaseSec + climbPerMass x cargo`, climb drain, harvest time. Code lives inside a combat sim, so it is a worker job | MOVE ideas into Mining, Cargo and Ascent services; code OBSOLETE | adapt L, fresh L |
| 06-descent (276) | Cross-section grid loadout (13 placeholder modules, structure/edge/power BFS) then a steer-only minigame with seeded corridor, hull chip, scatter from average tracking error, 50% `prewarm-ground` event | `prewarm-ground` event (start ground generation off-thread) and "tonnage lengthens the fall and reduces steering" are reusable ideas for the real descent. The loadout validator is superseded by `layout.js` and the module list is explicitly placeholder. **The flow itself contradicts the rundown** ("You fly the real descent in the live world (no separate mini-game)") and ignores weather and radiation | OBSOLETE (keep the prewarm idea) | adapt M for descent-scatter formula, fresh M for a real descent |
| 08-weather (html labs, tests) | `band-lab.html` is the Band Lab UI; `weather.html` is the blob sky viewer; `storm-lab.html` is Storm Lab; 08 tests cover bands, rad map, front danger, storms, blob sky | `band-lab.html` and its four tests are the weather service's acceptance suite | `band-lab.html`, `bands/rad-map/front-danger` tests KEEP; `weather.html`, `storm-lab.html`, `storms.test.js`, `test.js` OBSOLETE | |
| 09-command (523 sim, 121 test) | 02 sim plus three hired AI groups taking `attack` and `rally` point orders with a 12 s TTL; unheld ships return to the momentum clock when the order expires; update gating tiers (Active, Reduced, Dormant) | The input shape (`{type:'order', group, kind, x, y}`) is close to the target AI service: semantic orders sent as inputs through validators. The README itself says the TTL model is a provisional design call, and group hiring economics is out of scope. Update-gating by distance is a cheap worker-side idea (gate distances `700`, `1400` hard-coded in settings only for this sim) | Input shape MOVE to AI service; TTL logic OBSOLETE | adapt M, fresh M |
| 10-sharding (29 + 30 lines, README) | Two NATS workers and a conductor with a tick barrier and next-tick cross-shard hit routing, 500 entities each | A 120-tick protocol demo; README says it "does not partition production sim". Not MassDrift (no recovery stream, no inputs store, no shard moves, `id % 2` ownership, NATS Core only so missed apply messages are lost) | OBSOLETE as code; useful as a smoke test of the bus adapter | fresh M for the real conductor |

---

## 4. Hard-coded numbers (proposed settings)

Format: file:line, value, proposed setting or data name.

### shared/components
- `catalogue.js:98` structure tile `hp 15`, `mass 1`, bulkhead `soak 30` (the first two already read `defaults.structureStats`; the `30` is code): `defaults.structureStats.soak.Bulkheads`.
- `catalogue.js:104` `partGrowth` default `0.5`: already data (`defaults.partGrowth`); keep the default in the pack, not code.
- `catalogue.js:156` loot rank bias default `1` : `lootTables.rank.bias` default.
- `scale.js:30-31` colour extrapolation `0.12` darken and `0.1` lighten per rank: `scales.*.extrapolate`.
- `scale.js:45, 56` size step default `5`, expected range `[4, 6]`: `scales.size.step.default / range`.
- `layout.js:113, 115` fit clamps `0.5..1.6` and armor `0.6..1.4`: `defaults.fit.min/max`, `defaults.fit.armorMin/armorMax`.
- `layout.js:158-170` hit step `0.25`, lane `0.5`, default part hp `10`, soak `0.5 x hp`: `defaults.damage.step`, `.lane`, `.defaultHp`, `.soakShare`.
- `layout.js:236` role to stat map `pilot:thrust, gunner:fireRate, command:range, engineer:throughput, hangar:capacity`: station type data (`station.role` already there; add `station.stat`).
- `layout.js:256` battle rules `engineCripple 0.5, hangarCripple 0.5, bridgeLockCap 0.3, bridgeTurn 0.4`; `layout.js:264` engineer armor penalty `0.25`: `defaults.stations.*` (callers pass `sim.T`, so some are already settings elsewhere; the fallbacks here are the only copy).
- `layout.js:208` automation `0.6`, `0.2` fallbacks: already `defaults.automation`.
- `crew.js:26-38` suits (crew, engineer, heavy-suit, mech), guns (sidearm 6/4, rifle 14/8, breach-cutter 30/1), exit tile ids, need widths 0.6/0.8/1.4/2.5: data packs `actors`, `weapons` (new list), `structure.exit`.
- Pack data worth a review (data, so allowed, but they carry design numbers): `core-hulls` `grid.w x h` per hull (fighter 8 x 7), `gridPerUnit 3.5`; `core-scales` `skills.xpPerLevel [0,600,1800,4200,9000]`, `quality [0,0.7,0.8,0.9,0.95,1]`, `tiers medium 0.5 large 1.4`; `core-types6-stations` boost multipliers 0.05 to 0.15.
- Code that duplicates pack defaults: `02-combat/circular/sortie.js:309` falls back to the same skill table; `sortie.js:259-261` `FIT_SPREAD=16`, `OPS_BUDGET=4`. Settings.

### shared/wx
- `bands.js:239` `GAME_SECONDS_PER_SKY_SECOND = 23`: `weather.clock.gameSecondsPerSkySecond`.
- `bands.js:240` `PLANET_CIRCUMFERENCE_M = 1609344 * PI` (1,000 miles), `DETAIL_FLOOR_M 25`, `DETAIL_MAX_LAYERS 12`: `planet.diameterMiles`, `weather.detail.floorM`, `.maxLayers`.
- `bands.js:62` seed salt `0xB4D5`, `:85-91` second roll set `n+2+(seed%3)`, `span x1.6`, `drift x-1.7`, `strength x0.7`, `1-0.4*variety`: `bands.rollVariety.*` (shape constants).
- `bands.js:132` eddy cull `eddyStrength * 0.05`; `:177` cohesion cap `0.24`; `:101` eddy reach cut `9 x R^2`; `:154` MacCormack factor `0.5`; `:252` `0.6/0.4` grain blend: `bands.eddyCullShare`, `bands.cohesionMax`, etc.
- `bands.js:54, 65` four gases fixed (`GASES`, `% 4`, `new Float32Array` x 4): matches the four radiation types, but a fifth type would need code; acceptable only if the owner freezes the number of radiation types.
- `bands.js:21-22` grid 256 x 128 (one cell about 19.75 km): already a setting (`nx`, `ny`), default only.
- `rad-map.js:23-26` `Q 16`, `SIMPLIFY 0.35`, `MIN_AREA 1.5`, `LEAD 0.04`; wire sizes `Int16` points and `Int8` move clamp `127` (l.188-189 in `build`): `radmap.precision`, `.simplify`, `.minArea`, `.leadShare`, `.maxMove`.
- `bands-worker.js:12`, `planet-weather.js:19` `SUB = 16`, `LEAD = 2` and `1` (two different values), `planet-weather.js:44` warmup `120`, `:25` min step `50` ms: `weather.ticksPerStep`, `.leadMaps`, `.warmupSteps`.
- `front-danger.js:20-27` all eight values (already named and exported; make them loadable).
- `geo/model.js:11-12` local tick 16..4000 default 350 ms, regional 350..4000 default 750 ms; `:20-21` `FIELDS 5`, `GRID 3`; `:25` effect lifetime 120 s; `:26` zones `'ABCD'`; `:40-43` tiles 48 x 24, regions 2 x 2 (env vars, so partly settings; limits 4..96, 2..48, 1..8 in code); `:90-91` 12 storms, season period 220 s; `:123-125, 134-139` ambient 0.012 and 0.12, storm proximity `0.18 + 0.82`, power 7; `:171-185` noise 27, 21, 9, 15000, amplitude 0.022, anomaly 0.24 and 0.4; `:187` quantise 32.
- `geo/services.js:12-15` `PLANET_MS 5000`, `COOLDOWN_MS 2800`, `LOCAL_SLOTS 2`; `:289` 1700 ms republish; `:296` pressure feedback `0.002` and cap `0.15`; `:332` local timeout 400. `geo/protocol.js:5-6` `LEASE_MS 4500`, `BATCH 64`. `geo/ship-client.js:7-8, 12, 207` heartbeat 1000, request 350, lead 0.75 s, radius 1, pump 110 ms.
- `agents.js:211, 251` blob sky `kfEvery 5`, `lead 2`, `regionSize 250`, `res 32`, `D 24`, `warpScale 70`, `warpPeriod 60`, `keepBehind 2`; `:371-372` size clamps 1000..5000, parcels 3..40, `12 x size^2`. (All obsolete.)

### 02-combat weather glue
- `geographic-weather.js:10-16` `neutral` profile; per-zone profile factors `0.35`, `0.65`; `:47` freshness 1800 ms, tick divisor `3`; `:85` clamp `0.45..2.1`; `:88` detonation threshold 25 damage, disturbance `damage/240`, cap `0.24`. Settings: `radiation.effect.*` and `weather.disturbance.*`, or data tables.
- `geographic-weather-service.js:31-33` bus url `nats://localhost:4222`, prefix `amann.assault`; `:61-63` idle report 6000 ms and 3000 ms: settings.
- `02-combat/modules/fleet-equipment.js:9-26` affinities per zone A to D (0.67 to 1.31) for scanners, beams, engines are data inside code: move to a data pack.

### Standalone prototypes
- 06-descent `sim.js:25-43` 16 TUNABLES (settings-style, fine); `:48-62` 13 module masses and power in code; `:70` `GRID_W 9`, `GRID_H 7`; `:150-151` `fuelBonus tank x 20`, `hullBonus shield x 15`; `:187-191` hull `100`, authority floor `0.15`, `thrusters/4`, `6.28` angle constants.
- 04-fields `sim.js:15-36` 21 TUNABLES; field defaults `r 300`, battery `100/55` in `defaultFields`.
- 05, 09 `CLASSES` table (5 to 8 classes) in code; `groupCount 3`, `orderTtlSec 12` are TUNABLES.
- 10-sharding `conductor.js` shard ids `0|1`, 120 ticks, 1500 ms deadline, 500 entities (`worker.js:11`).

---

## 5. Built-claims to verify

| Claim | Verdict | Evidence |
| :--- | :--- | :--- |
| **Band Lab is self-replenishing gas** | CONFIRMED in mechanism; the "74% over an hour" number is only partly right | `bands.js:195-208`: below `lowPressure` (0.6) a cell is refilled with the *rarest* gas (`spawnFill 0.6`, radius 2) and a storm eddy is born. No other source of gas. Reactions (`:170-185`) destroy gas into crystal. Measured (seed 42, default settings, 0.5 sky s per step, 23 game s per sky s): gas share 0.94 at step 250, 0.93 at 313 (1 game hour), 0.80 at 900, 0.72 at 1800, then flat at **0.70 to 0.71** from step 2000 to 4500 (14 game hours). 0.74 is crossed near step 1250, about 10 sky minutes. So it settles near **70 to 71%, not 74%**; CHANGELOG says "73 to 74% over an hour" (sky hour = 7200 steps), and the rundown copies that. The share is stable and the mechanism works; update the figure or state the time basis |
| Bands stay readable | CONFIRMED but slowly decays | `bandPurity` 0.92 at 1 game hour, 0.71 at 5.75 h, 0.55 at 11.5 h, 0.46 at 14.4 h (CHANGELOG: about 61% at an hour of sky time). Bands blur toward soup over many hours; storm and spawn counts keep rising. Planet would need a long-run purity check with the real server uptime |
| **Crystal formation** | CONFIRMED (counter plus events), PARTIAL against the rundown | `bands.js:186-187`: reaction yield `crystalYield 1` per cell-full; `crystals[g]++` and `{kind:'crystal', gas, x, y}` events. Picks the gas with fewer crystals so the four stay equal (long run 1024/1024/1022/1022). **Nothing places or persists crystals**; no caps, no "once only" rule, no event ids. Rundown wants crystal rain at seams, anti-farming caps, persistence by place. Needs a Crystal service reading these events. `storms.js` has the older drop rule with ids `seed:tick:pair:k` (the right idea, wrong model) |
| **Radiation wheel numbers 100 / 67 / 34** | REFUTED in the code I reviewed; present only in the design doc | No `0.67`, `0.34` or `100/67/34` table in `shared/` or `02-combat` weather code. What exists: 04-fields drain multipliers 0.25 / 0.6 / 1.0 / 1.6 (`04-fields/sim.js:22-25`); equipment-per-zone affinities 0.67 to 1.31 in `fleet-equipment.js`; `sortie.js:74` a single `radiationLevel` for the whole battle; `status.js` radiation as an integer level (`defaults.statuses.radiation max 5`). The core-type match (100% own, 67% neighbour, 34% opposite, flight time 100/67/34 s) is not implemented. The cyclic wheel (neighbours and opposites) exists in 04 and `storms.js` PAIRS. `radiation-core` and `radiation-vault` exist as parts only. Needs a Radiation effect data table (core type x zone type -> energy drain, weapon damage, shield efficiency) |
| **Crew roles and skills** | PARTLY CONFIRMED | Roles in data: pilot, gunner, engineer, command, security, hangar (`core-types6-stations`), matching rundown. The rundown's `Command (sensors)` is `command`. Station boosts exist (0.05 to 0.15) and are applied on a station being manned (`crew.js:bonus`). **Skills**: data `defaults.skills` (start 1, xpPerLevel [0, 600, 1800, 4200, 9000], quality [0, .7, .8, .9, .95, 1]); only code use is `sortie.js:309` inside the battle sim (a worker job). "Skills last one mission and grow from commands given, with a spam cap" is not in `shared/components`. Leases (one thing per player, owner grants) exist in `crew.js` (in memory). "Dead crew stay dead / respawn chamber", capture, EVA are not here |
| **Garage fit bonuses** | CONFIRMED as code, WRONG PLACE for freeze | `layout.js:evaluate` (neighbour rules, data-driven, e.g. capacitor beside weapon raises fire rate 0.12, `radiator-cools` -0.1 heat) and `fit` (speed, fire, armor) are correct, pure, tested. The garage editor shows "In battle: speed / fire / damage" (`aa-garage-editor.js:117`). But the battle sim recomputes it from the hold's installed components during the tick (`sortie.js:271-300`), including crew and radiation and damage level, so stats are NOT frozen at launch. Offload plan row "Garage fit bonuses" is therefore still open |
| **Ship sections and zones** | REFUTED (not built) | No section or zone data in any pack or in `layout.js` (grep: only a part named `hull-section`). Rundown calls it "idea, not designed". What does exist: directional damage inward through the grid (`applyHit`), interiors, exposed hull cells for radiators, station roles. A section bonus would need hull data `sections:[{id, cells}]` plus a type tag `section` and an interaction rule |
| **Descent flow in 06-descent** | CONFIRMED as built; CONTRADICTS the rundown | `06-descent/sim.js`: build a 9 x 7 cross-section (structure, edge, power gating), `LAUNCH`, then a standalone steering mini-game (`steer` in [-1, 1], three-sine guide, gusts, hull chip outside `corridorHalf 90`), result = scatter radius (`scatterBase 40 + avgErr x 2.2`), seeded landing offset, arrival fuel and hull fractions, and a `prewarm-ground` event at 50%. README gate: ace error 26.9 gives scatter 99, sluggish 44.9 gives 139. No weather, no radiation, no enemies, no plane rules. The rundown (section 2) says descent is flown in the live world "no separate mini-game", with fights and live weather on the way |
| Weather publishes change-driven to ships | REFUTED | Maps are broadcast every step to all screens (`planet-weather.js:26-31`); the combat shard samples weather for each owned ship every tick (`geographic-weather.js:51-57`). No component emits "radiation type changed" events |
| One planetary weather simulation | REFUTED in the live server | Server still runs the blob sky agents (`server.js:28`), the geo services, and Band Lab (`server.js:317`) side by side |

---

## 6. Summary

### Share by lines (code lines reviewed, tests and data packs excluded; html labs excluded)

Totals: shared/components 1,073 lines (catalogue 167, layout 270, crew 175, scale 61, status 34, art 27, index 15, tests 355 not counted), shared/wx 1,897 (including geo 982 and tests), 02-combat geo glue 175, standalone sims 2,199 (01 243, 04 245, 05 678, 06 276, 09 523, 10 59, plus 08 tests and labs not counted).

| Verdict | Lines (approx) | Share | What |
| :--- | :--- | :--- | :--- |
| KEEP | 1,330 | 25% | scale, catalogue, layout (evaluate, placement, interior reach, totals), status, art, index; bands, rad-map, rng, front-danger (tunables), planet-globe |
| MOVE (to a named service, mostly small adaptation) | 700 | 13% | `fit` and `operations/battleFit/automation` to Garage and Crew services; `createLeases` to Crew; `planet-weather` to Weather service; `front-danger` and rad-map `radAt` to Radiation service; geo `ship-client`, `protocol` ideas to Radiation service; loot to Loot |
| REWRITE (breaks a rule) | 520 | 10% | `crew.js` hard-coded suits and guns; `geographic-weather.js`; constants in bands and rad-map; 04-fields rules |
| OBSOLETE | 2,650 | 52% | blob sky (global, field, agents, render, gpu = 1,002), Storm Lab (185), geo model, services, view (about 545), `bands-worker`, standalone 01, 05, 06, 09 (1,720 incl. what is ideas only), 10 |

Obsolete is large because the standalone prototype sims are whole games that predate the target and because there are three extra weather models. The two libraries that matter (components and Band Lab) are mostly Keep.

### Adapt versus fresh

- **Adapt** (low risk, high value): the whole of `shared/components` (as the Parts and hulls library, Garage and Crew services), and the Band Lab trio (`bands.js`, `rad-map.js`, `front-danger.js`) as the Weather service and the Radiation service's judge. Estimated adapt effort: Garage service M (move `fit` out of the battle and freeze at launch, add sections only if the owner designs them), Crew service M (persist leases, take skills out of `sortie.js`, make suits and guns data), Weather service M (own process, NATS and JetStream publish, settings file, shared pause on outage), Radiation service M (event-driven: per ship last radiation, solve boundary crossing times from the moving-outline data, send "type changed" only; reuse `radAt`, `front-danger`, `geo` interest-set pattern).
- **Fresh** (nothing worth adapting): the radiation **effect** table (core type x zone type, 100/67/34 as data), crystal persistence service, artificial fields service (Appendix C rules differ from 04), real descent in the live world (06 is a different design), AI module service (09 only shows the input shape), and the MassDrift conductor (10-sharding is a demo).
- **Retire**: blob sky, Storm Lab, geo weather and its glue, the 08 viewers for those, and 01/05/06 as code. Keep their tests only where they document a rule that still holds.
- **Order of work**: (1) Radiation service on top of rad-map; (2) move `Layout.fit/operations` out of `sortie.js` into Garage and Crew services with frozen results; (3) delete the two superseded weather models from `server.js` and `combat.html`; (4) hard-coded numbers to settings. Rules 8 to 10 apply: items 1 and 2 touch worker behaviour and need the owner's decision first.

### Facts learned that may be worth saving (for the main session)

- The "74% gas over an hour" figure reproduces only approximately: measured steady state is 70 to 71% for seed 42 (source: my run of `bands.js`, 2026-12-11); the doc figure comes from CHANGELOG line 799.
- No code anywhere in these folders implements the core-type 100/67/34 radiation table.
- Battle sim currently recomputes garage fit during the tick (`sortie.js:255-300`), against the offload plan.
