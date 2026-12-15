> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Now vs target, build 66 (2026-12-10)
Small zoom-out review of the service map, the handoff and section 0 of the reference.

## Target flow and build 66 status
| # | Step | Status in build 66 |
| :--- | :--- | :--- |
| 1 | Client to gateway | Partly: one gateway |
| 2 | Gateway to the raw-inputs stream | Missing: inputs go to the conductor |
| 3 | Validator checks inputs | Missing: the conductor checks them |
| 4 | Inputs store read by workers | Missing |
| 5 | Conductor tick and acks | Partly: it still has about 9 jobs |
| 6 | Workers' two-step tick and slice swap | Partly: ship ownership is fixed per round |
| 7 | Visibility services | Missing |
| 8 | Packed frames out through many gateways | Partly: one gateway, JSON |
| 9 | Cargo, money and mining services to the JetStream hot log | Missing: the stopgap code is frozen |
| 10 | Archiver to permanent storage | Missing |
| 11 | Crash takeover from the recovery stream and inputs store | Partly: a recorder exists; restore needs exactly 2 workers |

None of the 11 steps is fully built: 5 are partly built and 6 are missing.

## Top 5 gaps (most blocking first)
1. Shards and hand-off (M3), plus the coordinator.
2. The conductor's nine jobs.
3. JetStream is not on, so there is no raw-inputs stream, validators (M2) or inputs store.
4. No recovery stream.
5. No value path: separate cargo, money and mining services, the hot log and the archiver.

## Contradictions found, and how they were fixed
- The handoff said "one ledger"; the owner's hot-log idea replaces that. Step 9 of the roadmap now points to the hot-log proposal.
- "Journal write lanes" is absorbed by the hot log.
- Milestone numbers (M2 before M3) do not match the roadmap order (shards first). The roadmap order wins; the milestone numbers are only labels.
- No step built the coordinator or turned on JetStream. Both are now in step 4.
- Naming: "intents store" and "inputs store" are the same thing. Our choice of JetStream key-value instead of MassDrift's Valkey needs a stated reason (no extra program to run).
- Collision services and the 75 ms tick still need the owner's confirmation and justification.
