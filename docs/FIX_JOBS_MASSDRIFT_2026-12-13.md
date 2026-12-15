# Fix jobs: putting our design back to MassDrift's way (2026-12-13)

**What this is.** Small, separate jobs for other AI agents, each with exact instructions, fixing the drift found in `docs/MASSDRIFT_DEVIATIONS_2026-12-12.md`. The owner asked (2026-12-13): "Start making the instructions to fix your mistakes for another ai. Break it into small jobs exact instructions. Keep all my instructions." Register: ARC-099.

**Order and timing.** Start these only **after build 83 is merged** into `claude/affectionate-mendel-j26fdb` (they touch the same harness files). Jobs run one at a time, in the order below; each starts from the tip of `claude/affectionate-mendel-j26fdb` after the previous job was merged. Memory storage for game-speed streams is already in build 83 (item A8) and is not repeated here.

**Message bus decision.** Keep NATS with JetStream (MassDrift's choice, reviewed by the NATS maintainers): core NATS for things that may be lost (tick, slices), JetStream in memory for inputs and recovery, JetStream on file only for money and the shard map (ARC-098).

| Job | What | Size |
| :--- | :--- | :--- |
| M1 | Subject names per shard and per kind (a small helper module and tests; nothing wired yet) | small |
| M2 | The virtual worker publishes per shard and per kind | small |
| M3 | Every reader subscribes per shard and per kind | medium |
| M4 | Binary codec for position records (module and tests; nothing wired yet) | small |
| M5 | Bus support for binary messages, and positions sent in binary | medium |
| M6 | Client frame packing in MassDrift's wire format (codec, gateway option off by default) | medium |
| M7 | QUIC / WebTransport for the client link: research and a prototype behind the existing transport interface | research |

---

## The owner's standing instructions (copy into every job; all of them apply)

Every job's prompt says "Follow section S of `docs/FIX_JOBS_MASSDRIFT_2026-12-13.md`". Section S:

**S. Rules for every job (breaking any one fails the job)**
1. **Your branch only.** `git fetch origin claude/affectionate-mendel-j26fdb && git checkout -b claude/fix-<job> origin/claude/affectionate-mendel-j26fdb` (for example `claude/fix-m1`). Commit only there, in small commits with clear messages. Push with `git push -u origin claude/fix-<job>`, retrying network failures up to 4 times (2, 4, 8, 16 seconds). Never push anywhere else, never force-push, never rewrite pushed history, no pull request, delete no file.
2. **MassDrift first (PRC-017).** Where MassDrift shows how, do it that way. Look it up in `mini_mmo/research/massdrift_transcripts/` (the transcripts are primary; the Grok bible is secondary). For each mechanism you touch, write one line in your report: matches MassDrift (quote) / differs (quote and the register row that allows it) / MassDrift silent.
3. **Core rules are frozen** (`docs/CORE_RULES.md`): the conductor does one job (start ticks, collect acks); the coordinator places and starts copies; workers do combat only; any change inside a worker needs the owner's approval (CR-10) and you stop and report instead. Every new feature is a new service. Old code stays the default until step 12; delete nothing.
4. **Every number is a setting** in `prototypes/shared/setting-defaults.js` (note, scope, range), named in the expected list in `prototypes/02-combat/setting-defaults.test.js`; `node tools/check-new-numbers.js` (from `mini_mmo/Amann_Mini_MMO_V1`) must not rise. A value that can never change is a constant in code.
5. **No invented owner decisions.** Only rows in `docs/DECISIONS_REGISTER.md` are the owner's. Anything you decide is labelled `[OURS - gap-fill]` in a code comment and listed in your report. A gap-fill label is never enough where MassDrift shows a method.
6. **Design for thousands of players**, modular and scalable; no new single point that everything waits on.
7. **Nothing you run may take over 5 minutes.** If something would, stop and write the command in your report for the owner.
8. **Never run** `prototypes/02-combat/test.js` or `prototypes/03-architecture/bench.js`. If `03-architecture/BASELINE.md` changes, restore it with `git checkout -- mini_mmo/Amann_Mini_MMO_V1/prototypes/03-architecture/BASELINE.md`.
9. **Test on a plain private NATS server:** `nats-server -a 127.0.0.1 -p 4222 -js -sd <temp folder>` (on Windows `mini_mmo/Amann_Mini_MMO_V1/nats-server.exe`; else the official NATS release). `npm install` in `mini_mmo/Amann_Mini_MMO_V1` if the `nats` package is missing. Stop only what you started.
10. **Keep line endings** (LF stays LF, CRLF stays CRLF). **No new npm dependencies** without the owner (M7 lists candidates only).
11. **Only the files the job names change.** If you need another, stop and report.
12. **Never relax a test limit to make a run pass.** Report the failure.
13. **Run the standard checks** (section V) before pushing, each test file 3 times, and report every result.
14. **Report:** write `docs/FIX_<JOB>_REPORT.md` (for example `docs/FIX_M1_REPORT.md`) with: every command and its exact result; files created and changed; break tests and the violation text they produced; flakes with output captured before any rerun; the MassDrift line per mechanism (rule 2); everything you decided yourself; anything blocked; the final commit id. Do not write the compliance doc, the register or the INDEX. Last chat message: "Job <id> pushed to claude/fix-<job> at <commit>; report in docs/FIX_<JOB>_REPORT.md."

**V. Standard checks** (from `prototypes`, plain NATS, one at a time; each test file 3 times):

| Command | Pass |
| :--- | :--- |
| `cd spine && node --test *.test.js` | all pass, 0 fail |
| `cd harness && node harness.test.js`, `breaks.test.js`, `faults.test.js`, `scenarios.test.js`, `players.test.js` (and `gated.test.js`, `step4.test.js` once build 83 is in) | all pass |
| `node 02-combat/setting-defaults.test.js`, `node 02-combat/settings-registry.test.js` | pass |
| `cd 02-combat && node server.test.js` | exit 0 |
| `node tools/check-new-numbers.js` (from `Amann_Mini_MMO_V1`) | does not rise |
| `node harness/runner.js all` | OVERALL PASS |
| `node harness/runner.js ladder --steps 5,25,50,100` | 12/12 PASS |
| `git diff --stat origin/claude/affectionate-mendel-j26fdb...claude/fix-<job>` | only the job's files plus its report |

**How to hand a job out (for the owner):** copy the job's quoted prompt and paste it to the AI. When it says it has pushed, tell the lead "job M<n> is pushed"; the lead re-runs section V, gets a rules check, and merges only if everything passes.

---

## M1. Subject names per shard and per kind

> **Prompt:** You are doing job M1 of the Amann Assault Mini MMO. Repository `BeanslyJones/Classwork`. Read `docs/FIX_JOBS_MASSDRIFT_2026-12-13.md` on branch `claude/affectionate-mendel-j26fdb`: section S (rules) and job M1. Work on a new branch `claude/fix-m1` and follow them exactly. Push only that branch.

**Why.** MassDrift workers publish `loc.shard.N` (positions), `state.shard.N` (hit points, activations, power, modules) and `salvo.shard.N` (torpedo salvos), all core NATS; visibility, collision and gateways read `loc` (Grok bible section 6; transcripts: workers publish their slice, readers use the positions). Ours is one `combat.slice.<worker>` with everything.

**Do.**
1. New file `prototypes/spine/slices.js`, `[OURS - gap-fill]` only for the names MassDrift does not give:
   - `KINDS = ['loc', 'state', 'salvo']` (MassDrift).
   - `subjectOf(kind, shardId)` → `'combat.' + kind + '.shard.' + shardId` (MassDrift's `loc.shard.N` under our `combat.` prefix, so the spine prefix and fault rules still work).
   - `wildcard(kind)` → `'combat.' + kind + '.shard.*'`.
   - `parse(subject)` → `{ kind, shard }` or `null`.
   - `splitSlice(slice, shardOf)`: takes today's slice body and a `shardOf(slot)` function and returns `{ loc: { <shard>: [...] }, state: { <shard>: [...] }, salvo: { <shard>: [...] } }`. `loc` holds per ship `{ id, slot, x, y, heading, vx?, vy? }`; `state` holds per ship hull, ammo, heat, power, activations, deaths and the counters the auditor reads; `salvo` holds the projectiles in flight (the stub's shots stand in for salvos), each with its slot.
   - `joinShard(parts)`: the reverse, for one shard.
2. New file `prototypes/spine/slices.test.js`: round trip `splitSlice` → `joinShard` equals the input for every shard; `subjectOf`/`parse` round trip; a slot that moved to another shard (use `spine/maps.js` `shardOf` with a moved slot) lands under its new shard.

**Files:** `spine/slices.js`, `spine/slices.test.js`, `CHANGELOG.md` (top, "Fix M1"), `docs/FIX_M1_REPORT.md`.

**Pass:** the new tests pass; section V passes unchanged (nothing else uses the module yet).

## M2. The virtual worker publishes per shard and per kind

> **Prompt:** You are doing job M2 of the Amann Assault Mini MMO. Repository `BeanslyJones/Classwork`. Read `docs/FIX_JOBS_MASSDRIFT_2026-12-13.md` on branch `claude/affectionate-mendel-j26fdb`: section S (rules) and job M2. Work on a new branch `claude/fix-m2` and follow them exactly. Push only that branch.

**Do.**
1. In `harness/virtual-worker.js`, `runTick(env)`, where the slice is published (`bus.publish(SLICE_SUBJECT + '.' + id, ...)`): also publish, for every shard the worker owns slots in this tick, one message per kind on `subjectOf(kind, shard)` from `spine/slices.js`, built with `splitSlice`. Envelope id `'<kind>.' + shard + '.' + n + '.' + id`, `tick: n`, body `{ worker: id, tick: n, mapVersion, shard, items }`.
2. Setting `slices.layout` (default `both` for this job; choices `worker`, `shard`, `both`): `worker` = today only, `shard` = new only, `both` = both. Note: `[OURS - gap-fill] transition switch; MassDrift publishes per shard`.
3. Recovery messages are unchanged (they are already per shard).

**Files:** `harness/virtual-worker.js`, `shared/setting-defaults.js`, `02-combat/setting-defaults.test.js`, `harness/slices-publish.test.js` (new), `CHANGELOG.md`, `docs/FIX_M2_REPORT.md`.

**Tests (new `harness/slices-publish.test.js`):** with `both`, for 50 ticks the per-shard messages joined back equal the worker slice for every tick; with `shard`, no `combat.slice.<worker>` message is published; a planned slot move makes that slot appear under its new shard from the move tick.

**Pass:** the new tests; section V with `slices.layout` `both` (readers still use the old subject).

## M3. Every reader subscribes per shard and per kind

> **Prompt:** You are doing job M3 of the Amann Assault Mini MMO. Repository `BeanslyJones/Classwork`. Read `docs/FIX_JOBS_MASSDRIFT_2026-12-13.md` on branch `claude/affectionate-mendel-j26fdb`: section S (rules) and job M3. Work on a new branch `claude/fix-m3` and follow them exactly. Push only that branch.

**Do.** Each reader takes only the kinds it needs, by shard. Change, in this order, each in its own commit:
1. `spine/gateway.js`: today it subscribes `sliceSubject(w)` per worker (around `subs.set(w, bus.subscribe(sliceSubject(w), ...))`). Make it subscribe `loc` and `state` for each **shard** that holds one of its clients' ships, and unsubscribe when none does. Its missing-slice hold (`gateway.missingSliceHoldTicks`) works per shard. The takeover snap (`snap: true`) is set when a shard's messages come from a different worker than before. Keep the old path behind `slices.layout` `worker`.
2. `harness/auditor.js` (the subscription at `SLICE_SUBJECT + '.>'`): read all three kinds by wildcard and rebuild each worker's slice with `joinShard`; checks must give the same results.
3. `harness/services.js` (two subscriptions at `SLICE_SUBJECT + '.>'`, the gated pods): read `loc` only.
4. `harness/metrics.js` (`subject.startsWith(SLICE_SUBJECT + '.')`), `harness/runner.js` (`'combat.slice.*'`), `harness/scenarios.js` (the fault rule `'combat.slice='`): use the new subjects; the slice-delay fault applies to `combat.loc` and `combat.state`.
5. `harness/virtual-worker.js` `onSlice`: other workers read the shard messages (hits use `salvo` and `loc`, MassDrift's way).
6. Then set `slices.layout` default to `shard`.

**Files:** `spine/gateway.js`, `spine/gateway.test.js`, `harness/auditor.js`, `harness/services.js`, `harness/metrics.js`, `harness/runner.js`, `harness/scenarios.js`, `harness/virtual-worker.js`, `shared/setting-defaults.js`, `02-combat/setting-defaults.test.js`, `CHANGELOG.md`, `docs/FIX_M3_REPORT.md`.

**Tests:** gateway: a client whose ship's slot moves to another shard keeps getting frames with one snap; a gateway with no clients in a shard holds no subscription to it. Every existing check and break test passes with `shard` and still fails when broken. Report the bytes each reader received per tick before (`worker`) and after (`shard`) at 100 players.

**Pass:** section V with `slices.layout` `shard`; the per-reader byte table shows visibility/collision pods receive only `loc`.

## M4. Binary codec for position records

> **Prompt:** You are doing job M4 of the Amann Assault Mini MMO. Repository `BeanslyJones/Classwork`. Read `docs/FIX_JOBS_MASSDRIFT_2026-12-13.md` on branch `claude/affectionate-mendel-j26fdb`: section S (rules) and job M4. Work on a new branch `claude/fix-m4` and follow them exactly. Push only that branch.

**Why.** MassDrift packs fixed-width binary, never JSON, on the hot path (wire format: 32-bit entity word, 64-bit position word, optional 4-byte rotation; 12 to 16 bytes per ship).

**Do.** New `prototypes/spine/codec.js`:
1. `packLoc(items)` → `Buffer`; `unpackLoc(buf)` → items. Record per ship, little-endian: ship number `uint32` (ship ids map to numbers through `idTable`, below), x and y `float32`, heading `float32`, flags `uint8` (bit 0 has velocity), then vx, vy `float32` if flagged. Header: format version `uint8`, count `uint32`.
2. `idTable()`: a per-sender map between ship id strings and `uint32` numbers, sent as a small `state` item when a new ship appears (`[OURS - gap-fill]`: MassDrift uses numeric entity ids; ours are strings).
3. Every size and version is a constant in code (format), not a setting.

**Files:** `spine/codec.js`, `spine/codec.test.js`, `CHANGELOG.md`, `docs/FIX_M4_REPORT.md`.

**Tests:** round trip of 0, 1 and 10,000 ships equal within float32 precision; a wrong version is refused; size per ship 17 bytes without velocity, 25 with. No timing test; report how long packing 10,000 ships takes.

**Pass:** new tests; section V unchanged.

## M5. Bus support for binary messages, positions in binary

> **Prompt:** You are doing job M5 of the Amann Assault Mini MMO. Repository `BeanslyJones/Classwork`. Read `docs/FIX_JOBS_MASSDRIFT_2026-12-13.md` on branch `claude/affectionate-mendel-j26fdb`: section S (rules) and job M5. Work on a new branch `claude/fix-m5` and follow them exactly. Push only that branch.

**Do.**
1. `spine/bus.js`: add `publishBytes(subject, header, bytes)` and `subscribeBytes(subject, handler)`. The header carries the envelope fields that matter (`id`, `source`, `tick`, `schema`) as NATS message headers, so the envelope rules (ARC-079) still hold without JSON in the body. `publish` / `subscribe` (JSON) are unchanged for every other message.
2. `combat.loc.shard.*` messages are sent with `publishBytes` and `packLoc` when setting `slices.locFormat` is `binary` (default `binary`; `json` keeps M3's behaviour). `state` and `salvo` stay JSON in this job.
3. Every reader of `loc` (gateway, auditor, gated pods, virtual worker) decodes with `unpackLoc`.
4. Fault injector: the slice delay and loss rules work on binary messages too.

**Files:** `spine/bus.js`, `spine/bus.test.js`, `spine/gateway.js`, `harness/auditor.js`, `harness/services.js`, `harness/virtual-worker.js`, `harness/fault-injector.js`, `shared/setting-defaults.js`, `02-combat/setting-defaults.test.js`, `CHANGELOG.md`, `docs/FIX_M5_REPORT.md`.

**Tests:** bus: a binary message keeps its header fields; a JSON subscriber never receives a binary message by mistake. All checks pass with `binary`. Report bytes per tick for `loc` at 100 players, JSON (M3) vs binary.

**Pass:** section V with `binary`.

## M6. Client frames in MassDrift's wire format

> **Prompt:** You are doing job M6 of the Amann Assault Mini MMO. Repository `BeanslyJones/Classwork`. Read `docs/FIX_JOBS_MASSDRIFT_2026-12-13.md` on branch `claude/affectionate-mendel-j26fdb`: section S (rules) and job M6. Work on a new branch `claude/fix-m6` and follow them exactly. Push only that branch.

**Why.** MassDrift builds one packet per viewer: one array per data kind; entity word (32 bits: id 0 to 19, scale level 20 to 23, locking-you 24, status 26 to 27, HasState 28, HasVfx 29, HasRotationPrecise 30); position word (64 bits: x, y, z as signed 21-bit offsets from the viewer, shifted by scale level; bit 63 HasRotation); optional rotation; your own absolute position once at the end; positions rounded toward the viewer. Ours sends whole-state JSON frames.

**Do.**
1. `spine/frame-codec.js`: `packFrame(viewer, ships, opts)` and `unpackFrame(buf)` following the layout above. We are 2D: z is always 0 and kept for the format. Scale levels and shifts from MassDrift's precision ladder (levels 1 to 15, shifts 0, 1, 2, 3, 4, 5, 6, 7, 9, 12, 16, 21, 27, 33, 44) as constants; the unit size (MassDrift 12.5 cm) is the setting `frame.unitMeters` (default 0.125). Rounding toward the viewer.
2. `spine/gateway.js`: setting `gateway.frameFormat` (`json` default until the game client can read binary; `binary`). With `binary`, frames are built with `packFrame` per viewer.
3. No game client change in this job (the client switch is step 8 or 9).

**Files:** `spine/frame-codec.js`, `spine/frame-codec.test.js`, `spine/gateway.js`, `spine/gateway.test.js`, `shared/setting-defaults.js`, `02-combat/setting-defaults.test.js`, `CHANGELOG.md`, `docs/FIX_M6_REPORT.md`.

**Tests:** round trip at each scale level; a ship drawn after unpacking is never further from the viewer than its true position; a frame never contains a ship the viewer may not see (use the gateway's existing per-player filter); bytes per visible ship between 12 and 16 as MassDrift says (report the exact figure).

**Pass:** new tests; section V with `json` and once with `binary` for the gateway tests.

## M7. QUIC / WebTransport for the client link (research and prototype)

> **Prompt:** You are doing job M7 of the Amann Assault Mini MMO. Repository `BeanslyJones/Classwork`. Read `docs/FIX_JOBS_MASSDRIFT_2026-12-13.md` on branch `claude/affectionate-mendel-j26fdb`: section S (rules) and job M7. Work on a new branch `claude/fix-m7` and follow them exactly. Push only that branch.

**Why.** MassDrift gateways use QUIC (UDP), so one lost packet does not hold up the next. Browsers reach QUIC through WebTransport. Ours plans WebSockets (TCP).

**Do.**
1. Research, and write `docs/FIX_M7_REPORT.md` section 1: which way a Node.js gateway can serve WebTransport today (Node's own QUIC support and its status in the Node version the project uses; maintained npm packages; a small proxy in another language in front of the gateway). For each: does it run on Windows and Linux, licence, how mature, what it costs to run, and what the browser needs. Recommend one. **Install nothing.**
2. Prototype only if it needs no new npm package: a transport for `spine/gateway.js` that implements the same interface as `spine/memory-transport.js`, in a new file `spine/webtransport-transport.js`, behind setting `gateway.transport` (`memory` default). If the recommended way needs a package, stop after step 1 and list the package for the owner.

**Files:** `docs/FIX_M7_REPORT.md`; if prototyped, `spine/webtransport-transport.js`, its test, `shared/setting-defaults.js`, `02-combat/setting-defaults.test.js`, `CHANGELOG.md`.

**Pass:** the report answers every question in step 1 with sources; section V unchanged.

---

## Not a job (decided)

- **Validated inputs per shard (deviation A5).** Our inputs are kept per slot because a planned move can move one slot to another shard (X-02, ARC-077). The store plays the part of MassDrift's Valkey intents. Kept as it is.
- **The 75 ms tick (B1)** is the owner's choice; not changed here.
