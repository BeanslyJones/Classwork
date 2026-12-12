# Build 76 compliance (inputs, validators, inputs store, one-offs, change packets, step 3C), 2026-12-12

Format follows `docs/COMPLIANCE_CHECK.md` and `docs/compliance/BUILD_75.md`. Reviewer: a read-only review agent (Haiku), briefed from the owner's review request. It did not run any tests or `bench.js`; the test counts below come from the files. Verdict: conditional PASS. Two register/CHANGELOG wording fixes and one design decision are listed for the owner before the commit.

Scope reviewed (uncommitted): `docs/DECISIONS_REGISTER.md` (ARC-087), `docs/INDEX.md`, `mini_mmo/Amann_Mini_MMO_V1/CHANGELOG.md`, `prototypes/shared/setting-defaults.js`, `prototypes/02-combat/setting-defaults.test.js`, `prototypes/spine/bus.js` (build 74 file, optional consumer options only), and the untracked `prototypes/spine/inputs.js`, `changes.js`, `route.js`, `inputs.test.js`, `changes.test.js`.

| # | Rule | Result | Notes |
| :--- | :--- | :--- | :--- |
| 1 | CR-1, CR-2, CR-3, CR-8: no worker, conductor, coordinator or gateway logic added; old game code untouched | PASS | `git diff` touches no old game file. `inputs.js` holds the gateway-side `publishRawInput` and the validator, both new services; `changes.js` is a helper library a worker build will call (`createChangeReader`). Nothing starts them yet. `bus.js` is the build 74 spine file; the change only adds optional consumer options (filters, ackWaitMs, start sequence or time, maxMessages) and keeps existing calls working. |
| 2 | CR-6, ARC-005: the validator is stateless; copies share one durable consumer; acks only after the downstream write | PASS, NOTE | One durable pull consumer (`validator.durable`, default `validators`) on `raw_inputs`; `handle()` calls `msg.ack()` only after `route()` or `reject()` returns, and `hooks.afterDownstream` runs before the ack. A failure calls `nak`. Note: the validator is not stateless in the strict sense: each copy keeps per-player rate buckets and a KV handle (see risk R1). The header and ARC-087 say "stateless". |
| 3 | CR-5, ARC-077: inputs keyed `<slot>.<ship>`, latest wins | PASS | `keyOf(slot, ship)` = `slot + '.' + ship`; `putLatest` is a compare-and-set on the KV revision and skips a repeat or older clientSeq. Test (a) checks the key and the revision. |
| 4 | ARC-078, ARC-079: change packets carry a unique id and `applyAtTick` | PASS | `publishChange` refuses a missing or non-string id (`NO_ID`) and a non-whole `applyAtTick` (`BAD_ARGUMENT`); the id is the msgId. Order is applyAtTick, source, seq, id (`compare` in `changes.js`), so arrival order does not matter. Test (h) checks the refusals. |
| 5 | CR-14: no hard-coded numbers outside `shared/setting-defaults.js` | PASS | Scan of `inputs.js`, `changes.js`, `route.js`: the only literals are 0, 1, -1 (sentinels, indices, token unit), and the header comments. Every limit, batch, timeout, rate and memory window is read through `g(...)`. The new settings are all in `setting-defaults.js`; their defaults are checked by `02-combat/setting-defaults.test.js`. `changes.maxAgeTicks` (16) is an existing setting, so `changes.appliedMemoryTicks` (64) satisfies the BAD_SETTING check by default. |
| 6 | CR-15: a value counts only once saved, with a unique id | PASS | Continuous controls go to the inputs store with a revision; one-offs and service actions go to streams with msgId dedup (`oo.<player>.<clientSeq>`, `svc.<...>`, `rej.<rawId>`). Rejected inputs are recorded in `anticheat.rejected` with the reason. |
| 7 | `[OURS - gap-fill]` labels | PASS | Labelled in the headers of `inputs.js`, `changes.js`, `route.js`; in the setting-defaults block comment (`[OURS - gap-fill unless marked MD]`, with `MD` on the NATS-sourced items); and in ARC-087. |
| 8 | Register row ARC-087 and INDEX row for `BUILD_76.md` | PASS | ARC-087 appears once in `docs/DECISIONS_REGISTER.md` (status CURRENT, dated 2026-12-12). `docs/INDEX.md` has the `BUILD_76.md` row (review, current), added after the BUILD_75 row. Not edited by this review. |
| 9 | CHANGELOG says no fresh data folder | PASS | The build 76 entry begins "**No fresh data folder needed.**" |
| 10 | Takeover caveat documented | PASS | `changes.js` header, items 2 and 3 (lines 26 to 31): the new owner must be passed the loaded applied state, or start after the slice; a fresh state re-applies. ARC-087 states the same in bold. Test (g3) shows both cases. See R4 for a gap in that caveat. |
| 11 | Nothing contradicts a current decision | NOTE | ARC-087 wording differs from the code in two places (R2, R3). Fix the wording before the commit; the code is not changed by this. |

## Tests

Not run by this review (read-only brief). Files: `spine/inputs.test.js` has 7 tests (a to f, plus the rate and service cases in d and e); `spine/changes.test.js` has 7 tests (3 core, g1 to g3, h). The NATS tests need JetStream on 127.0.0.1:4222 and skip with a message without it. The owner or the main session should run `node inputs.test.js` and `node changes.test.js` from `mini_mmo/Amann_Mini_MMO_V1/prototypes/spine` before the commit. `setting-defaults.test.js` should also pass with the new EXPECT entries; not run here.

## Risks found

- **R1 (low): "stateless" is not strictly true.** Each validator copy holds rate buckets (`buckets` map, bounded by `validator.rateMaxPlayers`) and a KV handle. The rate limit is per copy and resets when a copy restarts. Documented in the `route`/rate comment, but the header and ARC-087 say "stateless". Suggest "stateless except the per-copy rate buckets".
- **R2 (medium): ARC-087 says "clientSeq must rise per player"; no code enforces that.** The only sequence compare is per ship in `putLatest` (stale if `seq <= current`). One-offs and service actions have no sequence check, and the rate check does not look at it. Either the register sentence is dropped or a check is added (owner decision, see D2).
- **R3 (low): ARC-087 says "invalid envelopes are terminated without an anti-cheat record".** The code and test (d) record body-invalid inputs (`junk.1`, the wrong-slot input) as `schema` rejections in `anticheat.rejected`. Only envelopes the bus itself refuses to decode are not recorded (the `inputs.js` header says this). Reword ARC-087.
- **R4 (medium, step 4 relevance): a takeover can lose packets received but not yet applied.** `appliedState()` saves only applied ids and `lastTick`, not the pending packets or the stream sequence the old reader had reached. Packets are acked only on apply, so the stream still holds them, but a heir that starts after the slice's sequence (`start.seq`) skips them. The `changes.js` header says "start after the slice" without saying to start at the earliest pending packet. Test (g3) passes only because it starts at p3's sequence. Step 4 should save the earliest pending sequence in the slice, or start the consumer at or before it, and the header should say so.
- **R5 (low): `stop()` awaits only the last in-flight promise** (`inflight` is overwritten per message in the reader and the validator). It is harmless today because the bus loop awaits each handler in turn, but it would matter if the bus ever ran handlers concurrently. Note only.
- **R6 (low): the `accepted` counter includes continuous inputs that were skipped as stale** (`putLatest` returns `written: false` and `route` still increments `accepted`). Metric label only.
- **R7 (low): service names in `validator.serviceRoutes` are placeholders** (hangar, market, crew, contracts). Labelled as placeholders in the setting text and ARC-087; the owner must confirm them.
- **R8 (info): `ownership` is a default check.** `createValidator` throws `NO_OWNS` without an `owns` function, so any caller that does not pass one fails at start. Intended until the roster service exists.

## Decisions for the owner

1. Confirm the placeholder service names and the gap-fills listed in ARC-087 (rate per copy, expired packets dropped, packet order by source then seq then id).
2. clientSeq: enforce a per-player rising sequence (a new check), or drop the sentence in ARC-087 (R2).
3. Takeover: should the applied state also carry the earliest pending packet sequence, so a heir can resume without a gap (R4)? This decides the step 4 harness design.
4. Accept "stateless except the per-copy rate buckets" as the wording for the validator (R1).

## Follow-up (2026-12-12, before commit)

- Independently re-run by the main session against a JetStream test server: inputs 7, changes 7, conductor, bus, streams, maps, `setting-defaults`, `server.test.js` all pass; `check-new-numbers` 4151.
- The ARC-087 wording was corrected: a control with a lower clientSeq than the stored one is skipped as stale (enforced at the inputs-store write); other kinds rely on msgId dedup. The claim about invalid envelopes was replaced by a question to the owner (should they reach anti-cheat?).
- Carried to step 4: a takeover reader must be given the loaded applied-id state, or the consumer must start after the slice; starting at a stream sequence can skip packets received but not applied. The validator is stateless except for per-copy rate buckets (a player's budget is per copy).
