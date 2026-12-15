> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Amann Assault — Game Design Bible Addendum
## Distributed History, Persistence & Input Audit
**Date:** 2026-11-28  
**Status:** Owner-approved investigation direction; implementation deferred.  
**Scope:** History sidecar, authoritative persistence, input audit, deferred compilation and experimental worker-local recording. Preserve the R15 gameplay baseline, GPU renderer, two-worker architecture, conductor APPLY/CALCULATE barriers and NATS bus. Do not interpret this addendum as authorization to change the live simulation or remove existing durability guarantees.

## 1. Executive decision (Elephant-level review)

The objective is to eliminate redundant storage and avoid concentrating optional history processing on the conductor, without intentionally losing recorded simulation information or attempted player inputs. Historical recording is a first-class modular subsystem, independent of live recovery and economic authority. Each trusted service should be able to record its own authoritative perspective; a separate compiler should reconstruct a unified, verifiable history when resources permit. This is an experiment, not an approved replacement for the current commit protocol. Client-assisted processing is deferred; the future job interface may support it, but clients are untrusted and must never receive secret simulation or private player data.

### Owner requirements established in discussion
- Preserve complete recorded simulation history and attempted inputs, including rejected commands, for replay, debugging and anti-cheat. Do not equate compact summaries with complete recordings.
- Preserve historical results, errors and performance trends; delete only redundant temporary data after durable verification. Keep component provenance, ownership, cargo, credits and transactions protected.
- Investigate independent worker-local recordings, deferred compilation, and alternate lossless encodings. Keep experimental services modular, independently controlled, and off by default until validated.
- World services and outstanding economic work must continue to be valid with zero players on the surface; no player-count-based deletion or session wipe.
- Defer implementation and client-assisted processing until the owner returns to this topic.

## 2. Evidence from the existing session

Source: owner-supplied Windows PowerShell diagnostics and `tools/history/history.cjs` inspection in the November 28 discussion. Session: `circular-extraction-16826-18573`; round ID `7648bc72-b957-4e4c-8424-445b5cfad29f`.

| Observation | Measured value |
|---|---:|
| Coordinator database | 3,605,020,672 bytes (3.36 GiB) |
| Verified gzip of coordinator database | 222,054,981 bytes (211.77 MiB; 93.84% smaller) |
| Compact history output, reported by guard | 4,209,621 bytes (~4.01 MiB) |
| Compact output files | 849 archive files, 850 index files, zero raw/spool files |
| Coordinator proposals | 6,788 |
| Journal attempts / archive cursor | 6,789 / 6,788 |
| Last attempt | 6,789: no decision, worker ack, delivery or receipt |
| Last five sampled proposals | ~525 KB each, ~474 KB checkpoints (~90.4%) |
| WAL at inspection | 0 bytes |

The final unfinished attempt explains the repeated `captured: 0` output. The compression hash matched the original coordinator database. This verifies that gzip retained its bytes, not that every relevant input was originally captured or that a coordinator backup alone reconstructs the entire game. Compact mode retains selected fields and checkpoints every 100 ticks (plus the first), not all fields of every proposal. It reads coordinator and journal, not cargo directly. Existing code verifies gzip against raw hashes before removing raw segments; its `once` command executes one cycle, not an entire offline drain. The original deletion was discussed but not confirmed. No new benchmark or fault-injection test was run for this addendum.

## 3. Proposed architecture (Goldfish-level review)

| Authority / module | Record of responsibility |
|---|---|
| Gateway / input audit | Received attempted commands before validation; admission, rejection, ordering and identity correlation |
| Validation | Decisions, reasons, rule version, accepted/transformed command linkage |
| Conductor | Allocations, ownership epochs, APPLY/CALCULATE barriers, COMMIT/ABORT, proposal hashes, receipts, global causal order |
| Simulation shard | Owned entity state, applied inputs, RNG state, local outputs, cross-shard claims and received dependencies; proposal vs committed status |
| Weather | Planetary/regional/local update versions, tile activation and retirement, seeds and relevant sampled fields |
| Economy / cargo | Immutable transaction receipts, component custody, ownership, balances and settlement records |
| History sidecar / compiler | Read local sealed segments; reconcile, reconstruct, compress, index, verify and export |
| Ops / metrics | Per-service utilization, backlog, available storage, recording gaps, health, failures and operator decisions |

Record cross-worker messages once in an authoritative stream where possible, and link sender/receiver observations by message ID and content hash. Do not discard differences in what each worker observed. Record ownership handoffs with old/new shard, epoch, effective tick and state hash; ensure neither omissions nor double ownership. The compiler must not invent missing events or use timestamps alone to impose causality. Preserve both attempted and applied state, including aborts, retries and incomplete final attempts. Global fields must have an identified authority; shard recordings alone cannot reconstruct shared economy, weather, collisions or global ordering.

### Common record envelope and segment interface (proposed)

- Schema version, build/content/config hashes, world/round ID, service and instance ID, shard/ownership epoch, tick, attempt, phase, source sequence, message/correlation/causal IDs, UTC server receipt time and monotonic local clock. Client timestamp is untrusted and separately labeled. Record clock uncertainty and restarts.
- Payload type, encoding version, data hash; immutable segment ID, sequence range, predecessor hash, record count, compressed/uncompressed bytes, classification, expected producer and commit coverage.
- Lifecycle: OPEN -> SEALED -> DURABLE -> COMPILED -> VERIFIED -> REDUNDANT_COPY_ELIGIBLE. Failures retain source, identify gaps and expose alarms. Publish lightweight segment notices and health to the bus; avoid duplicating entire snapshots on NATS just for archiving. Use bounded queues, idempotent jobs, leases, retries and versioned manifests. Acknowledge durable receipt only after flush and manifest publication. Recovery must handle stale leases and duplicate notices.
- A unified history can be a verified manifest referencing independent compressed streams; avoid generating another full merged copy unless requested. Merge lazily for replay or queries. Index by tick, entity, player, transaction and service; retain periodic seek points for random access.

## 4. Review from all sides: major risks and controls

| Risk | Required mitigation / validation |
|---|---|
| Local worker disk dies or worker is replaced | Worker-local only is not a sufficient durability guarantee. Replicate/transfer authoritative records to trusted durable storage; verify before retirement. Fault-test loss of host and restart. |
| Recording blocks gameplay | Isolate I/O, serialization and compression; cap CPU, memory, disk and bus budgets. Compare conductor and worker p95/p99 tick latency, barrier timing and client FPS to unchanged baseline. Same-machine workers still contend for shared disks and cores. |
| Compiler falls behind for hours | Bounded spool, backlog age and time-to-full alerts, preemptible jobs and trusted auxiliary workers. Reserve capacity to drain. Never silently overwrite unarchived required records; surface degraded status or controlled pause/admission restriction according to policy. |
| Low disk, laptop sleep or abrupt kill | Atomic segment writes, durable manifests, resume cursors, verification before cleanup, and incomplete-record reporting. Offline mode distinguishes complete, incomplete tail, gap, waiting and storage pause; no infinite zero loop. |
| Replay diverges | Preserve seeds, versioned code/config/content, inputs, ordering and external results; verify every original committed checkpoint and all required event streams. Test different machines, floating-point behavior and worker ownership changes. Do not rely on deterministic replay alone until proven. |
| Cross-shard ownership or weather transition lost | Test handoff during combat and weather tile startup/retirement, cross-shard damage, reconnect, worker replacement and zero-player idle/resume. |
| Authoritative recovery weakened | Existing conductor commit protocol remains unchanged until replicated recovery has passed kill/restart tests at every commit boundary. History may be asynchronous; crash recovery and financial durability cannot simply wait for spare CPU. |
| Compromised logs or malicious client output | Trusted source authentication, restricted write access, tamper-evident segment chains and protected manifests; verify remote job outputs against trusted source. Hashes alone do not prove completeness or origin. |
| Input flooding / storage denial of service | Record application-level attempts including rejected and rate-limited commands with strict input bounds. For abusive oversized traffic, retain metadata, sizes, reason, digest and bounded evidence; explicitly count omissions. Do not promise unlimited malicious payload retention. |
| Privacy or hidden-information leak | Encrypt at rest/in transit, role-scoped views, separate identity mapping, no secrets or credentials in logs. Pseudonyms alone do not hide movement, coordinates, timing or inventory. Define production access, retention and legal/privacy exceptions before deployment. |
| Bad anti-cheat inference | Retain evidence, network jitter, reconnects and server timing. Patterns are signals, not automatic proof of cheating; independent validation and review before punitive actions. |
| Deletion / wrong session | Source identity and round manifest, source coverage and archive checksums, verify restoration, protect active DB/WAL and persistent cargo. Keep independent backup before destructive cleanup. |
| Audit of the whole game overwhelms storage | Separate permanent game/economic history, lossless recording tiers and derived summaries. Measure capacity per hour/day and expected concurrency. No automatic lossy retention policy approved here. |

## 5. Input audit — permanent design requirement

Capture authenticated application-level attempts at ingress, not merely commands accepted by the conductor. Record exact received bounded payload or canonical command representation plus raw encoding where meaningful; player/session ID, possession context, sequence, server receipt time, client claimed time, validation outcome and rule version, rate-limit outcome, duplicate/replay flag, rejection reason and linked applied action. Include malformed, stale, out-of-order and rejected attempts; unauthenticated traffic gets bounded security telemetry without exposing credentials. Use ingress counts and reconciliation to detect missing records. Record attempted input even when a round is paused or the surface is empty if the gateway receives it. Never accept a client's own log as the authoritative evidence. Existing recordings cannot recover inputs that were never collected.

## 6. Experimental plan (not yet run)

1. Establish read-only source fixture: verified gzip coordinator, matching journal/cargo and versioned code/config. Verify source identity, table ranges, counts and final incomplete attempt. Keep original or verified backup independent of experiment output.
2. Benchmark GZIP levels, Zstandard levels, binary serialization with exact reconstruction, independently compressed blocks, content-addressed deduplication and full checkpoint plus exact deltas at 10/30/60/100 ticks. Test streaming, random seek and restoration. Existing compact archive is a lossy comparison/control, not eligible as sole full-history archive.
3. Partition the same recorded data into simulated per-worker streams and global streams. Compile them into a verified manifest and compare all required fields and original proposal hashes. Record schema loss, incomplete/aborted attempts, duplicate/missing segments. Re-serialization must preserve original byte representation where original hashes require it, or explicitly validate a versioned canonical form in addition.
4. Test resource-aware compiler, trusted helper scheduling, bounded storage, pause/resume, interruption and host failure. Start small to respect available space; stream from compressed source where possible or use another drive for SQLite restore. SQLite random access may require a restored file; do not assume gzip is directly queryable.
5. Controlled live two-worker test: baseline with history off, current recorder on, candidate recorder on. Same seeded fixture, normal and burst commands, rejected inputs, reconnects, cross-worker handoff, zero-player extraction/sale, and crash at each durability boundary. Capture attempted inputs at gateway and reconcile against independent test generator counts.
6. Only after all prior gates, investigate trusted remote helpers and then optional client jobs. Use public or already disclosed data only, opt-in, resource caps, job leases, expiry, independently verifiable results, and server fallback. Do not offload secret live state, private economics, input audit, anti-cheat decisions or authoritative recovery. Compare transfer and verification costs against server-only compression; abandon if net benefit is not demonstrated.

### Measurements and release gates
- Report bytes per tick/hour, compressed and temporary peak bytes, encode/decode throughput, p50/p95/p99 tick and barrier times, client FPS, per-core utilization, memory, disk I/O, bus bytes, queue age, CPU time and recovery/seek duration. Use matched baseline runs and repeatable fixture versions; exact performance budgets to be owner-approved after measurement.
- Zero unexplained missing, duplicate or reordered required events; all committed proposal/state hashes match; attempted-input counts reconcile, including rejections; unfinished attempts are retained as such. Economy balance and component custody invariants hold across failure and replay. Restore from independent backup, including interrupted compaction, before any source deletion.
- Feature flags off by default; independent launch/stop/health controls; rollback to current recorder. No modifications to gameplay/R15 or production durability until gates pass and owner authorizes rollout. Update CHANGELOG.md and DECISIONS.md for implementation changes; keep a quick smoke test under two minutes plus longer separate benchmark/fault tests.

## 7. Backlog and decisions still open

Approved direction: modular recording investigation, lossless history and attempted-input preservation, deferred compiler, permanent results, no gameplay rewrite. Suggested but unapproved defaults: segment size/time, checkpoint intervals, codec, replication topology, resource thresholds, replay format, retention/privacy policy and client job interface details. Do not treat suggested defaults as fixed gameplay rules.

Next time this topic resumes: implement the read-only offline benchmark first, using the existing session fixture. Retain its results and compare approaches before changing live recording. This topic is now parked; no code changes are requested at this stage.
