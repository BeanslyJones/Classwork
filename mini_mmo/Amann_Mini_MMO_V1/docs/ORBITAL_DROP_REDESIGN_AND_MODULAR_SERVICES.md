> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Amann Assault — Integrated orbital descent / cargo heist / operations pass

## Source of truth
Read `DECISIONS.md` and `docs/HANDOFF.md` before altering gameplay. The older
`06-descent` combines a simple cross-section loadout and horizontal guidance.
**It remains available for headless physics only**, but its *old visual descent*
is no longer the mission flow. The new mission begins in orbit, not mid-drop.

## Real, implemented local workflow

1. Launch a mission from **ORBITAL DROP / CRYSTAL HEIST** on the game title
   screen, or from **◎ DROP** during battle. It opens `/orbital-mission.html`
   through the existing game gateway, not a separate mockup asset.
2. **Tetris-style packing:** Place multi-cell fighter/miner/support/supply
   pieces in a 10×7 bay with mouse/touch. `R` rotates; Remove mode removes an
   entire item. The hold checks occupied cells, shape bounds and tonnage.
   Start with one fighter, miner and energy pack; rearrange them as desired.
3. **Orbital navigation:** A procedural rotating globe displays a selected target
   and orbiting dropship. Click the hemisphere to pick a destination. Orbit
   and planet turn independently. Launch is blocked if target not inside the
   ±0.26 rad window. Time-warp-to-window is available for quick testing.
4. **Atmospheric entry:** The existing tested `06-descent/sim.js` deterministic
   descent math is reused. Keyboard A/D or arrow keys / a touch slider steer
   against turbulence. Fuel burns each tick; heavier hulls reduce authority.
   UI transitions upper atmosphere → cloud turbulence → low airspace.
5. **Surface heist:** A separate local, simplified mission state machine tracks
   crystal deposits, carry mass/space, fuel, growing attacker pressure and
   dropship hull. A mine action tries to fit crystal cargo into the same bay
   shape layout; a full hold prevents further collection. No AI pathfinding.
6. **Evacuation:** Ascent costs energy, leaves the dropship vulnerable and
   returns recoverable ships/cargo only if the carrier survives. If the
   dropship is lost, the mission flags a **local rescue contract draft**.

The new browser UI is `prototypes/02-combat/orbital-mission.html` and
`orbital-ui.js`; rules are `orbital-mission.js`. Rules are independent of the
DOM and are covered by `orbital-mission.test.js`.

## Explicit feature boundaries — NOT yet implemented

- Globe longitude and mission selection are local, not shared with players.
  Other players entering the same orbital window require real session
  matchmaking and synchronized descent ticks.
- Planetary fighter and player-base airspace is portrayed as a gameplay stage,
  **not** yet the persistent multiplayer surface simulation.
- Surface mining inherits the existing prototypes' cargo/energy concepts but
  is a **simplified local mission loop**, not a full integration with `05-extraction`.
- Surface collision/crystallization is stated by the mission UI; full contact
  physics and continuous vertical collision are **not** implemented.
- The rescue board is a real isolated NATS service with blind bidding in
  `prototypes/shared/mission/rescue-board.js`, but this mission does **not**
  publish contracts from authenticated player accounts, move rescuers into
  missions, debit/credit payments, or update REP. It labels local drafts.
- No JetStream durable replay, virtual shard migration, full binary delta
  ghost exchange, or deterministic 1/2-shard parity is claimed here.

## Other integration changes

- `ops/server.js` + `ops/supervisor.js`: loopback-only operations page on
  `http://localhost:8091` (`start-ops.bat`). Start/stop service modules one
  by one. Also provides standard and two-shard launch presets. Errors and
  exits appear in service cards and logs. An external NATS broker is detected using an INFO/CONNECT/PING/PONG protocol probe
  and not killed; the supervisor never stops external processes.
- `prototypes/02-combat/settings-ui.js`: metadata-only categories, validated
  portable JSON settings; browser imports by dispatching normal input events
  so current settings handlers still apply. Settings export includes tuning,
  graphics, camera and AI. Structural settings may need restart.
- Combat HUD: selected ship stats/weapon details and a small class-selection
  dock. Preserves existing world renderer; class dock is suppressed in Fleet,
  Carrier, stress, and narrow screens to avoid conflicting controls.
- AI **remains OFF by default**; two-worker experimental mode remains in its
  own launch mode. No AI is introduced into the mission state machine.

## Launch

1. Keep `nats-server` running locally; install dependencies inside `Classwork`
   (`npm install`) if not already done.
2. Run `start-ops.bat`, visit `http://localhost:8091`, start either **single**
   or **2 workers**. Or use the original `start-two-workers-experimental.bat`.
3. Visit `http://localhost:8080` and choose **ORBITAL DROP / CRYSTAL HEIST**.
4. Use **Save preset** or **Export JSON** from game Settings for config backup.
5. For automation: `npm run test:mission`, `npm run test:ui`, `npm run test:ops`.

## Testing limitations / known failures

- New mission model + settings tests, rescue board test, 2-shard smoke, graphics
  smoke, and module syntax checks pass in this workspace.
- Browser script injection exercised the orbit → align → descent flow with
  zero page errors. Normal Chrome navigation is blocked by the test container;
  the full NATS service launch must still be validated on the user's Windows PC.
- Existing `prototypes/02-combat/test.js` fails 3 autonomous-gunnery assertions
  and exits early when no shots exist. `server.test.js` also has 3 existing
  seat/spectator failures. These are **not newly proven regressions**, and the
  test suite has **not** been claimed fully green. They need separate diagnosis.
