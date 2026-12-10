# MassDrift services vs ours (2026-12-10)
Source: `MASSDRIFT_REFERENCE_ARCHITECTURE.md` (transcripts) plus the bible (secondary).

## MassDrift's services and what we change
| MassDrift service | Copies | What it does | Ours today (build 66) | Change to match |
| :--- | :--- | :--- | :--- | :--- |
| Conductor | 1 | Starts each tick, collects every service's "done", reassigns a dead worker's shards | Exists, but does about 9 jobs | Strip it to those 3 jobs |
| Coordinator | Not stated | Starts service copies, places shards on workers | None; the conductor starts processes | New service; take over spawning and shard placement |
| Workers | Many | Simulate their shards' ships in the two-step tick; swap slices | Exist; ships fixed per round by pilot number; 2-worker restore limit | Shards as the unit, small by default; movable; any number of workers |
| Visibility services | Many | Work out who can see whom; bitmaps sent early | None (visibility filtering shelved) | Build them (M7) |
| Collision services | Many | Collision detection off the workers | None; workers do hits themselves | Owner said no earlier; confirm whether that still stands |
| Validators | Many, stateless | Check inputs from the raw-inputs stream; pass on valid ones | None; the conductor takes and checks commands | Build them (M2) |
| Gateways | Many (a few hundred players each) | Connect players; inputs in; packed frames out (fan-out) | One gateway; merges slices | Run several copies; bit-pack frames later |
| Inputs store | 1 store (Valkey "for now") | Latest input per ship, readable by any worker | Not built (decided: JetStream key-value, in memory) | Build it |
| Raw-inputs stream | JetStream | Durable queue of player inputs to validators | Not built; inputs go to the conductor | Build it with the validators |
| Recovery stream | JetStream | Last 8 slices per worker | Recorder process with its own database | Replace with the stream (8 per worker) |
| NATS message bus | Cluster | Carries everything | NATS (`nats-server.exe`) | Keep; turn on JetStream |
| Warm spares | Planned | Idle workers ready to take shards | None | Later (M4), off by default |

## Ours with no MassDrift equivalent (our gap-fill)
| Ours | Plan |
| :--- | :--- |
| Journal process, cargo service, money queue, mining tally | Become the ledger (M5); the stopgap code is frozen |
| Recorder | Replaced by the recovery stream |
| Weather service | Keep; one service, later |
| Services table and monitor | Keep (owner rule: every service reports its load) |

## Owner idea (2026-12-10): separate cargo, money and mining; shared hot log; archiver
- **Cargo, money and mining become separate services.** Each owns its own rules, can run as several copies (split by account) and never writes to disk itself.
- **All of them send value events to one "hot" log:** the most recent writes, used for recovery checks and anti-dupe checks. Each event carries a unique id (tick, worker, sequence), so a resend is recognised as a duplicate.
- **An archiver service** copies events older than X from the hot log into permanent storage.
- **Proposal: the hot log is a JetStream stream, not a disk-writer service we write ourselves.** JetStream already:
  - writes events to disk and confirms when they are stored;
  - drops duplicates by message id within a configurable time window;
  - keeps events for a configurable time or size, so this is the "last X seconds" area;
  - lets a recovering service, the archiver or an anti-cheat checker read back from any point;
  - runs as a cluster, and the log can be split by subject (for example by account range), so it does not become a single bottleneck.
- **This is our gap-fill**, because MassDrift does not show its economy. It reuses MassDrift's own tools (NATS and JetStream). Status: proposal, awaiting the owner.
