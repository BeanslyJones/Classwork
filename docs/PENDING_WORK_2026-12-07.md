> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Pending work: Amann Mini MMO (2026-12-07, after build 47)

This document lists all the work still open on the Mini MMO, so it can be reviewed and scheduled in one place. It combines:
- the owner's new crew and station rules (given 2026-12-07);
- the open items from the polish audit;
- the weather plan;
- the persistence decisions;
- the known errors and bugs.

Related documents:
- [Crew walking and stations, builds 39 to 47](CREW_WALKING_AND_STATIONS_2026-12-07.md)
- [Polish audit and plan](POLISH_AUDIT_AND_PLAN_2026-11-30.md)
- [Planetary weather plan](PLANETARY_WEATHER_LAYERS_PLAN_2026-12-04.md)
- [Interior damage, repair and visibility](INTERIOR_DAMAGE_REPAIR_AND_VISIBILITY_2026-11-30.md)
- [Fleet doctrine](FLEET_DOCTRINE_V0_2026-11-30.md)

## 1. Where things stand

Builds 39 to 47 added the following. Each is tested, and all 290 non-live tests pass.
- **Interiors:** crew walk ship interiors on corridor tiles laid on the ship builder grid, docked only. Tiles join edge to edge. Hatches work only on the hull skin.
- **Crew items and seats:** suits and guns come from lockers. Players can leave one ship and take another's pilot seat.
- **Part effects:** every placeable part has neighbour effects. Parts grow with the square root of hull size.
- **Battle:** a ship's layout sets three battle multipliers: speed, fire rate and damage taken.

Builds 39 to 47 used one rule that the owner has now replaced: "a station makes a part better, never makes it work."

## 2. Owner decisions (2026-12-07)

These are the owner's answers to the questions left open after build 47.

1. **Stations by ship size (updated 2026-12-07):**
   - Small ships have no stations.
   - Medium ships: stations make parts better, as in build 39. Every module works without them.
   - Large ships and above: advanced modules need their station operated.
   - On large ships, with a station, an advanced module works when a crew player operates it, or when the ship carries an automation module (decision 13). A scanner can be pointed, a defence cannon battery fired, a missile launcher targeted.
   - The other crew roles are scanners, internal security, large weapons, engineering and hangars.
2. **Crew is optional and makes a ship better.**
   - Not every medium ship needs crew.
   - One player can run every station alone through in-game menus if the ship carries an automation module (decision 13). Crew do the same job better.
3. **The pilot steers by clicking, by clicking and holding, or with a controller,** and usually has one weapon.
4. **Small ships are steered by remote control, and their AI only shoots.** The planet disrupts advanced AI.
5. **Ship sizes:** a medium ship has 4 times the area of a small one, and so on up each size (confirmed 2026-12-07: area, not length). Ships can be circular or any other shape. Bigger ships have more area to cover.
6. **Walking during battle must work.**
7. **Crew goes in now.** It does not wait for the polish list to be finished.
8. **The first crew test fits inside today's 8 player seats.**
9. **Crew count is visible to outsiders only through scanners,** depending on which scanners they have and their range.
10. **Crew on missions:** a player who crews another ship does not bring their own fleet on the mission. Crew die when the ship dies.
11. **Front danger:** all the proposed effects apply: damage, fuel drain and scrambled instruments.
12. **Battle weather:** the whole battle arena takes the same weather as its landing site (confirmed 2026-12-07).
13. **Automation (2026-12-07):** a solo owner can run stations without crew. A sub-AI module plugs into each station and is wired to a master AI core. The AI parts are large, less efficient than crew, and very sensitive to heat.
    - *Built in build 49:* the parts (master AI core, sub-AI module, data cable) and the wiring and heat check (`Layout.automation`). Automation runs a station at 60% of crew; each hot neighbour costs 0.35 of an AI part's quality, and cooling adds 0.1.
    - *Built in build 50:* AI parts lose efficiency per status level (heat, radiation, damage). Statuses and each part's loss per level are data, so new statuses (for example EMP) need no code. Live levels from battle or weather can be fed in.
    - *Built in build 51:* the ship builder shows which stations the AI runs and at what quality, with warnings. A sub-AI runs only one station.
    - *Built in build 52:* stations and AI reach battle (design: [STATIONS_IN_BATTLE_DESIGN_2026-12-07.md](STATIONS_IN_BATTLE_DESIGN_2026-12-07.md)). Large ships need their stations operated; medium ships get the bonus scaled by quality. Battle feeds radiation level and a damage level into AI efficiency.
    - *Built in build 53:* crew claim stations on the server, with a per-ship access policy (owner grants, any teammate, or invited only). Skills are earned by use and raise quality (0.7 at level 1 to 1.0 at level 5); a station uses the better of crew and AI. A disconnect frees the station to its AI or to other crew. The carrier counts as large. Hacking enemy stations is designed (boarding only) but waits for boarding. Follow-ups: skills kept across battles (needs C2).
    - *Built in build 54:* the server sends each ship's access policy, station holders, station list and the player's skill levels. The Walk aboard panel shows them, and the battle HUD has a Stations menu to take, switch and leave stations.
    - *Built in build 55 (owner rules 2026-12-07):* a player is one person, so one station at a time across the whole battle. A damaged station keeps its crew and can be repaired with them in it; they can leave any time. They leave only when they die (enemy fire or a boarder: needs crew health, with boarding) or the station is destroyed (applies once parts take hits in battle). Skills stay per battle for testing.
    - *Still to do:* live heat in battle, a numeric battle radiation level, server crew leases feeding `sim.sortie.crew`, and wiring `crewStation` to the gateway.

Defaults from build 39 that still stand:
- Ships nobody holds follow standing orders.
- Interior state lives outside the per-tick checkpoint.
- Crew interiors apply to new worlds only.
- The owner grants stations and can take them back.

On large ships, a station run by a wired sub-AI module counts as operated (decision 13).

Answered 2026-12-07: Security and Hangar get their own new station parts. Sensors use the existing command station, Weapons the gunner station, and Engineering the engineering station.

## 3. Open tasks

Each task names its outcome and how to tell it is done.

### A. Stations required for advanced modules (decisions 1, 2, 5)
- **A1. Mark advanced modules in the catalogue,** each with the station role it needs:

  | Station role | Modules |
  |---|---|
  | Sensors | Scanners |
  | Weapons | Defence batteries, missile launchers, large weapons |
  | Security | Internal security |
  | Engineering | Engineering parts |
  | Hangar | Hangars |

  *Done when:* every advanced module names one role, and a test fails if one does not.

  *Progress (build 48):* the security and hangar station parts exist, so every role now has a placeable station. Marking each advanced module with its role is still to do.
- **A2. Apply the rule only on large ships and above.** On a large or bigger ship, an advanced module works only if the ship has a station of its role and someone operates it. Medium ships keep the build 39 rule: stations make parts better, and every module works without them. Small ships have no stations.

  *Done when:* the ship builder marks each advanced module as working, needs operator, or no station on ship, and battle uses the same rule.
- **A3. Automation module (decision 13).** Add a large catalogue part that lets the owner run the ship's stations through in-game menus while piloting. It takes a lot of grid space, and the stations it runs work less well than crewed ones; the exact penalty is a balance number to set. Crew operating a station replaces the module's weaker operation for that station.

  *Done when:* a solo owner with the module fires a battery and points a scanner from menus while piloting; without the module and without crew, those modules do not work; a crewed station outperforms the same station run by the module.
- **A4. Change the size step from 5 to 4 times the area (decision 5).** The step is already data (`sizeScale`, allowed range 4 to 6). Apply it to new worlds only. Keep part growth (build 41) unless the room-for-parts table changes a lot.

  *Done when:* the size step is 4 in the data, new worlds use it, and the hull grid and part tests pass with the new numbers.
- **A5. Station bonuses (answered 2026-12-07).** The "make better" bonuses stay for medium ships. Still to do: carry them into battle, since today they show only in the ship builder.

### B. Walking during battle (decision 6)
- **B1. Interior service outside the battle tick.** Crew positions and walking are kept on the server, outside the per-tick checkpoint, so they cost the battle tick nothing. After a crash they may be a few frames behind.

  *Done when:* 8 crew walking on several ships adds no measurable time to the battle tick.
- **B2. Station leases on the server.** Taking and leaving a station becomes a server command, and the server stores who holds what. A lease is small, changes rarely, and decides whether a module works, so it lives in the durable simulation.

  *Done when:* a lease survives a restart, and only the ship's owner or a granted player can take it.
- **B3. Battle view for crew.** A crew player sees the ship's interior in battle, walks it, and works the station they hold: pointing a scanner, firing a battery, targeting a launcher.

  *Done when:* a crew player on a live ship fires a battery that does not fire without them.
- **B4. Ship death.** When a ship dies, its crew die. Their seat goes back to the lobby with no fleet on the field.

### C. Crew seats and fleets (decisions 7, 8, 10)
- **C1. Crew uses one of the 8 player seats.** A player who joins as crew does not bring their own fleet.

  *Done when:* a lobby with 1 owner and 3 crew runs on one ship, and the crew have no ships of their own on the field.
- **C2. Separate player identity from seat and team.** This is the planned refactor, needed so a crew member can sit on another team's ship.

### D. Small ships and AI (decision 4)
- **D1. Small ships: remote steering only.** Their AI may shoot, but never steer.

  *Done when:* an unsteered small ship holds its course and still fires at targets in its cone.
- **D2. The planet disrupts advanced AI.** Standing orders stay simple, predictable rules. Nothing adaptive runs in the durable simulation.

### E. Crew count seen through scanners (decision 9)
- **E1. Crew count visibility.** Another player sees a ship's crew count only when their scanners can see it, based on scanner type and range.

  *Done when:* a ship out of scanner range shows no crew count.

### F. Front danger effects (decision 11)
- **F1. Make the meter act on ships in battle.** Over the meter's limit, a ship takes damage, drains fuel, and has its instruments scrambled (sensor range and lock reduced).

  *Done when:* each effect is tested, and all three run in the durable tick.

### G. Battle weather (decision 12)
- **G1. Done.** The owner confirmed the arena reading on 2026-12-07.
- **G2. Carry weather in the durable tick.** The arena takes the radiation and front danger of its landing site. Durable mode must stop refusing weather.

### H. Polish list (from the polish audit)
- **H1. A live two-pilot market sale,** using a test fixture that starts a world with a part in each pilot's orbit storage.
- **H2. A real shot-down ship crashes and becomes crystals,** plus the out-of-energy crash rule and what happens to the parts and cargo.
- **H3. Crystal rain.** Needs an owner decision on which weather combination rains crystals.
- **H4. Very large grids** (cruiser and up) may need canvas drawing instead of SVG.
- **H5. The live runs never done:** installing an owned part into a Rook, and restarting in the middle of a repair.

### I. Persistence (owner decisions 2026-11-29)
- **I1. A deterministic input log** plus a separate anti-cheat log, with keyframes.
- **I2. Crash and power-loss tests.**
- **I3. A station and ledger service** with an idle throttle.

### L. Shelved: network bandwidth (MassDrift "Overcoming Fan-Out", video 2026-12-02)
**Testing checkpoint (owner, 2026-12-07): "make this a clear demarcation point for testing, do not do it now."** The current network format (JSON over SSE, gzip per screen, full frames every 75 ms in the Mini MMO) is the baseline to test against.

When it resumes:
1. Measure that baseline first.
2. Then trim the durable frame: layouts and mining only on change, and deltas.
3. Then a shared binary ship frame: quantised absolute positions, presence flags, ships in id order with no repeated ids.

Relative-to-viewer positions do not fit: they would give each player different data. The plan was saved in the session plan file, 2026-12-07.

### J. Smaller follow-ups
- **J1. Crew repair reach (build 45) is display only.** Decide whether unreachable parts cost more to repair or cannot be repaired in the field.
- **J2. Heat and power from the layout do not reach battle yet.**

### K. Known errors and bugs
None of these stops the current tests from passing. Each one is either a real fault or something never checked.

**Faults seen:**
- **K0. The server tick is nearly full at 8 ships (owner play test, build 55, 2026-12-07).** A 75 ms tick takes about 48 ms (p95 66, max 94) and ticks run 12.3/s against 13.3/s (about 8% slow, up to 4 behind). The sim is only 0.6 ms; the time is durability: checkpoint validation 13 ms, worker calculate 9, journal allocate 7, proposal write 5. Source: `amann-performance-2026-12-07T15-40-30` report.
- **K1. Proposal write spikes.** Proposal writes have a p95 of 33 ms, against about 18 ms for validate plus calculate. The suspected cause is the write-ahead log flush. Source: the 2026-11-29 baseline.
- **K2. The 1,000-ship benchmark in `03-architecture/bench.js` times out.** It was set aside and never fixed. Source: HANDOFF, known issues.
- **K3. The first `hello` message has no seed or mode.** Settings reach a screen only after something changes. This is harmless today. Source: HANDOFF.
- **K4. The monitoring dashboard is broken.** The owner rated this low priority.
- **K5. A one-time 81 ms fit spike at startup.** The first full fit for 1,000 ships runs in one tick. After that, staggering keeps it to 0.3 ms per tick.
- **K6. One walk-view browser run crashed once.** It was never reproduced or explained.

**Weak spots in what is built:**
- **K7. Moving a part or tile on a real ship is not atomic.** It is a remove followed by a place. If the place fails, the item is gone until the player retries.
- **K8. Crew state lives only in the browser.** Station leases and walking positions are lost on a page refresh. Task B2 fixes this.
- **K9. A buried hatch can be placed.** The ship builder only shows a warning.
- **K10. Battle radiation is uniform,** and the front danger meter does not act on ships yet. Tasks F1 and G2 fix this.
- **K11. Orbital Command opened on its own falls back to local weather** instead of the world's weather.
- **K12. Fights are slow:** about 1 kill per side every 30 to 45 seconds. The carrier economy numbers are first guesses. Source: HANDOFF.

**Never verified:**
- **K13.** Windows end to end with the real NATS broker under the current build.
- **K14.** Extraction and sale with the economy turned on.
- **K15.** Crash and power-loss tests (task I2).
- **K16.** Long idle-in-station runs.
- **K17.** The 2 live test files (`diagnostics-live`, `geographic-weather-live`) were not run for builds 39 to 47, because they need a broker.

## Detailed Implementation Plan

Suggested order: the smallest working crew test first, each step on its own build.

1. **A1 and A2:** the catalogue marks advanced modules with their roles, and the ship builder and battle sim gate them on large ships and above. Medium ships keep the make-better bonuses.
   - Battle reads a per-ship set of operated roles, `u.ops`, kept the same way as `u.fit`.
   - The set changes only when a lease changes, so the battle tick does one check per advanced module.
2. **B2 and A3:** server station leases, with new durable commands `takeStation` and `leaveStation`.
   - A solo owner's menu choice is a lease on one station.
   - Leases are stored in `sim.sortie.crew`, which is checkpointed.
3. **B1:** the interior service.
   - Walking commands go on a fast, rate-limited path that is not durable.
   - Positions are kept outside the checkpoint.
   - The browser view from build 39 is reused, with the server judging each step using `crew.js`.
4. **B3, B4 and C1:** a crew player joins a ship from the lobby (a seat with no fleet), sees and walks the interior in battle, works a station, and dies with the ship.
5. **D1:** small ships stop AI steering.
6. **F1 and G2:** carry the landing site's weather in the durable tick and apply the meter's three effects.
7. **E1:** crew count visible through scanners.
8. **A4 and A5:** the size step becomes 4, and the medium-ship station bonuses reach battle.
9. **The polish list (H) and persistence (I)** go on in parallel where they do not touch the same files.

Each step is checked with the full non-live test set, which runs in under 3 minutes, and a 1,000-ship tick timing. No step may add more than 0.5 ms per tick at 1,000 ships.

## Shelved 2026-12-07: continuation notes (owner: "stop here, save note to continue")
The owner has bigger changes coming, so everything below is paused.
- **Game tree:** the working copy lives in the session scratchpad at `scratchpad/master/Amann_Mini_MMO_V1`. It is not in git, so a new session needs the build 55 zip or the owner's copy.
- **Backups:** `scratchpad/egm_baseline/pre-56/{02-combat,shared}`.

### Build 56: smooth battle weather (FINISHED and zipped as `Amann_Mini_MMO_V1_Master_56.zip`, 2026-12-07; the owner still has to test it on Windows)
**Done:**
- **"Interpolate weather" option**, on by default. It sits in Network display and the Graphics menu, is saved in the settings export, and `settings-ui.js` validates it.
- **`02-combat/weather-time.js`** (new): `weatherTick` spreads the last tick step across the gap between frames. `combat.html` feeds the weather that fractional time and never lets it run backwards.
- **`shared/wx/agents.js`:** the client has `fieldRevision`, which changes when time changes.
- **`shared/wx/gpu.js`:** re-samples when the revision changes, capped by `minResampleMs`, default 33 ms (30 Hz). A re-sample is about 4–5 ms of CPU, so re-sampling every frame was too slow.
- **CPU renderer:** shades every frame when the option is on.
- **`play-shard-conductor.js`:** the durable branch now publishes `wx.clock`, and the weather base stays 0 on the durable path.
- **`server.js`:** serves `/weather-time.js`. Without it the battle page threw `AAWeatherTime is not defined`; the browser check caught this.
- **Tests:** `02-combat/weather-smooth.test.js`, 9 tests.

**Verified:**
- the 02-combat editor, HUD and server tests: 26 pass;
- components: 33 pass;
- circular: 182 pass, 3 skipped;
- browser check (`scratchpad/wx56/run.cjs`): weather time changes every frame, never goes backwards, no page errors.

**Not done:**
- the other-folder suite (`scratchpad/others.txt`, about 3.5 min) was stopped before it finished, so re-run it;
- a check on the real durable Mini MMO with NATS that the weather keeps moving (look at `wx.stats`);
- the owner's verdict on whether 30 Hz looks smooth enough (raise or lower `minResampleMs`);
- ~~the CHANGELOG entry, the zip and the pack index~~ done.

### Build 67: interior of owned ships at zoom (not started; first planned as build 57)
The plan is in the session plan file, section "Build 57". Key facts:
- the layouts already reach the battle screen as `priv`;
- `catalogue.js`, `layout.js` and `crew.js` are not loaded in `combat.html`;
- weak points are at `sim.js:152-167` and drawn around `combat.html:1855-1870`.

The walker is local-only, and its state is kept per ship and keyed by seat, so other crew and boarders can be added later.

### Build 68: buy ships (carrier first), unlimited test money, hangar placement (design not started)
The roster is fixed per world and checked by checkpoints. The recommended approach is pre-reserved stored ship slots per pilot, plus `AMANN_TEST_CREDITS=unlimited`, plus hangar-bay placement by footprint.

### Other shelved items
- **Shield glow by radiation zone:** the shield's original colour must stay easy to see. Battle has no shield visual yet.
- **Server tick cost (K0):** a second report (16 minutes, 13,000 ticks) shows the cost is not growing: 32–71 ms of the 75 ms per tick. Checkpoint validation takes 8–24 ms, and the save written every tick is about 70 KB (about 0.9 MB/s of disk writes). To try: validate every Nth checkpoint, and save per-tick changes rather than a full copy.
- **Boarding on its own sub-bus:** see `STATIONS_IN_BATTLE_DESIGN_2026-12-07.md` section 10 (revised after the EGM review).
- **MassDrift bandwidth plan:** shelved (section L).

## Build 57: detail timing (2026-12-07, done and zipped as `Amann_Mini_MMO_V1_Master_57.zip`)
This is step P0 of the engineering handoff: measurement only.
- **What changed:** only `circular/coordinator.js`, plus the changelog and decision log entries.
- **Timers added:** finer timers for the checkpoint check, the restore (gunzip, deserialize, the projectile pool, the rest), the journal steps and the proposal write. All of them appear in the performance export.
- **Switch:** `AMANN_DETAIL_TIMING=0` turns them off.
- **Not tested here, at the owner's request:** only a syntax check was run.
- **Next, owner:** a 2-minute Windows run with these timers. If wanted, a second run with the NATS monitor V3.1 trace on. Send the performance JSON.
- **Renumbered:** the interior view became build 58, then build 59 once build 58 went to the checkpoint fix (below). Buying ships and hangar placement is now build 60.

### First detail-timing result (owner run, build 57, 4 ships, 2026-12-07 19:53, 530 samples)
- **The tick overall:** median 56 ms of 75 ms (p95 74 ms), 12.5 ticks per second.
- **Checkpoint check: 17.3 ms median.**
  - **`v8.deserialize`: 12.0 ms. This is the main cost.**
  - Gunzip 1.0 ms. Pool 0.1 ms. Everything else in the restore 0.9 ms. The 8 field comparisons together come to about 2.3 ms.

  The bytes being deserialized are mostly the empty projectile slots, so the biggest P1 win is to stop saving empty slots.
- **Workers:** `workerCalculateMs` is 11.1 ms, while the simulation step itself is only 0.2–0.3 ms. The rest is the workers' own checkpoint save and the bus round trip. The same fix should help here too.
- **Journal:** 5 synchronous transactions (allocate 2.9, prepare 2.2, outcome 2.3, decision 2.4, ack 2.3) plus the proposal insert (2.8) come to about 15 ms. These are probably the disk syncs. Merging them changes what survives a crash, so it needs the owner's approval and crash tests first.
- **Proposal canonical form:** 2.0 ms.
- **NATS monitor:** the "Live broker unavailable" message came from the broker starting without its monitoring port. Fixed in the build 57 zip with `-m 8222`, on 127.0.0.1 only.

## Build 58: smaller checkpoints, legacy folder (2026-12-07, done and zipped as `Amann_Mini_MMO_V1_Master_58.zip`)
This is the first P1 step of the engineering handoff, chosen from the build 57 numbers above.
- **What changed:** only `circular/checkpoint.js`. A checkpoint now saves the pool size and only the projectile slots that differ from a fresh slot. The restore rebuilds the full pool and puts those slots back at their own index. The schema is now `circular-worker-checkpoint-v3`.
- **Needs a fresh data folder:** old saves are refused with `INCOMPATIBLE_CHECKPOINT`.
- **Measured here (Linux, 2 ships):** raw checkpoint 162 KB → 11 KB; deserialize about 0.03 ms.
- **Checked here:** one short save → restore check. The restored content matches and still matches after 50 more ticks. Test suites were not run (owner's choice).
- **Known, not new:** saving again right after a restore gives the same content but not byte-identical data, in build 57 as well. The game compares content.
- **Legacy folder:** 16 old launchers and 7 old readmes moved to `legacy\` in the game folder. Each launcher changes to the game folder first, so it still runs. `READ_FIRST_MASTER.txt` is rewritten for build 58 (it still said build 7).
- **Next, owner:** a 2-minute Windows run on a new data folder. Send the performance JSON. Expect `vDeserializeMs` and `validateCheckpointsMs` to fall sharply, and probably `workerCalculateMs` too.
- **After that (P1 candidates, waiting on the numbers):** the journal's 5 synchronous transactions (about 15 ms; merging them needs owner approval and crash tests), and the 2 ms proposal canonical form.

### First build 58 result (owner run, Windows, 4 ships, 1 screen, 87 s, 156 samples, 2026-12-07 20:48)
| Stage (median) | Build 57 | Build 58 |
|---|---|---|
| Whole tick | 56 ms (p95 74) | **36.6 ms (p95 55)** |
| Checkpoint check | 17.3 ms | **4.6 ms** |
| v8 deserialize | 12.0 ms | **1.0 ms** |
| Workers' calculation | 11.1 ms | 8.4 ms |
| Journal + proposal (unchanged) | about 15 ms | about 14 ms |

- Checkpoint size in the proposal: 13.9 K characters per shard; the proposal is about 36 KB.
- **Ticks per second are still 12.4, not 13.3**, although a tick now uses half its 75 ms budget. The conductor sleeps `interval - wall` after each tick (`play-shard-conductor.js:197`). On Windows a timer wakes late (often by several ms), and the lateness is never made up, so each tick takes about 80 ms. **Fix candidate:** pace against an absolute deadline (`nextAt += interval`, sleep until `nextAt`), and catch up when it falls behind. Small, and no save-format change.
- **One stall:** a single tick of 240 ms (proposal insert 108 ms, worker finalize 106 ms, both at once). It is probably the disk or a garbage collection pause. It happened once in 87 s, so keep watching it.
- **Biggest remaining costs:** the journal's 5 synchronous transactions (about 2 ms each) and the 2.2 ms proposal insert, then the workers' 8.4 ms. Merging the journal transactions needs owner approval and crash tests.

## Build 59: tick pacing fix (2026-12-07, done and zipped as `Amann_Mini_MMO_V1_Master_59.zip`)
- **What changed:** only `play-shard-conductor.js`. Ticks are paced against an absolute timeline (`pace(period)`), not "sleep period minus work". A late tick is caught up; more than 3 ticks behind (`PLAY_PACE_MAX_BEHIND`, 0–20) restarts the timeline. Both loops use it. Backup: `scratchpad/egm_baseline/pre-59/`.
- **Save format unchanged:** the build 58 data folder still works.
- **Checked here:** syntax, plus a few-second pacing check with simulated 4 ms-late timers: old 12.8, new 13.2 ticks/s. No test suites (owner's choice).
- **Renumbered again:** the interior view is now build 60, and buying ships is build 61.
- **Next, owner:** a 2-minute run. Expect `ticksPerSec` of about 13.3.
- **NATS monitor note:** live broker mode reads only varz/connz, so it shows no per-message bus traffic. The bus view needs trace captures: `ENABLE_TRACE.cmd`, then `set AMANN_TRACE_SECONDS=120` (the default of 30 s from process start mostly records start-up), then the launcher from the same prompt. `bus-nats.js` uses callback subscriptions, which the adapter hooks.

### Build 59 result (owner run, Windows, 4 ships, 2026-12-07 21:00–21:02, 249 samples)
The export also holds 12 minutes of build 58 from the same browser session (20:47–20:59, 12.41 ticks/s). Only the part after the world restart (tick 1 at 21:00:35) is build 59.
- **Ticks per second: 13.33**, both as the median and counted from completed ticks over the whole run. The target is met; build 58 ran 12.41.
- **Tick cost unchanged, as expected:** median 38.8 ms, p95 51.6 ms of 75. `behind` was 0 at the median and p95.
- **Slow ticks:** only in the first 20 s after start (tick 1 at 557 ms, then a few at 75–107 ms up to tick 283). They look like warm-up: first-time compile and cold database caches. None after that.
- **Client:** 60 fps. The samples near 0 fps have frame gaps of 8–488 s, which is the browser tab in the background, not a game stall.

## Persistence redesign: conductor, recorder, ledger (owner direction 2026-12-07; not started)

**Design written 2026-12-07:** `docs/RECORDER_LEDGER_DESIGN_2026-12-07.md` (recorder, ledger, anti-dupe rules, build steps R1–R5, owner questions Q1–Q4). Owner answered Q1–Q4; R1 built as build 61 (see the Build 61 section).
The owner chose this over merging the journal's 5 per-tick transactions. Merging would save about 8 ms, but it removes the in-between crash states that recovery relies on.
- **Conductor:** runs the live tick and never waits on disk.
- **Recorder (own service, lags behind):** writes restore points every few seconds (configurable; the owner accepts a rollback point 5–10 s old), the batched input log and the checkpoint cross-check. If it falls behind or dies, the battle continues and the restore point just ages. Expected saving: about 20 ms of the current ~39 ms tick (journal, proposal write and check).
- **Ledger (own service):** the single authority for fungible value (credits, cargo, parts, ownership). It fsyncs every transaction, which keeps the owner's 2026-11-29 rule. The conductor forwards trade commands; the ledger commits and replies; the conductor applies the result at the next tick boundary (the receipt arrives about 1–2 ticks later). The existing durable cargo worker is the starting point.
- **Anti-dupe rules (all required):**
  1. **One owner per item:** an item is in the world or in the ledger, never both. A transfer moves it in one ledger transaction.
  2. **Unique key per command:** the ledger ignores a key it has already committed, so retries are safe.
  3. **Fencing:** a world-instance number goes up on each restart, and the ledger refuses transfers from an older instance. This stops split brain.
  4. **Reconcile on restore:** after rolling back, the world applies every ledger transfer committed after its restore point again, in both directions. This does not depend on deterministic replay.
- **Accepted loss:** unbanked in-world gains from the last 5–10 s (ore mined, cargo picked up). Never a dupe.
- **Industry precedent:** an authoritative item/currency database separate from the simulation servers, idempotency keys and an outbox are common in MMOs and payment systems.
- **Order:** the durable load test first (baseline), then a design doc with a light review, then the build, then the load test again.

### Deferred: crash tests for the persistence redesign (owner 2026-12-07: "lets not run those tests but put it on the notes to do later")
The redesign must not be called reliable until these pass. The owner decides where they run (the owner's machine via a script, or here with approval, since they are expensive).
- Kill each service (conductor, recorder, ledger, workers) at each step:
  - mid-trade, before and after the ledger commit;
  - mid-restore and mid-reconcile;
  - two at once (for example the conductor and the ledger).
- **After each crash, check:**
  - total credits, cargo and parts are unchanged, apart from the accepted unbanked loss;
  - no item has two owners;
  - no command key applied twice;
  - an older world instance is refused by the ledger.
- Retry storms: the same command sent many times across a restart.
- The recorder falls far behind, then the conductor crashes: the restore uses the older point, and reconciliation still balances.

## Build 60: seats and workers as settings, virtual LAN players, load ladder (2026-12-07, zipped as `Amann_Mini_MMO_V1_Master_60.zip`)
- **Needs a fresh data folder** (`sim.js`, `deployment.js` and `worker-runtime.js` are in the save fingerprint).
- **`circular/scale.js`:** `AMANN_MAX_SEATS` (2–256, default 8) and `AMANN_WORKERS` (1–16, default 2; only 2 has been run, and other values warn). Every 8-seat and 2-worker literal in the coordinator, workers, deployment, sim (`held`/`aim`), conductor, older worker and gateway now reads these. Backups: `scratchpad/egm_baseline/pre-60/`.
- **Virtual LAN players:** `START_VIRTUAL_PLAYERS.bat` runs `tools/virtual-lan.cjs`. Each step starts a fresh throwaway game (port 8093, NATS 4433, temporary folder) and runs `tools/sim-players.cjs` (up to 256 pilots, new `fight` behaviour). It reports per pilot and records the server's `sim.perf` for the same window, skipping the warm-up.
- **Load ladder:** `START_LOAD_TEST.bat` runs `tools/load-ladder.cjs`. It drives the real coordinator, journal and workers in-process, up to 112 pilots × 9 = 1,008 ships, as stationary, cruise or mixed. Its workers run serially, so they overstate the real game's worker time.
- **Checked here:** syntax; a 3-second ladder run with 2 and 12 pilots; a 6-second virtual LAN run with 2 and 10 pilots (Linux NATS). No test suites (owner's choice).
- **Not yet:** the browser screens (lobby and HUD lists) still assume at most 8 people. More real players need UI work. `AMANN_WORKERS` other than 2 is untested.
- **Renumbered:** the interior view is now build 61, and buying ships is build 62.
- **Next, owner:** close the game, run `START_VIRTUAL_PLAYERS.bat` (about 6 min) and `START_LOAD_TEST.bat` (about 5 min), then send both JSON files.

### First build 60 load results (owner, Windows, 8 cores, Node 22.14, 2026-12-07 22:04–22:08)
Both tools stopped at their first step: the server is already over budget there.

| | Ships | Tick median / p95 | Ticks/s | Checkpoint check | Workers' calc | Proposal write | Journal |
|---|---|---|---|---|---|---|---|
| Real game (build 59, earlier) | 4 | 39 / 52 ms | 13.3 | 4.6 | 7.3 | 4.4 | ~10 |
| Virtual LAN, 8 pilots, fighting (2 runs) | 32 | 139–166 / 164–214 ms | 4.7–5.8 | 24–29 | 18–22 | 17–21 | 18–23 alloc + 12–20 ack |
| Load ladder, 8 pilots, cruise | 72 | 95 / 107 ms | 10.2 | 25 | 24 (serial) | 14 (canonical 11) | ~15 |

- **The simulation itself is tiny:** 0.33 ms per worker step at 72 ships. Almost all of the tick is per-tick durability work, and it grows with ship count, at roughly 1 ms of tick per ship:
  - the checkpoint cross-check: restore 6, deployment validate 3, compare owners 7 / units 3.5 / deployment 2.8;
  - the workers' own checkpoint saves;
  - the proposal's canonical JSON (123 KB at 72 ships);
  - the journal.
- **Conclusion:** the per-tick full checkpoint, validation and proposal design cannot reach hundreds of ships. This is measured support for the recorder redesign (checkpoint and validate every few seconds, off the tick).
- **Commands cost journal time:** with 8 fighting pilots at 5 commands/s, `jCommandCompleteMs` reached 16 ms and `journalAckMs` 12–20 ms.
- **Clients are fine:** they follow the slow server (5–6 frames/s). About 11 KB/s on the wire per pilot (156 KB/s decoded), command round trip p95 under 10 ms, and no reconnects.
- **Seat limit is not the bottleneck:** the virtual LAN raised seats to 64 automatically and nothing broke.
- **Interim option (not done):** validate checkpoints every Nth tick (`AMANN_VALIDATE_EVERY`). It is a divergence check, not durability, so skipping ticks only delays detection. It would save about 25 ms at 72 ships.

## Build 61 (R1): the recorder in shadow mode (2026-12-07, zipped as `Amann_Mini_MMO_V1_Master_61.zip`)
- **Owner answers to the design questions:**
  - Q1: one restore point per second, keep 5.
  - Q2: replay means every tick's inputs plus a starting picture, not a picture per tick. Every restore point is checked, since there is only one per second.
  - Q3: losing commands after the restore point is acceptable.
  - Q4: the ledger also covers inventory, crystals, crystallized parts and items on the planet.
- **Built:**
  - new files `circular/recorder-config.js`, `circular/recorder.js` and `circular/recorder-worker.js`;
  - hooks in `worker-host.js` (send own slice on restore-point ticks), `coordinator.js` (`onCommitted`), `runtime-host.js` (spawn, send tick records, status) and `play-shard-conductor.js` (`recorder` in `sim.perf`);
  - `AMANN_RECORDER=shadow` in `START_MINI_MMO.bat` and `tools/virtual-lan.cjs`, and the virtual-LAN report prints the recorder line.
  - Backup: `scratchpad/egm_baseline/pre-r1/`. The save format is unchanged.
- **Checked here:** a short in-process check made, checked and pruned restore points, refused a forged slice and refused an old epoch.
- **Not checked here:** the multi-process NATS path, because there is no Linux broker. The owner's virtual-LAN run is its first real test.
- **Duplicate to remove in R2:** the per-slice checks now exist in both `recorder.js` `checkSlice` and `coordinator.js` `validateCheckpoints`. R2 removes the conductor's copy.
- **Load ladder:** it runs everything in one process, so it does not include the recorder. Use the virtual-LAN tool for R1 numbers.
- **Renumbered:** interior view is build 62, buying ships is build 63.
- **Next: R2**, after the owner's R1 numbers show the recorder keeps up with 0 failed and 0 missing.
- **Owner's first R1 result** (performance export 2026-12-07 22:57, 4 ships, 1,121 ticks, about 84 s):
  - the conductor sent all 1,121 tick records, with 0 refused, 0 lost and no recorder restarts;
  - 86 restore points were checked (one every 13 ticks), with 0 failed and 0 missing;
  - 5 points were kept, and the newest was a median of 6 ticks old (max 12, under 1 s);
  - the recorder's check took at most 21.6 ms and its write at most 24 ms, in its own process;
  - the tick was unchanged (median 40.7 ms, p95 53 ms, 13.33 ticks/s).
  - Not yet seen at high ship counts.
- **Owner's build 61 runs (2026-12-07 23:04–23:06):**
  - **Virtual LAN, 8 pilots (32 ships):** the recorder checked 12 points, with 0 failed, 0 missing, 0 refused and 0 lost; the newest point was 2 ticks old; the check took at most 33 ms.
  - **Same run, the old journal path:** the tick got slower, from 139–166 ms in build 60 to a median of 275 ms (2.7 ticks/s). The cause is `jCommandCompleteMs` at 118 ms: `coordinator.js` marks each command COMPLETED with its own autocommit, and `coordinator.sqlite` uses `synchronous=FULL`, so every command costs one full disk sync. Pilots send at a fixed rate (5 per second each), so slower ticks carry more commands each, which makes ticks slower still. That is a feedback loop.
  - **Load ladder, 72 ships:** 140 ms against 95 ms in build 60. The ladder has no recorder in it, and the CPU stages are unchanged (validate 25 ms, calculate 24 ms), but every disk-sync stage roughly doubled. So the disk was slower during these runs; the recorder code did not cause it.
  - **Fix:** put the per-command COMPLETED updates in one transaction (one sync per tick). This goes into the R2 build. R3 then removes these per-tick commits entirely.

## Build 62 (R2): the conductor stops its per-tick checkpoint check (2026-12-07, zipped as `Amann_Mini_MMO_V1_Master_62.zip`)
- **What changed from the design:** recovery still restores from the conductor's latest committed proposal until R3. So R2 keeps writing the checkpoints in the per-tick proposal, but slimmed down to what recovery reads: no frame and no worker inputs. Checkpoints still travel in the CALCULATED reply. Removing them is R3, together with recovery from the recorder.
- **With `AMANN_RECORDER=on` (the new default):**
  - `validateCheckpoints` runs every `AMANN_FRAME_CHECK_EVERY` ticks (default 100, including the frame comparison), and always on recovery;
  - the proposal is slim (`coordinator.js`, `LEAN`).
- **All modes:** COMPLETED updates run in one transaction.
- **Checked here (in-process):** 30 ticks with orders. The proposal was 42% smaller, the check ran every 10th tick (test setting), all commands were COMPLETED, and a fresh coordinator recovered to the same state and kept stepping. The off mode was checked the same way.
- **Backup:** `scratchpad/egm_baseline/pre-r2/`. The save format is unchanged.
- **Renumbered:** interior view is build 63, buying ships is build 64.
- **Next:** the owner's numbers (virtual LAN and ladder), then R3, where the journal leaves the tick path and recovery reads the recorder.
- **Owner's build 62 runs (2026-12-07 23:18–23:22):**
  - **Load ladder, 72 ships:** median tick 61 ms (build 61: 140 ms), p95 78 ms, full 13.33 ticks/s.
    - `validateCheckpointsMs` was 0 and the proposal was 55 KB (was 123 KB); `proposalWriteMs` was 5.5 ms (was 18).
    - The journal stages were also much lower (`jCommandCompleteMs` 1.6 ms), partly because the disk was not as slow as in the build 61 run.
    - The ladder stopped at 72 ships because p95 was 3 ms over the 75 ms budget.
    - The largest remaining stage is `workerCalculateMs` at 25 ms. In the ladder the two workers run one after another, in the same process.
  - **Virtual LAN, 8 pilots (32 ships, everything on one PC):** median tick 101 ms (build 61: 275 ms), p95 254 ms, 8.7 ticks/s; clients 7.7 frames/s.
    - The recorder checked 34 points, with 0 failed, 0 missing and 0 refused; its check took at most 113 ms in its own process.
    - Remaining stages: workers 19 + 11 ms, journal 18 ms, and **cargo prepare 11 ms + delivery 8.6 ms as a median**. So most ticks carry an economy transaction in fight mode. To investigate in R3/R4: which `mining.effects` kinds repeat every tick.
  - **In-game, 4 ships:** median 39 ms, 13.3 ticks/s, 14 of 2,214 samples over 100 ms. The slow ticks are journal disk waits that roughly doubled.

## Build 63 (R3): the journal leaves the normal tick; crash restore from the recorder (2026-12-07, zipped as `Amann_Mini_MMO_V1_Master_63.zip`)
- **Needs a fresh data folder:** `worker-runtime.js` changed, and it is part of the save fingerprint.
- **Modes:** `AMANN_RECORDER=on` is now R3, and `r2` is the build 62 behaviour (`recorder-config.js` `SLIM`, `R3`).
- **Built:**
  - `coordinator.js` `stepR3` (`step` dispatches to it); the old step is kept as `stepOld`, unchanged.
  - On ticks with no value: no journal, no proposal, and movement and combat commands are not written to disk.
  - On ticks with value: the full journal and cargo path, under the journal's own attempt number. Effects are recomputed with that number, so effect ids stay unique.
  - Recovery reads `recorder.sqlite` through `readRestorePoint` and the economy from cargo.
  - `journal.js`: in R3, ticks need not follow each other (a restore repeats tick numbers). Attempt and economic sequence numbers still only grow.
  - `worker-runtime.js`: the checkpoint is saved only on restore-point ticks; no "before" copy.
  - `recorder.js`: restore points also hold `global` and `deferred` (table `rec_points2`); a new authority epoch truncates the recorder's data from its first tick onward.
  - Backup: `scratchpad/egm_baseline/pre-r3/`.
- **Checked here (in-process):**
  - mining round with a crash and restore: kept value, crystals plus holds = 600 throughout, the recorder continued with 0 failures;
  - `r2` and `off` modes passed the same check;
  - 5-second ladder at 72 ships on the Linux box: R2 median 15.2 ms, R3 7.0 ms.
- **Known limits, to handle in R4/R5:**
  1. With mining, most ticks still move value, so they still take the journal and cargo path every tick. R4: settle mining into the ledger once per restore point.
  2. If the recorder is not running, there is no restore point, and a crash restarts the round from tick 0. The ledger keeps value, so nothing is duplicated, but play is lost. The warning when the restore point is too old (design 3.2, `AMANN_RECORDER_WARN_S`) is not built yet.
  3. In R3 an economic command bound to a tick that crashed mid-way is marked REJECTED even if its value effect committed. Its value is still correct in the ledger. Only the command's result status is wrong. R4.
  4. Still hard-coded for 2 workers (hard rule, pre-existing): `calculationGhosts=[applied[1].owners,applied[0].owners]` in `coordinator.js`, and `workerInputHashes {'worker-0','worker-1'}` in the old step. `stepR3` uses `SHARDS` for the input hashes.
- **Renumbered:** interior view is build 64, buying ships is build 65.
- **Next:** the owner's run, then R4 (ledger: settle mining per restore point, the restore-point age warning, command status), then the R5 crash tests with the owner.
- **Owner's first build 63 run (in-game, 4 ships, 2,012 ticks, export 2026-12-07 23:39):**
  - median tick 12.9 ms (build 62: 39 ms), p95 17.7 ms, 13.33 ticks/s;
  - recorder: 154 points checked, 0 failed, 0 missing, newest point at most 12 ticks old;
  - no tick moved value (no mining), so the journal never ran. That is why `journalAllocatePrepareMs` is missing from the log (owner question).
- **Owner question: track the other services where they run?** Proposed as part of R4:
  - a `services` section in `sim.perf` and in the performance panel, with one row per service: conductor, each worker, recorder, cargo store and NATS. Each row shows whether it is running, its process id, its heartbeat age, its own timings and its restarts;
  - value-tick numbers: how many ticks moved value, and the journal + cargo time on those ticks only. Today these are averaged over all ticks or left out.
- **Owner's build 63 runs (2026-12-07 23:42–23:46):**
  - **Load ladder (first run):**

    | Ships | Median | p95 | Ticks/s | Result |
    | :--- | :--- | :--- | :--- | :--- |
    | 72 | 31 ms (build 62: 61) | 45 ms | 13.33 | pass |
    | 144 | 55 ms | 73.5 ms | 13.33 | **pass, first time** |
    | 288 | 104 ms | 133 ms | 9 | stop |

    At 288 ships the largest stages are worker calculate 43 ms + apply 27 ms (the ladder runs the workers one after another, in one process), frame copy for publishing 16.5 ms, and input hashing 11.8 ms. The sim step itself is 0.6 ms per worker. **Remaining cost is copying and hashing data (ghosts, frames), not physics or disk.**
  - **Load ladder (second run):** 72 ships, p95 200 ms, max 936 ms. Most likely it overlapped the virtual-LAN run: the end times are 1.5 minutes apart and each step lasts 60 s.
  - **Virtual LAN, 8 pilots (32 ships):**
    - median tick 41 ms (build 62: 101), p95 106 ms, 13.31 ticks/s; clients 12.2 frames/s (was 7.7);
    - the recorder checked 55 points, with 0 failed, 0 missing, 0 refused;
    - value ticks (mining) still show cargo prepare 7 ms + delivery 5.6 ms as medians.
- **Next options:**
  - **R4:** settle mining per restore point, the restore-point age warning, and service tracking.
  - **Copy and hash pass:**
    - hash only commands and cursors, not the ghost arrays;
    - stop the repeated full copies of frames: `JSON.parse(JSON.stringify(frame))` in the worker, `structuredClone` in `guarded`, and `fastClone` in the conductor;
    - longer term, MassDrift-style ghost exchange directly between workers.

## MassDrift alignment: the conductor becomes a clock (owner direction 2026-12-07; design only, not started)
- Owner: "do it exactly how mass drift does it". Design: `docs/MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md`, built from the three original transcripts. Every MassDrift claim is cited with its timestamp; our own choices are marked.
- Steps M1–M6:
  - **M1:** conductor as clock, workers swap slices directly, gateway reads the slices;
  - **M2:** input stream and stateless validators;
  - **M3:** virtual shards and a coordinator;
  - **M4:** recovery stream and per-worker takeover;
  - **M5:** ledger fed from the workers (R4 folded in), plus service tracking;
  - **M6:** crash tests with the owner.
  - Visibility and collision pods come later.
- Waiting on owner decisions (section 4 of the design):
  1. recovery slices every tick, last 8, or the earlier 1 per second, last 5;
  2. per-worker takeover;
  3. shard count (72?);
  4. intents on per-shard NATS subjects;
  5. turn on JetStream;
  6. keep the 75 ms tick;
  7. when to build the visibility and collision pods.
- This supersedes the separate R4 plan: its ledger part becomes M5.
- **Owner answers (2026-12-08):**
  - recovery: every tick, last 8 per worker;
  - when a worker dies, move only its shards;
  - shards as a setting;
  - JetStream on;
  - 75 ms tick;
  - no collision pods; visibility pods become step M7.
  - Decision 4 (where inputs wait) is still open: the benefit was explained in design section 4b.
  - New rule: all new performance screens link up with the existing ones.

## Build 64 (M1): the conductor becomes a clock (2026-12-08, zipped as `Amann_Mini_MMO_V1_Master_64.zip`)
- **What it is:** opt-in with `AMANN_TICK=clock`, or the new `START_MINI_MMO_CLOCK.bat` and `START_VIRTUAL_PLAYERS_CLOCK.bat`. The default is still the build 63 tick. Spec: design doc section 7.
- **What it did:**
  - the conductor publishes `combat.sync.tick` (apply, then calculate) and waits for the acks;
  - workers build their own input from the other workers' slices and swap them directly;
  - the gateway merges the slices (`slice-merge.js` is the only copy of the merge).
- **New files** (in `prototypes/02-combat/circular/`): `tick-config.js`, `slice-merge.js`, `clock-worker.js`, `clock-conductor.js`.
- **Changed files:** `coordinator.js` (`stepClock`, plus the shared helpers `valueTick` and `checkCalculated`), `runtime-host.js`, `worker-host.js`, `play-shard-conductor.js`, `server.js`, `tools/virtual-lan.cjs`, `tools/load-ladder.cjs`, `START_MINI_MMO.bat`.
- **Unchanged:** no save fingerprint file changed, so a build 63 data folder loads. Backup: `scratchpad/egm_baseline/pre-m1/`.
- **Checks:** `scratchpad/checks/m1check.cjs` passes in about 2 s.
  - 40 ticks give identical frames and economy across the build 63 code, the new conductor mode and clock mode.
  - The recorder verified 8 restore points with none failed.
  - A silent worker was recovered with value conserved (600 = 600).
  - The gateway's frames from slices equal its frames from `state.full`.
  - Passes at 3 and 4 workers too.
- **Not yet run:**
  - on a real NATS server, as separate processes (the owner's test);
  - with real gunfire, since the check injected the cross-worker hit claims.
- **Known limits:**
  - commands still go through the conductor (M2);
  - the value path is still in the conductor (M5);
  - recovery restores every worker (M4);
  - the economy rides on every tick message;
  - the load ladder always measures the conductor tick, because it runs in-process, so use virtual players for clock mode;
  - `checkpoint.js` restore points require exactly 2 workers (pre-existing; modular-rule item);
  - `gatewayMergeMs` is on the in-game panel only, not in `sim.perf`, so the virtual LAN and ladder reports don't carry it.
- **Renumbered:** interior view is build 65, ship buying is build 66.
- **Owner results, build 64 (2026-12-08):**
  - **In game, 4 ships, no value moved:** the clock tick took 9.3 ms against the conductor tick's 12.8 ms, about 27% less.
    - The conductor's own work is nearly gone.
    - Most of what is left is waiting for bus messages: apply 3.6 ms and calculate 4.2 ms, against the workers' own 1.2–2.2 ms. That is two round trips per tick.
    - Frames reaching the client dropped from 13.97/s to 12/s.
  - **Virtual players, 8 pilots (32 ships):**
    - Clock was slower: median 62.3 ms against 41.2, p95 90.1 against 87.8. Both stopped at the 8-pilot step.
    - In clock mode, the value path (journal and cargo, still in the conductor) averaged **27.3 ms per tick**: cargo prepare 9.5 ms and cargo delivery 7.7 ms. In conductor mode the value stages were too small to make the top 8.
    - Not yet known: whether clock mode had more value ticks or the same number at a higher cost. There is no value-tick counter yet.
    - Client frames: 11.4/s against 12.7/s.
  - **Cause of the frame drop:** the gateway holds each frame until the conductor's `combat.economy` message for that tick arrives, and that message is sent only after the value path. So every frame waits for the value path, and frames bunch up.
  - **Load ladder (conductor only, in-process):** 72 ships 30.6 ms; 144 ships 53.3 ms (p95 70.1); 288 ships 95.6 ms (fails).
  - **Proposed next fixes:**
    1. A value-tick counter and the cost per value tick in `sim.perf`, in both modes.
    2. The gateway stops waiting for the economy: mining beams go on the worker slices, and the economy presentation is attached when it arrives.
    3. Take the value path off the tick: M5, or settle mining once per restore point (the R4 idea), which needs an owner decision.

## Build 65: mining settles once a second (owner chose option b, 2026-12-08; zipped as `Amann_Mini_MMO_V1_Master_65.zip`)
- **Spec:** design doc section 8.
- **Setting:** `AMANN_SETTLE=point`, the default, or `tick` for build 64's behaviour. It applies to both tick modes.
- **Changed files:** `coordinator.js` (`valueTickPoint`, `settleTally`, `commitTx`), `clock-worker.js`, `runtime-host.js`, `play-shard-conductor.js`, `server.js`, `tools/virtual-lan.cjs`, `tools/load-ladder.cjs`.
- **New file:** `circular/settle-config.js`. No save fingerprint file changed. Backup: `scratchpad/egm_baseline/pre-65/`.
- **Review fix (main session):** the agent's version settled the waiting tally during recovery and at shutdown. A restart rewinds ships to the restore point, so that could pay for the same ore twice. Recovery and shutdown now drop the tally, and the count goes into `miningDropped`.
- **Checks:** `scratchpad/checks/m65check.cjs` passes in about 8 s, and `m1check` still passes with `AMANN_SETTLE=tick`.
  - In the 60-tick scripted run, cargo saves fell from 35 to 13.
  - Clamping (a full hold or an empty crystal) and the 128-effect split were not exercised.
- **Pre-existing duplication edge, unchanged:** a crash between a settlement and the recorder verifying that restore point can let up to about a second of mining happen twice.
- **Renumbered:** interior view is build 66, ship buying is build 67.
- **Owner results, build 65 (2026-12-08):**
  - **Virtual players, 8 pilots (32 ships), conductor tick:** median 38.3 ms, p95 84.5 ms (fails).
    - Settling: 1.9 cargo saves per second at **34.6 ms each**, on 14% of ticks.
    - The once-a-second save is now a 35 ms spike, which is what pushes p95 over budget. `commandBindMs` is 10.2 ms.
  - **Virtual players, 8 pilots, clock tick:** median **24.5 ms**, p95 **37.5 ms**, so it passes. Client frames are back to 13.2/s, so the gateway fix worked.
    - **But it recorded 0 cargo saves in 60 s**, while the conductor run had 1.9/s. Either no mining happened in clock mode, or the counter is not reaching the report. Not yet explained.
  - **Clock tick, 16-pilot step: nothing ran.** There were no server samples, the clients got 0 frames, and only 5.9 KB/s reached them. Clock mode fails in this setup, as separate processes; the in-process checks did not catch it. The owner was asked for the console text.
  - **Load ladder (conductor, in-process):** unchanged from build 64. 72 ships 30.0 ms; 144 ships 52.9 ms; 288 ships 96.9 ms (fails).
  - **In game:** conductor only, 4 ships, no mining; no change.
  - **Next:**
    1. Diagnose the clock 16-pilot failure and the zero settlement count.
    2. Take the settlement save off the tick: send it to cargo in the background, with the next settlement waiting for the previous one, and update the economy when it lands.
- **Owner asked (2026-12-08) whether to track where each service lives.** Proposed: yes, as a service table.
  - **What each process reports:** role, process id, uptime, last heartbeat, CPU, the last tick it handled, its time per tick and its last error.
  - **Where it shows:** in `sim.perf` under `services`, on the in-game panel, in the export, and in the virtual players and ladder reports, so all the performance screens stay linked.
  - **Why it matters now:** it would have shown which process went silent in the clock tick's 16-pilot failure, and whether settling happened at all.
  - **Current map:**
    - conductor process: clock, intake, journal (still in-process, `journal.sqlite`), `coordinator.sqlite`, settlement and the mining tally;
    - one process per worker: simulation, and in clock mode its own input build and hash;
    - `cargo-worker` process: the cargo store;
    - `recorder-worker` process: `recorder.sqlite`;
    - gateway: clients, and in clock mode the slice merge;
    - weather services, the NATS broker and the ops monitor.

## Build 66: journal process, saving off the tick, service table, clock start-up fix (2026-12-08, zipped as `Amann_Mini_MMO_V1_Master_66.zip`)
- **Spec:** design doc section 9.
- **New files:** `journal-config.js`, `journal-service.js`, `journal-worker.js`, `service-beat.js`.
- **Changed files:** `coordinator.js`, `runtime-host.js`, `clock-conductor.js`, `clock-worker.js`, `settle-config.js`, `tick-config.js`, the cargo, recorder and worker hosts, `gateway.js`, `weather-service.js`, `play-shard-conductor.js`, `combat.html`, `perf-history.html`, `tools/virtual-lan.cjs`, `tools/load-ladder.cjs`. No save fingerprint file changed. Backup: `scratchpad/egm_baseline/pre-66/`.
- **Checks:** m1check (2.5 s), m65check (11 s) and m66check (11 s) pass, re-run by the main session.
  - m65check was adapted to wait for the background queue.
  - `perf-overlay.test.js` was not re-run after the `combat.html` Services table was added.
- **Not yet run:** the journal process over real NATS, and the runtime-host spawn and health path. `AMANN_JOURNAL=process` is the default, so the owner's next run tests it, and `AMANN_JOURNAL=inline` is the fallback.
- **Deviations from the spec:**
  - the journal's highest epoch is kept in `journal-epoch.json`;
  - when the value queue is full (600 items), the oldest is dropped and counted;
  - the economy is announced at the start of the next tick.
- **Renumbered:** interior view is build 67, ship buying is build 68.
