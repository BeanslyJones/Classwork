> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Architecture Decisions — NATS and Latency

## AD-001: Reuse the NATS broker, isolate subjects
**Decision:** Prefix all Amann Assault NATS subjects with `amann.assault.` by default, including weather and control. Keep application-local subject names unchanged inside the bus adapter.
**Reason:** One NATS server can carry many independent games; raw generic subjects (`ctl`, `state.full`) risk collisions.
**Alternative:** Separate NATS servers: operational overhead, no shared-broker benefit.
**Tradeoff:** Every Amann Assault process must use the same prefix. Older unprefixed deployments use `NATS_PREFIX=`. No direct game-state interoperability with MassDrift is implied.

## AD-002: Increase delivery cadence without changing simulation semantics
**Decision:** Keep the deterministic 30 Hz simulation. Set `SNAP_HZ=60` in the Windows launcher's experimental profile, while preserving 30 Hz default for `npm start`.
**Reason:** A 30 Hz fixed simulation drives many physics and weather assumptions. Changing it without re-tuning would break behavior and determinism. A faster network snapshot loop can respond sooner to state changes.
**Tradeoff:** Twice as many gateway iterations, increased serialization/network/CPU cost; many snapshots may describe the same simulation tick. This is NOT a 50% end-to-end latency guarantee.
**Next:** Compare `SNAP_HZ=30` and `60` on the HP/Android devices with real NATS using `/perf.html`, latency timestamps and bandwidth instrumentation before selecting a production cadence.

## AD-003: Keep browser gateway as the only exposed endpoint
**Decision:** Browsers still use HTTP/SSE commands and snapshots; only Node services use NATS.
**Reason:** Reuses the working authorization/seat boundary and avoids exposing broker credentials or direct public NATS connectivity.
**Future:** Gateway process separation, spatial sharding and persistent salvage are separate work packages; not implied by this integration.

## Visual shader experiment — Nov 22, 2026
**Decision:** Add optional WebGL2 weather overlay rather than replacing the Canvas2D game renderer in one release.
**Reason:** Existing battle/garage/touch controls are Canvas2D; changing the entire rendering engine together with NATS would introduce unrelated regression risk. GPU overlay can be validated with an `V` on/off A/B comparison and disabled on unsupported tablets. It reuses shared weather math and NATS keyframes.
**Tradeoff:** Uploading a low-res four-channel field still costs CPU samples and texture bandwidth; one fullscreen shader still incurs fragment work. Hardware benchmarking determines whether the GPU mode wins. In a later version, a true triangulated gas mesh and GPU-instanced ship/shot renderer may yield more savings, but those require independent testing.
**MassDrift reference:** the owner-provided handoff documents a 400 ms multi-shard tick, two-phase Apply/Calculate workers, NATS tick barrier and JetStream input stream. The complete video transcripts were not available in supplied project materials; do not treat the summary as independently verified transcript text or import 400 ms as Amann Assault's simulation cadence.


### GPU weather coordinate fix (2026-11-22)
The single full-screen triangle's clip-space positions are derived from vertices in the 0–2 range; sampling UV must use 0–1. Using `uv = p` caused the texture lookup to clamp outside the sampled field. The coordinate correction changes presentation only, not authoritative gas state.

## Weather service readiness and NATS inbox handling (2026-11-22)
Decision: weather process retries discovery until configured and treats duplicate resets idempotently. Core NATS does not replay messages for late subscribers. Requests to `wx.kf.get` use regular namespaced subjects; replies to NATS `_INBOX.*` remain absolute, preventing namespace corruption. This is a reliability fix, not a shader-performance change.

## Decision: Split real NATS processes before split combat ownership (2026-11-22)
Move gateway fan-out and weather off the simulation core first. Preserve one battle authority and existing 30 Hz deterministic updates, while preparing an explicit conductor/ownership protocol. More processes does not mean two combat shards. Keep legacy single-process mode available for rollback. See `DISTRIBUTED_NATS.md`.

### Decision — Separate sharding capacity experiment before gameplay migration (2026-11-22)
Use a NATS-based 1-vs-2-worker tick barrier benchmark of isolated combat instances to measure potential CPU scaling without causing incorrect live cross-worker hit resolution. Preserve the current game single-authority mode and label the comparison as **isolated workload**, not cross-shard-complete. See `SHARDING_EXPERIMENT.md`.
