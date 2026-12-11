# Scenario walkthrough review (2026-12-11)

Requested by the owner in `WORK_ORDER_TARGET_ARCHITECTURE.md` 13m.5. Design review, read-only; nothing was run. Seven gameplay situations are traced backwards through every service, tick by tick, to find gaps, missing services and messages, ownership conflicts, ordering problems and broken rules. The findings of `EGM_SCALABILITY_REVIEW_2026-12-11.md` are not repeated; where a scenario leans on one, it is cited as SR #n and built on.

**Doc keys.** CR = `CORE_RULES.md`. WO = `WORK_ORDER_TARGET_ARCHITECTURE.md` (sections 10-13m override older text). GDR = `GAME_DESIGN_RUNDOWN.md`. HB = `HANDOFF_DESIGN_BRIEF.md`. MD = `MASSDRIFT_REFERENCE_ARCHITECTURE.md`. SM = `MASSDRIFT_SERVICE_MAP_2026-12-10.md`. SR = `EGM_SCALABILITY_REVIEW_2026-12-11.md`. BO = `BUILD_ORDER_2026-12-11.md`. SIB = `STATIONS_IN_BATTLE_DESIGN_2026-12-07.md`. WX = `WEATHER_IN_THE_MMO_PLAN_2026-12-03.md`.

**Model used in every trace** (from WO 13m, HB, MD):
- Players are hashed into small **slots**; a slot holds the player's ships and everything they fired; slots are grouped into shards placed on workers (WO 13m.1). "Slot S on worker W" below means W currently simulates S.
- A tick N is: conductor publishes `tick N, mapVersion V` → each worker applies (claims and inputs from tick N-1 slices), calculates, publishes its slice and its recovery message, acks → conductor waits for every ack (WO 13m.3).
- Level inputs go to the `inputs` key-value store; one-off ship commands to `inputs_oneoff`; non-ship commands to their owning service (HB 4.2, WO 2).
- **[gap]** marks something no doc defines. **[conflict]** marks two docs or two owners disagreeing. **[rule]** marks a core-rule problem.

---

## Scenario 1. Paid Defend contract, posted mid-battle, taken by a stranger in orbit (first full loop)

Setup: poster **P** is in battle; P's dropship **D** (the Defend target) is in slot Sp on worker W1. Taker **T** is in orbit with no ships in the world. First-loop defaults from WO 13j / GDR 3: Defend, full escrow at posting, one taker, accept within 10 min, hold for 5 min, approval within 2 min, auto-payout, full refund on failure.

### 1a. Trace

| # | Step | Service (owner of the state) | Saved where |
| :--- | :--- | :--- | :--- |
| 1 | P opens the Contracts menu in battle. The board must already be on P's screen | **[gap]** No service serves the board or any menu read model to a client. Gateways only build frames from slices and visibility maps (WO 1); CR 6 defines state flowing back only from workers | - |
| 2 | P fills the form: goal Defend, target D, COP circle, hostiles list, 5,000 Amann, accept-by, hold-for | Client | - |
| 3 | Client → network gateway GW-a → `raw_inputs` | Gateway; stream (MD 2.10) | `raw_inputs` (JetStream) |
| 4 | Validator: shape, P owns D, P is who the session says, posting limits | Validator (stateless). **[gap]** "P owns D" needs a ship-ownership registry; "who the session says" needs an identity/auth service. MD 9 lists login and accounts as not stated; no doc fills it. Funds cannot be checked by a stateless validator | Rejects → anti-cheat stream |
| 5 | Valid post → contracts service as a one-off (WO 2) | Contracts service. **[gap]** copy count and split key (SR C names it; no decision) | - |
| 6 | Contracts asks money to hold the payment: `escrow.hold(P → escrow:C, 5000)` | Money service, P's account partition | Hot log. **[gap]** event id: WO 5 says (tick, source, sequence) but contracts and money run off the tick; no id rule for off-tick services |
| 7 | Money checks P's settled balance (not inside the 1 s hold), writes the hold; JetStream ack = saved (CR 15) | Money service | Hot log → archiver after X. **[gap]** money's current balances after hot-log retention X: no snapshot store is named, so a restarted money copy cannot rebuild balances older than X from the hot log alone |
| 8 | **[gap]** If escrow lives in a different money partition than P (split by account, WO 5; SM), the hold is two writes in two partitions with no atomic rule | Money service | Hot log |
| 9 | Contracts marks C "open" | Contracts service. **[gap]** where the contract record lives (GDR 3 says each step goes on the hot log; no current-state store named) | Hot log (events); state store unnamed |
| 10 | Board update to every player, in battle and in orbit, nearby first (WO 13e) | **[gap]** fan-out path to clients (see step 1); "nearby" for orbit players open (GDR 16.55) | - |
| 11 | COP ring shown to P (and later T) only | **[gap]** WO 11 hides the *mission* ring from non-assignees; nothing says the same for a COP, and visibility has no input listing contract participants | - |
| 12 | T, in orbit, sees C and clicks Accept → GW-b → `raw_inputs` → validator → contracts (one-off) | Contracts service. T has no ships in a slot; T is connected to a network gateway only for menus | `raw_inputs` |
| 13 | Two takers accept in the same instant | **[gap]** GDR 16.55 open. A single writer per contract (partition by contract id, compare-and-set on the record) settles it; not stated | - |
| 14 | Contracts records "accepted by T" | Contracts | Hot log |
| 15 | Client globe focuses on the COP; shows the orbital window and ETA | **[gap]** GDR 15 lists an "orbital window" service; WO has none. BO 8 says "server-owned clock and target" with no owner. ETA formula open (GDR 16.22) | - |
| 16 | T clicks a landing point. "Landing sites must be physically reachable" (GDR 2) | **[gap]** no service checks reachability | - |
| 17 | T clicks Drop → GW-b → `raw_inputs` → validator → admission/hangar (WO 4) | Admission/hangar service | `raw_inputs` |
| 18 | Admission checks: window open (window service, missing); T has no other active sortie (GDR 2: "no second active sortie"); ship not already deployed (GDR 12: "a live ship cannot be deployed twice"); readiness: crew stations filled by crew or AI (crew service) | **[gap]** no **sortie service** owns sortie state; nothing writes the deployment as a value-safe event with a unique id, although GDR 12 lists double deployment under value safety | **[gap]** |
| 19 | Garage supplies T's dropship's frozen stats (WO 13k.1) | Garage service | **[gap]** where frozen launch stats are stored for a later takeover; HB 3.4 puts "launch stats" in the recovery section, so after launch only the worker holds them |
| 20 | Admission issues a ship id (HB 3.1), computes slot St = hash(T); map says St is on W2. Sends "add ship" to `inputs.oneoff.<St>` | Admission → worker | `inputs_oneoff` |
| 21 | **[conflict]** HB 4.2 lists launch as a worker one-off; WO 2 says one-offs go "to the service that owns them, never straight into a worker". This trace uses "validator → admission → worker one-off", which satisfies both, but neither doc says so | | |
| 22 | Tick N on W2: apply inserts the dropship at the gateway exit, stage Inbound; calculate moves it | Worker W2 | Recovery stream (8 slices) |
| 23 | Sortie stage changes (Inbound → Air combat → Main layer) must be "recorded exactly once" (GDR 2) | **[gap]** no owner. If the worker emits stage changes in its slice, some service must record them with ids like (ship, sortie, stage, seq) | **[gap]** |
| 24 | Target rings: server-owned target (BO 8) | **[gap]** no owner and no consequence for leaving the rings | - |
| 25 | Visibility computes who sees the descending dropship; gateways send frames. T sees itself; P and hostiles see it | Visibility, gateways | - |
| 26 | T flies to the COP: level inputs → `inputs` KV → W2 next tick | Validator, inputs store, W2 | `inputs` KV |
| 27 | "Hold for" starts — at acceptance or at T's arrival in the COP (GDR 16.55 open) | Contracts. Either way, contracts needs T's position history | - |
| 28 | Hostiles (marked players, test bots joining through gateways, GDR 14) attack D. Fight as in scenario 2 | Workers, damage service | Recovery stream |
| 29 | Contracts judges "D survived 5 min" / "enemies kept out of the ring" "from the recorded history after the fact" (WO 13g; GDR 3) | **[gap] — critical.** No service writes a history of kills, destruction, hull and positions that outlives the recovery stream's 8 slices (~0.6 s). SM says the recorder is replaced by the recovery stream. GDR glossary defines "recorded history" with no owner | **[gap]** |
| 30 | Hold timer ends (real time). Contracts must survive its own crash while timing | **[gap]** durable timers for contracts (accept-by, hold-for, approval) not designed | - |
| 31 | Contracts must not judge tick T_end until every slice up to T_end has been written to history | **[gap]** no "history complete up to tick" watermark (see scenario 3, finding on committed ticks) | - |
| 32 | Contracts writes "completed"; tells P (approve button) and T | **[gap]** no per-player notification channel | Hot log |
| 33 | P approves (one-off → contracts) or 2 min pass | Contracts | Hot log |
| 34 | `escrow.release(escrow:C → T, 5000)`, id (C, payout) | Money service, T's partition | Hot log; T's balance spendable after `value.holdMs` (1 s) |
| 35 | T's client shows the new balance | **[gap]** same as step 32 | - |
| 36 | Failure path: D destroyed during the hold → contracts "failed" → `escrow.release(escrow:C → P)` refund. Nobody accepts in 10 min → same | Contracts, money | Hot log |
| 37 | Archiver copies events older than X; anti-cheat reads the hot log (WO 5) | Archiver, anti-cheat | Permanent store |

### 1b. Gaps and missing pieces
1. **Recorded history does not exist.** The first loop's judge (step 29) has nothing to read. Kill attribution (who destroyed whom), "ship destroyed" events, hull over time (for the damage-based modifier) and position samples for ring presence are not written anywhere that lasts. This blocks BO step 8.
2. **No path for non-frame player data:** board, contract status, approval prompt, balance, window and ETA. CR 6 and WO 1 describe only frames from slices. Orbit players have no slot traffic at all, so they would receive nothing.
3. **No identity or ship-ownership registry** for the validator's ownership check (step 4) or for admission (step 18).
4. **No sortie service:** stage changes exactly once, one active sortie per player, no double deployment (steps 18, 23).
5. **No orbital-window service** in WO, though GDR 15 lists one and BO 8 needs a server-owned clock (step 15).
6. **Escrow spans two money partitions** with no atomic rule (step 8); money has no balance snapshot beyond hot-log retention (step 7).
7. **Off-tick event ids:** WO 5's (tick, source, sequence) does not fit contracts or money (step 6).
8. **COP visibility and COP participants** are not inputs to the visibility service (step 11).
9. **Hostile marking** has no message: GDR 16.55 open; it is also unclear whether a hostile mark changes anything outside the contract (targeting, friendly fire). See scenario 2.
10. **Durable timers** for accept-by, hold-for and approval (step 30).
11. **Leash/tether to the COP** (if a contract uses it) has no enforcing service; turning a ship back at an edge is movement, i.e. worker simulation (CR 10). See scenario 6.

### 1c. Rules at risk
- **CR 15** (value counts once saved with a unique id): the escrow hold is two writes in two partitions (gap 6); deployment is listed as value safety but has no hot-log event (gap 4).
- **CR 6 / CR 11:** any return path for non-worker state (gap 2) is new and must be labelled our gap-fill.
- **CR 8:** none of the missing owners may land on the conductor, coordinator or workers. The tempting shortcuts are: the worker counts hold time in the COP, or the conductor runs contract timers. Both are forbidden.

### 1d. Owner decisions needed
| # | Decision | Suggested answer |
| :--- | :--- | :--- |
| D1.1 | What is "recorded history" and who writes it? | A new **combat history service** (our gap-fill), partitioned by slot group: reads slices, writes to a JetStream stream only events (ship added, stage change, hit summary per target per second, ship destroyed with killer id, docked/undocked) plus position samples at `history.positionHz` (default 1). Retention `history.maxAgeMs` ≥ longest accept-by + hold-for + approval + margin (default 30 min), then the archiver copies it. Contracts, reputation and anti-cheat read it |
| D1.2 | How does non-frame state reach players? | Per-player subjects `player.<id>.>` on the same bus. Services publish; the gateway holding the player subscribes. Reads (board, balance, window) are request/reply to each service's read model. Writes still go through `raw_inputs` and validators (CR 6 unchanged for inputs). Our gap-fill |
| D1.3 | When does "hold for" start? | When T's first ship enters the COP. Fallback: if T has not arrived by accept time + `contract.arriveWithinMs`, the contract fails and refunds |
| D1.4 | Escrow model | An escrow account per contract held by the money service; each step is one hot-log event with id (contractId, step); release and refund are mutually exclusive steps on the same contract record |
| D1.5 | Is the COP ring hidden like the mission ring? | Yes: visible to the poster and takers only |
| D1.6 | Two simultaneous accepts | Contracts partitioned by contract id; the first compare-and-set on the contract record wins; the loser gets a "taken" reply |
| D1.7 | Owners for identity/roster, sortie and orbital window | Three new services (our gap-fill): **accounts and roster** (who owns which ship; sessions), **sortie** (stages exactly once, one active sortie, deployment events on the hot log), **orbital window** (window clock, ETA, Drop gating) |

---

## Scenario 2. Missile from slot A hits a Frigate in slot B; engine knocked out; a crew member dies; friendly fire on

Setup: player **A**'s fleet in slot SA on worker W1; player **B**'s Frigate **F** in slot SB on W2. A and B are enemies. Friendly fire (FF) is on (WO 13c, 13e). F has a crew member **X** (a player) at a Gunner station.

### 2a. Trace

| # | Tick | Step | Owner | Saved |
| :--- | :--- | :--- | :--- | :--- |
| 1 | any | A selects F and holds the missile key (hold-and-release lock, GDR 7) → GW → `raw_inputs` → validator | Validator | `raw_inputs` |
| 2 | every tick | The lock builds while F stays in the seeker's cone. WO 13k.5 moves the lock mini-game into a **missile lock service**. It must read A's launcher pose and F's position every tick from slices | Missile lock service. **[conflict]** WO 4/6 call off-worker services change-driven; this one is a per-tick slice reader per locking ship. No copy count or split key | **[gap]** lock state on a lock-service crash |
| 3 | on change | Lock service sends "launcher L locked on F, level k" to W1 | **[gap]** the path for service → worker change inputs is not defined anywhere (which store or subject, key, ordering, exactly-once, how the recovery section records it). HB 3.4 records only the last level input and the last one-off per ship | **[gap]** |
| 4 | N | A releases: one-off `release` → validator → `inputs.oneoff.SA` (HB 4.2) | W1 | `inputs_oneoff` |
| 5 | N apply/calc | W1 checks lock, cooldown, ammo/energy; spawns missile M, id (SA, shooterShip, seq) (HB 3.1 uses shardId; with slots it should be slotId) inside slot SA (WO 13m.1) | W1 | Recovery (M in SA's section) |
| 6 | N+1.. | W1 guides M at F using F's ghost from W2's previous slice (one tick old). Every worker sees M (MD 3, torpedoes). B's point defence on W2 fires at M; per MD the salvo owner W1 resolves PD hits on its own salvo next apply | W1, W2 | Slices |
| 7 | K | M reaches F. AoE: "each blast is one explosion event; each victim is hit once; shields and FF rules still apply" (GDR 7). W1 writes hit claims addressed to every victim's slot, claim id (tick, shooterShip, shotId, targetShip), with impact point and direction (WO 13k.3) | W1 | Slice K, recovery |
| 8 | K | FF on: A's own Corvette inside the radius also gets a claim (addressed to SA, applied by W1 at K+1). FF off: W1 must know who is friendly to whom | **[gap]** no source of friend/foe data for the worker: clan, mission, contract hostiles (scenario 1), IFF part (GDR 7), per-weapon FF (WO 13e) | - |
| 9 | K+1 apply | W2 applies F's claim: damage shield absorbs or passes, hull takes the rest (health model in the simulation, WO 13k.2) | W2 | Recovery |
| 10 | K+1 | W2 reports the hit (impact point, direction, energy after shield/armour) for the **damage service** (WO 13k.3) | **[gap]** report message and subject not defined; **[conflict]** WO 1 and the GDR glossary still say workers do "part damage" | - |
| 11 | K+1..K+3 | Damage service (partition by target slot, not stated) walks the penetration path through F's tile grid: engine part condition → 0; the path crosses Gunner station 2's cell | Damage service. **[gap]** how it gets F's part grid and conditions (from garage at launch? path undefined) | **[gap]** part conditions are owned by the damage service, but no store, no recovery, no snapshot is named |
| 12 | K+2..K+4 | Damage service sends F's changed stats (no thrust; turn rate) to W2 as a change input | Damage → W2 | Same path gap as step 3 |
| 13 | K+2..K+4 | **[ordering]** The tick at which the engine dies depends on bus latency and the damage service's queue, so a replay or a re-run after a takeover gives a different result. GDR 7: damage "is deterministic and never depends on who is watching" | | |
| 14 | K+2.. | Damage service tells the **interior service** (F's interior world, 4 sub-steps per tick, WO 9a) "penetrating hit at cell c with energy e" | **[conflict]** the penetration path is one calculation, but WO 13k.3 gives parts to the damage service and WO 9 gives crew injury to the interior world. Two services would each trace the same hit | - |
| 15 | sub-step | Interior world kills X. "Dead crew stay dead" unless a respawn chamber (WO 13); respawn costs energy from the pool, which lives in W2 | Interior service. **[gap]** an energy debit from interior to worker is another change input with no defined path | **[gap]** interior state store (the boarding recovery helper of WO 9a covers boarding only, not every interior) |
| 16 | event | Interior reports "Gunner station 2 empty" (event-only, WO 9). WO 9a says "crew death does not report out"; the empty station does | Interior → crew service | - |
| 17 | event | **Crew service** (owner of who holds which station) frees X's seat; the station's part stops working unless an AI module or backup fills it (WO 13e); sends "station quality changed" to W2 | Crew service | **[gap]** crew-service state store |
| 18 | event | X's player is told they are dead; what X does next is open (GDR 16.45) | **[gap]** notification path (D1.2) | - |
| 19 | K+3.. | W2 applies the stat changes; F slows; Gunner fire rate drops. Slices show it | W2 | Recovery |
| 20 | every tick | Visibility → gateways → screens: explosion, F slowing. **[gap]** effect events (explosion, hit flashes) are not listed in the slice contents (HB 3.4) | Visibility, gateways | - |
| 21 | on view | B zooms into F's interior (WO 13c: every owner can): engine destroyed, X dead | **[gap]** part conditions are in the damage service, not in slices; no path to B's screen (D1.2) | - |
| 22 | event | Crew XP for A's gunners: validators forward accepted fire commands to the crew service (WO 4, 13k.1) | Validator → crew | **[gap]** XP store; one extra publish per accepted command |
| 23 | later | If F dies: W2 emits "destroyed, killer = A (claim id)"; history records it (D1.1); contracts and reputation read it | W2 → history | History stream |

Nothing in this scenario moves value, so the hot log is untouched, unless the owner counts part condition as value (repair costs Amann, GDR 8).

### 2b. Gaps and missing pieces
1. **Service → worker change inputs have no defined path or semantics.** Every WO 4 service depends on it (radiation, crew, hangar, damage, boarding, lock). Missing: subject or key scheme (e.g. `inputs.<slot>.<ship>.<source>`), per-source sequence numbers in the recovery section, exactly-once on takeover, and the tick at which it applies.
2. **Determinism of service-computed effects** (step 13). Every change input that arrives "when it arrives" makes the world depend on bus latency.
3. **Friend/foe has no source** (step 8). Needed by the FF-off mode, IFF, AoE, contract hostiles, uplink groups (scenario 6) and multi-side boarding (scenario 5).
4. **Damage-service state** (part grid, conditions) has no load path at launch and no save path; a damage-service crash loses every ship's part conditions.
5. **Penetration path split between two services** (step 14).
6. **Missile lock service is per-tick, not change-driven** (step 2): it needs a split key and a load figure like any slice reader (builds on SR #11).
7. **Interior worlds for every ship in a fight** (WO 9) have no recovery; only boarding has a recovery helper (WO 9a).
8. **Effect events** (explosions, hit flashes, PD tracers) are not in the slice definition (HB 3.4), so gateways cannot show them.

### 2c. Rules at risk
- **CR 3 / CR 10:** WO 1 and the GDR glossary ("Workers: movement, firing, hits, part damage") contradict WO 13k.3 (parts in the damage service). A builder reading WO 1 puts part damage in the worker.
- **CR 3 / WO 7:** if FF needs relations, it must reach the worker as a change input, not as a new read by the worker.
- **CR 14:** the claim de-duplication window, the damage service's delay, and the lock thresholds have no setting names.

### 2d. Owner decisions needed
| # | Decision | Suggested answer |
| :--- | :--- | :--- |
| D2.1 | Where does friend/foe come from? | A **relations service** (our gap-fill) owns clans, missions, contract hostiles, squads and uplink groups; it sends each ship a small "side tag" change input when it changes. The worker only compares tags with per-weapon FF data. The global FF toggle stays a setting |
| D2.2 | When do service results apply? | Each change input carries `applyAtTick`. The damage service uses hit tick + `damage.delayTicks` (default 2). If late, the worker applies on arrival and counts a lateness metric. The applied tick goes into the recovery section and history, so replay matches |
| D2.3 | Who walks the penetration path? | The damage service, once: it outputs part changes to the worker and "crew hit at cell" to the interior world. The interior world only decides what happens to crew and droids |
| D2.4 | Hull/shield vs parts | Confirm: the worker applies hull, shields and energy (simulation); the damage service owns parts. Fix WO 1 and the GDR glossary |
| D2.5 | Damage and interior persistence | Each keeps its own recovery stream partitioned like the slots (`damage.recovery.*`, `interior.recovery.*`), snapshot every `N` ticks, as WO 9a does for boarding |
| D2.6 | Missile lock | Keep it a service; declare it a per-tick slice reader partitioned by shooter slot; it sends lock level only when a threshold is crossed |
| D2.7 | Is part condition value? | No during play; the hangar records final part conditions at extraction with an id (ship, sortie) |

---

## Scenario 3. A worker crashes mid-battle: 200 shots in flight, a ship mid-dock with its carrier; the warm spare takes over

Setup: worker W1 simulates a group of slots. Ship **X** (player P1, slot S1, on W1) is docking into carrier **C** (player P2, slot S2, on W2). 200 shots are in flight: some fired by W1's slots, some fired by other workers' slots at W1's ships. One warm spare **SP** (WO 13, HB 6.3).

### 3a. Trace

| # | When | Step | Owner | Saved |
| :--- | :--- | :--- | :--- | :--- |
| 1 | before | Health watcher sees W1's ack times drifting and turns it orange; tells the coordinator (WO 13l.8). Coordinator marks W1 `warming`, puts SP first in `takeover[W1]`, SP starts reading `combat.recovery.W1` each tick (HB 6.3). **[conflict]** HB 6.3 gives early warning to the coordinator with `warn.*` settings; WO 13l.8 gives it to the health watcher (SR #20, not repeated) | Health watcher, coordinator | `shardmap` KV |
| 2 | N start | Conductor publishes `tick N, mapVersion V` | Conductor | - |
| 3 | during N | W1 dies mid-calculate. Other workers finish N; W1's ships are ghosts at N-1 in their reads; their claims against W1's ships are addressed to W1's slots (HB 7.4) | Workers | Slices N, recovery N |
| 4 | during N | Every slice reader (visibility, gateways, radiation, damage, lock, history, boarding warm-up, mining) is missing W1's slice N | **[gap]** no rule. If a reader waits for all slices before it acks, and WO 13m.3 makes it ack every tick, it never acks; the conductor has a dead rule only for workers (SR #4) → the world stalls with no recovery | - |
| 5 | N + 225 ms | Conductor detects no ack from W1; writes map V+1 by compare-and-set: W1's slots → SP, W1 `fenced`, `lastGoodTick = N-1`, `fromTick = N+1` (HB 5) | Conductor | `shardmap` KV |
| 6 | N + 225 ms | **[gap]** With WO 13m slots, the map holds an owner, previous owner and hand-off tick **per slot** (a few thousand). HB 4.3's "72 shards, about 2 KB" record becomes roughly 100-200 KB, rewritten whole by compare-and-set inside the crash path and pushed to every worker, gateway and the conductor | | |
| 7 | N+1 start | Conductor publishes `tick N+1, V+1` | Conductor | - |
| 8 | N+1 before apply | SP loads W1's slice ≤ N-1 (already in memory from pre-copy). Binds inputs watches and one-off consumers for every moved slot. **[gap]** HB 4.2 has one durable pull consumer per shard; per slot that is thousands of consumers to create and bind in one tick | SP | - |
| 9 | N+1 apply | **Shots fired by W1's slots** come back from N-1 state; shots W1 fired during N are lost (MD one-tick flash). **Shots from other workers at W1's ships**: claims in slices N are applied by SP. **[gap — ordering]** claims in other workers' slices **N-1** addressed to W1's slots were to be applied by W1 at apply-N, which is lost. The N-1 recovery section cannot hold them: the worker writes its recovery message at the same moment as it publishes its slice, before it reads the others' N-1 slices. HB 5 tells the new owner to apply only "the N slices it read at swap" plus the loaded section's own pending claims, so tick N-1 hits on W1's ships are silently dropped. SP, which never took part in swap N, must also fetch the others' N slices from the recovery stream (HB says "read at swap") | SP | - |
| 10 | N+1 | Rail slugs last one tick and every worker tests them (HB 7.5): unaffected | | |
| 11 | N+1 | **Mid-dock.** Docking = request, acceptance, open doors (GDR 6), owned by the hangar service (WO 4). HB 7.6 stores the docked link "on both ships by ship id", so X's slot (W1) and C's slot (W2) each hold half of one fact. If the hangar service sent "X docked into C" for tick N: W2 applied it at N (C's bay holds X), W1 died before saving N, SP resumes X at N-1 outside the bay. The one-off is redelivered (HB 4.2 acks only after the recovery slice) and applied at N+1. For one tick X is both outside and inside C; if the dock input were a level input in the KV store the gap would last until the hangar service re-sent it | Hangar, W2, SP | **[conflict]** two writers of one fact |
| 12 | worse case | W1 **published slice N then died before its ack** (a kill point HB 10.1 tests). Readers consumed slice N: say a W1 ship was destroyed at N. The conductor still fences W1 at `lastGoodTick = N-1`, so SP resumes from N-1 and the ship is **alive again**. Meanwhile the cargo service (from slice N) moved its cargo into a wreck, and the history service recorded a kill. If the ship dies again at N+3, a second wreck is created with id (N+3, …) — WO 5's (tick, source, sequence) id does not catch it | Cargo, history, hangar, contracts | Hot log: **duplicate value** |
| 13 | N+1 ack | SP acks; promoted to a normal worker (`handoff.promoteSpare`); the coordinator starts a new spare | SP, coordinator | `shardmap` KV |
| 14 | N+1.. | Gateways: players in W1's slots freeze ~300 ms then snap (WO 13l.2). **[gap]** gateways must hold the last frame for a missing slice rather than drop those ships | Gateways | - |
| 15 | N+1.. | Damage service, lock service, radiation: change inputs addressed to W1's ships are in the inputs store keyed by slot, so they survive. Results computed from slice N (step 12) may already have been sent | Services | `inputs` KV |
| 16 | N+1.. | Contracts (from history): a gap at tick N must not be read as "the protected ship left the ring" | Contracts | - |
| 17 | later | Health watcher resets SP's baseline; coordinator rebalances under `handoff.maxShardsPerTick` (per slot now) | | |

### 3b. Gaps and missing pieces
1. **No committed-tick watermark.** Workers publish slice N before tick N is known to be good. Every reader that makes a lasting decision (cargo, money, hangar dock commit, boarding capture, history, contracts) can act on a tick that a takeover then rolls back (steps 12, 15). This is the most severe gap in the review.
2. **Value ids built from the tick** cannot de-duplicate an event that recurs on a different tick after a rollback (step 12). CR 15 is met in letter and broken in effect.
3. **Takeover drops the last good tick's incoming claims** (step 9).
4. **Non-worker stalls under WO 13m.3** (step 4): builds on SR #4. 13m.3 now says "every service acks each tick", which makes it worse: contracts, money, gateways and validators would gate combat (MD 3: validators and gateways are outside the tick window).
5. **Slots resize every hand-off structure** in HB (map record, consumers, per-shard sections, `handoff.maxShardsPerTick`), and HB has not been updated for 13m (step 6, 8).
6. **Two-sided facts** (dock link on both ships) have two writers (step 11).
7. **Gateway behaviour on a missing slice** is not stated (step 14).

### 3c. Rules at risk
- **CR 15:** step 12.
- **CR 1:** HB 7.1's "any live worker, chosen in map order" (SR #16, not repeated) is the path SP takes only when the spare is gone; with slots it becomes a per-slot placement decision in the conductor.
- **CR 5:** slots are "moved at a tick boundary by MassDrift's mechanism", but MassDrift's mechanism moves shards; per-slot moves (13m.1) are our gap-fill and HB does not yet describe them.

### 3d. Owner decisions needed
| # | Decision | Suggested answer |
| :--- | :--- | :--- |
| D3.1 | Committed-tick watermark | The conductor's tick-start message already carries the map version (WO 13l.5); add one more number: the newest tick for which every gated ack arrived. Services that save anything lasting act on tick T only once T ≤ that number. Same "one number, no new job" reasoning as 13l.5 |
| D3.2 | Value ids | Derive ids from the entity's lifecycle, not the tick: wreck = (shipId, sortieId, "destroyed"); custody move = (itemId, fromHolder, toHolder, sortieId); mining = (objectId, minerShip, secondIndex). A ship can be destroyed only once per sortie, so a rerun cannot double it |
| D3.3 | Which services ack ticks | Only workers and visibility (and collision, if built) gate the tick, as in MD 3. Every other service reads tick N when it can, reports its lag, and is watched by the health watcher. Reword WO 13m.3 |
| D3.4 | Claims after takeover | The new owner applies every claim addressed to the moved slots with claim tick ≥ `lastGoodTick`, read from the recovery stream, de-duplicated by claim id. Add to HB 5 |
| D3.5 | Map layout with slots | Keep shards as the map's unit (owner per shard) and store slot → shard as a second small record that changes only on a slot move; or split the map into per-shard keys. Either keeps the crash-path write small |
| D3.6 | Dock state | One owner: the hangar service holds the dock link; both workers receive "attach X to C" / "detach" with the same `applyAtTick` (D2.2) |

---

## Scenario 4. A storm crosses the area of operations; radiation changes; crystal rain; a ship runs dry, crashes and crystallises with cargo; another player salvages it

Setup: several ships in the area; ship **E** (player Q, slot SQ, worker W3) carries cargo; salvager **R** (slot SR, worker W4).

### 4a. Trace

| # | When | Step | Owner | Saved |
| :--- | :--- | :--- | :--- | :--- |
| 1 | weather step | Weather service (one planetary Band Lab sim, own clock, WO 13i) forms a storm at low pressure along a front and moves it | Weather service | **[gap]** where the sim state is saved for a weather restart. WX step 1 had every worker step its own sky copy; that plan is superseded by the weather service but not marked so |
| 2 | weather step | Publishes rad-map and storm changes on the bus (WO 4) | Weather | Subjects and rates undefined (SR #12) |
| 3 | every tick | **Radiation service** reads every ship's position from slices, looks up the rad-map cell; when the type under a ship changes it sends "ship entered type X" to the ship's worker (WO 4, 13) | Radiation service | Change-input path gap (2b-1) |
| 4 | every tick | Plane rules: Air has no radiation; Transition is a mix at -33% (WO 13h). Radiation needs each ship's plane (in the slice) and core type | Radiation needs core type from garage stats | **[gap]** where radiation gets the frozen core type |
| 5 | every tick | **Storm effects** "blank radar, damage over time, fast energy drain" (GDR 4); **danger margin** meter that builds while a ship is inside it and damages when full (GDR 4); **seam discharge** damage; **artificial fields** from emitter modules on other ships, with "first field wins" overlap and terrain blocking (GDR App. C) | **[gap] — no owner.** WO 4's radiation service only reports a type change. The meter and the damage-over-time are per-ship, per-tick state. Emitter fields depend on other ships' positions and headings every tick | - |
| 6 | tick | W3 applies the new type: more energy drain, less weapon damage, lower shield efficiency (WO 13g) | W3 | Recovery |
| 7 | storm breaks | **Crystal rain:** both gases drop crystals of their colour along the seam, each with a fixed id (WX 3, "Drops decision"), anti-farming caps | Weather decides the event. **[gap]** who creates the crystals as value (WX 3 said "in the cargo store"; the cargo store no longer exists in that form) and who owns them in the world | **[gap]** |
| 8 | - | Rain crystals must appear on screens and be minable. They are not ships, belong to no player slot, and are in no slice | **[gap] — no owner for world objects** (natural crystals, rain crystals, wrecks, jettisoned cargo, claims) | - |
| 9 | tick K | E is in the opposite type inside the storm; its energy pool hits 0 in W3. "Crashes and turns into crystal on the surface, no slow drift" (WO 13c) | W3 | Recovery |
| 10 | K..K+f | A destroyed ship "falls for a few seconds before crystallising" (WO 9a); for an energy crash the fall from Air or Transition to Ground is a plane change during the fall | W3 keeps E as a falling ship. **[gap]** `wreck.fallMs` unnamed; whether an energy crash also falls (13c says no drift) | Recovery |
| 11 | K+f | E crystallises: leaves slot SQ and becomes a wreck object: material pool = 50% of destroyed parts' material value + cargo (GDR 11); each component may be encased (chance, GDR 4) | **[gap]** for an energy crash no part is destroyed, so the pool rule gives cargo only; unclear. Encase rolls need a deterministic seed and one owner (damage service holds part conditions; world-object owner missing) | - |
| 12 | K+f | Cargo custody moves from E's hold to the wreck; item history updated | Cargo service (custody) | Hot log. Id must not use the tick (D3.2) |
| 13 | K+f | Q's roster: E lost; Q's sortie may end if this was the last ship | Hangar/roster, sortie (missing, D1.7) | **[gap]** |
| 14 | K+f | If E was a Defend target, the contract fails → refund (scenario 1) | Contracts via history | Hot log |
| 15 | K+f | Crew aboard E (if a Frigate or larger) | **[gap]** no rule for crew inside a ship that crystallises | - |
| 16 | later | R claims the wreck: one-off "claim W" → validator → ? (GDR 11: a capable ship can claim at once, even under fire) | **[gap]** claim owner (world-object owner) | **[gap]** |
| 17 | every tick | R turns on its mining beam (level input → W4; the worker holds only beam on and heading). Mining service reads slices: R's beam pose; needs the wreck's position and remaining pool | Mining service. **[conflict]** WO 5 / SM split mining "by account"; two miners from different accounts on one crystal land in different partitions, and "several miners are served in server order against what is left" (GDR 11) needs one writer per crystal | - |
| 18 | per second | Yield → R's hold: `mine` event; "a full hold stops mining" (GDR 11) needs cargo capacity from the cargo service | Mining → cargo | Hot log |
| 19 | on cut | An encased part is cut out intact: an item with history (part id, previous owner Q, custody R); "an intact recovered part is never also counted as crystal" (GDR 11) → the pool must drop by that part's value in the same step | **[gap]** single writer for the wreck pool | Hot log |
| 20 | on pass | Salvage cutter energy cost "depends on the weather at the cut" (GDR 11): another rad-map lookup per pass | Radiation/weather read | - |
| 21 | depleted | Wreck disappears; the place keeps mined-out state (GDR 4 "the world persists"; "place" open, GDR 16.23) | **[gap]** world-object store | **[gap]** |
| 22 | weather outage | GDR 15: "if the weather service fails, the whole planet pauses together (including rotation and the window countdown), then resumes after a shared countdown" | **[rule]** someone must stop the conductor's ticks and run the countdown. Contract times run in real time (GDR 16.6), so hold-for timers keep running while nobody can act | - |
| 23 | every tick | Screens: storm visuals and the orbital feed "within their view range" (WO 11); radar blanked inside storms (visibility must drop radar contacts) | Weather feed → gateways; visibility | - |

### 4b. Gaps and missing pieces
1. **No world-object owner** (crystals, rain crystals, wrecks, jettisoned items, claims): steps 8, 11, 16, 19, 21. Mining, salvage, contracts (Defend a crystal claim, Mine/haul, Salvage), visibility and gateways all need it.
2. **No owner for environmental hazards** beyond the radiation type: storm damage over time and drain, radar blank, danger margin meter, seam discharge, artificial fields (step 5).
3. **Value creation by weather** (rain) has no value owner (step 7).
4. **Mining partitioned by account conflicts with one writer per crystal** (step 17).
5. **Energy-crash wreck contents** and crew aboard (steps 11, 15).
6. **Planet-wide pause** has no mechanism inside the frozen layout (step 22).
7. **Persistence of the world** (wrecks and depleted crystals while an area is empty) has no store (step 21).
8. **Weather state save and restart** are not designed; WX step 1 (workers step the sky) is stale.

### 4c. Rules at risk
- **CR 1 / CR 8:** a planet-wide pause needs something to stop ticks. If the conductor watches the weather service, that is a new conductor job.
- **CR 3 / CR 10:** if the danger meter, storm damage over time and field effects are added as per-tick worker logic, that changes the simulation and needs the owner first. WX step 1 (sky inside workers) also breaks CR 3; mark it superseded.
- **CR 15:** rain crystals and wreck pools are value; they need hot-log events with lifecycle ids before anyone can mine them ("pending items cannot be used").
- **CR 16:** none, but weather publish rate and size must be settings (SR #12).

### 4d. Owner decisions needed
| # | Decision | Suggested answer |
| :--- | :--- | :--- |
| D4.1 | Who owns world objects? | A **world-object service** (our gap-fill), partitioned by map area: crystals, rain crystals, wrecks and their pools, jettisoned items, claims. It writes creation and depletion to the hot log with lifecycle ids, publishes object lists by area for visibility and gateways, and is the single writer per object. Mining partitions follow the object, not the account |
| D4.2 | Who owns hazard effects? | Extend the radiation service into an **environment service**: it sends each ship's environment multipliers and hazard rates (drain per second, damage per second, radar blank on/off) only when they change. The worker already applies rates each tick, so this adds one stat, not new logic. Still a simulation change in shape: owner confirms (CR 10). The danger meter lives in the environment service, which sends "meter full" as an event |
| D4.3 | Rain crystals as value | Weather publishes the rain event with its deterministic ids; the world-object service creates the crystals on the hot log with those ids and applies the anti-farming caps |
| D4.4 | Energy-crash wreck | The whole ship crystallises: every part rolls for encasing, pool = 50% of all parts' material value + cargo; crew still aboard die unless a respawn chamber has energy (it has none) |
| D4.5 | Planet-wide pause | Drop it: on a weather outage keep the last rad map and storms frozen (radiation holds about ten minutes anyway, GDR 4) and alarm. If the owner keeps the pause, put a **planet clock** service in the gated ack set (D3.3) so the world stops by the existing "wait for all acks" rule, with no new conductor job |
| D4.6 | Contract timers during any pause | Pause them with the world (planet time) |

---

## Scenario 5. Three ships dock onto one enemy Cruiser (2 boarders, 1 friendly retaking it); the Cruiser is destroyed mid-boarding with blast doors closed on one side

Setup: Cruiser **C** (owner P0, slot S0, worker W0). Boarders **B1** (P1, slot S1, W1) and **B2** (P2, slot S2, W2), both hostile to P0 (and possibly to each other). Friendly **F** (P3, ally of P0, slot S3, W3) docks to retake C. Multi-ship boarding per WO 13; destruction rules per WO 9a.

### 5a. Trace

| # | When | Step | Owner | Saved |
| :--- | :--- | :--- | :--- | :--- |
| 1 | every tick | Warm-up: when a troop-carrying ship comes within X of a boardable ship, a boarding world is warmed (SIB 10.5a) | Boarding service. **[gap]** it must read every boarding-capable ship's position each tick (a per-tick slice reader, not change-driven) | - |
| 2 | event | B1 docks. GDR 6: docking needs request, acceptance and open doors; a hostile dock has no acceptance | **[gap]** hostile docking (breach dock) is not defined; hangar (WO 4) handles friendly docks, boarding handles boarding, nobody owns "attach a hostile ship to my hull" | - |
| 3 | event | Board command → validator → boarding service. SIB 10.5: "the main world validates the start-boarding command and commits it" | **[rule]** the main world is the workers and the conductor; neither may validate or commit (CR 1, 3). The boarding service must commit itself | **[gap]** SIB 10.3 says the commit goes to the SQLite journal; CR 7 puts everything on JetStream |
| 4 | event | Boarding sets a lock (HB 3.3 `locks[shardId]`, 7.6) | Boarding service writes `shardmap`. **[gap]** with slots: lock S0 only, or S0-S3? Each slot holds *all* of a player's ships, so locking S1 also pins P1's other ships against balancing | `shardmap` KV |
| 5 | every tick | B1 stays attached to C while docked (WO 13: "linked until they undock"). C moves on W0; B1 is simulated on W1, which sees C only as last tick's ghost | **[gap] / [rule]** B1 either drifts off C or W1 places it from C's ghost, one tick behind (at speed, several metres of gap and jitter). Either way the worker needs a new "attached to ship Y" rule: a simulation change (CR 10) | Recovery (both) |
| 6 | event | B2 docks; F docks (friendly, accepted by C's side). The boarding world now holds C's interior plus three docked interiors and four parties (P0 crew, P3 ally, P1, P2) | Boarding service. Needs side tags (relations, D2.1) | Boarding recovery helper (WO 9a) |
| 7 | event | Attached seats: boarders and C's crew are handed to the boarding world; the crew service must refuse take/leave for those seats (SIB 10.5) | **[conflict]** two owners of "who holds station s": crew service (WO 4) and boarding world (SIB 10.5) | - |
| 8 | sub-steps | Interior fighting at 4 sub-steps per tick; frames to attached players on `boarding.<id>.*` (WO 9) | Boarding world. **[gap]** each attached player's gateway must subscribe; who tells the gateway which players may (authorisation list)? | - |
| 9 | event | Capability changes (station quality) → change inputs to W0 (and W1-W3 for docked ships) | Boarding → workers | Change-input path gap (2b-1) |
| 10 | event | Blast doors on B2's side close (pressure loss or command) | Boarding world | Boarding recovery |
| 11 | tick N | C's hull is shot to 0 from outside; W0 applies the claim: C destroyed; begins its fall (WO 9a) | W0 | Recovery |
| 12 | sub-step in N | Meanwhile P1 finishes holding C's command station; the boarding world "requests the end: captured" (SIB 10.5) | **[ordering]** the boarding world runs ahead in sub-steps and learns of the destruction only after W0's slice N reaches it. SIB 10.6 precedence (destroyed > captured) only works if someone holds the capture until tick N is known. If boarding writes the capture to the hot log at once (WO 9: capture moves value), value moves for a ship destroyed in the same tick | Hot log (risk) |
| 13 | N+1 | Boarding service receives "C destroyed" (main → boarding event, SIB 10.4) | Boarding service | - |
| 14 | sub-steps | Explosion travels through C's interior; closed blast doors absorb until they fail; the rest carries into every docked ship (WO 9a) | Boarding world | Boarding recovery |
| 15 | N+1..N+3 | Results: damage to B1, B2, F hulls → their workers; part damage → damage service; deaths of players inside C and inside docked ships | **[gap]** which message: hull damage to a docked ship is outside damage, i.e. a hit; there is no defined way for a non-worker to raise a hit claim | - |
| 16 | fall time | Docked ships must undock before C crystallises: undock one-off → validator → boarding/hangar → detach change inputs to W1-W3 | **[gap]** owner of undock while boarding (hangar or boarding); what happens to a ship still docked, or whose docking port was destroyed, when C crystallises; what happens to B2's boarders trapped behind closed doors on C's side | - |
| 17 | C crystallises | Wreck object: C's cargo + pool (world-object owner missing, D4.1). Boarding ends; seats return to the crew service; slot locks cleared | Boarding, world objects, crew | Hot log for the wreck |
| 18 | alternative: capture | P1 captures C (not destroyed). Ownership P0 → P1 | **[conflict]** C lives in slot S0 = hash(P0). HB 3.1: "a ship never changes shard while alive". Ownership and slot are tied by the hash rule; capture breaks it. The validator's "P1 owns C" check needs an ownership registry that is not the slot (D1.7) | Hot log (capture), roster |
| 19 | boarding crash | Boarding recovery helper reloads players and interior from its stream (WO 9a) | Boarding recovery helper | Its own stream |
| 20 | every tick | Everyone else sees C with a "being boarded" marker (SIB 10.8) and the explosion | Visibility, gateways | - |

### 5b. Gaps and missing pieces
1. **Docked ships on different workers** cannot move together without a worker rule or co-location (step 5).
2. **Capture vs slot-by-player** (step 18).
3. **Capture vs destruction ordering**: capture needs the committed-tick watermark (D3.1) before it is written (step 12).
4. **Hostile docking** has no owner (step 2); undock during boarding has two candidate owners (step 16).
5. **Non-worker hits** (explosion into docked hulls) have no message; the claim path exists only between workers (step 15).
6. **Station-holder ownership** is split between crew and boarding (step 7).
7. **Lock granularity** with slots (step 4).
8. **Fall-time outcomes** for ships and players still attached (step 16).
9. **Gateway authorisation** for boarding sub-bus subjects (step 8).

### 5c. Rules at risk
- **CR 3 / CR 8:** SIB 10.2 Phase 1 runs boarding inside the ship's battle worker, and SIB 10.5 has the "main world" validate and commit. Both contradict the frozen layout; SIB 10 has not been marked superseded by WO 9 / 13.
- **CR 7:** SIB 10.3 and 10.4 use the SQLite journal for boarding keys.
- **CR 6:** WO 9 "Logging" sends interior and boarding events "to the raw-inputs stream for replay". The raw-inputs stream is the client → validator queue; validators would consume service events as player inputs.
- **CR 10:** docked coupling (step 5).
- **CR 15:** step 12.

### 5d. Owner decisions needed
| # | Decision | Suggested answer |
| :--- | :--- | :--- |
| D5.1 | Docked ships on other workers | While docked, the coordinator co-locates the docked ships' slots on the host's worker (a planned move, lock-aware); the worker then treats a docked ship as attached (position from host, not simulated), the same as a ship carried in a hangar (HB 7.6). The attach rule is a small simulation change: owner approval (CR 10) |
| D5.2 | Capture and ownership | Ownership lives in the roster registry, not in the slot. A captured ship stays in its original slot until it next docks, lands or extracts, then moves to the captor's slot through the hangar (a ship leaves and re-enters; no live single-ship move, WO 13l.6) |
| D5.3 | Who commits boarding start and end | The boarding service, only for ticks at or below the committed-tick watermark (D3.1); destruction at or before that tick always wins |
| D5.4 | Explosion into docked ships | The boarding world emits hull damage as ordinary hit claims (claim id with boarding id) addressed to the docked ships' slots, applied by their workers in the normal apply step |
| D5.5 | Still docked when the wreck crystallises | Docked ships and everyone aboard C crystallise with it; ships whose port is destroyed may still undock (port damage only affects boarding passage) |
| D5.6 | Station holder during boarding | The boarding world owns station holders for attached seats; the crew service owns all others; hand-over is the explicit start/end event |
| D5.7 | Replay log for interior events | A separate `interior.events` stream (short retention, WO 9), never `raw_inputs` |
| D5.8 | Lock granularity | Lock the host's slot only; docked ships are co-located (D5.1), and a crash takeover ignores locks anyway (HB 7.6) |

Note on D5.1: co-location moves the whole slot (all of that player's ships), and many boarders on one Titan pull many slots onto one worker; the coordinator's balance must allow it or refuse new docks above a setting.

---

## Scenario 6. Zoom out, Shift+scroll to another plane, see a distant radar cloud through a fleet sensor uplink, target a ship on another plane

Setup: player **U** flies an anti-air ship on the Ground plane (slot SU, worker W1). U's clanmate **V** has a radar ship with an uplink. Far away, an enemy group is on the Air plane. U wants to target one enemy Air ship.

### 6a. Trace

| # | When | Step | Owner | Saved |
| :--- | :--- | :--- | :--- | :--- |
| 1 | client | U zooms out. Client only; the mission ring does not change (WO 11) | Client | - |
| 2 | client | The orbital feed shows radiation and visible storms "within their view range" (WO 11) | **[gap]** "view range" is undefined. If it means the camera, the server needs the camera; no camera message exists and MD 2.4 computes from the player's ship, not the camera | - |
| 3 | client | Shift+scroll to the Air plane (WO 13). Switching views is client-side (WO 12) | Client | - |
| 4 | every tick | So the server must already be sending every plane U is allowed to see, dimmed (WO 12) | Visibility. **[gap]** the dim-plane toggle is client-side, so the bandwidth is spent even when U never looks; no message lets the gateway know U's view choice | - |
| 5 | every tick | Visibility computes contacts per **sensor**: V's radar; detail from sensor, distance, altitude and radiation crossed (line profile), storms blank radar (GDR 10) | Visibility + scanner services (WO 11). Cost: SR #7 | - |
| 6 | every tick | **Uplink:** contacts are shared within V's uplink group | **[gap]** who is in an uplink group (clan, mission, contract squad) has no source (relations, D2.1) | - |
| 7 | every tick | **[gap — partitioning]** MD 2.4 splits visibility by player pairs (parity rule) and merges partial bitmaps. With uplinks, U's view depends on V's sensors; if U and V are in different visibility copies, one copy must take the other's results. WO 1 sends maps to gateways; nobody merges partials there | Visibility | - |
| 8 | every tick | **Radar front:** the distant group becomes one cloud, front edge only (WO 12; cluster size open) | Visibility. **[gap]** the frame format has no "cloud shape" entity; packed frames are only planned (BO 9). The cloud must carry **no ship ids**, or the client learns ids it may not see | - |
| 9 | every tick | Gateways send frames: own plane full, others dimmed; uplinked contacts in their own colour or icon (WO 12) | Gateways | - |
| 10 | input | U picks an Air-plane radar contact and retargets → GW → `raw_inputs` → validator | Validator | `raw_inputs` |
| 11 | input | Validator (stateless) checks: U owns the ship (roster, D1.7); the target id was sent to U (visibility map); plane rules allow Ground → Air targeting for U's ship (data, WO 11) | **[gap]** the validator needs the visibility result; MD sends bitmaps to workers, WO sends maps to gateways (SR Part G 12), neither to validators. **[gap]** can a radar-only or uplinked contact be targeted at all? Not stated | Rejects → anti-cheat stream |
| 12 | N | Target stored in `inputs` KV; W1 reads it next tick and re-checks ("we check again", MD 2.6) | W1. **[gap]** W1 has no visibility data either (WO 7 allows it only the inputs store, the recovery stream and slices) | Recovery |
| 13 | N.. | Cross-plane lock (missile lock service, scenario 2) and cross-plane hits | **[rule]** plane-aware hits change the worker simulation (GDR 16.31) and need owner approval (CR 10) | - |
| 14 | client | The target is marked "other plane" (WO 12) | Client | - |
| 15 | every tick | Mission ring with its moving arrow shown only to assignees (WO 11) | **[gap]** no **missions service** in WO 1-5 or GDR 15's service list; nobody owns the ring, its movement, assignments or the tether | - |
| 16 | every tick | Tether (leash) turns U's ship back at the ring edge (WO 13e) | **[gap] / [rule]** a forced turn is movement: either worker logic (CR 3, 10) or a service sending steering inputs on the player's behalf (like the AI gunner service, WO 13c) | - |

### 6b. Gaps and missing pieces
1. **Uplink groups and visibility partitioning** (steps 6-7): MD's pair split does not support shared sensors.
2. **Targeting radar and uplinked contacts** is undefined (step 11), and neither the validator nor the worker can see visibility results (steps 11-12).
3. **Cloud entities** in frames, without ids (step 8).
4. **"View range"** for the orbital feed and **other-plane bandwidth** (steps 2, 4).
5. **Missions service** (ring, arrow, assignments, command) is missing; **tether** has no home (steps 15-16).
6. **Plane-aware hits** need the owner (step 13).

### 6c. Rules at risk
- **CR 3 / CR 10:** tether and plane-aware hits, if put in the worker.
- **CR 6:** the visibility result must reach validators (and maybe workers) as a read, not a new input path.
- **CR 14:** cluster size, dim level, per-plane zoom, uplink range are open (WO 12) and must be named settings (SR B.2 covers some).

### 6d. Owner decisions needed
| # | Decision | Suggested answer |
| :--- | :--- | :--- |
| D6.1 | Who shares an uplink? | Clan in a fleet action; all members in a mission; poster and takers in a contract only if the contract says so. Owned by the relations service (D2.1) |
| D6.2 | Can you target a radar contact? | Only with weapons flagged indirect or guided (artillery, missiles), and only after a lock from your own or an uplinked sensor; clouds are never targetable; visual contacts as now |
| D6.3 | Visibility partitioning | Partition visibility by **sensor group** (uplink group), not by player parity; each copy writes per-player maps to a KV store that gateways and validators read. Our gap-fill |
| D6.4 | Other planes' data | Send other planes at a lower rate (`visibility.otherPlaneEveryTicks`) and only while the player's toggle is on; the toggle reaches the gateway as a view preference, not a game input |
| D6.5 | Tether | An **autopilot/tether service** sends a steering input through the validators when a tethered ship crosses the edge, the same way AI gunners send inputs (WO 13c). No worker change |
| D6.6 | Missions | Add a **missions service** (rings, arrows, assignments, hires) to WO's service list |

---

## Scenario 7. One area grows from 100 to 4,000 players during a big battle

Setup: one area of operations (about 1 km across, GDR 4) with a wide default view (WO 13). Players drop in during open windows. SR #1, #2, #6, #7 and #17 (scale proof, single-stream leaders, full-world ingest, visibility cost, gateway routing) apply and are not repeated; this trace adds what the scenario shows on top.

### 7a. Trace

| # | Stage | Step | Owner |
| :--- | :--- | :--- | :--- |
| 1 | joins | Players drop through orbital gateways during the window: Drop → admission (scenario 1, steps 17-22) | Admission, sortie, window |
| 2 | joins | **Load unit.** Each player brings several ships (starting kit: fighter, miner, dropship; GDR 5) and their shots (WO 13m.1). 4,000 players is about 10,000-16,000 ships plus projectiles. WO 13m.4 steps count "virtual players" only | **[gap]** ships per player and shots per second are not part of the test profile |
| 3 | joins | **Population control.** WO 13i.2 says "Gateways control population: more players, more gateways". GDR glossary reads that as *orbital* gateways (more windows); SR B.2 read it as *network* gateway copies | **[conflict]** if orbital gateways are meant to cap how many players can drop into one area, nothing implements it: admission has no per-area cap |
| 4 | placement | Slots spread players evenly (hash). The coordinator measures each slot's tick time and moves heavy slots, a few per tick (WO 13m.1; HB 6.2) | Coordinator |
| 5 | placement | **[gap]** The cost of being shot at lands on the *target's* slot (incoming slugs tested against own ships, PD, claims applied; MD 3 defender authority), not the shooter's. In "everyone at one target" (HB 10.1), the balancer sees the victim's slot swell and moves it; the cost follows it to the new worker. Moving does not reduce it | Coordinator |
| 6 | placement | **[gap]** A slot is one player. A Hive (carrier) player with hundreds of fighters (GDR 6) and their shots is one unsplittable slot. If that slot alone exceeds a worker's budget, nothing can fix it | Coordinator |
| 7 | workers | The coordinator adds workers under load (WO 3). With everyone in one place, each worker's tick is dominated by reading every other slice (SR #6), which does not fall as workers are added | Coordinator, health watcher |
| 8 | health | WO 13l.8: "if all workers slow together, that is load: add a worker, do not drain". In an ingest-bound battle, adding a worker adds another slice for everyone to read | **[gap]** no stop rule and no degrade path; the watcher and coordinator can keep adding workers that make it worse |
| 9 | tick | Conductor waits for every ack (WO 13m.3). At 4,000 players: about 15-20 network gateway copies (at "a few hundred" each), visibility copies, workers, plus every other service if 13m.3 is read literally | Conductor (D3.3) |
| 10 | visibility | In one 1 km area with a wide view, nearly everyone sees nearly everyone. A per-player frame of ~12,000 entities at MD's 12-16 bytes is ~170 KB per tick; at 75 ms ticks that is ~2.2 MB/s per player and ~70 Gbps across 4,000 players, before projectiles. MD's figure was 82 Gbps for 16,000 players | **[gap]** radar clouds (WO 12) only merge *distant* groups; there is no rule for thinning a crowd inside visual range, and no rule for whether projectiles are sent to clients |
| 11 | services | Per-tick slice readers grow with the battle: radiation/environment, damage (hits per tick), missile lock, history, boarding warm-up, mining | Each needs a split key (SR #11); add history and environment (new in this review) |
| 12 | value | Many kills → bursts of wreck, custody and cargo events on the hot log (partition count default 1, WO 13m.2) | Cargo, world objects, money |
| 13 | contracts | Board fan-out to 4,000 players; contract judging reads the history of a crowded COP | Contracts, history |
| 14 | gateways | Which gateway a new player connects to (SR #17) | **[gap]** still undesigned |
| 15 | orbit | Extra orbital windows are "announced in advance" (GDR 2) | **[gap]** window service missing (D1.7) |

### 7b. Gaps and missing pieces
1. **Player count is not the load unit**; tests and caps need ships per player and shots per second (step 2).
2. **No per-area population cap**, and 13i.2's "gateways" is ambiguous (step 3).
3. **Slot cost attribution** puts incoming fire on the victim (step 5); the balancer can thrash.
4. **One player is the smallest movable unit**; a carrier player can outgrow a worker (step 6).
5. **"Add a worker" has no stop rule** when the slowdown is ingest-bound (step 8).
6. **No in-range thinning** of frames and no projectile visibility rule (step 10).

### 7c. Rules at risk
- **CR 12:** "no service may become a bottleneck" cannot hold for a single unsplittable slot (step 6) or for per-player frame size in one crowded area (step 10) without a cap or a thinning rule.
- **CR 14:** ships per player, area cap, worker maximum and the degrade thresholds have no settings.

### 7d. Owner decisions needed
| # | Decision | Suggested answer |
| :--- | :--- | :--- |
| D7.1 | Area population cap | Yes, as a setting (`area.maxPlayers`, off in tests, set from measured limits for live). Admission refuses a drop into a full area and the board shows "area full" |
| D7.2 | Biggest slot | Cap deployed ships per player (`player.maxDeployedShips`) and launched fighters per carrier now; consider sub-player slots for wings later, only if measured |
| D7.3 | When adding workers does not help | The health watcher marks "all slow and ingest-bound"; the coordinator stops at `workers.max` and turns on degrade steps instead: far visibility every k ticks, thinner frames, lower history sample rate. Each step is a setting |
| D7.4 | Crowd frames | Inside visual range, send the nearest and the targeted ships every tick and the rest at lower rates by distance; send projectiles only within a short range and as counts beyond it |
| D7.5 | Scale-test profile | `test.shipsPerPlayer`, `test.shotsPerSecond`, `test.pctInOneArea` alongside WO 13m.4's player steps |
| D7.6 | Meaning of 13i.2 | State whether "gateways control population" means orbital windows, network gateway copies, or both |

---

## Cross-scenario: services and messages used in the traces but defined in no doc

### Services
| Service | Needed in | Why | Status in docs |
| :--- | :--- | :--- | :--- |
| Combat history | 1, 2, 3, 4, 7 | Contracts, reputation, anti-cheat judge from it | Named only as "recorded history" (GDR glossary, WO 13g); recorder retired (SM) |
| Accounts and roster (identity, sessions, ship ownership) | 1, 5, 6 | Validator ownership checks; capture | MD 9: not stated; no doc |
| Sortie | 1, 4, 7 | Stages exactly once; one active sortie; no double deployment | GDR 2 rules; no owner |
| Orbital window | 1, 7 | Window clock, ETA, Drop gating, extra windows | GDR 15 lists it; WO does not |
| World objects (crystals, rain, wrecks, jettison, claims) | 1, 4, 5 | Mining, salvage, Defend-a-claim, persistence | No doc |
| Environment (hazards beyond radiation type) | 4 | Storm damage and drain, radar blank, danger meter, seams, artificial fields | No owner |
| Relations (sides, groups) | 2, 5, 6 | Friendly fire, IFF, uplinks, multi-side boarding, contract hostiles | No doc |
| Missions | 6 | Rings, arrows, assignments, hires | GDR 12; not in WO service list |
| Tether/autopilot | 1, 6 | Leash without worker logic | No owner |
| Player channel / menu read models | 1, 2, 5 | Board, balances, notifications, part conditions, boarding subscriptions | No doc; CR 6 covers only frames |
| Planet clock (if the pause stays) | 4 | Pause and countdown | No owner |
| Heat, power and abilities | 2 (energy debits) | WO 13 says "a service"; absent from WO 4's table | Named, not placed |

### Messages
| Message | From → to | Needed in |
| :--- | :--- | :--- |
| Change input (key, source sequence, `applyAtTick`) | Any WO 4 service → worker | 2, 3, 4, 5 |
| Committed-tick watermark | Conductor tick-start → all readers | 3, 4, 5 |
| Hit report (impact point, direction, energy) | Worker → damage service | 2 |
| Crew hit at cell | Damage → interior | 2 |
| Station empty / station quality | Interior → crew → worker | 2 |
| Energy debit (respawn, abilities) | Service → worker | 2 |
| Ship destroyed with killer id; stage changed | Worker slice → history, sortie, contracts | 1, 2, 4 |
| Attach / detach (dock), both slots, same tick | Hangar or boarding → two workers | 3, 5 |
| Hit claim raised by a non-worker | Boarding → worker | 5 |
| Side tag changed | Relations → worker, visibility | 2, 6 |
| Escrow hold / release / refund | Contracts → money | 1 |
| Wreck created, custody moved, rain crystal created, claim | Worker/weather/cargo → world objects → hot log | 4 |
| Player notification and menu reads | Services → player channel → gateway | 1, 2 |
| Boarding subscription list | Boarding → gateway | 5 |
| View preference (other planes on/off) | Client → gateway | 6 |
| Area full | Admission → board, client | 7 |

---

## Top 15 findings (most severe first)

| # | Finding | Scenarios | Where |
| :--- | :--- | :--- | :--- |
| 1 | **No committed-tick watermark.** Workers publish slice N before N is known to be good; a takeover resumes from `lastGoodTick`. Cargo, hangar, boarding capture, history and contracts can act on a rolled-back tick | 3, 4, 5 | HB 4.1, 5, 10.1; WO 4, 5 |
| 2 | **Value ids built from the tick** (WO 5) let a rolled-back event recur on a later tick with a new id: a ship destroyed at N, revived, destroyed at N+3 makes two wrecks. CR 15 is met in letter, broken in effect | 3, 4 | WO 5; SM; CR 15 |
| 3 | **"Recorded history" has no owner.** The first game loop's judge reads kills, damage and positions that no service stores beyond the recovery stream's 8 slices | 1 | WO 13g, 13j; GDR 3; SM |
| 4 | **WO 13m.3 "every service acks each tick"** puts contracts, money, validators and gateways on the combat tick (MD 3 keeps validators and gateways outside it), and still has no rule for a stalled non-worker; a missing slice can deadlock it | 3, 7 | WO 13m.3; MD 3; builds on SR #4 |
| 5 | **Service → worker change inputs are undefined** (path, keys, exactly-once, recovery), and their timing depends on bus latency, so damage, crew, radiation and lock effects are not deterministic | 2, 3, 4, 5 | WO 4, 7, 13k.3; HB 3.4, 4.2; GDR 7 |
| 6 | **No world-object owner** (crystals, rain, wrecks, jettison, claims), and mining "split by account" conflicts with one writer per crystal | 1, 4, 5 | WO 5; SM; GDR 11; WX 3 |
| 7 | **Takeover loses the last good tick's incoming hits:** claims in other workers' N-1 slices addressed to the dead worker's slots are never applied | 3 | HB 3.4, 5 |
| 8 | **Capture breaks slot-by-player:** a captured ship's owner no longer matches its slot, and "a ship never changes shard" forbids moving it | 5 | HB 3.1; WO 13, 13m.1 |
| 9 | **No return path for non-frame player state** (board, balances, approvals, notifications, part conditions, boarding subscriptions); orbit players get nothing | 1, 2, 5 | CR 6; WO 1 |
| 10 | **Standing docs break the frozen layout:** SIB 10.2 Phase 1 runs boarding inside the worker; SIB 10.5 has the "main world" validate and commit; SIB 10.3 uses the SQLite journal; WO 9 writes interior events into `raw_inputs`; WO 1 and the GDR glossary give part damage to workers against WO 13k.3; WX step 1 steps weather in workers | 2, 4, 5 | CR 3, 6, 7, 8 |
| 11 | **Docked and attached ships on different workers** need a simulation change and hold a two-writer fact (dock link on both ships) | 3, 5 | HB 7.6; WO 13; CR 10 |
| 12 | **Friend/foe has no source:** friendly-fire-off mode, IFF, AoE, contract hostiles, uplink groups and multi-side boarding all need it | 2, 5, 6 | WO 13c, 13e, 12; GDR 7 |
| 13 | **Value steps spanning two owners have no atomic rule:** escrow across money partitions, deployment (listed as value safety, written nowhere), custody ship → wreck, wreck pool vs encased part; off-tick services have no id rule | 1, 4 | WO 5, 13j; GDR 12; CR 15 |
| 14 | **WO 13m slots are not carried into HB:** map record size, one durable consumer per shard, lock granularity, `handoff.maxShardsPerTick`, projectile ids all still assume 72 shards | 3, 5, 7 | HB 3, 4, 6, 9; WO 13m.1 |
| 15 | **Unowned per-tick game rules:** environmental hazards, tether, mission rings, sortie stages and the orbital window have no service; the planet-wide pause needs a conductor job; one player's slot can outgrow a worker and "add a worker" has no stop rule | 1, 4, 6, 7 | GDR 2, 4, 10, 15; WO 4, 11, 13e, 13l.8 |

## Owner decisions (all, with suggested answers above)
- **Scenario 1:** D1.1 combat history service; D1.2 per-player channel; D1.3 hold-for starts on arrival; D1.4 escrow account per contract; D1.5 COP ring hidden; D1.6 single writer per contract; D1.7 accounts/roster, sortie and orbital-window services.
- **Scenario 2:** D2.1 relations service; D2.2 `applyAtTick` on change inputs; D2.3 damage service walks the whole penetration path; D2.4 worker = hull/shield/energy, damage service = parts; D2.5 damage and interior recovery streams; D2.6 missile lock as a per-tick reader; D2.7 part condition not value during play.
- **Scenario 3:** D3.1 committed-tick watermark in the tick-start message; D3.2 lifecycle-based value ids; D3.3 only workers and visibility gate the tick; D3.4 claim window on takeover; D3.5 map layout with slots; D3.6 hangar owns the dock link.
- **Scenario 4:** D4.1 world-object service; D4.2 environment service; D4.3 rain crystals created by world objects; D4.4 energy-crash wreck contents; D4.5 drop the planet-wide pause (or a gated planet clock); D4.6 contract timers pause with the world.
- **Scenario 5:** D5.1 co-locate docked slots and attach; D5.2 ownership in the roster, slot change at next dock/extract; D5.3 boarding commits on the watermark; D5.4 explosion as hit claims; D5.5 still docked = crystallised; D5.6 boarding owns attached station holders; D5.7 `interior.events` stream; D5.8 lock the host slot only.
- **Scenario 6:** D6.1 uplink groups; D6.2 targeting radar contacts; D6.3 visibility by sensor group, maps to a KV store; D6.4 other planes at a lower rate on request; D6.5 tether service; D6.6 missions service.
- **Scenario 7:** D7.1 area cap; D7.2 ships-per-player cap; D7.3 worker maximum and degrade steps; D7.4 crowd thinning; D7.5 scale-test profile; D7.6 meaning of WO 13i.2.
