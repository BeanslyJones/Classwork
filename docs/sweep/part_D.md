> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Sweep part D

## PLANETARY_WEATHER_LAYERS_PLAN_2026-12-04.md

| Item | Status | Where in TODO/work order | Note |
| :--- | :--- | :--- | :--- |
| Re-runnable audit tools for both weather systems | DONE | - | weather-levels and weather-geo audits, section 2 |
| Storm Lab sky blow-up at high rotation fixed | DONE | - | Coriolis now an exact turn; test added |
| Storm Lab sky flicker and seam jumps removed | DONE | - | Measured zero after fix |
| Two weather systems (flat sky, planet model) | SUPERSEDED | - | Band model on latitude grid replaces both (section 11) |
| Weather changes too fast for a 10-minute read | DONE | - | Game-clock weather, section 19 |
| Battle area one colour; finer local weather | PLANNED | TODO 10, Weather and graphics ("battle-scale weather") | Section 2 scale finding |
| Planet diameter 1,000 miles, one unit one metre | DONE | - | Owner confirmed 2026-12-05 (section 18) |
| Weather clock handle (weatherTimeScale) | DONE | - | One shared setting, game clock (section 19) |
| Tune a spot to hold radiation about 10 minutes | NEEDS INFO | - | Owner decision 2 still open |
| Calm-spell readout in the Storm Lab | MISSING | - | Step 1 of section 7 only; not in TODO |
| Global level: band model as planet weather | DONE | - | Built build 27; server runs it since build 38 |
| Regional level: baked grid per region | SUPERSEDED | - | Zoom viewing distances replace it (section 14) |
| Local level: metre-scale seams and storm detail | DONE | - | Detail layer (sampleDetail), build 30 |
| Upper atmosphere, shared band and ground altitude layers | MISSING | - | Not in TODO or work order |
| Wind in upper atmosphere costs energy to fight | MISSING | - | Not in TODO or work order |
| Radiation on the ground: drain, shelter, sensor range | PLANNED | TODO 10, Weather affects ships; work order 11 | Owner decision first (core rule 10) |
| Ships simulated only where players are | MISSING | - | Not in TODO or work order |
| Ghost ships shown across the shared band | MISSING | - | Not in TODO or work order |
| Planetary weather drives player choices (ambush, retreat, shelter) | MISSING | - | Gameplay goal; not in TODO or work order |
| Planetary radar keyframe every 5 seconds | SUPERSEDED | - | Rad map per weather step (section 20) |
| Each worker computes weather from the seed | SUPERSEDED | - | Server runs weather (section 20) |
| Regional bake only where players are | SUPERSEDED | - | Zoom model (section 14) |
| Storm effects checked against each ship every tick | MISSING | - | Storm effects not in TODO or work order |
| Sensors run at their own rate through a spatial grid | PLANNED | Work order 9a, scanner service | Main-world scanner service |
| Players get coarse picture only, not full sky state | DONE | - | Players receive the rad map only (sections 14, 16) |
| Several hundred parcels with neighbour checks | SUPERSEDED | - | Band model 256 by 128 grid (section 14) |
| Deterministic turbulence detail layer | DONE | - | sampleDetail, build 30 |
| Resolution targets per zoom level | SUPERSEDED | - | Section 14 table replaces them |
| Wheel: own colour 100%, neighbours 33% worse, opposite 66% | MISSING | - | Owner numbers; not in TODO or work order |
| Red taken to be cinder | NEEDS INFO | - | Owner to confirm (section 10, decision 3) |
| Sensor range = base x wheel factor x storm factor | PLANNED | Work order 11, Sensors (data-driven) | Sensors pass is a "Next" step |
| Sensors blind beyond a set distance into other colours | PLANNED | Work order 11, Sensors | Covered by sensors pass |
| Directional sensors see only their cone | PLANNED | Work order 11, Sensors | Cone not itemised |
| Storms where radiations meet blank radar | MISSING | - | Not in TODO or work order |
| Storm damage over time and fast energy loss | MISSING | - | Not in TODO or work order |
| Hunkering down: closed dropship blocks outside radiation | MISSING | - | Not in TODO or work order |
| Moving power to shields costs other systems | PLANNED | TODO 10, Ships and economy (heat, power) | Power system is data only today |
| Storms create real minable crystals once | MISSING | - | Band model makes crystal; no mining link in TODO |
| Move emergent sky onto sphere with real Coriolis | SUPERSEDED | - | Band model chosen (section 11; work order 13) |
| Both workers step the same sky from the seed | SUPERSEDED | - | Server runs weather (section 20) |
| Gateway descent window and rings shrinking | DONE | - | Built build 30 (section 15) |
| Planet turns 80 degrees per 20-minute window | DONE | - | Built build 30 (section 15) |
| Landing ring fixed size for an empty ship | DONE | - | Section 18 decision, ring built fixed |
| Distance ticks on the landing ring | MISSING | - | Section 18 decision; not built |
| Cargo range mark on the landing ring | MISSING | - | Section 18 decision; not built |
| Fuel changes the landing ring size | SUPERSEDED | - | Section 18: ring stays fixed |
| Wind from the sky on descent and ascent | MISSING | - | Not in TODO or work order |
| Safe-landing and safe-ascent burn toggles with energy cap | MISSING | - | Also in section 9 backlog |
| Energy-to-clear-atmosphere readout | MISSING | - | Not in TODO or work order |
| Call in supplies as a contract | PLANNED | TODO 10, MMO identity | Shape belongs to contracts design |
| Planetary radar view, zoom to a region | DONE | - | Zoom and radar built (builds 30, 38) |
| Choose red zone and drop point near crystals | MISSING | - | Not in TODO or work order |
| Red-tuned dropship and red cores fit | MISSING | - | Not in TODO or work order |
| Camera behind dropship through landing rings | MISSING | - | Not in TODO or work order |
| Automatic safety burn lands softly, legs extend | MISSING | - | Not in TODO or work order |
| Deploy four Rooks from the dropship | MISSING | - | Not in TODO or work order |
| Camera keeps all ships in frame; look-ahead as tech | MISSING | - | Also in section 9 backlog |
| Dropship autonomous cannons cover their own sides | MISSING | - | Not in TODO or work order |
| Enemy alert; recall Rooks; fast Needle harasses one | MISSING | - | Not in TODO or work order |
| Rooks load cargo only with a mining bay; recharge inside | MISSING | - | Not in TODO or work order |
| Doors close, lift-off countdown, flame and dust | MISSING | - | Not in TODO or work order |
| Climb: ground-only, shared band, then upper atmosphere only | MISSING | - | Altitude layers not in TODO |
| Down-facing radar sees one contact | PLANNED | Work order 11, Sensors | Directional sensors |
| Ground cannons do not fire in the air | MISSING | - | Not in TODO or work order |
| Light atmosphere fighters make passes | MISSING | - | Atmosphere-rated turrets not in TODO |
| Shield holds during climb | MISSING | - | Shields not in TODO or work order |
| Orbit: return to station, sell, repair, recharge | PLANNED | TODO 10, Station shop | Only station shop itemised |
| Gain a level from play | MISSING | - | Experience levels not in TODO |
| Market filtered by level and colour | MISSING | - | Market planned; filters not itemised |
| Buy atmosphere-and-ground cannons | MISSING | - | Weapon purchase not in TODO |
| Post escort contract with start and end timers | PLANNED | TODO 10, Escort contracts | Timers not itemised |
| Reputation filter on who can bid | PLANNED | TODO 10, Fractal fleets; REP | Reputation (REP) planned |
| Rearrange dropship bays for energy storage | MISSING | - | Not in TODO or work order |
| Ground-only atmospheric radar, updates every 2 minutes | PLANNED | Work order 11, Sensors | Sensor types pass |
| Ten bids sorted by price, below-reputation greyed out | MISSING | - | Bidding not in TODO |
| Bid modifications (time, salvage) with icons | MISSING | - | Not in TODO or work order |
| Contractor joins drop group; his fleet shown | MISSING | - | Drop groups not in TODO |
| Drop-group chat | MISSING | - | Not in TODO or work order |
| Launch early option | MISSING | - | Not in TODO or work order |
| Shared sensor contacts via uplink | PLANNED | Work order 11, Sensors (uplinks) | Sensor sharing |
| Turret screening and fighter shot in escort | MISSING | - | Combat beats, not in TODO |
| Ship fades out at altitude-layer change | MISSING | - | Ghost mechanism not in TODO |
| Atmospheric scan every 2 minutes shows ships above | PLANNED | Work order 11, Sensors | Sensor rate |
| Bomber from green zone will not enter red | MISSING | - | Not in TODO or work order |
| Inside view of damage on a ship | SHELVED | TODO 10, Crew and interiors (build 67) | Shelved |
| Ground engines weak, drain battery; no engines with bay open | MISSING | - | Not in TODO or work order |
| Battle of 20 fighters and 5 dropships | MISSING | - | Large battle scale not in TODO |
| Red-crystal components sent to station extractor | MISSING | - | Extractor not in TODO |
| Scrap a destroyed cannon | MISSING | - | Not in TODO or work order |
| After-action report with damage by who and how | PLANNED | TODO 10, After-action reports | Planned |
| Ratings both ways | PLANNED | TODO 10, Ratings | Planned |
| Final payout approval | MISSING | - | Not in TODO or work order |
| Insurance replaces contractor's lost ships | PLANNED | TODO 10, Insurance | Planned |
| Atmosphere-rated turrets | MISSING | - | Section 9 backlog; not in TODO |
| Band Lab bands: four gases, jets, eddies | DONE | - | Built build 27 |
| Gas not resupplied; mixing converts gas to crystal | DONE | - | Built build 27 |
| Low pressure spawns rarest gas and a storm | DONE | - | Built build 27 |
| Sprays used up by reaction; gas condenses into bubbles | DONE | - | Built build 28 |
| Overturning cells and wandering storms mix bands | DONE | - | Built build 29 |
| Server band simulation, 256 by 128 cells | DONE | - | Built; server runs it (build 38) |
| Detail formula drawn per pixel on the graphics card | PLANNED | TODO 10, Weather and graphics (WebGL path) | WebGL weather path |
| Server evaluates detail at ship positions | SUPERSEDED | - | Detail is decoration only (section 16) |
| Clients blend between weather ticks | DONE | - | Measured, section 17 |
| Grid sent whole every 30 seconds (3 to 5 KB/s) | SUPERSEDED | - | Rad map (sections 16, 18) |
| Zoom slider in Band Lab | DONE | - | Built build 30 |
| Planet drawn behind every menu | DONE | - | Built build 30 |
| Orbital gateway and descent window | DONE | - | Built build 30 |
| Fuel-based ring size question | SUPERSEDED | - | Section 18 keeps ring fixed |
| Server takes over band weather from browser | SUPERSEDED | - | Built build 38 (section 20) |
| Server publishes rad map; clients never get grid | DONE | - | Built build 31; server since build 38 |
| One drawing and judging rule (even-odd, fixed order) | DONE | - | Built build 31 |
| Whole-number positions; same answer on every machine | DONE | - | Built build 31 |
| Map carries weather tick; judged against its tick | DONE | - | Built build 31 |
| Map send rate (every tick or 2 to 4 seconds) | SUPERSEDED | - | Once per weather step (sections 18, 20) |
| Thin mixed margin at radiation edges | SUPERSEDED | - | Edge danger rule, 2.5 km (section 20) |
| Send only changed shapes | MISSING | - | Later saving; not in TODO |
| Radiation shapes sharp at every zoom | DONE | - | Built build 31 |
| Outline points move with the wind, whole-number tick | DONE | - | Measured, build 32 |
| Denser maps shrink the swap jump | SUPERSEDED | - | Once per step chosen (section 18) |
| Shell observation: hazed pre-rendered globe on menus | DONE | - | Built build 32 |
| Gate lens: live vector shapes through the gateway ring | MISSING | - | Not in TODO or work order |
| Descent sequence: gateway seals, camera turns around ship | MISSING | - | Not in TODO or work order |
| Entry screen shake and smoke | MISSING | - | Optional; not in TODO |
| All-vector simulation kept as fallback | SUPERSEDED | - | Grid-on-server route built (section 20) |
| Planet size 1,000 miles across | DONE | - | Decision 2026-12-05 |
| Rad map sent once per weather step | DONE | - | Built build 38 (section 20) |
| Server runs weather before the first player joins | DONE | - | Built build 38 (section 20) |
| Weather at game clock, 1 sky second per 23 game seconds | DONE | - | Built build 33 |
| Black fronts: no radiation clearly leads | DONE | - | Built build 33 |
| Danger margin at every radiation boundary | DONE | - | Edge rule 2.5 km, built build 38 |
| Danger type: damage, fuel drain, scrambled instruments | NEEDS INFO | - | Open (section 19) |
| Danger grows toward the middle, or one fixed level | NEEDS INFO | - | Open (section 19) |
| Front and edge danger meter, damage above 1.0 | DONE | - | Built build 38 |
| Danger shown at descent target and along path | DONE | - | Built build 38 |
| Battle arena takes landing-site radiation and danger? | NEEDS INFO | - | Owner question (section 20) |
| Meter acts on ships in durable mode | PLANNED | TODO 10, Weather affects ships in durable mode | Blocked by arena question |
| Audit: Storm Lab sky and planet model consistent | DONE | - | Section 2 measurements |

## WEATHER_IN_THE_MMO_PLAN_2026-12-03.md

| Item | Status | Where in TODO/work order | Note |
| :--- | :--- | :--- | :--- |
| Deterministic sky: four gases, 12 parcels, seeded wind | SUPERSEDED | - | Band model replaces blob sky (planetary plan section 11) |
| Sky stepped by each combat worker from the seed | SUPERSEDED | - | Server runs weather; work order 11 weather service |
| Coordinator checks both workers report same sky hash | SUPERSEDED | - | Work order 11: weather service publishes maps |
| Sky keyframe in snapshot every few seconds | SUPERSEDED | - | Rad map per weather step (planetary plan section 20) |
| Weather drawn on the surface map | DONE | - | Orbital Command and Band Lab draw the planet |
| Durable MMO refuses weather (UNSUPPORTED_WEATHER) | PLANNED | TODO 10, Weather affects ships in durable mode | Owner decision first (work order 11) |
| Crystal rain at seams, once per time window | MISSING | - | Storm drops exist in sim only; no game link |
| Rain crystal fixed id, no duplicates after restart | PLANNED | TODO 6, Hot log unique event id | Same idea as hot-log duplicate window |
| Caps per window and per round against farming | MISSING | - | Not in TODO or work order |
| Rain crystals appear as minable crystals in durable game | MISSING | - | Not in TODO or work order |
| Effects on ships from crystal colour | PLANNED | TODO 10, Colour on ships and crystal cores | Comes last |
| Four crystal types, one per radiation | PLANNED | TODO 10, Colour on ships and crystal cores | Colour on crystal cores planned |
| Victor's crystal: neighbour seam rains the winner | SUPERSEDED | - | Replaced by "both gases drop" decision |
| Opposite seams make nothing for now | SUPERSEDED | - | Opposite seams storm too (drops decision) |
| Rare mixed crystals on opposite seams | SUPERSEDED | - | Only in the replaced Victor's rule |
| Natural and wreck crystals stay untyped | DONE | - | Owner decision; nothing to build |
| Crystals form only during high-strength events | DONE | - | Charge and break in storms.js, build 22 |
| Charge-and-break storm rule | DONE | - | Built build 22, deterministic |
| Charge threshold options (simple, sustained push, gas size) | NEEDS INFO | - | Options on the table; none chosen |
| Rarity: equal per colour, or follows the sky | NEEDS INFO | - | Open question |
| Both gases drop; all six seams storm | DONE | - | Drops decision; built in storms.js |
| Counts and thresholds tuned so economy does not flood | MISSING | - | Owner wants handles; tuning not in TODO |
| Sky stirred so storms keep happening | DONE | - | Stir handles, build 22 |
| Storm Lab with 36 handles and settings paste | DONE | - | Built build 22 |
| Tick cost of sky step and seam check under 1 ms | DONE | - | Measured about 0.1 ms per step |
| Acceptance test: two workers, identical sky hash | SUPERSEDED | - | Server weather replaces worker sky |
| Restart mid-rain makes no duplicate crystals (test) | PLANNED | TODO 6, Crash tests with owner | Live test with owner |
| Absorbed pockets drop crystals | SHELVED | - | Shelved by owner, 2026-12-03 |
| Pocket consumption rule before absorption | SHELVED | - | Part of the shelved pocket idea |
| Planetary rotation handles (rotation, differential, bands) | DONE | - | Built build 24; off by default |
| Weather turns with the planet, storms carried round | DONE | - | Built build 24 |
| Coriolis from planetary rotation | DONE | - | Built build 25 |
| Globe view in the lab turns with the planet | DONE | - | Built with rotation |
| Ten named pair-events (The Forge, Squall, and others) | NEEDS INFO | - | Conditions waited on a v12 spec never received |
| Natural crystal formation at seams, authority only | MISSING | - | Game bible R13 16.6; not in TODO or work order |

## FLEET_DOCTRINE_V0_2026-11-30.md

| Item | Status | Where in TODO/work order | Note |
| :--- | :--- | :--- | :--- |
| Five size tiers, each about 5 times the area | DONE | - | Existing size scale; ratio is data |
| Naval names as data on size anchors | DONE | - | navy field in core-fleet pack (section 12) |
| Tier roles: strike craft, frigate, cruiser, battleship, titan | PLANNED | TODO 10, Fractal fleets (leader, captains, pilots) | Fractal fleet rule |
| Hive between Medium and Large: keep or make Large | NEEDS INFO | - | Review step, section 13 |
| Huge hull Bastion and Titan hull Leviathan | DONE | - | Added in core-fleet pack (section 12) |
| Part size and hull size independent (area x5 per step) | DONE | - | Existing size rule |
| Part larger than its hull tier does not fit | MISSING | - | Not in TODO or work order |
| Ship job roles and counters (rock-paper-scissors) | PLANNED | TODO 9, One fleet doctrine piece | Doctrine is the piece to decide |
| Archetype signature parts (skirmisher, bomber, spinal, miner) | PLANNED | TODO 9, One fleet doctrine piece | Design draft |
| Weapon roles as data (damage, rate, range, arc, intercept) | DONE | - | core-types2-roles pack (section 12) |
| Point-defence intercept stat | DONE | - | In roles pack |
| 17 example ships on hull outlines (mockups) | DONE | - | tools/fleet-mockups.cjs |
| Titan damage scale: small craft need a scaling counter | MISSING | - | Balance concern; not in TODO |
| Hand-tuned example ships replace auto-placed mockups | MISSING | - | Section 13 item 8; not in TODO |
| Destroyed ship crystallizes in place (existing rule) | DONE | - | Existing rule |
| Capture (boarding) of disabled ships | PLANNED | TODO 10, Boarding on its own sub-bus | Boarding planned |
| Board only when shield down and power low (disabled) | MISSING | - | Disabled-state rule not in TODO or work order |
| Docking collar holds against target for boarding time | PLANNED | Work order 13, Multi-ship boarding (docked ships) | Contact duration not itemised |
| Boarders move through target interior grid via hatches | PLANNED | Work order 9, boarding world | Interior fight design |
| Defender interior turrets, security system | MISSING | - | Not in TODO or work order |
| Blast doors and bulkheads hold boarders | PLANNED | Work order 9a, blast doors and airlocks | Closed doors absorb damage |
| Command station held for set time transfers ownership | MISSING | - | Outcome rule not in TODO |
| Attacker pays crew and collar damage on loss | MISSING | - | Not in TODO or work order |
| Defender scuttles ship by core overload | MISSING | - | Not in TODO or work order |
| Captured ship keeps parts, damaged by the fight | MISSING | - | Not in TODO or work order |
| Destroyed ship drops its cargo | PLANNED | Work order 13, Money and items | Uses item history tracking |
| Capture as journaled, idempotent economic effect | PLANNED | TODO 6, Hot log; work order 5 | Value path |
| Crew death in boarding; dead crew stay dead | PLANNED | Work order 13, Crew | Respawn chamber option |
| Crew pay for boarding | NEEDS INFO | - | Open question (section 5) |
| Captured ship flown straight away, or locked out | NEEDS INFO | - | Suggested short lockout; undecided |
| Recapture window for the other side | NEEDS INFO | - | Open question |
| Colour wheel and drain order in 04-fields prototype | DONE | - | Verified by headless tests |
| Wheel: opposite pairs neutral | SUPERSEDED | - | Planetary plan section 6 wheel numbers replace it |
| Friendly field: no loss unless shooting or manoeuvring | DONE | - | Prototype in 04-fields |
| Outside drain formula with protection and clip | DONE | - | Prototype in 04-fields |
| Same-colour fields merge; seam by battery weight | DONE | - | Prototype in 04-fields |
| Field damage on ships other than capitals | MISSING | - | Not in TODO or work order |
| Cone projections for fields | MISSING | - | Not in TODO or work order |
| Weather as the drift driver for fields | MISSING | - | Not in TODO or work order |
| Ships carry a colour (uniform matched setting now) | PLANNED | TODO 10, Colour on ships and crystal cores | Circular game uniform now |
| Radiation boat moves: project, capture, release, drag | PLANNED | TODO 9, One fleet doctrine piece | Proposed, each a part |
| Radiation boat moves: stabilize and detonate | PLANNED | TODO 9, One fleet doctrine piece | Detonate doubles as scuttle |
| Reactions: wheel win shrinks the beaten field | PLANNED | TODO 9, One fleet doctrine piece | Test in 04-fields first |
| Reactions: opposite pair cancels into neutral zone | PLANNED | TODO 9, One fleet doctrine piece | Test in 04-fields first |
| Cascade pulse must be a swing, not a spiral | NEEDS INFO | - | Gate on playtest |
| Keel core slot holds crystals (type and rank as data) | PLANNED | TODO 10, Colour on ships and crystal cores | Core design |
| Core colour as a position on the wheel (mixed cores) | PLANNED | TODO 10, Colour on ships and crystal cores | Mixed crystals open-ended |
| Core sets attunement, drain, field, storage, volatility | PLANNED | TODO 10, Radiation effects depend on cores | Specialist vs generalist |
| Core rank uses the existing rarity scale | PLANNED | TODO 10, Colour on ships and crystal cores | Rank as data |
| Swap cores between sorties (installed in orbit) | NEEDS INFO | - | Suggested yes; undecided |
| Core crystallizes with ship so it can be mined | NEEDS INFO | - | Suggested yes; undecided |
| Existing adjacency rules as data (capacitor, armour, cooling) | DONE | - | Existing rules; new rules as packs |
| Facing and arc; solid block narrows gun arc | DONE | - | Existing rule |
| Failure modes when destroyed (chain, cook-off, stall) | MISSING | - | Not in TODO or work order |
| Interior needs: crew stations, hatches, conduits, conveyors | PLANNED | TODO 10, Boarding, droids, conveyors and pipes | Interior design |
| Colour affinity tags on parts | MISSING | - | Not in TODO or work order |
| Damage location relative to ship front (existing rule) | DONE | - | Existing private-interior rule |
| Interior scanner cone with depth, rank scaled | PLANNED | Work order 9a, scanner service | Scan depth formula |
| Bulkheads and closed doors cut the scanner cone | PLANNED | Work order 9a, scanner service | Cut amounts as data |
| Per-viewer revealed cells sent only to scanning seat | PLANNED | Work order 9a, who sees inside a ship | Privacy rule |
| Survey and tomograph scanner depths as data | DONE | - | Roles pack placeholders (section 9) |
| Target warning and line of sight from outside | NEEDS INFO | - | Open question (section 9) |
| Atmosphere, space and dual ratings on hulls and engines | MISSING | - | Not in TODO or work order; section 13 item 6 |
| Dropship rated for both atmosphere and space | MISSING | - | Depends on rating tags |
| Surface phase blocked if critical part lacks atmo rating | MISSING | - | Depends on rating tags |
| Whether huge hulls may land; weather on a forced-down ship | NEEDS INFO | - | Open question (section 10) |
| Stateless GPU particles from spawn time and seed | MISSING | - | Not in TODO; section 13 item 7 |
| Shaders for fields, seams and weather from snapshot | PLANNED | TODO 10, WebGL weather path | Same path |
| Small CPU buffers for beams and shield ripples | MISSING | - | Not in TODO or work order |
| Canvas fallback for browsers without GPU path | PLANNED | TODO 10, Low-graphics toggle | Close to low-graphics toggle |
| Engine flame colour and style read from component data | MISSING | - | Not in TODO or work order |
| Measure GPU vs CPU effect cost in a busy fight | MISSING | - | Not in TODO or work order |
| Review doctrine; settle tier names and boarding rules | PLANNED | TODO 9, One fleet doctrine piece | Review step 1 |
| Colour on cores and ships in the circular game | PLANNED | TODO 10, Colour on ships and crystal cores | Before radiation moves |
| Crew inside view and movement (captain, multicrew) | SHELVED | TODO 10, Interior view in battle (build 67) | Walking in battle still planned |
| Fractal fleet rule: leader, captains, pilots | PLANNED | TODO 10, Fractal fleets | Tier structure |

## MULTIPLANE_COMBAT_2026-12-10.md

| Item | Status | Where in TODO/work order | Note |
| :--- | :--- | :--- | :--- |
| Discrete flat 2D planes, no precise altitude or 3D aim | PLANNED | TODO 10, Expandable 2.5D combat planes | Design only |
| Initial planes: Air, Air/Ground Transition, Ground | PLANNED | TODO 10, Expandable 2.5D combat planes | Test scope is three planes |
| Future planes: high orbit, subsurface, underground | PLANNED | Work order 12 (subsurface added by configuration) | Only subsurface named in work order |
| Fourth plane added by configuration only, old IDs unchanged | PLANNED | TODO 10, Expandable 2.5D combat planes | Acceptance test |
| Asymmetric interaction permissions per plane | PLANNED | Work order 12, Targeting by plane rules | Detection, fire, movement separate |
| Huge ground ships extend into transition, visible from above | PLANNED | Work order 13, Transition plane | Titan size still to decide |
| Dive bombers enter transition during attack runs | PLANNED | Work order 13, Transition plane | Lose energy faster |
| Specialized ships may break default rules | PLANNED | TODO 10, Expandable 2.5D combat planes | Example only |
| Size tier holds about four ships of next lower tier | NEEDS INFO | - | Capacity, not a set 4x scale; dimensions open |
| Maximum zoom-out per ship type, changed by parts | MISSING | - | Not in TODO or work order |
| Only large ships zoom far; tiny fighters become icons | MISSING | - | Screen LOD not in TODO |
| Screen-space LOD with hysteresis and decluttering | MISSING | - | Not in TODO or work order |
| Camera-relative rendering if precision needs it | MISSING | - | Not in TODO or work order |
| Onboard infantry combat | PLANNED | TODO 10, Walking during battle; boarding | Preserve interior design |
| Engine switch: Bevy, Godot, Unity, PixiJS, wgpu | SUPERSEDED | Work order 13, Engine: no switch now | Benchmark existing renderer first |
| Stable plane IDs, explicit directed transition graph | PLANNED | TODO 10, Expandable 2.5D planes | Never infer adjacency from ID |
| Ship has one owner and current plane; occupancy spans planes | PLANNED | TODO 10, Expandable 2.5D planes | Data model |
| Separate movement, detection, target, collision, docking grants | PLANNED | TODO 10, Expandable 2.5D planes | Resolved and cached on change |
| New planes default deny existing capabilities | PLANNED | TODO 10, Expandable 2.5D planes | Data model |
| No fixed plane arrays; configurable limits | PLANNED | TODO 10, Expandable 2.5D planes | Data model |
| Transition duration, vulnerability, cooldown, energy cost | NEEDS INFO | - | Open decisions |
| Transition permanent or energy-limited | NEEDS INFO | - | Dive bombers energy-limited per work order 13 |
| Transition timing and projectile interception | NEEDS INFO | - | Open decisions |
| Multi-plane proxies; damage once per attack and target | PLANNED | TODO 10, Expandable 2.5D planes | Data model |
| Projectile source and target plane policy explicit | NEEDS INFO | - | Plane-aware projectiles need owner approval (rule 10) |
| Plane-aware collision needs owner approval | NEEDS INFO | Work order 13, Collision on hold | Owner approval required |
| Transition event at effective tick and sequence | PLANNED | TODO 10, Expandable 2.5D planes | Resolved at tick boundary |
| No worker ownership transfer on plane change alone | PLANNED | TODO 10, Expandable 2.5D planes | Design rule |
| Plane registry and capability service | PLANNED | TODO 10, Expandable 2.5D planes | Proposed; owner approval |
| Garage sets initial capabilities; event-driven after damage | PLANNED | Work order 4, Garage | Damage-change path not itemised |
| Visibility pods evaluate sensor permissions; gateways filter | PLANNED | TODO 5, Visibility services (M7) | Server-side hiding |
| Camera bounds, sensor range and weapon range kept separate | PLANNED | TODO 5, Server-side hiding | Hidden entities never sent |
| Leash radius tied to max zoom (decision 26) | NEEDS INFO | Work order 11, Leash on by default | Do part upgrades change leash? |
| Plane state survives snapshots, deltas, handoffs, restore | PLANNED | TODO 2, Recovery stream; TODO 3 hand-off | Plane IDs and transition state |
| Existing saves need a migration plan, not a silent reset | MISSING | - | Not in TODO or work order |
| Keep 75 ms main tick and existing recovery paths | PLANNED | TODO 0, Confirm 75 ms tick | Owner confirms tick |
| Interior: independent ship-local worlds | PLANNED | Work order 9a, Interior and boarding | Owner answers |
| Four interior sub-steps per main tick, as a setting | PLANNED | Work order 9a, Sub-steps default 4 | Setting only |
| Event-only report-back with optional heartbeat | PLANNED | Work order 9a, Report-back is event-only | Heartbeat setting |
| Interior damage to exterior by keyed changes, no duplicates | PLANNED | Work order 9a, keyed input per tick | Interior results |
| Soldiers not transformed every tick on ship move | PLANNED | Work order 9a, interior world | Design rule |
| Interior service not migrated with parent shard | NEEDS INFO | - | Reconcile with boarding shard lock |
| Capture and loot follow the JetStream hot log | PLANNED | TODO 6, JetStream hot log | Value path |
| Seamless planet-to-infantry zoom | DROPPED | - | Design draft says not required |
| Prototype: three planes, fighter, tank, dive bomber, fortress | PLANNED | TODO 10, Expandable 2.5D planes | Proposed scope |
| Acceptance tests: asymmetric rules, hit once, no false collisions | PLANNED | TODO 10, Expandable 2.5D planes | Owner runs tests |
| Baseline comparison: tick p50/p95/p99, CPU, NATS bytes | PLANNED | TODO 8, Re-measure at 8, 16, 32+ pilots | Owner runs benchmarks |
| Ships above a set size always visible from other planes | PLANNED | Work order 13, Transition plane | Titan size to decide |
| Component conflict precedence | NEEDS INFO | - | Open decisions |
| Exact ship dimensions and capacity geometry | NEEDS INFO | - | Open decisions |
| Zoom bounds per plane and default zoom | NEEDS INFO | Work order 12, Open | Default zoom per plane open |

## MASSDRIFT_BIBLE_COMPARISON_2026-12-09.md

| Item | Status | Where in TODO/work order | Note |
| :--- | :--- | :--- | :--- |
| Tick: 400 ms (MassDrift) vs 75 ms (ours), justify in brief | PLANNED | TODO 0, Confirm 75 ms tick; TODO 2, hand-off brief | Keep tick as a setting |
| Shards by mod 72 rule | DROPPED | - | Roadmap: do not adopt mod 72 |
| Small shards of 5 to 10 pilots | SUPERSEDED | Work order 13, Shard size: copy MassDrift for now | Owner answer: dozens of shards |
| Gravity placement rule | DROPPED | - | Drift; roadmap says drop it |
| Balance placement rule (our gap-fill) | PLANNED | TODO 2, Coordinator places shards | Stated as our gap-fill |
| Account service with 2FA and hosting | DROPPED | - | Not game architecture (verdict) |
| Persistence mechanism for worker state | NEEDS INFO | TODO 6, Hot log | Bible silent; reference silent |
| Gateway assignment and count | NEEDS INFO | TODO 5, Several gateway copies | Still open in both sources |
| Conductor ack timeout, reassign, live move, double failure | NEEDS INFO | TODO 2, Hand-off brief | Double failure and conductor death open |
| Double failure and conductor death handling | MISSING | - | Not in TODO or work order |
| Live shard move uses the takeover path | PLANNED | TODO 2, Hand-off brief | Our gap-fill; keep simple version |
| Shards return after a set move-back delay | PLANNED | TODO 2, Settings for move-back delay | Bible 150 ticks or 60 s assumes 400 ms |
| Coordinator tracks pod liveness | DROPPED | - | Liveness stays with conductor ack timeout |
| Conductor as singleton metronome, one job | PLANNED | TODO 4, Conductor back to one job | About nine jobs today |
| Recovery stream per shard topic | DROPPED | - | Bible rejected; keep per worker |
| Recovery stream: last 8 slices per worker | PLANNED | TODO 2, Recovery stream | Replaces recorder |
| Recovery stream kept in memory, lost on NATS restart | NEEDS INFO | - | Bible only, unverified |
| Intents store in Valkey, with entity registries | SUPERSEDED | TODO 2, Inputs store (JetStream key-value) | Our tool choice instead of Valkey |
| Validated inputs sent only to owning worker | PLANNED | TODO 4, Validators feed workers | Subject name unverified |
| Input in tick N processed in tick N+1 | NEEDS INFO | TODO 2, Hand-off brief (input mapping) | Bible only, unverified |
| Visibility bitmaps built N+1 used in N+2 | NEEDS INFO | TODO 5, Visibility services | Bible only, unverified |
| Visibility BVH and collision sweep-and-prune | NEEDS INFO | TODO 5, Collision if owner approves | Promised, not shown |
| Collision pods sweep pairs; impulses in phase 2 | PLANNED | TODO 5, Collision services if approved | Decide at step 7 |
| Packed wire format, 12 to 16 bytes per ship | PLANNED | TODO 5, Packed frames later | Target only after measuring |
| Wire bit layout and precision ladder | NEEDS INFO | - | Bible only, unverified |
| Godot 4.7 C# client and interpolation of 440 to 453 ms | NEEDS INFO | - | Bible only; our client is web |
| Client prediction of own ship | NEEDS INFO | - | Unstated in both sources |
| Scale proof at 12,000 simulated players | MISSING | - | TODO 8 has 8, 16, 32+ pilots only |
| 8,825 test on ARM cluster | NEEDS INFO | - | Bible only, unverified |
| Zero time dilation at 8,000 (vs 900 ms clip) | DROPPED | - | Transcripts win; claim rejected |
| Slice swap: measure bytes and parse time | PLANNED | TODO 3, Measure slice bytes and parse time | Step 5 |
| Recorder replaced by recovery stream | PLANNED | TODO 2, Recovery stream replaces recorder | Recorder removed later (TODO 8) |
| Ledger with Postgres and periodic flush | NEEDS INFO | TODO 6, Money and items | Pending owner sign-off |
| Hot-log ledger design for money and items | PLANNED | TODO 0, Approve hot-log design; TODO 6 | Owner approval needed |
| Warm spares, off by default | PLANNED | TODO 7, Warm spares off by default | Step 8 |
| Gateways: a few hundred players each, several copies | PLANNED | TODO 5, Several gateway copies | Step 7 |
| Step zero: need 16,000 in one fight? | NEEDS INFO | - | Zones and area-of-interest question |
| Seven-phase build order from the bible | DROPPED | - | Does not match our milestone order |
| Low tick of 2 to 10 Hz | SUPERSEDED | Work order 13, Tick stays at 75 ms | Owner answer |
| NATS core plus JetStream | PLANNED | TODO 2, Turn on JetStream in NATS | Not yet on |
| Valkey off the hot path | SUPERSEDED | TODO 2, Inputs store (JetStream key-value) | Replaced by JetStream key-value |
| UDP or QUIC transport | NEEDS INFO | - | May not suit a browser client; check |
| Rust, Go or C++ servers | DROPPED | - | Do not rewrite |
| Kubernetes with pinned cores | NEEDS INFO | - | Bible advice; not in our plan |
| Postgres with periodic flush as ledger candidate | NEEDS INFO | TODO 6, Money and items | Candidate, not decision |
| Per-tick and per-gateway observability | PLANNED | TODO 1, Short load table; work order intro | Every service reports load |
| Workers never touch a database inside the tick | PLANNED | TODO 6, Hot log; work order 5 | Value goes to the ledger |
| Zones (rejected by MassDrift) | DROPPED | - | Ignore |
| Gateway area-of-interest culling first | NEEDS INFO | - | Drift until measured |
| Scale proof: 16-pilot virtual run, step 1 | PLANNED | TODO 8, Re-measure at 8, 16, 32+ pilots | Step 1 |
| Bible-only unverified claims to add to the reference | NEEDS INFO | - | List in roadmap section 4 |
