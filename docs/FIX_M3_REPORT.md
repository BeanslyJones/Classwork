# M3 — Switch readers to per-shard subjects

Shard mode is the default. The worker switch preserves the old layout. Positions and salvos drive hit processing. Gateways join position and state for watched shards.

## MassDrift evidence and rationale

- **Workers exchange slices for readers.** Primary transcript `mini_mmo/research/massdrift_transcripts/Pasted text(20261123-000655).txt` says “we will actually share our version of the game, our slice of the game state and we'll swap that with all the other workers so everyone has a complete picture.” It also states that a visibility pod receives the shared slices and computes a subset of visibility work. This supports shard-aware readers consuming the game state they need.
- **Salvo and location for hit work.** Same transcript: “Every worker will have the location of every torpedo salvo”; and for rail guns, “every single worker is aware of every single rail gun slug” and checks against ships it owns. This supports the specified virtual-worker read inputs (`salvo` and `loc`).
- **Specialized readers.** Transcript says visibility pods perform line-of-sight checks, collision pods collision checks, gateways fan state to clients; visibility/collision require shared ship movement/location. Thus M3's `loc`-only subscriptions for gated visibility/collision pods fit the cited mechanisms. Exact NATS subjects and gateway per-shard subscription lifecycle are not stated in the transcript; those are implementation choices specified in FIX_JOBS (and need their own tests).

[OURS - gap-fill] In Build 82 the two service subscriptions are egress and durable events. Gated pods had no slice input. Egress and gated pods now receive loc, the durable logger and metrics use state, and the auditor uses all kinds. Readers require all advertised shards before releasing a tick. Incomplete groups expire using test.claimKeepTicks. The gateway uses matching map versions and one pending slot revision. Several moves superseding each other before a KV read can obscure an intermediate revision.

Adjusted legacy subject assertions in the roster and scenario tests. A planned move selects another current owner and checks the exact transition. No intermediate tests per owner. The 100-player comparison is deferred under ARC-101.
