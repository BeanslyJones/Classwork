# Crew, stations and interiors in the big picture

* **Author:** Kurt
* **Date:** 2026-12-03

## Overview

Amann Assault is a fleet game where you juggle your ships and steer one at a time. The idea under review: every player controls exactly one thing at a time (a ship, a weapon station, the scanner, a repair droid), and the rest of their fleet runs on orders. Crew are players in a group or clan who hold stations on a leader's ship instead of flying their own. A ship's design decides which stations and spawn chambers it has, and these cost space, power and materials, so a crewed ship is a group's choice and a solo ship stays viable. Interiors exist only for stations, part damage, heat and repair, and are shown only to people aboard at full zoom. Walking avatars, wall guns and mech suits are deferred. The first test target was 40 to 60 players with up to about 20 crew on one ship, without raising the space-fight tick cost.

Seven independent reviewers (design, code, simplicity, new-reader, readiness, structure, contradictions) read the idea, the design documents and the code. Their findings are merged below.

## Analysis

### What every reviewer agreed on

1. **The 40 to 60 player test is a scaling project, not a crew project.** The durable game today accepts seats 0 to 7 only, splits teams by whether the seat number is odd or even, runs exactly two workers and assigns ships to them by `pilot % 2`, and only lets a ship's owner command it (`coordinator.js` 146 and 168, `sim.js` 395, 398, 693, `deployment.js` 20 and 25-28, `sortie.js` 92). The build 3 baseline (median 40.6 ms, p95 69 ms) was 4 ships, AI off, one screen, 41 seconds. Nothing above 8 pilots has been measured. So the rule "crew must not raise the tick cost" cannot be checked until there is a new baseline at the target size with crew switched off.

2. **"Sleeping interiors cost nothing" is not true in this code.** Every tick, each worker saves its whole simulation into a checkpoint; the conductor stores both checkpoints with full disk sync and then restores and compares them (`checkpoint.js` 33-47, `coordinator.js` 64-84, 211-216). Those are already the two biggest stages (validate 9.8 ms; proposal write 6.6 ms median, 33 ms p95). Any interior data kept in the simulation, awake or asleep, is paid for on every tick. The interior design document says otherwise and needs correcting.

3. **"The rest of the fleet runs on AI" depends on something the durable game refuses.** Durable mode rejects AI (`coordinator.js` 167 and 188, `worker-runtime.js` 88), and the earlier spec decided bots run as outside clients. Unmanned ships and empty stations need simple, predictable standing orders (hold, follow, attack in arc, return, repair policy) as rules in the simulation, with a measured cost. This is a bigger decision than crew.

4. **A separate interior worker "off the tick barrier" breaks replay and single ownership.** If its results change the fight, they must be recorded tick inputs with a fixed delay, or replay and crash recovery lose them. The code also assumes exactly two workers in many places. All reviewers say: not in version 1; if ever, only for computing views from committed data.

5. **Stations have little to do today.** Guns choose targets and fire on their own (`sim.js` 1100-1142); heat, condition rules, weapon roles and manoeuvres are data the simulation does not read. A gunner or engineer station would be a seat to watch from until at least one of those runs in combat.

6. **It runs against the current direction** ("stop adding features, polish what exists").

### Contradictions and ways around them

- **Interior detail against tick cost.** Keep interior state out of the per-tick checkpoint: a side record owned by the same worker, saved on a slower rolling schedule, with only a fixed-size capability summary (thrust, weapons, power, shield percentages) in the checkpoint. Anything of value (parts destroyed, materials spent, capture) stays a durable effect. Cost: after a crash an interior can be a few frames behind; the summary in the checkpoint wins.
- **Crewed power against solo viability.** A station should make a part *better*, not make it *work*. Every part runs at a standing-order baseline with nobody aboard; a crew member raises it (manual aim, heat routing, directed scanner). Solo ships keep everything; crew is an upgrade, and a disconnect falls back to the baseline, never a dead gun.
- **More players against more simulation.** Crew can *lower* cost per player: 20 players on one hull is one simulated ship, not 20. Cap ships per battle and add players as seats.
- **Control against identity.** Separate *who is connected* from *what they control* with a control-lease table: each identity holds exactly one controllable (ship, ship-station, droid), granted by the fleet leader. This is the "one thing at a time" rule as one checked fact, and needs no seat number, wallet or team parity for crew.

### Other risks raised

- **Existing worlds will not load.** Any change to the hashed simulation files refuses old checkpoints; crew is "new worlds only", with a drain procedure and one data folder per version.
- **A bug in interior code freezes the battle and leaves no evidence.** Worker errors lose their message and stack; the proposal ring keeps 5 ticks; replay is not built. Needs structured errors, an incident capture and a per-world "interiors off" switch set at creation.
- **Privacy leaks by default.** The private view removes only listed fields; any new interior field would go to every screen. Use an allow-list or a test that fails if interior data appears in the public snapshot.
- **Command load.** Twenty gunners aiming continuously is high-rate input; it should be reduced to one latest value per station per tick, with limits per actor.
- **Catalogue not pinned to a world.** Editing a data pack mid-world changes the rules; record pack versions in world settings.
- **Words collide.** "Station" already means orbital storage in the code; consider "post" or "console".
- **Undefined terms.** Flagship, spawn chamber, "aboard" for a solo player juggling several ships, what happens to a crew member's own fleet while they crew, where crew go when the ship dies.

### Already in place and reusable

Station parts with crew capacity are in the catalogue (`core-types.pack.json`); a cloning station with a minimum hull size exists; `capabilities()` in `sortie.js` already derives charging and repair from the layout and can count stations the same way; `held[ctl]` already enforces "one thing at a time" for ships; the private-view split can widen its recipients; per-stage timing already exists for telemetry.

### Ideal final result

The space tick sees one fixed-size capability record per ship whether or not it has crew; crew add rows to a control table and inputs to an existing stream, not ships, seats or checkpoint bytes; a ship plays well with zero or three crew.

## Goals vs. Non-Goals

* **In-Scope Goals:**
  * One rule for control: each player holds exactly one controllable at a time, granted by the fleet leader.
  * Stations as parts the ship design includes, which raise a part's performance above its standing-order baseline.
  * Standing orders for anything nobody controls, deterministic and cheap.
  * Interior state kept out of the per-tick checkpoint, joined to the fight only by a fixed capability summary (and hit events going in).
  * A new baseline at the target player count with crew off, and a stated extra budget for crew.
* **Out-of-Scope Non-Goals:**
  * Walking avatars, wall guns, mech suits, interior combat, sightlines and turn speed (until avatars exist).
  * A separate interior worker.
  * Per-tick droid stepping (droid repair can finish at a computed tick).
  * A hand-flown, twitch flight game for everyone (a separate project).

## Alternatives Weighed

* **A. Delegated ships, no stations.** Group members each fly a ship from the leader's fleet using the planned launch permissions and the owner check in `_mayFly`. No interiors and no new roles; the strongest "not a second game" option. Open: chosen or rejected by the owner.
* **B. Stations as control panels, no interior.** A crew member gets a filtered set of commands for one ship (one weapon group, power and heat priority, scanner direction) through the normal space view plus a panel. Only worthwhile after at least one weapon role or heat runs in combat.
* **C. Crew fly the flagship's small craft.** The hangar is the "station".
* **D. Delegation done in the gateway only.** The gateway turns a crew member's allowed commands into the owner's commands and records who sent them. No change to the hashed simulation, so old worlds keep loading. Cheapest test of whether crew is fun.
* **E. The full concept (interiors, many stations, flagship worker),** gated on A, B or D proving fun, the open-roster work, and a measured baseline.
* **Rejected by author: a Continuum or SubSpace style game where everyone hand-flies,** because command traffic would grow with every ship and it would replace the juggling game rather than extend it.

## Key Decisions & Staging for Next Steps

Decisions needed from the owner:
1. Does crew wait until the polish list is done (market sale, crash to crystal, failing tests, weather)?
2. Is the first crew test allowed to fit inside today's 8 seats, with 40 to 60 players as a separate scaling milestone?
3. Are standing orders (predictable rules, not adaptive AI) allowed inside the durable simulation?
4. Does a station make a part work, or make it better? (Decides whether solo ships stay viable.)
5. Can interior state live outside the per-tick checkpoint, so it may be a few frames behind after a crash while value changes stay exact?
6. What happens to a crew member's own fleet while they crew, and where do crew go when the ship dies?
7. Who grants a station, and can it be taken back mid-fight?
8. Is crew count visible to outsiders (only by scanning)?
9. Is "new worlds only" acceptable for this change?

Suggested staging, smallest first:
1. Polish list first (owner's direction).
2. Separate player identity from seat and team (the planned id-table refactor); measure a baseline with more players, crew off.
3. Smallest crew test: alternative D or A inside 8 seats.
4. Standing orders and one station type with something real to do (for example manual aim on one weapon group).
5. Interiors only after that, as a side record outside the checkpoint.
