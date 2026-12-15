> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# MassDrift bible vs our reference and roadmap, 2026-12-09

The bible is Grok's write-up of 11 videos, the website and legal pages. It is a SECONDARY source. The transcript-based reference is PRIMARY, and where they disagree the transcripts win. Only files were read; no code.

## 1. What the bible adds to the reference's "Not stated" list

| Item | Bible says (video) | Verdict |
| :--- | :--- | :--- |
| Tick rate | "400 ms server tick, 2.5 ticks a second" (ep.2, HUD) | Agrees with transcripts. They give only "400 milliseconds" in passing. |
| Shard count and rule | "72 player shards, shipID mod 72" (no video named) | Conflicts. Transcripts say 72 is "let's say", an example. `mod 72` is new, unverified. |
| Ledger, economy | "Not shown in any source found" | Agrees: still silent. |
| Persistence | Trailer says "persistent, uninterrupted universe"; "mechanism is not shown"; workers' state goes to an in-memory stream | Agrees: no answer. |
| Accounts | Account service with 2FA, hosted on Google Cloud London; account DB unnamed (privacy policy) | New, unverified. Not game architecture. |
| Gateways | "QUIC edge, sessions... a few hundred players each"; a Hetzner proxy sits in front | "A few hundred" agrees. QUIC and proxy are new, unverified. |
| Gateway assignment, count | Not stated | Agrees: still open. |
| Hand-off detail | Conductor sees missed ACKs, then a survivor takes over from the latest committed state; ships flash one tick; shards return "after 150 ticks (about 60 s at 400 ms, my arithmetic)" and only after the original worker has been up about a minute (ep.3) | Agrees. The 60 s figure is Grok's sum and assumes 400 ms. |
| Live move, double failure, conductor death, timeout | Not given | Agrees: still open. |
| Coordinator | "Creates the streams; tracks which pods are alive; load and config" | Partly new, unverified. Transcripts say only spin-up, load and config. Liveness stays with the conductor's ack timeout. |
| Conductor scaling | "Singleton tick metronome" | Agrees. |
| Recovery stream | "Newest 8 slices per shard topic" (loc, state, salvo); kept in memory, survives a pod restart but not a NATS restart | Conflicts on "per shard topic". Transcripts say 8 slices per worker. The in-memory note is new, unverified. |
| Intents store | "Flight intents, entity registries" in Valkey | Intents agree. "Entity registries" is new, unverified. Grok spells Valkey; the transcripts say "Valky". |
| Validator output | `validated.input.shard.N`, sent only to the owning worker | Consistent with the transcripts. The subject name is new, unverified. |
| Input timing | "Input in tick N is processed in tick N+1" (ep.2) | New, unverified. The reference lists this as not stated. |
| Visibility timing | Bitmaps built through tick N+1 are used in tick N+2, Phase 2 | New, unverified. |
| Spatial structure | Visibility "BVH"; collision "sweep-and-prune" (the ep.1 roadmap slide, as promised topics) | New, unverified. Promised, not shown. |
| Collision | Pods sweep every pair one tick ahead; each pair resolved once; workers apply impulses in Phase 2 | Phase 2 impulses agree. The sweep detail is new, unverified. |
| Wire format | 32-bit ID word, 64-bit position word of 21-bit offsets, 15 precision levels, 12-16 B per ship; 225 down to 82 Gbps | Agrees with the fan-out summary. The bit layout and ladder are new, unverified. |
| Client | Godot 4.7 C#; interpolation fill about 440-453 ms; prediction of own ship not stated | New, except prediction (agrees: unstated). |
| Server language | "Never shown" | Agrees: unstated. |
| Largest test | 12,000 simulated (ep.2 narration); 8,825 at 400 ms on a 3-node ARM cluster | 12k agrees. 8,825 is new, unverified. |
| 8,000 test | Clip shows a 900 ms tick, not 400 ms | Conflicts with the transcript claim of zero time dilation at 8,000. Bible flags it itself. Transcripts win. |

## 2. Compare and contrast

| Topic | MassDrift (bible + reference) | Ours (build 66 + roadmap) | Verdict | Action |
| :--- | :--- | :--- | :--- | :--- |
| Tick length | 400 ms | 75 ms | Different | State and justify in the hand-off brief; keep it a setting |
| Conductor | One; ticks, acks, ack-timeout reassign | Same target, but about nine jobs today | Gap | Steps 5-6 |
| Coordinator | Spin up, load, config (liveness is bible only) | Planned split into several small services | Different (gap-fill) | Conformance says start with one coordinator run as copies; align the glossary |
| Shards | By player; 72 is an example | Small cells (5-10 pilots); count and size are settings | Different (owner approved) | Keep; the assignment rule is ours |
| Placement | Not stated | `balance`; `gravity` | Gap-fill; `gravity` is drift | Drop `gravity` |
| Slice swap | Full all-to-all swap | Full swap on the clock tick; JSON slices | Same | Measure bytes and parse time at step 5 |
| Client packets | Packed 12-16 B per ship, per-viewer | JSON frames | Gap (deferred) | Use as a target only after measuring |
| Recovery stream | Last 8 slices per worker | Same, per worker | Same | Ignore the bible's per-shard topic |
| Takeover and return | Conductor reassigns; load from stream and intents; return about 150 ticks or 1 min | Planned steps 3-4, 8; restore needs 2 workers | Gap | Step 4 removes the 2-worker limit |
| Live move | Not stated (Kubernetes "live shard moves") | Same path as takeover | Our gap-fill | Keep the simple version |
| Validators and inputs | Stateless; raw inputs stream | M2; conductor does intake now | Gap | Step 6 |
| Gateways | Many; a few hundred players each | N gateways planned | Gap | Step 7 |
| Visibility, collision | Pods with parity rule; whole tick window | M7; collision undecided | Gap | Decide collision at step 7 |
| Persistence, ledger | Silent (the bible confirms) | Ledger M5, recorder | Our gap-fill | Owner sign-off first |
| Spares | Planned, not built | Setting, off by default | Same | Step 8 |
| Scale proof | 12k bots, home lab | 16-pilot virtual run | Gap | Step 1 |

## 3. Bible section 10 ("Our build"): Grok's advice, not MassDrift

**Summary.** Step zero asks whether you need 16,000 in one fight, since spatial zones plus area-of-interest are cheaper otherwise. A seven-phase build order follows: a single process with 1,000 bots; gateways and validators split off over NATS; two workers, then three machines; visibility and collision pods; JetStream recovery and kill drills; the bandwidth layer; real clients last. Component advice: low tick (2-10 Hz), NATS core plus JetStream, Valkey off the hot path, UDP/QUIC transport, Rust/Go/C++ servers, Kubernetes with pinned cores, Postgres with periodic flush, and per-tick and per-gateway observability. It says nothing is started.

**Matches our rules:**
- Copy MassDrift: it labels "known" items apart from advice.
- Two-phase tick, NATS plus JetStream, warm spares and conductor reassignment follow MassDrift.
- Workers never touch a database inside the tick, which fits "value goes to the ledger".
- Observability fits the Services table and the no-bottleneck rule.
- A low tick that is measured fits "no hard-coding".

**Conflicts or extras:**
- Zones are not MassDrift, which rejects zones. Ignore.
- "Gateway area-of-interest culling first" departs from MassDrift's line-of-sight pods. Conformance already marks interest filtering as drift until measured.
- Postgres with periodic flush is not MassDrift. It also sits badly with our open "trades in one atomic save". Treat it as a candidate for the ledger design, not a decision.
- Rust/Go/C++ is advice for a language MassDrift never names. Do not rewrite.
- A seven-phase build order does not match our milestone order, which starts further along (M1 done).
- QUIC may not suit a browser client. This is my inference; check it.
- It is silent on small shards and on one conductor with replicated services.

## 4. Roadmap changes (max 8)

- Add "tick length 75 ms vs 400 ms" to the justified-differences list in the step 3 brief.
- Keep the recovery stream per worker; note that the bible's per-shard topic is rejected.
- State that shard assignment and `balance` are our gap-fill; do not adopt `mod 72`.
- Step 3 brief: say how inputs arriving during a move map to the next tick (bible: input in tick N is processed in N+1; unverified).
- Step 3 pass/fail: expected behaviour is a slowdown, a one-tick flash, then catch-up (agrees with transcripts).
- Step 5: use the 12-16 B vs 44 B per ship figures as comparison only; act on our own measured thresholds.
- Step 7: decide collision pods; both sources include them.
- Ledger: list Postgres and periodic flush as one candidate, pending owner sign-off.

**Add to the reference as "bible only, unverified":** `mod 72` rule; QUIC and a Hetzner proxy; Valkey "entity registries"; `validated.input.shard.N`; recovery stream kept in memory (and lost on a NATS restart); coordinator "creates streams, tracks liveness"; input N processed in N+1; bitmap timing; BVH and sweep-and-prune; wire bit layout and precision ladder; Godot client; 8,825 test; 2FA accounts; the 900 ms tick in the 8,000 clip (discrepancy).
