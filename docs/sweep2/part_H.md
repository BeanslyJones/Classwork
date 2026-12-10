# Sweep 2, part H: game concepts not in the rundown

Checked against docs/GAME_DESIGN_RUNDOWN.md (2026-12-10) and docs/WORK_ORDER_TARGET_ARCHITECTURE.md sections 13e to 13h (2026-12-10). Those win over everything.

Source abbreviations (all under `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/`):
- GB = `prior/Game-bible.md` (owner rulings dated 2026-11-25 unless stated)
- FFR = `prior/Future-feature-registry.md`
- TGT = `Target.md`

"RD" = rundown section. "WO" = work order section.

## 1. prior/Game-bible.md

| Item | Status | Source file and section | Note |
| :--- | :--- | :--- | :--- |
| Circular Drop: a team-configurable, closed-lobby first mission (vertical slice). The real game is one continuous shared planet with live drop-ins | MISSING | GB, opening paragraph; "First mission · Circular Drop" | RD has one open planet with drop-ins (RD 3, 10) but no Circular Drop mission or closed-lobby mode. |
| Persistence by location: a drop at a new location finds new crystals; returning restores what was left there, including wreck crystals | MISSING | GB, "World persistence" (owner, 25 Nov) | RD says nothing on per-location state. Crystals are only said to be gathered on the ground (RD 3). |
| Standalone or test modes keep their assets isolated. Only successful upper-atmosphere extraction moves ships and materials to orbit | MISSING | GB, "World persistence" and opening paragraph | RD 1 has "climb back to orbit with cargo", so extraction to orbit is in the rundown. The isolation rule is not. |
| Extraction moves ships and materials to orbit | IN RUNDOWN | GB, opening paragraph; "Persistent sortie" | RD 1 step 4 "Climb back to orbit with cargo". |
| Service outage: if Contracts or Inventory is offline, surface combat carries on and affected extraction payouts wait for recovery | MISSING | GB, "World persistence" | RD 11 has recovery and the hot log, but no rule for holding payouts during an outage. |
| Retry safety: the same extraction ID retried after a lost reply pays out exactly once; the extraction manifest is recorded durably before it is acknowledged | IN RUNDOWN | GB, "World persistence" (implementation test) | RD 11: after a crash, value services check the hot log so nothing applies twice. The durable-manifest detail is implementation. |
| A lookup failure never triggers the default contract. A pending lookup is not evidence of an entitlement | MISSING | GB, "Salvage ownership at extraction" | RD has no default contract. |
| A live ship cannot be deployed twice, and a standalone asset cannot enter orbital inventory | MISSING | GB, "World persistence" (acceptance test) | RD 9 has unique IDs and "duplicates rejected" for money and items. The ship and standalone rules are not in RD. |
| Ruling 1: after the dropship leaves, the player may abandon remaining ships and return to orbit. Another player may pick them up before abandonment | MISSING | GB, "November 25 owner rulings", item 1 | RD has nothing on leftover ships or abandonment. |
| Ruling 1: abandoning self-destructs the remaining ships and ends pickup eligibility. A player may self-destruct their own ships at any time | MISSING | GB, ruling 1 | As above. |
| Ruling 1: once a player leaves the surface, they cannot return to that sortie | MISSING | GB, ruling 1 | RD 1 says "climb back", with no rule about returning. |
| Ruling 1: market access (buy and sell) opens at dropship departure | MISSING | GB, ruling 1; "Dropship departure and trading" | RD 9 says buying and selling happen at orbital stations and not mid-battle. The departure timing is not in RD. |
| An unpowered surface ship crashes into the planet and crystallises. This is an energy-depletion outcome | IN RUNDOWN | GB, ruling 2 | RD 3: "Out of energy a ship crashes and turns to crystal". WO 13g confirms energy and the crash. |
| An unattended, powered ship slows to cruise and drifts | MISSING | GB, ruling 2; "Fleet and combat" (reconciled 25 Nov) | RD has no drift rule. |
| Ruling 7: on disconnect, the ship flies to the edge of its sphere and turns around. AI takeover, a circling module and a one-per-fleet AI limit are proposals. Any AI help runs server-side. Autonomous shooting is parked | MISSING | GB, ruling 7 | RD 8 has the tether turning a ship at the edge, but nothing about disconnects or AI takeover. RD 10 covers AI stand-in players, which is a different thing. |
| Ruling 3: initial mining yields minerals, not crystals. A weapon-style mining cone drains crystal health most at its centre | CONFLICT | GB, ruling 3 | RD 3 says crystals are the planet's resource (four types, one per radiation) gathered on the ground. RD has no mining cone or mineral yield. RD (10 Dec) is newer than GB (25 Nov), so RD wins. |
| Ruling 3: a depleted crystal despawns | MISSING | GB, ruling 3 | RD 3 has no despawn rule. |
| Ruling 3, salvage (GB 41, 51): recoverable components return 50% of their material value. The denominator is the component's own material value. Preserved as the wreck-material rule | MISSING | GB, ruling 3; "Salvage ownership at extraction"; "First mission" | RD 9 says only "wreckage with a chance of loot". RD 12 item 28 leaves wreck contents open. |
| Ruling 3: wrecks crystallise on impact | IN RUNDOWN | GB, ruling 3 | RD 3: "Everything without energy crystallises ... including every wreck". WO 13e and 13g agree. |
| Ruling 4: the earlier universal salvage rule is superseded. Circular Drop features Rooks, every ship or at least every other ship. Wreck claims are immediate and independent of faction for capable ships, including under fire | MISSING | GB, ruling 4; "First mission" | RD 4 and 13g call a Rook a Fighter that can mine, but RD does not make Rooks the salvage ships or say when a wreck can be claimed. |
| Ruling 4 (detail): a salvage-capable ship may salvage any wreck at once, including under fire. One ship can fight and salvage in the same mission | MISSING | GB, "First mission" | Same gap as the row above. |
| Ruling 5: Radiant Warfront is an earlier name for Amann Assault. Directional Front is a separate game | MISSING | GB, ruling 5 | Naming history only. Low priority. |
| Ruling 5: current control is one ship at a time. Multi-ship selection is kept as an option for later, server-side | MISSING | GB, ruling 5 | RD 1 covers one ship at a time (the juggle). The later multi-ship option is not in RD. |
| Ruling 5: requiring a command module is a proposal | MISSING | GB, ruling 5 | Not in RD. |
| Ruling 6: ships and parts vary in size; larger ships carry larger parts; each hull has its own outline; ships must physically fit their hangars. Small craft in small hangars in larger hulls; medium craft in medium bays in large hulls | MISSING | GB, ruling 6 | RD 4 has size classes that carry smaller ships, and tile-grid parts. Hull outlines and physical hangar fit are not in RD. |
| Ruling 6: size classes can nest (larger carries smaller). The part tiers, multi-launch behaviour and the 10x7 bay are unconfirmed | IN RUNDOWN | GB, ruling 6; "Fleet-builder evidence" | RD 4 (each class carries smaller ships; fractal fleets) and RD 12 items 10 and 14 (carrying capacity, tile size on big hulls) are open. |
| On-planet fleet-building: each player starts with one miner, mines minerals on the surface and spends them there to build ships during the match, using a shipbuilding carrier | CONFLICT | GB, "On-planet fleet-building mode" (owner, 25 Nov) | RD 4 says ships are designed in the orbital garage and frozen at launch. RD 3 says crystals, not minerals. RD (10 Dec) is newer and does not have on-planet building. |
| The miner must dock inside the carrier to unload. Only delivered minerals can be used to build. Each player has their own carrier, including in team play | MISSING | GB, "On-planet fleet-building mode" | Part of the on-planet mode above. RD has the Hive carrier type (RD 4) but no docking or build-from-mineral rule. |
| Win conditions: destroying the enemy carrier wins a 1v1 at once, even if enemy ships survive. In 2v2 both enemy carriers must be destroyed. After the first loss, the owner may keep piloting; the second loss ends it | MISSING | GB, "On-planet fleet-building mode" | RD has no win or loss conditions for battles at all. |
| After the player's dropship departs, they can buy, sell and build in orbit while others keep playing on the surface | IN RUNDOWN | GB, "Circular Drop owner decision" | RD 9 (buy and sell at stations) and RD 4 (garage in orbit). RD does not say this is allowed while others are still fighting. |
| The next Circular Drop launches all participants together, only when everyone is ready. Departure alone does not mean ready | MISSING | GB, "Circular Drop owner decision" | Not in RD. |
| Only cargo actually extracted on the departing dropship settles through Contracts. Ships left on the surface stay in the match and run down their energy | MISSING | GB, "Dropship departure and trading" | RD 3 has the energy crash. RD 2 has the contract payout, but not which cargo settles. |
| Server-side contract terms decide who may receive extracted material | IN RUNDOWN | GB, "Dropship departure and trading" | RD 2 and WO 13f: payment terms and contract terms set the payout. |
| Salvage submitted on the extraction manifest goes to Contracts first. Applicable salvage terms decide recipients and amounts. With no applicable salvage contract, a default contract gives all recovered material to the extracting player. The original salvager may differ from the extractor | MISSING | GB, "Salvage ownership at extraction" | RD 13f has a "salvage rights" modifier (the contractor keeps salvage in the zone). The default award to the extractor is not in RD. |
| Circular Drop insertion: fleets arrive at once. Touchdown makes dropships vulnerable. Ships unload into the same battle. A dropship destroyed during unloading loses the ships still aboard. Ships already released stay in the fight | MISSING | GB, "First mission · Circular Drop" | RD 3 describes descent and landing but has no vulnerability on touchdown or loss of unreleased ships. |
| Deployment settings: "unrestricted sequential" (no set interval) and "timed" (first ship at once, then one every 60 s). The default is not chosen | MISSING | GB, "First mission · Circular Drop" | Not in RD. |
| Simultaneous insertion describes fleet arrival only. It does not give every carried ship an immediate launch | MISSING | GB, "First mission · Circular Drop" | Not in RD. |
| Players can extract individually. A dropship may leave surface ships behind | IN RUNDOWN | GB, "First mission · Circular Drop"; ruling 1 | RD 1 "climb back" is per player. The "leave surface ships" part is MISSING (see the abandonment rows). |
| A new dual-purpose combat and salvage ship is required. Loadout, capacity and balance are open | MISSING | GB, "First mission · Circular Drop" | Not in RD. |
| Extraction records: who extracted, what was left aboard, which ships were lost, which wreck claims were met. Concurrent claims and retried settlement must conserve the same material. Rounding and contention rules are undefined | MISSING | GB, "First mission · Circular Drop" | RD 12 item 28 is open on wreck ownership and salvage rights. |
| Persistent sortie: prepare ships, pick or create a mission, scan the rotating planet from orbit, commit to a destination, then a continuous descent to that same live region | IN RUNDOWN | GB, "Persistent sortie" | RD 1 steps 1 and 2; RD 3 landing ring and planet turning. Continuous flight is in review, per GB. |
| On the surface the pilot picks combat, collection, salvage or extraction while damage, energy and radiation build up. The station settles materials and supports repair and refit | IN RUNDOWN | GB, "Persistent sortie" | RD 1 steps 3 to 5. |
| A player may leave a valuable wreck to save a damaged ship | MISSING | GB, "Persistent sortie" | Not in RD. |
| The owner rejected the simplified normal-descent presentation. A separate visual review is needed with owner art | MISSING | GB, "Persistent sortie" | Process decision, not a rule. RD 3 has the descent but not this review. |
| Roster names: THE JACK, GRAYZER, NEEDLE, ANVIL, MANTA, BULWARK, HARPOON, HIVE, QUIVER | MISSING | GB, "Fleet and combat" | Only HIVE is in RD (a carrier type, RD glossary and 4). The rest need a catalogue check, per GB. |
| Friendly fire defaults off and can be enabled separately | CONFLICT | GB, "Fleet and combat" | RD 5 and WO 13e: friendly fire is a toggle; "the real game will have it on"; set per weapon. RD (10 Dec) is newer, so RD wins. |
| IFF targeting and damage eligibility are separate rules | MISSING | GB, "Fleet and combat" | RD glossary: IFF stops guns locking onto friends. The split into two rules is not in RD. |
| Optional AI defaults off, including for empty crew stations | MISSING | GB, "Fleet and combat" | RD 6 and WO 13e: an empty station does not work unless crew, AI or a backup fills it. The default-off setting is not in RD. |
| Human crew need physical support, stations and life support, bought with build resources | MISSING | GB, "Fleet and combat" | RD 6 says crew need life support. Buying it with build resources is not in RD. |
| Carrier passengers may be vulnerable during transport | MISSING | GB, "Fleet and combat" | Not in RD. |
| Formation command is voluntary within a mission. Pilots can accept contracts for results without handing over control | MISSING | GB, "Fleet and combat" | Not in RD. |
| Mission command, ship ownership, assigned stations and simulation authority are four separate things | MISSING | GB, "Fleet and combat" | RD 6 has a per-ship crew policy only. |
| Independent mercenaries may take concurrent work under the disclosure and conflict-approval terms (decision of 24 Nov) | MISSING | GB, "Fleet and combat" | Not in RD. |
| A reconnecting player may reclaim their existing ghost | MISSING | GB, "Fleet and combat" | Not in RD. |
| Joining a launched crew remotely as a new member is excluded. New arrivals use actual travel | CONFLICT | GB, "Fleet and combat" | RD 10: "players join and leave at any time; no fixed seats". RD (10 Dec) is newer, so RD wins. The travel rule for new arrivals is not in RD. |
| Durable command rank, reputation, payouts and journalism are later work | IN RUNDOWN | GB, "Fleet and combat" | RD 9 (REP) and RD 13h (command rank and quotas, defined in MASTER_GAME_BIBLE_R13.md). |
| Radiation wheel: Cinder, Bloom, Brine, Halo | IN RUNDOWN | GB, "World and presentation" | RD glossary (radiation types) and RD 3. |
| Layers: upper air, planetary battlefield and a radiation-submerged layer, with airborne support, anti-air and future cross-layer weapons | CONFLICT | GB, "World and presentation" | RD 2.5D planes are Air, Transition and Ground (RD 3). RD has no radiation-submerged layer. Anti-air and cross-layer weapons are not in RD. RD (10 Dec) is newer. |
| Anti-air and airborne support as a combat role | MISSING | GB, "World and presentation" | RD 3 has air ships in Air and Transition, and 13h has air ships taking the biggest Transition penalty. Anti-air is not in RD. |
| Keep combat altitude separate from weather sampling and camera zoom | MISSING | GB, "World and presentation" | RD 3 and 8 cover weather and zoom separately, but do not say this. Low priority. |
| Surface multiplayer and GPU rendering stay central. Keep the established GPU combat presentation and existing controls | MISSING | GB, "World and presentation" and "Reconciled 25 November" | RD has no rendering or presentation direction. |

## Counts for prior/Game-bible.md

IN RUNDOWN: 12. CONFLICT: 6. MISSING: 33. SUPERSEDED: 0.

(Skipped as not game design: "Source boundaries", and the acceptance-test tables and proposed checks, which are evidence, not owner rules.)

---

## 2. prior/Future-feature-registry.md

Lines 1 to 21 repeat the Game-bible text word for word. Section 1 covers them, so they are not counted again here. Line 3 adds one new item (below). The table at lines 25 to 38 holds the rest.

| Item | Status | Source file and section | Note |
| :--- | :--- | :--- | :--- |
| Opening orbital menus and settling extracted cargo are separate events | MISSING | FFR, opening paragraph | RD 9 covers buying and selling at stations, but not the split between opening menus and settling cargo. |
| Normal orbital descent: fly the configured ship from a chosen planetary destination to its surface region | IN RUNDOWN | FFR, table "Normal orbital descent" | RD 1 steps 1 and 2; RD 3 landing ring and descent. Review of art, camera and scale is a process gate, not a rule. |
| Four radiation affinities | IN RUNDOWN | FFR, table "Radiation and weather" | RD glossary and RD 3. |
| Persistent fronts | IN RUNDOWN | FFR, table "Radiation and weather" | RD glossary (Front) and RD 3 (danger margin on fronts). |
| Regional and local weather sampling, separate from ship authority | MISSING | FFR, table "Radiation and weather" | RD 3 has one weather simulation per planet, with a published rad map. It has no regional or local sampling tiers. |
| Bounded exposure, gap fallback, and the link between visual colour blending and physical mixing | MISSING | FFR, table "Radiation and weather" | Not in RD. Needs a design decision. |
| Storms, seams and crystals in the weather model | IN RUNDOWN | FFR, table "Radiation and weather" | RD 3 (storms, crystal rain along seams). |
| Fleet intelligence reflects equipment, observation, local weather and altitude | MISSING | FFR, table "Sensors, radar, scanning and fog" | RD 8 has sensor, distance and radiation effects, and storms blanking radar. Altitude is not in RD. |
| What contacts each observer may receive, with freshness and error | MISSING | FFR, table "Sensors, radar, scanning and fog" | RD 8 says the server sends only what you may see. Freshness and error are not in RD. |
| Server-side visibility filtering. A filtered display cannot replace it | IN RUNDOWN | FFR, table "Sensors, radar, scanning and fog" | RD 8: "The server sends only what you may see". |
| Relay-enabled information sharing as a follow-on to sensing | IN RUNDOWN | FFR, table "Communications and relays" | RD 8 uplinks share sensor data across a fleet. |
| Relay range, loss, delay, authority and permitted recipients | MISSING | FFR, table "Communications and relays" | Not in RD. |
| Altitude transitions, detection and cross-layer eligibility | IN RUNDOWN | FFR, table "Altitude, AA and artillery" | RD 3 (plane rules are data: which planes a ship may move to, detect, target or collide with). RD 13h: entering and leaving a plane takes time. Test timing is not in RD. |
| Anti-air | MISSING | FFR, table "Altitude, AA and artillery" | RD 3 has dive bombers and strike craft. Anti-air is not in RD. |
| Bombing | IN RUNDOWN | FFR, table "Altitude, AA and artillery" | RD 3 (dive bombers on attack runs). |
| Missiles and beams | MISSING | FFR, table "Altitude, AA and artillery" | Not in RD. RD 5 has no missile or beam weapon type. |
| Artillery | IN RUNDOWN | FFR, table "Altitude, AA and artillery" | RD 5: each artillery part defines its own landing circle. Open in detail. |
| Upper-air, surface and radiation-submerged layers in one geography | CONFLICT | FFR, table "Altitude, AA and artillery" | RD 3 has three planes (Air, Transition, Ground) and no radiation-submerged layer. RD (10 Dec) is newer. Same as the Game-bible layer row. |
| Assign mounts and stations separately, with real crew support | MISSING | FFR, table "Multicrew, turrets and AI" | RD 6 has crew stations that do nothing when empty, unless crew, AI or a backup fills them (WO 13e). Separate mount assignment is not in RD. |
| Some mounts aim independently (turrets) | MISSING | FFR, table "Multicrew, turrets and AI" | RD has no turret mount type. |
| Slow small turret hull (planned) | MISSING | FFR, table "Multicrew, turrets and AI" | Not in RD. |
| Optional helpers run on the server by default when enabled | IN RUNDOWN | FFR, table "Multicrew, turrets and AI" | RD 6 (AI modules run as an AI service, never inside the simulation) and RD 10. |
| Ghost reclaim without restoring destroyed cargo | MISSING | FFR, table "Multicrew, turrets and AI" | Ghost reclaim is also in Game-bible "Fleet and combat". Not in RD. |
| Client trust, revocation and scrutiny | MISSING | FFR, table "Multicrew, turrets and AI" | RD glossary (validator) checks ownership and legality of inputs. Trust, revocation and scrutiny are not in RD. |
| Disconnect fallback for crew stations | MISSING | FFR, table "Multicrew, turrets and AI" | RD does not cover disconnects. Game-bible ruling 7 covers ships only. |
| Fractal fleets, working hangars, modular interiors and boarding | IN RUNDOWN | FFR, table "Carrier, boarding and EVA" | RD 4 (carrying), RD 6 (interiors, hangar role), RD 7 (boarding), RD 9 (fractal fleets). |
| Exterior repair (EVA) | MISSING | FFR, table "Carrier, boarding and EVA" | RD 6 has field repair by crew or droid, not an exterior-repair mode. |
| Docked transfers, off-line ghost duration, damage to life support, evacuation | MISSING | FFR, table "Carrier, boarding and EVA" | Listed as open. Not in RD. Evacuation is not in RD at all. |
| Heat and energy model | IN RUNDOWN | FFR, table "Carrier, boarding and EVA" | RD 4 (heat and power). Detailed balance is open (RD 12 item 11). |
| Safe repair economics | MISSING | FFR, table "Carrier, boarding and EVA" | RD 6 says dock repair costs Amann. The price rules are open (RD 12 item 30). |
| Prelaunch physical boarding governs new crew | CONFLICT | FFR, table "Carrier, boarding and EVA" | RD 10 says players "join and leave at any time". RD 6 says you walk to a hatch to change ships. RD (10 Dec) is newer. Same as the Game-bible joining row. |
| Shared component catalogue | IN RUNDOWN | FFR, table "Ship construction and salvage expansion" | RD 4 (ship library: all content is data). |
| Physical cells, compatibility, and losses | IN RUNDOWN | FFR, table "Ship construction and salvage expansion" | RD 4 (tile-grid parts, neighbour rules) and RD 6 (destroyed parts are gone). |
| Storage of components | MISSING | FFR, table "Ship construction and salvage expansion" | Not in RD. |
| Every ship keeps Circular Drop salvage access | MISSING | FFR, table "Ship construction and salvage expansion" | Game-bible ruling 4 (Rooks on every ship or every other ship). RD has no such rule. |
| Voluntary mission command, independent contracts, disclosure, performance bonuses | IN RUNDOWN | FFR, table "Mercenary society" | RD 2 (contracts), RD 13f (milestones and bonuses). Voluntary command and disclosure are MISSING (see Game-bible rows). |
| Rank and reputation | IN RUNDOWN | FFR, table "Mercenary society" | RD 9 (REP) and RD 13h (command rank, in MASTER_GAME_BIBLE_R13.md). |
| Later rescue markets, bounties, levies | MISSING | FFR, table "Mercenary society" | Not in RD. |
| Cloning | IN RUNDOWN | FFR, table "Mercenary society" | RD 12 item 20: is the respawn chamber the older cloning station? Open. |
| Escrow | IN RUNDOWN | FFR, table "Mercenary society" | RD 2 (full escrow, partial, or on completion). |
| Escrow resolution and verified conduct | MISSING | FFR, table "Mercenary society" | Not in RD. |
| Clone outcomes, fine and levy rates, tribunal process | MISSING | FFR, table "Mercenary society" | Not in RD. Undecided per FFR. |
| Persistent career events, participant commendations, source-linked reporting (journalism) | MISSING | FFR, table "History, replay and journalism" | Not in RD. |
| Separate verified events, opinion and private moderation evidence; publication, corrections, retention, privacy | MISSING | FFR, table "History, replay and journalism" | Not in RD. RD 12 item 29 says the hot-log design is still a proposal. |
| Beat and turn variants | IN RUNDOWN | FFR, table "Specialized modes" | RD 12 item 32 (open, status unknown). |
| Seam ecology, radiation-adapted crews, potential bio-ships, private stations | MISSING | FFR, table "Specialized modes, ecology and factions" | RD has seams (glossary) but no ecology, adapted crews, bio-ships or private stations. |
| Public station protection (the recorded rule) | MISSING | FFR, table "Specialized modes, ecology and factions" | Not in RD. |
| Coordinated APPLY and CALCULATE, one entity writer, elastic fleet workers, and separate geographic weather workers | IN RUNDOWN | FFR, table "Large-world deployment" | RD 11 (conductor, workers added under load) and RD 3 (weather is its own service). The APPLY and CALCULATE naming is implementation detail. |
| Target: 8,000 players and a response faster than 400 ms | MISSING | FFR, table "Large-world deployment" | RD 1 says "thousands of players". The 8,000 figure and the 400 ms response are not in RD. |
| Validate the 75 ms tick with representative load | IN RUNDOWN | FFR, table "Large-world deployment" | RD 11 (75 ms tick). The validation plan itself is process. |

## Counts for prior/Future-feature-registry.md

Counted in this section only: the table rows and line 3. (Lines 1 to 21 are counted in section 1.)

IN RUNDOWN: 19. CONFLICT: 3. MISSING: 22. SUPERSEDED: 0.

_(pending: Target.md)_

---

## 3. Target.md

Target.md is a review assembly. Its owner answers are dated 25 and 26 Nov, and RD (10 Dec) is newer. Where Target has a later answer on the same subject, the note says so. Skipped as implementation or test plans: NATS and JetStream transport, bus trace field lists, the layer and worker topology, the engineering proposals and proposed acceptance checks.

Lines 1 to 300 (chunk 1):

| Item | Status | Source file and section | Note |
| :--- | :--- | :--- | :--- |
| One shared planet at first. The real game has a continuous surface: groups meet, compete for the same crystals, and drop into a battle already in progress | IN RUNDOWN | TGT, "Master interview", answers 1 to 3 | RD 3 (one planet), RD 10 (open roster, drop-in). |
| Radiation is the primary limit on travel | MISSING | TGT, answers 1 to 3 | RD 3 has radiation zones, but no rule that radiation limits travel. |
| Circular Drop is the controlled vertical slice: set teams in the lobby, land the participating players together, exclude outside entrants. Drop-in rules apply outside the slice | MISSING | TGT, answers 4 to 5 | Not in RD. |
| Consequences keep running while a location is empty: energy depletion, crashes, crystallisation | MISSING | TGT, answers 6 to 8 | RD 3 has the energy crash and crystallisation, but not the rule that they run while the location is empty. |
| Certain weather interactions create crystals or game events | IN RUNDOWN | TGT, answers 6 to 8 | RD 3 (crystal rain, storms). |
| Orbit is a menu-based abstraction for now. Locate and inspect the earlier orbital GUI before designing another | CONFLICT | TGT, answers 6 to 8 | RD 1 and RD 3 describe orbit as a place with a planet turning beneath a fixed gateway, and an orbital feed. RD (10 Dec) is newer. |
| The owner delegates service boundaries, the conductor role and worker ownership, using MassDrift as a reference | IN RUNDOWN | TGT, answers 9 to 13 | RD 11 (MassDrift layout is frozen; conductor; shards). |
| Contested outcomes need a reproducible server order. First come first served was suggested, not decided | MISSING | TGT, answers 9 to 13 | RD 11 has no ordering rule. |
| Keep a warm replacement worker ready. Workers report impending instability | IN RUNDOWN | TGT, answers 14 to 16 | RD 11 (warm spare; recovery copies shards early). |
| On broker or service failure the owner prefers a pause with an error until recovery. Pause dependent play and show connection status locally | MISSING | TGT, answers 14 to 16; "Architecture recommendations" | RD 11 covers recovery but not a pause. Later answers 28 and 35 (chunk 2 onward) pause the planet on a weather failure. |
| Standalone carrier fleet mode supplies test assets. Label them and isolate their inventory | MISSING | TGT, answers 17 to 19 | Not in RD. Same as Game-bible "World persistence". |
| Real-game ships arrive by descent. A ship gets a UID, and ownership is recorded at its surface location | MISSING | TGT, answers 17 to 19 | RD 3 has descent. Ship UID is not in RD. RD 9 has unique IDs for items, not ships. |
| If planetary manufacturing is later allowed, a ship is built on the surface. Moving it to orbit still needs physical extraction | CONFLICT | TGT, answers 17 to 19 | RD 4: ships are designed in the orbital garage and frozen at launch. Target is conditional ("if later allowed"). RD (10 Dec) is newer. |
| Moving a ship or material to orbit requires physical extraction | IN RUNDOWN | TGT, answers 17 to 19; answers 22 to 24 | RD 1 step 4 (climb back to orbit with cargo). |
| Destruction puts hull, parts and cargo at risk. Each component has a salvage chance, and remaining material crystallises. Odds are open | IN RUNDOWN | TGT, answers 20 to 21 | RD 3 (wreck crystallises; components encased with a chance) and RD 9 (wreckage with a chance of loot). Odds are open, RD 12 item 28. |
| Players can sell minerals for credits, or keep them in finite, expandable orbital storage | CONFLICT | TGT, answers 20 to 21 | RD 9: money is Amann. RD 3: the resource is crystals, not minerals. Target says credits. RD (10 Dec) is newer. The storage rule itself is MISSING. |
| Finite, expandable orbital storage for minerals or cargo | MISSING | TGT, answers 20 to 21 | Not in RD. |
| Direct player-to-player trades are future work | MISSING | TGT, answers 22 to 24 | RD 9 covers trading at stations and a market. Direct trades are not in RD. |
| Some parts may bind on installation, to preserve custom builds | MISSING | TGT, answers 22 to 24 | Not in RD. |
| Once a player leaves the sortie personally, there is no return. There is no second active mode | MISSING | TGT, answers 22 to 24 | Same as Game-bible ruling 1. |
| A dropship can extract a full load while its pilot stays planetside. The pilot fills another ship and requests a contracted pickup | MISSING | TGT, answers 22 to 24 | Not in RD. |
| Abandonment self-destructs the remaining ships. A player may instead stay until death or extraction | MISSING | TGT, answers 22 to 24 | Same as Game-bible ruling 1. |
| A successful climb from the upper atmosphere into orbit is the only live-world export boundary for ships and materials. Modes without evacuation export nothing | MISSING | TGT, answers 22 to 24 | RD 1 (climb back with cargo) covers the climb. "Sole boundary" and "modes without evacuation export nothing" are not in RD. |
| Menu access at dropship departure is separate from making a particular cargo spendable | IN RUNDOWN | TGT, answers 22 to 24 | RD 9: money and items count once saved, and pending items cannot be used. |
| Natural and wreck crystals use the same beam. Construction value, surviving parts and cargo all count toward wreck accounting. An intact recovered item must not also count as crystal | MISSING | TGT, answers 25 to 29 | Not in RD. RD 12 item 3 (crystal supply and caps) is open. |
| The starter beam's efficiency is open to recommendation | MISSING | TGT, answers 25 to 29 | Not in RD. Open. |
| Miners earn their own contributions per second. Requests are granted first come first served against the remaining stock. A full hold stops mining | MISSING | TGT, answers 25 to 29 | Not in RD. RD 4 has hold and mining bay. |
| Field transfers: docking, a transfer module, and physical jettison and pickup | MISSING | TGT, answers 30 to 32 | Not in RD. |
| A contracted pickup by B for A binds the covered cargo. Otherwise B acquires cargo on handoff, and may return it to A in orbit once trading is available. Conflict resolution is delegated for proposal | MISSING | TGT, answers 30 to 32 | Not in RD. RD 2 covers contracts only in general. |
| Hull is the identity. The blueprint governs visuals, spatial fit, hits, power and salvage | MISSING | TGT, answers 33 to 37 | RD 4 has parts on a tile grid. Hull as identity is not in RD. |
| Component condition affects performance by a percentage | IN RUNDOWN | TGT, answers 33 to 37 | RD 4 (every part has a condition percentage). |
| Hangars account for loaded mass. Nested carriers may carry ships inside them | IN RUNDOWN | TGT, answers 33 to 37 | RD 4 (each class carries smaller ships). The loaded-mass rule is MISSING. |
| Loaded mass counts toward hangar capacity | MISSING | TGT, answers 33 to 37 | Not in RD. |
| Ship switching is instant. The previous ship continues on its last heading | IN RUNDOWN | TGT, answers 38 to 40 | RD 13h (standing orders: the last order given). "Instant" switching is not in RD. |
| Base commands: set heading, retarget, dock, self-destruct, select weapon. More commands invited | MISSING | TGT, answers 38 to 40 | RD 1 and RD 13h cover steering only. RD 12 item 22 (full controls list) is open. |
| Landing sites must be physically reachable | MISSING | TGT, answers 41 to 44 | Not in RD. |
| Descending ships are present in the live world. Surface detection needs range, altitude, and suitably oriented sensors or shared contacts | MISSING | TGT, answers 41 to 44 | RD 3 and RD 8 have sensors, not altitude-based detection. |
| Preserve physical state across transitions. Sensor contacts last only within valid coverage | MISSING | TGT, answers 41 to 44 | Not in RD. |
| Steer to avoid enemies or follow guidance rings. Thrust to brake. Rotate weapons toward threats | IN RUNDOWN | TGT, answers 45 to 48 | RD 1 (steering) and RD 5 (arcs). Guidance rings are not in RD. |
| Multicrew can manage power, shields and guns | IN RUNDOWN | TGT, answers 45 to 48 | RD 6 (crew stations: pilot, gunner, engineering). |
| No descent abort for now | MISSING | TGT, answers 45 to 48 | Not in RD. |
| During ascent, reduce throttle and land gently to abort | MISSING | TGT, answers 45 to 48 | Not in RD. Conflicts with "no descent abort" only in wording. |
| Low-altitude dropship hops burn a lot of energy in high gravity. Replacement energy must be delivered | MISSING | TGT, answers 45 to 48 | Not in RD. |
| Rescue requires a dock request, acceptance and open doors | MISSING | TGT, answers 45 to 48 | Not in RD. |
| Number keys switch between a boosting dropship and other ships during flight | MISSING | TGT, answers 45 to 48 | RD 8 has keys for plane switching, not ship switching. Low priority. |
| Four radiation types create geographic separation. They change energy drain and weapon effectiveness. All ships in the same field get equipment-specific effects | IN RUNDOWN | TGT, answers 49 to 52 | RD 3 and RD 13g. |
| Player-made permanent environmental changes are deferred, possibly future construction | MISSING | TGT, answers 49 to 52 | Not in RD. |
| Weather service loss freezes its last state | MISSING | TGT, answers 49 to 52; answer 28 | Superseded inside Target by answer 28 (pause on weather failure). Not in RD. |
| Direct visual detection works. Submerged units are deferred. IFF is included. Relays extend allied sensor sharing | IN RUNDOWN | TGT, answers 53 to 56 | RD 8 (radar, uplinks), RD glossary (IFF), RD 3 (subsurface as a future plane). |
| Separate altitude layers, lower cross-layer data rates. The final interface design is delegated | MISSING | TGT, answers 53 to 56 | RD 3 has planes. Cross-layer data rates are not in RD. |
| Server authority. Pending requests are kept durably on the bus for recovery and catch-up | MISSING | TGT, answers 57 to 61 | RD 11 has recovery and the hot log, but not durable pending requests. |
| Pending payouts allow other play and use of settled funds, subject to one active session and confirmed departure | MISSING | TGT, answers 57 to 61 | RD 9 says pending items cannot be used. Pending payouts allowing play are not in RD. |
| After an authoritative server failure, pause affected play, restore the fallback, and process outstanding accepted commands oldest first before resuming | MISSING | TGT, answers 57 to 61 | Not in RD. |
| Independent combat continues during a settlement-only outage | MISSING | TGT, answers 57 to 61 | Same as Game-bible "World persistence" outage rule. |
| The operator is the person running the server. Viewer priorities: bus congestion, command path, service failures, ownership lookup | MISSING | TGT, answers 62 to 64; "Architecture" operations row | RD 11 has services reporting load, but no operator role. |
| Rollback preserves all committed player transactions | MISSING | TGT, answers 62 to 64 | RD 11 (hot log, nothing applied twice) is related, but rollback is not in RD. |
| Two reference sessions at original defaults: a top battle mode with one human and AI, and a four-player local test. Protect frame rate, motion, input latency and ship rendering. Preserve existing designs and silhouettes | MISSING | TGT, answers 65 to 68 | Not in RD. Presentation and test baseline. |
| Circular Drop must show landing, mining, fighting, mining again and launching ships | MISSING | TGT, answers 65 to 68 | Not in RD (Circular Drop is not in RD). |
| Failure-test order is delegated. A candidate is adopted only when it shows modularity, performance or capability. The owner leads player experience and rules, and wants direct bus visibility | MISSING | TGT, answers 69 to 72 | Not in RD. |
| First implementation milestone is Circular Drop. Architecture tests belong inside that milestone | MISSING | TGT, answers 69 to 72 | Not in RD. |
| Bus diagnostic view with Circular Drop, approved in answer 29. It shows message rate, queue age, failures, redeliveries and a ship trace (worker, latest command, native radiation, active emitter) with historical timestamps | MISSING | TGT, answer 29; "Architecture" operations row | RD 11 says every service reports load. The diagnostic view itself is not in RD. |
| Every service reports its load, and no service may become a bottleneck | IN RUNDOWN | TGT, "Architecture recommendations" (operations) | RD 11 ("every service reports its load"). |
| Mining math: the starter beam recovers 50% of mineral value removed, once. Angular falloff controls how fast it drains crystal health. Other beams trade efficiency against throughput. Tuning is unapproved | MISSING | TGT, "Proposed mining math" | Not in RD. Proposal, not an approved rule. |
| The crystal's owner assigns a server sequence, checks hold capacity, and grants only the remaining quantity. No material is lost on a full hold | MISSING | TGT, "Architecture" (assigned simulation worker) | Not in RD. |
| Contracts keep reservations of cargo lots. They separate custodian, beneficiary and recipient. They reject overlapping exclusive obligations. Explicit splits and consented amendments are allowed. The default gives unencumbered cargo to its extractor. Only disputed quantities freeze | MISSING | TGT, "Architecture" (Contracts row) | Partly the same as Game-bible's default-contract row. Custodian and beneficiary split is not in RD. |
| A ship has a hull UID. A core is a replaceable internal module (power or command). Replacing one keeps hull identity | MISSING | TGT, "Architecture" (Inventory row) | RD 12 item 13 (cores swappable between sorties) is open. Hull UID is not in RD. |
| Weather caches the last common version during an outage. Unattended outcomes come from elapsed time and recorded field history | MISSING | TGT, "Architecture" (Weather row) | Not in RD. |
| Never fire a stale button press as a new live shot. Retryable transactions get durable IDs | MISSING | TGT, "Proposed transport" | Architecture proposal. The transport choices themselves are skipped as implementation. Only this input rule is a game rule. |
| Radiation: same colour gives 100% base weapon effectiveness and 100% energy efficiency. Either adjacent colour gives 67% and 67%. Opposite gives 34% and 34% | IN RUNDOWN | TGT, "Owner rulings on radiation, November 25 follow-up" (table) | RD 3 and RD 13e: neighbour 33% worse (67%), opposite 66% worse (34%). Numbers match. |
| Historical radiation cycle (Cinder beats Bloom, Bloom beats Brine, Brine beats Halo, Halo beats Cinder) and multipliers 0.25 / 0.6 / 1.0 / 1.6 | MISSING | TGT, "Radiation owner interview" (opening paragraph) | Historical test settings. Superseded inside Target by the symmetric table (25 Nov). RD 3 and 13e give own 100%, neighbour 33% worse, opposite 66% worse. Nothing in RD uses the cycle or multipliers. |
| Players can change their core's radiation type in orbit, for free. The ship-wide setting is kept. Permanent identity and the core's physical form are open | MISSING | TGT, "Owner rulings" and answer 17 | RD 12 item 13 (cores swappable between sorties) is open. RD 3 has the core colour. |
| Players may land during storms and see live weather during descent | MISSING | TGT, "Owner rulings" | RD 3 has an orbital feed of storms, and sheltering in a closed dropship. Landing in storms is not in RD. |
| Storm reactions occur along the front that touches a different radiation type. Whether an area is isolated depends on the radiation involved | MISSING | TGT, "Owner rulings" | RD 3 has storms and fronts. The reaction rule is not in RD. |
| Dropship modules can protect or recharge their units. Artificial radiation emitters create protective fields | MISSING | TGT, "Owner rulings"; answers 1 to 17 | RD has no emitter or artificial field. Large gap. |
| Projection coverage can be 360 degrees, or trade arc width for longer directional support | MISSING | TGT, "Owner rulings" | Not in RD. |
| Weapon definitions can weaken or strengthen in-flight in the local radiation, and give bonuses for changing type. Some mining beams interact with radiation | MISSING | TGT, "Owner rulings" | RD 5 has the core-outside-own-type penalty only. In-flight effects are not in RD. |
| Energy accounting, beam effects, seam-crossing qualification and stacking are open | MISSING | TGT, "Owner rulings" | RD 12 item 17 (damage model) is open. |
| With a flight battery, a matched colour gives 100 s of flight; either adjacent colour gives 67 s; opposite gives 34 s (identical throttle and load) | MISSING | TGT, "Owner clarification on flight endurance" | RD 3 says "more energy drain" with settings (13e). The endurance figures are not in RD. |
| Artificial dropship protection keeps the underlying type and halves the mismatch penalty. Under one protective field: 100% base, 83.5% energy efficiency adjacent, 67% opposite. Recharge excluded | MISSING | TGT, "Owner clarification on flight endurance" | Not in RD. Note: RD has no protective field. |
| Some mining beams deal more damage across types, others less. The modifier applies to crystal health. Mineral yield per health point is not changed | MISSING | TGT, "Owner clarification on flight endurance" | Not in RD. |
| Overlapping fields: native radiation always applies. Only the first artificial field covering a location affects a unit there. Later overlaps add no protection. In opposite radiation, two protective cones give the same 67% as one | MISSING | TGT, "Overlapping radiation fields and emitter aiming" | Not in RD. Emitter turn rate is open, and later answers 20 and 31 say rotation is fast. |
| Field handoff: when the active artificial field stops covering a location, the next-oldest covering field takes effect at once. With none left, only native radiation applies | MISSING | TGT, "Owner ruling on field handoff" | Not in RD. |
| Native radiation changes when a boundary passes the ship's centre | MISSING | TGT, answer 7 (Q batch 1 to 17) | RD 3 says nothing about native radiation changing at the centre. |
| Different radiation types along a boundary make a mildly damaging discharge zone. Lingering or crossing repeatedly is dangerous | IN RUNDOWN | TGT, answer 7 (Q batch 1 to 17) | RD glossary and RD 3: danger margin along every zone edge (meter builds, damage when full). The seam effect is part of the danger margin. |
| Artificial field effects apply to everyone in the field, regardless of allegiance. The first artificial field applies, and handoff is immediate | MISSING | TGT, answers 1 and 2 (Q batch 1 to 17); answer 21 | Not in RD. |
| Emitter colour can contradict the ship and give a negative or positive effect. The "always beneficial" table is conditional | MISSING | TGT, answer 3 (Q batch 1 to 17) | Not in RD. |
| Rotation depends on the module. Hull-mounted and gimballed emitters are possible. Fixed emitters follow the hull | MISSING | TGT, answers 4, 20 and 31 | Later answers 20 and 31 (chunk 2) say hull rotation is fast and gimballed aiming slower. Not in RD. |
| Projection is horizontal only, with no upward or downward aiming | MISSING | TGT, answer 5 (Q batch 1 to 17) | Not in RD. |
| Recharge allocation: equal sharing, nearest-first or farthest-first. Manual prioritising may suit larger multicrew vessels | MISSING | TGT, answer 6 (Q batch 1 to 17) | Not in RD. Answer 45 (chunk 2) adds access tiers. |
| Core mismatch percentages are fixed. Storm severity changes interference with surrounding types and the number of effects | MISSING | TGT, answer 8 (Q batch 1 to 17) | RD 3 says storms cause effects, and RD 13e has the percentages as settings. The storm scaling is not in RD. |
| Extraction depends on an orbital window. Missing it leaves players planetside until it returns. Repeated purchased supply deliveries can sustain survival. Radiation discourages long travel and fleets gathering in one area | IN RUNDOWN | TGT, answer 9 (Q batch 1 to 17) | RD 3 (drop window opens, closes, then supplies are called in) and RD 1 step 4. The schedule is not in RD. |
| The surface radiation sits in its own altitude layer. Ships can climb above it at high energy cost. This is consistent with the ban on aborting descent | IN RUNDOWN | TGT, answer 10 (Q batch 1 to 17) | RD 3 (Air plane has no radiation; Transition is the mix) and RD 13h. The exact altitude transition is open. |
| Weather reactions can create small crystals. Consumption and conversion rules are open | IN RUNDOWN | TGT, answer 11 (Q batch 1 to 17) | RD 3 (crystal rain, Band Lab mixing) and RD 12 item 3 (how crystal supply adds up; open). |
| The orbital map lets you zoom into live weather before committing. In-game forecasts are deferred. Third-party forecasts are a possible future | IN RUNDOWN | TGT, answer 12 (Q batch 1 to 17) | RD 1 (read the planetary weather radar in orbit). Forecasts are deferred. |
| One selected core radiation type applies across the whole ship, including weapons, shields, energy and thrusters. Mixed typed equipment is future scope | IN RUNDOWN | TGT, answer 13 (Q batch 1 to 17) | RD 3 (the core decides how the ship copes). Mixed colours are open in RD 12 item 13. |
| Detailed mining-beam path behaviour is deferred | MISSING | TGT, answer 14 (Q batch 1 to 17) | Not in RD. |
| Special weapons grow or weaken with time spent in a radiation type. Crossing bonuses are rare. Weapon-specific maximum, with exposure duration and crossing records kept on worker handoff | MISSING | TGT, answer 15 (Q batch 1 to 17) | Not in RD. Tuning unapproved. |
| The starter beam has a flat, predictable response. Its interaction with the ship-level weapon-efficiency penalty needs clarifying | MISSING | TGT, answer 16 (Q batch 1 to 17); answer 22 (chunk 2) | Not in RD. Answer 22 (chunk 2) sets the starter beam to the universal 100 / 67 / 34 effectiveness. |
| Architecture: module data defines mounting, aiming, coverage, output and distribution. The oldest covering artificial emitter takes priority | MISSING | TGT, "Architecture implications" | The module-data part agrees with RD 4 (data). Oldest-emitter priority is not in RD. |
| Harmful artificial field case: an additive opposite-colour penalty of 33 points on 34% gives 1%. Provisional; confirm the lower bound | MISSING | TGT, "Consequences and proposed acceptance checks" | The 1% additive result was superseded by answer 30 (chunk 2): halve the 34%. Not in RD. |
| Answer 18: try an extra half-strength penalty for contradictory artificial radiation as provisional playtest tuning. The positive cases and the full table need defining | MISSING | TGT, answer 18 (follow-up 18 to 29) | Not in RD. |
| Answer 19: terrain blocks artificial projection. Horizontal projection still applies | MISSING | TGT, answer 19 (follow-up 18 to 29) | Not in RD. |
| Answer 21: recharge serves allies only. Artificial radiation effects still apply to everyone in the active field | MISSING | TGT, answer 21 (follow-up 18 to 29) | Not in RD. |
| Answer 23: the planet rotates under the orbital window. Landing on the far side gives more time, because rotation carries the landing area toward the departure side. Delaying extraction is a push-your-luck tradeoff | MISSING | TGT, answer 23 (follow-up 18 to 29) | RD 3 has the window and the planet turning under the gateway. The far-side timing is not in RD. |
| Answer 24: the ship must reach orbit before the window closes. Starting ascent before closure is not enough | IN RUNDOWN | TGT, answer 24 (follow-up 18 to 29) | RD 1 step 4 (climb back before the drop window runs out). |
| Answer 25: supply ships can descend outside the window, take heavy damage, and stay until the next window. Damage source, delivery ownership and control are open | MISSING | TGT, answer 25 (follow-up 18 to 29) | RD 3 has "call in supplies" when the window closes. Supply ships that stay and take damage are not in RD. |
| Answer 26: window timing starts at 20 minutes available, then 20 minutes unavailable. More windows by population. Geographic duration and thresholds need confirming | MISSING | TGT, answer 26 (follow-up 18 to 29); answer 32 (chunk 2) | Not in RD. Answer 32 confirms 20 / 20 repeating every 40 minutes. |
| Answer 27: Circular Drop includes an orbital window | MISSING | TGT, answer 27 (follow-up 18 to 29) | Circular Drop is not in RD. |
| Answer 28: pause on weather service failure. This supersedes the earlier proposal to keep moving, mining and exposure running against frozen weather. The scope of the pause is to be clarified | MISSING | TGT, answer 28 (follow-up 18 to 29) | RD has nothing on weather failure. Answer 35 (chunk 2) pauses the whole planet. |
| Answer 29: approves the bus diagnostic view (see the diagnostic row above) | MISSING | TGT, answer 29 (follow-up 18 to 29) | Covered by the bus diagnostic row. Not in RD. |
| Answer 30-half rule: halve the harmful case (34% becomes 17%), replacing the earlier additive 1% | MISSING | TGT, answer 30 (answers 30 to 37, 26 Nov) | Not in RD. Owner said "16%". Calculated value is 17%. Unresolved. |
| Answer 31: gimballed aiming is slower than hull rotation. Fast hull rotation; fixed emitters follow the hull; gimballed slower, per module | MISSING | TGT, answer 31 (answers 30 to 37) | Not in RD. |
| Answer 32: 20 minutes available and 20 unavailable at a location, repeating every 40 minutes | MISSING | TGT, answer 32 (answers 30 to 37) | Not in RD. |
| Answer 33: a ship that misses its window must return to the surface. Control on that return is open | MISSING | TGT, answer 33 (answers 30 to 37) | Not in RD. |
| Answer 34: supply ships are flown by other players. The outer atmospheric layer is a merged radiation field, treated as impassable. A gateway of crystals found in orbit orbits the planet and provides passage. Damage outside the window is unspecified | CONFLICT | TGT, answer 34 (answers 30 to 37) | RD 3 says the orbital gateway is fixed and the planet turns beneath it. Target says the gateway orbits the planet. RD (10 Dec) is newer. The outer shell rule is MISSING (see the next row). |
| Outer atmospheric shell: a merged radiation field that is impassable outside the gateway passage | MISSING | TGT, answers 34 and 38 to 43 (26 Nov) | RD has no outer shell. Answer 43 bans traversing it. |
| Answer 35: pause the whole planet during a Weather outage (movement, combat, mining, energy drain and the extraction countdown). Use one planet simulation clock for rotation and windows | MISSING | TGT, answer 35 (answers 30 to 37) | Not in RD. Answer 47 (chunk 2) approves a synchronised countdown on resume. |
| Answer 36: additional windows are open to everyone. Accept advance announcements, and honour announced closing times when population falls | MISSING | TGT, answer 36 (answers 30 to 37) | Not in RD. |
| Answer 37: Circular Drop teams start in the same native radiation type | MISSING | TGT, answer 37 (answers 30 to 37) | Not in RD. |
| Terminology: the orbital gateway is a physical part of the game. Server connection routing is a "client connection service". Use these terms in design prose | IN RUNDOWN | TGT, "Terminology and architecture review implications" | RD glossary: orbital gateway (game) and network gateway (server). The naming differs, but the split is the same. |
| Orbital window service outputs: gateway passage region, schedule revision and simulation time. Only a successful extraction settles inventory | MISSING | TGT, "Terminology and architecture review implications" | RD 2 and RD 9 cover payouts. The "only successful extraction settles" rule is not in RD. |
| Pending design questions: aperture vs regional corridor, which ships may reach orbit, whether gateways can be attacked or blocked, damaged descent outside the window, manual or automatic return | MISSING | TGT, "Pending design questions" | Open questions. Not in RD (RD 12 items 5 and 13 are related). |
| Answer 39: ascent guidance shows a reachable corridor and an estimated arrival time | MISSING | TGT, answer 39 (answers 38 to 47) | RD 3 landing ring shows range only. |
| Answer 40: ships without dropship-capable ascent must be carried. Ships are designed for operating regions. Energy and thrust alone do not give orbital capability | MISSING | TGT, answer 40 (answers 38 to 47) | RD 4 (Frigates carry small craft). Operating regions and orbital capability are not in RD. |
| Answer 41: manual control is kept when the window is missed. The pilot returns to the surface | MISSING | TGT, answer 41 (answers 38 to 47) | Same as answer 33 above. |
| Answer 42: combat is allowed during ascent and descent. The gateway cannot be touched. All ships in the high-altitude transition share one plane | MISSING | TGT, answer 42 (answers 38 to 47) | RD 3 has planes and one plane per ship. The shared high-altitude plane is not in RD. |
| Answer 44: mixed deliveries of replacement ships, ammunition, repair parts and energy, within cargo limits | MISSING | TGT, answer 44 (answers 38 to 47) | Not in RD. |
| Answer 45: field-selectable recharge access. Example thresholds under 25 (squad), under 50 (faction), under 75 (fleet), under 99 (allies) | MISSING | TGT, answer 45 (answers 38 to 47); "Recharge recommendation" | Not in RD. Answer 48 (chunk 2) confirms the basis is the supplier's remaining energy. |
| Recharge recommendation: tiers are cumulative. Interpret thresholds on the supplier's stored energy. Self-reserve cutoff with hysteresis | MISSING | TGT, "Recharge recommendation for owner review" | Recommendation only. Partly confirmed later (answer 48, chunk 2). Not in RD. |
| Answer 46: generation cannot keep up with planetary shield drain. Generation continues, stored energy is depleted | MISSING | TGT, answer 46 (answers 38 to 47) | Not in RD. Net rates are balance parameters. |
| Answer 47: a short synchronised countdown before resuming the planet after recovery | MISSING | TGT, answer 47 (answers 38 to 47) | Not in RD. |
| Answer 54 (gateway opening): the station ring makes a wide opening, miles across, for broad passage | MISSING | TGT, answer 54 (chunk 2) | Listed here for completeness. Exact size unspecified. |
| Gateway is a fixed point (RD) vs a ring of multiple crystal stations (Target answers 38 to 40) | CONFLICT | TGT, answers 38 to 40 and "Pending design questions" | RD 3 and RD glossary: the orbital gateway is a fixed launch point. Target: multiple crystal-built stations in a circle. RD (10 Dec) is newer. |
| Contract agreement record: parties, operation, quantity, location, deadline, method, completion evidence, budget, fee, alternatives, partial-delivery terms, loss cover, cancellation, amendments. Both parties accept one version. Later changes apply only going forward | MISSING | TGT, "Contracts first pass", "Agreement and version" | RD 13f has goal, zone, time, payment, milestones. Versions, amendments and acceptance are not in RD. |
| Funding: purchase funds are restricted to accepted supplies. The delivery fee is reserved at acceptance. Order lines have fallbacks, price caps and quantity basis. No acceptable option voids the order and unused funds are returned | MISSING | TGT, "Funding and procurement" | RD 13h (payment held up front for the first loop). Purchase funds and void rules are not in RD. |
| Delivery: airdrop, landed unloading, transfer, extraction and energy supply each have their own completion event. Several lots per contract. The fee is released per fulfilled lot | MISSING | TGT, "Delivery and payment" | RD 13f has no delivery types. |
| Loss and reimbursement: configurable clauses for cargo loss, carrier loss and fee guarantees. Template: the requester bears cargo bought from their deposit, the pilot bears their own ship risk, and a fulfilled delivery earns its fee. Unapproved | MISSING | TGT, "Loss and reimbursement" | Not in RD. Template is unapproved. |
| Reimbursement moves funded credits; it does not recreate cargo or ships. Server destruction evidence triggers the loss clause once. Later recovery must not settle the same value twice | MISSING | TGT, "Loss and reimbursement" | RD 11 (nothing applies twice). The loss-clause rule is not in RD. |
| Guaranteed energy outranks ordinary access tiers and reserve preferences. Reserve capacity on acceptance. Reject overlapping guarantees. The system cannot transfer energy that does not exist | MISSING | TGT, "Guaranteed energy and permissions" | Not in RD. Answer 69 (chunk 2) confirms guaranteed energy outranks access settings. |
| Fleet and mission permissions govern ship control. They can reference participants but are not granted by a commercial contract | MISSING | TGT, "Guaranteed energy and permissions"; answer 70 (chunk 2) | RD 9 (fleet action with a clan) and RD 13h. The control-permission rule is not in RD. |

Chunk 1 done (lines 1 to 300). Chunk 2 (lines 301 to 431) pending.

_(pending: Target.md lines 301 to 431)_
