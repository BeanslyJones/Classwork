# Master index part 9 (group 9: handoffs_uploaded)

### docs/handoffs_uploaded/monitor_v3_1/README.txt
- Date: none (refers to the Dec 7 Build 55 recording)
- Kind: readme
- Summary: Usage, capture and limits of the standalone AMANN Monitor V3.1 NATS diagnostic dashboard, including optional trace capture and loopback live-broker mode.
- Authority for: how to run and read the Monitor V3.1 tool (usage, trace capture, limits)
- Status hint: current - tool readme for V3.1; line 10 states no live Build 55 NATS trace was verified.
- Decisions: none
- Handoff next steps: n/a (not a handoff)

### docs/handoffs_uploaded/archive_2026-11-29/06_Next_Agent/00_START_HERE.md
- Date: 2026-11-29
- Kind: handoff
- Summary: Master handoff entry point for the Nov 29 Amann Assault package, directing the next agent to stabilize the existing Mini MMO rather than build a new game.
- Authority for: none (pointer and priorities document; defers to Implementation_Plan.md and Playback_Decision_History.md)
- Status hint: partly superseded - its priorities and "latest playtest" state predate the Nov 29 hotfix retest and the Dec 7 engineering handoff; the preservation constraints still stand.
- Decisions:
  - Owner: modularity is the owner's highest architectural priority (line 4)
  - Owner: "Owner uses same browser profile/URL; do not clear local storage" (line 7)
  - Author-set, not owner-attributed: "do not build a new game"; preserve R15 GPU renderer, NATS BUS, two active simulation workers, APPLY/CALCULATE barriers (lines 3-4)
  - Author-set: AI off by default in MMO; update CHANGELOG.md and DECISIONS.md per change; quick tests under 2 min (line 4)
  - Author-set: do not delete databases or WAL/SHM (line 14)
  - Author-set: no new gameplay, launch FX or dynamic worker activation until stability (line 17)
- Handoff next steps: Read Implementation_Plan.md and Playback_Decision_History.md first (line 3). Apply the hotfix only to a test copy and preserve originals (line 7). Owner must provide a consistent stopped copy of the coordinator DB with companion DBs and WAL/SHM, protecting tokens (line 14). Immediate priorities (line 17): restore telemetry, matched baselines, lossless proposal benchmark, verified non-destructive migration, reduce synchronous I/O, worker-local history experiment, crash/zero-player/concurrent settlement certification, safe supervisor. Unverified: older 2026-11-28 master ZIP, live 2.4 GB DB, verbatim Nov 28 chat (line 20).

### docs/handoffs_uploaded/archive_2026-11-29/06_Next_Agent/Playback_Decision_History.md
- Date: 2026-11-28 to 2026-11-29 (times UTC per the doc)
- Kind: decision log
- Summary: Reconstructed (not verbatim) digest of the Nov 28-29 owner discussion on deterministic playback, worker-local history recording and attempted-input retention.
- Authority for: owner decisions on game-state recording, history recording placement and attempted-input retention (Nov 28-29, 2026)
- Status hint: current - reconstructed digest; the Nov 28 Bible addendum records the same direction and parks the topic (addendum line 98).
- Decisions:
  - 2026-11-28 19:35 (line 4): owner PROPOSED deterministic playback from tick plus changed actions/events; determinism must be tested, not assumed (proposal, not accepted decision)
  - 19:42 (line 5): owner accepted a low-priority legacy recorder; deferred compression on server storage; server-first; client processing only if safe, anonymous public data
  - 21:58 (line 6): each worker retains independent history/checkpoints; master history may link separate streams instead of a merged physical file
  - 22:11 (line 7): history recording happens after conductor approval; records go to history workers; conductor not burdened with archive processing; incomplete/aborted attempts preserved distinctly; durable recovery before approval as needed
  - 23:44 (line 8): attempted input, including rejected input, must be retained to spot hacks/automation; gateway ingress before validation; reconciled counts
  - 2026-11-28 23:57 and 2026-11-29 00:04 (line 9): accepted worker-local recording, deferred compilation, complete recorded simulation information, timestamps/causal order, provenance/economic records; deletion only of verified redundant copies; client assistance deferred and untrusted
- Open proposals: none marked as awaiting owner
- Handoff next steps: n/a (not a handoff)

### docs/handoffs_uploaded/archive_2026-11-29/06_Next_Agent/EGM_2026-11-29.md
- Date: 2026-11-29
- Kind: review/report
- Summary: Manual (not independently executed) EGM synthesis of Nov 29 findings across server performance, history, bus, recovery, MMO, economy, ops and UI, with direction for each.
- Authority for: none (synthesis of reviewer perspectives; source reviews are the Nov 26 EGM and Nov 28 addendum)
- Status hint: historical - Nov 29 synthesis; the Dec 7 handoff supersedes its performance figures and priorities.
- Decisions: none (owner decisions are not stated; lines 4 and 15 "keep 2 workers / no rewrite" and line 19 "do not re-open settled gameplay decisions" are reviewer recommendations)
- Handoff next steps: n/a (not a handoff)

### docs/handoffs_uploaded/archive_2026-11-29/06_Next_Agent/Implementation_Plan.md
- Date: none (lives in the 2026-11-29 archive)
- Kind: handoff
- Summary: Ordered stabilization plan (steps 0-6), acceptance gates and deferred game-decision backlog for Mini MMO V1, written when the owner asked for stabilization over new features.
- Authority for: stabilization order and acceptance gates for Mini MMO V1 (Nov 29); the deferred game-decision backlog as recorded there
- Status hint: partly superseded - the Nov 29 hotfix has since been applied to a test copy and the Dec 7 handoff sets a later P0-P3 order; the deferred backlog stands as written.
- Decisions:
  - Owner: asks for stabilization, not a new game (line 1)
  - Recorded game decision (deferred backlog, line 31, undated): seven tabs Home, Hangar, Market, Manifest, Contracts, Fleet, Descent; rust planet radiation behind pages
  - Recorded game decision (line 31): four immiscible radiation types, efficiency 100% matched, adjacent -33%, opposite -66%; artificial field halves wrong-radiation penalty (numerical reconciliation outstanding)
  - Recorded game decision (line 31): Circular Drop on planet, ready gate in initial lobby, Rook one possessed ship at a time, authorized rear docking, dropship total 10 energy/s
  - Recorded game decision (line 31): dynamic workers and NATS topology viewer deferred
  - Doc rule (line 31): newest explicit owner decision wins only on the matching topic
  - Author-set, not owner-attributed: target 75 ms tick is a target, not a guarantee (line 27); never claim live DB migration until owner tests actual data (line 13)
- Handoff next steps: Step 0 freeze and reproduce (line 3-4). Step 1 restore observation: perf pages, routes, all process metrics (line 7). Step 2 offline codec comparison (line 9-10). Step 3 lossless proposal storage and migration (line 12-13). Step 4 reduce durable critical path (line 15-16). Step 5 worker-local history experiment, off by default (line 18-19). Step 6 ops and gameplay certification: stale lock handling, Windows launcher test, browser direct Descent, bay authorization, UI removals, dashboard links (line 21-22). Acceptance gates at lines 25-28 (not yet verified).

### docs/handoffs_uploaded/archive_2026-11-29/02_Reference_Documents/Amann-Orbital-Persistence-Review.md
- Date: none (evidence from Nov 27 source and a Windows playtest save)
- Kind: review/report
- Summary: Preliminary source- and save-based review of the orbital loop, proposing timestamp/identity contracts and failure cases to settle before screen integration; no run was performed.
- Authority for: none (proposals only, not implemented)
- Status hint: historical / source material - explicitly a preliminary review; proposals not implemented (line 7).
- Decisions: none
- Open proposals: lines 7-32 (timestamp/identity contract, concurrent sales, ship switching during ascent, zero surface players, refit, MMO vs Circular Drop scope, weather/window/destination, mercenary orders, shared history privacy, first integration gate). Reviewer proposals, not marked as awaiting the owner, so not listed as decisions.
- Handoff next steps: n/a (not a handoff)

### docs/handoffs_uploaded/archive_2026-11-29/02_Reference_Documents/Plan Amann Assault Review.txt
- Date: none
- Kind: readme
- Summary: Despite its name, this 8-line file holds Windows setup steps for running npm install in the Classwork folder and starting START_CIRCULAR_EXTRACTION_TEST.bat.
- Authority for: Windows npm setup for the Classwork test launcher
- Status hint: current - setup instructions; the file name does not match its content.
- Decisions: none
- Handoff next steps: n/a (not a handoff)

### docs/handoffs_uploaded/archive_2026-11-29/02_Reference_Documents/Hotfix_Docs/HOTFIX_TEST_RESULTS.txt
- Date: none (hotfix of 2026-11-29 per READ_FIRST_HOTFIX.txt)
- Kind: review/report
- Summary: TAP log of 43 Node tests, all passing, for the Mini MMO V1 performance hotfix (run on Linux Node 22.16.0, 15.4 s).
- Authority for: test evidence for the hotfix's local Node tests only
- Status hint: historical - local Linux test run; the hotfix notes say Windows and browser-to-server retests were outstanding.
- Decisions: none
- Handoff next steps: n/a (not a handoff)

### docs/handoffs_uploaded/archive_2026-11-29/02_Reference_Documents/Hotfix_Docs/READ_FIRST_HOTFIX.txt
- Date: 2026-11-29
- Kind: readme
- Summary: Install and validation steps for the Mini MMO V1 hotfix, with the warning that it does not compress or prune coordinator.sqlite.
- Authority for: hotfix install procedure and its stated limits (Nov 29)
- Status hint: historical - Nov 29 hotfix; the live browser retest (including redeploy failure) was outstanding at the time.
- Decisions:
  - Author-set, not owner-attributed: do not delete the world, coordinator.sqlite or its WAL/SHM (lines 2, 11)
  - Author-set: stop play before free space reaches the 2 GiB guard (line 11)
  - Author-set: lossless proposal storage and idle-world scheduling need a separate verified change; no new effects or dynamic workers before performance verification (line 11)
- Handoff next steps: n/a (not a handoff). Outstanding per line 9: browser-to-server live retest including the reported redeploy failure; Windows measurement.

### docs/handoffs_uploaded/archive_2026-11-29/02_Reference_Documents/Amann_Assault_Bible_Addendum_2026-11-28_History.md
- Date: 2026-11-28
- Kind: design
- Summary: Game Design Bible addendum on history sidecar, authoritative persistence and input audit, recording the owner-approved investigation direction (implementation deferred) and the permanent input-audit requirement.
- Authority for: direction on history recording, lossless history, attempted-input audit and deferred compiler (investigation only; not an implementation)
- Status hint: current - parked; line 98 says no code changes are requested at this stage.
- Decisions:
  - Owner-approved investigation direction; implementation deferred; not authorization to change live simulation or remove durability (line 5)
  - Owner requirement: preserve complete recorded simulation history and attempted inputs, including rejected commands; do not equate compact summaries with complete recordings (line 12)
  - Owner requirement: delete only redundant temporary data after durable verification; keep provenance, ownership, cargo, credits, transactions protected (line 13)
  - Owner requirement: investigate worker-local recordings, deferred compilation and lossless encodings; experimental services modular, independently controlled, off by default (line 14)
  - Owner requirement: world services and outstanding economic work continue with zero players; no player-count-based deletion or session wipe (line 15)
  - Owner: implementation and client-assisted processing deferred until the owner returns to the topic (lines 9, 16)
  - Owner-approved direction: modular recording investigation, lossless history and attempted-input preservation, deferred compiler, permanent results, no gameplay rewrite (line 96)
  - Owner: topic is parked; no code changes requested at this stage (line 98)
  - Author-set, not owner-attributed: input audit is a permanent design requirement (lines 76-78); no automatic lossy retention approved (line 74); feature flags off by default (line 92)
- Open proposals (awaiting owner, line 96, explicitly unapproved defaults): segment size/time, checkpoint intervals, codec, replication topology, resource thresholds, replay format, retention/privacy policy, client job interface details
- Handoff next steps: n/a (not a handoff). Next time the topic resumes (line 98): run the read-only offline benchmark on the existing session fixture first.

### docs/handoffs_uploaded/archive_2026-11-29/04_History_Evidence/Pasted text.txt
- Date: none (Nov 28 diagnostic session per the addendum)
- Kind: transcript/source
- Summary: PowerShell transcript of tools/history/history.cjs, the read-only history sidecar that reads coordinator.sqlite and journal.sqlite and gzip-archives proposals.
- Authority for: none (source snapshot; the file is not a verified copy of the installed tool)
- Status hint: source material - pasted copy; the Nov 28 addendum and Implementation_Plan say the installed tool must not be assumed identical.
- Decisions: none
- Handoff next steps: n/a (not a handoff)

### docs/handoffs_uploaded/Amann_Assault_Engineering_Handoff_2026-12-07.md
- Date: 2026-12-07
- Kind: handoff
- Summary: Engineering handoff for Build 55 (Master 55) and Monitor V3.1 covering measured bottlenecks, the modular/scalable target architecture and a P0-P3 staged plan, with no source changes made.
- Authority for: Build 55 performance evidence (Dec 7 session) and the proposed P0-P3 modular/scalability sequence; Monitor V3.1 requirements
- Status hint: current - latest handoff; all architecture items are proposals, not implemented.
- Decisions:
  - Owner requirement: modularity and scalability; placement on core, process or machine must be configurable, not embedded in subsystem logic (line 5)
  - Author-set, not owner-attributed: preserve gameplay, ownership and recovery semantics; no single unmeasured rewrite (line 5)
  - Author-set: critical validation, proposal durability, commit decision and economy guarantees stay on the authoritative barrier until a tested replacement is proven equivalent (line 67)
  - Author-set: no speculative authority deployed without owner approval and tests (line 85)
  - Author-set: create a new branch/build only after the owner authorizes code changes (line 93)
  - Author-set: instrument P0 in a separate build with CHANGELOG and DECISIONS entries (line 95)
  - Author-set: P3 is a later proposal, not authorization to rewrite gameplay or introduce adaptive ownership now (line 97)
- Handoff next steps:
  - P0 (lines 71-75): trace-off baseline first; nested validation and journal timing split; trace correlation and per-listener queue instrumentation; loopback NATS benchmark
  - P1 (lines 78-80): restoration constructor avoiding 2,048 temporary projectile slots per tick; profile manifest generation; regression and fault-injection tests
  - P2 (lines 83-85): validator interface; persistence interface with single ordered writer; separate archival and shadow validation from critical path
  - P3 (lines 88-90): versioned shard assignments replacing two-shard assumptions; adaptive interaction sharding; 8/32/128/512/1000+ ship tests
  - Acceptance gates (lines 94-97): run actual V3.1 trace on a disposable session; compare local and distributed modes; target p95 below 75 ms without claiming improvement before test
  - Immediate next action (line 99): hand the document and archives to the implementer and ask for P0 instrumentation, a small trace run and a nested timing report, not a wholesale redesign

### docs/handoffs_uploaded/README.md
- Date: 2026-12-11 (added date)
- Kind: readme
- Summary: Index note stating which uploaded handoff and reference files were added to the repo on 2026-12-11 and what each covers.
- Authority for: none (index of the uploads folder)
- Status hint: current
- Decisions: none
- Handoff next steps: n/a (not a handoff)

## Coverage
- docs/handoffs_uploaded/monitor_v3_1/README.txt - read in full (12 lines)
- docs/handoffs_uploaded/archive_2026-11-29/06_Next_Agent/00_START_HERE.md - read in full (20 lines)
- docs/handoffs_uploaded/archive_2026-11-29/06_Next_Agent/Playback_Decision_History.md - read in full (15 lines)
- docs/handoffs_uploaded/archive_2026-11-29/06_Next_Agent/EGM_2026-11-29.md - read in full (19 lines)
- docs/handoffs_uploaded/archive_2026-11-29/06_Next_Agent/Implementation_Plan.md - read in full (31 lines)
- docs/handoffs_uploaded/archive_2026-11-29/02_Reference_Documents/Amann-Orbital-Persistence-Review.md - read in full (34 lines)
- docs/handoffs_uploaded/archive_2026-11-29/02_Reference_Documents/Plan Amann Assault Review.txt - read in full (8 lines; content is npm setup, not an Amann review)
- docs/handoffs_uploaded/archive_2026-11-29/02_Reference_Documents/Hotfix_Docs/HOTFIX_TEST_RESULTS.txt - read in full (274 lines)
- docs/handoffs_uploaded/archive_2026-11-29/02_Reference_Documents/Hotfix_Docs/READ_FIRST_HOTFIX.txt - read in full (11 lines)
- docs/handoffs_uploaded/archive_2026-11-29/02_Reference_Documents/Amann_Assault_Bible_Addendum_2026-11-28_History.md - read in full (98 lines)
- docs/handoffs_uploaded/archive_2026-11-29/04_History_Evidence/Pasted text.txt - read in full (65 lines)
- docs/handoffs_uploaded/Amann_Assault_Engineering_Handoff_2026-12-07.md - read in full (99 lines)
- docs/handoffs_uploaded/README.md - read in full (7 lines)
