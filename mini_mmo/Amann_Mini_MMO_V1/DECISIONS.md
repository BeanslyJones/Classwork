> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

## 2026-11-23 — R10 staged shader migration

- Prioritize the many per-ship Canvas overlay operations in Fit/Snap views. Batch analytic rings/arcs, lines, polygon triangles and glyph quads in submission order. Reuse the existing world drawing logic through a narrow presentation adapter; do not move authoritative gameplay into shaders.
- Keep a visible Canvas fallback while migrating. Bubble clipping/second-camera rendering and Fleet patterns need a later pass; neither is claimed migrated. GPU overlays require GPU hulls and projectiles to avoid incomplete mixed rendering.
- CPU still prepares geometry and text; this is a rendering migration, not removal of all main-thread cost. A single overlay draw is in addition to the existing weather, hull and projectile draws. Initialization uses Canvas only to build the glyph atlas.
- Treat headless SwiftShader tests as correctness checks, not evidence of Windows GPU speed. Compare the same 1,000-ship scene with overlays on/off on the user's PC before claiming FPS improvement.


## 2026-11-23 — R9 visible graphics controls

- Add a Graphics section to the main/pause menu with weather display, GPU weather, GPU ships, GPU projectiles/impacts, foreground tint, tint strength, GPU-only diagnostic mode, interpolation and prediction.
- Mirror these controls in the in-game panel with explicit ON/OFF states. Keyboard shortcuts and both menus use the same runtime state. Show required/unavailable controls and the active renderers, including Canvas fallback in bubble view.
- Keep rendering defaults, disabled gold/amber pulses, bundled NATS, AI defaults and simulation unchanged. Separate R9 installation for rollback.
- Validate menu/panel/keyboard synchronization and existing graphics controls in Chromium. Windows execution remains unverified.

## 2026-11-23 — R8 bundled broker and remaining amber ring

- Include the official Windows amd64 NATS Server 2.11.8 binary in both source ZIP and installer payload. Verified its distribution archive against the release SHA256SUMS; retain license, upstream README, checksums and provenance in third-party/nats-server.
- Operations selects the bundled executable on Windows. Start/Stop and Stop managed services control only owned processes; a healthy external broker remains external. Start 2 workers already starts NATS first. Linux/macOS retain the native PATH fallback.
- Remove the separate Canvas low-momentum amber pulse ring after the owner reported gold/amber circles still flashing. MINE and automatic opening pulses remain disabled. Keep steady health rings and numbered badges.
- Show R8 in the game menu, graphics panel, Operations and installer console to identify stale running builds. Install separately from R7.
- Windows binary execution remains unverified on this Linux host. Validate platform selection, owned broker start/stop/restart and external-broker protection with a native NATS test broker; validate the remaining game changes in Chromium.

## 2026-11-23 — R7 focused performance diagnostics

- Add an opt-in GPU-only diagnostic world view: skip Canvas world passes, force GPU hulls/projectiles/weather, switch from bubble to Fit camera, retain HTML controls and menus. Canvas-only tactical/hazard visuals are hidden; Fleet Battle restores Canvas. Default remains normal rendering. Export the diagnostic flag in performance captures.
- Disable MINE/H and remove the Canvas gold pulse rings, including the automatic opening flash. Keep numbered ship badges. The removed effect issued one Canvas arc/stroke per controllable alive ship per drawWorld pass; bubble mode can run two passes. No claim of measured Windows FPS improvement yet.
- Add 1000 stationary stress fixture: no movement, shooting, damage or wreck generation. Simulation ticks, snapshots, weather interests and rendering continue. Normal stress starts restore combat. Label and export the fixture state so it is not mistaken for a combat benchmark.
- Shared selected time across every history graph, nearest-sample values with timestamps and a two-second gap limit, raw client/server sample inspection, and Follow latest.
- Add conductor phase averages (APPLY send/wait, CALCULATE send/wait, merge/publish), worker-process CPU, application NATS payload byte/message counts and connection flush RTT. Rates exclude NATS framing; telemetry itself is included. These are application connection metrics, not broker CPU or TCP packet captures.
- Defer the packet recorder, interactive topology viewer, and full game replay per the owner's scope correction. No trace payload recording or replay endpoints are shipped. Existing performance JSON recording remains available.
- Validation: stationary unit fixture, real NATS two-worker stationary/restart and metrics checks, geographic tests and live NATS integration, Chromium linked graph cursor and controls. Linux checks do not establish Windows performance. Original aggregate lock-spread failure remains.

## 2026-11-23 — R6 dashboard access and monitoring overhead

- Added Game, Operations, Server Load, and Performance History links to the game menu, combat settings, and all three dashboards. Preserve the URL host for same-origin client telemetry.
- Performance History now skips graph rendering in hidden tabs and collapsed groups; a separate Pause graphs control leaves recording running. Server Load also skips hidden-tab chart drawing.
- Show graph-refresh CPU time separately from game draw time and include it in JSON as optional monitor samples. This does not measure total monitoring overhead or GPU completion.
- Preserve R5 and use a separate R6 installation directory. AI and optional service defaults unchanged.
# Radiant Warfront — owner decisions

Answers to the open forks listed in README.md, recorded as the owner makes them.
Prototypes have not been changed to match yet unless noted.


## Geographic Weather R3 — Local timing and tint

The regional coordinator owns the live local tile interval. Both optional local
workers use that cadence, independent of the planetary, coarse regional and
combat clocks. A live change applies across battles while that coordinator runs.
On restart, the coordinator uses the startup setting `WX_LOCAL_MS` or the
350 ms default. The in-game control is available from the local game host.
The 6% default foreground tint is a graphics preference, and saved graphics
presets keep their selected values.

## 1. Descent energy-bank — NO
Descent pays out only in scatter, arrival fuel and arrival hull (as 06 does now).
No extra energy bank. Keeps the fuel-vs-precision trade as the descent's decision.

## 2. Battery vs. field upgrade path — TWO SEPARATE TRACKS
Battery capacity and field (shield) strength/reach are upgraded independently,
so loadouts can lean battery (siphon/detonate) or field (shelter/push the seam).

## 3. Third no-drain condition in friendly field — THREE MECHANICS
- **Crowding:** each field (shield) supports a set number of ships. Over that
  number, the free ride at home breaks. How it breaks is a per-shield-type
  trait; all four are valid:
  - *Shared load* — every ship inside drains, scaling with how far over cap.
  - *Latecomers pay* — first N in stay free; overflow drains as if outside.
  - *Field drains* — ships stay free; the field's battery pays per ship over.
  - *Recharge stops* — no drain, but no one recharges while over cap.
- **Collapsing battery:** a trait some fields have, not a universal rule. When
  that field's battery runs low, home stops being free.
- **Cargo:** a ship hauling cargo drains its own energy even at home, and that
  drain also puts extra load on the field's battery.

## 4. Per-class dodge specials — CHOSEN MODULES
Several dodge types exist to choose from (not locked to class). Each is a
loadout part with its own footprint shape on the loadout grid, so picking a
dodge competes for space with everything else you build in.

**Extended to all equipment:** every equipment type (dodges, shields, batteries,
thrusters, etc.) gets a unique grid shape AND adjacency effects — placing a part
next to certain other parts gives bonuses or penalties. Loadout layout becomes a
real puzzle, not just a parts list. Supersedes 06's placeholder 13-module
taxonomy once the real table is written.

## 5. Outfit shared IFF — OPTIONAL PART, FF ALWAYS ON
- **Targeting:** IFF stops guns locking outfit-mates.
- **Damage:** all damage is friendly fire — AoE, blasts and stray shots hurt
  anyone they hit, friend or foe. IFF only prevents the lock, not the hit.
- **Shield recharge setting:** the owner chooses who their shield recharges:
  only their own units / their whole team / their outfit.
- **Shelter is universal:** a shield shelters everyone inside it, enemies
  included. Only the recharge is restricted by the setting above.
- **IFF is an optional loadout part** (shape + neighbor effects per §4). Not
  required, and can be switched off in the field to go dark.

## 6. Artillery circle — PER-WEAPON TRAIT
Each artillery part defines its own landing-circle behaviour: some tighten
while aim is held (like 02's lock-scaled spread), some grow with distance or
flight time. Chosen in the loadout like shields and dodges.

## 7. Camera — THREE SELECTABLE MODES (replaces quadrant-split vs overlay)
1. **Fit-all:** camera stays centred on all your units, zooming out to keep
   them in frame, down to a settable max zoom-out.
2. **Snap-to-unit:** press a button and the whole screen zooms to the current
   unit.
3. **Bubble:** a magnifier bubble grows around the current unit showing a
   zoomed-in view of its surroundings, while the rest of the map stays at the
   wide view.
Every attribute of every mode (max zoom, snap speed, bubble size/zoom/grow
speed, etc.) gets its own slider.

## 8. Opposition cap + economy
- Resources are only gathered **on the ground**.
- Missions also **pay out** on completion.
- The game is meant to be **multiplayer** (other players are the real opposition).
- **Opposition cap (for testing):** start at 1 enemy and grow it from there.
- **Wrecks are loot:** haul them home to be processed.
- **Field salvage (idea):** pull parts off wrecks and upgrade in the field. Each
  part has a random chance of being undamaged.
- **Scanner parts** (loadout parts, many choices), e.g. one that tells which
  equipment on a wreck is intact, one that detects wrecks, one that detects
  crystals, etc.
- **Both salvage routes exist:** haul a whole wreck home (full value, heavy
  cargo) or strip parts in the field (light, usable now, random intact chance).
- **How a ship died sets the damage:** a ship that simply ran out of fuel/energy
  leaves a less damaged wreck than one shot down.
- **Crystallized wrecks:** anything that touches the surface turns to crystal,
  so equipment from a crystallized wreck is less useful than a fresh one.

## 9. Scatter radius — DESCENT ON THE LIVE MAP (replaces fixed scatter numbers)
The dropship descends over the **live, shared game map**, not a separate
minigame with a scatter circle. Flying off course doesn't just add a few units
of error — you can land somewhere completely different: in another battle,
or in the wrong type of radiation field. Ties descent to §8's multiplayer map,
04's colour wheel and the scanner parts.

## 10. Part attributes — WEIGHTED RANDOM, PER CELL
- 06's current grid builder is usable as-is for now; no rebuild yet.
- Every part's attributes are rolled with **weighted randomness**, not fixed.
- A part's roll is made **per grid cell**: each cell of a multi-cell part has
  its own weight, so bigger parts get more rolls.
- Goal: no repeating the same build every run. "You gotta work with what you
  got": loadouts are built from what you actually find, salvage and own.
- **Each cell rolls all three:** (1) how much it adds to the part's main stat,
  (2) a weighted chance at a bonus trait (e.g. faster recharge, collapsing
  battery, bigger crowd cap), and (3) its own neighbour bonus/penalty, so the
  same part can be strong or weak depending on where it's placed.

## 11. Capital ships
- A capital ship is **the player's own dropship**. There are no free-floating
  generic capitals.
- **Hired pilots orbit their leader's capital.** When ships are hired, they
  fly around the capital of whoever hired them, and **the hirer controls that
  capital**.
- Capitals are the only ships with turrets (see 02).
- Capitals have **weak points**: specific spots that take extra damage, rather
  than one uniform hull.
- There are **many types** of capital ship (different hulls, weak-point
  layouts, turret setups).
- 02's current `capital` class is a placeholder stand-in for this: one generic
  hull, no weak points, AI-flown on the enemy side.

## 12. Aiming — ARC-ENTRY LOCK (same as the tank game)
- Target = first enemy to enter the firing arc; entry quality is frozen at
  entry (centre good, edge bad) and caps how good the lock can get.
- Holding the target in the arc improves the lock up to that cap. A better lock
  improves accuracy (spread), target leading, and fire rate.
- **Torpedo bomber class**: slow shots, built to kill capital ships.

## 13. Combat pacing
- **No auto-turning.** Ships you aren't flying never steer themselves toward
  enemies. Instead, fixed guns get **wide auto-fire arcs** and bend shots within
  the arc toward the target.
- **Time to kill:** about **3 seconds** for small ships, about **10 seconds** for
  a capital (one attacker, sustained fire). Torpedo bombers kill a capital in ~5s.

## 14. Turning
- Ships have a **turning radius**; bigger, slower ships turn wider.
- **No snap turning.** Setting a direction makes the ship turn toward it at its
  own turn speed, including after you let go.

## 15. AI pace and gunfire
- **The AI matches the player's APM**: it gets the same number of actions per
  minute, each one re-aiming one ship.
- **More bullets, less damage each, slower bullets.**

## 16. Name and ships
- The game is called **Amann Assault**.
- Ship names: **GRAYZER** (capital dropship), **THE JACK** (fighter). Other
  names in the garage (NEEDLE, ANVIL, MANTA, BULWARK, HARPOON) are placeholders.
- Title screen, garage with ship specs, and game sounds added.

## 17. Grayzer, carrier mode, UI
- Cones show green / yellow / red entry zones. All friendly cones visible; enemy
  cones only within X pixels of your ships (slider).
- Retarget hotkey (T, also F) with a visual and audio cue.
- Tutorial added.
- **Grayzer**: lower fire rate; **battery** that recharges friendly ships'
  energy; **two turrets, one per side, each limited to a 90° sector**. One per team.
- **Carrier** that manufactures ships; **Destroy the Carrier** game mode.
- Money: per second, plus salvaging ship wrecks.

## 18. No stalling
- Ships never stall or die from being ignored. An ignored ship slows to
  cruising speed and drifts. (Stalling came from the original brief; dropped.)

## 19. Architecture: massively-multiplayer ready (Massdrift-style)
- Target: compatible with a sharded MMO architecture as described by the owner
  for Massdrift — two-phase tick, sharding by player (not by place), separate
  collision/visibility workers, everything over a message bus (NATS).
- In this codebase that means: two-phase tick (think from a frozen snapshot,
  then resolve), per-ship RNG, players own ships, a spatial grid for
  neighbour queries, a message-bus layer the LAN server uses, and per-player
  interest filtering of state.
- Built first, before the modes below.

## 20. Beat mode (planned, after the architecture)
- The music is a shared clock. Ships (a class or a specific ship) are assigned
  to instrument lanes. A note in a ship's lane gives that ship a **time slice**
  (it moves, its cooldowns tick, it fires if reloaded). Ship cooldowns run on
  the ship's own clock — a note right after firing does not fire again until
  the gun is reloaded AND another note arrives.
- Movement between slices is **interpolated/tweened** so ships glide.
- Pre-battle planning screen: the song summarised per lane (note timeline,
  percentages); drag ships onto lanes to plan attack and defence.
- Instruments: hi-hat, snare, kick, crash, bass line, keys/piano (pitch picks
  the ship, chords trigger several), arpeggio, pads (hold = active), lead,
  claps; sine wave as a continuous modifier rather than a trigger.
- Songs: built-in generated songs first, MIDI import after.

## 21. Turn-based mode (planned)
- Plan orders while paused, then the battle runs for one turn. Ships move
  speed x turn length; fire rate = turn length / cooldown.

## 22. Weather architecture (zones first, effects later)
- **Rad storms on the world map ARE 04's radiation fields**: same four types,
  same wheel, drain, protection and crystallizing rules. Weather's main job is
  to keep players apart on the open-world map; they gear up for the weather
  they expect.
- **Effects are OFF for now.** First get the zones looking and moving well as
  they collide. Power drain and crystallizing come next; other weather effects
  later.
- **Top-down layers:** GLOBAL (the one stateful sim, publishes keyframes) →
  REGIONAL (the interpolator: keyframes baked into a grid per region, blended
  in time) → LOCAL (fine detail that may move a seam at most D units from the
  map). This matches the v12 funnel: planet sim → hemisphere → window → client
  upscale. Not bottom-up: that needs sims everywhere, depends on report order,
  and lets a few players change the planet.
- **Deterministic with randomness:** only the global agent owns a stateful RNG;
  regional/local detail uses a stateless hash of (seed, place, time); sampling
  maths uses only + - * / sqrt floor and integer hashing (bit-identical on
  every machine). Every message carries a version; consumers reject others.
- **On the bus:** `wx.global.kf` (one keyframe of the whole sky, ~1.6 KB,
  published 2 keyframes ahead) and `wx.kf.get` (request/reply to fetch a missed
  keyframe). Consumers store keyframes by number, never guess a missing one,
  and fetch gaps from the log. Clients must never get far-future keyframes
  (that would be a perfect forecast); forecasts come later, blurred by gear.
- **The weather is logged** (keyframes now; storm-collision events later). The
  log is the record; recomputing from the seed is only a cross-check.
- **This weather only affects the lowest game layer.** The layers above it
  are not affected, for now. (If that changes later: descent gusts could be
  the wind along its path, and altitude a simple per-gas profile multiplied
  onto the 2D field, not a 3D sim.)
- Still needed from the v12 spec: the pair-event matrix (10 events, likely one
  per gas pair incl. same-gas) and whether gases have weight / pressure-driven
  wind.

## 23. Missiles, Fleet Battle, more players
- **Missiles** use a lock mini-game: hold, a lock icon bounces in the cone (colour =
  target's place in the cone; worse = faster), let go to launch. Lock is 100% with the
  icon inside the target's health ring, 1% at the catch distance (55) beyond it.
  Missiles track and lead; rockets are dumb; torpedoes run dumb and silent (invisible
  to the enemy) until armed, then search. Ordnance can hit allies. Enemy reticles show.
- **Fleet Battle:** draft a fleet with a budget (name, colour, pattern auto-generated
  with reroll), start with one ship, and every player brings their next ship in on one
  shared timer, adjustable in the lobby (default 20 s). You choose which hangar ship
  comes next.
- **More players:** up to 8 seats on LAN; seat & 1 = side. In Fleet Battle each player
  flies only their own fleet; in other modes players on a side share its ships.

## 24. Scaling to thousands of players — OPTIONS (logged, not decided)
- **Target talked about:** ~8,000 players with less delay than Massdrift's 400 ms tick.
  At ~6 ships each that is ~48,000 ships plus ~25,000 shots in flight; or 2–3 ships
  per player in big battles (16,000–24,000 ships).
- **Option A — Massdrift-style (shard by player):** conductor tick barrier
  (`combat.sync.tick` / ACKs), validators + durable JetStream input stream
  (`raw.inputs`), workers owning players with Apply → Calculate two-phase tick and
  one-tick-late damage, visibility pods (pair parity + per-player bitmaps), collision
  pods, recovery stream (last 8 slices per worker). Cost: all-to-all slice exchange.
- **Option B — shard by location (cells + hand-off):** BigWorld-style cells with ghost
  margins (~max weapon reach + one tick of travel), quadtree split/merge by load
  (Hadean / Dual Universe), hand-off at tick boundaries, EVE-style time dilation for a
  single overloaded cell. Write only a thin cell manager; reuse NATS + our sim.
- **Option C (owner's idea) — a fleet tracker per fleet:** when a fleet forms, a helper
  service starts for it and moves along with it, tracking the whole fleet tree (who
  flies what), rally points / leash areas, tethers, hangars, the fleet's contracts,
  and which battle cell each ship is in. Fleets stay together (leashes), so hand-off
  happens once per fleet instead of per ship; ~85 players / ~340 ships per tracker
  is a natural load unit. Fleet-vs-fleet fights and big brawls still run in the
  battle cells; a crashed tracker recovers from the recovery stream.
  - **Engagements merge trackers (owner's idea):** when two fleets get close, one
    tracker hands its fleet over and stops; the other centres itself between them
    and runs the whole fight in one place (no per-tick cross-machine exchange).
    More fleets joining merge in too; when they separate it splits back. Merge
    within weapon range + margin, split only once well apart for a few seconds
    (no flapping); the larger fleet's tracker survives (lower id on a tie); merges
    happen at tick boundaries; an engagement too big for one machine falls back to
    space cells or time slowdown.
- **Either way:** binary, changes-only, visibility-filtered updates (max zoom bounds
  what each player needs); shots sent once (deterministic flight), only guided
  ordnance updated; overhead layer (aircraft, artillery arcs, large missiles, lasers)
  as its own service with wider, slower interest; 2D helps by a constant factor;
  ~100–150 ms tick (7–10 Hz) for the big server, client gliding + own-ship prediction,
  lock-game release sent as a tick number.

## 25. Update levels from a distance map — TESTING, NEEDS REVISIT
- Idea from the owner (a "web" passing distances outward), applied to grid squares
  instead of ships: squares holding a side's ships start at 0 and the distance to
  that side spreads outward square to square; each ship reads its own square to get
  its update level (Active < 700, Reduced < 1400, Dormant beyond).
- Replaces the per-ship nearest-enemy search, which was ~52% of the tick at 1,000
  ships. Cost now grows with squares, not ships. Accurate to about one square (128).
- Switch: tunable `gateField` (1 = distance map, the default; 0 = old search).
- Not yet measured or play-tested. Revisit: confirm the gain on the load page, check
  levels near the 700/1400 edges, consider reusing the maps for AI and for what each
  player is sent.

## 26. Fractal fleets (design direction — details still open)
- **Shape:** a leader flies ~4 large ships; each large ship carries a captain's
  wing of ~4 medium ships; each medium ship carries a pilot's wing of ~4 small
  ships. Everyone plays the same juggle, bigger ships higher up. Not every fleet
  has this exact shape. One full tree = 1 + 4 + 16 + 64 = 85 players, ~340 ships.
- **Size matchups:** large beats large; medium can be built for large, medium or
  small; small beats small and medium. Exceptions, e.g. heavy bombers diving a
  huge ship's weak point.
- **View:** the bigger your ship, the more of the map you see (also what the server
  sends you).
- **Tether:** every ship has a battery (many sizes). A parent ship supplies energy
  and radiation shielding to its wing (04's field rules), so wings stay near it.
  Losing the parent cuts that supply: batteries stop being topped up and drain.
- **Leash areas (how orders work):** each wing plays inside a moving circle centred
  on its cap ship or a mobile rally point, moving at a set speed (about the cap
  ship's). Radius = the player's max zoom: the screen stays centred on it and its
  edge is the screen's edge. Ships that fly past the edge are turned back toward
  the centre (today's arena edge, made mobile, one per wing). Nested: pilots follow
  their captain's centre, captains the leader's, the leader the mission zone.
  Commanders give orders by moving the centre; players fly freely inside it.
- **Centre = rally point that smoothly follows the cap ship:** it interpolates
  toward the cap ship's new position at a capped speed (no snapping). If the cap
  ship dies it carries on as a free rally point the commander moves.
- **Most cap ships have no dodge; they have shields instead.** Shields come in many
  kinds and depend on what's equipped (part of the loadout, like 06's builder and
  decision 10's rolled parts).
- **Hangar bays:** large ships can have hangars and recall their wings inside when
  needed (details open: capacity, recharge while docked).
  - Docked ships can launch **at any time**, even at dangerous moments (e.g. during
    re-entry), and see their cap ship's health and their hangar doors' state
    (doors can be damaged).
  - The cap pilot can order an **emergency evac**: everyone is thrown out,
    damaged / scattered / low on battery, but alive.
  - If the cap ship is destroyed with ships still inside and no evac or launch in
    time, they are lost with it (a mix of: lost, emergency launch, escape window).
- **Cap ship boost (where a cap ship has one):** the wing gets an audio + visual
  cue ("boost in 3…") so they can boost with it. Ships left outside the leash area
  (pulled offscreen) get a few seconds, then are steered back toward the centre.
- **Orders go to the wing, not just the ship at its centre.** A player whose ship
  is destroyed (captain or fleet leader alike) keeps commanding their wing.
- **Agency:** players may ignore orders or leave. Consequences go to their REP.
- **Defecting** to the enemy is possible but should be rare and costly (owner
  dislikes it): leaving a contract makes you neutral with no parent supply, no
  joining the other side in the same battle until you've left the field, wages
  held in escrow and forfeited if you walk, a bigger REP hit mid-fight, optional
  notice periods in contracts, and leaders can blacklist.
- **Retreat:** a player can run and pay another player to fly a dropship down to
  evacuate them (ties to 05 extraction / 06 descent).
- **Leader powers:** reshuffle the fleet and reassign players between wings.
- **Mercenary economy:** the leader pays the players under them (wages / contracts
  still to decide).

## 27. Contracts and negotiation (concept — to refine)
- **Contracts are flexible bundles.** Most common shape: a **deposit up front + pay
  on completion**. The game holds the money in escrow and pays it out by the terms.
- **Terms a contract can mix** (starting list): deposit; completion pay; loot /
  salvage share %; performance bonuses (kills, damage, objectives, formation);
  duration (one battle, a mission, a campaign); role and wing; notice period for
  leaving; who pays for an evac dropship; penalties for walking out; ship / repair
  cover.
- **Negotiation:** offer → counter-offer → accept / decline, term by term. Both sides
  see each other's REP while negotiating. Contracts can be saved as templates and
  reused. Accepted contracts are stored and enforced by the game, not by trust.
- Ties to: REP (breaking terms costs REP), defection rules (decision 26), the
  mercenary economy, leaders reshuffling wings (a reassignment may need the
  contract to allow it).

## 28. Finding work and rescue alerts (concept — to refine)
- **Hiring:** all three ways — a job board (leaders post, mercenaries apply), direct
  offers (leaders browse mercenaries by REP and ship size), and quick-hire to fill
  an empty slot right before a battle. All lead into decision 27's negotiation.
- **Yellow / red alerts:** a player in trouble raises an alert with a preset
  **maximum bid** that rescuers cannot see. Rescuers see the request (amount
  hidden) and enter their **lowest price** (a blind reverse auction). The player
  in need sees every available rescuer's info (REP, ship, distance / ETA, price)
  and picks one.
- **Yellow = need help soon** (low battery, stranded, pinned down). **Red = about to
  die** (hull failing, hangar on fire, re-entry gone wrong). The difference is
  urgency only.
- **Over-budget rescuers are still shown,** marked "over budget". The player in need
  can still pick one (e.g. the only one close enough) and pays the difference.
- **No sure-fire REP:** answering an alert never grants REP by itself; REP comes
  from how the job actually goes (delivered, on time, terms kept).
- Ties to: evac dropships (decision 26), escrow and contracts (27), REP.

## 29. REP (reputation)
- **Several hidden tracks, not one number,** e.g. Reliability (keeps contracts,
  doesn't walk out) and Combat (results in battle). Final list open.
- **Hidden:** players never see the raw numbers.
- **Command is separate and visible:** command ability has its own score that
  players can see (not part of hidden REP).
- **Commanding is gated by REP:** you need a certain (hidden) REP before you can be
  a commander.
- **Material:** a separate stat for how much your fleet and gear are worth.
- **Level:** each player also has a level, earned as XP from missions. XP depends on
  the mission and on what you brought: number of ships, ship types, weapon types
  and equipment. (What Level unlocks: open.)
- **Visibility:** Material and Level are shown to others only in **rough bands**
  (e.g. "Light / Medium / Heavy / Capital-class fleet"), never exact numbers.
- **Recovered from the owner's earlier design talks (~2–3 July 2026, original chat not
  available here):** other players can factor reputation into deciding whether to
  join a mission, and **every mission's results include a REP change** for the
  players in it (the mission module outputs it alongside payouts).
- **Moves slowly,** based on time in game and actions (contracts kept or broken,
  orders followed, deserting mid-fight, rescues delivered, etc.).
- **Player votes:** you can up- or down-vote a player, but only one you could see
  or who killed you.
- **Vote weight:** players who up- or down-vote habitually / indiscriminately have
  their votes count for less. REP is an aggregate over time, never one vote.
- **Mass down-votes** on one player trigger an investigation (anti-brigading)
  rather than an instant REP drop.
- **What others see instead of numbers** (resolves decisions 27 / 28, where REP is
  "shown" when negotiating or picking a rescuer):
  - **Badges** that appear only once a track is clearly high or low, e.g.
    "Reliable", "Untested", "Known deserter". No numbers.
  - **Plain, verifiable history:** contracts finished vs broken, rescues
    delivered, hours played.

## 30. Ship sizes, roles and customisation
- **Cap ships must carry their wing,** so each tier is many times larger than the
  tier it carries (a large ship holds its medium ships, a medium ship its small ones).
- **Roles at every size:** support (batteries, repairs / heals), offence (huge cannons
  on the biggest ships, smaller cannons below), and utility. Exact role list open.
- **Every ship is customised with parts** on the Tetris-style loadout grid (06's
  builder, decision 10's rolled per-cell stats; shields are parts too).

## 31. Network traffic plan (cutting what the server sends to each player)
Today: the whole battle, every ship, as JSON text, 30 times a second, to everyone
(~150 KB/s per player in a normal battle, ~3–4 MB/s at 1,000 ships). Browsers draw
everything themselves; nothing visual is ever sent. The server stays the single
source of truth (no cheating, no drift).
1. **Only what you can see** — max zoom bounds each player's view; send only ships
   in it (+ margin). Built as "interest filtering" (`INTEREST_RADIUS`), off by default.
2. **Binary instead of text** — compact numbers; ~3–5× smaller.
3. **Plan changes, not positions** — ships fly fixed arcs / straight lines between
   orders (fixed speed + turn rate, boost only), so send a ship only when its plan
   changes (order, AI re-aim, dodge / boost, lock-game start / release) plus events
   (hits, deaths, torpedo going active, deploys). Browsers play movement forward.
4. **Full refresh every 1–2 s** (and on join) to correct drift (browser maths isn't
   bit-identical) and lost messages.
5. **Shots sent once** (start point, tick, velocity); only guided missiles / active
   torpedoes get updates.
6. **Slower updates for far / overhead things** (aircraft, artillery, big missiles).
7. **Hidden stays hidden:** dormant enemy torpedoes and out-of-view ships are never
   sent (today they're only hidden on screen).
**At boundaries between helpers / servers:** a neighbour holds a border ship's plan
(not per-tick copies), so border traffic shrinks too, and hand-off is plan + state.
Rules: plan changes take effect on a future tick (e.g. now + 2) so every helper and
browser switches on the same tick; plans carry a sequence number (old ones ignored);
automatic course changes (leash-edge turn-back, AI re-aim, target lost) are turned
into explicit plan changes by the owning helper; plan changes and hand-offs happen
only at tick boundaries; browsers' small drift is fixed by the full refresh.
Estimate: 10–50× less data in big battles (to measure on the load page). Works the
same with or without NATS; NATS spreads the server's work, this shrinks the data.

## Geographic weather preview — 2026-11-23

- Keep combat ownership and the APPLY/CALCULATE barriers in the existing two-worker conductor. Only a ship owner computes its occupancy and applies effects to its ships. Weather processes receive tile IDs and environment events.
- Use one authoritative geographic planetary process per local broker namespace and one regional coordinator for the configurable coarse grid. Local workers compute whole geographic regions under coordinator leases and can run multiple tiles. Only the coordinator commits tile revisions.
- Activate and prewarm tiles from worker membership changes. Preserve shared boundaries with a common spherical lattice. Fold settled disturbances into a versioned regional ledger before retiring tiles. Weather and combat clocks run independently.
- Send changes only on quantized field transitions. Fence caches with a world ID and coordinator epoch. Use heartbeats and revision fingerprints to repair even a missing final delta. Use compatibility keyframes for fallback when enabled and neutral modifiers when all sources are unavailable.
- Reuse the existing weather renderer and equipment affinity tables. Ship steering, energy, targeting and hits remain in combat. The fleet lab remains the cutter and salvage prototype.
- Preserve both submitted archives and package the preview from the newer installer payload. The preview targets a single local process host. Multi-host election, migration, JetStream replay, and public multiplayer remain future work.

## Geographic weather follow-through — 2026-11-23

- Assign the largest active regions first to the least-loaded registered local worker. Preserve one owner per whole region and retain prior owners when loads tie.
- Require a snapshot at or beyond the newest detected gap before the local tile can affect gameplay again.
- Keep the default unattended battle on coarse weather. Seated battles, deliberate stress runs and live salvage sessions drive local subscriptions.
- Reuse the Fleet Lab equipment and movement rules in optional loopback sessions. A ship worker owns each session and determines installed equipment, scans, cut progress, energy and cargo. A successful cut can contribute to the environmental ledger.
- Keep network position interpolation and bounded prediction independent and off by default. Both affect presentation only. Compare the three local-worker configurations by measuring identical seeded stress setups on real NATS.

## R4 diagnostics

Performance charts use nested expandable groups. Browser render passes report
JavaScript duration, and audio reports scheduling duration and active sources.
GPU completion time and audio-thread CPU remain unavailable in these counters.
Local and regional weather sliders change simulation scheduling on the host.
Changes last until the coordinator restarts. Planetary cadence remains five seconds.

## R5 local weather cadence

Allow local scheduling down to 16 ms with approximate 30/60 Hz presets.
Keep the startup default at 350 ms so a high-load setting is explicitly selected.
Completed local rate reports dispatched batches that finish, including failed
batches. Failed-batch counters identify failures. Scheduling skips concurrent work.
This change does not add temporal interpolation of browser weather.


## 2026-11-23 — R11 local persistence preview
Added separately launched SQLite inventory and orbital-prototype persistence. Fixed command/tick revision conflict, wreck packing checks and Operations port conflict. 14 focused tests pass. Browser/Windows validation and shared-world/economy integration remain pending. See docs/PERSISTENCE_R11.md.

## R12 local integration implementation notes — 2026-11-23
These are **provisional implementation choices**, not new decisions attributed to the game owner:
- For the separate R11 persistent-mission preview, reuse the existing geographic radiation model and bind weather inputs to the server's saved mission seed, tick and selected coordinates. Do not claim this replaces the distributed coordinator or authoritative shared weather.
- Let support battery and mining-tools cargo alter preview radiation and harvest energy cost. Never allow a client to declare weather conditions, prices or installed items.
- Expose a small station-only, audit-logged, idempotent **test-credit** market so the orbit/drop/harvest/extract/sell/save demonstration can be exercised. Fixed test values are not final mission economics, taxable proceeds, loans, contractual entitlements or XP/REP.
- Preserve the original AI-off production default; test-only legacy scenarios explicitly opt into autonomy and exercise manual torpedo launch controls. Preserve the original spectator-seat behavior and list its failing legacy tests separately.

## R13 planning decisions (owner, 2026-11-24)
- Missions are the only organizational structure that grants factual player command, always voluntarily accepted. Contracts buy independent results, NOT command authority; each specifies guaranteed sign-on pay, optional measurable bonuses, and whether opportunity/no-contact work is compensated.
- A mercenary may accept multiple concurrent contracts only with relevant disclosure to contractors and approval of conflicts, except explicitly opt-in lower-disclosure arrangements. Negative reviews are distinct from objective failure and payment breaches.
- Command Rank governs mission limits and can drop when verified leader conduct/reliability fails; players may leave reviews for leaders. Independent players need not accept any fleet control.
- Preserve all three world layers (upper-air, planetary battlefield, radiation-submerged), capital scaling, radiation warfare, interiors and boarding, without representing them as R13-completed features.
- R12 location-marker selection worked for the owner, but progress beyond selection did not. Recover prior orbit controls now; redesign descent later into continuous ship flight (no minigame) with user art.

## R14 — One-click map drop (2026-11-24)
Owner directs skipping the orbital drop navigation interface for now. Choose a point on the planetary map to start descent immediately; render the same ship on that map from 100x wide zoom progressively to close terrain scale. Preserve energy/turbulence flight math and state validation, but bypass orbital window alignment. Implement in modular map camera, browser view and server-authoritative entry. Legacy orbit code retained as rollback; persistent R14 profile uses distinct database. Rebuilt seamless shared-world flight, AA and bomber engagements are future scope.

## R15 — Owner-requested integration and module disablement (2026-11-24)
- After R14 direct-click map drop, integrate the existing prototype gameplay pieces into a single persistent, playable local sortie; avoid rewriting stable combat/salvage/weather engines.
- All OPTIONAL integration modules must have an explicit OFF state with no unintended work; operator must be able to disable them independently and resume where safe. A mission's optional capabilities are pinned at launch, so enabling a module after launch cannot silently add newly disallowed behavior.
- Core mission ownership, idempotency, settlement, audit log and inventory protection are not optional. Service supervisor runs independently of mission feature registry.
- Important scope distinction: the complete live 8k-player distributed MMO is not complete; R15 is a tested integration vertical slice for continued development. Preserve R14 as rollback.

Circular Drop playtest 01 uses the joined roster, team-compatible R15 controller slots, and a common drop reset. Worker count is independent of lobby size. Fighters stand in for future dropships and Rooks.


## Circular Drop — disconnect and next-round readiness (owner approved)

Disconnected ships stay in-world; reconnection restores eligible control; no automatic abandonment or destruction. After all of a disconnected participant’s ships extract or are destroyed, that participant no longer blocks the next-round readiness check. Pending cargo settlement survives independently. See [full ruling and acceptance cases](docs/CIRCULAR_DROP_OWNER_RESOLUTIONS.md). This approves the design only.


## Circular Drop — initial radiation scope and cargo bus (owner approved)

CD-RADIATION-01: same-native starts; native/core efficiencies 100/67/34%; 20-minute open/20-minute closed extraction window; artificial protection/recharge emitters deferred from the initial slice.

CD-CARGO-BUS-01: authoritative cargo changes remain tracked through the bus and durably recorded by cargo authority. Batching preserves validation, identity, ordering and auditability. Dedicated cargo ownership is independently scalable; no per-frame contract RPC dependency. These are architecture requirements, not implemented safeguards.

See [owner resolutions](docs/CIRCULAR_DROP_OWNER_RESOLUTIONS.md). Orbital overflow is resolved by CD-OVERFLOW-01 below.


## Circular Drop — orbital storage overflow (owner approved)

CD-OVERFLOW-01: successful extraction is allowed with full orbital storage. Excess cargo remains aboard the extracted ship until an authorized sale or transfer after storage is freed/expanded. No material is discarded, duplicated or stored beyond capacity. Existing contract entitlement and confirmed-settlement rules remain in effect. All mutations use the bus-tracked durable transaction path. See [full ruling and acceptance cases](docs/CIRCULAR_DROP_OWNER_RESOLUTIONS.md).

## CD-HARNESS-01 — bounded engineering checkpoint

Owner authorized verification of the four remaining protocol contracts and building the isolated harness. Canonical interfaces are in docs/CIRCULAR_DROP_HARNESS_CONTRACT.md. New modules use separate journal/cargo files and the existing bus/transaction APIs. They are not imported by playable paths; no gameplay policy change or live deployment approval is inferred.

Allocation-only ABORT uses null hashes only when no prepare exists and records a nonrevivable slot. Consumer event delivery must be contiguous before acknowledgement. New worker authority is separate from immutable transaction origin. Cargo file identity is verified before initialization. Test fixtures use an isolated economy and default grants; general contracts remain deferred.28 tests passed on Node24.22.3, plus existing lobby/server checks. Next gate is the existing-conductor/recovery adapter, not replacement of R15.

## CD-CONDUCTOR-01 — opt-in engineering integration

Continue within the original conductor with a separately deployable cargo authority. Durable journal decisions and actual worker acknowledgements precede frame publication; empty economic ticks avoid cargo transaction requests. Current checkpoint format is build/runtime pinned and fails closed on incompatibility. Uniform matched radiation, two combat workers and trusted test economic outcomes bound this fixture; they do not supersede gameplay radiation or independently scalable service requirements. No general-contract per-frame call is introduced.48 tests including real NATS passed; final independent audit, physical gameplay and measured performance remain gates. See docs/egm-notes/conductor-integration/REPORT.md.

## CD-CONDUCTOR-02 — audit corrections and trust boundary

Do not commit worker output until its phase identity, expected roster, checkpoint integrity/recoverability and frame correspondence are validated. Host service recovery must work before a world exists. These are engineering corrections, not gameplay-policy changes. The local opt-in fixture trusts its server processes; it does not contain a compromised process sharing credentials/filesystem access. Production deployment requires separate permissions and authenticated service responses; reducing the combat trust file is not full isolation.

## CD-DEPLOYMENT-01 — physical test implementation

Use one existing capital/Grayzer hull and three fighter-hull Rook test ships per pilot. Keep each dropship/passenger family on one authority in the two-worker fixture; assign stable round-scoped IDs. First release is immediate; sequential waits for physical exit clearance, timed also waits60 simulation seconds. Release is staged during APPLY and exchanged before CALCULATE so opposing-worker contacts are not lost. Carrier death destroys only still-aboard passengers at the same committed boundary. These are engineering/test choices implementing existing rules, not final Rook loadout, hangar-geometry or worker-scaling decisions. Cargo remains separate; economic manifests/mining are not implemented by this checkpoint.

## CD-MINING-01 — bounded mineral test integration

Combat computes physical beam contact; cargo alone grants quantities with revision/sequence/receipt checks. Startup/recovery reads cargo; normal ticks use a confirmed cache and ordered effect batches. Default grants cover unencumbered test holds only. Stop mining from confirmed full capacity, never an ungranted request. Crash conversion is existing cargo plus floor(test hull material/2), once. Beam radius/rate/capacity/hull values are versioned fixture choices, not final owner-approved balance. No extraction or spending is enabled. See docs/CIRCULAR_MINING_CONTRACT.md.


## CD-EXTRACTION-01 — physical arrival before economic settlement — November 27, 2026

The combat family owner proves physical custody and arrival; the existing cargo worker remains the only economic writer. Final-tick remote hits resolve before extraction. Overflow stays in finite ship holds; explicit unload/sell commands use durable receipts. Own-pilot docking autoauthorizes both ends; cross-player pickups await actual contract support. 85-unit docking range, 12-second test ascent, 120-mineral station and one-credit mineral price are engineering fixture values, not newly approved production balance. No additional cargo/simulation authority or standalone orbital game was introduced.

See docs/CIRCULAR_EXTRACTION_CONTRACT.md and docs/egm-notes/extraction-integration/REPORT.md.

The playtest viewer reads the committed cargo snapshot already distributed by the server. It displays holds, storage and credits by seat.

## Circular extraction at zero surface population
Surface occupancy is independent of orbital commerce. Both pilots may unload and sell concurrently after the last ship extracts. Use the existing cargo authority and ownership checks.

## Numbered components
For this Circular Drop fixture, each stocked natural crystal starts with one numbered part. First successful mining contact recovers it. Docking carries the miner and its part aboard the dropship. Orbit permits listing, another pilot may buy into station storage, and the owner may install on an extracted ship. The test price is one credit. Numbers are scoped to one save. Installation records custody only. Historical saves retain their original contents.

## 2026-11-28 — Command menu ownership and integration
- Approved tab order: Home, Hangar, Market, Manifest, Contracts, Fleet, Descent. Dull rust planet across command screens; eventual live radiation-cell feed. Manifest is cargo and storage, provenance internal. Fleet-owned ships require minimum rank; fleet storage/tax controls are design requirements.
- Use existing Circular Drop lobby and post-extraction commands; retain legacy UI and avoid fabricated state for future services. The preview background is not live weather. Fleet, faction, contract, storage upgrade, ship editing and MMO systems remain unconnected; crystal maturation, bidding, licensing and real-money mechanics remain exploratory.
- See `docs/COMMAND_MENU_DESIGN_2026-11-28.md` for detailed screen mapping, integration gates and review status. No gameplay architecture replacement authorized.

## 2026-11-29 — First persistent MMO environment
Owner directs the new menus to launch straight into gameplay, return extracted players to the same battle, move legacy garage and game modes into the launcher, add selected dropship status at the bottom of the play area, and use server-authorized open-bay contact docking. Treat Circular Drop as first MMO deployment method, not the final game. Preserve NATS, modular services, authoritative cargo and two-worker barriers. Initial implementation uses fixed admitted roster, existing surviving assets and independent launcher; no old save migration. Details, limitations and manual gates: docs/MINI_MMO_V1_2026-11-29.md.

## 2026-11-29 — Regression containment
- Preserve the existing persistent Mini MMO v1 world, both simulation workers, NATS barriers, GPU path, cargo and history. Do not add GPU launch effects or worker scaling until the regression is measured and resolved.
- Derived SQLite indexes are safe to create on the existing journal without changing its record format. Keep authoritative checkpoint validation, full sync and complete proposal records.
- Lossless compressed proposal storage and per-worker archival remain a separate, gated experiment; an idle physics optimization must not break orbital commands or world time.
- Redeployment UI must explain eligibility and distinguish HTTP receipt from committed state; a backend-only test is not sufficient for acceptance. The reported real browser redeployment issue is not yet reproduced locally.


## 2026-11-29 — Persistence, durability and ring decisions (owner)
- Recovery keeps only the last 5 proposals (a ring overwritten in place). Per-tick history is no longer accumulated in the coordinator database. The existing database is never deleted or modified by this change. The deterministic input log (validated inputs, a few keyframes, projectile and missile data, separate anti-cheat log for denied or aborted inputs) is an experiment, not yet built.
- Durability rule: keep full fsync for anything that could duplicate or lose value (cargo, credits, receipts, parts, custody, ownership) and for the deterministic log. No fsync relaxation or rewind-on-recover has been implemented; it is shelved pending measurement on an SSD.
- Evidence: on the owner's D: drive a tiny durable SQLite commit costs about 28 ms, matching the journal stage medians. The original journal re-read and parsed every historical tick during each tick (fixed by hotfix 1). Data should live on an SSD (`CIRCULAR_DATA_DIR`).
- Monitoring repair is low priority; the dashboard links were fixed because they were wrong ports, not because monitoring was redesigned.

## 2026-12-07 — Measure before optimising the server tick (Build 57)
- **Decision:** the owner chose to follow the engineering handoff in order:
  1. detailed timers first (P0);
  2. then remove repeated work (P1);
  3. then split services (P2).
- **Hard rule:** everything is modular and scalable. 2 battle workers for now, with no hardcoded count or placement.
- **What was left out:** no separate benchmark for now. The owner's Windows runs and the NATS monitor V3.1 are the measurement tools.
- **Saves stay loadable:** the timers live outside the save fingerprint (`checkpoint.js` is not edited), so existing saved worlds still load.
