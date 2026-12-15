> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Polish audit: what works, what is only tested, what is missing

Request (owner, 2026-11-30): stop adding features; build and polish what exists. Check the marketplace; ships destroyed on the surface crash and turn into crystals; weather working with one combination raining crystals; the garage grid with drag and drop, rotate and views that show how proximity affects parts; and anything started but not finished.

How to read the status column: **Verified live** means I ran it against the real game stack with a broker. **Tested** means an automated test covers it but I did not run it live. **Not verified** means I have no evidence either way. **Missing** means it does not exist.

## 1. Marketplace

| Piece | Status | Evidence |
|---|---|---|
| List a part for a price (`listPartPriced`), cancel (`unlistPart`) | Tested | `circular/install.test.js`: any whole price of at least 1, price clears on unlist or buy |
| Buy (`buyPart`) at the listed price, buyer pays seller, one receipt | Tested | same file, plus a real-coordinator test of the effect passing the transaction rules |
| Durable (fsynced) economic path, rate-limited 3 per second | Tested | `intake.js` ECONOMIC set, intake tests |
| Market page shows name, rarity, stats and price; list, buy and cancel buttons reach the game | Built; not verified live | `aa-orbital-bridge.js` supports `market.list`, `market.buy`, `market.cancel` |
| A real sale between two browsers | **Not verified** | Blocker: a new world has no parts in orbit; parts come from recovered crystals, which is slow to script |
| Rule "cannot descend while you have parts for sale" (owner, earlier) | Not verified | Needs a check |

Needed to close it: a test-only fixture that starts a world with a part in each pilot's orbit storage (a test setting, not a game feature), then a live two-pilot script: list at a price, buy from the other pilot, check credits and ownership, restart the game and check nothing doubled.

## 2. Ships destroyed on the surface crash and become crystals

| Piece | Status | Evidence |
|---|---|---|
| Fatal damage leads to crystallizing then crystallized (1.2 s), a wreck crystal appears at the spot | Tested | `sortie.test.js` (`dropDestruct`), `deployment.test.js`; `round.js` writes a loss effect and `mining.js` lists the wreck as a minable site |
| Ships left outside at ascent crystallize | Tested | `deployment.test.js`, `deployment-live.test.js` |
| A real shot-down ship in a live game | **Not verified** | Only the test command `dropDestruct` has been used, not real fire |
| Ship out of energy drifts, then crashes and crystallizes (owner rule) | Not verified | Needs a check against the simulation's stall and energy rules |
| What happens to a destroyed ship's parts and cargo (loss receipt, or into the wreck) | Not verified | Needs a decision and a test |
| Another player mines the wreck | Not verified | |

## 3. Weather and crystal rain

| Piece | Status | Evidence |
|---|---|---|
| Radiation zones (four colours) drifting and colliding, with a viewer | Built as a prototype only | `08-weather` and `shared/wx`: zones move and meet, **no effect on ships** |
| Weather in the durable MMO | **Missing** | The coordinator and the worker refuse any weather setting (`UNSUPPORTED_WEATHER`); the world view says `weather:{uniform:true}`; the launcher sets no weather |
| Weather in the older combat server | Exists, not part of the MMO | `play-shard-conductor.js` runs weather outside the tick barriers (not replayable) |
| Crystal rain | **Missing** | There is no rain, and no crystal spawning from weather, anywhere |

This is not a polish item; it is the largest unfinished piece. Two reasons it was blocked: the MMO must be deterministic (a recorded fight must replay), and the prototype's sky is a stateful simulation fed by timing. Proposed route, in order:
1. Make the weather a **pure function** of (seed, tick, x, y), so any worker and any replay computes the same value with no shared state. Start from the prototype's zones, simplified.
2. Add it to the MMO world settings and replace the "uniform" stub; first effect only the existing wheel drain, so the change is small.
3. **Crystal rain:** in cells where the chosen colour combination occurs, crystals appear at deterministic positions per time window. Crystals are value, so each rain event is a durable effect, keyed by (round, time window, cell) so a restart cannot create them twice, with a cap per window.
4. Interpolation pass (owner asked earlier) so the zones move smoothly between samples.

Owner decision needed: **which combination rains crystals** (for example the neutral zone where opposite colours meet, or one named pair), and whether rained crystals are ordinary minable crystals.

## 4. Garage grid

| Piece | Status | Evidence |
|---|---|---|
| Big inside view, hull outline, square grid, totals | Built; browser-checked | Earlier builds |
| **Drag and drop** from the parts list onto the hull, with a live ghost | Built this build; browser-checked on the sandbox and on the inside view (the drop sent `installPart` with cell and rotation) | `tools`-style browser scripts; unit test `garage-editor.test.js` |
| **Rotate** while dragging (R key) and by button | Built; checked | |
| **Move** an installed part by dragging; drop off the hull to remove | Built; sandbox move checked; real-ship move not verified live | A real ship moves by remove then place, retried for up to 3 s because the removal only shows after the next game tick |
| Ghost shows the change to the totals and the neighbour effects before you drop | Built; checked | |
| **Views:** Parts, Heat, Energy, Armour, Supply, Links | Built; checked | Heat red/cyan, Energy green/amber, Armour blue with a gold edge for soak, Supply fed or unfed, Links arrows from cause to target with the percentage |
| Hover a part: what affects it and what it affects | Built; checked | |
| Views for crew coverage, repair and charge reach, scanner depth | Missing | Those parts do not have proximity rules yet |
| Touch screens | Not tested | Uses pointer events, so it should work |
| Very large grids (cruiser and up) | Not verified | SVG; a titan would need canvas drawing |

## 5. Everything else started and not finished

- **Open from the earlier list:** pricing rule; mid-world admission; miner price and docks per dropship; repair with crystals on the surface; miners, open roster, bots, ship weather; weather interpolation; station shop that creates parts; per-Rook install and hull choice; the owner's 30-minute run with the Performance History export.
- **Test suite:** 4 tests fail on the unchanged earlier build as well: the three server spectator tests, and `perf-overlay` (`gpuOnlyWorld` is not defined in the page the test extracts). Two more (`diagnostics-live`, `geographic-weather-live`) need a running broker and fail without one. These should be fixed or retired.
- **Live runs never done:** a real two-pilot market sale; a live install of an owned part into a Rook; a restart in the middle of a repair.

## 6. Data added that the simulation does not use yet

These were added as catalogue data and design, and the combat simulation does not read them. They should be frozen until the items above are finished:
- Weapon roles, shields, field projection, scanner depth (stats in the garage totals only).
- Manoeuvre modules (bank, air brake, loop, strafe, flare, barrel roll, dodge) and heat parts (pipe, pump, exterior radiator, tank, vent): the garage totals and neighbour rules use them; no ability runs in combat.
- Condition rules, auto-rebooter, droid bay, `minSize`: data only (`minSize` is enforced when placing parts in a layout).
- Huge and Titan size tiers and their two hulls.
What does drive the game today: charging and repair capacity from installed parts, hangar and door rules, the priced market, and private interiors.

## 7. Suggested order (no new features)

1. **Fixture and live market test** (sections 1): one day of work; proves the part of the game owners will notice first.
2. **Crash to crystal, live, with real fire** and a decision on cargo in a wreck (section 2).
3. **Fix or retire the failing tests** (section 5).
4. **Weather decision and the pure-function route** (section 3), once the owner names the rain combination.
5. **Owner's 30-minute run** of the latest build, to re-pin the performance baseline.
Acceptance for each: a script that can be re-run, and a line in the changelog saying whether it was run live or only tested.
