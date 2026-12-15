> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Physical deployment implementation checkpoint

November26,2026 (owner timezone). Scope: dropship manifests and physical unloading, not completed Circular Drop gameplay.

## Implemented

- New deployment module integrated into existing durable two-worker conductor; one owner per dropship/passenger family, stable ship identities and checkpointed release queues.
- Original Grayzer/capital silhouette, three Rook test ships per player using the existing fighter hull.
- Shared lobby unloading choice; readiness resets on policy change. Sequential physical exit clearance and timed60-second simulation interval, both first release immediate.
- Immediate release vulnerability, owner-checked self-destruction, carrier loss destroys still-aboard passengers in the same commit.
- Existing full-snapshot client now removes surplus pre-admission ships; aboard ships remain hidden. Peer-worker held-ship indicators are merged correctly.
- Test UI shows owned manifests and missing-feature notice. Separate START_CIRCULAR_DEPLOYMENT_TEST.bat launches an isolated localhost-only broker, gateway, conductor, two combat workers and cargo process. Original START_CIRCULAR_DROP.bat remains unchanged.

[Interface and lifecycle contract](../../CIRCULAR_DEPLOYMENT_CONTRACT.md).

## Evidence

- [Full suite](tests.txt):72 passed,0 failed,0 skipped with real NATS2.11.8 and Node24.22.3/Linux.
- [Original simulation suite](sim-tests.txt):passed, including deterministic50,000-tick soak and projectile pool checks.
- [Original server suite](server-tests.txt):passed with SEATS=2.
- [Existing lobby suite](lobby-tests.txt):1/3/4/8 pilots passed.
- New `deployment.test.js` covers manifests, recovery, schedules, physical clearance, loss ordering, command ownership, lobby policy and release-tick projectile contact across actual worker runtimes.
- New `deployment-live.test.js` starts actual NATS, standalone gateway and conductor, admits three pilots through HTTP/SSE, verifies12 unique ships, rejects another pilot's destruction request, verifies peer control indication, destroys a carrier and replaces a combat worker without duplicate manifests.
- Initial live test exposed a host restriction: OS network-interface enumeration failed after the gateway had started listening. Gateway now treats address printing as optional diagnostics; the real HTTP/NATS test passes.
- Inline JavaScript parses in both edited HTML pages. Browser visual test could not run: installed Chromium is a wrapper without its binary; the Playwright browser download also failed. [Attempt log](browser-test.txt). No screenshot, Windows launcher execution, GPU visual or performance acceptance is claimed.

## Independent review

An isolated-context read-only reviewer inspected deployment integration and found twoP1 defects:

1. Gateway restart notification used old settings and full snapshot left surplus initial skirmish ships. Fixed by adopting restart settings before hello and truncating only complete unfiltered snapshots. Regression starts with an actual skirmish client.
2. Opposing worker still saw a newly released passenger as aboard during its release tick, losing projectile contact. Fixed by staging release during APPLY and exchanging post-release owner state before CALCULATE. Regression seeds an opposing projectile at the exit, verifies release-tick claim and the existing next-tick damage debit.

Bounded re-audit confirmed both fixes and intact phase/checkpoint validation, with no additional concrete blocker found by inspection. Reviewer did not execute tests. Final queue/config checkpoint validation was added afterward and covered by the combined suite; it was not a separate full EGM clearance.

## Limits and next step

Physical cargo holds are not yet seeded into the economic service; no minerals/credits are created. Mining, docking/extraction, orbit and full battle experience remain unfinished. Rook mining loadout is not implemented. Two combat workers remain a fixture, not a permanent scaling cap. Trusted local server-process security limitations from the prior audit remain open. Full snapshots/restore validation are still correctness-first and lack sustained retention/performance qualification.

Next: connect Rook mining contact and authoritative test holds through the existing cargo transaction path, with contested stock, full-hold and crash/retry tests before extraction.
