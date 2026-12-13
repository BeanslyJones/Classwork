# A8 — JetStream storage by purpose

**Review branch** `claude/fix-a8` from Build 82 `c1dd16369868989b823618ced6847d128e32cfbd`. Original implementation `3c90da6a5dd1f1417887457261504d2f9c3d4bc4`. Build 83 remains separate. ARC-101 places this work ahead of performance tests. ARC-102 keeps the 75 ms tick.

## Startup fix — f2f2c722c16234ce1805ac75aaa286a431e33709

**New buckets now use the same settings in either startup order.** Existing buckets retain their storage and records. No migration ran.

- The owner approved correcting the direct input and map callers. In `prototypes/spine`, changed `streams.js`, `inputs.js`, `maps.js`, `gateway.js`, `conductor.js`, `coordinator.js` and `streams.test.js`. Also updated `prototypes/harness/map-view.js`, the changelog and this report.
- [OURS - gap-fill] A single definition supplies each bucket's name, history, replicas and storage. The map module exposes the map opener to watchers. The gateway reader and watcher both honor its optional registry. No changes to tick, election, takeover, replica or retention rules. MassDrift is silent on startup order for these buckets. The ARC-098 storage and ARC-077 slot decisions below still apply.
- Four startup cases on fresh private JetStream prefixes checked both backends before and after the second opener, with defaults and reversed settings plus custom names. Before the fix, both service-first cases returned file/file. The other 13 tests passed. The first implementation passed 15/15 three times, then failed two import checks (125/127). The coordinator and gateway imported `./streams.js` directly. Stopped the second exploratory run and routed access through `maps.js` without changing the checks. Independent review also caught the registry issue. Added a fifth test for that path.
- A live `createGateway().start()` probe verified that a registry override opened only the custom memory-backed map bucket. A separate probe opened preexisting file-backed inputs and a memory-backed map, then ran service startup and `ensureAll`. Both sentinel records and both original backends survived. The original input probe returned memory in both orders. The hot-log negative control below still failed as expected.
- Final checks used the private server and command limits described below. `git diff --cached --check` passed. `node tools/check-new-numbers.js` remained at 4151. No performance ladder ran.

| Final command from prototypes | Run 1 | Run 2 | Run 3 |
| --- | --- | --- | --- |
| `cd spine && node streams.test.js` | 16/16 | 16/16 | 16/16 |
| `cd spine && node --test *.test.js` | 128/128 | 127/128 | 128/128 |
| `cd harness && node harness.test.js` | 13/13 | 13/13 | 13/13 |

The second full run failed at `conductor.test.js:69`, “no second move”, actual map version 4 versus expected 3. This test creates its buckets with `ensureAll` first. The cause is unresolved. The isolated command `node --test --test-name-pattern='one worker stops acking' conductor.test.js` passed 1/1 three times. No threshold changed.

## Original scope and rollout

- In `mini_mmo/Amann_Mini_MMO_V1/prototypes`, changed `spine/streams.js`, `spine/streams.test.js`, `shared/setting-defaults.js` and `02-combat/setting-defaults.test.js`. Updated the game root's `CHANGELOG.md` and added this report.
- JetStream readback on a fresh prefix after `ensureAll` returned memory for rawInputs, oneOffs, recovery, changes and inputsStore. It returned file for hotLog and maps. Storage changes apply at creation. Existing resources retain their backend. Do not discard a live prefix or its money and map records. A full NATS outage that loses all memory replicas loses in-flight inputs and recovery history.
- [OURS - gap-fill] For an older registry, recognize the exact missing-key exception or a nullish result. Pass other errors through. Retain the global key because leases, admission and other consumers still read it. Per-purpose settings take precedence even when an older test sets the global key.
- Before the startup fix, a probe with fresh prefixes and `openInputsStore` from `spine/inputs.js` confirmed that running `ensureAll` first creates memory storage. Reversing the order created file storage and a later `ensureAll` left it on file. The Build 82 harness calls `ensureAll` before service startup. Direct callers also opened the map bucket with the old key.

## MassDrift evidence

Source is `mini_mmo/research/massdrift_transcripts/Pasted text (2).txt`. ARC-098 supplies the precise backend choices.

| Mechanism | Finding |
| --- | --- |
| Raw inputs | Matches the JetStream input pattern at 9:52, “persist memory of the of the messages until it is acknowledged by a worker”. |
| Validated inputs | Differs at 11:27, “Valky, which is where I'm actually storing the intents for now”. ARC-036, ARC-077 and ARC-098 keep the per-slot JetStream KV design. |
| Recovery | Matches the existing history at 13:34, “the most recent eight uh slices from every single worker”. That passage does not specify the backend. |
| One-offs and changes | MassDrift silent on separate storage settings. ARC-098 selects memory. |
| Value log and map | MassDrift silent on these backend settings. ARC-098 keeps file storage for both. |

## Initial verification

Node v24.24.0, nats.js 2.29.3, private NATS Server v2.11.8. Started with `nats-server -a 127.0.0.1 -p 4222 -js -sd <temporary directory>`. Each test command had a 235-second cap. All live runs below used the same execution environment as their server. No limits changed.

| Command from prototypes | Run 1 | Run 2 | Run 3 |
| --- | --- | --- | --- |
| `cd spine && node streams.test.js` | 11/11 | 11/11 | 11/11 |
| `cd spine && node --test *.test.js` | 121/123, exit 1 | 123/123 | 123/123 |
| `node 02-combat/setting-defaults.test.js` | 5/5 | 5/5 | 5/5 |
| `node 02-combat/settings-registry.test.js` | 8/8 | 8/8 | 8/8 |
| `cd 02-combat && node server.test.js` | exit 0 | exit 0 | exit 0 |
| `cd harness && node harness.test.js` | 13/13 | 13/13 | 13/13 |

### Failures and controls

- First live spine run, `conductor.test.js:47` reported mapVersion `3 !== 2`. At `health-watcher.test.js:203` the observed colour was `'orange' !== 'green'`. Both passed on runs 2 and 3 without edits. A comparison on an unmodified `git archive` of the base passed 120/120 once. The cause remains unproven. Preserve both failures for review.
- Before live verification, separate command environments could not reach the first server. Each of three preliminary spine runs had 43 passes and 80 skips. Three preliminary registry runs had 7 passes and one skip each. These results are excluded from the live counts. Running the server and client in one command environment eliminated those skips. A scratch probe initially ran from the wrong folder (`Cannot find module './testkit'`) and was repeated from `prototypes/spine`.
- Negative control from `spine` ran `node --test-name-pattern="83.9 NATS" -e "const S=require('../shared/setting-defaults'); S.bind({get:n=>n==='streams.storage.hotLog'?'memory':S.defaults[n].value}); require('./streams.test.js')"`. Expected exit 1. Assertion output included `+ hotLog: 'memory'` and `- hotLog: 'file'`. The override lived only in the child process.
- Additional live probe set three partitions and inverted each backend individually via the real registry on seven fresh prefixes. Checked 15 JetStream streams and two KV backends per prefix through the manager. All 119 comparisons passed.
- `node tools/check-new-numbers.js` at game root passed with 4151 literals before and after. `git diff --check` passed. The reviewer separately inspected settings, stream definitions and tests.
- This standalone A8 check covers the storage path and basic harness. No Build 83 work, performance ladder, timing comparisons or capacity runs under ARC-101. The full M1–M7 acceptance matrix is pending those jobs. No merge or pull request.

Resolve the report commit with `git log -1 --format=%H -- docs/FIX_A8_REPORT.md` on this branch.

Publication used the GitHub API after direct git push reported missing HTTPS credentials. Verified the implementation tree against Git locally. Only claude/fix-a8 was published.
