> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Sweep 2, part F: MASTER_GAME_BIBLE_R13.md vs rundown and WO 13e-13h

Source: `mini_mmo/Amann_Mini_MMO_V1/docs/MASTER_GAME_BIBLE_R13.md` (851 lines), read in chunks of about 300 lines.
Reference: `docs/GAME_DESIGN_RUNDOWN.md`, and WO sections 13e-13h of `docs/WORK_ORDER_TARGET_ARCHITECTURE.md` (owner decisions dated 2026-12-10, which win). The source is dated 2026-11-23, so any 13e-13h decision is newer than the source.

Status key: IN RUNDOWN / CONFLICT / MISSING / SUPERSEDED (see the task brief).

Skipped as process or status, not game design: source section 0 (agent instructions), section 6 (status ledger), section 9 (R13 phase plan), section 10 (I/O matrix), section 12 (handoff prompt), section 13 (provenance), the MassDrift test list and roadmap steps (lines 260-267), and the R12 verification counts. Server-only detail (SQLite, DDL, NATS subjects, ports) is skipped except where it is an owner rule.

## Rows

| Item | Status | Section in source | Note |
| :--- | :--- | :--- | :--- |
| Persistent player career record | MISSING | Header note (line 3) | Every player has a persistent career record. Verified history is kept distinct from user opinion, faction/wanted status and confidential conduct/moderation records. Section 17 is design only and is not in the chunks read so far. |
| Annotate verified battle replays; commend teammates | MISSING | Header note (line 3) | Participants may annotate verified battle replays and commend good teammates. |
| Journalist players publish source-linked battle reporting | MISSING | Header note (line 3) | Journalist players publish source-linked battle reporting. Design only. |
| Target 8,000 simultaneous players | MISSING | Header note (line 6); MassDrift addendum (lines 230-231) | Target only, not validated. The rundown says "thousands". Use 8,000 as the number for load targets, and say it is unvalidated. |
| 75 ms authoritative tick, faster than MassDrift 400 ms | IN RUNDOWN | Header note (line 6); addendum (lines 231-232) | Rundown section 11 states the 75 ms tick. Source calls 75 ms provisional, a benchmark starting point, and says it should be configurable (sub-100 ms target). Rundown rule that every rate is a setting still applies. |
| Deliberate powerful AoE that can clear large visible ship groups | MISSING | Header note (line 6); addendum table "AoE/destruction" (line 248); decisions (line 270) | Confirmed owner direction. Rundown has no AoE. Detail in the AoE rows below. |
| AoE: one explosion event, not thousands of projectiles or fragments | MISSING | AoE implementation rules, rule 1 (line 253) | Event shape: Explosion(id, ownerEpoch, tick, center, radius, damageModel, source, cause). Purely cosmetic shrapnel is GPU-only. Persistent submunitions are modelled only if gameplay needs them. |
| AoE: spatial broad phase, then narrow phase | MISSING | AoE rules, rule 2 (line 254) | Query only grid or BVH cells that intersect the blast radius. Exact radius, cover, armour and weather attenuation per candidate. No "explosions x every ship" loop. |
| AoE: one authorised owner applies damage, once per victim | MISSING | AoE rules, rule 3 (line 255) | Resolver makes per-victim damage claims (event ID, target ID, impact tick). Target deduplicates and applies once. Overlapping blasts combine by explicit deterministic rules. Self/friendly-fire permissions and shields still apply. |
| AoE: cap event storms without losing legitimate damage | MISSING | AoE rules, rule 4 (line 256) | Batch claims, bounded queues, backpressure, per-tick budgets with deterministic scheduled completion. Never drop legitimate damage to gain throughput. |
| Destruction is bounded: one idempotent wreck record per ship | MISSING | AoE rules, rule 5 (line 257) | No instant DB write per death and no per-fragment collision. Wrecks are bounded authoritative records, detailed only where relevant. Cargo and item custody must not duplicate. Compare rundown wreck rules (section 3, crystallisation) which are IN RUNDOWN. |
| AoE critical test fixtures | MISSING | AoE rules, rule 6 (line 258) | Test list: crowded single encounter, several distant encounters, many simultaneous blasts, target migration mid-blast, blast on ownership boundary, weather-zone boundary, duplicate or reordered messages, late join, disconnect, restart. Assert each hit applied once, no duplication, deterministic on replay. Test requirements only. |
| Banking and loop manoeuvres (scripted), keeping predictable base movement | MISSING | Header note (line 11); addendum A (lines 281-291) | Normal flight keeps fixed class speed and bounded turn radius/rate. Manoeuvres are authoritative events: MANEUVER_START carries type, ship, validation tick, start tick, duration, initial transform, curve ID, energy/cooldown and seed. Start set: banked hard turn, S-turn/jink, break turn. Loop, Immelmann and split-S need real altitude change and a collision window (no cosmetic invulnerability). Publish start/correction/end on change. Acceptance: no free teleport, hidden speed boost, invincibility or tick-dependent result. |
| Manoeuvre modules with energy cost, cooldown and heat | IN RUNDOWN | Section 4 "Manoeuvre modules" | Rundown lists boost, air brake, strafe, dodge, barrel roll, drift, jink and others as data. The source's authoritative maneuver-event model (above) is the missing part. |
| Fractal command: leaders organise ships and smaller wings | IN RUNDOWN | Section 2.1 (line 35); header line 11 ("fractal mercenary command") | Rundown "Fractal fleets" (section 9) and captain's wing. |
| "Medium" ship size label for leaders' ships | SUPERSEDED | Section 2.1 (line 35) | Owner 13e/13g replaces size wording with the naval classes (Fighter, Corvette, Frigate, Destroyer, Cruiser, Battleship, Carrier, Dreadnought). Dropship is a Frigate; 13e (newest) treats it as Large in the collision table (13g had said Cruiser). |
| One human juggles several owned ships; several players can crew one ship | IN RUNDOWN | Section 2.1 (line 35) | Rundown sections 1 and 6 (juggle; one person one station). |
| Ship definitions are data (hull, directional armour, equipment slots, hardpoints, turret arc and traverse, weapon groups, crew stations, permissions) | IN RUNDOWN | Section 2.1 (line 36) | Rundown "all content is data" and directional armour hits (section 5). Hardpoints, turret arc/traverse and weapon groups are MISSING (next rows). |
| Hardpoints, turret arc and traverse, weapon groups | MISSING | Section 2.1 (line 36) | Source: each mount has its own rotation limit and traverse. Rundown has weapon arc only. |
| Player-operated turrets and missiles on larger ships | MISSING | Section 2.1 (line 37) | Larger ships may allow player-operated turrets or missiles. Rundown does not cover operated turrets. |
| Slow small ship that can fire independently of heading | MISSING | Section 2.1 (line 37) | Planned; final stats and name are open. Add to open questions. |
| Crew roles and seat permissions do not create multiple authoritative owners | IN RUNDOWN | Section 2.1 (line 39) | Rundown section 6 (one person, one station; per-ship permission policy). |
| Empty crew station is not silently AI-controlled | IN RUNDOWN | Section 2.1 (line 39) | Matches 13e: an empty station's part does not work unless crew, an AI module or a backup fills it. |
| AI OFF by default | MISSING | Section 2.1 (line 39); section 8 (line 160) | Rundown says every ship can have AI modules, but does not say they are off by default. Source says older always-on AI behaviour must not come back. |
| Friendly fire OFF by default, separately toggleable | SUPERSEDED | Section 2.1 (line 38); section 8 (line 159) | 13e (2026-12-10): friendly fire is a toggle for now, the real game has it on, may be set per weapon. The Nov 23 OFF default is replaced. |
| Public stations protected from attack | IN RUNDOWN | Section 2.1 (line 41) | Rundown section 3: orbit is the quiet place, no fighting. |
| Private stations may be attackable in a future release | MISSING | Section 2.1 (line 41) | Not approved for current work. Record as a future idea only. |
| Dropships carry players and ships; passengers take damage if the dropship is hit | MISSING | Section 2.1 (line 40) | Rundown dropship carries small craft only. Corporate newcomer dropships have strong defences (source wording). |
| Missiles, rockets and torpedoes as weapon types; capital-ship missiles and beams | MISSING | Header note (line 11); section 2.2 (line 44) | Rundown has guided and intercept flags only. Capital missiles and beams are in the header scope. |
| Real-time motion, directional defence, lock, projectiles, collision, visibility | IN RUNDOWN | Section 2.2 (line 44) | Rundown sections 5 and 8. |
| Arc-entry lock preserved | IN RUNDOWN | Section 2.2 (line 45); section 2.1 | Rundown section 5 "Aiming" (arc-entry lock). |
| Server-authoritative hit resolution; clients submit intent only | IN RUNDOWN | Section 2.2 (line 46) | Rundown section 11 (inputs one way through the validator). |
| Deterministic combat | IN RUNDOWN | Section 2.2 (line 45); section 5 (line 244) | Rundown section 5 "deterministic and never depends on who is watching". |
| Cross-worker combat: one authoritative owner per entity; consistent tick protocol | IN RUNDOWN | Section 2.2 (line 47) | Rundown section 11 (shards grouped, one worker simulates each shard, handoff at tick boundary). |
| Four radiation families: Cinder, Bloom, Brine, Halo | IN RUNDOWN | Section 2.3 (line 50) | Rundown glossary and section 3. |
| Weather fronts and fields persist across orbital, regional and local views (planetary to regional to local zoom) | MISSING | Section 2.3 (line 51); section 3.3 (line 92) | Rundown has only the planet-level rad map and an orbital feed. The three-level zoom coherence is new. |
| Planet is a rotating 3D globe; ships legible in the top-down combat view | IN RUNDOWN | Section 2.3 (line 52) | Rundown: planet turns beneath the gateway; battlefield is 2.5D stacked planes. These are consistent. |
| GPU batching and instancing; preserve the R10 combat renderer | MISSING | Section 2.3 (line 52); section 3.4 (lines 102-104) | Owner rule: preserve the existing R10 WebGL renderer. Rundown does not cover rendering. Client FPS is measured separately from server tick. |
| Descent is steerable in continuous third-person 3D; trajectory and drift set the shared-world spawn | MISSING | Section 2.3 (line 53) | Avoid a detached minigame score for arrival position. Rundown describes descent only in general terms and lists the descent flow as an open check (section 12, item 5). |
| Atmosphere and cloud visuals reflect altitude and speed | MISSING | Section 2.3 (line 54) | Visual rule. Planet radius and atmosphere dimensions remain open. |
| Surface contact crystallises; do not quietly make ordinary landing safe | IN RUNDOWN | Section 2.3 (line 54) | Rundown section 3 (everything touching the surface crystallises). |
| Weather affects energy drain, mining and extraction costs, scanners, engine and weapon performance, and equipment mitigation | MISSING | Section 2.3 (line 55) | Rundown covers radiation effects on energy drain, weapon damage and shield efficiency only. Mining cost, scanner, engine and mitigation effects are new. |
| No stacked bonuses for crossing borders between weather zones | MISSING | Section 2.3 (line 55) | Owner rule: avoid exploitative stacked border-crossing bonuses. |
| Scanners identify crystal and resources; cutters, drones, moving wrecks | MISSING | Section 2.4 (line 58) | Rundown covers crystal gathering and rook mining only. Cutters and drones are new. |
| Weather-dependent harvesting efficiency | MISSING | Section 2.4 (line 58) | Pairs with the weather-cost row above. |
| Tetris-style cargo grid with weight, volume, compatibility, detachment and equipment limits | MISSING | Section 2.4 (line 59) | Rundown has parts on a tile grid (ship fitting) but no cargo grid or weight or volume rules. |
| Parts have real shapes on a square tile grid | IN RUNDOWN | Section 2.4 (line 59); section 4 | Rundown "Parts and hulls are data". |
| Push-your-luck is the economic centre: stay longer for more loot at growing risk | MISSING | Section 2.4 (line 61); section 1 (line 61) | Source calls this the economic centre. Rundown does not state it. Important design rule. |
| Persistent missions, manifests, cargo, recovered commodities, sales, repairs and upgrades | MISSING | Section 2.4 (line 60) | Rundown covers missions, sales and repair. Manifests and upgrades are not in the rundown. |
| Credits as the money unit | SUPERSEDED | Section 2.4 (line 60); section 2.4 economy | 13g: the money unit is the Amann. "Credits" is replaced. |
| Settlement idempotent, transactional, no duplicate loot on retry or reconnect | IN RUNDOWN | Section 2.4 (line 62) | Rundown section 9 value safety (unique ids, duplicates rejected, pending items unusable). |
| No client-provided market prices or payouts | MISSING | Section 2.4 (line 62) | Owner rule: the server sets prices and payouts. Rundown says nothing on who sets price. |
| Escrow, player-created missions, rescue contracts, REP and corporate factions (future) | MISSING | Section 2.4 (line 60) | Escrow is IN RUNDOWN (section 2). REP is IN RUNDOWN (section 9). Corporate factions and rescue contracts are new (rescue alerts are IN RUNDOWN as ideas). Player-created missions: 13h answers rundown open question 27 (players with high leadership create missions; rank sets quotas). |
| Corporate factions | MISSING | Section 2.4 (line 60) | Future. Not in rundown. |
| Gateway, conductor, shards, helpers, persistence, NATS (service topology) | IN RUNDOWN | Section 3.1 (lines 66-73) | Rundown glossary and section 11 cover gateway, validator, bus, hot log and shards. |
| Conductor owns scaling decisions, worker lifecycle, leases and handoff | CONFLICT | Section 3.1 (line 67); section 3.2 (lines 87-88) | Rundown glossary and section 11 say the conductor starts each tick and hands dead shards over, and "nothing else". Scaling belongs to the coordinator. Rundown is newer (2026-12-10); the source (2026-11-23) gives scaling to the conductor. Keep the rundown. |
| Mobile combat territories follow fleets (amoeba envelopes); boundaries are authority lines, not walls | CONFLICT | Section 3.2 (lines 78-79) | Rundown section 11: shards are grouped by player and move only at a tick boundary. The Nov 23 source uses fleet-following envelopes that expand, contract and split. The rundown is newer, so keep player-grouped shards unless the owner reopens this. |
| Ownership transfer protocol: 8 steps with epoch and fencing token | MISSING | Section 3.2 (line 87) | Protocol: select partition by measured cost and locality; prewarm; snapshot state and cursor; stream changes while the old owner runs; verify; commit at an agreed tick with a monotonic epoch; update routing; retire old owner after acknowledgement, or roll back. Never two simulators for one ship. Rundown has tick-boundary handoff only. |
| Scaling thresholds: prewarm at about 78%, split at about 80%, merge at 45-50% | MISSING | Section 3.2 (lines 81-84); section 7 | Source calls these proposed, not signed off. Rundown has no numbers. Use as benchmark defaults only. |
| Scaling on tick slack and available CPU and memory, not CPU% alone; forecast pressure (projectile count, contact density, action rate) | MISSING | Section 3.2 (line 85); roadmap (line 265) | Rundown measures load but names no metrics. Owner rule from the Nov 23 notes. |
| Several logical workers may share one CPU core; scaling is capped by total CPU and memory | MISSING | Section 3.2 (line 76) | Rundown treats workers as processes. New worker cannot create extra cores. |
| Warm spare: one idle worker when affordable; prewarm when a worker struggles | CONFLICT | Section 3.2 (line 83); section 7 (line 150) | WO work-order table (line 22) says warm spares are off by default. Source says one when affordable. Rundown glossary says warm spare exists, without a default. Check the owner's latest decision before building. |
| Top-down or bottom-up partition for handoff | MISSING | Section 3.2 (line 89) | Not a universal combat rule. Partition by fleet subgroup and interaction locality, and measured cost first. Optional transfer optimisation only. |
| Geographic weather is independent of fleet or ship ownership | IN RUNDOWN | Section 3.3 (line 99); section 3.1 | Rundown: weather is its own service (section 3). |
| Weather is one planet-level service; the rad map is published; players never get raw simulation | IN RUNDOWN | Section 3 (lines 152-154) | Rundown section 3 (rad map, no forecast). |
| Three weather tiers: planetary, regional, local (tiles activated only near subscribed ships) | MISSING | Section 3.3 (lines 92-94) | Rundown has one planet-level clock only. Local tiles on subscription are new. |
| Weather tick rates: planetary about 5 s, regional about 750 ms, local about 350 ms | MISSING | Section 3.3 (line 93) | Early experimental values, tunable, not benchmarked. Rundown says "slow clock". |
| Regional weather runs with zero players; storms persist across empty regions and seams | MISSING | Section 3.3 (line 93) | Continuity rule. Rundown does not cover empty regions. |
| Ships subscribe to tiles on enter and leave; no per-tick coordinate polling | IN RUNDOWN | Section 3.3 (line 95) | Rundown: weather checked only when it changes under a ship. |
| Weather tiles send material-change deltas; ships cache weather and sample it locally | MISSING | Section 3.3 (lines 96-97) | Rundown has no tile delta model. Keep as a design note: deltas, resync on gap, ship-side cache. |
| Player-made local weather changes survive tile retirement; effects aggregate upward | MISSING | Section 3.3 (line 97) | Owner rule: preserve player-generated changes when a tile retires. |
| No server-side weather render worker; GPU draws visual weather | MISSING | Section 3.3 (line 98) | Weather is computed by services; visuals are drawn on the client. |
| Android and tablet browser compatibility matters | MISSING | Section 3.4 (line 105) | The tablet companion or remote display was declined and is not on the roadmap. Android and desktop clients are in scope (addendum, line 247). |
| Tablet companion or remote display | MISSING | Section 3.4 (line 105) | Owner declined. Do not add to the roadmap. |
| Single-authority weather, tile and fleet ownership kept separate | IN RUNDOWN | Section 3.3 (line 99) | Same as the independence row above. |
| SQLite retained for local previews until evidence justifies a server DB | MISSING | Section 4 (lines 109-117); section 7 (line 154) | Implementation decision with an owner-style rule: do not migrate merely because there are many services. Rundown does not name a database. |
| Visualiser collapsed by default; read-only NATS bus viewer; ops controls later and never public by default | MISSING | Section 5 (lines 119-124) | Deferred until the next cycle after owner R12 tests. Dev tooling only. Dashboard must stay loopback-only until authenticated. |
| Open: crew invites, seat switching, disconnect behaviour, cameras, reward sharing, station counts | MISSING | Section 8 (line 161) | Rundown section 12 items 18-22 cover some of these. The rest are open. |
| Planet diameter and atmosphere dimensions | CONFLICT | Section 8 (line 166); addendum | Source (Nov 23): planet radius and atmosphere dimensions remain open until review. Rundown section 3 gives a 1,000-mile diameter and 1 unit = 1 metre. Rundown is newer, so keep 1,000 miles unless the owner reopens it. |
| Server authoritative for scans, weather bonuses, damage, loot, cargo, escrow, credits and REP | MISSING | Section 11 (line 205) | Owner list of server-authoritative values. Rundown implies it but does not list it. |
| Threat model: validators alone do not stop exploitation; account and crew authorisation, anti-cheat and economic abuse controls are needed | MISSING | Addendum table "Threat model" (line 249) | Rundown has a validator and an anti-cheat stream. The authorisation and economic-abuse controls are new. |
| Fleet travel between regions (world topology) | MISSING | Addendum table "World topology" (line 250) | Persistent surface, rotating globe, mission orbit and descent, weather, fleet travel. Rundown has no fleet travel. |
| Shared XY world with altitude layers: SURFACE, LOW_AIR, HIGH_AIR, ORBIT | CONFLICT | Addendum B (lines 293-296) | Rundown planes are Air, Transition and Ground (sections 3, 13h). Source has no Transition plane and uses different names. Rundown is newer (13h moves ground ships to Ground). Keep the rundown planes. |
| Simulation domains are not dedicated cores and do not match fleet or weather ownership | MISSING | Addendum B (line 294) | Clarifies that altitude domains are simulation domains only. |
| Cross-layer actions are tick-stamped messages; no direct access to another worker's memory | MISSING | Addendum B (line 296) | Also needs one authoritative owner per entity across layers. Rundown open question 8 (plane-aware hits and collision) needs owner approval. |
| Bombing runs: air unit drops a bomb on a ground footprint; surface worker resolves; AA may intercept in windows | MISSING | Addendum B (line 297) | Rundown has dive bombers and strike craft in Transition only. The footprint and interception windows are new. |
| Dedicated anti-air guns on dropships (targetLayers, traverse arc, ammo or energy, line of sight) | MISSING | Addendum B (line 298) | Weapon mount with target-layer filter. Does not reveal all air units to surface clients. |
| Artillery landing circle | IN RUNDOWN | Section 5 "Artillery" (rundown) | Rundown: each artillery part defines its landing circle. |
| Artillery shot as an analytic ballistic trajectory with sparse interception checks | MISSING | Addendum B (line 299) | Trajectory: launch position, direction, muzzle speed, gravity and wind policy, launch tick, impact tick. Resolve impact on the authoritative region. Do not simulate each shell as a server entity. |
| Long-range guided missiles and torpedoes: update only on material change; bounded lifetime; one damage outcome across layers | MISSING | Addendum B (line 300) | Interest regions and bounded lifetime. Ties to the missiles row above. |
| Huge beams: authoritative swept-volume event with firing interval; server samples hits; batch casualties through spatial index; clients draw GPU beam | MISSING | Addendum B (line 301); section 3 "Capital weapons" (line 415) | Massive beams can annihilate hundreds of small craft. Keep meaningful warning, aiming, obstruction and countermeasures. Large beams and missiles should give battlefield geography without overloading the simulation when hundreds die (section C, line 310). |
| Aerial weather is derived from the same planetary/regional/local state using altitude profiles | CONFLICT | Addendum B (line 302) | Rundown section 3 says the Air plane has no radiation, and section 12 item 4 leaves open whether storms reach it. Source says aerial weather is one model with altitude profiles. Rundown wins (dated 2026-12-10); reopen only if the owner says so. |
| One WebGL renderer draws each layer camera; no large per-object CPU canvas loops | MISSING | Addendum B (line 303) | Drawing 1,000 units is not proof that 1,000 cross-layer interactions are affordable. |
| Topology or layer is not authority: one owner applies damage, even when a fleet shard spans altitudes | MISSING | Addendum B, key principle (line 305) | A fleet-following shard may own ships at several altitudes. A specialised engagement worker may do cross-layer hits, but no second owner applies damage to the same ship. |
| Fleet tracker is a logical service (membership, wings, rally zones, roles, hangars, command, contracts), not a permanent process | MISSING | Section C (line 309) | Rundown has no fleet tracker. Command chain: capital leader, captain wings (medium), pilot fighter wings. |
| Small fighters subordinate in scale, with specialised uses (interception, scouting, weak-point attack, covering a retreat) | MISSING | Section C (line 310) | Owner direction. Rundown gives fighters roles but not these uses. |
| Command inputs target wing and rally abstractions; server checks commander permission, contracts and fleet version; a wing order is one event plus durable per-member assignments | MISSING | Section C (line 311) | Owner rule for fleet orders. Not per-frame commands for each ship. |
| Mercenary contracts: offer, counteroffer, accept; escrow; wage shares; rescue; REP; defection and retreat terms; settlement server-side and idempotent | MISSING | Section C (line 312) | Rundown has contract escrow and REP, but no counteroffer, rescue or defection or retreat terms. Settlement server-side and off the combat path is IN RUNDOWN (contracts service). |
| AI off by default unless an authorised mode enables it; old bot maths is reusable only as prototype | MISSING | Section C (line 313) | Same owner rule as the earlier AI-off row. Repeated here. Rundown says every ship can have AI modules, without a default. |
| Isolate combat tick traffic from ledger durability and admin telemetry (NATS subjects) | MISSING | Section D (line 326) | Architecture rule from the owner's contract list. Subject names are proposals only, so not used as spec. |
| Scale only when measured; load scenarios: 500-unit mass casualty, 1,000-missile worst case, mass beams and bombing | MISSING | Section F, item 7 (line 362) | Test requirement: p99 full-tick budget, cross-layer fan-out, exactly-once damage. Do not claim the 8,000 or 75 ms target without these tests. |
| Staying in orbit: no combat in orbit, and returning to orbit ends atmospheric danger | IN RUNDOWN | Section 1.1 "Safe orbital staging" (line 385) | Rundown section 3: orbit is quiet, no fighting. |
| Exact boundary and transition immunity rules, decided before build, to stop exploits at the orbit boundary | MISSING | Section 1.1 (line 385) | Open. Source asks for a decision before implementation. |
| Drop windows: the active orbital corridor is the only entry and exit; window open, closing and closed | IN RUNDOWN | Section 1.2 (line 386) | Rundown section 3 (landing ring and drop window). |
| Enter on the right-hand side of the window and escape near the left-hand side, before the planet carries the region out | MISSING | Section 1.2 (line 386) | Planet rotation convention for drop and escape. Owner-stated direction. |
| More valid orbital entry windows activated as population grows; window geometry and world longitude are authoritative | MISSING | Section 1.2 (line 386) | Scaling rule for drop windows. Rundown has one drop window per target area. |
| Manual descent: fly the real dropship through the shared air layer; no minigame | MISSING | Section 1.3 (line 387) | Rundown says descent is believed built and must be checked (section 3). Source requires a real live trajectory, with no separately scored screen. |
| Turbulence, interceptors and forced evasion consume mission energy; poor control gives a wrong landing zone or a low arrival reserve; attackers can shoot the craft down before arrival | MISSING | Section 1.3 (line 387) | Gives descent a real cost in the same energy pool. |
| Surface mission: fighters, miners, infantry, mechs and support ships; ship loss and damage change the extraction plan | MISSING | Section 1.4 (line 388) | Rundown has fighters, miners, ground ships and dropships, but not infantry or mechs. |
| Physical loading under fire: recover into hangars; pack irregular cargo into hull-specific cargo grids; choose what to leave | MISSING | Section 1.5 (line 389) | Hangars as active operational space. Cargo grids per hull. |
| Deliberately abandon fighters to make room for loot | MISSING | Section 1.5 (line 389) | Voluntary abandonment of small craft. Rundown only has ships dropping cargo on death. |
| Contested ascent: energy, cargo mass, damaged parts and escort decide the climb; enemy air mercenaries may intercept | MISSING | Section 1.6 (line 390) | Cargo mass is a new ascent constraint. |
| Voluntary jettison of cargo to survive, to bait attackers, or to let allies recover it | MISSING | Section 1.6 (line 390); section 9 (line 481) | Rundown has ships dropping cargo (on death). Voluntary jettison is new, and needs unique world items (see jettison row below). |
| Safe return: dock, sell or keep parts, repair, reconfigure, claim verified contracts, prepare the next sortie | IN RUNDOWN | Section 1.7 (line 391) | Rundown section 1 (climb back, sell, repair, refit). Insurance claims are a separate MISSING row. |
| Descent uses the same mission energy pool; no separate arcade energy bank | MISSING | Section 1.intro (line 393) | Owner rule from decision 1. Battery, fuel and shield energy split is still EXPLORE in source. |
| Energy is one pool per ship; the shield draws on it | IN RUNDOWN | Section 6 and 13g | 13g: one pool, the shield draws on it. Source's open question (battery versus shield charge) is answered. |
| Three realms: upper air (fighters and interceptors), main surface (dropships, capitals, miners, infantry), submerged radiation band (rad-divers, hunters) | IN RUNDOWN | Section 2 table (line 397) | Rundown has Air, Transition and Ground planes. Subsurface is named as a future plane by configuration (section 3). Realm roles differ, so see the next rows. |
| Submerged band ships: rad-divers (slow, stealthy, affinity-specific risks) and hunter or anti-diver craft (passive then active torpedoes) | MISSING | Section 2 table, section 8 (lines 401, 471) | Working name rad-diver; not necessarily submarines. Rundown has no submerged ship types. |
| Upper-air craft are mostly paid mercenaries (escorts, interdiction, bombing, AA suppression, salvage), since they often cannot descend to the resource layer | MISSING | Section 2 "Upper-air niche" (line 407) | Check against the Rook (a fighter that can mine, rundown section 4), which is an exception. |
| Interiors and hull exteriors are nested, moving local spaces on individual ships, not a fourth world | IN RUNDOWN | Section 2 (line 403) | Rundown section 6: each ship's interior is its own interior world. The moving-ship part is new (next row). |
| Boarding and repair can happen while the containing ship moves and is under attack | MISSING | Section 2 (line 403) | Rundown boarding (section 7) assumes a docked target. |
| One canonical planet frame (position, time, entity ID, altitude or depth, radiation affinity); layers are regimes, not copies of ships | MISSING | Section 2 ENGINEERING (line 405) | Rundown has plane rules as data (section 3) but not a shared frame or altitude tracking. |
| AA coverage drawn as geometry (circles, sectors or cones); detection depends on distance, angle, altitude and line of sight; no leak of hidden sensor data | MISSING | Section 3, first bullet (line 411) | Rundown has radar contacts and visibility, but no AA coverage geometry. |
| AA platforms: dropships, medium, heavy and super-capital craft, fixed batteries; rotating turrets and direction-locked batteries | MISSING | Section 3 (line 412) | Compatibility with fighters is tunable. |
| Bomber variants: fighter-bomber, interceptor, escort, rear gunner; bombing the lower layer is deliberately inaccurate; big ships are good bomber targets | MISSING | Section 3 (line 413) | Rundown has dive bombers and strike craft, but no bomber variants or inaccuracy rule. |
| Weapon build = descriptor + modules + orientation + heat and energy budget + legal firing arcs + sensor state; thousands of effective builds from combinations and quality, not hard-coded subsystems | MISSING | Section 3 (lines 416, 418) | Equipment quality and per-cell traits. Rundown has weapon data (damage, rate, range, arc, heat) only. |
| Hangar: a carrier may hold hundreds of fighters; bay types, launch and recovery rate, repair slots, cargo, shielding, crew and energy trade off | MISSING | Section 4 (line 423) | Numbers are open (section 14, carrier capacity). |
| Fleet hierarchy numbers: up to about four directly commanded large ships per leader; about four medium per large wing; about four small per medium wing; reading of "four" (with or without the leader's ship) is open | MISSING | Section 4 (line 422); section 14 (line 524); decision 26 | Rundown gives "a few big ships" with no number. Keep open until the owner answers. |
| Some dropships are fighter-only carriers; others carry mixed small craft, medics, infantry and vehicles; some reach only high altitude | MISSING | Section 4 (line 424) | Dropship configurations as data. |
| Docking inside a moving friendly carrier: recover, repair, switch into a carried ship and relaunch; subject to permission, slot, velocity, door state and life support | MISSING | Section 4 (line 425) | Rundown has a hangar crew station and carriers, but no docking inside a moving carrier. |
| Hangar doors can be damaged; emergency evacuation of carried ships has costs and risks | MISSING | Section 4 (line 426) | Earlier prototype idea (decisions file, not verified). |
| Data-driven hull and bay capabilities so new carrier types do not need a rewrite | IN RUNDOWN | Section 4 (line 427) | Rundown "all content is data" (section 4). |
| Hull has a silhouette and a hull-specific internal cell mask, not one rectangular cargo bay | MISSING | Section 5 (line 431) | Rundown open question 14 (tile size on big hulls) is related. |
| Irregular parts, cargo, reactors, capacitors, radiators, crew rooms, life support, hangars, doors, corridors and service passages all take physical space | IN RUNDOWN | Section 5 (line 432) | Rundown parts on a square tile grid (section 4) and interior list (section 6). |
| Directional neighbour effects (a capacitor beside a weapon raises fire rate; heat next to a tank makes it fragile) | IN RUNDOWN | Section 5 (line 433); section 4 | Rundown "Neighbour rules". Source adds orientation and per-cell rolls. |
| Per-cell rolled traits; builder previews the neighbour effects; no hidden bonuses | MISSING | Section 5 (line 433) | Rolled traits and preview requirement. |
| Crew capacity is earned by installed life support and stations; crew compete with weapons, cooling, cargo and defence | MISSING | Section 5 (line 434) | Rundown has crew stations and life support, but no space cost for crew. |
| Corridors, crawlspaces, maintenance conduits and Jefferies tubes: narrow, slow routes that mechs cannot use | MISSING | Section 5 (line 435); section 6 interior list | Rundown lists corridors and doors but not crawlspaces or conduits. |
| A system with no safe access route is hard or impossible to repair in battle; compact vulnerability versus accessible corridors is a design choice | IN RUNDOWN | Section 5 (line 436) | Rundown section 6: a part is repairable by hand only if a corridor reaches it. |
| Mount weapons anywhere, or only on defined hardpoints? Turret and capital-only limits are historical and may conflict | MISSING | Section 5, EXPLORE (line 437) | Open. Ties to the hardpoints row. |
| Shield-energy and hull shown as separate status arcs on opposite sides of the ship (blue and yellow or green) | MISSING | Section 6, newest direction (line 443) | Rundown keeps hull and energy separate (IN RUNDOWN). The HUD layout and colours are new, and colours are still open. |
| Battery capacity and shield or field strength are separate upgrade tracks (decision 2) | MISSING | Section 6 (line 443) | Upgrades are not in the rundown. |
| Heat sources: weapons, engines, boosts, radiation transformations, reactors, capacitor direction bonuses and shield use | IN RUNDOWN | Section 6 (line 446); section 4 "Heat and power" | Rundown lists heat as a resource with cold, hot and sensitive builds. Source's full list is a superset. |
| Radiators: effect depends on placement, orientation, obstruction and damage | IN RUNDOWN | Section 6 (line 447) | Rundown: heat leaves only through radiators on the hull edge. Obstruction and orientation are new details. |
| Overheating: systems disabled or weakened; fire risk; forced cooldowns; corridor damage; exposed radiators as targets | CONFLICT | Section 6 (line 448); section 5 "No fires" | Rundown section 5 says "No fires. A breach is a hole in the hull." Source expects overheating fire risk. Rundown is the later, governing text (no fires). Keep "no fires"; the rest of the overheating list is new. |
| Interior fires and hidden damaged systems create repair decisions under pressure | CONFLICT | Section 6 (line 450) | Same conflict as above: rundown has no fires. Hidden damage is new. |
| Cooling changes with the radiation layer and altitude; keep physics stylised, not full CFD | MISSING | Section 6 (line 449) | Owner rule: stylised thermal detail, not CFD. |
| Open heat and energy questions: regen model, shield collapse, hull penetration, overheating outcomes, thermal stealth signature, radiators per layer, medics and engineers intervening | MISSING | Section 6 EXPLORE (line 454) | Open list. Rundown open questions 17 cover part of this. |
| Boarding craft breaches the hull, seals, opens its front and lands infantry and slower armoured mech suits | MISSING | Section 7 (line 458) | Rundown boarders come from an assault ship that docks. Infantry and mechs are new. |
| Boarding interior controls: WASD to move, mouse to aim and fire, top-down camera; no cinematic cost | MISSING | Section 7 (line 458, 465) | Rundown open question 22 (controls) and 21 (interior cameras). Owner's control direction. |
| Destroying a reactor or other component damages the same ship still fighting outside | IN RUNDOWN | Section 7 (line 458) | Rundown section 7: explosions travel through the interior into docked ships. |
| Crew leave hatches and walk or tether along the outside of a moving ship to reach radiators, breaches and external systems | MISSING | Section 7 (line 460) | Exterior repair (EVA). Rundown only allows walking and repair inside the ship. |
| EVA crew can die from fire, explosions, heat or the ship's own manoeuvres; crew loss cuts crew capacity until replaced or rescued | MISSING | Section 7 (line 460) | Rundown: dead crew stay dead unless there is a respawn chamber (section 6). The EVA death causes are new. |
| Boarding teams can land outside and cut into a hatch; small hull-mounted security weapons guard the routes | MISSING | Section 7 (line 460) | Exterior boarding route. |
| No free-flying jetpack combat: movement is surface-bound or tethered; brief controlled traversal is allowed | MISSING | Section 7 (line 462) | Owner rule for infantry movement. |
| Infantry equipment: gun, laser, grenade, rocket launcher, cutting torch, medkit; mechs are slower, resist frontal fire and can carry anti-small-ship launchers; medics and engineers support crews | MISSING | Section 7 (line 463) | Not in rundown. |
| Breach and repair consequences: access, fire, hull integrity, lost parts, door power, life support, radiation leakage | MISSING | Section 7 (line 464) | Rundown breach is pressure loss only. Other consequences are new. Fire is in conflict (see above). |
| Interior boarding and EVA work on a per-ship local frame; only occupied or contested interiors run in full; idle ships keep coarse, durable interior state | IN RUNDOWN | Section 7 ENGINEERING (line 467); section 6 | Rundown: an interior sleeps until a penetrating hit, someone aboard, repair or boarding. |
| Boarding and damage must not create duplicate loot or a second reactor reward | MISSING | Section 7 ENGINEERING (line 467) | Owner rule. Ties to exactly-once settlement. |
| Reconnect: reclaim your own ghost; you cannot join an already-launched ship as a new crew member | MISSING | Section 7 ENGINEERING (line 467) | Prior owner decision cited by source (not in the chunks read). Rundown has no reconnect rule. |
| Rad-divers submerge into one or more radiation types; slow and stealthy; affinity-specific risks | MISSING | Section 8 (line 471) | Future class. Same as the submerged-band row above. |
| Radiation can be pushed, dragged or sprayed to open safe paths or cast hazards; the weather service validates and stores the effect, not the client | MISSING | Section 8 (line 472); section 16.6 (line 593) | Weather manipulation ships (pushers, tugs, sprayers) with energy budgets, cooldowns and decay. Rundown has no player weather change. |
| Future bio-engineered ship and faction seed (crystallised strange shapes); biological weapons, mutant boarders and living ships are speculative, not release content | MISSING | Section 8 (line 473) | Lore only. Plant small hints; add no mechanics. |
| Dynamic markets; ship building and repair take time, parts and currency; no artificial rarity by hiding items | MISSING | Section 9 (line 477) | Rundown has player-set prices and repair costs Amann. Time costs and the rarity rule are new. |
| Returning to stations to sell or store recovered gear and materials | IN RUNDOWN | Section 9 (line 477) | Rundown section 9 (market, sell at stations). |
| Clans and fleets earn collective resources, taxes and revenue; they pay for capitals and recruits | MISSING | Section 9 (line 478) | Rundown open question 31 (clans not designed). |
| Insurance or ship-loss reimbursement as a contract benefit | MISSING | Section 9 (line 478); section 9 ENGINEERING (line 483) | Rundown lists insurance as an undesigned idea only. Source gives the design: capped payout, verified losses, premiums, treasury solvency, fraud protections. |
| Hire mercenaries by level, approximate material or fleet worth, and reputation | MISSING | Section 9 (line 479) | Rundown has a hidden REP tracks, but no hire criteria. |
| Hidden REP is not shown as an exact number; coarse bands; badges and verifiable outcomes | IN RUNDOWN | Section 9 (line 479) | Rundown REP: hidden tracks, others see badges and plain history. |
| REP moves slowly over days by outcomes (contracts kept or broken, rescues, feedback); limit vote brigading and retaliation | IN RUNDOWN | Section 9 (line 480) | Rundown: moves slowly, votes weighted. Anti-brigading limits are new. |
| Saved contract templates, negotiation, wages, repair cover and mission roles | MISSING | Section 9 (line 480) | Rundown has escrow and terms. Templates, negotiation, wages, repair cover and roles are new. |
| Jettisoned cargo is a unique authoritative world item; owner claims and pickup restrictions; never also in the original inventory | MISSING | Section 9 (line 481) | Rundown open question 28 covers wreck contents. |
| Insurance, escrow and fraud rules: capped payout; no profit from self-destroying insured ships or farming allied kills; separate clan budgets; marketplace manipulation review | MISSING | Section 9 ENGINEERING (line 483) | Owner rule against exploits. |
| Replay: authoritative actions and world changes are recorded so battles can be reconstructed, reviewed and spectated; checkpoints plus event log | IN RUNDOWN | Section 10 (line 487) | Rundown "recorded history" (glossary). Reconstruction and spectating use is new. |
| Anonymised rapid tribunals for cheating complaints (evidence, defence, anonymous jury vote, one reply, final vote) | MISSING | Section 10 (line 488) | Owner idea. Needs written policy before launch (see below). |
| Independent watchdog workers scrutinise suspicious players without slowing combat; impossible actions are blocked outright; statistical suspicion is a review prompt only | MISSING | Section 10 (line 489) | Owner rule: suspicion is not guilt. |
| Mouse-movement telemetry as a cheat signal (EXPLORE): not reliable proof; use bounded authoritative intent and aim logs instead; any input telemetry needs purpose, retention limits and privacy review | MISSING | Section 10 (line 490) | Privacy caution. Do not collect raw cursor streams indefinitely. |
| Good-standing players may get lighter optional scrutiny but never weaker core validation; no account skips authorisation, speed, hit or anti-duplication checks | MISSING | Section 10 (line 491) | Owner rule. |
| Tribunal policy before launch: evidence redaction, juror eligibility, conflicts, privacy, appeal, moderator oversight, false-accusation protection; a vote is one input, not irrevocable punishment | MISSING | Section 10 (line 492) | Written policy required. |
| Mission UI: menu panels, slowly rotating planet background, choose safe drop windows, scan radiation and resources | IN RUNDOWN | Section 11 (line 496) | Rundown section 1 (orbit: pick drop point, read weather radar). |
| Client draws only the camera-visible hemisphere on the GPU; server keeps weather and regions for the whole globe, including the far side | MISSING | Section 11 (line 497) | Client render optimisation only. Server does not skip the far side. |
| Orbital scanners: free or basic local scans; paid, electricity-consuming global scans; accuracy depends on radiation; results hidden from unsubscribed clients; computed server-side | MISSING | Section 11 (line 498) | Rundown has the orbital feed (sections 3 and 8) but no paid scan tiers. |
| 10x7 demo cargo bay | SUPERSEDED | Section 11 (line 499); section 15 (line 541) | Source supersedes the demo bay with hull-specific layouts (line 541). Not from a 13e to 13h decision. |
| Sortie state flow: ORBIT_STAGED, INBOUND, AIR_COMBAT, MAIN_LAYER, EXTRACTING, ASCENDING, ORBIT_SAFE, SETTLED; damage and energy carry across phases; transitions are idempotent; some players stay in air or submerged careers | MISSING | Section 12 item 1 (line 503) | Rundown has a core loop (orbit, drop, planet, climb, orbit) but no named states. |
| Ownership by service: ship or fleet worker for motion and stats; interior worker for occupied actors and doors; weather coordinator for fields; economy service for value; gateway for input; epoch fencing; once-only settlement | IN RUNDOWN | Section 12 item 3 (line 505) | Rundown service ownership (glossary and section 11). Fencing is a new detail (see the ownership-transfer row). |
| Performance: 8,000 players and 75 ms are not established capacity; use AOI, batch damage, capped wrecks; per-engagement barriers only with proof; GPU visuals never decide outcomes | MISSING | Section 12 item 4 (line 506) | Rundown has no AOI or wreck cap rule. The "GPU never governs outcomes" rule is new. |
| Security: no direct browser to NATS; no client authority over weather, loot, damage, market or REP | IN RUNDOWN | Section 12 item 5 (line 507) | Rundown: gateway is the only entry; validators check ownership. Client authority list is also a MISSING row (section 15 earlier). |
| A new feature is a new service (rundown) versus content as data and no service per weapon or craft (source) | CONFLICT | Section 12 item 6 (line 508); rundown section 11 "A new feature is a new service" | Source: weapons and craft are data and processes only where isolation or scale justify them. The rundown's "new feature" is a server service. Not strictly opposed, but the wording differs. Rundown is newer. Resolve in the rundown text. |
| Four-affinity system: environment radiation, crystals, weapon energies, shields, plating, fleet outfitting and EVA survival form one system | MISSING | Section 16 intro (line 549) | Rundown has crystal cores by radiation type only. Weapons, shields and plating carrying affinity are new. |
| Four canonical names Cinder, Bloom, Brine, Halo | IN RUNDOWN | Section 16 (line 551); section 2.3 | Rundown glossary and section 3. |
| Colour examples (red, green, blue) are illustrative only; keep icon and pattern cues for colourblind players | MISSING | Section 16 (line 551) | Accessibility rule. |
| Cycle: Cinder beats Bloom, Bloom beats Brine, Brine beats Halo, Halo beats Cinder (clockwise) | IN RUNDOWN | Section 16.2 (line 555); rundown section 3 (colour wheel) | Consistent with the rundown wheel (each type has two neighbours and one opposite). |
| Opposite pair treated as neutral (source 16.2) | SUPERSEDED | Section 16.2 (line 556) | 13e/13g (2026-12-10): opposite types are not neutral. Opposite is 66% worse. |
| Radiation drain multipliers: same 0.25, strong 0.6, opposite 1.0, weak 1.6 | CONFLICT | Section 16.2 (line 557) | Rundown and 13e/13g: own type 100%, neighbour 33% worse, opposite 66% worse; all three are settings. Source numbers are prototype test defaults, not for weapon damage. Rundown wins (newer). |
| Same-colour fields add influence and merge; competing colours give a seam whose strength depends on the fields; battery-weighted boundary control; shelter; attrition; boost cost; crystallisation on energy loss | MISSING | Section 16.2 (line 558) | Rundown seams and fronts are IN RUNDOWN (sections 3, 13g). Field merging and battery-weighted boundary control are new. |
| Seam pressure visuals: colliding fronts spark and glow; separating fronts tear and darken | MISSING | Section 16.2 (line 559) | Visual only, from the 08-weather prototype. |
| Ten named pair events from the v12 spec (The Forge, Sinkmaw, Overbloom, Flashover, Quench Fracture, Wildfire Front, Detonation, Frost Lattice, Squall, Pollen Storm) are not implemented; recover the spec, do not invent | MISSING | Section 16.2 (line 559); section 16.6 (line 591) | Names are only a list; mapping and physics must come from the original v12 spec or owner approval. |
| Weapons, shields and plating carry affinity (crystal, plating and shield types); same-colour protection resists the same energy kind | MISSING | Section 16.3 (line 562) | Rundown has damage classes (kinetic, energy, explosive, ion, radiation) and shield types, with no affinity matching. |
| Four separate rule tables: radiationExposure, energyDamage, hullDamage, stormReaction; data-driven, not final numbers | MISSING | Section 16.3 (line 565-568) | Not in rundown. Coefficients may differ by table. |
| Balance guardrail: consistent four-way language, not identical coefficients; kinetic, heat, pressure and explosion still work; no universal best colour and no permanent immunity | MISSING | Section 16.3 (line 570) | Owner rule against one best colour. |
| Gear mix trade-off: a homogeneous fleet is strong in its own conditions but can be countered; mixed fleets cover more at the cost of storage, repair and logistics | MISSING | Section 16.3 (line 572) | Verify with balance tests. |
| Exterior EVA or a breached interior exposes crew to radiation, atmosphere, fire, heat and projectiles; intact hull plating shields crew; a breach opens a protected area to radiation | MISSING | Section 16.4 (line 575) | Rundown has no crew radiation exposure. |
| Infantry: less health and shorter unprotected EVA time; possibly stronger personal shield with less health (tentative) | MISSING | Section 16.4 (line 576) | Tentative, not locked. |
| Exosuit or mech: heavier armour and health, more power, larger reactor, battery and heat needs; possibly weaker active shield (tentative) | MISSING | Section 16.4 (line 577) | Tentative. |
| Affinity-specific shields and plating chosen at loadout, limited by slot, power, heat and manoeuvrability; exterior repair is a risk and reward trade | MISSING | Section 16.4 (line 578) | Owner direction. |
| Separate values: shieldCharge, powerReserve, health or armour, radiationDose, heat, oxygen or life support; no single HP pool | MISSING | Section 16.4 (line 579) | Rundown keeps hull, energy and heat separate (IN RUNDOWN). Radiation dose and oxygen are new. |
| EVA HUD: affinity, exposure estimate and run-time, charge, health, equipment heat, safe return route; estimates are imperfect under poor sensors and not spoofable | MISSING | Section 16.4 (line 580) | Presentation rule. |
| The seam is dangerous: fronts collide, exchange energy, form lightning and storms, and cause persistent damage; do not treat the boundary as a resting place | IN RUNDOWN | Section 16.5 (line 583) | Rundown section 3 (danger margin along fronts and zone edges; players cannot ride the edges). Lightning and energy exchange are new. |
| Tactical rule: cross a seam roughly perpendicular to limit time in the band; avoid following it | MISSING | Section 16.5 (line 583) | Design guidance for players. |
| Seam authority: weather publishes seamDanger, flowVector, fieldType, intensity, revision and persistent disturbances per subscribed tile; ships integrate exposure along the moved segment each tick | MISSING | Section 16.5 (line 585) | Rundown checks weather only when it changes under a ship (section 3). Integrated exposure along the path is new. |
| Seam effects: shield drain, overload, heat, sensor interference, navigation disturbance, component damage, brief immobilisation; fast travel along a seam means sustained exposure, quick crossing is less punishing | MISSING | Section 16.5 (line 585) | Effect list. Rundown danger meter does damage only. |
| Weather reactions: one radiation consumes or displaces another; flow into newly opened space; pressure-driven winds; collision storms; lightning; natural crystal formation at certain seams | IN RUNDOWN | Section 16.6 (line 590) | Rundown: storms when gases use each other up; Band Lab bands flow and form eddies; crystal rain at seams. Lightning and pressure-driven flow into new space are new. |
| Weather pair-event matrix: versioned symmetric and asymmetric pairs (same-type merge, dominant and consumed, opposite, pressure gradients, wind, reaction intensity) | MISSING | Section 16.6 (line 591) | Rundown has no pair matrix. |
| Derived crystals are persistent world resources under the same mining, claim, value and anti-duplication rules; not created from cosmetic rendering or a client's seam report | MISSING | Section 16.6 (line 592) | Rundown rain crystals are minable and capped (IN RUNDOWN). Authority and anti-duplication rule is new. |
| Weather manipulation ships (pushers, tugs, sprayers) change authoritative local weather; energy budgets, cooldowns, area caps and decay stop global manipulation | MISSING | Section 16.6 (line 593) | Owner rule. Ties to the rad-diver and push row. |
| Performance: coarse pressure grids with changed-tile deltas; analytic seam maths; event-driven crystal formation; GPU storm particles; no server particle CFD; no per-ship weather poll | IN RUNDOWN | Section 16.6 (line 594); rundown section 3 | Rundown: weather checked only when it changes under a ship, never polled. Grid detail and GPU storms are new. |
| Two-stage hit resolution: shield and plating in turn, producing module damage or crew injury | MISSING | Section 16.7 (line 599) | Rundown has shield pass-through and partial hull damage (section 5). Two-stage plating is new. |
| Crystal affinity open choices: hybrid affinities or one primary type; cost of switching type mid-sortie | MISSING | Section 16.10 (line 624) | Open, to discuss. Not settled. |
| Typed guns: are guns typed only when they fire crystal energy, or can kinetic and thermal beams have their own damage types? | MISSING | Section 16.10 (line 625) | Open. |
| Which seam pairs generate mineable crystal, at what controlled spawn rate and depletion rule | MISSING | Section 16.10 (line 626) | Open. Related to rundown open question 3 (crystal supply and caps). |
| How radiation types consume each other: absolute conversion, decay, counterpressure, or reactions at the overlap | MISSING | Section 16.10 (line 627) | Open. Related to the consume-and-displace weather row. |
| Crystal yield tracking and anti-farming against players who shape the weather | MISSING | Section 16.10 (line 628) | Open. Rundown open question 3 asks the same. |
| A crew member in an exposed corridor when a breach crosses a seam: what happens and what gear repairs it | MISSING | Section 16.10 (line 629) | Open. |
| Exosuit versus infantry shielding, health and energy trade-off; per-faction baseline equipment | MISSING | Section 16.10 (line 623) | Open. Factions are not in the rundown. |
| Crystal spawns have one resource authority, and a spawn identity stops seam-replay duplicates | MISSING | Section 16.7 (line 601) | Owner rule: no duplicate crystal spawn on replay or restart. Same single-writer idea as the item and value rules. |
| Do not spawn a process per actor or room for infantry and EVA; they run as a bounded capability inside live ship interiors | MISSING | Section 16.8 (line 610) | Scale rule. Same spirit as the modularity row (section 12 item 6). |
| Player career history: stable player ID; role-aware contributions (escort saved, AA coverage, medics, extraction, spotting, journalism); public, private, faction-only and moderation views kept distinct | MISSING | Section 17 "Career record" (lines 663-668) | Owner direction (2026-11-23). Player can review their record and challenge false claims. No raw anti-cheat signals, private chat or mouse traces exposed. |
| Replay annotations: stored against the replay ID and tick, with an optional actor or object; visible only to entitled viewers; delayed release and fog-of-war redaction | MISSING | Section 17 "Replay annotations" (lines 672-674) | Types kept apart: private coaching note, public commentary, battlefield citation, tribunal evidence note, personal praise. |
| Commendations and honours: verify participation; limit repeats between the same pair; diminishing returns; attach to a timestamped action; honour names are examples only | MISSING | Section 17 (lines 675-676) | Symbolic and non-competitive by default. Not a route to powerful game assets. |
| Journalist role: bookmark battles; view eligible replays; link evidence; publish articles marked verified, statement, speculation or opinion; corrections; no unrestricted live view | MISSING | Section 17 "Journalists" (lines 680-685) | Press credentials may be faction-level; never automatic access to restricted evidence. No currency created from posts or commendations. Fame possible without fighting. |
| Item history and provenance: who made, owned, traded or sold an item and key events, including its owner's death; linked to career records by common event IDs | IN RUNDOWN | Section 17 owner vision (line 649); section 9 | Rundown section 9: items record where they came from and who held them. Death events and linking to career and battle records are new. |
| Conduct, contract reliability, faction standing and wanted or bounty status are separate tracks; do not combine into one score | MISSING | Section 17 (line 648); section 18 (line 733) | Rundown REP has several hidden tracks (IN RUNDOWN). The four named tracks and the no-merge rule are new. |
| Legal events (warrants, bounties) are in-world events, not proof of poor conduct; no self-capture, friendly collusion or alt bounty farming | MISSING | Section 17 "Connecting" (line 690) | Outlaw career is legitimate gameplay (section 18). |
| Not joining a mission, refusing a voluntary order, or being an outlaw does not lower conduct reputation; fulfilled contracts and punctual rescues can raise reliability | MISSING | Section 17 (line 692); mission decision (line 816) | Owner rule. |
| Gameplay event backbone: one durable, idempotent event store with versioned event IDs (tick, authority epoch, actors, targets, causation, visibility scope) | MISSING | Section 17 technical notes (line 696) | Proposed, not approved. Player notes and news are moderated content, never simulation authority. |
| One common world, one factual event authority; overlays and matchmaking policies must not create a second timeline | MISSING | Section 17 (line 701) | Owner rule against incompatible timelines. |
| Durable recording and archive work stay off the 75 ms combat path (outbox, asynchronous indexing) | IN RUNDOWN | Section 17 (line 700); section 11 | Rundown: value goes to the hot log with an archiver; nothing about contracts runs on workers or the conductor. Specific outbox design is new. |
| Unresolved: which career categories are mandatory, optional or private; can participants hide fleet or trade information before declassification? | MISSING | Section 17 unresolved (line 714) | Open. |
| Unresolved: can any player be a journalist, or is a licence needed? What publication and moderation rules apply? | MISSING | Section 17 unresolved (line 715) | Open. |
| Unresolved: are commendations symbolic, slow reliability evidence, direct rewards or a mix; how is farming prevented? | MISSING | Section 17 unresolved (line 716) | Open. |
| Unresolved: replay delay levels for participants, press and public; whether all item custody events stay visible to buyers | MISSING | Section 17 unresolved (lines 717-718) | Open. |
| Fleet mass, command rank and experience rank kept as separate signals, alongside conduct, reliability, faction REP and wanted or bounty status | MISSING | Section 18 owner directions (line 733) | Rundown has REP and Level from XP only. 13h refers to Command Rank and mission quotas in this file. |
| Fleet mass totals are kept as separate fields: owned, deployed, assigned command and allied mass; a hull is never counted at two levels of the chain | MISSING | Section 18 reconciliation (line 750) | Owner-stated counting rule. Open: what fleet mass counts (open Q3). |
| Command Rank: earned from completed command duties and outcomes, not from owning capital ships | MISSING | Section 18 reconciliation table (line 747) | Replaces the "visible Command" term. 13h says rank sets mission quotas and hires. Numbers are open. |
| Experience Rank: regulates official station market purchases and licences, not whether salvaged gear works | MISSING | Section 18 reconciliation table (line 748) | Partly answers rundown open question 30 (what Level unlocks). |
| Credit levies and fines for verified in-world offences (contraband, unpaid docking fees, contract breach, destroyed protected assets) | MISSING | Section 18 "levy policy" (line 754) | Unit: the Amann, not credits (13g). Source's "credits" wording is superseded. Penalty must not apply just for being an outlaw. |
| Levy process: charge, then adjudication or appeal, then payment or lien; bounded schedule; no debt spiral; protected recovery path; no double payment | MISSING | Section 18 (line 755-756) | Liens and docking restrictions preferred over forced balance seizure. |
| Real-world misconduct (harassment, cheating, abuse) is handled by conduct moderation, not a credit tax; wealth cannot buy immunity | MISSING | Section 18 (line 757) | Owner rule. |
| Bounty target is worth more captured alive than killed; hunters need reasons to disable, board, contain and transport | MISSING | Section 18 "Bounty hunters" (lines 735, 763) | Owner direction. |
| Bounty contracts: lawful criteria, payout escrow, warrant validity, anti-farming; a warrant has a unique adjudicable lifecycle (no respawn to dodge a case, no repeat capture for rewards) | MISSING | Section 18 (lines 762, 765) | Owner rule. |
| Capture is not permanent imprisonment: bounded custody, rule-driven escape or settlement, timely return to play; release affects wanted or faction records, not conduct | MISSING | Section 18 (line 764) | Owner rule. |
| Death: player identity is separate from physical body, seat, inventory location and crew authority | MISSING | Section 18 "Death and clone handling" (line 769) | Engineering recommendation. Rundown open question 20 (respawn chamber and the next step after death). |
| Critical injury: bounded incapacitation at a health threshold; rescue window for medic, ally or enemy; body stays in world; no invulnerability | MISSING | Section 18 Outcome A (lines 771-773) | Recommendation. Armour or reactor hits may be instantly lethal. |
| Captured alive: bounded custody, higher bounty only after custody validation; no duplicate body, loot bag or teleport through suicide, disconnect or cloning | MISSING | Section 18 Outcome B (lines 775-778) | Reconnect resumes the same character and body (ghost reclaim). |
| Death and cloning: a recorded identity enables a replacement body at an authorised facility; NOT owner-confirmed; alternatives listed | MISSING | Section 18 Outcome C (lines 780-781); open Q1 (line 797) | Rundown mentions a respawn chamber (older "cloning station") and asks what happens next (open Q20). |
| After death: career, command record, faction relations, warrants and item histories persist; wreck, cargo and gear stay where they were; replacement loadout only from real inventory | MISSING | Section 18 Outcome C (lines 782-783) | Duplicate gear or cargo at cloning is forbidden. |
| Clone facilities: lawful orbital station for eligible players; clinics or outlaw bases where supported; criminal status limits access but never strands a player | MISSING | Section 18 Outcome C (line 784) | Costs and delay (clone fee, insurance, replacement armour, travel) without permanent rank loss by default. A clone cannot instantly rejoin a mission. |
| Mass casualties (AoE or beams): record the death once and enqueue clone, career and insurance accounting outside the 75 ms tick; settle money and items idempotently | MISSING | Section 18 Outcome C (line 786) | Owner rule against blocking the tick. |
| Lifecycle transitions are atomic and server-authoritative (active, incapacitated, rescued, captured, dead, clone-authorised, clone-activated); a client "I died" or "I captured" message is never accepted | MISSING | Section 18 Security (lines 790-791) | Stable player_id, unique body_id, death_event_id and claim IDs. |
| Bounty release and credit levy never block the tick or double-pay under retries, worker recovery or concurrent transfers | MISSING | Section 18 Security (line 792) | Owner rule. |
| Exploit tests required before broad multiplayer: spawn-camping, insurance abuse, staged bounties, death teleport, clone hopping, reconnect escape | MISSING | Section 18 Security (line 793); suggested slice (lines 806-807) | Release gate. |
| Open: cloning as the canonical recovery; incapacitation for infantry and exosuit hits; what Fleet Mass counts; evidence for Command Rank; which factions may levy, enforce warrants or license cloning | MISSING | Section 18 open questions (lines 797-802) | Open. |
| Missions: a voluntary group operation with an explicit fractal chain of command; only a mission confers command authority; units stay under the player's control; declining a mission or command carries no REP penalty | IN RUNDOWN | Mission decision (line 816); rundown 13g ("Mission: you are under someone's control, or control others") | Rundown matches the core definition. The no-penalty rule and the command-authority limit are new. |
| Contracts are independent, enforceable agreements to deliver results; a contract never grants tactical command to the buyer | MISSING | Mission decision (line 816) | Rundown: contract is a job with strangers (13g). Command-free contract rule is new. |
| Contract example: 1,000 total, 500 on sign-on for committing service and up to 500 for objectives; define sign-on vesting and cancellation; pay held in escrow before acceptance | MISSING | Mission decision (line 818) | Rundown has escrow and staged pay (sections 2, 13f). Sign-on vesting and cancellation rules are new. |
| Bonus predicates use combat, position, mission, cargo and event records, never client self-report; payout is server-authoritative, idempotent and auditable | MISSING | Mission decision (line 818) | Owner rule. |
| No-opportunity case: if a defender stays on station and no enemy appears, fulfilled service still pays; kill-linked bonuses may go unpaid; the employer may pay them anyway | MISSING | Mission decision (line 820) | Owner-confirmed direction. |
| Reviews: mercenaries review employers and employers review hires; reviews refer to verified contracts and replay events; anti-retaliation and anti-collusion; a review is not proof of wrongdoing | MISSING | Mission decision (line 820) | Distinguish fulfilling written terms from generosity. |
| Concurrent contracts allowed only when active commitments are disclosed; the server flags opposing interests, time clashes, exclusive tasks and hostile targets; standard terms: Strict, Approval Required (default), Open | MISSING | Mission decision (line 822) | Owner-confirmed. Undisclosed conflict breaks the disclosure duty. |
| Secret or espionage contracts: a future optional mechanic; secrecy is not an automatic conduct or anti-cheat violation | MISSING | Mission decision (line 822) | Future. Needs in-world contract rules first. |
| Mission creation quota per day and hires per mission depend on Command Rank; numeric caps undecided; new pilots not presumed bad; poor employers may need higher pay or escrow | MISSING | Mission decision (line 824); 13h | 13h (2026-12-10) confirms rank sets quotas and hires and points to this file for detail. Numbers still open (rundown open Q27). |
| Drop-location UI blocks the R12 preview: globe selection works only in orbit; drop button rejects misalignment beyond about 15 degrees; no explicit confirm; no advance or align aids | MISSING | R12 owner home-test finding (lines 828-834) | UX bug report, not a design rule. Needs a selected-target confirm, window status or countdown, an explained disabled launch state and a full click-to-drop browser test. Do not polish the old minigame. |
| Orbital navigation versus direct-click planetary map: R14 (2026-11-24) replaces the orbital window with a click-to-destination map; ships go straight into descent; lat/long targeting | CONFLICT | R14 implementation note (line 842); rundown section 3 | Rundown (2026-12-10) keeps the orbital gateway and landing ring and drop window. Rundown is newer, so keep it. Owner should confirm which drop method is live. |
| Map zoom from 100x wide view to close view by landing time | MISSING | R14 note (line 842) | Presentation rule. |
| Eight optional module switches (combat, salvage, weather, rescue drafts, wreck recovery, commodity market, map terrain, tactical overlay); each optional module can be paused; essential identity, command, mission truth and settlement stay on | MISSING | R15 milestone (line 844) | Owner order: every optional module disableable. Rundown has no feature switches. |
| Mission status note: cross-player MMO, multi-layer live capital combat, interiors, crew, trading, mercenaries, reputation and 8,000 players NOT built | MISSING | R15 milestone (line 845) | Status only. Included so the rundown does not read as built. |
| Command menu: seven-tab menu as the direct entry; existing modes and garage reachable from it | MISSING | 2026-11-28 and 2026-11-29 notes (lines 848, 851) | Not in rundown. The referenced addendum COMMAND_MENU_DESIGN_2026-11-28.md was not in this file and was not read here. |
| Faction and ancient-crystal concepts in the command-menu addendum | MISSING | 2026-11-28 note (line 848) | Referenced addendum not read here. Ancient crystal is not in the rundown. |
| Miniature persistent MMO: repeat deployment; no arbitrary economy or ship resets | MISSING | 2026-11-29 note (line 851) | Owner decision. Rundown value rules (section 9) cover uniqueness only. |
| Orbital activity continues independently when no pilots are on the surface | MISSING | 2026-11-29 note (line 851) | Rundown says players on the ground must call supplies (section 3). Independent orbit is new. |
| Dropship status panel: a compact bottom panel for the selected dropship showing bay and cargo or ship status without covering the tactical view | MISSING | 2026-11-29 note (line 851) | UI owner decision. |
| Authorised ships dock by entering an opened bay; fleet-owned ships need a configurable minimum fleet rank | MISSING | 2026-11-29 note (line 851) | Rundown has carrier hangars but no docking by bay entry or fleet rank gate. |
| Modular bus and services with explicit authority and separate feature gates | MISSING | 2026-11-29 note (line 851) | Owner rule. Keep one feature gate per system. |
| Open roster: players join and leave at any time with no fixed seats | IN RUNDOWN | Source note 2026-11-29 (line 851) contrasts with the experimental fixed-roster build; rundown section 10 | The fixed roster is an implementation status, not a design change. |

## Not turned into rows

Process, status or implementation text with no game rule: source section 0 (agent instructions), section 6 (status ledger), section 9 (R13 phase plan), section 10 (I/O matrix), section 12 (handoff prompt), section 13 (provenance), section 16.8 (reuse table), section 16.9 (vertical slice), section E (R12 test log), the 2026-11-24 and 2026-11-29 execution notes beyond the rows above, the NATS subject lists (section D and 16.7, which are proposals), and server-only detail (SQLite DDL, ports, worker counts). Where one of these carried an owner rule, the rule has a row.

Not covered here: COMMAND_MENU_DESIGN_2026-11-28.md, which the 2026-11-28 note links to, was not in this read. The 13h pointer to "Command Rank, mission quotas, hires per mission, escrow, histories and reviews" resolves to section 18 of this same file, which was read.

## Counts

- CONFLICT: 11
- IN RUNDOWN: 53
- MISSING: 214
- SUPERSEDED: 5
- TOTAL rows: 283

## MISSING and CONFLICT items

- MISSING: Persistent player career record
- MISSING: Annotate verified battle replays; commend teammates
- MISSING: Journalist players publish source-linked battle reporting
- MISSING: Target 8,000 simultaneous players
- MISSING: Deliberate powerful AoE that can clear large visible ship groups
- MISSING: AoE: one explosion event, not thousands of projectiles or fragments
- MISSING: AoE: spatial broad phase, then narrow phase
- MISSING: AoE: one authorised owner applies damage, once per victim
- MISSING: AoE: cap event storms without losing legitimate damage
- MISSING: Destruction is bounded: one idempotent wreck record per ship
- MISSING: AoE critical test fixtures
- MISSING: Banking and loop manoeuvres (scripted), keeping predictable base movement
- MISSING: Hardpoints, turret arc and traverse, weapon groups
- MISSING: Player-operated turrets and missiles on larger ships
- MISSING: Slow small ship that can fire independently of heading
- MISSING: AI OFF by default
- MISSING: Private stations may be attackable in a future release
- MISSING: Dropships carry players and ships; passengers take damage if the dropship is hit
- MISSING: Missiles, rockets and torpedoes as weapon types; capital-ship missiles and beams
- MISSING: Weather fronts and fields persist across orbital, regional and local views (planetary to regional to local zoom)
- MISSING: GPU batching and instancing; preserve the R10 combat renderer
- MISSING: Descent is steerable in continuous third-person 3D; trajectory and drift set the shared-world spawn
- MISSING: Atmosphere and cloud visuals reflect altitude and speed
- MISSING: Weather affects energy drain, mining and extraction costs, scanners, engine and weapon performance, and equipment mitigation
- MISSING: No stacked bonuses for crossing borders between weather zones
- MISSING: Scanners identify crystal and resources; cutters, drones, moving wrecks
- MISSING: Weather-dependent harvesting efficiency
- MISSING: Tetris-style cargo grid with weight, volume, compatibility, detachment and equipment limits
- MISSING: Push-your-luck is the economic centre: stay longer for more loot at growing risk
- MISSING: Persistent missions, manifests, cargo, recovered commodities, sales, repairs and upgrades
- MISSING: No client-provided market prices or payouts
- MISSING: Escrow, player-created missions, rescue contracts, REP and corporate factions (future)
- MISSING: Corporate factions
- CONFLICT: Conductor owns scaling decisions, worker lifecycle, leases and handoff
- CONFLICT: Mobile combat territories follow fleets (amoeba envelopes); boundaries are authority lines, not walls
- MISSING: Ownership transfer protocol: 8 steps with epoch and fencing token
- MISSING: Scaling thresholds: prewarm at about 78%, split at about 80%, merge at 45-50%
- MISSING: Scaling on tick slack and available CPU and memory, not CPU% alone; forecast pressure (projectile count, contact density, action rate)
- MISSING: Several logical workers may share one CPU core; scaling is capped by total CPU and memory
- CONFLICT: Warm spare: one idle worker when affordable; prewarm when a worker struggles
- MISSING: Top-down or bottom-up partition for handoff
- MISSING: Three weather tiers: planetary, regional, local (tiles activated only near subscribed ships)
- MISSING: Weather tick rates: planetary about 5 s, regional about 750 ms, local about 350 ms
- MISSING: Regional weather runs with zero players; storms persist across empty regions and seams
- MISSING: Weather tiles send material-change deltas; ships cache weather and sample it locally
- MISSING: Player-made local weather changes survive tile retirement; effects aggregate upward
- MISSING: No server-side weather render worker; GPU draws visual weather
- MISSING: Android and tablet browser compatibility matters
- MISSING: Tablet companion or remote display
- MISSING: SQLite retained for local previews until evidence justifies a server DB
- MISSING: Visualiser collapsed by default; read-only NATS bus viewer; ops controls later and never public by default
- MISSING: Open: crew invites, seat switching, disconnect behaviour, cameras, reward sharing, station counts
- CONFLICT: Planet diameter and atmosphere dimensions
- MISSING: Server authoritative for scans, weather bonuses, damage, loot, cargo, escrow, credits and REP
- MISSING: Threat model: validators alone do not stop exploitation; account and crew authorisation, anti-cheat and economic abuse controls are needed
- MISSING: Fleet travel between regions (world topology)
- CONFLICT: Shared XY world with altitude layers: SURFACE, LOW_AIR, HIGH_AIR, ORBIT
- MISSING: Simulation domains are not dedicated cores and do not match fleet or weather ownership
- MISSING: Cross-layer actions are tick-stamped messages; no direct access to another worker's memory
- MISSING: Bombing runs: air unit drops a bomb on a ground footprint; surface worker resolves; AA may intercept in windows
- MISSING: Dedicated anti-air guns on dropships (targetLayers, traverse arc, ammo or energy, line of sight)
- MISSING: Artillery shot as an analytic ballistic trajectory with sparse interception checks
- MISSING: Long-range guided missiles and torpedoes: update only on material change; bounded lifetime; one damage outcome across layers
- MISSING: Huge beams: authoritative swept-volume event with firing interval; server samples hits; batch casualties through spatial index; clients draw GPU beam
- CONFLICT: Aerial weather is derived from the same planetary/regional/local state using altitude profiles
- MISSING: One WebGL renderer draws each layer camera; no large per-object CPU canvas loops
- MISSING: Topology or layer is not authority: one owner applies damage, even when a fleet shard spans altitudes
- MISSING: Fleet tracker is a logical service (membership, wings, rally zones, roles, hangars, command, contracts), not a permanent process
- MISSING: Small fighters subordinate in scale, with specialised uses (interception, scouting, weak-point attack, covering a retreat)
- MISSING: Command inputs target wing and rally abstractions; server checks commander permission, contracts and fleet version; a wing order is one event plus durable per-member assignments
- MISSING: Mercenary contracts: offer, counteroffer, accept; escrow; wage shares; rescue; REP; defection and retreat terms; settlement server-side and idempotent
- MISSING: AI off by default unless an authorised mode enables it; old bot maths is reusable only as prototype
- MISSING: Isolate combat tick traffic from ledger durability and admin telemetry (NATS subjects)
- MISSING: Scale only when measured; load scenarios: 500-unit mass casualty, 1,000-missile worst case, mass beams and bombing
- MISSING: Exact boundary and transition immunity rules, decided before build, to stop exploits at the orbit boundary
- MISSING: Enter on the right-hand side of the window and escape near the left-hand side, before the planet carries the region out
- MISSING: More valid orbital entry windows activated as population grows; window geometry and world longitude are authoritative
- MISSING: Manual descent: fly the real dropship through the shared air layer; no minigame
- MISSING: Turbulence, interceptors and forced evasion consume mission energy; poor control gives a wrong landing zone or a low arrival reserve; attackers can shoot the craft down before arrival
- MISSING: Surface mission: fighters, miners, infantry, mechs and support ships; ship loss and damage change the extraction plan
- MISSING: Physical loading under fire: recover into hangars; pack irregular cargo into hull-specific cargo grids; choose what to leave
- MISSING: Deliberately abandon fighters to make room for loot
- MISSING: Contested ascent: energy, cargo mass, damaged parts and escort decide the climb; enemy air mercenaries may intercept
- MISSING: Voluntary jettison of cargo to survive, to bait attackers, or to let allies recover it
- MISSING: Descent uses the same mission energy pool; no separate arcade energy bank
- MISSING: Submerged band ships: rad-divers (slow, stealthy, affinity-specific risks) and hunter or anti-diver craft (passive then active torpedoes)
- MISSING: Upper-air craft are mostly paid mercenaries (escorts, interdiction, bombing, AA suppression, salvage), since they often cannot descend to the resource layer
- MISSING: Boarding and repair can happen while the containing ship moves and is under attack
- MISSING: One canonical planet frame (position, time, entity ID, altitude or depth, radiation affinity); layers are regimes, not copies of ships
- MISSING: AA coverage drawn as geometry (circles, sectors or cones); detection depends on distance, angle, altitude and line of sight; no leak of hidden sensor data
- MISSING: AA platforms: dropships, medium, heavy and super-capital craft, fixed batteries; rotating turrets and direction-locked batteries
- MISSING: Bomber variants: fighter-bomber, interceptor, escort, rear gunner; bombing the lower layer is deliberately inaccurate; big ships are good bomber targets
- MISSING: Weapon build = descriptor + modules + orientation + heat and energy budget + legal firing arcs + sensor state; thousands of effective builds from combinations and quality, not hard-coded subsystems
- MISSING: Hangar: a carrier may hold hundreds of fighters; bay types, launch and recovery rate, repair slots, cargo, shielding, crew and energy trade off
- MISSING: Fleet hierarchy numbers: up to about four directly commanded large ships per leader; about four medium per large wing; about four small per medium wing; reading of "four" (with or without the leader's ship) is open
- MISSING: Some dropships are fighter-only carriers; others carry mixed small craft, medics, infantry and vehicles; some reach only high altitude
- MISSING: Docking inside a moving friendly carrier: recover, repair, switch into a carried ship and relaunch; subject to permission, slot, velocity, door state and life support
- MISSING: Hangar doors can be damaged; emergency evacuation of carried ships has costs and risks
- MISSING: Hull has a silhouette and a hull-specific internal cell mask, not one rectangular cargo bay
- MISSING: Per-cell rolled traits; builder previews the neighbour effects; no hidden bonuses
- MISSING: Crew capacity is earned by installed life support and stations; crew compete with weapons, cooling, cargo and defence
- MISSING: Corridors, crawlspaces, maintenance conduits and Jefferies tubes: narrow, slow routes that mechs cannot use
- MISSING: Mount weapons anywhere, or only on defined hardpoints? Turret and capital-only limits are historical and may conflict
- MISSING: Shield-energy and hull shown as separate status arcs on opposite sides of the ship (blue and yellow or green)
- MISSING: Battery capacity and shield or field strength are separate upgrade tracks (decision 2)
- CONFLICT: Overheating: systems disabled or weakened; fire risk; forced cooldowns; corridor damage; exposed radiators as targets
- CONFLICT: Interior fires and hidden damaged systems create repair decisions under pressure
- MISSING: Cooling changes with the radiation layer and altitude; keep physics stylised, not full CFD
- MISSING: Open heat and energy questions: regen model, shield collapse, hull penetration, overheating outcomes, thermal stealth signature, radiators per layer, medics and engineers intervening
- MISSING: Boarding craft breaches the hull, seals, opens its front and lands infantry and slower armoured mech suits
- MISSING: Boarding interior controls: WASD to move, mouse to aim and fire, top-down camera; no cinematic cost
- MISSING: Crew leave hatches and walk or tether along the outside of a moving ship to reach radiators, breaches and external systems
- MISSING: EVA crew can die from fire, explosions, heat or the ship's own manoeuvres; crew loss cuts crew capacity until replaced or rescued
- MISSING: Boarding teams can land outside and cut into a hatch; small hull-mounted security weapons guard the routes
- MISSING: No free-flying jetpack combat: movement is surface-bound or tethered; brief controlled traversal is allowed
- MISSING: Infantry equipment: gun, laser, grenade, rocket launcher, cutting torch, medkit; mechs are slower, resist frontal fire and can carry anti-small-ship launchers; medics and engineers support crews
- MISSING: Breach and repair consequences: access, fire, hull integrity, lost parts, door power, life support, radiation leakage
- MISSING: Boarding and damage must not create duplicate loot or a second reactor reward
- MISSING: Reconnect: reclaim your own ghost; you cannot join an already-launched ship as a new crew member
- MISSING: Rad-divers submerge into one or more radiation types; slow and stealthy; affinity-specific risks
- MISSING: Radiation can be pushed, dragged or sprayed to open safe paths or cast hazards; the weather service validates and stores the effect, not the client
- MISSING: Future bio-engineered ship and faction seed (crystallised strange shapes); biological weapons, mutant boarders and living ships are speculative, not release content
- MISSING: Dynamic markets; ship building and repair take time, parts and currency; no artificial rarity by hiding items
- MISSING: Clans and fleets earn collective resources, taxes and revenue; they pay for capitals and recruits
- MISSING: Insurance or ship-loss reimbursement as a contract benefit
- MISSING: Hire mercenaries by level, approximate material or fleet worth, and reputation
- MISSING: Saved contract templates, negotiation, wages, repair cover and mission roles
- MISSING: Jettisoned cargo is a unique authoritative world item; owner claims and pickup restrictions; never also in the original inventory
- MISSING: Insurance, escrow and fraud rules: capped payout; no profit from self-destroying insured ships or farming allied kills; separate clan budgets; marketplace manipulation review
- MISSING: Anonymised rapid tribunals for cheating complaints (evidence, defence, anonymous jury vote, one reply, final vote)
- MISSING: Independent watchdog workers scrutinise suspicious players without slowing combat; impossible actions are blocked outright; statistical suspicion is a review prompt only
- MISSING: Mouse-movement telemetry as a cheat signal (EXPLORE): not reliable proof; use bounded authoritative intent and aim logs instead; any input telemetry needs purpose, retention limits and privacy review
- MISSING: Good-standing players may get lighter optional scrutiny but never weaker core validation; no account skips authorisation, speed, hit or anti-duplication checks
- MISSING: Tribunal policy before launch: evidence redaction, juror eligibility, conflicts, privacy, appeal, moderator oversight, false-accusation protection; a vote is one input, not irrevocable punishment
- MISSING: Client draws only the camera-visible hemisphere on the GPU; server keeps weather and regions for the whole globe, including the far side
- MISSING: Orbital scanners: free or basic local scans; paid, electricity-consuming global scans; accuracy depends on radiation; results hidden from unsubscribed clients; computed server-side
- MISSING: Sortie state flow: ORBIT_STAGED, INBOUND, AIR_COMBAT, MAIN_LAYER, EXTRACTING, ASCENDING, ORBIT_SAFE, SETTLED; damage and energy carry across phases; transitions are idempotent; some players stay in air or submerged careers
- MISSING: Performance: 8,000 players and 75 ms are not established capacity; use AOI, batch damage, capped wrecks; per-engagement barriers only with proof; GPU visuals never decide outcomes
- CONFLICT: A new feature is a new service (rundown) versus content as data and no service per weapon or craft (source)
- MISSING: Four-affinity system: environment radiation, crystals, weapon energies, shields, plating, fleet outfitting and EVA survival form one system
- MISSING: Colour examples (red, green, blue) are illustrative only; keep icon and pattern cues for colourblind players
- CONFLICT: Radiation drain multipliers: same 0.25, strong 0.6, opposite 1.0, weak 1.6
- MISSING: Same-colour fields add influence and merge; competing colours give a seam whose strength depends on the fields; battery-weighted boundary control; shelter; attrition; boost cost; crystallisation on energy loss
- MISSING: Seam pressure visuals: colliding fronts spark and glow; separating fronts tear and darken
- MISSING: Ten named pair events from the v12 spec (The Forge, Sinkmaw, Overbloom, Flashover, Quench Fracture, Wildfire Front, Detonation, Frost Lattice, Squall, Pollen Storm) are not implemented; recover the spec, do not invent
- MISSING: Weapons, shields and plating carry affinity (crystal, plating and shield types); same-colour protection resists the same energy kind
- MISSING: Four separate rule tables: radiationExposure, energyDamage, hullDamage, stormReaction; data-driven, not final numbers
- MISSING: Balance guardrail: consistent four-way language, not identical coefficients; kinetic, heat, pressure and explosion still work; no universal best colour and no permanent immunity
- MISSING: Gear mix trade-off: a homogeneous fleet is strong in its own conditions but can be countered; mixed fleets cover more at the cost of storage, repair and logistics
- MISSING: Exterior EVA or a breached interior exposes crew to radiation, atmosphere, fire, heat and projectiles; intact hull plating shields crew; a breach opens a protected area to radiation
- MISSING: Infantry: less health and shorter unprotected EVA time; possibly stronger personal shield with less health (tentative)
- MISSING: Exosuit or mech: heavier armour and health, more power, larger reactor, battery and heat needs; possibly weaker active shield (tentative)
- MISSING: Affinity-specific shields and plating chosen at loadout, limited by slot, power, heat and manoeuvrability; exterior repair is a risk and reward trade
- MISSING: Separate values: shieldCharge, powerReserve, health or armour, radiationDose, heat, oxygen or life support; no single HP pool
- MISSING: EVA HUD: affinity, exposure estimate and run-time, charge, health, equipment heat, safe return route; estimates are imperfect under poor sensors and not spoofable
- MISSING: Tactical rule: cross a seam roughly perpendicular to limit time in the band; avoid following it
- MISSING: Seam authority: weather publishes seamDanger, flowVector, fieldType, intensity, revision and persistent disturbances per subscribed tile; ships integrate exposure along the moved segment each tick
- MISSING: Seam effects: shield drain, overload, heat, sensor interference, navigation disturbance, component damage, brief immobilisation; fast travel along a seam means sustained exposure, quick crossing is less punishing
- MISSING: Weather pair-event matrix: versioned symmetric and asymmetric pairs (same-type merge, dominant and consumed, opposite, pressure gradients, wind, reaction intensity)
- MISSING: Derived crystals are persistent world resources under the same mining, claim, value and anti-duplication rules; not created from cosmetic rendering or a client's seam report
- MISSING: Weather manipulation ships (pushers, tugs, sprayers) change authoritative local weather; energy budgets, cooldowns, area caps and decay stop global manipulation
- MISSING: Two-stage hit resolution: shield and plating in turn, producing module damage or crew injury
- MISSING: Crystal affinity open choices: hybrid affinities or one primary type; cost of switching type mid-sortie
- MISSING: Typed guns: are guns typed only when they fire crystal energy, or can kinetic and thermal beams have their own damage types?
- MISSING: Which seam pairs generate mineable crystal, at what controlled spawn rate and depletion rule
- MISSING: How radiation types consume each other: absolute conversion, decay, counterpressure, or reactions at the overlap
- MISSING: Crystal yield tracking and anti-farming against players who shape the weather
- MISSING: A crew member in an exposed corridor when a breach crosses a seam: what happens and what gear repairs it
- MISSING: Exosuit versus infantry shielding, health and energy trade-off; per-faction baseline equipment
- MISSING: Crystal spawns have one resource authority, and a spawn identity stops seam-replay duplicates
- MISSING: Do not spawn a process per actor or room for infantry and EVA; they run as a bounded capability inside live ship interiors
- MISSING: Player career history: stable player ID; role-aware contributions (escort saved, AA coverage, medics, extraction, spotting, journalism); public, private, faction-only and moderation views kept distinct
- MISSING: Replay annotations: stored against the replay ID and tick, with an optional actor or object; visible only to entitled viewers; delayed release and fog-of-war redaction
- MISSING: Commendations and honours: verify participation; limit repeats between the same pair; diminishing returns; attach to a timestamped action; honour names are examples only
- MISSING: Journalist role: bookmark battles; view eligible replays; link evidence; publish articles marked verified, statement, speculation or opinion; corrections; no unrestricted live view
- MISSING: Conduct, contract reliability, faction standing and wanted or bounty status are separate tracks; do not combine into one score
- MISSING: Legal events (warrants, bounties) are in-world events, not proof of poor conduct; no self-capture, friendly collusion or alt bounty farming
- MISSING: Not joining a mission, refusing a voluntary order, or being an outlaw does not lower conduct reputation; fulfilled contracts and punctual rescues can raise reliability
- MISSING: Gameplay event backbone: one durable, idempotent event store with versioned event IDs (tick, authority epoch, actors, targets, causation, visibility scope)
- MISSING: One common world, one factual event authority; overlays and matchmaking policies must not create a second timeline
- MISSING: Unresolved: which career categories are mandatory, optional or private; can participants hide fleet or trade information before declassification?
- MISSING: Unresolved: can any player be a journalist, or is a licence needed? What publication and moderation rules apply?
- MISSING: Unresolved: are commendations symbolic, slow reliability evidence, direct rewards or a mix; how is farming prevented?
- MISSING: Unresolved: replay delay levels for participants, press and public; whether all item custody events stay visible to buyers
- MISSING: Fleet mass, command rank and experience rank kept as separate signals, alongside conduct, reliability, faction REP and wanted or bounty status
- MISSING: Fleet mass totals are kept as separate fields: owned, deployed, assigned command and allied mass; a hull is never counted at two levels of the chain
- MISSING: Command Rank: earned from completed command duties and outcomes, not from owning capital ships
- MISSING: Experience Rank: regulates official station market purchases and licences, not whether salvaged gear works
- MISSING: Credit levies and fines for verified in-world offences (contraband, unpaid docking fees, contract breach, destroyed protected assets)
- MISSING: Levy process: charge, then adjudication or appeal, then payment or lien; bounded schedule; no debt spiral; protected recovery path; no double payment
- MISSING: Real-world misconduct (harassment, cheating, abuse) is handled by conduct moderation, not a credit tax; wealth cannot buy immunity
- MISSING: Bounty target is worth more captured alive than killed; hunters need reasons to disable, board, contain and transport
- MISSING: Bounty contracts: lawful criteria, payout escrow, warrant validity, anti-farming; a warrant has a unique adjudicable lifecycle (no respawn to dodge a case, no repeat capture for rewards)
- MISSING: Capture is not permanent imprisonment: bounded custody, rule-driven escape or settlement, timely return to play; release affects wanted or faction records, not conduct
- MISSING: Death: player identity is separate from physical body, seat, inventory location and crew authority
- MISSING: Critical injury: bounded incapacitation at a health threshold; rescue window for medic, ally or enemy; body stays in world; no invulnerability
- MISSING: Captured alive: bounded custody, higher bounty only after custody validation; no duplicate body, loot bag or teleport through suicide, disconnect or cloning
- MISSING: Death and cloning: a recorded identity enables a replacement body at an authorised facility; NOT owner-confirmed; alternatives listed
- MISSING: After death: career, command record, faction relations, warrants and item histories persist; wreck, cargo and gear stay where they were; replacement loadout only from real inventory
- MISSING: Clone facilities: lawful orbital station for eligible players; clinics or outlaw bases where supported; criminal status limits access but never strands a player
- MISSING: Mass casualties (AoE or beams): record the death once and enqueue clone, career and insurance accounting outside the 75 ms tick; settle money and items idempotently
- MISSING: Lifecycle transitions are atomic and server-authoritative (active, incapacitated, rescued, captured, dead, clone-authorised, clone-activated); a client "I died" or "I captured" message is never accepted
- MISSING: Bounty release and credit levy never block the tick or double-pay under retries, worker recovery or concurrent transfers
- MISSING: Exploit tests required before broad multiplayer: spawn-camping, insurance abuse, staged bounties, death teleport, clone hopping, reconnect escape
- MISSING: Open: cloning as the canonical recovery; incapacitation for infantry and exosuit hits; what Fleet Mass counts; evidence for Command Rank; which factions may levy, enforce warrants or license cloning
- MISSING: Contracts are independent, enforceable agreements to deliver results; a contract never grants tactical command to the buyer
- MISSING: Contract example: 1,000 total, 500 on sign-on for committing service and up to 500 for objectives; define sign-on vesting and cancellation; pay held in escrow before acceptance
- MISSING: Bonus predicates use combat, position, mission, cargo and event records, never client self-report; payout is server-authoritative, idempotent and auditable
- MISSING: No-opportunity case: if a defender stays on station and no enemy appears, fulfilled service still pays; kill-linked bonuses may go unpaid; the employer may pay them anyway
- MISSING: Reviews: mercenaries review employers and employers review hires; reviews refer to verified contracts and replay events; anti-retaliation and anti-collusion; a review is not proof of wrongdoing
- MISSING: Concurrent contracts allowed only when active commitments are disclosed; the server flags opposing interests, time clashes, exclusive tasks and hostile targets; standard terms: Strict, Approval Required (default), Open
- MISSING: Secret or espionage contracts: a future optional mechanic; secrecy is not an automatic conduct or anti-cheat violation
- MISSING: Mission creation quota per day and hires per mission depend on Command Rank; numeric caps undecided; new pilots not presumed bad; poor employers may need higher pay or escrow
- MISSING: Drop-location UI blocks the R12 preview: globe selection works only in orbit; drop button rejects misalignment beyond about 15 degrees; no explicit confirm; no advance or align aids
- CONFLICT: Orbital navigation versus direct-click planetary map: R14 (2026-11-24) replaces the orbital window with a click-to-destination map; ships go straight into descent; lat/long targeting
- MISSING: Map zoom from 100x wide view to close view by landing time
- MISSING: Eight optional module switches (combat, salvage, weather, rescue drafts, wreck recovery, commodity market, map terrain, tactical overlay); each optional module can be paused; essential identity, command, mission truth and settlement stay on
- MISSING: Mission status note: cross-player MMO, multi-layer live capital combat, interiors, crew, trading, mercenaries, reputation and 8,000 players NOT built
- MISSING: Command menu: seven-tab menu as the direct entry; existing modes and garage reachable from it
- MISSING: Faction and ancient-crystal concepts in the command-menu addendum
- MISSING: Miniature persistent MMO: repeat deployment; no arbitrary economy or ship resets
- MISSING: Orbital activity continues independently when no pilots are on the surface
- MISSING: Dropship status panel: a compact bottom panel for the selected dropship showing bay and cargo or ship status without covering the tactical view
- MISSING: Authorised ships dock by entering an opened bay; fleet-owned ships need a configurable minimum fleet rank
- MISSING: Modular bus and services with explicit authority and separate feature gates
