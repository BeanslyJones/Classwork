> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Session summary, 2026-12-08 to 2026-12-09

## What you decided
| Topic | Decision |
| :--- | :--- |
| Recovery data | MassDrift's way: save every tick, keep the last 8 per worker |
| Worker dies | Move only its shards to a live worker |
| Shard count | A setting (default 72), split evenly across workers |
| Ship inputs | Kept in memory, latest input per ship, overwritten each time (JetStream key-value). One-off commands (buy, take a station) go in the stored queue and are never overwritten |
| JetStream | On |
| Tick | Stays at 75 ms |
| Collision services | No |
| Visibility services | Yes, as step M7 |
| Mining saves | Once a second, not every tick (option b) |
| Journal | Moves out of the conductor into its own process |
| Conductor | Does one job only: start the tick and collect the "done" reports |
| Workers | Must grow and shrink with load; everything modular and scalable |
| Performance screens | Every new screen links up with the existing ones |

## What was built (each behind a setting; old path kept)
- **Build 64 (M1, clock tick):** workers build their own input and swap their parts of the game directly; the gateway merges frames itself. Launchers `START_MINI_MMO_CLOCK.bat` and `START_VIRTUAL_PLAYERS_CLOCK.bat`.
- **Build 65:** mining saved once a second; frames no longer wait for money updates; new counters for saves. A crash drops unsaved mining (at most about a second), never pays it twice.
- **Build 66:** journal in its own process; money and mining saves moved off the tick into a background queue; a Services table showing every process (red when missing); a 30-second wait on the first clock tick, which should fix the clock run dying at 16 pilots.

## Your test results so far
| Run (8 pilots, 32 ships) | Normal tick | Clock tick |
| :--- | :--- | :--- |
| Build 65 median tick | 38.3 ms | 24.5 ms |
| Build 65 slow ticks (p95) | 84.5 ms, fails | 37.5 ms, passes |

Problems found: each once-a-second save cost a 35 ms spike (build 66 moves it off the tick); the clock run died at 16 pilots and showed no mining saves (build 66 adds logging and counters). **Build 66 is not yet tested by you.**

## Where we went off track, and the reset
I kept fixing problems where the data already sat, which was the conductor, so it ended up doing about nine jobs. The reset plan moves each job to its own service, in this order:
1. **Conductor diet:** the recorder reads the workers' parts itself; the money service publishes the economy; a new coordinator process starts the other processes and runs the Services table.
2. **Validators (M2):** small stateless processes check player commands, so 8000 commands split across as many as needed.
3. **Ledger (M5):** journal, cargo and the money queue become one service, fed straight by workers.
4. **Shards and a growing coordinator (M3):** workers added and removed with load, shards moved between them, workers pinned to cores.
5. **Takeover and warm spares (M4):** with the early-warning system below.
6. **Visibility (M7).**

## Key answers from the discussion
- **Why MassDrift pins workers to cores:** so a worker's data stays in that core's fast cache instead of hopping between cores.
- **Why MassDrift shards by player, not location:** a big fight in one place would otherwise land on one server. By player, any fight spreads across all workers, each ship has exactly one owner (no locks), and ownership never changes as ships move.
- **What a shard holds:** a fixed group of pilots and everything they own: fleets, shots in flight, deployment, crew, mining and sortie state, and their latest inputs. 72 shards at 8000 players is about 111 players each.
- **Moving ships between workers:** yes, in real time, a shard at a time at a tick boundary. The new worker reads the latest inputs from the shared store. About 400 bytes per ship, sent once per move. Players should see nothing.
- **Your proximity gravity idea:** kept, with a limit. Quiet areas group nearby ships on one worker; a big battle that exceeds one worker's budget is split across several by player. Battle workers naturally carry fewer ships (load is measured in time, not ship count) and go on the fastest cores. It will be a plug-in: `balance` (MassDrift) or `gravity` (yours), compared with virtual players.
- **Early warning:** each worker has its own baseline. Yellow = watch; orange = move its ships to a warm spare and restart it before it fails; red = failed, emergency takeover. If every worker slows together that's load, so a worker is added instead.
- **Data size:** the 400 bytes is a one-time hand-over. Where compact data matters now is the per-tick swap between workers, which is plain JSON today.

## Waiting on you
1. Run `START_VIRTUAL_PLAYERS.bat` and `START_VIRTUAL_PLAYERS_CLOCK.bat` on build 66 and send both `virtual-lan-*.json` files.
2. Say "go" for reset step 1, the conductor diet.
3. ~~What "geographic workers" means~~ answered: shard by location and likelihood of interacting (design doc section 15).

Full detail: `docs/MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md` (sections 4a–13) and `docs/PENDING_WORK_2026-12-07.md`.
