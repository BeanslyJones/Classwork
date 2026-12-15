> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Circular Drop baseline and evidence gate

November 26, 2026. This record identifies configurations to compare; no new runtime measurement was performed for this documentation pass.

## Source identity

Repository `BeanslyJones/Classwork`, branch `codex/circular-drop-playtest-01`. Imported original-labelled R15: `c274222`; Playtest01 scaffold: `adca3fc`. The supplied original-labelled and integrated archives had identical bytes, so they do not establish two independent source baselines. Unconnected `circular/round.js` and `cargo-service.js` are candidates outside those commits, not adopted code.

Use an isolated checkout of `c274222` for reference measurements and a separate candidate checkout/data directory. Preserve local uncommitted work; do not reset the working tree to create a reference. Record full commit and source hashes with each capture.

## Launch paths read in source

| Purpose | Existing command / entry point | Meaning |
|---|---|---|
| Original in-process multiplayer | `node prototypes/02-combat/server.js` | Baseline game server; do not set CIRCULAR_DROP for original behavior |
| Two-worker multiplayer | `node prototypes/02-combat/play-shard-conductor.js` and, in a separate process, `node prototypes/02-combat/gateway.js` | Requires NATS and installed existing nats dependency; conductor spawns two combat worker processes |
| Circular scaffold | `START_CIRCULAR_DROP.bat` | Sets mode on in-process server; lobby and ring fighters only |
| Separate persistent preview | `START_R15_INTEGRATED.bat` / `node prototypes/02-combat/persistent-server.js` | Local persistent mission; not multiplayer baseline |
| Existing live-shard test launcher | `test-live-shards.bat` | Runs `live-shard-conductor.js`, not `play-shard-conductor.js`; do not confuse the two |

For two-worker capture set the same `BUS`, `NATS_PREFIX`, `PLAY_TICK_MS=75`, `PLAY_TIMING=1`, and `SEATS=4` on reference/candidate; use distinct prefixes when processes coexist. Record the actual displayed mode, seed, ship count, tune overrides, AI setting, speed, renderer and weather services. The owner-observed default four-human session did not include a saved numeric fixture; recreate and record it before using it as a quantitative baseline. Do not invent its fleet size or hardware.

## Required capture

Measure original solo-with-AI separately from four real pilots controlling fleets. For each run record CPU/GPU/RAM, OS, Node and browser versions, resolution, LAN latency, renderer path, weather topology, actual ship count and input pattern. Warm60 seconds then capture5 minutes. Compare p50/p95/p99 frame time, p95 input result delay, p95/p99 tick/barrier time, bus bytes/s, backlog age and stalls. Keep raw logs and configuration with acceptance record. Synthetic clients do not replace the owner-observed four-human workload.

Proposed engineering thresholds appear in [bus specification](CIRCULAR_DROP_BUS_SPEC.md); they have not been measured or accepted as proof of parity. If the reference already exceeds a proposed absolute gate, record the result and revise the gate explicitly; never silently lower load to pass.

## Existing test evidence versus required evidence

Earlier handoff records passing `node --test prototypes/02-combat/circular-drop.test.js` and `SEATS=2 node prototypes/02-combat/server.test.js`. They were not rerun here. Their coverage is lobby/fighter spawn and original server behavior, not the requested cargo/extraction loop. No new Windows, LAN, GPU, crash recovery or distributed cargo pass is claimed.

The source hash inventory for this documentation turn is [source-before.json](egm-notes/bus-review/source-before.json). Final comparison belongs in the focused review report. Keep old evidence and newly proposed tests distinct.
