> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Amann Assault: whole-project zoom-out review, 2026-12-09

Stage-5-style zoom-out review (one Sonnet reviewer) over all docs in `docs/` plus `docs/notes/CLAUDE_MEMORY_NOTES_2026-12-09.md`. No code read. `MASSDRIFT_ALIGNMENT_DESIGN` and `PENDING_WORK` were covered by `EGM_WEEK_REVIEW_2026-12-09.md` instead.

## 1. Areas: goal and state
- **Server (Mini MMO):** goal is MassDrift-style shards by player, growing workers, a conductor that only ticks, and a ledger for value. Build 66 is not yet run by the owner. The conductor still has about nine jobs. There is no hand-off design yet. Restore needs exactly 2 workers.
- **Ships and garage:** goal is data-driven components, a grid with neighbour effects, and a garage economy. Builds 40-47 put speed, fire rate and armour into battle. Heat, power, manoeuvre abilities and condition rules are data only. Repair, recharge and the market are built; the live market test is unconfirmed.
- **Crew and interiors:** goal is walking the ship, holding stations, boarding and repair. Walking and stations work only while docked. Stations in battle are designed (builds 50-55). Boarding, droids, the scanner and sightlines are design only.
- **Weather:** goal is emergent planetary bands, a shared radiation map, and crystal rain. Band Lab, a server weather thread and the front-danger rule are built (builds 27-38). Durable mode still rejects weather, so ships are unaffected.
- **Fleet doctrine:** goal is tiers, roles, boarding, radiation moves and crystal cores. It is a v0 draft with two data packs and placeholder numbers.
- **Polish:** failing tests were fixed in build 46. Still open: the live market sale, crash-to-crystal with real fire, and weather rain.
- **Other:** the 11-22 handoff holds decisions 26-31 (fractal fleets, contracts, REP, hiring), the network plan, and the single-player and Android clients.

## 2. Parked or forgotten (no current plan picks these up)
- Fractal fleets, contracts, hiring market, REP and turn mode (decisions 21, 26-30).
- Escort contracts, insurance, after-action reports and ratings, and "call in supplies".
- Deterministic input log and replay (gate G5); the anti-cheat log.
- Open roster, mid-world admission, bots; the 8-seat and 128-cap numbers.
- Miners and miner docks, surface repair from crystals, the station shop, the price rule.
- Crew count and death, crew with their own fleet, battle-scale weather (asked three times).
- Colour on ships and crystal cores (radiation on ships depends on them).
- Ability and heat simulation, droids, the interior sim, conveyors and pipes, atmosphere ratings.
- Server-side hiding of hidden things, the WebGL weather path, a low-graphics toggle, weather interpolation, tablet testing.
- Live NATS runs on builds 4-66; the deferred crash tests.
- The skills rule: `crewStep` still gives time-based XP.

## 3. Contradictions and rule breaks
1. **Two workers and a fixed roster are assumed** in NEXT_PHASE (C1, R11, `pilot%2`, seats 0-7, dormant slots), INTERIOR section 8, and the restore limit. All break the modular rule.
2. **Old recovery model:** RECORDER_LEDGER has 1 restore point per second, or a 200-tick ring. The current decision is a slice every tick, keeping 8 per worker. INTERIOR section 4 and CREW ("outside the per-tick checkpoint") need re-deciding.
3. **Conductor-side work:** RECORDER_LEDGER has the conductor building inputs and sending records and value; NEXT_PHASE 7.3 / build 13 put the garage "service-owed" marker in the conductor; FLEET_DOCTRINE 5.6 puts capture in the journal. All need moving under "one job" and "value goes to the ledger".
4. **Shard sizing:** the session summary says 72 by default, but the owner now wants small shards. "Shard by player, never location" also conflicts with gravity placement (section 15).
5. **Order conflict:** the session summary puts the ledger before shards, while the handoff and the week review put hand-off first.
6. **Three weather models:**
   - Storm Lab, the planet model and Band Lab each have their own plan.
   - WEATHER_IN_THE_MMO has every worker step the sky from the seed. PLANETARY section 20 has one server thread publish maps, and PLANETARY section 14 duplicates the step per worker.
   - Crystals come from scripted storms in one plan and from emergent gas-to-crystal in another. The scripted one is not emergent.
7. **Weather effects:** the handoff says weather effects are off, but front danger, station radiation and sensor rules assume they are on.
8. **Data freeze:** POLISH section 6 freezes unused data, yet builds 39-47 added more.
9. **Hard-coded numbers that are not yet settings:** fit refresh 1 in 16, at most 4 automation runs per tick, the 0.5-1.6 clamps, 8 seats, the 128 cap, and the ack timeouts.
10. **Superseded docs not marked:** the 11-22 HANDOFF and NEXT_PHASE describe the old conductor.

## 4. Project-wide roadmap
1. **Owner runs build 66** (both launchers): everything assumes the clock tick works at 16 pilots.
2. **Freeze the stopgap value code and mark superseded docs** (NEXT_PHASE, RECORDER_LEDGER, INTERIOR sections 4 and 8): this stops two models living side by side.
3. **Hand-off design on paper:** a versioned, pull-based map over small cells; the recovery stream; no 2-worker limit; check whether the swapped slices can act as a free standby. Everything later depends on this.
4. **Hand-off network simulation, with no game files touched:** proves or kills the design cheaply.
5. **Conductor diet, with the coordinator split** into a map keeper plus placement, health and spawn services, so it does not become the next conductor.
6. **Shards and hand-off in the game, with one fresh data folder:** a single save-fingerprint break.
7. **Validators (M2):** command checking scales with the number of players.
8. **Ledger (M5):** move garage markers, mining, capture and crystal rain into it, and run the crash tests with the owner.
9. **Takeover and spares (M4), visibility (M7), then M6 sign-off** and removal of the old paths.
10. **Weather:** pick the Band model as one bus service that durable mode accepts, after step 6. Rain and ship effects go through the ledger.
11. **Re-measure the tick budget,** then wire stations in battle and docked walking, and run the polish live checks (market sale, crash-to-crystal).
12. **One doctrine slice** (colour cores, or boarding phase 1). Contracts, REP and fractal fleets wait until the server is proven.

## 5. Three biggest risks
1. **Unproven base:** build 66 is not run, the 16-pilot fix is a guess, and the design runs ahead of a hand-off that does not exist.
2. **Coordinator or ledger becomes the next overloaded component,** while stopgap code survives in two or three paths.
3. **Feature sprawl on a moving server:** crew, weather and doctrine designs assume dropped models, weather has three competing models, and the MMO's identity (fractal fleets, contracts) is on no roadmap.

## 6. Owner notes on this review (2026-12-09)
- **Dated docs are expected.** Designs emerged over time; older docs are history, not errors. Mark superseded ones rather than rewrite them.
- **The game is fun.** It has been played with several players and is worth continuing to build.
- **The drift was not the owner's.** From the start the owner asked to copy MassDrift's design; the sideways designs cost weeks of tokens. The MassDrift design is the reference; any difference from it must be stated and justified.
- **No component may become the next bottleneck** (conductor, coordinator, ledger or anything else). Design for thousands of players:
  - every service reports its load (time per tick, queue depth, messages per second) to the Services table, and the load is watched continuously;
  - for each service, write down what grows with player count and where it would hit a limit, and design around that before it hits (split it, shard it, or run more copies);
  - no service holds a job that grows with players unless it can run as many copies as needed.

## 7. Comprehension test (2026-12-09)
A fresh Sonnet reader given only the handoff and this review found 3 blockers (two conflicting work orders; build and launcher location unclear; no hand-off design brief or pass criteria), 7 major gaps (undefined jargon and milestones, open questions only in other docs, unclear conductor job list, shard size, which step removes each limit) and 4 nits. All were fixed in `HANDOFF_2026-12-09.md`: one authoritative order (this review's roadmap), a glossary and milestone list, the build location in git, the first hand-off task and pass criteria, a summary of open questions, and the limit-to-step table. Section 3 item 7 (the weather-effects claim) refers to the old 11-22 handoff, not the new one.
