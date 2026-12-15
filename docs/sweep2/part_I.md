> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Game-concept sweep, part I

Reference (owner's latest wins): `docs/GAME_DESIGN_RUNDOWN.md` (dated 2026-12-10) and `docs/WORK_ORDER_TARGET_ARCHITECTURE.md` sections 13e to 13h (dated 2026-12-10, newest).

Sources: `mini_mmo/Amann_Mini_MMO_V1/docs/` (HANDOFF.md dated 2026-11-27, HANDOFF_2026-11-22_ARCHIVED.md, CIRCULAR_DROP_OWNER_RESOLUTIONS.md, COMMAND_MENU_DESIGN_2026-11-28.md, R15_INTEGRATED_SORTIE.md, R14_MAP_DROP.md, WEATHER_AND_MARKET_R12.md).

Status key: IN RUNDOWN, CONFLICT (rundown or 13e-13h says something different), MISSING (not in rundown), SUPERSEDED (a later 13e-13h decision replaces it).

Server and build-history detail is skipped unless it states an owner rule.

---

## 1. HANDOFF.md (dated 2026-11-27)

| Item | Status | Source file and section | Note |
| :--- | :--- | :--- | :--- |
| Circular Drop is a closed team test slice: participants insert together, extract independently, and cannot start the next drop until everyone has finished and readied up. The persistent shared planet is the long-term game | MISSING | HANDOFF.md, "Current owner decisions", Game scope and round lifecycle (l.97) | Rundown has an open roster (sec 10) and a core loop (sec 1) but no round, lobby or ready-up lifecycle. |
| Required loop: orbit/lobby, dropship insertion, physical unloading, surface combat and mining, extraction, orbital settlement, next lobby. Orbit is menu-based; reuse the original orbital GUI | MISSING | HANDOFF.md, "Game scope" (l.98) | Rundown sec 1 core loop is orbit, drop, planet, climb back, station. No lobby reset, insertion or settlement step. |
| Unloading: unrestricted sequential, or one ship per 60 seconds with the first eligible at once. Physical exits, not flag changes. Ships still aboard are lost if the dropship is destroyed. Released ships are simulated independently. Touchdown is immediately vulnerable. Carrier loss destroys passengers still aboard | MISSING | HANDOFF.md, "Game scope" (l.99); "Prior physical deployment checkpoint" (l.25) | Rundown sec 4 says only that dropships carry small craft down and back. No unloading schedule and no aboard-loss rule. |
| Rooks provide mining. Not every hull mines; use a documented Rook-equipped test manifest. The earlier "every ship can salvage" claim was corrected to Rooks | IN RUNDOWN | HANDOFF.md, "Game scope" (l.100) | Rundown glossary and sec 4: a Rook is a Fighter that can mine. Sec 9: Rooks unload at a mining bay. The manifest choice is a test detail. |
| One ship controlled at a time. Switching is instant. Unattended ships keep their last heading | IN RUNDOWN | HANDOFF.md, "Game scope" (l.101) | Rundown sec 1 (the juggle, standing orders) and 13h (standing orders are the last order given). Instant switching and last-heading wording are not in the rundown. |
| Multi-ship command and AI control or shooting of ships | MISSING | HANDOFF.md, "Game scope" (l.101) | Handoff marks these deferred and a module candidate. Rundown sec 6 and 10 cover AI manning crew stations and AI stand-in players only. |
| Keep existing ship designs and silhouettes | MISSING | HANDOFF.md, "Game scope" (l.101) | Rule for the existing build, not in the rundown. Low priority for design. |
| Dropship departure opens buying, selling and building menu access while other ships keep playing. Menu access does not settle unextracted cargo, and it is not personal departure or next-round readiness | SUPERSEDED | HANDOFF.md, "Game scope" (l.102) | 13e: buying, selling and trading happen at stations. Rundown sec 9: not mid-battle. Handoff (2026-11-27) is older. |
| Personal extraction or abandonment ends return eligibility for that sortie. Abandonment self-destructs the remaining ships. Rescue is possible before abandonment. Self-destruct stays available. A pilot may stay with other ships and arrange rescue | MISSING | HANDOFF.md, "Game scope" (l.102) | Rundown sec 1 says climb back before energy or the window runs out. No extraction, abandonment or self-destruct rule. |
| Only ascent-capable ships extract themselves; other ships must be carried. No normal descent abort. Ascent can be aborted under player control to return to the surface. Expensive low-altitude hops and delivered energy are part of the design | MISSING | HANDOFF.md, "Radiation, weather, window and transition" (l.121) | Rundown has no carrying rule and no abort rule. |
| Unpowered ships crash and crystallise. Wrecks crystallise after the crash | IN RUNDOWN | HANDOFF.md, "Game scope" (l.103) | Rundown sec 3 crystals: out of energy means crash and crystallise; destroyed ship falls, then crystallises. |
| Depleted and remaining crystals stay at the location, and world consequences persist when the world is unattended | MISSING | HANDOFF.md, "Game scope" (l.103) | Rundown does not say that crystal depletion or world changes persist. Rundown sec 12.3 is open on crystal supply only. |
| Mining beam removes crystal health, strongest at the centre. Depleted crystals despawn. A full hold stops mining. Rook beams start enabled and can be switched off | MISSING | HANDOFF.md, "Mining, cargo and orbital settlement" (l.108) | Rundown sec 3 says crystals are gathered only on the ground. No beam, despawn or full-hold rule. |
| Wreck conversion: 50% of destroyed material value forms a mineral pool, applied once (a 100-value part gives 50 units). Do not halve it again. Do not count intact recovered items again as crystallised material | MISSING | HANDOFF.md, "Mining, cargo and orbital settlement" (l.109) | Owner-approved per handoff. Rundown sec 3 and 9 cover encased components and salvage only. Handoff says "minerals"; rundown says "crystal". Unclear whether they are one item. |
| Intact-part survival odds and natural-crystal tuning are not settled | IN RUNDOWN | HANDOFF.md, "Mining, cargo and orbital settlement" (l.109) | Rundown sec 12.3 and 12.28 are open on the same questions. |
| Cargo stays vulnerable in the carrying ship. Only successful extraction into orbit creates orbital holdings. Launch, menu access and mining claims do not. Orbital storage is finite and can be expanded. Overflow stays aboard the ship. Modes with no evacuation export no live assets | MISSING | HANDOFF.md, "Mining, cargo and orbital settlement" (l.110); "Latest docking" (l.9) | Rundown sec 9 says money and items count once saved. No extraction, holdings or overflow rule. |
| Contract allocation: contracts are checked first. Confirmed unencumbered cargo defaults to the extractor. A failed contract lookup is not proof that no contract exists. Physical custody, beneficiary and settlement recipient are kept separate | MISSING | HANDOFF.md, "Mining, cargo and orbital settlement" (l.111) | Not in rundown. |
| Docking another player's ship needs a request and acceptance. Docking, transfer equipment and physical jettison or pickup are separate transfer paths | MISSING | HANDOFF.md, "Mining, cargo and orbital settlement" (l.112) | Rundown sec 7 covers enemy boarders docking. No friendly docking request, jettison or pickup rule. |
| Ship-control permission is separate from commercial contracts and clan membership | MISSING | HANDOFF.md, "Mining, cargo and orbital settlement" (l.112) | Rundown sec 6 per-ship policy covers crew stations only (owner, teammate or invited). |
| Four radiation types. Matching core 100% effectiveness, adjacent 67%, opposite 34% | IN RUNDOWN | HANDOFF.md, "Radiation, weather, window and transition" (l.116) | Same numbers as rundown sec 3 and 13f (33% and 66% worse), written as effectiveness rather than penalty. |
| Core type can change in orbit. One ship-wide type at first; per-equipment variation reserved | MISSING | HANDOFF.md, "Radiation, weather, window and transition" (l.116) | Rundown sec 3 says a core has a colour. It does not say whether the type can be changed in orbit. |
| Beneficial penalties are half: examples 100 / 83.5 / 67%. Harmful halving of the 34% gives 17%, which the owner accepted and which must be visible. Full field-composition table is not approved | MISSING | HANDOFF.md, "Radiation, weather, window and transition" (l.118) | Rundown sec 3 has flat penalties only (13f). No halving rule. Handoff's note: the full field table is still open. |
| Native radiation plus only the earliest artificial field covering a location applies. The next-oldest field takes over when the first leaves. No additive stacking. Protection and recharge are separate effects. Field effects hit enemies. Recharge is for allies only, under supply access rules | MISSING | HANDOFF.md, "Radiation, weather, window and transition" (l.117) | Rundown has no artificial fields or emitters. |
| Terrain blocks radiation projection. No vertical projection. Hull rotation is faster than emitter gimbals; rates are configurable | MISSING | HANDOFF.md, "Radiation, weather, window and transition" (l.118) | Not in rundown. |
| Seams are dangerous. Storm severity changes interactions and events, not the base efficiency percentages | MISSING | HANDOFF.md, "Radiation, weather, window and transition" (l.119) | Rundown sec 3 covers seams as edges with danger margins. The storm-severity rule is not in the rundown. |
| Weather can create crystals | IN RUNDOWN | HANDOFF.md, "Radiation, weather, window and transition" (l.119) | Rundown sec 3 crystal rain. |
| Live weather is visible before and during descent. No player forecast at first | IN RUNDOWN | HANDOFF.md, "Radiation, weather, window and transition" (l.119) | Rundown sec 3: nobody can forecast the map; orbital feed shows storms. |
| Ship sensors, range, orientation and allied links govern contacts. Future relays and multicrew are modular | IN RUNDOWN | HANDOFF.md, "Radiation, weather, window and transition" (l.119) | Rundown sec 8: radar contacts and uplinks. Orientation is not in the rundown. |
| The outer shell is impassable except through the gateway opening made by a ring of stations. The gateway cannot be attacked. Atmospheric supply ships may fly sideways, then descend and drop supplies. This does not allow crossing the shell elsewhere | MISSING | HANDOFF.md, "Radiation, weather, window and transition" (l.120) | Rundown sec 3 says the gateway is fixed and the planet turns beneath it. No shell, station ring or attack rule. |
| Transition ships share the high-altitude plane | CONFLICT | HANDOFF.md, "Radiation, weather, window and transition" (l.120) | Rundown sec 3 and 13e: Transition is the mixed-radiation layer near the surface; dive bombers and strike craft fly there. Rundown and 13e are newer (2026-12-10), so they win. |
| Initial drop window: 20 minutes open, 20 minutes closed, planet rotating beneath. Later population-based windows are configurable. Circular Drop also needs a window | MISSING | HANDOFF.md, "Radiation, weather, window and transition" (l.122) | Rundown sec 1 and 3 describe a window that opens and closes as the target drifts across the ring. No timings. |
| Pause the planet and window clock only for the approved authoritative or weather failure. Diagnostics and recovery continue | MISSING | HANDOFF.md, "Radiation, weather, window and transition" (l.122) | Not in rundown. |
| Normal descent needs its own visual and design approval. The simplified presentation is not the final one | MISSING | HANDOFF.md, "Radiation, weather, window and transition" (l.122) | Rundown sec 3 and open question 5 say the existing descent must be checked first. No approval step. |
| Contracts are server-side and live, with versioned terms, visible milestones and simple explanations; advanced terms stay available. Colour coding also needs text or icons. The existing contract-concepts preview is exploratory, not a service | MISSING | HANDOFF.md, "Contracts, delivery and insurance" (l.126) | Rundown sec 2 has data-driven contracts. No versioning rule. Colour-plus-text rule not in rundown. |
| Procurement: the requester buys and reserves real stock now, assigns a pilot and grants pickup rights on those lots only, never general account access. Primary, secondary and tertiary substitutes, budget and capacity are explicit terms. Replaces deposit-funded supplier shopping | MISSING | HANDOFF.md, "Contracts, delivery and insurance" (l.127) | Rundown sec 9 covers player market listings only. |
| Delivery area is set in the contract, not a moving unit | IN RUNDOWN | HANDOFF.md, "Contracts, delivery and insurance" (l.128) | Rundown sec 2 delivery area; 13g: delivery point is an area set in the contract. |
| Delivery method, quantity, area, deadlines and heavy-cargo limits are contract terms. A valid airdrop completes at release inside the agreed area. Recipient absence, death or a missed catch does not reverse a release-based delivery. Heavy cargo may need landing and unloading. The pilot must accept destination amendments | MISSING | HANDOFF.md, "Contracts, delivery and insurance" (l.128) | Rundown sec 2 has delivery terms in general. Airdrop release completion, heavy-cargo landing and amendments are not in it. |
| Single-load delivery fee is all-or-nothing for a genuine tracked attempt, even if it fails. No cargo-percentage proration. Exact unsuccessful-attempt test, approach threshold and fee-release timing are open | MISSING | HANDOFF.md, "Contracts, delivery and insurance" (l.129) | Rundown sec 2 has refund rules on failure as open. 13f says refund rules depend on the contract's terms, so an all-or-nothing fee is a default to confirm, not a settled rule. |
| Ship-loss insurance: compensation grows with progress toward the delivery target. 25% and 75% are examples of a configurable coverage type, not automatic cash at milestones. Keep delivery fee, ship reimbursement, cargo risk and completion separate. The requester sets a coverage cap that the pilot accepts. Progress measure, loss eligibility, anti-farming and funding are versioned policies | MISSING | HANDOFF.md, "Contracts, delivery and insurance" (l.130) | Rundown sec 9 lists insurance only as an undesigned idea. Handoff's detail is new. |
| Guaranteed energy in an accepted contract may override reserve controls but cannot create energy | MISSING | HANDOFF.md, "Contracts, delivery and insurance" (l.131) | Not in rundown. |
| Cumulative supply tiers using squad, faction, clan and allies | MISSING | HANDOFF.md, "Contracts, delivery and insurance" (l.131) | Not in rundown. |
| "Fleet" means clan in social policy. Legacy personal-fleet wire names need mapping, not blind renaming | IN RUNDOWN | HANDOFF.md, "Contracts, delivery and insurance" (l.131) | Rundown sec 1: fleet action is with your clan. Wire-name mapping is a build detail. |
| Separate on-planet mining and building carrier mode: no orbit, parked, not Circular Drop, and its test assets cannot enter the live economy | MISSING | HANDOFF.md, "Game scope" (l.104) | Rundown has no parked modes. Sec 12.32 lists beat and turn modes as unknown. |
| Directional Front is a separate game (later owner clarification). Radiant Warfront is tied to the project's earlier vision | MISSING | HANDOFF.md, "Game scope" (l.104) | Not in rundown. Handoff says its earlier claim that the names are identical is superseded. |
| Two combat workers are a regression fixture, not a maximum. Combat, cargo and service workers scale independently. Player count is independent of worker count | IN RUNDOWN | HANDOFF.md, "Bus-first module and worker responsibilities" (l.137) | Rundown sec 11: coordinator adds workers under load; nothing hard-coded; no bottleneck service. |
| Service boundaries: gateway, conductor, cargo workers, weather clock, contracts workers, inventory and settlement, client, diagnostics | IN RUNDOWN | HANDOFF.md, "Bus-first module and worker responsibilities" (l.139) | Rundown sec 11 and the glossary name the same roles. The one-writer-per-ledger rule is an implementation detail. |

---
## 2. HANDOFF_2026-11-22_ARCHIVED.md (dated 2026-11-22; older than HANDOFF.md of 2026-11-27)

| Item | Status | Source file and section | Note |
| :--- | :--- | :--- | :--- |
| Juggling: you steer only one ship at a time, so the skill is choosing which ship gets attention | IN RUNDOWN | HANDOFF_2026-11-22_ARCHIVED.md, "1. What the game is" (l.19-20) | Rundown sec 1 (the juggle). |
| Fractal fleets: a leader flies a few large ships, each carrying a captain's wing of medium ships, each carrying a pilot's wing of small ships | IN RUNDOWN | ARCHIVED, sec 1 (l.21-23); sec 7 decision 26 | Rundown sec 9 and glossary. "Medium" is the Frigate class (13e fleet doctrine), so the rundown's Frigate wing matches. |
| Fleet mechanics: rally points, hangars and evacuation, shields as equipment, agency | MISSING | ARCHIVED, sec 7 decision 26 (l.235-236) | Rundown has leash and tether (sec 8) and a hangar zone as an undesigned idea (sec 4). No rally points, evacuation or agency. |
| Four radiation types on a colour wheel: cinder, bloom, brine, halo | IN RUNDOWN | ARCHIVED, sec 1 (l.25-26) | Rundown glossary and sec 3. |
| Weather fronts move radiation zones; dropships; descent onto a live shared map; extraction with loot; salvage | IN RUNDOWN | ARCHIVED, sec 1 (l.25-28) | Rundown sec 1, 3, 4 and 9. |
| Tetris-style part grid for loadouts | IN RUNDOWN | ARCHIVED, sec 1 (l.27-28) | Rundown sec 4: parts have real shapes on a square tile grid. |
| Radiant Warfront, Directional Front and Amann Assault are all one game | CONFLICT | ARCHIVED, sec 1 (l.11-12) | HANDOFF.md (2026-11-27), "Game scope": the later owner clarification says Directional Front is a separate game, and that this claim is superseded. Rundown is silent on names. |
| Fixed 30 Hz tick (about 33 ms) | CONFLICT | ARCHIVED, sec 4.1 (l.115) | Rundown sec 11: each tick is 75 ms (rundown is newer, 2026-12-10). The MassDrift summary in sec 11 (l.314) quotes a 400 ms tick, which is a different game's figure. Server timing is build detail, but a number is flagged. |
| Deterministic battle: same seed and same commands give the same battle | IN RUNDOWN | ARCHIVED, sec 4.1 (l.115-116) | Rundown sec 5: damage is deterministic and never depends on who is watching. |
| Battle modes: skirmish (7v7), carrier, stress (100 to 1,000 ships), fleet (draft and timed deploys), tutorial | MISSING | ARCHIVED, sec 4.1 (l.131-132) | Rundown names no modes. Fleet Battle is covered in its own row below. |
| Beat mode (music time slices with planning screen) and turn mode (planned, not started) | IN RUNDOWN | ARCHIVED, sec 6 (l.209-220); sec 7 decisions 20-21 (l.231) | Rundown sec 12.32 lists beat and turn mode as older ideas with unknown status. |
| Fleet Battle: draft a fleet, name, colour and pattern generator, timed deploys; each player fights with their drafted fleet | MISSING | ARCHIVED, sec 4.1 (l.124, 132); sec 6 (l.214); decision 23 (l.233) | Not in rundown. Rundown has fleet action only as "play with your clan" (sec 1). |
| Eight players in one battle: ships are dealt out between a side's players, and you fly only ships you own | IN RUNDOWN | ARCHIVED, sec 4.1 (l.122-124); decision 23 | Rundown sec 1 (each player owns a fleet) and sec 10 (open roster). |
| Auto-firing guns with arc-entry locks | IN RUNDOWN | ARCHIVED, sec 4.1 (l.133); decision 12 | Rundown sec 5 arc-entry lock. |
| Missiles, rockets and torpedoes fired through a hold-and-release lock mini-game | MISSING | ARCHIVED, sec 4.1 (l.133-134); sec 6 (l.211) | Rundown sec 5 has guided weapons only. Built in the prototype but syntax-checked only. |
| Lock is 100% inside the health ring and 1% at catch distance 55; silent torpedoes until active; enemy reticles; torpedo search cones | MISSING | ARCHIVED, sec 6 (l.212-213) | Numbers and rules are not in the rundown. Built, untested. |
| Weather effects on ships are OFF (owner's call): zones are look and feel only, and weather affects only the lowest layer | CONFLICT | ARCHIVED, sec 4.3 (l.166-167); decision 22 (l.232) | Rundown sec 3 and 13f/13g: radiation drains energy and reduces weapon damage and shield efficiency. Rundown is newer (2026-12-10). The "off" was the November build state, not a design rule. |
| Weather model: Jupiter-like gas bands, gas parcels with cohesion, repulsion and wind | IN RUNDOWN | ARCHIVED, sec 4.3 (l.158-160) | Rundown sec 3: Band Lab. Same model family under a different name. |
| Weather v12 spec: 10 named pair-event matrix, gas weight, pressure wind (never received) | MISSING | ARCHIVED, sec 8 (l.249-250); sec 11 (l.340-341) | Not in rundown. Rundown sec 12.1 and 12.3 are open on weather but do not mention the pair-event matrix. |
| Early design calls 1-15: descent energy bank; battery and shield tracks; part grid shapes; IFF and friendly fire; artillery; camera modes; multiplayer salvage; live-map descent; arc-entry locks | IN RUNDOWN | ARCHIVED, sec 7 decisions 1-15 (l.226-229) | Rundown covers each (sec 3, 4, 5, 8 and 9). Energy pool in batteries, IFF, artillery landing circles and camera modes are all there. |
| Shield crowding | MISSING | ARCHIVED, sec 7 decisions 1-15 (l.226-227) | Named as an early call, not in the rundown. |
| Weighted-random parts | MISSING | ARCHIVED, sec 7 decision 14 (l.228) | Not in rundown. |
| Capitals act as dropships with weak points | MISSING | ARCHIVED, sec 7 decision 13 (l.228) | Rundown calls the dropship a Frigate (sec 4) but has no weak points. |
| Turning radius and APM-matched AI | MISSING | ARCHIVED, sec 7 decisions 14-15 (l.228-229) | Not in rundown. |
| Ships never stall | MISSING | ARCHIVED, sec 7 decision 18 (l.230) | Not in rundown. Rundown only says unpowered ships crash (sec 3). |
| MMO-ready architecture for thousands of players | IN RUNDOWN | ARCHIVED, sec 7 decision 19 (l.230); sec 1 (l.21) | Rundown sec 1 and sec 11 (build for the final MMO). |
| Scaling option B (location cells with hand-off) and option C (fleet trackers that merge in engagements) | MISSING | ARCHIVED, sec 7 decision 24 (l.233-234) | Rundown adopts option A (MassDrift-style shards by player, sec 11) and is silent on B and C. |
| Contracts and negotiation | MISSING | ARCHIVED, sec 7 decision 27 (l.237) | Rundown has contracts (sec 2) but no negotiation step. |
| Hiring market, rescue alerts in yellow and red, and blind bids | MISSING | ARCHIVED, sec 7 decision 28 (l.237-238) | Rundown sec 9 lists rescue alerts only as an undesigned idea, with no colours or bids. Hiring market is absent. |
| REP: hidden tracks, slow movement, weighted votes, badges and history, REP-gated commanding, Level from XP | IN RUNDOWN | ARCHIVED, sec 7 decision 29 (l.238-240) | Rundown sec 9 (REP tracks, badges and history, weighted votes, commanding needs REP, Level from mission XP). |
| REP investigations, visible Command, rough bands, and "Material" | MISSING | ARCHIVED, sec 7 decision 29 (l.238-240) | Not in rundown. "Material" is not defined in the archive. |
| Ship sizes, roles and part customisation | IN RUNDOWN | ARCHIVED, sec 7 decision 30 (l.240) | Rundown sec 4 (size classes, roles, parts). Owner later fixed the naval class list (13g). |
| Placeholder ship names: NEEDLE, ANVIL, MANTA, BULWARK, HARPOON, HIVE, QUIVER | MISSING | ARCHIVED, sec 8 (l.248-249) | Not in rundown. Rundown names classes, not ships. HIVE is a carrier type in 13g. |
| Open design questions: REP gates besides commanding; what Level unlocks; exact size classes and counters; how much more of the map bigger ships see | IN RUNDOWN | ARCHIVED, sec 8 (l.246-248) | Rundown 12.30 (REP gates, Level, prices), 12.10 (class sizes), 12.7 (ships above a set size always visible). |
| Descent minigame (part-grid builder plus descent) | MISSING | ARCHIVED, sec 3 code map, 06-descent (l.96) | Rundown sec 3 describes the descent flow but not a minigame. |
| Dropship battery clock, harvesters and loot | IN RUNDOWN | ARCHIVED, sec 3 code map, 05-extraction (l.95) | Rundown sec 3 and 13h (dropships must save energy to punch through Transition). |
| Hired AI groups with timed orders | MISSING | ARCHIVED, sec 3 code map, 09-command (l.98) | Rundown sec 10 covers AI stand-in players and sec 13h covers standing orders. Timed orders are not in the rundown. |
| Owner's design inspirations: OpenFront, Line War, War of Dots, Kohan; squadron-commander concept with simultaneous planning and energy and wing states | MISSING | ARCHIVED, sec 11 (l.336-338) | Reference material; not in rundown. |

---
## 3. CIRCULAR_DROP_OWNER_RESOLUTIONS.md (owner rulings after the EGM review; undated, section-tagged CD-...)

| Item | Status | Source file and section | Note |
| :--- | :--- | :--- | :--- |
| CD-DISCONNECT-01: a disconnected player's ships stay in the world and follow unattended-flight rules | MISSING | CIRCULAR_DROP_OWNER_RESOLUTIONS.md, CD-DISCONNECT-01 (l.7) | Rundown has no disconnect rule. Unattended ships keep their last heading (HANDOFF; 13h standing orders). |
| Reconnect regains control under the personal-exit rule; reconnecting does not authorise a new drop after personal departure; no duplicate ships, actors or cargo on reconnect | MISSING | CD-DISCONNECT-01 (l.8, l.18, l.21) | Not in rundown. |
| Disconnecting never automatically abandons or destroys ships. A connection loss is not an abandon command | MISSING | CD-DISCONNECT-01 (l.9, l.13) | Not in rundown. Rundown sec 1 has no abandonment rule. |
| A disconnected participant whose ships are all extracted or destroyed stops blocking the next-round readiness check. This does not auto-enrol or ready them | MISSING | CD-DISCONNECT-01 (l.10) | Not in rundown. |
| Cargo settlement, receipts and pending obligations continue independently of disconnection or readiness retirement | MISSING | CD-DISCONNECT-01 (l.11) | Not in rundown. |
| Separate fields for connection, current-sortie participation, physical ship state, settlement and next-round readiness. Remaining players must still finish and explicitly ready up | MISSING | CD-DISCONNECT-01 (l.13) | Rundown sec 1 and HANDOFF (round lifecycle) describe readiness but not these separate states. |
| CD-RADIATION-01: all participants start in the same native radiation type | MISSING | CD-RADIATION-01 (l.35) | Rundown sec 3 says a ship has one core type but not that all start in the same type. |
| Native/core efficiency: 100% matching, 67% adjacent, 34% opposite, in the four-type ordering | IN RUNDOWN | CD-RADIATION-01 (l.36) | Same numbers as rundown sec 3 and 13f (33% and 66% worse), written as effectiveness. |
| Extraction window: 20 minutes open, then 20 minutes closed | MISSING | CD-RADIATION-01 (l.37) | Same as the HANDOFF window row. Rundown gives no timings. |
| Artificial protection and recharge emitters deferred from the initial slice. Long-term architecture still includes them | MISSING | CD-RADIATION-01 (l.38) | Rundown has no emitters. Scope deferral only. |
| Approved orbital-arrival validation and coordinated planet and window pause still apply. Starting ascent does not establish successful extraction | MISSING | CD-RADIATION-01 (l.39) | Not in rundown. Pause rule is in HANDOFF (window row). |
| CD-CARGO-BUS-01: cargo changes, reservations, transfers, destruction and extraction are tracked through the bus and durably recorded. Clients request actions and cannot assert quantities, custody or extraction | MISSING | CIRCULAR_DROP_OWNER_RESOLUTIONS.md, CD-CARGO-BUS-01 (l.47) | Rundown sec 9 covers value safety at a general level only. The client-cannot-assert rule is not written there. |
| Value safety: money and items count only once saved, each with a unique id; duplicates are rejected; pending items cannot be used | IN RUNDOWN | CD-CARGO-BUS-01 (l.51-52) and CD-OVERFLOW-01 (l.69); rundown sec 9 | Rundown sec 9 "Value safety" states the same rule. |
| Serialised reservations: competing stock or capacity claims cannot both spend the same cargo. Source and destination custody cannot both make it spendable | IN RUNDOWN | CD-CARGO-BUS-01 (l.52); rundown sec 9 | Covered by the value-safety rule (sec 9). The reservation mechanics are build detail. |
| High-frequency ship motion stays with combat owners. Contract evaluation is a separate event-driven module and not a per-frame dependency | IN RUNDOWN | CD-CARGO-BUS-01 (l.56); rundown sec 2 and sec 11 | Rundown sec 2: contracts service reads recorded history after the fact; nothing runs on workers or conductor. |
| Retries with the same identifier return one result, never an extra grant. Crash or lost reply must not double-credit | IN RUNDOWN | CD-CARGO-BUS-01 (l.51); CD-OVERFLOW-01 (l.69); rundown sec 11 | Rundown sec 11: after a crash, value services check the hot log so nothing applies twice. |
| Extraction succeeds even when orbital storage is full. Excess cargo stays in the extracted ship's hold (within its capacity). It is not duplicated into station storage or discarded. No hidden overflow container | MISSING | CIRCULAR_DROP_OWNER_RESOLUTIONS.md, CD-OVERFLOW-01 (l.65-66, l.74) | Owner-approved overflow ruling. Rundown has no extraction or orbital storage rule. |
| The player may sell eligible retained cargo, free station space or expand storage before unloading. Contract entitlement and confirmed-settlement checks still apply | MISSING | CD-OVERFLOW-01 (l.67) | Rundown sec 9 says buying and selling happen at stations. The overflow sell-then-unload path is not in the rundown. |
| Unconfirmed extraction cannot be spent | IN RUNDOWN | CD-OVERFLOW-01 (l.67); rundown sec 9 | Rundown sec 9: pending items cannot be used. |
| Pending extraction, disconnect or service recovery keeps custody. A retry returns the original result and does not credit the cargo again | IN RUNDOWN | CD-OVERFLOW-01 (l.69); rundown sec 9 and sec 11 | Rundown sec 11: after a crash, value services check the hot log so nothing applies twice. |
| Example: station at 990 of 1,000 with 60 units extracted. At most 10 units enter station storage and at least 50 stay aboard. No loss, no capacity overrun | MISSING | CD-OVERFLOW-01 acceptance case 1 (l.73) | Worked example of the overflow ruling. Automatic or explicit unloading is a UI choice, not fixed here. |

---
## 4. COMMAND_MENU_DESIGN_2026-11-28.md (owner decisions through 2026-11-28)

| Item | Status | Source file and section | Note |
| :--- | :--- | :--- | :--- |
| Global navigation, exact order: Home, Hangar, Market, Manifest, Contracts, Fleet, Descent | MISSING | COMMAND_MENU_DESIGN_2026-11-28.md, "Approved screen ownership" (l.7) | Rundown has no screen or navigation design. |
| One shared rust-coloured planet behind the command pages, with four-type radiation cells following the authoritative weather service. Honour reduced motion | MISSING | COMMAND_MENU_DESIGN (l.7) | Not in rundown. |
| Home: news, updates, recruiting ads, fleet or player of the week, achievements | MISSING | COMMAND_MENU_DESIGN (l.11) | Not in rundown. |
| Hangar: owned ships, repair, sale, layouts, customisation, internal and external editor; generic hardpoints per hull type (weapons, hatches); zoomable hull grid | IN RUNDOWN | COMMAND_MENU_DESIGN (l.12) | Rundown sec 4 (garage builds, tile grid, parts) and sec 6 (interiors on the builder grid). Hardpoints per hull type are not in the rundown. |
| Hangar filters and loadout checks: colour-coded neighbour boons and nerfs, loadout stats, weight and capacity checks | IN RUNDOWN | COMMAND_MENU_DESIGN (l.12) | Rundown sec 4 neighbour rules give pros and cons. Weight and capacity checks are not in the rundown (MISSING; add as part of the hardpoint row if needed). |
| Market: buy and sell ships and components; compare item types; randomised unique attributes, condition, requirements and faction restrictions | IN RUNDOWN | COMMAND_MENU_DESIGN (l.13) | Rundown sec 9 (market at orbital stations, player listings) and sec 4 (condition percentage). Randomised unique attributes and faction restrictions are not in the rundown (MISSING). |
| Manifest: personal cargo and storage with finite capacity that can be upgraded; holds raw crystals, encased components and materials, not ordinary equipment or ships; overflow stays aboard | MISSING | COMMAND_MENU_DESIGN (l.14, l.21) | Rundown sec 9 covers items and item history only. Finite and upgradeable storage is not in the rundown. Overflow rule is in CIRCULAR_DROP_OWNER_RESOLUTIONS (CD-OVERFLOW-01). |
| Internal serial provenance is not promoted to users; no player-facing provenance headline | MISSING | COMMAND_MENU_DESIGN (l.14, l.25) | Rundown sec 9 says items record origin and holders, but says nothing about showing it to players. |
| Contracts vs Missions, and individual vs fleet | IN RUNDOWN | COMMAND_MENU_DESIGN (l.15) | Rundown glossary and sec 1 (contract = job with strangers; mission = under or over command). |
| Contract filters: type, area, pay, distance from the orbital window, priority, requirements based on the current hangar, faction or nation source, and time windows (now, within 4 hours, next day, next week) | MISSING | COMMAND_MENU_DESIGN (l.15) | Not in rundown. |
| Mission creation from the Contracts and Fleet screens | MISSING | COMMAND_MENU_DESIGN (l.15) | Consistent with 13h (missions created by high-leadership players, with rank-set quotas). The creation entry points are not in the rundown. |
| Fleet screen: recruit and hire players and fleets by fee; visible REP bands; ships, level and availability; pending missions, roster and ship directory | MISSING | COMMAND_MENU_DESIGN (l.16) | Rundown sec 9 covers fleet pay in general (leaders pay players below them). Hiring by fee and the directory are not in the rundown. |
| Visible REP bands shown when hiring | CONFLICT | COMMAND_MENU_DESIGN (l.16) | Rundown sec 9: REP tracks are hidden; others see only badges and plain history. Rundown (2026-12-10) is newer than this 2026-11-28 screen design, so badges win. The archive (sec 7, decision 29) and this screen both mention rough bands. |
| Fleet shared storage and treasury; leadership-set tax rate; taxes visible on the fleet | MISSING | COMMAND_MENU_DESIGN (l.16, l.21) | Not in rundown. Rundown 12.31 leaves fleet pay open. Exact taxable revenue and effective-date rules are open here too. |
| Fleet-owned ships require a minimum configured rank, not ownership. Member-owned ships stay distinct. Fleet storage is distinct from personal storage | MISSING | COMMAND_MENU_DESIGN (l.16, l.21) | Not in rundown. Rank hierarchy and temporary exceptions are proposals here. |
| Descent screen: final verification, equipment, destination, orbital window, radiation compatibility and readiness | MISSING | COMMAND_MENU_DESIGN (l.17) | Rundown sec 1 and 3 describe the landing ring and window but not a pre-drop checklist screen. |
| Factions and nations: physical station presence, distinct ships and components, technology access through reputation, possible crystal-infusion specialisations. Public stations stay protected | MISSING | COMMAND_MENU_DESIGN (l.22) | Not in rundown. Rundown names no factions or nations. Exploratory. |
| Physical possession is not an authorisation grant. Never add restrictions that break existing salvage without explicit design approval | MISSING | COMMAND_MENU_DESIGN (l.22) | Owner rule. Not in rundown. |
| Ancient crystals grow in value over time and become sought-after faction and fleet objectives, with multi-role contracts and major battles | MISSING | COMMAND_MENU_DESIGN (l.23) | Rundown has crystals as a resource only (sec 3). Exploratory. |
| Crystal-encased components gain traits through elapsed exposure; age is recorded with server time. Exact ageing and infusion mechanics are exploratory | MISSING | COMMAND_MENU_DESIGN (l.23) | Rundown sec 3 covers encasement in wrecks but not ageing or traits. |
| Crystal core types influence radiation type | IN RUNDOWN | COMMAND_MENU_DESIGN (l.23) | Rundown glossary: a crystal core has a colour, which is its radiation type. |
| Real-money acceleration is not approved for implementation. Paying to gain power faster would disadvantage non-payers. Equal gameplay acquisition must be preserved | MISSING | COMMAND_MENU_DESIGN (l.23) | Owner stance. Not in rundown. |
| BattleTech-style competitive mission pledges: minimal resources (ships, mass, cost, time), completion-verified recognition, and consequences for reinforcements or failure | MISSING | COMMAND_MENU_DESIGN (l.24) | Exploratory. Not in rundown. Faction rules, scoring, rankings and monetisation are out of this release. |
| Do not expose hidden exact REP. Keep reliability, visible command outcomes, faction standing and possible honour metrics as separate tracks | MISSING | COMMAND_MENU_DESIGN (l.24) | Rundown sec 9 has hidden REP tracks but not these separate tracks. |
| Ship views show permission-relevant capability without exposing private or enemy information | MISSING | COMMAND_MENU_DESIGN (l.21) | Not in rundown. |

---

## 5. R15_INTEGRATED_SORTIE.md (dated 2026-11-24)

| Item | Status | Source file and section | Note |
| :--- | :--- | :--- | :--- |
| Launch by clicking the planetary map: the game starts descent directly, with no orbital alignment, and the camera goes from 100x to 1x | CONFLICT | R15_INTEGRATED_SORTIE.md, "How to start on Windows" step 5 (l.11) | Rundown sec 1 and 3: drop through the orbital gateway; pick a drop point on the landing ring. Rundown is newer (2026-12-10). R15 is a test build that bypasses orbit. |
| Descent: steer with A/D, arrow keys or slider; uses existing descent energy, turbulence and hull rules | IN RUNDOWN | R15 (l.11); "Integration accomplished" (l.34-36) | Rundown sec 4 (energy spent on manoeuvres) and sec 3 (dropships descend against wind). |
| Mining cutter and drone salvage run tied to a sortie; harvest can only package material actually recovered; needs motion; server checks energy and hold capacity | MISSING | R15 (l.12, l.37) | Rundown sec 9 covers salvage and crystals. The cutter and drone mechanics and motion check are not in the rundown. |
| Recovered crystals packed after a run that yields at least one | MISSING | R15 (l.12) | Build step. Rundown sec 3 covers crystals gathered on the ground only. Low priority. |
| Blue fighters: select one and order a direction on the map; dodge and refocus | IN RUNDOWN | R15 (l.12) | Rundown sec 1 (juggle) and 13h (you give your own ship a direction; standing orders). |
| Launch extraction, then Dock and credit cargo; optional commodity sales give test credits only | MISSING | R15 (l.12); "Integration accomplished" (l.39) | Docking and extraction rules are missing from the rundown (see HANDOFF.md extraction rows). Test credits are build detail, not the Amann. |
| Abandoned sortie creates a wreck; safe extraction returns original items with recorded ship condition and recovered cargo | MISSING | R15 (l.39) | Rundown sec 3 covers crash and crystallise; it does not cover abandonment creating a wreck or recording condition on return. |
| Wreck retrieval requires physical proximity to the drop region | MISSING | R15 (l.38); "Scope boundaries" (l.44) | Rundown sec 9 covers salvage, not a proximity rule. The build uses angular drop location as a stand-in. |
| Weather effects: surface energy drain and combat weather modifiers, sampled at the mission target; each can be turned off | IN RUNDOWN | R15 (l.36); module switches (l.22) | Rundown sec 3 (radiation drains energy) and sec 4 (energy spent on radiation outside the core type). Module switches are operator controls, not design. |
| Rescue alerts as local drafts only; no live rescue matchmaking | MISSING | R15 (l.23, l.44) | Rundown sec 9 has rescue alerts as an undesigned idea only. |
| Not yet built (roadmap): 8,000-player capacity at 75 ms, shared live weather tiles, three combat layers, multiplayer boarding and interiors, merc contracts, REP and reviews and tribunals, social journalism, fractional fleet hiring, full ship builder with thermal and crew damage, real player markets | MISSING | R15, "Scope boundaries" (l.44) | Rundown has the 75 ms tick (sec 11), three planes (sec 3), boarding (sec 7), fractal fleets (sec 9) and REP (sec 9). Not in the rundown: the 8,000-player target, reviews, tribunals and social journalism. |
| Preview combat is a tiny seeded encounter on a 2D map overlay, not the full fleet battle | MISSING | R15 (l.44) | Build status only. Listed here so the 2D preview is not taken as design. |

---
## 6. R14_MAP_DROP.md (dated 2026-11-24)

| Item | Status | Source file and section | Note |
| :--- | :--- | :--- | :--- |
| Click anywhere on the flat top-down planetary map to drop. This commits the manifest, reserves items, sets the landing coordinates and starts descent at once. No rotating globe, no orbit, no alignment, no separate launch button | CONFLICT | R14_MAP_DROP.md, "New experience" (l.8) | Rundown sec 1 and 3: drop through the fixed orbital gateway and pick a drop point on the landing ring, with the planet turning beneath. Rundown is newer (2026-12-10). This is a build that bypasses orbit. |
| Descent view at 100x wide, zooming continuously to 1x at landing; ship drift shows lateral course error; the marker shows the intended landing point | MISSING | R14 (l.9) | Rundown sec 8 says the default view is wider than StarCraft and players can zoom in. The 100x to 1x descent zoom is not in the rundown. |
| Descent steering uses the existing energy, turbulence and hull rules | IN RUNDOWN | R14 (l.10) | Rundown sec 4 (energy spent on manoeuvres); sec 3 (dropships descend against wind). |
| Starter loadout: fighter, harvester and optional energy cargo loaded at the station | MISSING | R14 (l.7) | Build starting state. Not in the rundown. |

---

## 7. WEATHER_AND_MARKET_R12.md (dated 2026-11-23)

| Item | Status | Source file and section | Note |
| :--- | :--- | :--- | :--- |
| Four radiation types, deterministic by target coordinates, mission seed and tick. Front visuals use the same planetary model | IN RUNDOWN | WEATHER_AND_MARKET_R12.md, "Implemented in this release" (l.11) | Rundown sec 3 (one planetary weather simulation; rad map that everyone is judged against). Determinism by coordinate is a build detail. |
| Zone-dependent radiation drain during surface operations and evacuation | IN RUNDOWN | R12, "Implemented" (l.12) | Rundown sec 3 "What radiation does to a ship" (energy drain). |
| Zone-dependent mining-energy costs | MISSING | R12, "Implemented" (l.12) | Rundown sec 3 covers radiation effects on energy, not mining cost. |
| Optional support equipment halves most radiation drain; optional mining equipment reduces harvest cost | MISSING | R12, "Implemented" (l.12) | Not in rundown. |
| Crystals and salvage sold at the station only (test market: 24 and 32 test credits per unit; no cash value, tax, REP, contracts or market orders) | IN RUNDOWN | R12, "Implemented" (l.13) | Rundown sec 9: buying and selling happen at orbital stations, not mid-battle. Prices are test values, not design. |
| Extraction windows controlled by a forecast (next step, "forecast-controlled extraction windows") | CONFLICT | R12, "Limitations and next architecture step" (l.26) | Rundown sec 3 defines the window by planet rotation, and says players cannot forecast the weather. Rundown is newer (2026-12-10). |
| Wreck salvage is a record selection and settlement, not physical towing (limitation) | MISSING | R12, "Limitations" (l.26) | Rundown sec 9 has salvage and wreckage. Physical towing is not described. |

---
## Counts by status

| Status | Rows |
| :--- | :--- |
| IN RUNDOWN | 47 |
| CONFLICT | 8 |
| MISSING | 97 |
| SUPERSEDED | 1 |
| Total rows | 153 |

Left out on purpose: server and networking detail (tick scheduling, dead reckoning, gzip, bus subjects, recovery streams, module internals), build history and test results, measured numbers, test acceptance cases (except where they state a rule), and the owner's working conventions (ARCHIVED sec 9: one question at a time, no test runs unless asked, DECISIONS.md log). Rows that show a number the rundown does not have (for example the 20/20 window) are MISSING, not IN RUNDOWN.

## MISSING and CONFLICT items

- **MISSING:** Circular Drop is a closed team test slice: participants insert together, extract independently, and cannot start the next drop until everyone has finished and readied up. The persistent shared planet is the long-term game. Source: HANDOFF.md, "Current owner decisions", Game scope and round lifecycle (l.97)
- **MISSING:** Required loop: orbit/lobby, dropship insertion, physical unloading, surface combat and mining, extraction, orbital settlement, next lobby. Orbit is menu-based; reuse the original orbital GUI. Source: HANDOFF.md, "Game scope" (l.98)
- **MISSING:** Unloading: unrestricted sequential, or one ship per 60 seconds with the first eligible at once. Physical exits, not flag changes. Ships still aboard are lost if the dropship is destroyed. Released ships are simulated independently. Touchdown is immediately vulnerable. Carrier loss destroys passengers still aboard. Source: HANDOFF.md, "Game scope" (l.99); "Prior physical deployment checkpoint" (l.25)
- **MISSING:** Multi-ship command and AI control or shooting of ships. Source: HANDOFF.md, "Game scope" (l.101)
- **MISSING:** Keep existing ship designs and silhouettes. Source: HANDOFF.md, "Game scope" (l.101)
- **MISSING:** Personal extraction or abandonment ends return eligibility for that sortie. Abandonment self-destructs the remaining ships. Rescue is possible before abandonment. Self-destruct stays available. A pilot may stay with other ships and arrange rescue. Source: HANDOFF.md, "Game scope" (l.102)
- **MISSING:** Only ascent-capable ships extract themselves; other ships must be carried. No normal descent abort. Ascent can be aborted under player control to return to the surface. Expensive low-altitude hops and delivered energy are part of the design. Source: HANDOFF.md, "Radiation, weather, window and transition" (l.121)
- **MISSING:** Depleted and remaining crystals stay at the location, and world consequences persist when the world is unattended. Source: HANDOFF.md, "Game scope" (l.103)
- **MISSING:** Mining beam removes crystal health, strongest at the centre. Depleted crystals despawn. A full hold stops mining. Rook beams start enabled and can be switched off. Source: HANDOFF.md, "Mining, cargo and orbital settlement" (l.108)
- **MISSING:** Wreck conversion: 50% of destroyed material value forms a mineral pool, applied once (a 100-value part gives 50 units). Do not halve it again. Do not count intact recovered items again as crystallised material. Source: HANDOFF.md, "Mining, cargo and orbital settlement" (l.109)
- **MISSING:** Cargo stays vulnerable in the carrying ship. Only successful extraction into orbit creates orbital holdings. Launch, menu access and mining claims do not. Orbital storage is finite and can be expanded. Overflow stays aboard the ship. Modes with no evacuation export no live assets. Source: HANDOFF.md, "Mining, cargo and orbital settlement" (l.110); "Latest docking" (l.9)
- **MISSING:** Contract allocation: contracts are checked first. Confirmed unencumbered cargo defaults to the extractor. A failed contract lookup is not proof that no contract exists. Physical custody, beneficiary and settlement recipient are kept separate. Source: HANDOFF.md, "Mining, cargo and orbital settlement" (l.111)
- **MISSING:** Docking another player's ship needs a request and acceptance. Docking, transfer equipment and physical jettison or pickup are separate transfer paths. Source: HANDOFF.md, "Mining, cargo and orbital settlement" (l.112)
- **MISSING:** Ship-control permission is separate from commercial contracts and clan membership. Source: HANDOFF.md, "Mining, cargo and orbital settlement" (l.112)
- **MISSING:** Core type can change in orbit. One ship-wide type at first; per-equipment variation reserved. Source: HANDOFF.md, "Radiation, weather, window and transition" (l.116)
- **MISSING:** Beneficial penalties are half: examples 100 / 83.5 / 67%. Harmful halving of the 34% gives 17%, which the owner accepted and which must be visible. Full field-composition table is not approved. Source: HANDOFF.md, "Radiation, weather, window and transition" (l.118)
- **MISSING:** Native radiation plus only the earliest artificial field covering a location applies. The next-oldest field takes over when the first leaves. No additive stacking. Protection and recharge are separate effects. Field effects hit enemies. Recharge is for allies only, under supply access rules. Source: HANDOFF.md, "Radiation, weather, window and transition" (l.117)
- **MISSING:** Terrain blocks radiation projection. No vertical projection. Hull rotation is faster than emitter gimbals; rates are configurable. Source: HANDOFF.md, "Radiation, weather, window and transition" (l.118)
- **MISSING:** Seams are dangerous. Storm severity changes interactions and events, not the base efficiency percentages. Source: HANDOFF.md, "Radiation, weather, window and transition" (l.119)
- **MISSING:** The outer shell is impassable except through the gateway opening made by a ring of stations. The gateway cannot be attacked. Atmospheric supply ships may fly sideways, then descend and drop supplies. This does not allow crossing the shell elsewhere. Source: HANDOFF.md, "Radiation, weather, window and transition" (l.120)
- **CONFLICT:** Transition ships share the high-altitude plane. Source: HANDOFF.md, "Radiation, weather, window and transition" (l.120)
- **MISSING:** Initial drop window: 20 minutes open, 20 minutes closed, planet rotating beneath. Later population-based windows are configurable. Circular Drop also needs a window. Source: HANDOFF.md, "Radiation, weather, window and transition" (l.122)
- **MISSING:** Pause the planet and window clock only for the approved authoritative or weather failure. Diagnostics and recovery continue. Source: HANDOFF.md, "Radiation, weather, window and transition" (l.122)
- **MISSING:** Normal descent needs its own visual and design approval. The simplified presentation is not the final one. Source: HANDOFF.md, "Radiation, weather, window and transition" (l.122)
- **MISSING:** Contracts are server-side and live, with versioned terms, visible milestones and simple explanations; advanced terms stay available. Colour coding also needs text or icons. The existing contract-concepts preview is exploratory, not a service. Source: HANDOFF.md, "Contracts, delivery and insurance" (l.126)
- **MISSING:** Procurement: the requester buys and reserves real stock now, assigns a pilot and grants pickup rights on those lots only, never general account access. Primary, secondary and tertiary substitutes, budget and capacity are explicit terms. Replaces deposit-funded supplier shopping. Source: HANDOFF.md, "Contracts, delivery and insurance" (l.127)
- **MISSING:** Delivery method, quantity, area, deadlines and heavy-cargo limits are contract terms. A valid airdrop completes at release inside the agreed area. Recipient absence, death or a missed catch does not reverse a release-based delivery. Heavy cargo may need landing and unloading. The pilot must accept destination amendments. Source: HANDOFF.md, "Contracts, delivery and insurance" (l.128)
- **MISSING:** Single-load delivery fee is all-or-nothing for a genuine tracked attempt, even if it fails. No cargo-percentage proration. Exact unsuccessful-attempt test, approach threshold and fee-release timing are open. Source: HANDOFF.md, "Contracts, delivery and insurance" (l.129)
- **MISSING:** Ship-loss insurance: compensation grows with progress toward the delivery target. 25% and 75% are examples of a configurable coverage type, not automatic cash at milestones. Keep delivery fee, ship reimbursement, cargo risk and completion separate. The requester sets a coverage cap that the pilot accepts. Progress measure, loss eligibility, anti-farming and funding are versioned policies. Source: HANDOFF.md, "Contracts, delivery and insurance" (l.130)
- **MISSING:** Guaranteed energy in an accepted contract may override reserve controls but cannot create energy. Source: HANDOFF.md, "Contracts, delivery and insurance" (l.131)
- **MISSING:** Cumulative supply tiers using squad, faction, clan and allies. Source: HANDOFF.md, "Contracts, delivery and insurance" (l.131)
- **MISSING:** Separate on-planet mining and building carrier mode: no orbit, parked, not Circular Drop, and its test assets cannot enter the live economy. Source: HANDOFF.md, "Game scope" (l.104)
- **MISSING:** Directional Front is a separate game (later owner clarification). Radiant Warfront is tied to the project's earlier vision. Source: HANDOFF.md, "Game scope" (l.104)
- **MISSING:** Fleet mechanics: rally points, hangars and evacuation, shields as equipment, agency. Source: ARCHIVED, sec 7 decision 26 (l.235-236)
- **CONFLICT:** Radiant Warfront, Directional Front and Amann Assault are all one game. Source: ARCHIVED, sec 1 (l.11-12)
- **CONFLICT:** Fixed 30 Hz tick (about 33 ms). Source: ARCHIVED, sec 4.1 (l.115)
- **MISSING:** Battle modes: skirmish (7v7), carrier, stress (100 to 1,000 ships), fleet (draft and timed deploys), tutorial. Source: ARCHIVED, sec 4.1 (l.131-132)
- **MISSING:** Fleet Battle: draft a fleet, name, colour and pattern generator, timed deploys; each player fights with their drafted fleet. Source: ARCHIVED, sec 4.1 (l.124, 132); sec 6 (l.214); decision 23 (l.233)
- **MISSING:** Missiles, rockets and torpedoes fired through a hold-and-release lock mini-game. Source: ARCHIVED, sec 4.1 (l.133-134); sec 6 (l.211)
- **MISSING:** Lock is 100% inside the health ring and 1% at catch distance 55; silent torpedoes until active; enemy reticles; torpedo search cones. Source: ARCHIVED, sec 6 (l.212-213)
- **CONFLICT:** Weather effects on ships are OFF (owner's call): zones are look and feel only, and weather affects only the lowest layer. Source: ARCHIVED, sec 4.3 (l.166-167); decision 22 (l.232)
- **MISSING:** Weather v12 spec: 10 named pair-event matrix, gas weight, pressure wind (never received). Source: ARCHIVED, sec 8 (l.249-250); sec 11 (l.340-341)
- **MISSING:** Shield crowding. Source: ARCHIVED, sec 7 decisions 1-15 (l.226-227)
- **MISSING:** Weighted-random parts. Source: ARCHIVED, sec 7 decision 14 (l.228)
- **MISSING:** Capitals act as dropships with weak points. Source: ARCHIVED, sec 7 decision 13 (l.228)
- **MISSING:** Turning radius and APM-matched AI. Source: ARCHIVED, sec 7 decisions 14-15 (l.228-229)
- **MISSING:** Ships never stall. Source: ARCHIVED, sec 7 decision 18 (l.230)
- **MISSING:** Scaling option B (location cells with hand-off) and option C (fleet trackers that merge in engagements). Source: ARCHIVED, sec 7 decision 24 (l.233-234)
- **MISSING:** Contracts and negotiation. Source: ARCHIVED, sec 7 decision 27 (l.237)
- **MISSING:** Hiring market, rescue alerts in yellow and red, and blind bids. Source: ARCHIVED, sec 7 decision 28 (l.237-238)
- **MISSING:** REP investigations, visible Command, rough bands, and "Material". Source: ARCHIVED, sec 7 decision 29 (l.238-240)
- **MISSING:** Placeholder ship names: NEEDLE, ANVIL, MANTA, BULWARK, HARPOON, HIVE, QUIVER. Source: ARCHIVED, sec 8 (l.248-249)
- **MISSING:** Descent minigame (part-grid builder plus descent). Source: ARCHIVED, sec 3 code map, 06-descent (l.96)
- **MISSING:** Hired AI groups with timed orders. Source: ARCHIVED, sec 3 code map, 09-command (l.98)
- **MISSING:** Owner's design inspirations: OpenFront, Line War, War of Dots, Kohan; squadron-commander concept with simultaneous planning and energy and wing states. Source: ARCHIVED, sec 11 (l.336-338)
- **MISSING:** CD-DISCONNECT-01: a disconnected player's ships stay in the world and follow unattended-flight rules. Source: CIRCULAR_DROP_OWNER_RESOLUTIONS.md, CD-DISCONNECT-01 (l.7)
- **MISSING:** Reconnect regains control under the personal-exit rule; reconnecting does not authorise a new drop after personal departure; no duplicate ships, actors or cargo on reconnect. Source: CD-DISCONNECT-01 (l.8, l.18, l.21)
- **MISSING:** Disconnecting never automatically abandons or destroys ships. A connection loss is not an abandon command. Source: CD-DISCONNECT-01 (l.9, l.13)
- **MISSING:** A disconnected participant whose ships are all extracted or destroyed stops blocking the next-round readiness check. This does not auto-enrol or ready them. Source: CD-DISCONNECT-01 (l.10)
- **MISSING:** Cargo settlement, receipts and pending obligations continue independently of disconnection or readiness retirement. Source: CD-DISCONNECT-01 (l.11)
- **MISSING:** Separate fields for connection, current-sortie participation, physical ship state, settlement and next-round readiness. Remaining players must still finish and explicitly ready up. Source: CD-DISCONNECT-01 (l.13)
- **MISSING:** CD-RADIATION-01: all participants start in the same native radiation type. Source: CD-RADIATION-01 (l.35)
- **MISSING:** Extraction window: 20 minutes open, then 20 minutes closed. Source: CD-RADIATION-01 (l.37)
- **MISSING:** Artificial protection and recharge emitters deferred from the initial slice. Long-term architecture still includes them. Source: CD-RADIATION-01 (l.38)
- **MISSING:** Approved orbital-arrival validation and coordinated planet and window pause still apply. Starting ascent does not establish successful extraction. Source: CD-RADIATION-01 (l.39)
- **MISSING:** CD-CARGO-BUS-01: cargo changes, reservations, transfers, destruction and extraction are tracked through the bus and durably recorded. Clients request actions and cannot assert quantities, custody or extraction. Source: CIRCULAR_DROP_OWNER_RESOLUTIONS.md, CD-CARGO-BUS-01 (l.47)
- **MISSING:** Extraction succeeds even when orbital storage is full. Excess cargo stays in the extracted ship's hold (within its capacity). It is not duplicated into station storage or discarded. No hidden overflow container. Source: CIRCULAR_DROP_OWNER_RESOLUTIONS.md, CD-OVERFLOW-01 (l.65-66, l.74)
- **MISSING:** The player may sell eligible retained cargo, free station space or expand storage before unloading. Contract entitlement and confirmed-settlement checks still apply. Source: CD-OVERFLOW-01 (l.67)
- **MISSING:** Example: station at 990 of 1,000 with 60 units extracted. At most 10 units enter station storage and at least 50 stay aboard. No loss, no capacity overrun. Source: CD-OVERFLOW-01 acceptance case 1 (l.73)
- **MISSING:** Global navigation, exact order: Home, Hangar, Market, Manifest, Contracts, Fleet, Descent. Source: COMMAND_MENU_DESIGN_2026-11-28.md, "Approved screen ownership" (l.7)
- **MISSING:** One shared rust-coloured planet behind the command pages, with four-type radiation cells following the authoritative weather service. Honour reduced motion. Source: COMMAND_MENU_DESIGN (l.7)
- **MISSING:** Home: news, updates, recruiting ads, fleet or player of the week, achievements. Source: COMMAND_MENU_DESIGN (l.11)
- **MISSING:** Manifest: personal cargo and storage with finite capacity that can be upgraded; holds raw crystals, encased components and materials, not ordinary equipment or ships; overflow stays aboard. Source: COMMAND_MENU_DESIGN (l.14, l.21)
- **MISSING:** Internal serial provenance is not promoted to users; no player-facing provenance headline. Source: COMMAND_MENU_DESIGN (l.14, l.25)
- **MISSING:** Contract filters: type, area, pay, distance from the orbital window, priority, requirements based on the current hangar, faction or nation source, and time windows (now, within 4 hours, next day, next week). Source: COMMAND_MENU_DESIGN (l.15)
- **MISSING:** Mission creation from the Contracts and Fleet screens. Source: COMMAND_MENU_DESIGN (l.15)
- **MISSING:** Fleet screen: recruit and hire players and fleets by fee; visible REP bands; ships, level and availability; pending missions, roster and ship directory. Source: COMMAND_MENU_DESIGN (l.16)
- **CONFLICT:** Visible REP bands shown when hiring. Source: COMMAND_MENU_DESIGN (l.16)
- **MISSING:** Fleet shared storage and treasury; leadership-set tax rate; taxes visible on the fleet. Source: COMMAND_MENU_DESIGN (l.16, l.21)
- **MISSING:** Fleet-owned ships require a minimum configured rank, not ownership. Member-owned ships stay distinct. Fleet storage is distinct from personal storage. Source: COMMAND_MENU_DESIGN (l.16, l.21)
- **MISSING:** Descent screen: final verification, equipment, destination, orbital window, radiation compatibility and readiness. Source: COMMAND_MENU_DESIGN (l.17)
- **MISSING:** Factions and nations: physical station presence, distinct ships and components, technology access through reputation, possible crystal-infusion specialisations. Public stations stay protected. Source: COMMAND_MENU_DESIGN (l.22)
- **MISSING:** Physical possession is not an authorisation grant. Never add restrictions that break existing salvage without explicit design approval. Source: COMMAND_MENU_DESIGN (l.22)
- **MISSING:** Ancient crystals grow in value over time and become sought-after faction and fleet objectives, with multi-role contracts and major battles. Source: COMMAND_MENU_DESIGN (l.23)
- **MISSING:** Crystal-encased components gain traits through elapsed exposure; age is recorded with server time. Exact ageing and infusion mechanics are exploratory. Source: COMMAND_MENU_DESIGN (l.23)
- **MISSING:** Real-money acceleration is not approved for implementation. Paying to gain power faster would disadvantage non-payers. Equal gameplay acquisition must be preserved. Source: COMMAND_MENU_DESIGN (l.23)
- **MISSING:** BattleTech-style competitive mission pledges: minimal resources (ships, mass, cost, time), completion-verified recognition, and consequences for reinforcements or failure. Source: COMMAND_MENU_DESIGN (l.24)
- **MISSING:** Do not expose hidden exact REP. Keep reliability, visible command outcomes, faction standing and possible honour metrics as separate tracks. Source: COMMAND_MENU_DESIGN (l.24)
- **MISSING:** Ship views show permission-relevant capability without exposing private or enemy information. Source: COMMAND_MENU_DESIGN (l.21)
- **CONFLICT:** Launch by clicking the planetary map: the game starts descent directly, with no orbital alignment, and the camera goes from 100x to 1x. Source: R15_INTEGRATED_SORTIE.md, "How to start on Windows" step 5 (l.11)
- **MISSING:** Mining cutter and drone salvage run tied to a sortie; harvest can only package material actually recovered; needs motion; server checks energy and hold capacity. Source: R15 (l.12, l.37)
- **MISSING:** Recovered crystals packed after a run that yields at least one. Source: R15 (l.12)
- **MISSING:** Launch extraction, then Dock and credit cargo; optional commodity sales give test credits only. Source: R15 (l.12); "Integration accomplished" (l.39)
- **MISSING:** Abandoned sortie creates a wreck; safe extraction returns original items with recorded ship condition and recovered cargo. Source: R15 (l.39)
- **MISSING:** Wreck retrieval requires physical proximity to the drop region. Source: R15 (l.38); "Scope boundaries" (l.44)
- **MISSING:** Rescue alerts as local drafts only; no live rescue matchmaking. Source: R15 (l.23, l.44)
- **MISSING:** Not yet built (roadmap): 8,000-player capacity at 75 ms, shared live weather tiles, three combat layers, multiplayer boarding and interiors, merc contracts, REP and reviews and tribunals, social journalism, fractional fleet hiring, full ship builder with thermal and crew damage, real player markets. Source: R15, "Scope boundaries" (l.44)
- **MISSING:** Preview combat is a tiny seeded encounter on a 2D map overlay, not the full fleet battle. Source: R15 (l.44)
- **CONFLICT:** Click anywhere on the flat top-down planetary map to drop. This commits the manifest, reserves items, sets the landing coordinates and starts descent at once. No rotating globe, no orbit, no alignment, no separate launch button. Source: R14_MAP_DROP.md, "New experience" (l.8)
- **MISSING:** Descent view at 100x wide, zooming continuously to 1x at landing; ship drift shows lateral course error; the marker shows the intended landing point. Source: R14 (l.9)
- **MISSING:** Starter loadout: fighter, harvester and optional energy cargo loaded at the station. Source: R14 (l.7)
- **MISSING:** Zone-dependent mining-energy costs. Source: R12, "Implemented" (l.12)
- **MISSING:** Optional support equipment halves most radiation drain; optional mining equipment reduces harvest cost. Source: R12, "Implemented" (l.12)
- **CONFLICT:** Extraction windows controlled by a forecast (next step, "forecast-controlled extraction windows"). Source: R12, "Limitations and next architecture step" (l.26)
- **MISSING:** Wreck salvage is a record selection and settlement, not physical towing (limitation). Source: R12, "Limitations" (l.26)
