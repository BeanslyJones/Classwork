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

## 10. Boarding at its own frame rate (intended direction; owner question, 2026-12-07)
The owner asked whether a boarding action could run the docked ships' interiors in a separate worker, at a different frame rate, still tied to the main world. Yes: this is multi-rate simulation. Physics engines sub-step inside a game step, and engineering co-simulation joins subsystems at different step sizes at shared sync points. Intended shape:
- **One owner:** a boarding worker owns the interior entities (crew, boarders, stations), following the one-owner-per-entity rule of our MassDrift-style architecture.
- **Fixed sub-steps:** it runs a fixed whole number of sub-steps per main tick, for example 4 × about 19 ms inside a 75 ms tick.
- **Results at the tick boundary:** at each main tick it publishes its results to the other workers as ordinary inputs: who holds which station, part damage, deaths, hacked stations.
- **Saves at the boundary:** it is checkpointed only at main-tick boundaries.
- **Rules:**
  - the sub-step count must be fixed, so replay and restore stay identical;
  - interior player inputs are recorded with their sub-step number.
- **Scaling:** the battle interior view (build 57) keeps walker state per ship, keyed by seat. Other crew and boarders can then come from this worker's data later.

## 11. Boarding traffic on its own sub-bus (owner question, 2026-12-07; design note only)
Only the players on the ships involved subscribe to the boarding sub-bus. The main bus carries only a summary: boarding is active, who holds each station, part damage, deaths. Other players never receive interior traffic.

Four rules keep the two buses from duplicating or conflicting:
1. **One owner per thing.** The boarding worker owns only the interior (walkers, boarders, the fight over stations). The main world owns the hull and the exterior. Neither writes to the other's data.
2. **One way in.** Results enter the main world once per main tick, as one committed input keyed by (boarding id, main tick, sequence). The journal rejects a key it has already seen, so a resend or a replay cannot apply twice.
3. **Same clock.** The sub-bus runs a fixed number of sub-steps per main tick and is checkpointed only on main-tick boundaries. The main checkpoint records the last boarding tick it took in, so a restore rolls both sides back to the same tick.
4. **Explicit hand-over.** Starting and ending a boarding action are main-world commands. They move ownership of the interior there and back, so there is never a moment with two owners.

## 12. Boarding as its own world; owner rules (2026-12-07)
- **HARD RULE:** everything is modular and scalable. There are 2 battle workers for now, but nothing may hardcode that count or where a system runs.
- **Skills:** last for one mission and are earned by commands actually given at the station's terminal. This replaces the build 53 timer (+16 XP per 16 ticks), which is not changed yet.
- **Boarding world:** it owns the boarded ship's interior, plus the docked boarding ships and every player attached to it. It runs fast and keeps all the detailed state to itself. It reports to the main world slowly, for example a summary every 5 seconds.
- **Events that cannot wait** are sent at the next main tick, in both directions:
  - from the main world: the boarded or a docked ship is destroyed, shot through the hull, or undocks;
  - from the boarding world: the pilot station is taken, the ship is captured, the boarding ends.

  Everything else waits for the slow summary.
- **Distant skirmishes:** the same pattern applies. A small fight far from the main fleet battle runs as its own world. Players who are not nearby never receive it. Ships moving between worlds are handed over at a tick boundary with a single owner.

### 12a. What the boarding world tells the main world (owner, 2026-12-07)
Only things that change how the ship behaves outside:
- **Weapons:** which turrets can fire, and how well they're crewed.
- **Engines:** thrust and turning.
- **Piloting:** who controls the ship (crew, boarders, or nobody).
- **Shields, sensors and targeting**, if a station runs them.
- **Hangar:** whether ships can launch or dock.
- **Ship-level outcomes:** captured, destroyed from inside, boarding ended.

**Format:** the per-role quality the main game already uses (`operations` in `shared/components/layout.js`, built from the crew quality of build 53). It is sent **only when it changes**, at the next main tick. A fight that changes nothing outside sends nothing.

**Detail:** start per role, since that's what exists. List stations individually later if boarders should knock out specific turrets.

**Slow summary:** the roughly 5-second summary carries only details nobody outside acts on, such as boarder and crew counts and casualties, for display and saving.

### 12b. Ship interior view: normal vs boarded
One interior renderer (build 57), fed from one of two sources. Walker state is kept per ship and per person, so the boarded mode needs no rewrite.
- **Not boarded:**
  - data comes from the main world: layout, stations and who holds them, damage;
  - your walker exists on your screen only; only take and leave a station go to the server;
  - no extra worker and no extra traffic.
- **Boarded:**
  - data comes from the boarding world's sub-bus: every walker and boarder, fights, stations changing hands, at the boarding rate;
  - only attached players receive it: the boarded ship's crew and the docked boarding ships' crews;
  - your walker is simulated in the boarding world.
- **Switch, at the boarding start and end hand-over:**
  - at the start, the screen subscribes to the boarding sub-bus, and your walker is placed where it stood locally, so nothing jumps;
  - at the end, it unsubscribes and goes back to the main world's data, with the boarding results applied.
- **Everyone else** sees the ship normally, plus a "being boarded" marker and the capability changes from 12a.
