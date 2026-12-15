> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Planetary weather layers: plan (performance first)

Status: plan, 2026-12-04, for the owner (Kurt). The weather itself is frozen as it is in the Storm Lab (owner: "leave the weather as is for now"). Numbers marked *measured* come from the audit tools in this build; everything else is a proposal.

## 1. The goal in one paragraph

On the planet you see only the weather, the ground, crystals and other players. Before dropping you read the **planetary weather radar** (global, then regional, then your drop point), choose a radiation zone and kit your fleet for it, and drop. Weather then drives choices: stay in favourable radiation, follow a front of your own colour to ambush, give up a task when it turns bad, pull ships inside and hunker down, move power to shields. Storms where radiations meet block radar, damage ships and drain energy. Sensors work best in their own colour and worse in others. The owner's full play-through ("the red drop", section 8) is the reference scenario.

## 2. Are the three levels doing the right thing? (audit, *measured*)

The game has **two** three-level weather systems. Both were checked with new, re-runnable tools: `tools/weather-levels-audit.cjs` and `tools/weather-geo-audit.cjs`.

**A. The Storm Lab sky** (`shared/wx`: global sky, regional baked grid, local nudge; a flat wrap-around world).

| Check | Calm sky | Stirred (rotation, Coriolis, 4 storms) | Extreme (fast rotation, strong Coriolis, 8 storms) |
|---|---|---|---|
| Regional differs from global, away from seams | 0% | 0% | 0% (after fix) |
| Jumps at region borders | 0 of 3000 | 0 of 3000 | 0 of 3000 |
| Flicker between keyframes, away from seams | 0 | 0 | 0 (after fix; was 666) |
| Local nudge within its limit | yes (18.9 of 24) | yes | yes |
| Cost | whole-sky bake 4.6 ms; one sample 0.06 µs | same | same |

**Bug found and fixed:** at high rotation with strong Coriolis the sky blew up (parcels moving 921 units per half-second, positions outside the world). Coriolis was added as a push each step and overshot. It is now an exact turn of each parcel's velocity, which cannot overshoot; top speed now stays near 200, everything stays inside the world, and a new test locks it in.

**B. The planet model** (`shared/wx/geo`, the R12 sphere: storms on a globe, a regional lattice, 48 by 24 local tiles, real poles).

| Check | Result |
|---|---|
| Local tile agrees with regional level | 91%; every disagreement is a near-tie between two gases (intended local variety) |
| Jumps across tile edges | 0 of 3000 |
| Crossing a pole | consistent at all 48 longitudes |
| Flicker back and forth | none |
| Cost | regional frame 0.07 ms; all 1,152 tiles 3.9 ms |

**What is not right yet: scale, not correctness.**
- **Too fast for your 10-minute read.** A fixed spot changes radiation every 20 to 50 seconds (median calm spell 20 to 26 seconds in the sky; about 1.2 changes a minute on the planet model). You described judging "a good 10 minutes" from the radar.
- **Local detail is the wrong size.** The local level nudges seams by up to 24 sky units. On a planet that is about 120 km, but a ground battle area is about 1 km across, so a battle area today is all one colour except when a seam crosses it.
- **Two systems.** The sky has the emergent physics (rotation, Coriolis, storms) but lives on a flat wrap-around world with fake poles. The planet model has real poles and cheap tiles but its storms are scripted paths.

## 3. Planet size and scale (proposal)

Confirmed (owner, 2026-12-05): **1,000 miles is the planet's diameter**, and one game unit is one metre (a fighter at 150 units a second is 540 km/h).

| Quantity | Value |
|---|---|
| Diameter | 1,000 mi (1,609 km) |
| Circumference | 3,142 mi (5,056 km) |
| Surface | 3.1 million sq mi (8.1 million km²) |
| One ground battle area today (arena radius 560 m) | about 1 km², so the planet holds about 8 million of them |
| Weather sky unit | about 5 km (sky width 1,000 units = the circumference) |
| Regional cell | about 40 km (sky) or 105 km (planet tiles) |

If 1,000 miles is meant as the circumference, divide distances by about 3 and areas by about 10; nothing else in the plan changes.

**Weather clock.** The weather runs on its own clock, slower than battle time: one sky second per about 23 game seconds turns today's 26-second median calm spell into about **10 minutes**. It is a handle (`weatherTimeScale`), set by watching the lab, not by a formula. It also makes the global weather almost free (section 5).

## 4. The layers

**Three weather levels (horizontal detail)**
1. **Global (planet):** the sky simulation. One authority, deterministic from the world seed, stepped on the weather clock. Players see it as the planetary radar.
2. **Regional (zoom):** a baked grid for a region, rebuilt only where someone is looking or playing. Players see it when they zoom to their drop region.
3. **Local (battle area):** seam shape and storm detail at metre scale inside a battle area, re-scaled from today's 24 sky units to a few hundred metres. Ships sample it every tick.

**Four altitude layers (where ships fly)**
1. **Orbit:** station, market, garage (exists).
2. **Upper atmosphere:** atmosphere-rated ships, dropship descent and ascent. Weather here is **wind**: the sky's own motion, including the rotation bands, pushes ships and costs energy to fight.
3. **Shared band:** a few seconds of climb (about 4 to 5 seconds) where a ship can be seen and shot from both the ground and the upper atmosphere.
4. **Ground:** crystals, Rooks, dropships landed. Weather here is **radiation**: drain, shelter, sensor range, storms.

Each altitude layer is its own set of simulations. A ship belongs to one layer at a time; in the shared band it is simulated by its own layer and shown as a ghost in the other, using the same ghost mechanism the two combat workers already use between themselves. Cost of the band grows with ships in the band, not with ships in the world.

**Ground and air are split by area too.** Simulations run only where players are (battle areas of a few km), merging when players approach each other. The empty planet costs nothing.

## 5. Performance budget (proposal, using measured costs)

| Work | Cost | How often | Scales with |
|---|---|---|---|
| Global sky step (incl. storms) | 0.1 ms (*measured*) | about 0.4 steps per game second on the weather clock | nothing (one per planet) |
| Planetary radar to each player | 1.6 KB keyframe (*measured*) | every 5 s | players |
| Regional bake | 0.5 ms per region (server only where play is; clients bake their own view) | when the weather clock steps | active regions |
| Local sample per ship | 0.06 µs (*measured*) | every tick | ships (1,000 ships = 0.06 ms) |
| Storm effects | check each ship against a handful of active storm areas | every tick | ships × active storms (small) |
| Radar and scanners | per sensor, through a spatial grid | at each sensor's own rate (for example every 2 minutes for an atmospheric radar) | sensors × nearby ships, not every tick |
| Shared band | ghosts of ships in the band | every tick | ships in the band |

**Rules that keep it cheap:** the weather is computed identically by every worker from the seed (no messages, no new worker); nothing per tile or per parcel is sent to players except the 1.6 KB keyframe; sensors run on their own schedules, never every tick; empty areas and empty layers do not exist until someone is there.

**One risk to settle:** because the sky is deterministic, a modified client that has its full state could run it forward and see the future exactly. Either send players only the coarse picture (not the parcel state), or add a server-only secret to the sky. Decide before the radar ships.

## 5b. High resolution at every zoom (owner, 2026-12-04)

Owner: zoomed out it should look high-resolution, and the cells should be much smaller, like a real planet's weather.

*Measured:* more parcels alone is not the answer.

| Parcels | Sky step | Whole-planet 512 by 512 picture on the CPU | Keyframe |
|---|---|---|---|
| 48 (today) | 0.24 ms | 161 ms | 1.6 KB |
| 200 | 1.3 ms | 216 ms | 6.6 KB |
| 500 | 7.3 ms | 439 ms | 16.4 KB |
| 1,000 | 28 ms | 958 ms | 32.7 KB |

The step cost grows with the square of the parcel count, and even 1,000 parcels gives features of about 150 km.

Plan:
1. **Big shapes simulated, sharper:** a few hundred parcels, each compared only with its neighbours (cost grows in a straight line); on the weather clock this is well under a millisecond per game second.
2. **Fine detail as a deterministic turbulence layer:** a pure function of (position, weather time, seed) that bends seams into filaments, curls them around storms by their Coriolis spin and streaks them along the rotation bands, at every scale from hundreds of km to metres.
   - Drawn per pixel on the graphics card at any zoom: high resolution on the planetary radar with no server cost and no extra data.
   - Run by the server at each ship's position (about a microsecond per ship), so what a player sees is what affects them.
   - Identical for everyone (seed plus weather clock).
3. Resolution targets: whole planet about 2 to 3 km per screen pixel; regional zoom about 200 m; battle area metres.

This replaces "cells" as the unit of detail: the authority keeps a few hundred moving parcels, everything finer is the shared formula. The client-forecasting risk (section 5) applies to the formula too, so it needs the same answer.

## 6. Radiation, sensors and storms (from the owner's story)

- **Wheel (owner's numbers):** your own colour 100%, the two neighbours 33% worse, the opposite 66% worse. The wheel order in the code is cinder, bloom, brine, halo; the opposites are cinder and brine, bloom and halo. "Red" is taken to be cinder; to confirm.
- **Sensors:** detection range = base × wheel factor for the radiation the target is in × storm factor. Some sensors see only a set distance into other radiations. Directional sensors (a down-facing radar on ascent) see only their cone. Storms where radiations meet can blank radar (factor 0).
- **Storm effects:** radar blackout, damage over time, fast energy loss; more types later, each as data, on the existing storm events.
- **Hunkering down:** ships inside a closed dropship are not affected by the outside radiation; moving power to shields costs other systems (power allocation is a later system).

## 7. Order of work (each step measured with the audit tools before the next)

1. **Scale and clock:** confirm diameter versus circumference; add the weather clock handle; tune in the lab until a spot holds its radiation for about 10 minutes (add a "calm spell" readout to the lab).
2. **One planet model:** move the emergent sky onto the sphere (parcels on a globe, real Coriolis from latitude), and reuse the planet model's regional lattice and tiles, which already handle poles and tile edges. Re-scale the local level to metres. Re-run both audits.
3. **Weather in the durable game:** both workers step the same sky from the seed; storms create real, minable crystals once (from the earlier weather plan).
4. **Altitude layers:** ground and upper atmosphere as separate simulations, the shared band with ghosts.
5. **Sensors by radiation and storm effects.**
6. **Descent and ascent:** wind from the sky, landing rings, safe-landing and safe-ascent burns as toggles with an energy cap, the energy-to-clear-atmosphere readout.

## 8. Reference scenario: "the red drop" (owner, 2026-12-04, condensed)

1. Read the planetary radar, zoom to a region, judge about 10 minutes of stable weather by eye (no forecast numbers), pick a red zone and a drop point near known crystals. Fit red cores and a red-tuned dropship.
2. Drop: camera behind the dropship, fly through landing rings, fight a strong upper wind, choose to save energy and drift; an automatic safety burn lands softly; legs extend.
3. Deploy four Rooks; the camera keeps all your ships in frame (look ahead with a key only if the dropship has the technology). The plain dropship has no scanners or emitters.
4. An enemy alert to the north; recall the Rooks; a fast Needle harasses one Rook; the dropship's two autonomous cannons (north and south) cover only their own sides.
5. Load each Rook (they cannot unload cargo without a mining bay; they recharge inside), close the doors, lift off with a countdown, flame and dust.
6. Climb: a few seconds ground-only, then the shared band, then upper atmosphere only; a down-facing radar sees one contact; ground cannons do not work in the air; two light atmosphere fighters make passes; the shield holds; escape to orbit.
7. Orbit: return to the last station, sell, repair, recharge, gain a level; the market filters by level and colour; buy two atmosphere-and-ground cannons (slower tracking, less damage).
8. Post an **escort contract** (start in 5 minutes, end in 10), reputation filter high (8 eligible atmosphere players at that reputation, 60 without). Rearrange the dropship: two of four bays out for more energy storage; fit a ground-only atmospheric radar (updates every 2 minutes) between fuel cells.
9. Ten bids, sorted by price; below-reputation bids greyed out; two carry modifications (time, salvage) shown by an icon. Accept a mid bid; the contractor joins the drop group (placeholder replaced; his fleet shown); chat; launch early.
10. Escorted drop: his radar sees the threat first; he screens with his dropship and turrets; a fighter banks into the owner's shot; an enemy fighter destroys the owner's south cannon in one pass; at the layer change his ship fades out.
11. Ground: an atmospheric scan every 2 minutes shows ships above; a bomber from a green zone drops a bomb and leaves before entering red ("it does not want to fly in red"); the inside view shows damage that did not penetrate deep; relocate (ground engines are weak and drain the battery; no engines with the bay open); escape past a battle of 20 fighters and 5 dropships.
12. After: components encased in red crystal go into the station's extractor (hours); the destroyed cannon is scrapped; an after-action report from both sides with damage by who and how; ratings both ways; final payout approved; insurance replaces the contractor's lost ships.

## 9. Not weather: systems the story needs (backlog, not started)

Escort contracts with bids, reputation filters, contract modifications, timers and drop-group joining; after-action reports, ratings and a damage breakdown; insurance; the component extractor; experience levels and a market filtered by level and colour; atmosphere-rated turrets; ground-only and directional sensors; safe-burn toggles; the camera rule (all ships in frame, look-ahead as technology). These are new features; the owner's earlier direction was to polish first, so each should be scheduled deliberately.

## 10. Decisions for the owner

1. ~~Is 1,000 miles the diameter or the circumference?~~ Diameter (owner, 2026-12-05).
2. Is about 10 minutes the right "calm spell" for a typical spot?
3. Is "red" cinder?
4. Which planet model to keep: move the emergent sky onto the sphere (recommended), or keep the scripted storm paths of the planet model?
5. How to stop clients forecasting the deterministic sky: send only the coarse picture, or add a server secret?

## 11. Jupiter-style bands (owner, 2026-12-04; built as the Band Lab, build 27)

Owner: "bands mixing, joining up, getting pulled away from the friction of other bands. Not one front moving across the map. More like Jupiter than Earth." And: bands must not be re-supplied; gas is absorbed and converted to crystal; where pressure is very low the lowest radiation spawns and makes a storm.

Model (`shared/wx/bands.js`): longitude/latitude grid, four gases as amounts, alternating jets plus planet drift, eddies born where jets rub (limited reach, merging, fading). Mixing uses gas up into crystal; a cell's total is its pressure; very low pressure spawns the planet's rarest gas there and a storm. Measured over an hour: gas level steady near 74%, the four gases 21-30% each, bands about 79% intact at 10 minutes and about 61% at an hour, about 4 storms and 100 crystals a minute, 12 ms per weather step. Web page: https://claude.ai/artifact/RXq271ZLxtrBdXA2uC1WTm (private). Screenshot: `docs/fleet-mockups/band_lab_globe.png`.

This is the candidate for the global level (section 4) in place of the blob sky: it runs on a real latitude grid with poles, and it is built on the conservation rule the owner asked for. The regional and local levels and the high-resolution turbulence layer (section 5b) sit on top of it unchanged.

## 12. Sprays are eaten, gas condenses into bubbles (owner, 2026-12-04; build 28)

Owner: the more surface exposed, the more reaction; discourage vapour and sprays for gameplay; sprays and fluff condense into bubbles that drift together so play can happen inside them.
- Reaction scales with exposed edge, so wisps are used up and round bubbles survive.
- Neighbouring cells swap gas toward where each gas's smoothed share is higher (over about 3 cells), exactly balanced so nothing is made or lost.
- Measured (10 min): spray 1.9% to 1.5%, bands 80% to 90% intact, crystals 498 to 102 a minute, storms 26 to 16 a minute, 20 ms per weather step. Pockets that break off average about 21 cells (about 90 km across), far larger than a 1 km battle area, so play fits inside them. Before and after picture: `docs/fleet-mockups/band_rules_before_after.png`.

## 13. Vertical mixing across the bands (owner, 2026-12-04; build 29)

Overturning cells (Hadley-like rolls, built so they never pile up or empty gas, with a second irregular set) and storms that wander north and south carry gas across bands. Measured over 10 minutes: bands 83% intact (90% without), spray 1.0%, 30 bubbles averaging about 180 km across, about 11 storms a minute, 27 ms per weather step. Picture (top without, bottom with): `docs/fleet-mockups/band_vertical_mixing.png`.

## 14. How zoom works (proposal, 2026-12-04)

One simulation plus one shared detail formula; the three levels are three viewing distances, not three simulations.
- **Simulation:** the band model, 256 x 128 cells (about 20 km each), on the server, on the weather clock.
- **Detail formula:** a pure function of position, time and seed adding one layer of finer swirls and edges per 2x zoom; drawn per pixel by the graphics card and evaluated by the server only at ship positions, so what players see is what affects them. Detail stops at about 25 m (smooth below that).

| View | Across the screen | Per pixel | Sim cells on screen | Detail layers |
|---|---|---|---|---|
| Whole planet (orbit, radar) | 1,600 km | about 1.6 km | the whole grid | 3 (measured, build 30) |
| Region (choosing a drop) | about 400 km | about 400 m | about 20 across | 5 |
| Drop point (descent) | about 20 km | about 20 m | 1 cell fills the screen | 9 |
| Ground battle | 1 to 2 km | 1 to 2 m | part of one cell | 10 (capped at 25 m) |

- **Motion:** clients blend between weather ticks, so nothing jumps.
- **Data (estimate, to measure):** planet grid at one byte per gas is about 128 KB before compression; send it whole every 30 seconds for the radar and the player's own region every weather tick: about 3 to 5 KB a second per player.
- **Forecasting risk (section 5) settled:** players receive only the grid, not the eddies or the random state, so a modified client cannot run the weather forward.

## 15. Built: zoom slider, live planet, orbital gateway (build 30, 2026-12-04)

- **Zoom** works as section 14 describes, in `bands.js` (`sampleDetail`). Each layer also sharpens edges, so blended zones split into patches and bubbles instead of turning a muddy average; the local amount of each gas stays within 6%. Band Lab has the slider. Picture: `fleet-mockups/band_zoom_levels.png`.
- **The planet behind every menu:** Orbital Command runs the band model in a worker and draws the planet behind all pages. It is a local preview: until the server runs the band model, two players see the same pattern only if they start from the same seed at the same time.
- **Orbital gateway and descent** (owner's video storyboard): the gateway is fixed and the planet turns under it. The dotted ring is the landing range (land and return on one tank). The mission + drifts left. The window is the time it spends inside the ring: open at 20 minutes, closing at 5, closed at 0; at -5 the target is out of reach and players still on the ground must call in supplies. Rings shrink from the gateway down to the target. Pictures: `fleet-mockups/orbital_descent_globe.png`, `orbital_window_stages.png`, `orbital_planet_background.png`.
- **Rule that ties them together:** the planet turns 80 degrees per 20-minute window (a full turn in 90 minutes), so the server's existing 40-minute window cycle and the picture agree. The landing range is 40 degrees of arc around the point under the gateway, about 560 km on the 1,000-mile planet.
- **Still to decide:** whether fuel (per ship) should change the ring size; whether "call in supplies" is a supply-drop contract other players can take; when the server takes over the band weather (then the worker is replaced by the grid the server sends).

## 16. The rad map: vectors, the same for everyone (build 31, 2026-12-04)

Owner: "a big game part is what rad you're in. And it's important the map is the same for everyone. Important that the rad draws fast and consistently."
- **Split:** the server runs the band grid (physics, private). Each weather tick it publishes the **rad map**: for each radiation, the outlines of where it leads. Clients never get the grid.
- **One rule for drawing and judging:** a point is in the first radiation (cinder, bloom, brine, halo) whose outlines hold it by the even-odd rule; otherwise "mixed". The client fills the shapes with the same rule and order, so what you see is what you're judged on.
- **Same everywhere:** positions are whole numbers in 1/16 of a cell (about 1.2 km); the inside test is whole-number maths, so no machine can disagree. Every map carries its weather tick; a ship's rad is judged against the map of the tick it is in.
- **Cost:** about 4 KB a map (3 KB compressed), 33 ms to build, 0.3 microseconds a lookup. Sending a map every 2 seconds is about 2 KB a second per player; sending only changed shapes is a later saving.
- **Zoom:** the shapes stay sharp at every zoom. The section 14 detail layers become decoration only (swirls and grain inside a shape), and never change which rad you are in.
- **Open:** how often to send a map (every tick, or every 2 to 4 seconds); whether the edge between two radiations should have a thin "mixed" margin with its own rules; whether the server should run the band model now (it currently refuses weather in durable mode).

## 17. Moving shapes, the shell observation and the gate lens (build 32, 2026-12-04)

Owner: "It has to be fast, should we interpolate when it's that critical? Can multiple clients interpolate at the same speed and accuracy?" Then: fast storms can move quickly and cause panic; grid on the server "for now"; keep the pre-rendered globe; let the gateway do the clearing up.
- **Interpolation, safely:** each outline point carries a move from the wind. Where it is at tick t is whole-number maths on (map, tick), so a 30 fps client, a 144 fps client and the server give the same answer at every tick. Ticks outside the map's span clamp.
- **The swap jump:** when the next map arrives, an edge still jumps by however wrong the wind guess was. Measured: 2.27% of points (about 4.5 km) versus 4.35% (about 8.6 km) with still shapes. Rebuild wobble is 0%. **Dial:** sending maps more often shrinks it (about 4x as often gives about 1 km at about 2% of a server core).
- **Shell observation:** the globe on every menu is a pre-rendered, hazed picture of the rad map, labelled as an observation through the planet's outer shell. It is not what you are judged on.
- **Gate lens:** through the gateway ring the live vector shapes show at the current tick. That is where the view changes from observation to truth.
- **Planned descent sequence:** enter the gateway, it seals behind the ship, the camera turns around the ship, and below the gateway everything is vector. Optional: a second of screen shake and smoke at entry. Line-up rule: the cut happens while the gateway fills the screen, so the haze and the vectors are never both visible at full size.
- **Fallback:** an all-vector simulation (the owner's first instinct: lighter, easy to interpolate) stays recorded if the grid-on-server route proves too slow or too heavy.
- **Open at build 32:** all five answered in section 18.

## 18. Decisions (owner, 2026-12-05)

- **Planet size:** 1,000 miles across (diameter), so about 5,056 km round the equator. The code already uses this; nothing changes.
- **How often to send a map (owner: "your call"):** a map every quarter of a weather step, about every 3 game seconds. The jump at each swap drops to about 1 km, which is hard to see even on the ground view. Cost: about 2% of one server core per planet and about 3 KB a second per player before compression. Sending only the changed shapes is the later saving if bandwidth matters.
- **The server runs the weather before the game starts:** the band weather starts with the server, warms up, and is already running when the first player joins. Every player joins a sky that is already moving. This is the next weather build: the server takes over from the browser stand-in, and durable mode stops refusing weather.
- **Fuel, cargo and the landing ring:** the ring stays a fixed guide, sized for an empty ship on one tank, and gets distance ticks so it works as a measuring stick. Cargo is tracked: the descent panel shows "your range with this cargo" as a mark on that stick. Heavier lift-offs read shorter against the same ruler, and the ring never changes size.
- **"Call in supplies" is a contract:** someone posts it, someone else flies the supplies in for a reward. Its shape (who can post it, the reward, what happens if no one takes it) belongs with the contracts design.

## 19. Slower weather and dangerous fronts (owner, 2026-12-05)

- **Built (build 33):** the weather runs at the game clock, 1 sky second per 23 game seconds, from one shared setting. Orbital Command was 23 times too fast and Band Lab 92 times. Both views warm the sky up first (1 sky minute), as the server will before players join.
- **The black areas are fronts, not low-pressure zones.** Black means no radiation clearly leads. Measured (seed 42, after 5 sky minutes): fronts cover 3.5% of the planet, with mean gas pressure 0.81 against 0.86 elsewhere (the gases react and use each other up where they meet). Storms start only below 0.6; the lowest front cell was 0.63, so fronts sit just above storm level.
- **Owner: fronts must be dangerous, so players can't ride the edges.** Some boundaries are clean with no black strip, so every boundary needs a danger margin (proposed 2 to 4 km), with the black fronts as its widest, worst parts. Judged from the same map and tick, so it is the same for everyone. This reverses build 32's "hard edge, no margin".
- **Open:** what the danger is (damage, fuel drain, scrambled instruments, or a mix); whether it grows towards the middle or is one fixed level.

## 20. The server runs the weather; front danger (build 38, 2026-12-05)

Owner: "yes, danger meter and add the weather to the game".
- **Built: server weather.** The game server runs the band model from start-up on a background thread (warm-up 120 steps, about 3 seconds) and sends every screen the same rad map each weather step (about 6 KB, one step ahead). Orbital Command draws from it; on its own it falls back to a labelled local preview. Measured: two screens joining 5 seconds apart got identical maps.
- **Built: front danger rule.** Front = no radiation leads; edge = another radiation or a front within about 2.5 km in any of 8 directions. Meter: +1.0/s in a front, +0.45/s on an edge, −0.4/s clear, +0.25 per change of radiation; damage above 1.0. Tested: a straight run through a narrow front is safe; riding an edge for about 2 seconds, sitting in a front for about 1 second, or weaving between radiations does damage. Whole-number maths, same answer everywhere. Seed 42: front 3.1%, edge 1.7% of the planet.
- **Shown:** danger at the descent target and along the descent path.
- **Found: scale.** One rad map unit is about 1.23 km and a battle arena is about 1 km across, so the whole arena always sits in one radiation and one danger level. Riding an edge is only possible when flying across the planet (descent, ascent, travel), not inside a battle.
- **Open (owner):** in battle, should the whole arena take the radiation and front danger of its landing site (a front sweeping over hits everyone at once), or should battles get finer weather of their own? The meter acts on ships only once this is decided; it needs the durable tick to carry the weather (it is locked to "uniform matched" now).
- **Changed from section 18:** maps go out once per weather step (11.5 game seconds), not every quarter step. The shapes glide between maps, so the step is smooth; a quarter-step map needs sub-steps in the model and can come later if the swap jump shows.
