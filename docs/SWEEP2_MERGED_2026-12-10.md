> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Second sweep, merged (2026-12-10): game-folder docs vs the rundown

The first sweeps never read `mini_mmo/Amann_Mini_MMO_V1/docs/` (the game folder's own docs, including `MASTER_GAME_BIBLE_R13.md` and the owner interview in `egm-notes/`). Five Haiku reviewers compared them with `GAME_DESIGN_RUNDOWN.md` and WO 13e-13h. Full tables: `docs/sweep2/part_F.md` to `part_J.md` (about 1,350 rows, with heavy overlap: the interview, target and reviews repeat the same rulings).

| Part | Source | Rows | In rundown | Conflict | Missing |
| :--- | :--- | ---: | ---: | ---: | ---: |
| F | Master game bible R13 | 283 | 53 | 11 | 214 |
| G | Owner interview v15, owner review, decision registry | 254 | 44 | 9 | 183 |
| H | Older game bible, future-feature registry, target | 308 | 64 | 11 | 230 |
| I | Game handoffs, drop resolutions, command menu, sortie, map drop, weather/market | 153 | 47 | 8 | 97 |
| J | Orbital drop, salvage, mining/extraction/deployment, weather, 11-26 review | 304 | 42 | 19 | 243 |

## 1. Conflicts for the owner (deduplicated)
Older docs are Nov 22-29; the rundown and WO 13e-13h are Dec 10. Where the owner has not spoken since, ask.
1. ~~RESOLVED (WO 13i)~~ **How you drop:** orbital gateway and drop window (rundown) vs click a point on the planet map (R14/R15 builds) vs orbital globe click (orbital drop redesign).
2. ~~RESOLVED (WO 13i)~~ **The gateway:** a fixed launch point (rundown) vs a miles-wide ring of crystal stations that orbits the planet (interview answers 34, 54). Outer atmosphere is an impassable merged radiation shell except at the gateway (interview).
3. ~~RESOLVED (WO 13i)~~ **Orbit:** a real place of stations (rundown) vs menus only for now (interview, target).
4. **Air plane radiation:** none (WO 13e) vs the outer shell above it is radiation (interview). Possibly both true (shell above Air).
5. **Changing your core type:** open in the rundown vs free in orbit (interview Q17).
6. **Forecasts:** rundown says nobody can forecast vs live weather and forecasts at descent (interview).
7. **Wreck salvage:** anyone can mine a crystallised wreck (rundown) vs only a capable ship can salvage (review).
8. ~~RESOLVED (WO 13i)~~ **Building ships:** orbital garage (rundown) vs an on-planet fleet-building mode: miners feed a carrier that builds ships; destroy the enemy carrier to win (older builds, 1v1 and 2v2).
9. ~~RESOLVED (WO 13i)~~ **Roster:** open roster (WO 13) vs Circular Drop closed lobby: teams land together, outsiders excluded, fixed roster after all-ready.
10. **AI default:** off by default (several docs) vs on (one review); AI gunnery parked vs AI modules man stations (WO 13c).
11. **Fleet word:** "fleet" = clan (interview) vs your personal ships; command gate by fleet rank vs REP.
12. **Contract payment:** full up front for Defend (WO 13h) vs reserve only the delivery fee for supply contracts (interview). Probably per contract type.
13. **Deadlines during a planet-wide pause:** real time (WO 13h) vs paused (target).
14. **Artificial fields:** only the first field counts (interview) vs crowded fields share load (DEC 3).
15. ~~RESOLVED (WO 13i)~~ **Weather tiers:** one planetary simulation (rundown) vs three tiers: planetary 5 s, regional 750 ms, local 350 ms (bible, geographic weather).
16. **Ship builder:** tile grid (rundown) vs sockets vs 18 blocks vs 10x7 bay (older builds).
17. **Altitude layers:** Air/Transition/Ground (rundown) vs SURFACE/LOW_AIR/HIGH_AIR/ORBIT, plus a radiation-submerged layer for rad-divers (bible).
18. **Fires:** none (rundown) vs overheating fire risk (bible). Rundown wins unless the owner says otherwise.
19. **Mining output:** crystals (rundown) vs minerals (older game bible).
20. **Unattended ship:** out of energy crashes (rundown) vs an unattended powered ship drifts; on disconnect a ship flies to the sphere edge and turns.

## 2. Missing from the rundown, grouped (to be written in)
- **Round and sortie flow:** sortie stages (staged in orbit, inbound, air combat, main layer, extracting, ascending, orbit safe, settled); no descent abort; abort ascent by landing; abandoning self-destructs your ships; no return after leaving; extraction is the settlement point; only atmosphere-to-orbit exports; drop window 20 min open / 20 min closed; missing it leaves you on the planet; far-side landing gives more time; ascent guidance with corridor and arrival time; drop into a battle already in progress.
- **Disconnect and outages:** ships stay under unattended rules; reconnect reclaims your ship ("ghost"); never destroyed by disconnect; planet-wide pause on weather failure with a synchronised countdown; combat continues during a money-only outage, payouts wait.
- **Dropship and carriers:** carries ships and players; passengers die if it dies; unloading sequential or one per 60 s; hangars count loaded mass; nested carriers; carriers may hold hundreds of fighters; hangar doors can be damaged; docking needs request, acceptance and open doors; anti-air guns; starting loadout.
- **Cargo and custody:** cargo grid with weight and volume; finite, expandable orbital storage (overflow stays aboard); jettison and pickup; custody vs beneficiary vs recipient kept separate; some parts bind on install; direct player trades later.
- **Mining and salvage:** beam cone, nearest crystal; full hold stops mining; depleted crystal despawns; wreck yield = cargo + half the material value, once; salvage craft (cutter, hauler, drone); crystals and world changes persist when nobody is there.
- **Radiation details:** flight endurance 100 / 67 / 34 s by match; seam crossing rules; pair events when two types meet; weapons, shields and plating carry a type; four rule tables (exposure, energy damage, hull damage, storm reaction); no universal best colour; colourblind cues.
- **Artificial radiation fields:** dropship emitters; first field only; affect everyone including enemies; harmful case halved (34% to 17%); terrain blocks; emitter aiming; ally recharge tiers 25/50/75/99.
- **Combat weapons:** area-of-effect weapons that can clear groups (one explosion event); bombing runs and bombers; anti-air; missiles, rockets, torpedoes with a hold-and-release lock mini-game; huge beams; artillery as a ballistic arc; hardpoints, turret arcs, weapon groups; player-operated turrets.
- **Crew and bodies:** EVA (walk or tether outside; radiation and fire exposure); infantry and mechs for boarding; boarding craft breach the hull; rad-divers; death, critical injury and capture alive; cloning (not confirmed); bounties worth more alive.
- **Supply contracts:** airdrop judged at release; parachute pods; delivery fee all-or-nothing for a genuine attempt; reimbursement for lost ships with a cap; guaranteed energy deliveries; live supply orders; supply ships flown by players; escort and ambush on the high plane; pickup and rescue contracts; sealed rescue bidding.
- **Contracts and reputation:** offer, counteroffer, accept; sign-on plus objective pay (example 1,000 = 500 + 500); bonuses only from records; reviews of employers and hires; disclosed concurrent contracts; secret contracts later; separate tracks for Command Rank, Experience Rank, conduct, reliability, faction standing, bounty; fines and levies with appeal; tribunals for cheating; careers, replays, commendations, journalist players.
- **Fleets, clans and factions:** fleet treasury, shared storage, leadership tax; fleet-owned ships need a minimum rank; factions with stations and tech; ancient crystals that grow in value; encased parts gain traits over time.
- **Menus:** Home, Hangar, Market, Manifest, Contracts, Fleet, Descent; pre-drop checks; contract filters.
- **Weather extras:** three tiers (see conflict 15); combat explosions disturb weather; weather manipulation ships; storms persist in empty regions.
- **Ship names and silhouettes:** keep existing designs; roster names (THE JACK, GRAYZER, NEEDLE, ANVIL, MANTA, BULWARK, HARPOON, QUIVER).
- **Scale target:** 8,000 simultaneous players (bible) beside MassDrift's 12,000.

## 3. Next
Owner settles section 1; then the rundown is rewritten with section 2 and re-tested.
