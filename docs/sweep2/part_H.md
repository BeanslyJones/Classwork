> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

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
| Friendly fire defaults off and can be enabled separately | SUPERSEDED | GB, "Fleet and combat" | WO 13e (10 Dec): friendly fire is a toggle for now; "the real game will have it on"; may be set per weapon. The WO decision replaces the Nov 25 default. RD 5 agrees with the toggle. |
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

IN RUNDOWN: 12. CONFLICT: 4. MISSING: 44. SUPERSEDED: 1. Total rows: 61.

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

IN RUNDOWN: 21. CONFLICT: 2. MISSING: 27. SUPERSEDED: 0. Total rows: 50.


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
| Players can sell minerals for credits, or keep them in finite, expandable orbital storage | SUPERSEDED | TGT, answers 20 to 21 | WO 13g (10 Dec): the money unit is the Amann, which replaces "credits". The minerals-vs-crystals naming still conflicts with RD 3 (crystals are the resource). The finite storage rule itself is MISSING (next row). |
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

### Target.md lines 234 to 271 (answers 48 to 70, 26 Nov). Missed in the first pass, added on review

| Item | Status | Source file and section | Note |
| :--- | :--- | :--- | :--- |
| Recharge access thresholds use the supplying ship's remaining energy, and are adjustable. Group accumulation was not resolved | MISSING | TGT, answer 48 | Not in RD. |
| The 99% figure is for supply access, not a recipient charge ceiling | MISSING | TGT, answer 49 | Not in RD. |
| Supply designs vary. Expensive ships do atmospheric supply and orbital transit. Cheap atmospheric craft are released from carriers and rely on carriage to return. Both are supported | MISSING | TGT, answers 50 to 51 | RD 4 has Frigates carrying small craft. Supply ships are not in RD. |
| Physical supply cargo is dropped in a predesignated area. It may be intercepted or collected. Existing contracts govern covered cargo | MISSING | TGT, answer 52 | RD 2 (delivery point is an area in the contract) is related. Interception is not in RD. |
| Players may stay on the shared high-altitude plane to escort or ambush supply traffic, while sustaining their energy | MISSING | TGT, answer 53 | RD 3 (planes) is related. Escort and ambush on that plane are not in RD. |
| Delivery completion and method are contract-specific. Airdrops have quantity and item-type limits. Heavy items need landing and physical unloading, or they are damaged or destroyed. No universal completion event | MISSING | TGT, answer 55 | RD 2 (delivery point is an area in the contract). The item limits and heavy-item rule are not in RD. |
| Partial delivery and payment are contract terms. A universal proportional-payment default is not confirmed | IN RUNDOWN | TGT, answer 56 | RD 2 (payment terms: full escrow, partial, or on completion only). The proportional default is not in RD. |
| For supply jobs, the requester makes a deposit and the delivering player buys the supplies with it. Custody, spending limits, unused funds and loss are open | MISSING | TGT, answer 57 | Superseded inside Target by answer 73 (requester buys and reserves directly). Not in RD. |
| The requester may propose a new drop area. The delivery pilot must accept the change | MISSING | TGT, answer 58 | Not in RD. |
| Cargo-drop designs include jettison. The cheapest parachute container can be caught by a ship. A ground hit crystallises it | IN RUNDOWN | TGT, answer 59 | RD 3 ("anything touching the surface turns to crystal"). The other pod designs are not in RD. |
| Other cargo-drop designs (jettison, other pods) and their catch rules | MISSING | TGT, answer 59 | Not in RD. Target says the parachute result does not establish other pods. |
| Recharge tiers are cumulative: each tier keeps the groups eligible at lower tiers | MISSING | TGT, answer 60 | Same as the recharge rows in the first pass. Not in RD. |
| Support contracts may temporarily authorise recipients outside the supplier's normal groups. Whether that overrides energy-reserve cutoffs is open | MISSING | TGT, answer 61 | Not in RD. |
| "Fleet" means a clan in the social and access system. Use "personal ship roster" for one player's collection. Clan membership alone does not give permission to control another player's ships | MISSING | TGT, answer 62 | RD 9 (fleet action is play with your clan) agrees on "clan". The control rule is not in RD. |
| Cargo release, arrival, pickup and orbital extraction are separate authoritative events, so a contract can say which one completes delivery | MISSING | TGT, "Proposed modular contract" (after answer 54) | Not in RD. |
| Server-held purchase funding, restricted to the agreed supplies | MISSING | TGT, answer 63 | Not in RD. Superseded in part by answer 73. |
| Partial delivery is acceptable only if it fits in one load. The meaning is open. Reimbursement applies when a supplier is shot down | MISSING | TGT, answer 64 | Not in RD. The one-load qualification is later clarified by the correction (chunk 2). |
| Loss and reimbursement rules depend on the contract. An initial contract design pass was requested | MISSING | TGT, answer 65 | Not in RD. |
| Delivery-fee reservation and release is delegated for recommendation | MISSING | TGT, answer 66 | Not in RD. |
| A correctly dropped airdrop fulfils its obligation inside the designated area. Absence, death or a missed catch does not invalidate it. Later crystallisation does not reverse it. This supersedes the suggestion that crystallisation fails an airdrop | MISSING | TGT, answer 67 | RD 3 has crystallisation on the surface. The contract rule is not in RD. Confirmed by answer 75 (chunk 2). |
| Orders may list primary, secondary and tertiary acceptable items. For power cells, a lower-grade item may replace the energy quantity. If nothing acceptable can be bought, the order is void. Unlisted substitutions need an amendment | MISSING | TGT, answer 68 | Not in RD. Whether one unavailable line voids the whole contract is open. |
| Contractually guaranteed energy outranks ordinary supply controls. Contracts can override access and reserve settings within the accepted obligation. Allocation between conflicting contracts is open | MISSING | TGT, answer 69 | Not in RD. The same rule appears in the "Guaranteed energy" row of the first pass. |
| Control of another player's ships is a unique fleet-operation or mission permission, outside contracts. Clan membership does not grant it automatically | MISSING | TGT, answer 70 | Not in RD. Same rule as answer 62. |

Chunk 2 (lines 301 to 431). Lines 357 to 397 repeat text from the Game-bible (world persistence, the 25 Nov rulings, the on-planet mode, the dropship departure section and the salvage section). Those are counted in section 1 and not re-counted here.

| Item | Status | Source file and section | Note |
| :--- | :--- | :--- | :--- |
| Contracts owns accepted terms, amendments and settlement. Inventory and wallet own funds, cargo identity and receipts. Simulation certifies physical events. Market checks stock. Fleet and mission authority owns control permissions | IN RUNDOWN | TGT, "Contracts first pass" boundaries | RD 2 and RD 11 (contracts service and money service record each step; nothing runs on workers or the conductor). The split of duties is partly new. |
| Contract deadlines use planet simulation time, so they pause during the planet-wide pause | CONFLICT | TGT, "Acceptance cases and rollback" (line 303) | RD 13h: "real-time deadline" is the contract default. RD (10 Dec) is newer, so RD wins. |
| Answer 71: partial-delivery rule to be recommended first. No partial rule approved | MISSING | TGT, answer 71 (answers 71 to 76) | Open. Not in RD. |
| Answer 72: loss reimbursement mainly concerns the pilot's ship. The requester sets a maximum reimbursement, accepted by the pilot, funded separately from cargo and fees | MISSING | TGT, answer 72 | Not in RD. |
| Answer 73: live orders show available supply. The requester buys and reserves at once, assigns a pilot, and authorises pickup of identified items only. This supersedes the deposit-funded supplier workflow (answer 57). Pickup does not give general account access | MISSING | TGT, answer 73 | Not in RD. Fallback preferences apply if stock changes before purchase is confirmed. |
| Answer 74: self-destruct and deliberate destruction by the covered pilot are excluded from ship-loss cover. Qualifying combat loss is evidenced by the server. Jettison and release follow the chosen clause. Authorised airdrops are valid | MISSING | TGT, answer 74 | Not in RD. |
| Answer 75: airdrop completion is judged by where cargo is released, against the accepted method, cargo, quantity, area and deadline. Drift, a missed catch and ground crystallisation do not reverse it | MISSING | TGT, answer 75 | Confirms answer 67. Not in RD. |
| Answer 76: proportional payment for guaranteed energy actually delivered, and a refund of the unearned reserve after an unrecoverable interruption. Proposed default, subject to contract terms | MISSING | TGT, answer 76 | Not in RD. RD 13h (payment terms are per contract). |
| Decision brief, Q71: each planned load is a delivery lot. A lot is "divisible" (pays for delivered items) or "complete" (pays only when the full set is delivered). Fee shares are weighted by value. The same cargo fulfils its obligation once. Replacements are assigned explicitly | MISSING | TGT, "Decision brief for question 71" | Recommendation. The illustrative example is superseded by the correction below. |
| Illustrative example: 10 power cells, a 100-"credit" fee, 8 delivered. The example has no approved value | SUPERSEDED | TGT, "Illustrative proposal" | WO 13g (10 Dec): the money is the Amann, not credits. The example itself is also superseded by the correction to Q71 (chunk 2). |
| Live order behaviour: availability shows live. Purchase is confirmed only when stock, debit and reservation all succeed. An assigned pilot gets scoped pickup for those lots. After acceptance, changes need the affected pilot's agreement. Cancellation releases pickup authority. A stock race must not double-debit | MISSING | TGT, "Live order behavior proposed for review" | Not in RD. |
| The Contracts service is an independent server service with explicit APIs and durable state. Each agreement has one active writer | IN RUNDOWN | TGT, "Contracts service recommendation" | RD 2 and RD 11 (contracts service, one writer per owner). Implementation detail is skipped. |
| Per-frame motion and aiming stay on simulation workers. Contracts does not run per frame | IN RUNDOWN | TGT, "Contracts service recommendation" | RD 2 ("nothing about contracts runs on the workers or the conductor") agrees in principle. RD 11 (workers simulate). |
| Preserve the owner-approved planet-wide Weather pause, separate from a contract-only outage policy | MISSING | TGT, "Contracts service recommendation" | RD has no pause rule. The contract-only outage policy is not in RD. |
| Correction to Q71 (26 Nov): a single-load contract's fee is all or nothing. A genuine tracked attempt earns the full fee even if delivery fails. It is not prorated by the cargo delivered. This supersedes the example and the partial default. A successful delivery is evidence of an attempt. Recorded delivery activity verifies unsuccessful attempts | MISSING | TGT, "Owner correction to question 71" | Not in RD. Superseded inside Target by the correction. RD 13h (payment held up front) does not conflict. |
| Ship-loss reimbursement is a separate obligation, with the requester-set maximum accepted by the pilot. Earning a fee does not give ship reimbursement or refund purchased cargo | MISSING | TGT, "Owner correction to question 71" | Not in RD. |
| Modularity and scalability are requirements. A replaceable attempt-policy module sits inside Contracts. Each contract has one active owner, partitioned by contract ID | IN RUNDOWN | TGT, "Owner correction to question 71"; "Scale contract processing" | RD 11 ("nothing is hard-coded"; "a new feature is a new service"; "no service may become a bottleneck"). The attempt-policy module is not in RD. |
| Circular Drop match admission: a mode coordinator owns the match configuration and insertion schedule. One insertion authorisation per fleet, at a common simulation boundary | MISSING | TGT, "Detailed Implementation Plan" rank 2 | Not in RD. |
| Unrestricted mode: ships exit in order with no forced delay. Timed mode: the first ship releases at time zero, the second no earlier than 60 simulation seconds | MISSING | TGT, "Detailed Implementation Plan" rank 3 | Same as Game-bible deployment settings. Not in RD. |
| Shoot on touchdown: dropships are vulnerable as soon as they land. A dropship destroyed on an unload boundary loses every passenger still aboard | MISSING | TGT, "Detailed Implementation Plan" rank 3 | Same as Game-bible "First mission". Not in RD. |
| Components and salvage: a capable ship may start salvage on any wreck at once. One consumption and one credit of 50% of material value, as one unique operation. Rounding is to be settled before the schema is committed | MISSING | TGT, "Detailed Implementation Plan" rank 4 | Same as Game-bible ruling 3 and 4. Not in RD. |
| Extracting one player while the others keep playing yields one reproducible manifest and one receipt. No local preview reward enters the live world | MISSING | TGT, "Detailed Implementation Plan" rank 5 | Same as Game-bible "Salvage ownership at extraction". Not in RD. |
| Settlement: the extracting player's cargo and ship condition are frozen at the extraction boundary. Only the authoritative result is credited, once | MISSING | TGT, "Detailed Implementation Plan" rank 5 | Not in RD. RD 9 (money counts once saved). |
| Ordering: simultaneous destruction and release, and claim, destruction and extraction, must be ordered. No passenger may be aboard and on the surface at the same tick | MISSING | TGT, "Open contract decisions" | Not in RD. |
| The 60-second rule clock, and whether it pauses, is open | MISSING | TGT, "Open contract decisions" | Not in RD. |
| Salvage rate, range, rounding, interruption and dual-purpose ship statistics are open. Immediate eligibility does not set them | MISSING | TGT, "Open contract decisions" | RD 12 item 28 (wreck contents) and the dual-purpose ship row in the first pass. |
| Simultaneous insertion does not mean every ship unloads at once | MISSING | TGT, "Open contract decisions" | Same as Game-bible. Not in RD. |
| Departed player's remaining ships keep consuming energy while the others play | MISSING | TGT, "Disposition after independent review" (GAME-01) | Same as the dropship departure rows. Not in RD. |
| Corrected rule: players may extract individually. Test departure while the same player's surface ships still use energy | IN RUNDOWN | TGT, "Disposition after independent review" (GAME-01) | RD 1 (climb back per player). The energy part is in the row above. |
| An accepted claim consumes the wreck component once and creates carried material on the claimant. The station balance changes only on successful extraction. After carrier loss, no station credit is given, and field cargo is reconciled by the loss rule. Example: a 20-value part gives 10 carried, 0 at the station before extraction, 10 once on success | MISSING | TGT, "Disposition after independent review" (GAME-02, GS-03) | RD 4 (Rooks hold cargo and unload at a mining bay) is related. The custody rule is not in RD. |
| Pause the affected encounter if an acknowledgement is missing. Timed-path boundaries are at 60 and 120 seconds on the agreed clock. A carrier destroyed mid-release counts every ship still aboard as lost | MISSING | TGT, "Disposition after independent review" (GAME-03, GS-02) | Partly the same as Game-bible rules. Not in RD. |
| Recoverability and material come from the actual mounted instances. Each recovered component is matched to its own build record. Absent parts are rejected | MISSING | TGT, "Disposition after independent review" (GAME-04) | RD 12 item 28 (wreck contents) is open. Not in RD. |
| Normal descent needs its own owner-reviewed sequence: configured ship, approaching live destination, camera scale, horizon, transition to surface combat, and input continuity. Circular Drop approval does not approve it | MISSING | TGT, "Disposition after independent review" (GAME-07) | Same as the normal-descent rows in Game-bible and FFR. Not in RD. |
| Two combat simulation workers at the start of the reference runs | MISSING | TGT, "Detailed Implementation Plan" rank 0 | RD 11 says workers are added under load. The starting count is not in RD. |

Chunk 2 done. Target.md is fully covered (lines 1 to 431).

## Counts for Target.md

IN RUNDOWN: 31. CONFLICT: 5. MISSING: 159. SUPERSEDED: 2. Total rows: 197.

## Overall counts

IN RUNDOWN: 64. CONFLICT: 11. MISSING: 230. SUPERSEDED: 3. Total rows: 308.

## Every CONFLICT item

- **Ruling 3: initial mining yields minerals, not crystals. A weapon-style mining cone drains crystal health most at its centre** (GB, ruling 3). RD 3 says crystals are the planet's resource (four types, one per radiation) gathered on the ground. RD has no mining cone or mineral yield. RD (10 Dec) is newer than GB (25 Nov), so RD wins.
- **On-planet fleet-building: each player starts with one miner, mines minerals on the surface and spends them there to build ships during the match, using a shipbuilding carrier** (GB, "On-planet fleet-building mode" (owner, 25 Nov)). RD 4 says ships are designed in the orbital garage and frozen at launch. RD 3 says crystals, not minerals. RD (10 Dec) is newer and does not have on-planet building.
- **Joining a launched crew remotely as a new member is excluded. New arrivals use actual travel** (GB, "Fleet and combat"). RD 10: "players join and leave at any time; no fixed seats". RD (10 Dec) is newer, so RD wins. The travel rule for new arrivals is not in RD.
- **Layers: upper air, planetary battlefield and a radiation-submerged layer, with airborne support, anti-air and future cross-layer weapons** (GB, "World and presentation"). RD 2.5D planes are Air, Transition and Ground (RD 3). RD has no radiation-submerged layer. Anti-air and cross-layer weapons are not in RD. RD (10 Dec) is newer.
- **Upper-air, surface and radiation-submerged layers in one geography** (FFR, table "Altitude, AA and artillery"). RD 3 has three planes (Air, Transition, Ground) and no radiation-submerged layer. RD (10 Dec) is newer. Same as the Game-bible layer row.
- **Prelaunch physical boarding governs new crew** (FFR, table "Carrier, boarding and EVA"). RD 10 says players "join and leave at any time". RD 6 says you walk to a hatch to change ships. RD (10 Dec) is newer. Same as the Game-bible joining row.
- **Orbit is a menu-based abstraction for now. Locate and inspect the earlier orbital GUI before designing another** (TGT, answers 6 to 8). RD 1 and RD 3 describe orbit as a place with a planet turning beneath a fixed gateway, and an orbital feed. RD (10 Dec) is newer.
- **If planetary manufacturing is later allowed, a ship is built on the surface. Moving it to orbit still needs physical extraction** (TGT, answers 17 to 19). RD 4: ships are designed in the orbital garage and frozen at launch. Target is conditional ("if later allowed"). RD (10 Dec) is newer.
- **Answer 34: supply ships are flown by other players. The outer atmospheric layer is a merged radiation field, treated as impassable. A gateway of crystals found in orbit orbits the planet and provides passage. Damage outside the window is unspecified** (TGT, answer 34 (answers 30 to 37)). RD 3 says the orbital gateway is fixed and the planet turns beneath it. Target says the gateway orbits the planet. RD (10 Dec) is newer. The outer shell rule is MISSING (see the next row).
- **Gateway is a fixed point (RD) vs a ring of multiple crystal stations (Target answers 38 to 40)** (TGT, answers 38 to 40 and "Pending design questions"). RD 3 and RD glossary: the orbital gateway is a fixed launch point. Target: multiple crystal-built stations in a circle. RD (10 Dec) is newer.
- **Contract deadlines use planet simulation time, so they pause during the planet-wide pause** (TGT, "Acceptance cases and rollback" (line 303)). RD 13h: "real-time deadline" is the contract default. RD (10 Dec) is newer, so RD wins.

## Every MISSING item

- Circular Drop: a team-configurable, closed-lobby first mission (vertical slice). The real game is one continuous shared planet with live drop-ins (GB, opening paragraph; "First mission · Circular Drop")
- Persistence by location: a drop at a new location finds new crystals; returning restores what was left there, including wreck crystals (GB, "World persistence" (owner, 25 Nov))
- Standalone or test modes keep their assets isolated. Only successful upper-atmosphere extraction moves ships and materials to orbit (GB, "World persistence" and opening paragraph)
- Service outage: if Contracts or Inventory is offline, surface combat carries on and affected extraction payouts wait for recovery (GB, "World persistence")
- A lookup failure never triggers the default contract. A pending lookup is not evidence of an entitlement (GB, "Salvage ownership at extraction")
- A live ship cannot be deployed twice, and a standalone asset cannot enter orbital inventory (GB, "World persistence" (acceptance test))
- Ruling 1: after the dropship leaves, the player may abandon remaining ships and return to orbit. Another player may pick them up before abandonment (GB, "November 25 owner rulings", item 1)
- Ruling 1: abandoning self-destructs the remaining ships and ends pickup eligibility. A player may self-destruct their own ships at any time (GB, ruling 1)
- Ruling 1: once a player leaves the surface, they cannot return to that sortie (GB, ruling 1)
- Ruling 1: market access (buy and sell) opens at dropship departure (GB, ruling 1; "Dropship departure and trading")
- An unattended, powered ship slows to cruise and drifts (GB, ruling 2; "Fleet and combat" (reconciled 25 Nov))
- Ruling 7: on disconnect, the ship flies to the edge of its sphere and turns around. AI takeover, a circling module and a one-per-fleet AI limit are proposals. Any AI help runs server-side. Autonomous shooting is parked (GB, ruling 7)
- Ruling 3: a depleted crystal despawns (GB, ruling 3)
- Ruling 3, salvage (GB 41, 51): recoverable components return 50% of their material value. The denominator is the component's own material value. Preserved as the wreck-material rule (GB, ruling 3; "Salvage ownership at extraction"; "First mission")
- Ruling 4: the earlier universal salvage rule is superseded. Circular Drop features Rooks, every ship or at least every other ship. Wreck claims are immediate and independent of faction for capable ships, including under fire (GB, ruling 4; "First mission")
- Ruling 4 (detail): a salvage-capable ship may salvage any wreck at once, including under fire. One ship can fight and salvage in the same mission (GB, "First mission")
- Ruling 5: Radiant Warfront is an earlier name for Amann Assault. Directional Front is a separate game (GB, ruling 5)
- Ruling 5: current control is one ship at a time. Multi-ship selection is kept as an option for later, server-side (GB, ruling 5)
- Ruling 5: requiring a command module is a proposal (GB, ruling 5)
- Ruling 6: ships and parts vary in size; larger ships carry larger parts; each hull has its own outline; ships must physically fit their hangars. Small craft in small hangars in larger hulls; medium craft in medium bays in large hulls (GB, ruling 6)
- The miner must dock inside the carrier to unload. Only delivered minerals can be used to build. Each player has their own carrier, including in team play (GB, "On-planet fleet-building mode")
- Win conditions: destroying the enemy carrier wins a 1v1 at once, even if enemy ships survive. In 2v2 both enemy carriers must be destroyed. After the first loss, the owner may keep piloting; the second loss ends it (GB, "On-planet fleet-building mode")
- The next Circular Drop launches all participants together, only when everyone is ready. Departure alone does not mean ready (GB, "Circular Drop owner decision")
- Only cargo actually extracted on the departing dropship settles through Contracts. Ships left on the surface stay in the match and run down their energy (GB, "Dropship departure and trading")
- Salvage submitted on the extraction manifest goes to Contracts first. Applicable salvage terms decide recipients and amounts. With no applicable salvage contract, a default contract gives all recovered material to the extracting player. The original salvager may differ from the extractor (GB, "Salvage ownership at extraction")
- Circular Drop insertion: fleets arrive at once. Touchdown makes dropships vulnerable. Ships unload into the same battle. A dropship destroyed during unloading loses the ships still aboard. Ships already released stay in the fight (GB, "First mission · Circular Drop")
- Deployment settings: "unrestricted sequential" (no set interval) and "timed" (first ship at once, then one every 60 s). The default is not chosen (GB, "First mission · Circular Drop")
- Simultaneous insertion describes fleet arrival only. It does not give every carried ship an immediate launch (GB, "First mission · Circular Drop")
- A new dual-purpose combat and salvage ship is required. Loadout, capacity and balance are open (GB, "First mission · Circular Drop")
- Extraction records: who extracted, what was left aboard, which ships were lost, which wreck claims were met. Concurrent claims and retried settlement must conserve the same material. Rounding and contention rules are undefined (GB, "First mission · Circular Drop")
- A player may leave a valuable wreck to save a damaged ship (GB, "Persistent sortie")
- The owner rejected the simplified normal-descent presentation. A separate visual review is needed with owner art (GB, "Persistent sortie")
- Roster names: THE JACK, GRAYZER, NEEDLE, ANVIL, MANTA, BULWARK, HARPOON, HIVE, QUIVER (GB, "Fleet and combat")
- IFF targeting and damage eligibility are separate rules (GB, "Fleet and combat")
- Optional AI defaults off, including for empty crew stations (GB, "Fleet and combat")
- Human crew need physical support, stations and life support, bought with build resources (GB, "Fleet and combat")
- Carrier passengers may be vulnerable during transport (GB, "Fleet and combat")
- Formation command is voluntary within a mission. Pilots can accept contracts for results without handing over control (GB, "Fleet and combat")
- Mission command, ship ownership, assigned stations and simulation authority are four separate things (GB, "Fleet and combat")
- Independent mercenaries may take concurrent work under the disclosure and conflict-approval terms (decision of 24 Nov) (GB, "Fleet and combat")
- A reconnecting player may reclaim their existing ghost (GB, "Fleet and combat")
- Anti-air and airborne support as a combat role (GB, "World and presentation")
- Keep combat altitude separate from weather sampling and camera zoom (GB, "World and presentation")
- Surface multiplayer and GPU rendering stay central. Keep the established GPU combat presentation and existing controls (GB, "World and presentation" and "Reconciled 25 November")
- Opening orbital menus and settling extracted cargo are separate events (FFR, opening paragraph)
- Regional and local weather sampling, separate from ship authority (FFR, table "Radiation and weather")
- Bounded exposure, gap fallback, and the link between visual colour blending and physical mixing (FFR, table "Radiation and weather")
- Fleet intelligence reflects equipment, observation, local weather and altitude (FFR, table "Sensors, radar, scanning and fog")
- What contacts each observer may receive, with freshness and error (FFR, table "Sensors, radar, scanning and fog")
- Relay range, loss, delay, authority and permitted recipients (FFR, table "Communications and relays")
- Anti-air (FFR, table "Altitude, AA and artillery")
- Missiles and beams (FFR, table "Altitude, AA and artillery")
- Assign mounts and stations separately, with real crew support (FFR, table "Multicrew, turrets and AI")
- Some mounts aim independently (turrets) (FFR, table "Multicrew, turrets and AI")
- Slow small turret hull (planned) (FFR, table "Multicrew, turrets and AI")
- Ghost reclaim without restoring destroyed cargo (FFR, table "Multicrew, turrets and AI")
- Client trust, revocation and scrutiny (FFR, table "Multicrew, turrets and AI")
- Disconnect fallback for crew stations (FFR, table "Multicrew, turrets and AI")
- Exterior repair (EVA) (FFR, table "Carrier, boarding and EVA")
- Docked transfers, off-line ghost duration, damage to life support, evacuation (FFR, table "Carrier, boarding and EVA")
- Safe repair economics (FFR, table "Carrier, boarding and EVA")
- Storage of components (FFR, table "Ship construction and salvage expansion")
- Every ship keeps Circular Drop salvage access (FFR, table "Ship construction and salvage expansion")
- Later rescue markets, bounties, levies (FFR, table "Mercenary society")
- Escrow resolution and verified conduct (FFR, table "Mercenary society")
- Clone outcomes, fine and levy rates, tribunal process (FFR, table "Mercenary society")
- Persistent career events, participant commendations, source-linked reporting (journalism) (FFR, table "History, replay and journalism")
- Separate verified events, opinion and private moderation evidence; publication, corrections, retention, privacy (FFR, table "History, replay and journalism")
- Seam ecology, radiation-adapted crews, potential bio-ships, private stations (FFR, table "Specialized modes, ecology and factions")
- Public station protection (the recorded rule) (FFR, table "Specialized modes, ecology and factions")
- Target: 8,000 players and a response faster than 400 ms (FFR, table "Large-world deployment")
- Radiation is the primary limit on travel (TGT, answers 1 to 3)
- Circular Drop is the controlled vertical slice: set teams in the lobby, land the participating players together, exclude outside entrants. Drop-in rules apply outside the slice (TGT, answers 4 to 5)
- Consequences keep running while a location is empty: energy depletion, crashes, crystallisation (TGT, answers 6 to 8)
- Contested outcomes need a reproducible server order. First come first served was suggested, not decided (TGT, answers 9 to 13)
- On broker or service failure the owner prefers a pause with an error until recovery. Pause dependent play and show connection status locally (TGT, answers 14 to 16; "Architecture recommendations")
- Standalone carrier fleet mode supplies test assets. Label them and isolate their inventory (TGT, answers 17 to 19)
- Real-game ships arrive by descent. A ship gets a UID, and ownership is recorded at its surface location (TGT, answers 17 to 19)
- Finite, expandable orbital storage for minerals or cargo (TGT, answers 20 to 21)
- Direct player-to-player trades are future work (TGT, answers 22 to 24)
- Some parts may bind on installation, to preserve custom builds (TGT, answers 22 to 24)
- Once a player leaves the sortie personally, there is no return. There is no second active mode (TGT, answers 22 to 24)
- A dropship can extract a full load while its pilot stays planetside. The pilot fills another ship and requests a contracted pickup (TGT, answers 22 to 24)
- Abandonment self-destructs the remaining ships. A player may instead stay until death or extraction (TGT, answers 22 to 24)
- A successful climb from the upper atmosphere into orbit is the only live-world export boundary for ships and materials. Modes without evacuation export nothing (TGT, answers 22 to 24)
- Natural and wreck crystals use the same beam. Construction value, surviving parts and cargo all count toward wreck accounting. An intact recovered item must not also count as crystal (TGT, answers 25 to 29)
- The starter beam's efficiency is open to recommendation (TGT, answers 25 to 29)
- Miners earn their own contributions per second. Requests are granted first come first served against the remaining stock. A full hold stops mining (TGT, answers 25 to 29)
- Field transfers: docking, a transfer module, and physical jettison and pickup (TGT, answers 30 to 32)
- A contracted pickup by B for A binds the covered cargo. Otherwise B acquires cargo on handoff, and may return it to A in orbit once trading is available. Conflict resolution is delegated for proposal (TGT, answers 30 to 32)
- Hull is the identity. The blueprint governs visuals, spatial fit, hits, power and salvage (TGT, answers 33 to 37)
- Loaded mass counts toward hangar capacity (TGT, answers 33 to 37)
- Base commands: set heading, retarget, dock, self-destruct, select weapon. More commands invited (TGT, answers 38 to 40)
- Landing sites must be physically reachable (TGT, answers 41 to 44)
- Descending ships are present in the live world. Surface detection needs range, altitude, and suitably oriented sensors or shared contacts (TGT, answers 41 to 44)
- Preserve physical state across transitions. Sensor contacts last only within valid coverage (TGT, answers 41 to 44)
- No descent abort for now (TGT, answers 45 to 48)
- During ascent, reduce throttle and land gently to abort (TGT, answers 45 to 48)
- Low-altitude dropship hops burn a lot of energy in high gravity. Replacement energy must be delivered (TGT, answers 45 to 48)
- Rescue requires a dock request, acceptance and open doors (TGT, answers 45 to 48)
- Number keys switch between a boosting dropship and other ships during flight (TGT, answers 45 to 48)
- Player-made permanent environmental changes are deferred, possibly future construction (TGT, answers 49 to 52)
- Weather service loss freezes its last state (TGT, answers 49 to 52; answer 28)
- Separate altitude layers, lower cross-layer data rates. The final interface design is delegated (TGT, answers 53 to 56)
- Server authority. Pending requests are kept durably on the bus for recovery and catch-up (TGT, answers 57 to 61)
- Pending payouts allow other play and use of settled funds, subject to one active session and confirmed departure (TGT, answers 57 to 61)
- After an authoritative server failure, pause affected play, restore the fallback, and process outstanding accepted commands oldest first before resuming (TGT, answers 57 to 61)
- Independent combat continues during a settlement-only outage (TGT, answers 57 to 61)
- The operator is the person running the server. Viewer priorities: bus congestion, command path, service failures, ownership lookup (TGT, answers 62 to 64; "Architecture" operations row)
- Rollback preserves all committed player transactions (TGT, answers 62 to 64)
- Two reference sessions at original defaults: a top battle mode with one human and AI, and a four-player local test. Protect frame rate, motion, input latency and ship rendering. Preserve existing designs and silhouettes (TGT, answers 65 to 68)
- Circular Drop must show landing, mining, fighting, mining again and launching ships (TGT, answers 65 to 68)
- Failure-test order is delegated. A candidate is adopted only when it shows modularity, performance or capability. The owner leads player experience and rules, and wants direct bus visibility (TGT, answers 69 to 72)
- First implementation milestone is Circular Drop. Architecture tests belong inside that milestone (TGT, answers 69 to 72)
- Bus diagnostic view with Circular Drop, approved in answer 29. It shows message rate, queue age, failures, redeliveries and a ship trace (worker, latest command, native radiation, active emitter) with historical timestamps (TGT, answer 29; "Architecture" operations row)
- Mining math: the starter beam recovers 50% of mineral value removed, once. Angular falloff controls how fast it drains crystal health. Other beams trade efficiency against throughput. Tuning is unapproved (TGT, "Proposed mining math")
- The crystal's owner assigns a server sequence, checks hold capacity, and grants only the remaining quantity. No material is lost on a full hold (TGT, "Architecture" (assigned simulation worker))
- Contracts keep reservations of cargo lots. They separate custodian, beneficiary and recipient. They reject overlapping exclusive obligations. Explicit splits and consented amendments are allowed. The default gives unencumbered cargo to its extractor. Only disputed quantities freeze (TGT, "Architecture" (Contracts row))
- A ship has a hull UID. A core is a replaceable internal module (power or command). Replacing one keeps hull identity (TGT, "Architecture" (Inventory row))
- Weather caches the last common version during an outage. Unattended outcomes come from elapsed time and recorded field history (TGT, "Architecture" (Weather row))
- Never fire a stale button press as a new live shot. Retryable transactions get durable IDs (TGT, "Proposed transport")
- Historical radiation cycle (Cinder beats Bloom, Bloom beats Brine, Brine beats Halo, Halo beats Cinder) and multipliers 0.25 / 0.6 / 1.0 / 1.6 (TGT, "Radiation owner interview" (opening paragraph))
- Players can change their core's radiation type in orbit, for free. The ship-wide setting is kept. Permanent identity and the core's physical form are open (TGT, "Owner rulings" and answer 17)
- Players may land during storms and see live weather during descent (TGT, "Owner rulings")
- Storm reactions occur along the front that touches a different radiation type. Whether an area is isolated depends on the radiation involved (TGT, "Owner rulings")
- Dropship modules can protect or recharge their units. Artificial radiation emitters create protective fields (TGT, "Owner rulings"; answers 1 to 17)
- Projection coverage can be 360 degrees, or trade arc width for longer directional support (TGT, "Owner rulings")
- Weapon definitions can weaken or strengthen in-flight in the local radiation, and give bonuses for changing type. Some mining beams interact with radiation (TGT, "Owner rulings")
- Energy accounting, beam effects, seam-crossing qualification and stacking are open (TGT, "Owner rulings")
- With a flight battery, a matched colour gives 100 s of flight; either adjacent colour gives 67 s; opposite gives 34 s (identical throttle and load) (TGT, "Owner clarification on flight endurance")
- Artificial dropship protection keeps the underlying type and halves the mismatch penalty. Under one protective field: 100% base, 83.5% energy efficiency adjacent, 67% opposite. Recharge excluded (TGT, "Owner clarification on flight endurance")
- Some mining beams deal more damage across types, others less. The modifier applies to crystal health. Mineral yield per health point is not changed (TGT, "Owner clarification on flight endurance")
- Overlapping fields: native radiation always applies. Only the first artificial field covering a location affects a unit there. Later overlaps add no protection. In opposite radiation, two protective cones give the same 67% as one (TGT, "Overlapping radiation fields and emitter aiming")
- Field handoff: when the active artificial field stops covering a location, the next-oldest covering field takes effect at once. With none left, only native radiation applies (TGT, "Owner ruling on field handoff")
- Native radiation changes when a boundary passes the ship's centre (TGT, answer 7 (Q batch 1 to 17))
- Artificial field effects apply to everyone in the field, regardless of allegiance. The first artificial field applies, and handoff is immediate (TGT, answers 1 and 2 (Q batch 1 to 17); answer 21)
- Emitter colour can contradict the ship and give a negative or positive effect. The "always beneficial" table is conditional (TGT, answer 3 (Q batch 1 to 17))
- Rotation depends on the module. Hull-mounted and gimballed emitters are possible. Fixed emitters follow the hull (TGT, answers 4, 20 and 31)
- Projection is horizontal only, with no upward or downward aiming (TGT, answer 5 (Q batch 1 to 17))
- Recharge allocation: equal sharing, nearest-first or farthest-first. Manual prioritising may suit larger multicrew vessels (TGT, answer 6 (Q batch 1 to 17))
- Core mismatch percentages are fixed. Storm severity changes interference with surrounding types and the number of effects (TGT, answer 8 (Q batch 1 to 17))
- Detailed mining-beam path behaviour is deferred (TGT, answer 14 (Q batch 1 to 17))
- Special weapons grow or weaken with time spent in a radiation type. Crossing bonuses are rare. Weapon-specific maximum, with exposure duration and crossing records kept on worker handoff (TGT, answer 15 (Q batch 1 to 17))
- The starter beam has a flat, predictable response. Its interaction with the ship-level weapon-efficiency penalty needs clarifying (TGT, answer 16 (Q batch 1 to 17); answer 22 (chunk 2))
- Architecture: module data defines mounting, aiming, coverage, output and distribution. The oldest covering artificial emitter takes priority (TGT, "Architecture implications")
- Harmful artificial field case: an additive opposite-colour penalty of 33 points on 34% gives 1%. Provisional; confirm the lower bound (TGT, "Consequences and proposed acceptance checks")
- Answer 18: try an extra half-strength penalty for contradictory artificial radiation as provisional playtest tuning. The positive cases and the full table need defining (TGT, answer 18 (follow-up 18 to 29))
- Answer 19: terrain blocks artificial projection. Horizontal projection still applies (TGT, answer 19 (follow-up 18 to 29))
- Answer 21: recharge serves allies only. Artificial radiation effects still apply to everyone in the active field (TGT, answer 21 (follow-up 18 to 29))
- Answer 23: the planet rotates under the orbital window. Landing on the far side gives more time, because rotation carries the landing area toward the departure side. Delaying extraction is a push-your-luck tradeoff (TGT, answer 23 (follow-up 18 to 29))
- Answer 25: supply ships can descend outside the window, take heavy damage, and stay until the next window. Damage source, delivery ownership and control are open (TGT, answer 25 (follow-up 18 to 29))
- Answer 26: window timing starts at 20 minutes available, then 20 minutes unavailable. More windows by population. Geographic duration and thresholds need confirming (TGT, answer 26 (follow-up 18 to 29); answer 32 (chunk 2))
- Answer 27: Circular Drop includes an orbital window (TGT, answer 27 (follow-up 18 to 29))
- Answer 28: pause on weather service failure. This supersedes the earlier proposal to keep moving, mining and exposure running against frozen weather. The scope of the pause is to be clarified (TGT, answer 28 (follow-up 18 to 29))
- Answer 29: approves the bus diagnostic view (see the diagnostic row above) (TGT, answer 29 (follow-up 18 to 29))
- Answer 30-half rule: halve the harmful case (34% becomes 17%), replacing the earlier additive 1% (TGT, answer 30 (answers 30 to 37, 26 Nov))
- Answer 31: gimballed aiming is slower than hull rotation. Fast hull rotation; fixed emitters follow the hull; gimballed slower, per module (TGT, answer 31 (answers 30 to 37))
- Answer 32: 20 minutes available and 20 unavailable at a location, repeating every 40 minutes (TGT, answer 32 (answers 30 to 37))
- Answer 33: a ship that misses its window must return to the surface. Control on that return is open (TGT, answer 33 (answers 30 to 37))
- Outer atmospheric shell: a merged radiation field that is impassable outside the gateway passage (TGT, answers 34 and 38 to 43 (26 Nov))
- Answer 35: pause the whole planet during a Weather outage (movement, combat, mining, energy drain and the extraction countdown). Use one planet simulation clock for rotation and windows (TGT, answer 35 (answers 30 to 37))
- Answer 36: additional windows are open to everyone. Accept advance announcements, and honour announced closing times when population falls (TGT, answer 36 (answers 30 to 37))
- Answer 37: Circular Drop teams start in the same native radiation type (TGT, answer 37 (answers 30 to 37))
- Orbital window service outputs: gateway passage region, schedule revision and simulation time. Only a successful extraction settles inventory (TGT, "Terminology and architecture review implications")
- Pending design questions: aperture vs regional corridor, which ships may reach orbit, whether gateways can be attacked or blocked, damaged descent outside the window, manual or automatic return (TGT, "Pending design questions")
- Answer 39: ascent guidance shows a reachable corridor and an estimated arrival time (TGT, answer 39 (answers 38 to 47))
- Answer 40: ships without dropship-capable ascent must be carried. Ships are designed for operating regions. Energy and thrust alone do not give orbital capability (TGT, answer 40 (answers 38 to 47))
- Answer 41: manual control is kept when the window is missed. The pilot returns to the surface (TGT, answer 41 (answers 38 to 47))
- Answer 42: combat is allowed during ascent and descent. The gateway cannot be touched. All ships in the high-altitude transition share one plane (TGT, answer 42 (answers 38 to 47))
- Answer 44: mixed deliveries of replacement ships, ammunition, repair parts and energy, within cargo limits (TGT, answer 44 (answers 38 to 47))
- Answer 45: field-selectable recharge access. Example thresholds under 25 (squad), under 50 (faction), under 75 (fleet), under 99 (allies) (TGT, answer 45 (answers 38 to 47); "Recharge recommendation")
- Recharge recommendation: tiers are cumulative. Interpret thresholds on the supplier's stored energy. Self-reserve cutoff with hysteresis (TGT, "Recharge recommendation for owner review")
- Answer 46: generation cannot keep up with planetary shield drain. Generation continues, stored energy is depleted (TGT, answer 46 (answers 38 to 47))
- Answer 47: a short synchronised countdown before resuming the planet after recovery (TGT, answer 47 (answers 38 to 47))
- Answer 54 (gateway opening): the station ring makes a wide opening, miles across, for broad passage (TGT, answer 54 (chunk 2))
- Contract agreement record: parties, operation, quantity, location, deadline, method, completion evidence, budget, fee, alternatives, partial-delivery terms, loss cover, cancellation, amendments. Both parties accept one version. Later changes apply only going forward (TGT, "Contracts first pass", "Agreement and version")
- Funding: purchase funds are restricted to accepted supplies. The delivery fee is reserved at acceptance. Order lines have fallbacks, price caps and quantity basis. No acceptable option voids the order and unused funds are returned (TGT, "Funding and procurement")
- Delivery: airdrop, landed unloading, transfer, extraction and energy supply each have their own completion event. Several lots per contract. The fee is released per fulfilled lot (TGT, "Delivery and payment")
- Loss and reimbursement: configurable clauses for cargo loss, carrier loss and fee guarantees. Template: the requester bears cargo bought from their deposit, the pilot bears their own ship risk, and a fulfilled delivery earns its fee. Unapproved (TGT, "Loss and reimbursement")
- Reimbursement moves funded credits; it does not recreate cargo or ships. Server destruction evidence triggers the loss clause once. Later recovery must not settle the same value twice (TGT, "Loss and reimbursement")
- Guaranteed energy outranks ordinary access tiers and reserve preferences. Reserve capacity on acceptance. Reject overlapping guarantees. The system cannot transfer energy that does not exist (TGT, "Guaranteed energy and permissions")
- Fleet and mission permissions govern ship control. They can reference participants but are not granted by a commercial contract (TGT, "Guaranteed energy and permissions"; answer 70 (chunk 2))
- Recharge access thresholds use the supplying ship's remaining energy, and are adjustable. Group accumulation was not resolved (TGT, answer 48)
- The 99% figure is for supply access, not a recipient charge ceiling (TGT, answer 49)
- Supply designs vary. Expensive ships do atmospheric supply and orbital transit. Cheap atmospheric craft are released from carriers and rely on carriage to return. Both are supported (TGT, answers 50 to 51)
- Physical supply cargo is dropped in a predesignated area. It may be intercepted or collected. Existing contracts govern covered cargo (TGT, answer 52)
- Players may stay on the shared high-altitude plane to escort or ambush supply traffic, while sustaining their energy (TGT, answer 53)
- Delivery completion and method are contract-specific. Airdrops have quantity and item-type limits. Heavy items need landing and physical unloading, or they are damaged or destroyed. No universal completion event (TGT, answer 55)
- For supply jobs, the requester makes a deposit and the delivering player buys the supplies with it. Custody, spending limits, unused funds and loss are open (TGT, answer 57)
- The requester may propose a new drop area. The delivery pilot must accept the change (TGT, answer 58)
- Other cargo-drop designs (jettison, other pods) and their catch rules (TGT, answer 59)
- Recharge tiers are cumulative: each tier keeps the groups eligible at lower tiers (TGT, answer 60)
- Support contracts may temporarily authorise recipients outside the supplier's normal groups. Whether that overrides energy-reserve cutoffs is open (TGT, answer 61)
- "Fleet" means a clan in the social and access system. Use "personal ship roster" for one player's collection. Clan membership alone does not give permission to control another player's ships (TGT, answer 62)
- Cargo release, arrival, pickup and orbital extraction are separate authoritative events, so a contract can say which one completes delivery (TGT, "Proposed modular contract" (after answer 54))
- Server-held purchase funding, restricted to the agreed supplies (TGT, answer 63)
- Partial delivery is acceptable only if it fits in one load. The meaning is open. Reimbursement applies when a supplier is shot down (TGT, answer 64)
- Loss and reimbursement rules depend on the contract. An initial contract design pass was requested (TGT, answer 65)
- Delivery-fee reservation and release is delegated for recommendation (TGT, answer 66)
- A correctly dropped airdrop fulfils its obligation inside the designated area. Absence, death or a missed catch does not invalidate it. Later crystallisation does not reverse it. This supersedes the suggestion that crystallisation fails an airdrop (TGT, answer 67)
- Orders may list primary, secondary and tertiary acceptable items. For power cells, a lower-grade item may replace the energy quantity. If nothing acceptable can be bought, the order is void. Unlisted substitutions need an amendment (TGT, answer 68)
- Contractually guaranteed energy outranks ordinary supply controls. Contracts can override access and reserve settings within the accepted obligation. Allocation between conflicting contracts is open (TGT, answer 69)
- Control of another player's ships is a unique fleet-operation or mission permission, outside contracts. Clan membership does not grant it automatically (TGT, answer 70)
- Answer 71: partial-delivery rule to be recommended first. No partial rule approved (TGT, answer 71 (answers 71 to 76))
- Answer 72: loss reimbursement mainly concerns the pilot's ship. The requester sets a maximum reimbursement, accepted by the pilot, funded separately from cargo and fees (TGT, answer 72)
- Answer 73: live orders show available supply. The requester buys and reserves at once, assigns a pilot, and authorises pickup of identified items only. This supersedes the deposit-funded supplier workflow (answer 57). Pickup does not give general account access (TGT, answer 73)
- Answer 74: self-destruct and deliberate destruction by the covered pilot are excluded from ship-loss cover. Qualifying combat loss is evidenced by the server. Jettison and release follow the chosen clause. Authorised airdrops are valid (TGT, answer 74)
- Answer 75: airdrop completion is judged by where cargo is released, against the accepted method, cargo, quantity, area and deadline. Drift, a missed catch and ground crystallisation do not reverse it (TGT, answer 75)
- Answer 76: proportional payment for guaranteed energy actually delivered, and a refund of the unearned reserve after an unrecoverable interruption. Proposed default, subject to contract terms (TGT, answer 76)
- Decision brief, Q71: each planned load is a delivery lot. A lot is "divisible" (pays for delivered items) or "complete" (pays only when the full set is delivered). Fee shares are weighted by value. The same cargo fulfils its obligation once. Replacements are assigned explicitly (TGT, "Decision brief for question 71")
- Live order behaviour: availability shows live. Purchase is confirmed only when stock, debit and reservation all succeed. An assigned pilot gets scoped pickup for those lots. After acceptance, changes need the affected pilot's agreement. Cancellation releases pickup authority. A stock race must not double-debit (TGT, "Live order behavior proposed for review")
- Preserve the owner-approved planet-wide Weather pause, separate from a contract-only outage policy (TGT, "Contracts service recommendation")
- Correction to Q71 (26 Nov): a single-load contract's fee is all or nothing. A genuine tracked attempt earns the full fee even if delivery fails. It is not prorated by the cargo delivered. This supersedes the example and the partial default. A successful delivery is evidence of an attempt. Recorded delivery activity verifies unsuccessful attempts (TGT, "Owner correction to question 71")
- Ship-loss reimbursement is a separate obligation, with the requester-set maximum accepted by the pilot. Earning a fee does not give ship reimbursement or refund purchased cargo (TGT, "Owner correction to question 71")
- Circular Drop match admission: a mode coordinator owns the match configuration and insertion schedule. One insertion authorisation per fleet, at a common simulation boundary (TGT, "Detailed Implementation Plan" rank 2)
- Unrestricted mode: ships exit in order with no forced delay. Timed mode: the first ship releases at time zero, the second no earlier than 60 simulation seconds (TGT, "Detailed Implementation Plan" rank 3)
- Shoot on touchdown: dropships are vulnerable as soon as they land. A dropship destroyed on an unload boundary loses every passenger still aboard (TGT, "Detailed Implementation Plan" rank 3)
- Components and salvage: a capable ship may start salvage on any wreck at once. One consumption and one credit of 50% of material value, as one unique operation. Rounding is to be settled before the schema is committed (TGT, "Detailed Implementation Plan" rank 4)
- Extracting one player while the others keep playing yields one reproducible manifest and one receipt. No local preview reward enters the live world (TGT, "Detailed Implementation Plan" rank 5)
- Settlement: the extracting player's cargo and ship condition are frozen at the extraction boundary. Only the authoritative result is credited, once (TGT, "Detailed Implementation Plan" rank 5)
- Ordering: simultaneous destruction and release, and claim, destruction and extraction, must be ordered. No passenger may be aboard and on the surface at the same tick (TGT, "Open contract decisions")
- The 60-second rule clock, and whether it pauses, is open (TGT, "Open contract decisions")
- Salvage rate, range, rounding, interruption and dual-purpose ship statistics are open. Immediate eligibility does not set them (TGT, "Open contract decisions")
- Simultaneous insertion does not mean every ship unloads at once (TGT, "Open contract decisions")
- Departed player's remaining ships keep consuming energy while the others play (TGT, "Disposition after independent review" (GAME-01))
- An accepted claim consumes the wreck component once and creates carried material on the claimant. The station balance changes only on successful extraction. After carrier loss, no station credit is given, and field cargo is reconciled by the loss rule. Example: a 20-value part gives 10 carried, 0 at the station before extraction, 10 once on success (TGT, "Disposition after independent review" (GAME-02, GS-03))
- Pause the affected encounter if an acknowledgement is missing. Timed-path boundaries are at 60 and 120 seconds on the agreed clock. A carrier destroyed mid-release counts every ship still aboard as lost (TGT, "Disposition after independent review" (GAME-03, GS-02))
- Recoverability and material come from the actual mounted instances. Each recovered component is matched to its own build record. Absent parts are rejected (TGT, "Disposition after independent review" (GAME-04))
- Normal descent needs its own owner-reviewed sequence: configured ship, approaching live destination, camera scale, horizon, transition to surface combat, and input continuity. Circular Drop approval does not approve it (TGT, "Disposition after independent review" (GAME-07))
- Two combat simulation workers at the start of the reference runs (TGT, "Detailed Implementation Plan" rank 0)

## Every SUPERSEDED item

- Friendly fire defaults off and can be enabled separately (GB, "Fleet and combat"). WO 13e (10 Dec): friendly fire is a toggle for now; "the real game will have it on"; may be set per weapon. The WO decision replaces the Nov 25 default. RD 5 agrees with the toggle.
- Players can sell minerals for credits, or keep them in finite, expandable orbital storage (TGT, answers 20 to 21). WO 13g (10 Dec): the money unit is the Amann, which replaces "credits". The minerals-vs-crystals naming still conflicts with RD 3 (crystals are the resource). The finite storage rule itself is MISSING (next row).
- Illustrative example: 10 power cells, a 100-"credit" fee, 8 delivered. The example has no approved value (TGT, "Illustrative proposal"). WO 13g (10 Dec): the money is the Amann, not credits. The example itself is also superseded by the correction to Q71 (chunk 2).
