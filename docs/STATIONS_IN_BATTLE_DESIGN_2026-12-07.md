> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Crew stations and AI automation in battle: design (2026-12-07)

This design makes crew stations and AI automation affect battle. It is meant to be built in one or two builds. It was written by an architecture agent at the owner's request, following the owner's standing orders for delegating work.

Main idea:
- Work out each ship's operations once.
- Fold the result into the per-ship battle multipliers that already exist (`u.fit`).
- In the battle tick, read only a few extra fields: no loops and no layout scans per tick.

## Size tier
Tier = the hull's size class rounded to the nearest anchor: 0 is small, 1 is medium, 2 or more is large.

| Tier | Hulls |
|---|---|
| Small | fighters, cutters, missile boat (size 0.118) |
| Medium | hauler, capital dropship, carrier (sizes 0.73 to 1.445) |
| Large | battleship (2.2), titan (3.2) |

## 1. What each role does in battle
q is the role's quality:
- crewed: 1;
- automated: the automation quality, at most 0.6 × AI efficiency;
- nobody: 0.

Rules by tier:
- **Small ships:** every role counts as 1, and there are no bonuses.
- **Medium ships:** every module always works. A station adds its bonus scaled by q: `1 + bonus × q`.
- **Large ships:** the table below applies, plus the station bonus scaled by q.

| Role | Effect at quality q (large ships) | Nobody at the station (large ships) |
|---|---|---|
| Pilot | Speed and turning scaled between "engine knocked out" and full | Moves like a ship whose engine is knocked out |
| Gunner (weapons) | Fire rate × q; lock ceiling and turret turning scaled as for a knocked-out bridge | Guns never fire; launchers refused |
| Command (sensors) | Lock-on builds at q × the normal rate | Lock stays at its starting spread |
| Engineer | Battery recharge × q; damage taken × (1 + 0.25 × (1 − q)) | Battery stops; 25% more shot damage |
| Hangar | Build speed and launch spacing scaled toward "hangar knocked out" | Builds as if the hangar is out; launch refused |
| Security | No battle effect yet (no boarding) | — |

## 2. Data (plain data in `sim.sortie`, already in the checkpoint)

| Field | Holds |
|---|---|
| `sim.sortie.ops[id]` | Tier, each role's quality, and the source of each: crew, AI or none |
| `sim.sortie.opsKeys[id]` | The recompute key: layout, crew, radiation level, damage level |
| `sim.sortie.crew[id]` | Which crew member holds which station uid. Empty until server leases exist, so crew count as absent for now. A sortie command `crewStation {unit, uid, on}` can set it: owner only, docked or extracted only. |
| `sim.sortie.fit[id]` | Grows to `{speed, fire, armor, turn, lockCap, lockRate, traverse, battery, hangar}`. A missing field means 1. |

## 3. When it is recomputed, and the cost
- It runs inside the existing staggered fit refresh, which checks 1 ship in 16 per tick, chosen by id and tick.
- The recompute key gains three parts:
  - the crew;
  - the radiation level, from the setting `radiationLevel`;
  - a damage level, 0 to 4, from the ship's energy.
- Automation runs only for medium and large ships that have stations.
- At most 4 automation runs happen per tick, in id order, so every machine gives the same result.
- Estimated cost is under 0.5 ms per tick at 1,000 ships, and typically about 0.05 ms.

## 4. Code changes
- **`shared/components/layout.js`:** two new functions:
  - `operations(layout, cat, {tier, crew, extra})` → the per-role quality (`ops`);
  - `battleFit(fit, ops, cat)` → the multipliers in section 1.
- **`02-combat/circular/sortie.js`:**
  - `refreshFit` extends its key, calls `operations` and `battleFit`, keeps to the per-tick budget, and stores `ops`;
  - new `tierOf`;
  - new `crewStation` command;
  - `launch` is refused when the hangar multiplier is 0.
- **`02-combat/sim.js`:** read the new fields:
  - lock ceiling and turret turning near the bridge weak point;
  - lock-on build rate;
  - turning;
  - battery recharge;
  - hangar build;
  - launch hold.
- **`02-combat/circular/deployment.js`:** release spacing is divided by the hangar multiplier, with a floor.

## 5. Tests (`02-combat/circular/ops.test.js`)
- Tier rounding.
- Small and medium ships with no stations are unchanged.
- A crewed medium gunner gives fire × 1.15; an automated one gives 1 + 0.15 × 0.6.
- An unmanned large gunner never fires.
- A large ship's automated pilot is slower than a crewed one and faster than none.
- Radiation lowers automation quality.
- Recomputes are staggered and budgeted.
- Operations survive a checkpoint restore.
- The `crewStation` command works.
- Performance: 1,000 ships average under 0.5 ms per tick.

## 6. Open questions for the owner
1. No ship in today's battles is large: the capital dropship is 0.98 and the carrier 1.445. Should the carrier count as large, or keep the rounding?
2. When nobody operates a large ship's gunner station, should the guns not fire at all (the current reading of "works only if operated"), or fire as badly as with a knocked-out bridge?
3. Radiation: the setting is a mode name today. A numeric level, or one per zone, has to be defined. Until then, radiation counts as 0.
4. Security has no battle effect until boarding exists.
5. Very large titan layouts may take over 0.1 ms per automation run. The per-tick budget bounds this but can delay an update by up to about 0.5 s.

## 7. Build 53 additions: crew claims, skills, access (2026-12-07)

The owner answered the open questions:
- **Carrier:** large. Tiers now come from data (`core-scales` defaults `tiers {medium: 0.5, large: 1.4}`): small below 0.5, medium below 1.4, large from 1.4. The dropship (0.98) and hauler (0.73) stay medium.
- **Access:** a per-ship policy in `sim.sortie.crewPolicy`:
  - `grant` (default): the owner grants stations;
  - `team`: any teammate may take a free station;
  - `invite`: invited players take free stations themselves.
- **Claims:** `crew[ship][station] = {seat, q}`, `holds[seat]` (one station per seat), `crewGrants[ship]`. Commands: `crewTake`, `crewLeave`, `crewPolicy`, `crewGrant`. A damaged station cannot be taken. Taking another station releases the first, so crew switch stations from a menu.
- **Disconnect:** the server sends `crewRelease {seat}`. The station falls back to its wired sub-AI, or stays free for other crew.
- **Ship death:** clears that ship's claims.
- **Skills, earned by use:** XP per role in `sim.sortie.skills`, added every 16 ticks while holding a station. Levels from `core-types6` defaults `skills`: quality 0.7, 0.8, 0.9, 0.95, 1.0 for levels 1–5. A station uses the better of crew and AI quality. Skills last one battle until the player-identity refactor (C2).

## 8. Hacking enemy stations (design only, waits for boarding)

- **Who:** a boarding crew member who reaches an enemy station that is **unused** (no crew, no running AI) and **undamaged**.
- **What:** they take it with the same claim as crewing. The crew entry also stores the hacker's team: `{seat, q, team}`.
- **Effect:** `operations` treats the station as run for the hacker's side. For example, a hacked gunner station's guns pick the hacker's enemies; a hacked pilot station steers the ship.
- **Counter:** security crew or a security AI on the target ship can remove the hacker. The station then returns to free.
- **No code** until boarding exists. The claim data already has room for the team field.

## 9. Who stays at a station (owner rules, build 55)
- A player is one person in the world: one station at a time, across the whole battle. Taking a station on a ship run by the other server section first leaves the old station.
- A damaged station keeps its crew. It can be repaired with them in it, and they can leave at any time.
- The crew member leaves only when:
  - they die: enough damage from enemy fire or a boarder (needs crew health, which comes with boarding); or
  - the station is destroyed: its damage reaches its hp (applies once parts take hits in battle).

## 10. Boarding: intended direction (owner decisions 2026-12-07; revised after the EGM light review)

> **SUPERSEDED IN PART (2026-12-11, build order step 1):** Phase 1 (boarding inside the ship's battle worker), the main world checking and committing boarding, and the SQLite journal here are replaced. Boarding runs as its own service, commits only on the last good tick, sends explosion damage into docked ships as ordinary hits, and writes interior events to its own stream, never the raw-inputs stream. See `CORE_RULES.md` rules 3-4 and `WORK_ORDER_TARGET_ARCHITECTURE.md` sections 9, 13o, 13q (walkthrough D5.3-D5.7).
**Status:** direction only, not scheduled. The owner has decided:
- the HARD RULE in 10.1;
- the phase order in 10.2;
- the skills rule, which now lives in section 7a.

Everything else here is intended design, to be confirmed when boarding gameplay is built. Review: `docs/egm_review_stations_2026-12-07/`.

### 10.1 HARD RULE
Everything is modular and scalable. There are 2 battle workers for now, but no code may hardcode the worker count, or where a system runs (which core, process or machine). Placement is configuration.

### 10.2 Problem and phases
**Problem:** a boarding fight needs fast, detailed interior play (walkers, boarders, stations changing hands) for a few players. The rest of the battle needs only its outside effects. Running that detail for everyone, or sending it to everyone, would cost tick time and bandwidth for nothing.

**Phases (owner-approved order):**
1. **Phase 1: boarding runs inside the ship's own battle worker.** This follows `INTERIOR_DAMAGE_REPAIR_AND_VISIBILITY_2026-11-30.md` section 8. It needs no new worker and no new bus. The rest of this section is written so that Phase 1 already respects its contract.
2. **Phase 2: boarding moves to its own boarding world** (a separate worker, at its own sub-step rate), when measurements show the need:
   - the main tick budget is exceeded with boarding active;
   - or the boarding pace needs steps shorter than the main tick.

   The HARD RULE keeps this move a placement change, not a rewrite.

**Alternatives considered:**
- **Boarding at the main tick rate in the main world for everyone:** rejected for the long term, because everyone would pay for detail that only the attached players need. It is acceptable as Phase 1.
- **A formula-only boarding** (no walkers): rejected, because the owner wants walkabout and crew control.
- **A separate bus:** not needed. "Sub-bus" means a subject on the existing bus (see 10.3).

### 10.3 Terms and what is reused
- **Boarding world:** the state and simulation of one boarding action. It covers the boarded ship's interior, the docked boarding ships' interiors, and every player attached to them. In Phase 1 it lives inside the ship's battle worker; in Phase 2 it gets its own worker.
- **Sub-bus:** subjects `boarding.<id>.*` on the existing bus (`shared/bus.js`, `shared/bus-nats.js`). The server authorises each subscription, and only attached players are allowed.
- **Main world:** the battle simulation, owned by the battle workers and the conductor. It owns hulls, positions and the exterior.
- **Journal:** the existing durable journal in the game tree (`circular/journal.js`, SQLite).
- **Capability values:** the existing per-role quality from `operations` in `shared/components/layout.js` (builds 50–53).
- **Main tick:** 75 ms. **Sub-step:** one boarding-world step. The number of sub-steps per main tick is fixed per battle and set in configuration (for example 4).
- **Attached player:** a player whose seat has been handed to a boarding world (see 10.5).

### 10.4 The one boundary contract (replaces the earlier lists)
Two kinds of message cross from the boarding world to the main world, applied at main-tick boundaries:
1. **Capability changes, sent only when they change:** the per-role capability values for the boarded and docked ships.
2. **Ship-level events:** pilot control changed, captured, ended, destroyed from inside.

On the main world's side:
- the boarding world's values **replace** what the main world computes for those ships;
- events are applied in a fixed precedence (10.6).

From the main world to the boarding world, the events are: a ship destroyed, hull damage at a position, and undocked. They take effect at the next tick boundary.

A **slow summary**, about every 5 s and rounded to a whole number of main ticks, carries display and saving details only: boarder and crew counts, casualties. Nothing outside acts on it.

A **full capability snapshot** is sent at boarding start and after any restore.

Example key: (boarding id, main tick, sequence). The journal takes each key once. A repeated key with **different** content is refused and flagged.

### 10.5 Ownership and hand-over
- **Start:** the main world validates the start-boarding command (the ships are docked, and the boarding team is allowed to board) and commits it. It then hands to the boarding world:
  - the interiors;
  - the attached seats, with their station claims and skills.
- **While attached:** the main world refuses `crewTake` and `crewLeave` for those seats. This keeps the one-station rule (section 9) with a single owner.
- **End:** the boarding world **requests** the end (captured, repelled, or everyone gone). The main world commits it and gets the seats and results back.
- **Saves:** both sides checkpoint only at main-tick boundaries. The main checkpoint records the last boarding input it took in, so a restore rolls both back to the same tick.
- **Inputs:** interior player inputs are recorded with their main tick and sub-step.

### 10.5a Warm-up before boarding (owner, 2026-12-07)
A boarding world is prepared in two steps, so the hand-over is ready the moment boarding starts.

1. **Warm, when a boarding ship carrying troops comes within distance X of a ship it can board.**
   - **What it does:**
     - claim a boarding worker from a small pool (Phase 2), or a slot in the ship's own battle worker (Phase 1);
     - load both ships' layouts and the catalogue data;
     - build the walkable interior maps;
     - subscribe to nothing yet.
   - **Ownership:** none moves. No gameplay effect and no journal entry.
   - **Configuration:** X is set in configuration. Choose it so the approach takes longer than the warm-up.
2. **Prep, when the board command is issued.**
   - **What it does:**
     - copy the current interior state (crew, stations, damage) as of the latest tick;
     - get the sub-bus subjects and subscriptions ready;
     - wait for the start-boarding commit (10.5).
   - **Ownership:** still none until that commit.
3. **Release:**
   - if the boarding ship moves back beyond X plus a margin (to stop flapping);
   - or after a set time with no board command;
   - or if the board command is refused.

   Release discards the warm state.
- **Limits:** a configured maximum of warm and prepared boarding worlds at once. If more ships qualify, the closest pairs warm first. A boarding is never blocked by warm-up: a cold start just takes longer.
- **Determinism:** warm-up and prep only read state and copy it. The game result is the same whether a world was warm or cold. Only the start commit is journaled.

### 10.6 Failure and precedence
- **Late or dead boarding world:** the main world keeps using the last capability values it received. After a configured number of missed ticks, it forces a "boarding ended" from the last tick boundary and journals it, so a replay matches.
- **Same-tick conflicts:** applied in this order:
  1. destroyed;
  2. captured;
  3. pilot control changed;
  4. other capability changes.

### 10.7 What the capability values can say
They hold per-role quality only. The roles are those of section 1: Pilot, Gunner, Command, Engineer, Hangar and Security. "Who controls the ship" and "captured" are events (10.4), not values.

Start per role; list stations individually later, if boarders should knock out specific turrets. Shields and sensors are not roles yet. If they become roles, they join this list.

Ship size tiers still apply: on small and medium ships, boarders affect only the station bonus, unless a later design changes that.

### 10.8 Ship interior view: normal vs boarded (build 57 onward)
One interior renderer fed from one of two sources. Walker state is kept per ship and keyed by the player's seat for this battle, so the boarded mode needs no rewrite.
- **Not boarded:**
  - data comes from the main world: layout, stations and who holds them, damage;
  - the player's walker exists only on that player's screen; only take and leave a station go to the server;
  - no boarding traffic and no extra worker. That is why this local mode exists.
- **Boarded:**
  - data comes from the boarding world: every walker and boarder, fights, stations changing hands;
  - only attached players receive it;
  - the walker is simulated by the boarding world.
- **Switch:**
  - at start, the screen subscribes and sends its local walker position; the server checks it against the layout and snaps it to a valid cell;
  - a full snapshot of everyone follows, then changes;
  - at end, the screen unsubscribes and returns to the main world's data.
- **Everyone else** sees the ship normally, plus a "being boarded" marker and the capability changes from 10.4.

### 10.9 Not now
- **Distant skirmishes as their own worlds:** the same pattern could apply later. No design until a second world exists.
- **Rounding of capability values and hysteresis:** no rounding or flap-damping until a real boarding shows flapping.
- **Resend protocol:** none.
- **Reserved per-turret field:** none.
- **A boarding that started before the restore point:** this belongs with the rolling-window restore design.

## 7a. Skills rule (owner, 2026-12-07; replaces the build 53 timer when skills are next changed)
- Skills last for one mission. They are earned from commands accepted at the station: for example a gunner's fire order, or a pilot's move order.
- They are not earned from holding a station over time.
- While a player is attached to a boarding, the boarding world counts their commands and returns the XP at the end.
- Guard against spam: count XP only for accepted commands, with a per-role cap per minute.
- The current code still gives +16 XP every 16 ticks; it has not been changed yet.
