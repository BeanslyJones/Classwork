> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Code reuse review, part N: browser client (02-combat)

Reviewer note: read-only review, 2026-12-11. Nothing was edited, committed or deleted.
Game root: `mini_mmo/Amann_Mini_MMO_V1/prototypes` (paths below are relative to it, `02-combat/` unless stated).
Checked against: `docs/CORE_RULES.md`, `GAME_DESIGN_RUNDOWN.md` (sortie/drop flow, planes, view, sensors, orbit menus, interiors) and `WORK_ORDER_TARGET_ARCHITECTURE.md` sections 11 to 13j.
Rules used as the test: (R-A) the client only draws what the server sends and the visibility services decide what that is; (R-B) content comes from data libraries; (R-C) nothing hard-coded (rule 14); (R-D) 60 fps first.
Effort format: "adapt X / fresh Y" = effort to adapt the existing unit vs rewrite it from scratch (S, M, L).

## 0. What the client is today (one paragraph)

`combat.html` is the old 2D "juggle" prototype (2,778 lines, one inline script of about 2,290 lines) with a multiplayer layer bolted on. It draws one flat plane inside a circular arena (`sim.T.arenaRadius`), top-down. It loads the **whole simulator** (`sim.js`, 1,896 lines) and keeps a `Sim` object as its state container: snapshots go through `sim.applySnapshot`, and when opened without `?net=1` it runs the sim itself. Around that sit five stacked canvases (2D canvas, weather GPU, weather veil, ships GPU, projectile GPU, world-overlay GPU), an Orbital Command overlay (iframe `orbital-command.html`, 7 menus) and several older UI lines (R13/R14/R15 `persistent.html`, `orbital-mission.html`, `command-menu.js`) that are superseded but still present. There is no render.js in `02-combat`; the weather renderer is `shared/wx/render.js`. There is no `interior-view.js`, and no module for planes, sensors or the mission ring.

Biggest structural findings:
1. **No planes, no sensors, no mission ring, no interior view in the battle view.** Single plane, full-team state. See section 4.
2. **The client carries and runs the simulator** (`CombatSim`: `TUNABLES`, `CLASSES`, `drPredict`, `Sim`). Content (class table, ship names, hulls) comes from `sim.js` and `combat.html` constants, not from a library.
3. **Authority leaks:** any browser can send `tune` (change server sim settings, `combat.html:657`), `restart`, `speed`, `pause`, `ai` (`:708`, `:780`, `:786`, `:502`). These go to the server through `/cmd` with no role check visible in the client.
4. **The client hides things it was sent** (enemy torpedoes `:2053`, enemy cones `:1714-1727`, `u.hidden`): this is a visibility decision made in the browser (breaks R-A). Server-side filtering exists only as an optional per-team radius (`server.js:84`, default `INTEREST_RADIUS=0`, i.e. off), not a visibility service.
5. **The orbital window (20 min open / 20 min closed) is re-implemented in six places** with literals 1200/2400, so the client computes a rule the server owns (section 3).
6. Good reusable core: the three GPU renderers, the weather pipeline (rad map, interpolation), the SFX engine, the shared components/garage framework, private-per-seat interior data.

---

## 1. File-by-file table

Verdicts: KEEP = use as is or with trivial changes. MOVE = good code in the wrong place, lift into its own module. REWRITE = breaks a rule or contradicts the design (the rule is named).

### 1.1 `combat.html` (2,778 lines), by block

| Unit (lines) | What it does | Verdict | Target | Effort | Note |
|---|---|---|---|---|---|
| CSS (9-247) | All styles inline, including dead modes (beat, fleet, tutorial, build bar) | MOVE | `css/` files per module | adapt S / fresh M | Drop the beat/fleet/tutorial/build-bar rules with their modes |
| Overlays: title, garage, fleet draft, beat plan (250-327) | Old single-player mode screens | REWRITE (drop) | none (not in target design) | adapt L / fresh S | Not in design: open roster, orbit menus replace the title/garage/fleet screens |
| Stage, HUD, panel markup (328-443) | Canvas stack, DOM HUD, settings drawer, camera bar, speed box | MOVE | `ui/shell.html` + per-module mounts | adapt M / fresh M | Panel text is hard-coded English help (design: data/strings) |
| Script tags (444-462) | Loads sim.js and many globals in order | MOVE | ES module imports | adapt M / fresh S | `sim.js` must leave the client (see 3) |
| Error box (463-481) | Shows script errors on screen | KEEP | `diag/error-box.js` | adapt S / fresh S | Useful, keep |
| NET flag, `act()`, `?drop/?classic/?oldhud` switches (483-531) | Chooses local sim or network, POSTs `/cmd` | REWRITE | `net/commands.js` | adapt M / fresh S | R-A: a local-sim mode must not exist in the client. Four URL flags pick between UI generations; delete the old generations |
| Zoom, wheel/pinch (533-551) | `userZoom` 0.35..6, wheel and pinch | REWRITE | `view/camera.js` | adapt S / fresh M | R-C: limits hard-coded; no per-plane / per-ship zoom range; no Shift+scroll plane switch |
| Weather client setup (552-586) | Bus, keyframe client, CPU + GPU renderers, local global agent | MOVE | `view/weather-view.js` | adapt S / fresh M | Good. Local `startGlobalAgent` fallback (`:580`) should go: client must not simulate weather |
| Perf history sampler (587-640) | FPS, p95, draw costs to BroadcastChannel | MOVE | `diag/perf-sampler.js` | adapt S / fresh S | Fits "every service reports its load"; keep as client telemetry |
| TUNABLES sliders, preset export/import (641-694) | Builds sliders for every sim tunable; sends `tune` | REWRITE | `ui/settings-panel.js`, admin-only | adapt M / fresh M | R-A authority leak: client pushes sim settings. Keep only client display settings; sim settings become an admin service |
| Restart, seed, panel toggle, launch mini-game, orientation lock (695-771) | Misc buttons | split: restart REWRITE (30), rest MOVE (47) | `ui/input.js`, `ui/shell.js` | adapt S / fresh S | `restart/newSeed` from a player screen is an authority leak |
| Game speed / pause (773-794) | Slider; sends `speed`/`pause` to server | REWRITE | none (server/admin only) | adapt S / fresh S | In an MMO one player cannot change game speed |
| Camera: fit / snap / bubble (796-871) | Smoothed camera, three modes, bubble magnifier | MOVE | `view/camera.js` | adapt M / fresh M | Matches "camera modes: fit-all, snap-to-unit, magnifier bubble" in rundown section 10. Good base. Needs plane-aware zoom ranges and settings from data |
| Pointer and keyboard input (873-966) | Pick ship (40 px), drag steer, click order, hotkeys 1-9 | MOVE | `ui/input.js` | adapt M / fresh M | Keep structure; pick radius, hotkeys and key map must be settings; no plane/target-plane concept |
| Frame loop, `pushFlashes`, aim flush (968-1079) | Steps local sim (offline), turns events into FX and sound | MOVE | `view/frame-loop.js`, `fx/event-fx.js` | adapt M / fresh M | Event-to-effect mapping is solid. Remove local `sim.step` branch |
| Network: SSE hello/lobby/perf/wx/wx-geo/wx-rad/priv (1081-1175) | EventSource client, weather feed, gap fetch | MOVE | `net/stream.js` | adapt S / fresh M | Reasonable. `hello` assumes `seat`, `team = seat & 1` (`:1151`) and mode-dependent `new Sim(...)` rebuild |
| HUD mounting, orbital iframe + postMessage (1176-1219) | Mounts AACombatHud, command menu, Orbital Command iframe | MOVE | `ui/orbit-overlay.js` | adapt S / fresh M | Fine pattern (same origin, validated `ev.origin`/`ev.source`) |
| `showDeployment()` legacy panel (1220-1340) | Old manifest/mining/provenance panel with inline window math | REWRITE | delete (superseded by `aa-combat-hud.js`) | adapt L / fresh S | Hard-coded window (`:1266`), dock radius 85 (`:1264`), "Rook"/"dropship" strings, Mining test text |
| `snap` handler (1341-1376) | Applies snapshot, feeds menus, auto-opens orbital menu on arrival | MOVE | `net/snapshot-store.js` | adapt M / fresh M | The only place the sim object is fed; target is a plain snapshot store with interpolation |
| `applyLobby` (1377-1388) | Copies server overrides into sim tunables and UI | REWRITE | none | adapt S / fresh S | Part of the tune/restart authority leak |
| TEAMCOL, HULLS table (1390-1410) | Hard-coded hull outlines per class, two team colours | REWRITE | hull library data (the garage already has `cat.data.hulls` outlines in `shared/components`) | adapt M / fresh M | R-B: ship shapes must come from the library; also `shapeOf` for miner hulls |
| GPU renderer setup, gas veil, B/J/K/V hotkeys (1411-1470) | Creates GPU renderers, graphics toggles | MOVE | `view/render-stack.js` | adapt S / fresh S | Fine |
| `drawPattern`, `hullPath` (1471-1488) | Fleet patterns; hull path | pattern REWRITE (drop), hullPath MOVE | `view/hull-path.js` | adapt S / fresh S | Fleet-battle patterns not in design |
| `render()` (1489-1693) | Camera, weather draw, world, bubble, GPU submit, HUD innerHTML | MOVE | `view/render.js` | adapt M / fresh L | Rebuilds `hud.innerHTML` every frame (`:1661`), reads `location.search` every frame (`:1673`, `:1681`), filters `sim.units` several times per frame: R-D problems, cheap to fix |
| `drawCone`, cone visibility (1695-1727) | Firing cones, enemy cones only near your ships | MOVE | `view/layers/cones.js` | adapt S / fresh M | Enemy cone visibility chosen in the client (R-A) |
| Bay doors, mining crystals (1729-1766) | Dropship door and crystal drawing | MOVE | `view/layers/dropship.js`, `layers/mining.js` | adapt S / fresh S | Geometry constants hard-coded (2.2, 1.8, 0.18) |
| `drawWorld()` (1767-2157) | Arena ring, hazards, cones, units overlays, locks, wrecks, projectiles, flashes, beat glow, order marks, aim line | MOVE | `view/layers/*` (one file per layer) | adapt M / fresh L | 391 lines in one function; split into layers. Drawing is presentation-only and good. Hides enemy torpedoes (`:2053`) |
| Title/garage/`SHIP_INFO` (2159-2272) | Garage cards from class table, ship names and blurbs in code | REWRITE (drop) | hangar menu uses the library | adapt M / fresh S | R-B: names/blurbs hard-coded |
| Beat mode (2274-2411) | Music-lane battle | REWRITE (drop) | none | adapt L / fresh S | Not in design |
| Build bar, banner (2413-2459) | Destroy the Carrier UI | REWRITE (drop) | none | adapt L / fresh S | Not in design |
| Tutorial (2461-2512) | Scripted steps | REWRITE (drop) | later: data-driven tutorial service | adapt L / fresh M | Text in code |
| Sound UI (2513-2546) | Volume, mute, music | MOVE | `audio/audio-ui.js` | adapt S / fresh S | |
| Fleet Battle draft (2548-2628) | Fleet colours, patterns, shop | REWRITE (drop) | none | adapt L / fresh S | |
| Perf readout (2630-2705) | Text readout incl. service table | MOVE | `diag/perf-panel.js` | adapt S / fresh M | Good: shows per-service load as the rules ask |
| Graphics menu (2706-2760) | Mirrors panel toggles | MOVE | `ui/graphics-menu.js` | adapt S / fresh S | |
| Entry (2761-2778) | URL entry routing | MOVE | `main.js` | adapt S / fresh S | |

Line totals for combat.html (estimated from the blocks above): MOVE about 1,896, REWRITE (including dropped modes) about 847, KEEP about 19.

**Where to split combat.html into modules** (suggested layout, nothing is built today):
- `net/stream.js` (SSE, hello, lobby, wx feeds, reconnect), `net/commands.js` (`act`, one outbox), `net/snapshot-store.js` (plain data store, interpolation, dead reckoning; no `Sim`).
- `view/camera.js`, `view/planes.js` (new), `view/render.js`, `view/layers/{cones,units-overlay,locks,wrecks,mining,dropship,projectiles,mission-ring,interior}.js`.
- `view/weather-view.js` (weather draw and interpolation), `view/render-stack.js` (the GPU canvases).
- `ui/input.js`, `ui/hud/` (existing `aa-combat-hud.js`), `ui/orbit-overlay.js`, `ui/settings-panel.js` (client-only settings), `ui/graphics-menu.js`.
- `audio/` (existing `sfx.js` plus event-to-sound map), `diag/` (error box, perf sampler, perf panel).
- `data/library-client.js`: loads hulls, class sizes, ship info, plane rules, zoom ranges from the library service (replaces `HULLS`, `SHIP_INFO`, `CLASSES`).
- `legacy/` (beat, fleet, carrier, tutorial, title, garage) to be removed, not ported.

### 1.2 Renderers and audio

| Unit | What it does | Verdict | Target | Effort | Note |
|---|---|---|---|---|---|
| `ship-gpu.js` (138) | WebGL2 instanced ship hulls: one draw per class; mesh assembled from hull + wings + canopy + engines | KEEP | `view/renderers/ship-gpu.js` | adapt S / fresh L | Good for R-D. Fix: class names baked in (`:70`, `:118`), 2 team colours (`:113`), draw-scale multipliers duplicated from combat.html (`:1826`). Feed outlines and scale from the ship library |
| `projectile-gpu.js` (144) | One-draw-call projectiles and impacts | KEEP | `view/renderers/fx-gpu.js` | adapt S / fresh M | Projectile kind ids 0-6 and colours are in the shader; move to a weapon-visual table (data) |
| `world-gpu.js` (103) | Canvas2D-API emulation on WebGL2 for world overlays, glyph atlas | KEEP (watch cost) | `view/renderers/world-gpu.js` | adapt S / fresh L | Clever and reusable (lets `drawWorld` run unchanged). Concave polygons are ear-clipped on the CPU every frame (`polygon`, up to O(n^3) per shape): cap or pre-triangulate crystals |
| `sfx.js` (288) | Web Audio synth, voice budgets per category, reverb | KEEP | `audio/sfx.js` | adapt S / fresh L | Gun voices keyed by class name (`:117-132`); storage keys still `rw.*` (old name "Radiant Warfront", `:1`). Move voice recipes to a data table keyed by weapon id |
| `shared/wx/render.js` (156), `gpu.js` (237), `geo/view.js` (49) | CPU/GPU weather compositors and geo view | KEEP | `view/weather-view.js` | adapt S / fresh L | Presentation only. Colours and dimming are constants; settings |
| `shared/wx/planet-globe.js` (68), `rad-map.js` (179) | Globe projection; rad-map shapes that glide between maps | KEEP | `view/globe.js` | adapt S / fresh M | Strong: "what is drawn is what is judged" |
| `weather-time.js` (15) | Spreads weather tick across snapshot gaps | KEEP | `view/weather-time.js` | adapt S / fresh S | Tested (`weather-smooth.test.js`) |

### 1.3 Orbit, descent and menus

| Unit | What it does | Verdict | Target | Effort | Note |
|---|---|---|---|---|---|
| `aa-planet.js` (219) | Live planet behind menus; Descent globe with fixed gateway, landing-range ring, descent rings, front danger, window panel, gateway lens | MOVE the drawing, REWRITE the clock (30-44) and local fallback (82-89) | `ui/orbit/globe.js` | adapt M / fresh L | Drawing is the nicest unit in the client. R-A/R-C: `WINDOW=1200`, `CYCLE=2400`, `RANGE=40`, `GW_LAT=8`, `TILT=22` (`:24-27`); and the **landing target is invented in the browser** from a hash of the cycle number (`:41-43`). Must come from the server (contract COP, gateway, window service). Local bands worker (`:83`) = client simulating weather |
| `aa-orbital-bridge.js` (93) | Maps server snapshot to the Orbital Command data model; maps UI actions to game commands | KEEP the command mapping (53-76), REWRITE `build()` (10-52) | `ui/orbit/bridge.js` | adapt M / fresh M | `translate` is a clean allow-list. `build()` fills stubs: `contracts:[]`, `members:[]`, `news:[]`, `rep:0`, `crew:1`, `rank:'Pilot'`, `rad:'I'` for every ship, `weather:'Not connected'` (`:45-51`, `:18`); window maths inline (`:12`); `PRICE` duplicated (`:9`) |
| `aa-combat-model.js` (13) | Pure model for the HUD (can/command rules) | KEEP | `ui/hud/model.js` | adapt S / fresh M | `windowState` (`:3`) re-derives the window from tick |
| `aa-combat-hud.js` (52) | Command HUD: roster, selected craft, actions, crew drawer, diagnostics, confirm dialog | KEEP | `ui/hud/` | adapt S / fresh L | Good: isolates events from the world, never decides. Fixed 1600x900 design canvas scaled (`:49`); title strings "CIRCULAR DROP" |
| `deployment-hud.js` (41) | Older compact HUD | REWRITE (drop) | removed | adapt M / fresh S | Superseded; own window maths (`:23`) |
| `private-view.js` (29) | Splits each ship's interior off the shared snapshot; sends it only to the owner's seat | KEEP | `net/private-view.js` | adapt S / fresh M | This is the only real "visibility" behaviour in the client line. Server side: `server.js:365` |
| `command-menu-model.js` (37) | Frozen tab order, `allowed`, redeploy reason | KEEP | `ui/orbit/model.js` | adapt S / fresh M | `tabs` = Home, Hangar, Market, Manifest, Contracts, Fleet, Descent: matches rundown section 13. Window maths `:7` |
| `command-menu.js` (55) | Older menu renderer (`?oldmenu`) | REWRITE (drop) | removed | adapt M / fresh S | Superseded by `orbital-command.html`; full of "not connected in this build" notes |
| `orbital-command.html` (75 lines, 324 KB) | The 7-menu Orbital Command UI, inline CSS/JS/base64 images, mock fixture data (ships, contracts, members, listings) | MOVE the pages, REWRITE the fixture | `ui/orbit/` (split into pages + `fixtures/` for tests only) | adapt L / fresh L | Pages and the `AAUI`/`AAPages` pattern are reusable; the fixture (`AA_FIXTURE`) is invented content and base64 art inlined into the page |
| `aa-garage-editor.js` (339) | Hangar "inside view": hull outline grid, part placement, lenses, crew policy, walk aboard | KEEP (editor) / REWRITE (walking 193-280) | `ui/orbit/hangar-inside.js` | adapt M / fresh L | Uses shared components framework (same rules as server). Walking, positions and leases are run in the browser (`crew.me`, `crew.leases`, step every 115 ms, `:252`): only `crewTake/Leave` reach the server. R-A |
| `map-drop-view.js` (99) + `shared/map-drop.js` (27) | R14 flat equirectangular map, procedural terrain, 100x to 1x descent camera | REWRITE | none | adapt L / fresh M | Contradicts design (globe, window, gateway). Text on screen: "ONE CLICK · NO ORBITAL ALIGNMENT". Map 2048x1024, `START_ZOOM=100`, procedural colours |
| `persistent-ui.js` (115) + `persistent.html` | R14/R15 integrated sortie page: loadout grid, flat-map drop, battle overlay | REWRITE | none | adapt L / fresh M | Polls `/api/state` every 400 ms, local `Mission` sim for the draft, `seed 33`; separate product line |
| `persistent-orbit-controls.js` (27), `shared/orbit-navigation.js` (26) | "Advance orbit +10 s", "Align", "Enter drop corridor" using client-run `Mission` | REWRITE | none | adapt M / fresh S | Client advancing the orbit; window 0.26 rad hard-coded |
| `battle-view.js` (22) | R15 top-down battle adapter | REWRITE | none | adapt M / fresh S | Fixed scale 1050, team 0 = friendly, own picking |
| `orbital-ui.js` (48), `orbital-mission.js` (52) + html | R13 mission lab running a local `Mission` | REWRITE (retire) | none | adapt L / fresh S | Local-only prototype |
| `circular-lobby.js` (124, Node server module) + `circular-lobby.html` (15) | Closed-roster lobby with passwords, ready flow, seat parity | REWRITE | admission service (open roster) | adapt M / fresh M | Not client code, but it is in the client folder and defines seats. Contradicts 13i ("open roster, no closed Circular Drop lobby"). Hard-coded `rooksPerPilot:3` (`:17`), name 24 (`:29`), lockout 5 tries / 30 s (`:33`), prune 45 s (`:22`), team = seat parity (`:39`). Password hashing in the lobby process |
| `fleet-lab.js` (133) + `fleet-lab.html` | Block builder and salvage lab (client) | MOVE | `tools/fleet-lab/` | adapt S / fresh L | Keep as a dev tool; it uses shared `modules/` |
| `fleet-lab-owner.js` (120, Node) | Live salvage sessions hooked into the worker's weather/sim | REWRITE | its own service | adapt M / fresh M | Needs `hooks()` into the sim worker (`Start the two-worker game...`): a feature living inside the worker's shard (rule 8) |
| `settings-ui.js` (41) | Groups sim tunables by name-prefix regex; validates preset JSON | MOVE | `ui/settings-panel.js` | adapt S / fresh S | Category by regex on key names is fragile; limits come from the sim table |
| `geographic-weather.js` (98) | Node-side weather for the combat owner process | not client | (server review) | | Listed in the folder, uses `require` |
| `sim.js` (1,896) | Full simulator, loaded by the browser | REWRITE out of the client | server only | n/a | Client needs `drPredict` and snapshot decoding only; extract those into `net/snapshot-store.js` |
| `aa-combat.css`, `command-menu.css` (4 lines each) | Minified CSS | not reviewed in depth | | | |
| `perf.html`, `perf-history.html`, `components.html`, `offline-preview.html` | Dev dashboards and previews | not reviewed in depth | `tools/` | | Move out of the game folder |

**KEEP / MOVE / REWRITE by lines (client files in scope, tests excluded):** see section 5.

---

## 2. Hard-coded numbers (R-C, rule 14)

Format: file:line | value | what it is | proposed setting (default from the current value).

### 2.1 View, zoom, camera (design: wider than StarCraft; Shift+scroll planes; per-ship-type max zoom-out)
| Where | Value | Proposed setting |
|---|---|---|
| combat.html:537 | zoom 0.35 .. 6 | `view.zoom.min`, `view.zoom.max` per plane and per ship type (library field `maxZoomOut`) |
| combat.html:538 | wheel 0.0015, ctrl-wheel 0.01 | `input.wheelZoomRate`, `input.pinchZoomRate` |
| combat.html:551 | key `0` resets zoom | `input.keys.resetZoom` |
| combat.html:1498 | `base = min(W,H)/(R*2.15)`; the view is tied to `arenaRadius` | `view.fitMargin`; view bounds must come from the mission area, not the arena |
| combat.html:1515 | Fit never zooms out beyond `0.8 x` whole-arena | `view.fit.minZoomFactor` |
| combat.html:797-808 | `CAM_TUN`: fitMaxZoom 3, fitPadding 140, snapZoom 3.5, bubbleSize 120, bubbleZoom 3, bubbleGrow 6, camSmooth 6, enemyConePx 160, shipMinPx 13, shipMaxBoost 2.5 | Already named, but defaults live in code and in browser storage: serve from settings (`view.*`) |
| combat.html:893 | pick radius 40 px | `input.pickRadiusPx` |
| combat.html:942, :1776 | hotkeys 1-9 | `input.hotkeyCount` |
| combat.html:1716, :1772 | "crowd" if more than 60 units | `view.crowdThreshold` |
| combat.html:1534, :1531, :1529 | flash life 0.12/0.6/0.35 s, float text 1.4 s, order mark 0.6 s | `fx.flashLife.*`, `fx.floatLife`, `fx.orderMarkLife` |
| combat.html:995 | max 360 flashes | `fx.maxFlashes` |
| combat.html:2282, :2289 | smoothing `exp(-dt*8)`, snap distance 200 | `net.interp.smoothing`, `net.interp.snapDistance` |
| combat.html:1346 | max snapshot gap 0.10 s | `net.interp.maxSpan` |
| combat.html:2121, :2149 | turn-to line 70, aim line 140 | `view.guide.*` |
| combat.html:979 | audio distance falloff `1.15 - d` | `audio.falloff` |
| combat.html:1826 and ship-gpu.js:118 | draw-scale 1.3 (bomber, heavy, torpedo), 0.8 (interceptor) | ship library field `drawScale` |
| combat.html:1394-1408 | HULLS outlines | hull library |
| combat.html:2161 | `SHIP_INFO` names, roles, blurbs | ship library |
| combat.html:1390-1391, ship-gpu.js:113 | team colours (2 teams only) | `view.palette.teams[]`, side count from server |

### 2.2 Roster and seats (rules 13, 14)
| Where | Value | Proposed setting |
|---|---|---|
| combat.html:1151 | `team = seat & 1`, fixed 2 teams by seat parity | server sends side id; `roster.sides` |
| combat.html:522 | `MYCTL`, seat as player id | server-assigned player id |
| circular-lobby.js:17, :29, :33, :22, :39 | rooksPerPilot 3; name 24 chars; 5 tries / 30 s; prune 45 s; seat parity | `admission.*` (loadout, name length, lockout, idle prune) |
| combat.html:1180 | `players:...||1` etc. | n/a |

### 2.3 Orbital window, descent, planet (design: 20 min open, 20 min closed, settings)
| Where | Value | Proposed setting |
|---|---|---|
| combat.html:1266 | `%2400`, `<1200` | server sends `window {open, remainingSec, nextOpenSec, durationSec}` in the snapshot; client never derives it |
| aa-planet.js:24 | `WINDOW=1200`, `CYCLE=2400` | same as above (`world.window.openSec`, `closedSec`) |
| aa-orbital-bridge.js:12 | `%2400`, `<1200` | same |
| aa-combat-model.js:3, deployment-hud.js:23, command-menu-model.js:7 | same literals | same |
| aa-planet.js:25-28 | landing range 40 deg, gateway lat 8, tilt 22, stages `[20,15,10,5,0,-5]` | `descent.landingRangeDeg`, gateway list from the gateway service, `view.globe.tiltDeg`, `descent.etaStageMinutes` |
| aa-planet.js:41-43 | target lon/lat derived from `hash(cycle)`, lat spread 13 | landing target = chosen contract/COP position from the server |
| aa-planet.js:53, :71, :193, :209 | texture 512x256, repaint 250 ms, lens 200 ms, frame gap 40/70 ms | `view.globe.*` |
| aa-planet.js:87 | local worker, warmup 120, seed `amann` | remove local sim |
| aa-planet.js:144 | 7 descent rings | `view.globe.descentRings` |
| aa-planet.js:22 | gas names/colours | weather data (4 radiation types as data) |
| combat.html:1264 | dock range 85 | server field `dockRadius` (exists: `circular/sortie.js:6`) |
| combat.html:1745 | bay door geometry 2.2 / 1.8 / lerp 0.18 | ship library hangar data; `fx.bayDoorLerp` |
| orbit-navigation.js:7-8 | 0.26 rad window, 0.15 align, batch 300, energy 8 | server only; retire |
| map-drop.js:4 | 2048x1024, MAX_LAT 1.4, zoom 100 | retire (flat map) |
| aa-orbital-bridge.js:9 | `PRICE {recharge:5, repair:5}` | server-sent price list |
| aa-orbital-bridge.js:18, :45-51 | `rad:'I'`, `rank:'Pilot'`, `crew:1`, `rep:0`, `weather:'Not connected'` | real fields from services; show "unavailable" not a default |

### 2.4 Weather and graphics (rule 16, performance)
| Where | Value | Proposed setting |
|---|---|---|
| combat.html:578 | `WX_PER_TICK = 3` | server sends weather tick rate |
| combat.html:560, :562 | dim 0.55, pixel 4, every 2, spacing 14 | `view.weather.dim`, `.pixel`, `.everyNFrames`, `.spacing` |
| combat.html:1427, :371 | veil max 0.4, default slider 39 | `view.weather.veil.max`, `.default` |
| settings-ui.js:27 | gasStrength 0..0.4 duplicated | derive from the same setting |
| shared/wx/render.js:19 | RGB per gas | weather data pack |
| combat.html:2657 | tick budget 33.333 ms fallback | `diag.tickBudgetMs` from server |
| combat.html:611 | slow frame = over 1000/30+1 ms | `diag.slowFrameMs` |
| combat.html:599 | 500 ms perf sample | `diag.sampleMs` |

### 2.5 Other
| Where | Value | Proposed setting |
|---|---|---|
| persistent-ui.js:93, :105-112, :114 | 33 ms frame gate, 300 ms steer, 400 ms poll | retire with the file |
| battle-view.js:6-7 | scale 1050, pick 24 px | retire |
| aa-combat-hud.js:49 | 1600x900 design canvas | `ui.hud.designSize` |
| aa-garage-editor.js:7, :252 | cell 30 px, walk step 115 ms | `ui.hangar.cellPx`; walking speed from the server |
| sfx.js:1-15, :55-66, :117-132 | storage keys `rw.*`, voice budgets, gun recipes by class name | audio data table by weapon id |
| projectile-gpu.js (clamp 5..96 px, muzzle 7+7t) | impact sizes | `fx.impact.*` |
| fleet-lab-owner.js:9-11 | MAX_SESSIONS 16, lease 30 s, fixed target | `labs.*` |

---

## 3. Rule conflicts that matter most (short list)

1. **R-A authority:** client sends `tune`, `restart`, `speed`, `pause`, `ai` (combat.html:657, :708, :780, :786, :502). Needs an admin role at the gateway, or removal from player screens.
2. **R-A visibility:** the client decides what enemies you see (torpedoes `:2053`, cones `:1714`, `hidden`), and `server.js` filtering is an optional radius per team. The design needs visibility services (sensors, planes, radar front, mission ring) before the client can be thin.
3. **R-A rule duplication:** window maths in six places (section 2.3); aa-planet invents the landing target locally; garage walking runs locally.
4. **R-B content:** hull outlines, class sizes, ship names, weapon sounds, hangar geometry all in code.
5. **R-C:** one-plane zoom limits and arena-tied camera; 2 fixed sides by seat parity.
6. **R-D:** five WebGL contexts plus a 2D canvas stacked (`#wxGpu`, veil, `#shipGpu`, `#fxGpu`, `#worldGpu`); `render()` rewrites `hud.innerHTML` every frame, constructs `URLSearchParams` twice per frame, and filters `sim.units` several times per frame; `world-gpu` CPU ear-clipping per frame. All fixable, but measure before the crowd target (thousands of players means thousands of visible ships in the worst case).

---

## 4. Built-claims to verify

| Claim | Verdict | Evidence (file:line) |
|---|---|---|
| **Descent/drop flow: globe** | PARTLY BUILT (display only, in the Orbital Command Descent page) | `aa-planet.js`: spinning globe, fixed gateway ring, dotted landing range, 7 descent rings, front-danger dots, window timer and stage track, gateway "lens" showing sharp rad map (`:121-185`). Caption still reads "RAD MAP PREVIEW (LOCAL SIM)" until server maps arrive (`orbital-command.html`, `aa-planet.js:70`). Clock and target are computed in the browser (`:30-44`) |
| **Globe focuses on a contract's COP, shows ETA** | NOT BUILT | No contract-to-globe link: bridge sends `contracts:[]` (`aa-orbital-bridge.js:49`); Descent page uses `s.contracts[0]` or "Free salvage"; no ETA of "time before stuck 20 minutes", only window remaining |
| **Click where to land** | NOT BUILT in the current flow; only in the old R14 line | The Descent page offers 3 preview buttons LZ-1..3 (`orbital-command.html`, Descent page) and a note "chosen landing sites are future systems". Flat-map click-to-drop exists only in `persistent-ui.js:74-80` (`mapClickToTarget`) with "NO ORBITAL ALIGNMENT" text |
| **Drop button greyed while window closed** | BUILT | Descent page: `eligible = orbit && ship extracted && windowOpen && ready`, button disabled when not eligible; server also refuses (`circular/sortie.js:188`) |
| **Landing ring** | PARTLY (globe landing range only) | Dotted range ring on the globe (`aa-planet.js:135-137`). There is no landing ring or descent-guide rings in the battle view |
| **Camera finds you descending through the crystal gateway** | NOT BUILT | `redeploy` just teleports the dropship onto a ring at `spawnDist` and sets phase `surface` (`circular/sortie.js:186-199`). No descent flight in the live world, no camera sequence, no gateway in `combat.html`. A separate descent flight exists only in `06-descent` / `orbital-mission.js` (local `Mission` sim) and the R14 map camera (`map-drop-view.js`) |
| **Interior view of your own ship at high zoom** | NOT BUILT in the battle view | `drawWorld` draws no interior; `privateData` (`:1370`) is merged only into `orbitalSnap` for the menu iframe (`:1357`). The data path is right (private per seat, `private-view.js`, `server.js:365`), and the Hangar "Inside view" shows the layout top-down (`aa-garage-editor.js`), but there is no zoom threshold or in-world interior. Max zoom is 6x (`:537`) |
| **Crew station clicks** | PARTLY BUILT (outside the world view) | (a) HUD "Crew" drawer with a Take button per station: `aa-combat-hud.js:29-31,45` sends `crewTake` (policy, skill levels shown). (b) Hangar "Walk aboard": click corridor tiles, `E` to use a station: `aa-garage-editor.js:247-275`, sends `crew.take`. Walking is client-only (R-A). No clicking stations on the ship in the battle view |
| **Weather interpolation** | BUILT (two mechanisms) | (1) Battle weather: `weatherTick()` spreads the tick across the snapshot gap (`weather-time.js`, used `combat.html:1543-1553`, checkbox default on `:393`, tested in `weather-smooth.test.js`). (2) Planet: rad-map shapes glide between maps (whole-number maths, `shared/wx/rad-map.js:13-17,127-131`), server sends maps one step ahead (`planet-weather.js`). Caveats: two weather models are shown (arena sky vs planet bands), design 13i says one planetary simulation; geo view goes stale after 4-6 s and falls back to the legacy client (`geo/view.js:setTime`) |
| **Plane switching (Shift+scroll, picker, dimmed planes)** | NOT BUILT | No planes anywhere in client or `sim.js`; the only Shift binding is Shift+M mute (`combat.html:934`). Wheel is plain zoom (`:538`) |
| **Zoom wider than StarCraft** | NOT VERIFIABLE / NOT BUILT | Zoom range is relative to the arena (radius 560 units, `sim.js:37`): zoomed out about 0.28 x the arena fit (`:1515` x `:537`). No design value to compare, no per-ship-type max zoom-out |
| **Sensors / radar / radar front** | NOT BUILT | No radar, sensor or uplink code in `combat.html`, `aa-*.js` or `sim.js`. Enemy visibility is "all enemies sent" (or the optional radius filter) |
| **Mission ring** | NOT BUILT | No code for a mission ring, ring arrow, tether or leash in any client file (searched all of `prototypes`) |
| **Orbit menus: Home** | UI BUILT, data stub | Page exists; live bridge sends `news:[]`; "Circular Drop" mode card |
| **Hangar** | BUILT (best of the seven) | Ship directory, inside view editor, tiles, repair/recharge (`garageService`), hull library sandbox (`orbital-command.html`, `aa-garage-editor.js`) |
| **Market** | BUILT for parts | `market.list/cancel/buy` mapped to `listPart/unlistPart/buyPart` (`aa-orbital-bridge.js:63-65`); money units are "credits" (design unit: Amann) |
| **Manifest** | BUILT for crystals | Hold unload and sell (`cargo.move`, `cargo.sell`) only |
| **Contracts** | UI only, no live data | `contracts:[]`; the standalone page shows 27 invented contracts; no post/accept/approve commands in `SUPPORTED` |
| **Fleet** | UI only | `fleet` stub with `memberLimit:1`; `members:[]`; no hire/recruit commands |
| **Descent** | PARTLY | Readiness checklist, window, `redeploy` (`descent.launch`) work; globe slot present; no destination, COP or landing click |
| Orbit menu order and names | BUILT and frozen | `command-menu-model.js:3` |

---

## 5. Summary

### Share by lines (client files in scope; tests and dev dashboards excluded; counts are file lines, so the long-line files `aa-*.js` and `orbital-command.html` count for less than their weight)

| Verdict | Lines | Files / blocks |
|---|---|---|
| KEEP | about 1,080 | ship-gpu (138), projectile-gpu (144), world-gpu (103), sfx (288), aa-combat-hud (52), aa-combat-model (13), private-view (29), command-menu-model (37), weather-time (15), shared/wx render/gpu/geo-view/globe/rad-map (about 690), aa-garage-editor editor part (about 270), aa-orbital-bridge command mapping (about 50), error box (19). Shared weather files counted once at the lower bound. |
| MOVE | about 2,400 | combat.html MOVE blocks (about 1,900: CSS, camera, input, frame/FX, network, render, drawWorld, diagnostics, menus), aa-planet drawing (about 120), settings-ui (41), fleet-lab (133), orbital-command pages (UI part, 75 long lines) |
| REWRITE | about 1,800 | combat.html REWRITE blocks (about 850, of which about 650 are dead modes to delete), map-drop-view (99), map-drop (27), persistent-ui (115), persistent-orbit-controls (27), orbit-navigation (26), battle-view (22), deployment-hud (41), command-menu (55), orbital-ui (48), orbital-mission (52), circular-lobby (139), fleet-lab-owner (120), aa-planet clock/local sim (about 100), aa-orbital-bridge build (about 43), garage walking (about 70), and `sim.js` removal from the client (1,896, not counted: it moves to the server only) |

Plain version: roughly 20 percent of the client code is good as is, about 45 percent is good but needs lifting into modules and de-hard-coding, and about 35 percent breaks a rule or belongs to modes and prototype lines that the design replaced (of which about 750 lines are simply deletable: beat, fleet battle, carrier, tutorial, title, garage, R13/R14/R15 pages, old menu, old HUD).

### Recommendation: adapt, not fresh

- **Adapt (keep and refactor):** the three GPU renderers, weather pipeline and globe, SFX engine, camera modes, event-to-FX mapping, `aa-combat-hud`, `private-view`, Orbital Command pages (Hangar, Market, Manifest), the shared components/garage framework. These are the expensive parts and they respect "client draws, server decides". Estimated adapt effort: M overall.
- **Write fresh (new modules the design needs and the client does not have):** plane/view module (Shift+scroll, picker, dimmed planes, per-plane zoom from data), mission-ring layer, sensor/radar-front layer (drawing only; contacts come from the visibility service), contract-to-globe focus and landing-point click, live descent camera through the gateway, battle-view interior (zoom threshold, crew station click, damage), plain `snapshot-store` replacing `Sim` in the browser, client data-library loader. Estimated effort: L, and most of it is blocked on server services (visibility/sensors, contracts, window/gateway, planes in plane rules data) that do not exist yet.
- **Delete:** beat, fleet battle, carrier build, tutorial, title and garage screens, R13/R14/R15 lines (`persistent*`, `map-drop*`, `orbital-mission*`, `orbital-ui`, `battle-view`, `orbit-navigation`), old HUD and old menu, and the in-browser `sim.js`.
- **Order of work for the client** (smallest first): (1) remove authority leaks (`tune/restart/speed/pause/ai`), (2) replace the six window calculations with one server field, (3) cut combat.html into the modules in section 1.1 and delete dead modes, (4) feed hulls/class sizes/ship info/zoom ranges from the library, (5) switch the snapshot store off `Sim`, (6) then build planes, mission ring, sensors, interior, descent camera against the new services.

### Items for the owner (not fixed in this review)
- Decide whether `?classic`, `?oldhud`, `?oldmenu` stay; they keep four UI generations alive.
- The Descent page text says "Circular Drop uses the existing fixed insertion rules. Normal orbital entry and chosen landing sites are future systems": the 13i flow (contract focus, ETA, click landing, camera through gateway) is not started in the client or in the sortie code.
- Money unit shown is "credits" / "CR"; the rundown unit is the Amann.
- Server tick in the client's sim is 30 Hz (`sim.js:36`), while the design says 75 ms; the client reads `sim.T.tickRate` everywhere (about 20 places), so it follows whatever the server sends. No client change needed, but the numbers on screen will differ.
