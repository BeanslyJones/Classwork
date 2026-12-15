# Session record: 2026-12-12 to 2026-12-13 (written 2026-12-15)

**Purpose.** A plain record of what was done in the working session, what the owner said, what went wrong, and where things stand. It is written so that a new session, or a person, can pick up without re-reading the chat. The owner's own words are quoted where they set a rule or pointed out a mistake.

**Branch.** `claude/affectionate-mendel-j26fdb`. Backup of the state at 2026-12-12: `claude/backup-2026-12-12` (`07b85fa`), plus a zip and a git bundle sent to the owner.

**Read first:** `docs/HANDOFF_2026-12-12.md`, section "Status 2026-12-13", and `docs/FIX_JOBS_MASSDRIFT_2026-12-13.md`.

---

## 1. Where things stand (short)

| Area | State |
| :--- | :--- |
| Steps 2 and 3 (settings; new server spine, builds 68–79) | Done. Builds 68–73 play-tested by the owner (low CPU, gameplay the same). Builds 74–79 are in `prototypes/spine/`. |
| Step 4 (test rig, builds 80–83) | Builds 80, 81 and 82 are merged. Build 82 was verified by the lead (ARC-097). **Build 83 is on hold** (ARC-101). |
| Build 83 (`claude/build-83`, `8509d4b`) | Builder's own report shows failures. Not merged. Its fix-up instructions (section 12 of `docs/BUILD_83_INSTRUCTIONS.md`) were **withdrawn** (ARC-101). |
| Fix jobs, backbone | A8 (`claude/fix-a8`, `8947dd2`) and M1–M4 (`fix-m1` `5e9d791`, `fix-m2` `272edb8`, `fix-m3` `e6fedc2`, `fix-m4` `2edb2a9`) are pushed by another agent. **None is verified or merged by the lead.** M5–M7 not started. |
| Async publishing (ARC-103) | Approved. Not started. |
| Performance testing | **None done** since the backbone work started. Held until the backbone is MassDrift's (ARC-101). |
| Tick | 75 ms, unchanged (ARC-102). Performance runs later at 75 and at 400 ms. |
| Journal | Many partitioned copies, not one writer (ARC-100). Not built. |

---

## 2. Owner's rules as they stand

Each rule is in the register or a memory note. Owner wording is quoted where it sets the rule.

1. **MassDrift first (PRC-017).** "If Massdrift has a method that's already been previously stated, let's use that way of doing things." Every mechanism is checked against the transcripts in `mini_mmo/research/massdrift_transcripts/`, and each check gives matches, differs or silent, with a quote. A "differs" needs a register row recording the owner's choice. Our own docs and gap-fill labels do not count as MassDrift.
2. **MassDrift backbone before performance (ARC-101).** "We are trying to achieve md performance for non Md backbone. It won't ever work." No performance or timing work until the backbone matches MassDrift.
3. **Tick 75 ms (ARC-102).** "I don't want to change it. I think we can do it." Compare at 400 ms later, after the backbone is fixed.
4. **Async publishing except value saves (ARC-103).** "Use async everywhere except to save what we specified." The hot log (money, items, cargo, receipts, ownership) and the shard map still wait for the store's confirmation.
5. **Journal is many copies (ARC-100).** "There will be a bottleneck of the only one."
6. **No hard-coded numbers.** Every number is a setting (`prototypes/shared/setting-defaults.js`), and new numbers are checked by `tools/check-new-numbers.js`.
7. **Frozen core rules.** Conductor does one job: start ticks, collect acks. Coordinator places. Workers do combat only. Worker changes need owner approval (CR-10).
8. **Long runs.** Anything over 5 minutes is the owner's to run.
9. **Instructions for other AIs.** Each job has a paste-ready prompt, its own branch, exact code locations, pass tests, and a report file. "You tell it where to push it all. Give it good instructions, not me."
10. **Register first, then docs.** Owner decisions go in `docs/DECISIONS_REGISTER.md` with an id, date and wording, and an `INDEX.md` row. `node tools/check-doc-index.js` must pass.
11. **Tell the owner the short answer first.** Keep replies short; don't pad with options the owner didn't ask for.
12. **Never run** `prototypes/02-combat/test.js` or `prototypes/03-architecture/bench.js` (bench overwrites a baseline file).

---

## 3. Timeline of the working session

Grouped by phase. Commit ids are on `claude/affectionate-mendel-j26fdb` unless noted.

### Phase A: settings, weather, builds 68–73
- Builds 68–73 done: one value per number, weather rates as runtime settings, client weather smoothing, sim numbers moved to data libraries, id-keyed ship store.
- Owner play test: weather looked different; local weather made no visible difference; regional and world weather matter most. Owner: "Low CPU usage."

### Phase B: step 3 spine, builds 74–79
- Plan written (`docs/STEP3_BUILD_PLAN_2026-12-12.md`). Owner approved (PRC-013).
- Decisions by the owner, recorded as ARC-076 to ARC-081:
  - Crash behaviour: "slow down, not skip." The world waits up to 3 ticks, then only the dead worker's slots resume from the last good tick. Nothing else rewinds.
  - Inputs keyed by slot. Message envelope. Tick time budget.
  - Listeners and consumer groups, "just do what MassDrift does."
- Owner answered: D3 (one-time commands follow the gun path), D5 (missed tick: check in every tick, as MassDrift does), D6 (coordinator starts and stops copies), D7 (CPU and memory read from the machine, as MassDrift's Kubernetes does), D8 (the one-line "still working" signal, kept).

### Phase C: step 4 harness, builds 80–83
- Plan `docs/STEP4_BUILD_PLAN_2026-12-12.md` (PRC-014).
- Virtual players must join through the real gateway, as real players do (PRC-015).
- Build 80 and 81 done with the rig. Build 81 was stopped midway by the owner ("Stop"). A WIP handoff was written; the work was later verified (see Phase E).
- Build 82 instructions written for another AI (`docs/BUILD_82_INSTRUCTIONS.md`). The other AI built it. Lead verification (see section 4). Merged as ARC-097.

### Phase D: ChatGPT's continuation, scrapped
- The owner uploaded a ChatGPT handoff with a 250-ship ladder and a cargo trial. The lead checked it and found the test code worked. It was **scrapped at the owner's request** (PRC-016), and a revert commit removed it, with no force-push.
- Retained from it, as findings only: the journal can save 128 of 250 deployment effects and then lose the receipt. This became the staged-deployment rule (VAL-101, ARC-100 context).

### Phase E: the plan and decisions for steps 5–12
- `docs/WORK_REMAINING_2026-12-12.md`: every build left, with pass tests. Build 82 fix-up list.
- Decisions recorded:
  - Hits: the hit ship's own worker applies the hits, the MassDrift way (PRC-017).
  - Cooldowns, ammo, heat and power tracked by the worker. Heat "like ammo" (owner).
  - Garage fit code: a layout code per ship, so ships load correctly.
  - Big deployments land in stages of 128 (VAL-101).
  - Drop gate: one gate, more when busy. Window 20 minutes open, 20 closed (SRT-102). The 20-second timer is dropped (SRT-101). Both are settings. Landing gives 20 minutes at the right edge, 1 minute at the left (SRT-105). Standard dropship only; atmo ships are faster, more fragile and cost more.
  - Radiation table 100/66/33 (owner). Heat on the worker (owner).
  - Boarding fully decided: ram heads and chains (BRD-102 to BRD-104), frigates carried by larger ships (SHP-106), downed/revive/drag and respawn (PLY-106), bio printer = respawn chamber (BRD-105), damage from inside (BRD-106), no AI defenders, blast doors and hacks (BRD-107), exosuits (BRD-108), capture by bridge hack and 5-minute reboot (BRD-109), gifts open world and sales through the market (ECO-104), tips (ECO-105), evacuation contract (CON-102), larger ships climb on their own power (SRT-107). Respawn formula with `printer.useWindowSec` 60 (BRD-110).
  - Players bring as many ships as their level allows, AI and drones included (PLY-105).
  - Scaling by timing: grow at 80% or sooner if a copy would fill before a new one is ready, shrink below 40% (ARC-095, ARC-096).
  - CPU pinning on by default (ARC-096), after the owner objected to it being off.
  - Memory streams for game-speed traffic, disk only for money and the map (ARC-098).
- Step 11 boarding instructions written (`docs/STEP11_BOARDING_INSTRUCTIONS.md`). Not yet buildable: needs steps 5–8.

### Phase F: build 83 and the fix jobs
- Build 83 instructions written and handed out. The builder's report (`docs/BUILD_83_BUILDER_REPORT.md` on `claude/build-83`) showed failures, a missing item (A8), a code crash in `slots-per-move`, and flaky tests. The lead did not merge it.
- A fix-up round for build 83 was written, then **withdrawn** when the owner said the work was off track (ARC-101).
- The fix jobs were written: `docs/FIX_JOBS_MASSDRIFT_2026-12-13.md` (ARC-099). Jobs A8 (memory streams plus startup-order fix), M1 to M4 (per-shard subjects, helpers, reader switch, binary positions). M5 to M7 not started.

### Phase G: async, and the handoff
- Owner: use async everywhere except the value saves (ARC-103). Not yet built.
- Handoff status section written (`docs/HANDOFF_2026-12-12.md`, `6bdfb6b`).

---

## 4. Verification status (what was actually checked)

| Item | Status |
| :--- | :--- |
| Build 82 | Merged. Lead re-ran: spine 120/120 ×3, harness 13 ×3, breaks 10 ×3, faults 19 ×3, scenarios 14 ×3, players 14/14, settings, server test exit 0, numbers check 4151, `runner.js all` 18/18, ladder 5–100 12/12 on two NATS setups. Ladder over 5 minutes correctly refused. These show correctness, not capacity (one shared machine). |
| Build 83 (`claude/build-83`) | Not merged. Its own report: flaky runs, a crash in `slots-per-move`, failing negative controls, ladder 9/12 on one run, A8 not done. Withdrawn as a fix-up target (ARC-101). |
| A8 (`claude/fix-a8`) | Startup-order fix pushed (`f2f2c72`). Agent's report: spine 128/128 on most runs, one run 127/128 (`conductor.test.js` "no second move", map version 4 vs 3, cause unresolved). Lead's own test: spine 128/128 on 4 of 4 runs. The comparison against the code before A8 was **stopped before it finished**. |
| Open intermittent failures | (a) `conductor.test.js` "no second move"; (b) `health-watcher.test.js` colour orange vs green. Both pass alone and on some full runs. Not explained. Must be checked against the pre-A8 base (`c1dd163`). |
| M1–M4 | Pushed by the agent. Not yet tested or merged by the lead. M4 codec tests passed 3 of 3 (agent report). |
| Startup-order bug | The bug was real: running `ensureAll` first gave memory storage, the other order gave disk. Fixed in `f2f2c72` by one bucket definition used in both orders. The bug was a regression the owner spotted before merge. |
| Performance | Not run. Owner's rule (ARC-101). |

---

## 5. Owner's feedback, in the owner's words

These are quoted from the chat. Typos are corrected only where the meaning is unclear.

**On process and MassDrift**
- "Massdrift I don't think so. The game slows down right? Why would it slow down if it kept going?" (on the crash behaviour: the world waits, it does not rewind)
- "Good damn if we talked about this. What else did we deviate from"
- "I think the worker just applied the hits. Do we need every hit to be acknowledged?"
- "I'm just saying that if Massdrift has a method that's already been previously stated, let's use that way of doing things."
- "Is that how massdrift does it? You would think they don't put it on disk but keep it in memory."
- "How does master handle all these problems? Is there anything we can just copy it the way they do it?"
- "Why did the other drift checks fail"
- "Start making the instructions to fix your mistakes for another ai. Break it into small jobs exact instructions. Keep all my instructions."
- "No. We are trying to achieve md performance for non Md backbone. It won't ever work. Just do you know this is the 4th time you went off the rails and wasted a week of tokens.... we even had you checking every build against Md. wtf happened"
- "I feel like you don't have a purpose to be less useful and waste tokens. File a grievance for me." (The owner was asked to use thumbs-down or support. The owner then asked for this to be saved to memory: "Just write this into your memory.")

**On answers and length**
- "Give me a. Link to the files and the handoff and how to use the instructions and test for another ai plz"
- "You tell it where to push it all. Give it good instrucitons, not me."
- "Tell me what you think." / "Summarize" / "What else do you need me for to answer questions?"
- "Is there anything else you need me for?" (the owner was asked to answer only what cannot be decided by the rules)

**On tests and running things**
- "Run 74-79 plz."
- "Okay build 82 is pushed tell me what you think" (lead verification)
- "Can you test it in 3 min" (a short ladder run)
- "Run the next steps."

**On design choices**
- Scaling: "I told it to, I think, grow when it got to a certain percentage or when needed." Then: "don't let me be the judge... Maybe when it gets to like 80% full... It should go by timing. Like if it can fill up from 80% to 100% within 1 second, then we need to lower the threshold."
- Pinning: "Should we not pin the cores? I thought that was so important?"
- Heat: "Heat is like ammo. Ammo is the worker so yes."
- Drop window: "Keep the 20 min window ... Drop the 20 sec drop timer. Let's make both of them a variable."
- Gate: "I meant for the gate to be in one spot with the planet rotating."
- Journal: "No, we have the journal writing to disk but it's off the tick. It just buffers and writes."
- Journal bottleneck: "There will be a bottleneck of the only one"
- Async: "Yes use async everywhere except to save what we specified."
- Message trust: "It's up to you."
- Build 83 result: "Two outstanding concerns... I recommend fixing the startup-order bug before merging A8 and beginning M1." (The owner's own review, on the A8 branch.)

**On what to do next**
- "Let's run the next steps."
- "Start building 68 and go all the way through 73."
- "Okay let's scrap chat gpts work. Can you please look at all the work we have left and write detailed instructions and the pass tests required to tie it all in to our existing work."
- "Okay we have 3% left" (end of session)

---

## 6. What went wrong, and why

The owner asked directly what happened. This section is the honest answer.

1. **Checking against our own docs, not MassDrift.** Early drift checks compared builds to our design docs. Our docs already contained the drift: file storage, one JSON message per worker, no binary packing. So builds passed. The rule "check against MassDrift" was not applied across the whole backbone until late. (PRC-017 was added on 2026-12-13 and was not applied retroactively.)
2. **Gap-fill labels let drift through.** An `[OURS - gap-fill]` label was accepted as enough. It is not. Where MassDrift shows a way, the label does not make a different way acceptable.
3. **Narrow reviews.** The MassDrift conformance review covered only the tick, conductor and workers. It never checked streams, message layout, or data format, which is where the drift was.
4. **Flip-flopping on reviewer advice.** CPU pinning was turned off on a reviewer's advice and had to be put back at the owner's request.
5. **Storage.** A design that MassDrift keeps in memory was written as disk, on an owner label in an older decision (ARC-030). The owner caught it.
6. **Timing work on a non-MassDrift backbone.** Build 82 and 83 timing tests were run on a backbone that still had MassDrift drift in it. Results on that backbone say little about MassDrift-level performance, so the owner stopped that work (ARC-101).
7. **Too many questions.** I asked for decisions the owner's rules already settled, and padded answers with options. The owner asked for shorter answers and for the rules to decide where they can.
8. **Build 83 instructions sent before review.** I wrote and handed out build 83 instructions without first checking the builder's branch against MassDrift. The fix-up round was then written on top of that and withdrawn.
9. **Stale notes.** Several earlier docs still described superseded rules (for example file storage, the 20-second timer, the geo gate). They were corrected one at a time, not in one pass.
10. **Long and repetitive replies.** Many replies were longer than needed.

**What the owner got wrong, on the record:** nothing. The owner's corrections were right each time.

---

## 7. What is not done, and who owns it

| Item | Owner of next step |
| :--- | :--- |
| Lead test and merge of A8, M1, M2, M3, M4 (in that order), per section V of `docs/FIX_JOBS_MASSDRIFT_2026-12-13.md` | Lead (this session or the next) |
| Explain or fix the two intermittent failures; check them on the pre-A8 base `c1dd163` | Lead |
| Async publishing job (ARC-103): gateway and worker publishes async, hot log and map sync, setting for the worker ack-after-store rule | AI builder, after M4 |
| M5 (binary positions on the bus), M6 (client frame format), M7 (QUIC research) | AI builder |
| Re-check build 83 against the backbone once it is MassDrift's. Build 83 is on hold. | Lead, after M5 |
| Performance runs at 75 ms and at 400 ms, after the backbone is done | Lead, owner decides which |
| Journal as partitioned copies (ARC-100) | Step 7 |
| Boarding (step 11) | After steps 5–8 |
| Play tests: orbit scroll jump, garage zoom, UI too small, redrop failure | Owner reports; lead fixes outside step 3 |
| JSON file from the owner's last play test | Owner |
| Ladder runs over 5 minutes | Owner |
| Memory note `feedback_massdrift_first_be_efficient.md` | Saved to memory per the owner's request; check it is confirmed |

---

## 8. Commit reference

| Commit | What |
| :--- | :--- |
| `07b85fa` | Backup branch point (`claude/backup-2026-12-12`) |
| `9e074f4` | Pinning on by default (ARC-096) |
| `5aa0127` | Memory streams (ARC-098) |
| `0cebd22` | MassDrift deviations audit |
| `7e674ed` | Rules check gets a MassDrift line |
| `63923f5` | Build 82 merged |
| `75b0f1a` | Build 82 verified (ARC-097) |
| `eec607d` | Build 83 on hold; backbone first (ARC-101) |
| `c1dd163` | Tick stays 75 ms (ARC-102) |
| `82780e4` | Fix jobs M1–M7 (ARC-099) |
| `efdac3e` | Journal partitioned (ARC-100) |
| `37c2dee` | Build 83 fix-up round 1 (later withdrawn in `eec607d`) |
| `683ed01` | Async publishing approved (ARC-103) |
| `6bdfb6b` | Handoff status for next session |
| `f2f2c72` (on `claude/fix-a8`) | Startup-order fix for buckets |
| `8947dd2` (on `claude/fix-a8`) | Latest A8 commit |
| `5e9d791` (`claude/fix-m1`) | M1 |
| `272edb8` (`claude/fix-m2`) | M2 |
| `e6fedc2` (`claude/fix-m3`) | M3 |
| `2edb2a9` (`claude/fix-m4`) | M4 |
| `8509d4b` (`claude/build-83`) | Build 83 builder's last report commit |

---

## 9. Memory and feedback notes

- Memory note `feedback_massdrift_first_be_efficient.md` was saved at the owner's request: check designs against MassDrift up front, act where the owner's rules already decide, keep answers short, and do not reverse a choice on a reviewer's word.
- Other memory notes the session relied on: `feedback_core_rules_frozen`, `feedback_conductor_one_job`, `feedback_modular_scalable_hard_rule`, `feedback_no_future_bottlenecks`, `feedback_ask_before_long_runs`, `feedback_subagent_standing_orders`, `feedback_index_register_compliance`, `project_two_persistence_models`.
