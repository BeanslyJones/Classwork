> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# EGM notes — preserved evidence index

Updated November 26, 2026. These are historical snapshots, not a new review or a claim that every old source is available. Read [current handoff](../HANDOFF.md) for precedence, later owner corrections, implementation state and open gates. Original text and disagreements are retained.

## Recommended entry points

- [Rook mining checkpoint](mining-integration/REPORT.md): authoritative grants, controls, conservation/recovery tests and bounded review.

- [Physical deployment checkpoint](deployment-integration/REPORT.md): manifests, unloading, independent review fixes and tests.

- [Adapter independent audit and repairs](conductor-integration/adapter-audit.md): validation/recovery fixes and remaining production trust boundary.

- [Existing-conductor integration evidence](conductor-integration/REPORT.md): opt-in runtime changes, tests and remaining gates.

- [Latest owner interview v15](Master-interview-v15.md): includes independently scalable worker requirement. Retrieved from the current saved interview; older copies below remain unchanged.
- [Assembled EGM review with appendices](Amann_Assault_EGM_Review_2026-11-26.md).
- [Source evidence](review/source_evidence.md): actual traced R15 versus Task012 seams.
- [Original game-design Goldfish](review/prior/Goldfish-game.md) and [shared-state Goldfish](review/prior/Goldfish-state.md).
- [Consolidated re-review](review/Review-consolidated.md), [critic](review/critic_report.md), [readiness](review/readiness_report.md).

## Every preserved local record

Paths retain their original review/prior/current grouping. Exact sizes and SHA-256 hashes are in [archive-manifest.json](archive-manifest.json). Source references inside original notes retain archive-relative paths and historical line numbers; do not assume they refer to current edited code.

- [Amann_Assault_EGM_Review_2026-11-26.md](Amann_Assault_EGM_Review_2026-11-26.md)
- [Master-interview.md](Master-interview.md)
- [review/Appendix-access.md](review/Appendix-access.md)
- [review/Milestone-proposal.md](review/Milestone-proposal.md)
- [review/Review-consolidated.md](review/Review-consolidated.md)
- [review/Review-scope.md](review/Review-scope.md)
- [review/Target.md](review/Target.md)
- [review/comprehension_report.md](review/comprehension_report.md)
- [review/critic_report.md](review/critic_report.md)
- [review/readiness_report.md](review/readiness_report.md)
- [review/source_evidence.md](review/source_evidence.md)
- [review/zoom_out_report.md](review/zoom_out_report.md)
- [review/zoom_out_second_report.md](review/zoom_out_second_report.md)
- [review/Embedded-manifest-check.json](review/Embedded-manifest-check.json)
- [review/Input-manifest.json](review/Input-manifest.json)
- [review/Release-access.json](review/Release-access.json)
- [review/prior/Architecture-bible.md](review/prior/Architecture-bible.md)
- [review/prior/Baseline.md](review/prior/Baseline.md)
- [review/prior/Compatibility.md](review/prior/Compatibility.md)
- [review/prior/Coverage.md](review/prior/Coverage.md)
- [review/prior/Decision-registry.md](review/prior/Decision-registry.md)
- [review/prior/Disposition-check.md](review/prior/Disposition-check.md)
- [review/prior/Future-feature-registry.md](review/prior/Future-feature-registry.md)
- [review/prior/Game-bible.md](review/prior/Game-bible.md)
- [review/prior/Goldfish-game.md](review/prior/Goldfish-game.md)
- [review/prior/Goldfish-state.md](review/prior/Goldfish-state.md)
- [review/prior/Integration-plan.md](review/prior/Integration-plan.md)
- [review/prior/Master-interview.md](review/prior/Master-interview.md)
- [review/prior/Owner-review.md](review/prior/Owner-review.md)
- [review/prior/R15-interface-map.md](review/prior/R15-interface-map.md)
- [review/prior/Review-plan.md](review/prior/Review-plan.md)
- [review/current/Integration-plan.md](review/current/Integration-plan.md)
- [review/current/Master-interview.md](review/current/Master-interview.md)
- [review/current/Owner-review.md](review/current/Owner-review.md)

## Evidence limits

The original-labelled R15 archive and integrated archive were found byte-identical. Their names do not prove a separate pre-integration baseline. Task012 remains comparison material, not the replacement game. Prior Claude/source coverage, missing files and hashes remain in the included coverage/access records. Historical full-corpus claims are not freshly recertified here. External references are preserved citations, not freshly researched links.

The stage reports disclose unavailable linked reviewer persona resources and their explicit-role fallback. Their conclusions are documentation/source-inspection conclusions; they did not run multiplayer/performance certification. Later Playtest01 tests cover only admission and fighter spawning.

## Focused bus protocol follow-up

[Specification](../CIRCULAR_DROP_BUS_SPEC.md), [baseline procedure](../CIRCULAR_DROP_BASELINE.md), and [fresh Stage9 review/re-audit](bus-review/REPORT.md). The prior complete ten-pass review and all archived notes remain preserved. This focused pass is not a second full five-stage review.

## Isolated harness implementation checkpoint

[Harness result and evidence](harness-review/REPORT.md): four contract questions checked, isolated modules implemented,28 new tests and original lobby/server regressions passed. No playable launcher integration yet.


## Extraction integration checkpoint

[Report and independent findings](extraction-integration/REPORT.md): own docking, cargo custody, remote-hit-safe arrival, retained overflow and sale replay. Incremental scoped review; not a new full EGM clearance. Prior reviews and failures remain preserved.
