> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Circular Drop: durable bus, cargo and recovery specification

November 26, 2026. Status: proposed engineering design for independent review. No implementation or runtime acceptance is claimed.

The initial deployment keeps two combat workers and adds a separate cargo worker. Contracts remain a separate module with event-driven APIs. Worker count is not player count. More cargo workers initially serve different planet/economy partitions; splitting one planet's economy is a later, gated migration, not starting concurrent writers on its SQLite file.

## Requirements and evidence

Latest gameplay authority: [owner resolutions](CIRCULAR_DROP_OWNER_RESOLUTIONS.md). Baseline and source coverage: [handoff](HANDOFF.md). Outstanding review: [prior consolidated findings](egm-notes/current-review/consolidated_review_report.md). Those documents distinguish original-source evidence from owner observations and proposals.

Baseline configuration and measurement procedure: [baseline record](CIRCULAR_DROP_BASELINE.md).

Current code reference is commit `adca3fc`, original-labelled import `c274222`. The two supplied original/integrated archives were byte-identical; filenames do not establish an independent pre-integration baseline. Baseline tests compare this imported source, not an imagined earlier build.

Verified source anchors:

- `prototypes/02-combat/play-shard-conductor.js`: RAM `queue`, `awaitPhase`, APPLY/CALCULATE barriers, two hardcoded workers, core-NATS publication. No durable acceptance or replacement fence.
- `prototypes/02-combat/play-shard-worker.js`: `reset`, `applied`, `phase`; duplicates can fault or re-execute depending on current phase; no durable phase-key deduplication exists. Its weather hooks receive asynchronous state.
- `prototypes/shared/bus-nats.js`: request/reply and transient publish/subscribe, namespace prefix. A publish return is not a durable receipt.
- `prototypes/shared/inventory/store.js`: schema 4, `operation` transaction/fingerprint/receipt, integer item quantities. Duplicate operation returns historical result, not current inventory.
- `prototypes/shared/inventory/service.js`: trusted internal token; no public economic endpoint. `PersistentMissions.settle` in `inventory/mission.js` settles a local mission, not one ship in a shared battle.
- `prototypes/shared/integration/combat-checkpoint.js`: existing local Sim serialization/RNG restoration; not distributed recovery. Live weather hooks and shard metadata need an explicit wrapper.
- `prototypes/02-combat/circular/cargo-service.js` and `circular/round.js`: unconnected candidates. Retain paths but replace their unsafe operation/lifecycle internals only after design approval. Do not launch them against real inventory.

## Selected architecture and alternatives

| Choice | Benefit | Cost / decision |
|---|---|---|
| JetStream plus checkpointed consumers | Broker retains delivery history | Adds a second durability/consumer system; still requires atomic economic ledger and fencing. Defer for this slice. |
| SQLite command journal and transactional outbox over existing bus | Reuses transaction model and core NATS; receipts survive broker restart | Journal service and cargo service each require durable local volumes and explicit recovery. Selected. |
| Cargo in combat process | Fewer processes | Couples failure and CPU budgets. Supported only by test harness using the same bus API; not distributed acceptance. |
| Separate cargo process | Independent deployment, health, queue and CPU budget | Extra acknowledgement boundary. Selected release topology. |

The journal is owned by the existing conductor process through a new module. It does not become a new simulation or alternate conductor. Cargo owns its own database. Neither process opens the other's database. Bus delivery is at-least-once at the application level; unique IDs and atomic transactions make the economic effect occur once. No claim of network exactly-once delivery.

Role boundaries:

| Role | Writes | Receives / produces |
|---|---|---|
| Gateway | Session mapping only | Authenticated intents / durable acceptance and result |
| Conductor journal | Ordered inputs, tick decisions, assignments, outbox | Intents, worker proposals, cargo prepare receipts / apply, calculate, commit, replay |
| Combat workers | Owned provisional simulation state | Ordered tick inputs / proposed frame, contact/death/extraction evidence |
| Cargo worker | Crystal stocks, holds, lots, reservations, test wallets, receipts | Certified effects and orbital intents / prepared result, committed event |
| Contract module | Versioned obligation decisions | Lifecycle events / allocation grant or explicit no-obligation result |
| Weather | Weather state | Shared logical tick / immutable sampled field version |
| Client | Presentation only | Committed frames, pending indicators / action intent |

Contracts are not evaluated for each beam frame. Cargo uses a version-pinned allocation grant. The initial test accepts only a server-created `default-extractor-v1` grant for isolated test assets. Imported/unknown/encumbered assets are rejected at admission. A missing/unavailable grant never means unencumbered. Supply contracts, progress insurance and policy amendments are future modules.

The current isolated harness API is consolidated in [harness contract](CIRCULAR_DROP_HARNESS_CONTRACT.md). It supersedes inconsistent Appendix B signatures for that harness only, including allocation-only ABORT, contiguous event delivery and fragment bounds.

## Detailed Implementation Plan

### 1. Identity, versions and command envelope

New schemas use `v:1`, IDs of 1–128 ASCII letters/digits/underscore/dot/colon/hyphen, and safe nonnegative integer sequences. Use Node built-ins and the existing `nats` dependency; no new package. Reject unknown action names, extra authority fields from clients, nonfinite values and unsafe integers before journal acceptance.

Identity mapping: gateway-created random session token -> durable actor UUID; lobby seat is a temporary control slot, never an inventory owner. Store only token SHA-256. Reconnection reuses token/actor, never creates a second account. `shipUid` is a UUID stable across sorties; `simUnitId` is a round-local numeric projection. `holdId = shipUid + ':hold'`. `planetId`, `locationId`, `roundId`, `economyId` identify separate namespaces. All slice IDs and balances belong to `economyId='circular-test-v1'`; reject different economy IDs. No export to live accounts.

Gateway action envelope: `{v, requestId, actorId, sessionRevision, planetId, roundId, action, args}`. Gateway fills actor/session fields. Service-authentication credentials live in the outer authenticated wire envelope defined in Appendix B, excluded from semantic retry fingerprints. Journal adds `commandSeq`, `acceptedAtMs`, `targetTick`, `conductorEpoch` and canonical payload SHA-256. All retry semantic fields remain immutable. Canonical JSON sorts object keys recursively, preserves array order, rejects undefined/non-JSON values.

A repeated `(actorId,requestId)` with identical semantic hash returns the stored acceptance/result. Changed payload returns `ID_REUSE`. Retransmission after timeout queries or repeats that same ID; clients must not manufacture another ID for the same click. Gateway allows at most one unresolved non-movement action per selected ship. Movement is sampled at tick cadence; accepted samples retain original tick order and never replay as fresh current-time input.

### 2. Bus contracts and backpressure

All subjects below are relative to existing `NATS_PREFIX`, default `amann.assault`. Browser access to NATS is prohibited. Internal handlers use the role-bound outer envelope in Appendix B; broker credentials/ACLs are an additional Phase C deployment gate. Payload role strings alone do not confer authority. Secrets never appear in logs or browser responses.

| Subject | Sender -> owner | Receipt boundary / ordering |
|---|---|---|
| `circular.v1.intent` | gateway -> conductor | `accepted` only after command journal COMMIT; sequence per planet |
| `circular.v1.result.get` | gateway -> conductor | Durable status by actor/request ID; authorization checked |
| `circular.v1.tick.apply.<worker>` | conductor -> combat | Epoch, tick, input hash; cached repeated acknowledgement |
| `circular.v1.tick.calculate.<worker>` | conductor -> combat | Same phase key; cached immutable proposal |
| `circular.v1.cargo.prepare.<partition>` | conductor -> cargo | Atomic prepared reservations plus result hash; no spendable effect |
| `circular.v1.cargo.decide.<partition>` | conductor -> cargo | Durable COMMIT/ABORT decision; repeated decision returns same receipt |
| `circular.v1.cargo.read.<partition>` | gateway/conductor -> cargo | Actor-filtered current projection with revision, never raw world state |
| `circular.v1.contract.resolve.<partition>` | cargo -> contracts | Versioned grant or unavailable, not per-frame |
| `circular.v1.events.<partition>` | cargo outbox -> consumers | Durable consumer cursor, replay by sequence; publication alone does not delete event |
| `circular.v1.events.get.<partition>` | consumer -> cargo | Ordered page after cursor, max 256 entries |
| `circular.v1.health.<role>.<worker>` | workers -> diagnostics/conductor | Heartbeat every 1s; health is advisory, not ownership |

Each request carries `traceId`, operation ID, producer ID and epoch; tick proposals additionally contain round/tick/worker/phase/input hash and ordered effects. Effect ID is the bounded hash of `[roundId,tick,attemptSeq,workerId,ordinal]` defined in Appendix B, not a fresh random ID on retry. Conductor rejects duplicate effect IDs with different hashes. Stable source order is `(tick, phasePriority, commandSeq, shipUid, ordinal)`; system effects use commandSeq 0. Independent mining ties use shipUid lexical order.

Timeout 2 seconds; retries reuse IDs at 250ms, 500ms, 1s, then 2s capped. Retry persists until receipt or explicit terminal rejection, not a fixed attempt count. A schema/hash/authorization error is terminal and visible; unavailable owner is retryable. Persist terminal failures with request ID and reason. Do not repeatedly requeue poison payloads.

Maximum 128 effects or 64 KiB per wire batch, split in order with batch index/count and a full-set hash. Prepare occurs only after the full set is received and validated. Missing fragments are retried; abandoned uncommitted fragment buffers are cleared during recovery. Bound accepted pending intents at 4096 per planet and 64 per actor; reject further requests as BUSY before acceptance. Accepted work is never evicted. At 75% backlog or >2s oldest pending age, stop new round admission; at 100% pause the planet until recovery. Ship motion is never published to cargo; cargo receives only changed economic outcomes.

### 3. Durable schema and atomic boundaries

Use two new database files under configurable `CIRCULAR_DATA_DIR`, default `data/circular-test-v1`. Conductor: `journal.sqlite`; cargo: `cargo.sqlite`. Both WAL, synchronous FULL, foreign_keys ON; one local writer each, no network-shared SQLite. Cargo opens InventoryStore and adds prefixed tables without changing its schema-4 `user_version`; `cd_meta.schema=1` versions the extension independently. Do not run `PersistentMissions` against this database.

Proposed tables (PK is primary key; JSON fields validated by v1 schema before insert):

| Database / table | Key and required fields |
|---|---|
| journal `cd_meta` | PK key, value; schema, economy, planet |
| journal `cd_commands` | PK seq; UNIQUE(actor,request_id); hash, payload_json, target_tick, status, result_json, accepted_ms |
| journal `cd_ticks` | PK(round_id,tick,attempt_seq); epoch, input_json, input_hash, proposal_hashes_json, effects_json, cargo_tx_id, decision PREPARING/COMMIT/ABORT, result_json |
| journal `cd_checkpoints` | PK(round_id,tick); schema, build_hash, rules_hash, owners_json, worker_blobs_json, mode_json, weather_json, cargo_revision, command_cursor, sha256 |
| journal `cd_owners` | PK partition_id; role, worker_id, epoch, status ACTIVE/FENCED/RESTORING, checkpoint_tick |
| journal `cd_sessions` | PK token_hash; actor_id, revision, expires_ms; expire only after sortie resolution, then 30 days |
| journal `cd_outbox` | PK seq; subject, payload_json, created_ms, acknowledged_ms nullable |
| cargo `cd_meta` | PK key, value; schema, economy, partition, active_sender, authority_epoch, revision, last_final_seq |
| cargo `cd_assets` | PK asset_id; kind crystal/hold/station/wallet, actor_id nullable, location_id nullable, capacity, quantity, status, revision, metadata_json |
| cargo `cd_lots` | PK lot_id; asset_id, beneficiary_id, grant_id, item_type, quantity, revision |
| cargo `cd_transactions` | PK tx_id; UNIQUE(economic_seq); hash, origin_epoch, tick, attempt_seq, state PREPARED/COMMITTED/ABORTED, effects_json, result_json |
| cargo `cd_reservations` | PK(tx_id,asset_id); expected_revision, debit, capacity_claim; transaction FK |
| cargo `cd_grants` | PK grant_id; version, hash, policy_json, status; immutable accepted policy |
| cargo `cd_events` | PK seq; UNIQUE(effect_id); tx_id, hash, payload_json, committed_ms |
| cargo `cd_consumers` | PK consumer_id; acknowledged_seq |

All numeric balances/capacities use INTEGER CHECK >=0. Check quantity<=capacity for bounded containers. Lot totals equal their containing asset quantity; wallet balances have no lots. Every write, receipt and matching outbox event occur in one database transaction. Reservations lock whole affected asset revisions; two transactions touching the same asset cannot both prepare. No expiry automatically frees a prepared reservation. Query journal decision after recovery; unknown means remain locked and pause affected planet.

Only cargo writes these assets, including orbital test inventory. This avoids two inventory writers. Reuse `InventoryStore.operation` fingerprint/receipt transaction for each prepare/decision, with distinct deterministic IDs; the extension tables are the authoritative test ledger. Do not duplicate them into generic inventory `items` or local mission tables. This is deliberate reuse of the transaction primitive, not adoption of the local game host.

### 4. Tick commit and recovery

Normal no-economy tick: journal exact inputs -> APPLY -> CALCULATE -> journal COMMIT and result digest -> publish committed frame. Economic tick adds cargo prepare before journal decision and cargo commit after it. No client sees a spendable mining/extraction result before cargo commit. While waiting, keep the last committed frame and show pending; no further planet tick or weather/window advancement.

Detailed order:

1. Freeze input list, versioned weather samples, logical dt and assignment epoch for tick T. Persist PREPARING tick and assigned command range before sending APPLY. New commands belong to T+1.
2. Workers apply original R15 deferred hits and commands, run existing combat, then mode transitions in section 6. They return proposal plus effects, retaining their previous committed state until decision. Duplicate APPLY/CALCULATE resends cached reply; different hash at same key faults and pauses.
3. Conductor sorts/deduplicates effects. Cargo checks sender/owner epoch, stock, capacity, grants and sequence in BEGIN IMMEDIATE, reserves all touched assets and stores result. A partial prepare is never externally visible. Economic conflicts return a deterministic reduced mining grant, or terminal rejected action; not speculative extra minerals.
4. Journal stores immutable worker result digests, cargo prepared-result hash, all granted quantities and COMMIT decision in one transaction. A business-invalid prepare results in ABORT and explicit command failure; Appendix B defines attempt rollback and same-logical-tick retry. No partial tick is published. Transport outage remains PREPARING while planet paused.
5. Durable outbox sends cargo COMMIT, never before step 4. Cargo validates exact prepared hash and applies all effects/releases reservations/increments revision/stores receipt/events atomically. Outbox retries until committed receipt. On reply loss, query/retry same transaction ID.
6. Workers accept granted quantities and finalize; conductor publishes frame and advances committed tick. A historical receipt updates UI only if its aggregate revision is newer. Every command receives terminal applied/rejected result tied to tick.

Recovery: start paused; obtain exclusive deployment lock on journal volume before incrementing conductor epoch. Another process cannot take leadership while the old one holds the local OS lock. Remote failover requires fencing the old host/volume attachment before starting the replacement; if unavailable, stay paused. Do not claim that SQLite by itself implements cross-host election.

Use checkpoint every 64 committed ticks and at pause/migration. Store packed worker state, RNGs, projectiles, pending cross-worker hits, ownership map, lifecycle/manifest, beam remainders, crystal revision, accepted-input cursor, rules/build hashes and frozen weather input. The distributed wrapper strips live weather hooks before serializing and reattaches them only after replay. Store exact sampled weather used by each replayed tick; asynchronous live reads are disabled during replay. Keep journal since oldest usable checkpoint plus all unresolved commands/transactions. Retain economic receipts/events for entire test; no automatic pruning.

Restore newest compatible complete checkpoint, replay exact inputs to last journal COMMIT without emitting new economic effects, compare each worker proposal digest, then apply stored grant result. A mismatch pauses for diagnostics; do not approximate or grant again. PREPARING without COMMIT is ABORTed durably after recovery, cargo released, and commands rejected as RECOVERY_ABORT (player may issue a new intent). The logical tick is retained and the next attempt has a new attemptSeq as specified in Appendix B. COMMIT without cargo receipt must complete cargo first. Persisted accepted-but-unassigned commands keep their original relative sequence and receive the next uncommitted tick. No clock jumps for downtime.

Maintain one warm spare process with matching build/schema, subscribed to checkpoints but without ACTIVE ownership. Missing heartbeat for 3s or phase timeout 5s pauses the whole planet. At a committed boundary fence old owner, increment partition epoch durably, send latest checkpoint+replay to spare, verify digest/cursor, then activate and resume. All work/results from previous epoch are rejected, even if they arrive late. Fencing requires physical process termination or credential/assignment revocation validated at every commit, not merely a heartbeat timeout.

Combat worker count starts at two; replace `id % 2` routing with explicit ship/projectile ownership maps before adding more. Retain IDs through migration, transfer no half-tick state, and only activate a changed map at a committed boundary. Cargo scales by assigning complete planet/economy partitions, each one writer/database. Cross-partition cargo movement is rejected `UNSUPPORTED_PARTITION` initially; a future reservation coordinator is required before splitting one world's stock/holds. This limits current capacity but preserves the API/ownership boundary for independent scaling.

### 5. Quantities, reservations and extraction

One mineral unit is one integer unit in the isolated extension ledger and one capacity unit. Beam accumulator uses millionths of a unit as a safe integer. Per logical tick add `floor(rateMicrounitsPerSecond * dtMicros / 1_000_000 * strengthBasisPoints / 10_000)`; rate and strength calculations must stay within safe-integer intermediate bounds or reject configuration. Submit whole units only; retain fractional remainder. If cargo grants fewer than requested, discard ungranted whole units (no stored burst), retain fraction <1 unit; full holds stop the beam. Initial fixture rate16 units/s, center strength10000, edge2500, linear with absolute cone angle; range220, half-angle PI/4. These are test tuning defaults, not permanent weapon balance.

Crystal stock and hold capacity have the same cargo partition in this slice. The entire debit+credit is atomic. Contacts are proven by combat; cargo controls remaining quantity. At stock1 and two simultaneous requests1, the first canonical ordering receives1, second0. At hold 59/60 with requests2 from distinct crystals, total grant 1. Reservations serialize orbital sales/unloads against extraction and other mutations. No outgoing reserved quantity is spendable elsewhere.

Crash conversion: `floor(destroyedMaterialValue/2)` plus existing mineral cargo, once per stable loss ID. Exclude intact surviving components from destroyedMaterialValue. Initial slice has no intact-component salvage grant; its test material manifests supply values. A material101 hull yields50, not25; carried7 yields crystal57. Only crash completion creates the crystal. Depleted natural crystals remain as zero-stock tombstones keyed location+spawn ID and are omitted from render view; changing rounds never replenishes them. New locations initialize once with seed/version.

Successful extraction moves each physical ship/hold to orbit custody; it does not empty the hold into station storage. Explicit Unload action transfers `min(requested, hold available, station free)` atomically and reports remainder. Station990/1000 plus hold60 becomes station1000/hold50 after Unload60. Full station leaves hold60. Eligible Sell debits only the selected orbital lot and credits its beneficiary's wallet in one operation; never sell pending/unextracted/encumbered cargo. Default extractor is the carrier's actor for unencumbered cargo, even when the rescued hull belongs to someone else; hull ownership and cargo entitlement are distinct.

`extractionId = hid("extract", [roundId, carrierShipUid, "orbit"])` (Appendix B). A manifest hash fixes every carried hull/hold at crossing. Settlement does not alter remaining surface ships. Phase B validates the immutable locally stored grant before committing physical extraction; absent/invalid grants abort that attempted tick without moving custody. A valid stored grant needs no live contract lookup. General post-extraction pending-contract settlement is deferred and must be designed before accepting non-default obligations. This restriction does not erase any already committed extraction or receipt.

### 6. Lifecycle and event ordering

Store separate fields: `shipLocation` (ABOARD, UNLOADING, SURFACE, ASCENDING, ORBIT_PENDING, ORBIT, CRASHING, LOST), `carrierUid`, `pilotExited`, `menuEnabled`, `connection`, `settlementStatus`, `nextReady`. Never put unknown lifecycle strings into existing Sim `state`; keep original alive/crystallizing/crystallized physics states and an explicit mode eligibility filter. Docked/orbit ships do not think, move, collide, target, shoot or render as surface hulls. Serializer sends separate v1 mode metadata and preserves original codec indices.

Test manifest is one existing carrier silhouette plus three fighter-silhouette Rooks per admitted actor. Rook is a mining loadout, not a replacement global class. Carrier hull material400, Rook100, carrier mineral hold240, Rook60. Each of three Rook slots is a fixed test bay; admit only this known fit. Do not infer general fleet-builder hangar geometry from it. All manifest IDs unique; reserve all hulls before common insertion, reject overdraft rather than partial spawn.

Same-tick priority after original R15 combat: (1) fatal combat/energy/self-destruct -> CRASHING, propagating loss to every still-contained passenger including UNLOADING; (2) survive and complete geometric unload clearance; (3) docking handshake/capture; (4) orbit-crossing validation; (5) mining grants. A dead ship cannot mine, clear or extract that tick. Both workers report before conductor resolves cross-owner carrier/passenger events. Passenger loss uses explicit mode loss transition, not `Sim._kill` on unsupported 'docked'.

Unloading: first ship eligible immediately at touchdown; timed subsequent slots at touchdown+60s,+120s, subject to previous ship clearing. Sequential mode has no time gate after prior clearance. A passenger remains contained until its full collision disk is outside carrier disk (distance > carrierRadius+passengerRadius) for that tick. Start at carrier rear bay mouth, move along rear heading until clear using normal movement; collisions remain active against outsiders, carrier-passenger self collision suppressed only during exit. Carrier remains vulnerable; inability to clear delays next release. Timer alone never establishes release. Pause freezes all timers.

Docking: requester physically reaches within radius sum plus5 world units, relative speed<=10, carrier is SURFACE, free bay exists, request is accepted by carrier controller (own carrier auto-accept). Accept expires after 10 logical seconds. Cross-actor acceptance grants carriage only, not control. Capture cancels mining and sets ABOARD; cargo remains in that ship's hold. Docking does not automatically transfer minerals. Requests/accepts are journalled actor actions.

Window clock starts at common insertion t=0; open `[0,1200)`, closed `[1200,2400)`, repeat in simulation seconds. Initial fixture uses uniform radiation type index 0 and ship core 0 ->100%. Reserve cyclic indices 0..3: adjacent distance1/3 ->67%, opposite2 ->34%; do not assign historical color names without source mapping. Artificial emitters excluded. Test the entire efficiency matrix separately without claiming live weather integration. No normal descent visual redesign in this slice.

Ascent is an explicit test transition overlay on existing physics, duration 12 logical seconds, requires ascent-capable carrier and held throttle. Surface Rooks cannot self-extract. Carrier remains damageable until validated crossing. Releasing throttle aborts to controlled return-to-surface transition; closure at arrival also returns toward surface, never teleports to orbit. At t1199.999 arrival succeeds; at 1200 fails. Menu opens on carrier departure but spending requires orbital committed custody. The final visual/altitude path remains a separately reviewed integration step, not a completed design in this document.

Disconnection preserves ships/last heading and reconnect control unless pilotExited. Departing carrier alone does not exit pilot while any of that pilot’s owned surface ships remain, regardless of selection. Explicit abandonment destroys all remaining owned non-orbital ships and sets pilotExited. Final owned-ship extraction/loss ends participation. Disconnected terminal participants are removed from readiness barrier without next-round enrollment; connected terminal participants must ready. Pending receipts survive readiness retirement and new round. New round may not mutate old round's pending assets.

### 7. Implementation sequence and exact file boundaries

These are proposed changes, not modifications made in this review. Phase B is the next executable candidate; phases C–F require the additional visual/physics details noted below before being advertised as zero-decision implementation plans. No existing file deletion is planned. Keep new mode disabled until its phase gates pass.

| Phase | Create / Modify exact paths | Work and exit gate |
|---|---|---|
| A evidence | Create `docs/CIRCULAR_DROP_BASELINE.md` | Pin baseline commands, hardware/config, source hashes and observed results. Separate solo AI from four real players. |
| B durable protocol | Create `prototypes/02-combat/circular/protocol.js`, `journal.js`, `cargo-store.js`, `contracts.js`, `bus-protocol.test.js`, `cargo-store.test.js`, `fixtures.js`; Modify `prototypes/02-combat/circular/cargo-service.js` | Implement sections1–5 and schemas. Export validators/canonical hash; `openJournal(path)`, `acceptIntent`, `prepareTick`, `decideTick`, `recover`; `openCargoStore(path)`, `prepare`, `decide`, `read`, `eventsAfter`; `resolveDefaultGrant`. Cargo service uses these only, durable file required outside tests. Keep standalone v1 subject handlers unconnected to game. Exit: conservation/replay/crash tests below. |
| C recovery integration | Create `prototypes/02-combat/circular/checkpoint.js`, `recovery.test.js`; Modify `prototypes/02-combat/play-shard-conductor.js`, `play-shard-worker.js`, `sim.js`, `geographic-weather.js` | Add v1 protocol behind `CIRCULAR_DROP=1`; preserve legacy handler path when off. Explicit ownership map, weather recording/replay, mode-aware worker snapshot and warm-spare handoff. Exit: real NATS crash matrix, two-worker replay identity and additional-owner handoff. |
| D physical round | Modify `prototypes/02-combat/circular/round.js`, `circular-lobby.js`, `server.js`, `sim.js`, `circular-drop.test.js`; Create `prototypes/02-combat/circular/round.test.js` | Replace unsafe candidate transitions; integrate manifest, mining and separate lifecycle; persistent roster/session adapter; gate new rounds. Requires exact ship exit/ascent collision/display mapping before implementation. |
| E orbit/UI | Create `prototypes/02-combat/circular/orbit-adapter.js`, `orbit.test.js`, `ui.js`; Modify `prototypes/02-combat/combat.html`, `circular-lobby.html`, `server.js` | Authenticated read/action routes using v1 bus. Reuse original inventory presentation concepts, not local mission advancement. Select one ship, pending/confirmed cargo, Unload/Sell, readiness and explicit effective percentages. Requires concrete component extraction map from orbital UI before coding. |
| F release | Modify `START_CIRCULAR_DROP.bat`, `CIRCULAR_DROP.md`, `docs/HANDOFF.md`, `CHANGELOG.md`; Create `prototypes/02-combat/circular/launch.js`, `distributed.test.js`, `docs/CIRCULAR_DROP_ACCEPTANCE.md` | Launcher starts/checks NATS, existing conductor with2 combat owners, one cargo process, warm spare and gateway, shared data dir. Check Node22 runtime and broker/dependencies explicitly. Record actual Windows/LAN/GPU acceptance before offering ZIP. |

Phase B API results use `{v:1,ok,status,operationId,revision,result,error}`; `status` is ACCEPTED/PREPARED/COMMITTED/ABORTED/REJECTED/PENDING. Errors include ID_REUSE, STALE_EPOCH, STALE_REVISION, UNAUTHORIZED, BUSY, UNSUPPORTED_PARTITION, INVALID_SCHEMA, INSUFFICIENT_STOCK, CAPACITY, GRANT_UNAVAILABLE. Retried terminal results retain original operation/revision. Read returns current revision, never an old mutation response as current truth.

Phase B uses test-only in-memory bus for deterministic fault injection plus on-disk temporary databases; no change to current launcher. Tests inject crash before transaction commit, after commit/before reply, and after durable decision/before cargo apply. Restart services against same files and compare quantities/receipts/reservations. No production data directory in tests.

### 8. Acceptance and rollback

Required protocol tests (Appendix B adds exact message fixtures):

| Trigger / initial state | Expected result |
|---|---|
| Same ID/payload retry; changed payload | One receipt; changed payload returns ID_REUSE |
| Old authority, stale projection, reversed sequence | No write; ignore projection; SEQ_GAP |
| Duplicate or missing chunks | One prepare or no prepare respectively |
| Lost reply / crash before or after decision | Reconcile ABORT or COMMIT once from journal |
| Two crystal claims; hold 59/60 | Total mineral grant 1 |
| Crystal stock1; two claimants | One unit to first canonical claimant |
| Crash material 101 carrying 7 | One crystal containing57 |
| Destruction before crossing | No extraction |
| Extract hold60 with station990/1000 | Hold remains60; extraction does not unload |
| Explicit Unload60 after that extraction | Station1000; hold50 |
| Station full | Extracted hold retains60 |
| Duplicate extraction | One orbital custody outcome |
| Unknown grant | Precommit rejection; no default allocation |
| New round at depleted location | Zero-stock tombstone remains |
| Cross-economy import/export | Rejected without mutation |


Physical tests: one/three/four/eight pilots, both teams, both unload schedules, carrier death at clearance boundary, destroyed docked passengers, damage/mining same tick, consented rescue, individual extraction with continued surface control, disconnect/reconnect and retirement, pause across window edge, arrival before/at/after closure. Candidate code has not passed these.

Performance fixture must compare imported reference and candidate on the same machine/browser, four real clients, identical original ships/settings, two combat workers, five-minute capture after 60s warmup. Record frame p50/p95/p99, input-to-authoritative-result p95, tick/barrier p95/p99, bus bytes/s, oldest backlog and active ship count. Proposed gate: no >10% deterioration in frame or input p95, p99 completed tick within configured interval, no sustained growing accepted backlog. Threshold is engineering proposal, not measured result or owner-observed baseline. Synthetic distributed tests supplement but do not replace four-human evidence.

Rollback closes new admission, pauses planet, reconciles every prepared transaction against journal decision, then checkpoints all roles at one committed tick. Retain both database files, WAL-safe backups, receipt/event watermarks, input cursor, build/schema/rules hashes. Do not restore an earlier database over newer receipts. Old R15 binary may run separate baseline only; it cannot resume a v1 economic world. Keep paused and roll forward with compatible repair if previous binary cannot read checkpoint/schema. Disabling mode does not discard accepted work.

### 9. Diagnostics and outstanding scope

Expose role, worker ID, epoch, last committed tick, queue count, oldest age, retry/reject counts, tx/effect IDs, bytes by subject family, checkpoint/replay duration and pause reason. Per-operation timeline retains gateway receipt, journal acceptance, worker proposal, cargo prepare, decision, cargo commit and client delivery timestamps; durations use monotonic local clocks, cross-host wall times are informational. Do not expose tokens, secrets or other actors' cargo.

The full slice is not yet implementation-ready: final descent/ascent presentation and collision mapping, extraction of reusable orbit UI components, full distributed checkpoint compatibility, production multi-host failover, arbitrary hangar geometry and same-planet cargo partition splitting need bounded follow-up designs. These do not authorize a replacement game or bypass the bus. Phase B can be assessed independently; fresh reviewers must report any remaining choices there instead of passing the whole project by implication.


## Appendix B — revised Phase B executable contracts

This appendix supplies the proposed repairs from the first focused review. It governs Phase B when earlier high-level wording is less specific. It does not enable physical integration. All below APIs are synchronous database functions; only bus request/retry wrappers are asynchronous. Runtime workers are replaced by deterministic stubs in Phase B tests.

### B1. Wire authentication and bounded identity

Implement in `protocol.js`, leaving both existing bus adapters unchanged. `send(bus,subject,auth,payload)` sends JSON `{auth:{senderId,token,authorityEpoch},payload}` through existing request. `serve(bus,subject,trust,handler)` unwraps, validates, then calls `handler(payload,ctx)`; ctx contains verified senderId, role and authorityEpoch, never token. Response uses the common result envelope. Authentication errors are returned without any database write. The same wrapper is used on the in-process fault bus. Gateway is a trusted identity boundary: it constructs actorId after session verification; cargo never accepts a browser-generated wire envelope. In Phase B fixtures, a verified gateway context represents this future adapter; production session integration remains Phase D/E.

`CIRCULAR_SERVICE_TRUST` is a server-only JSON object keyed senderId, each value `{role,token}`. Require unique tokens >=32 bytes, timing-safe comparison and allowed-role lookup by subject; role is obtained from this map, never from a message. Sender reads its own entry selected by `CIRCULAR_SERVICE_ID`. Never log full wire messages. Phase B tests inject trust objects directly. Production broker authentication/TLS is a separate deployment prerequisite; do not advertise Phase B as a secured network release.

Allowed roles: gateway -> intent/result/read; conductor -> prepare/decide; supervisor -> bootstrap/activate; cargo -> contract resolve; registered consumer -> events.get. Test-only bootstrap/activate use `circular.v1.admin.<partition>` and have no HTTP route. C/D integration will add authenticated combat tick handlers; no shared-bus refactor in B.

`hid(prefix,parts) = prefix + ':' + sha256(canonical(parts))` lowercase hex. Prefix is one of cmd/tx/pre/dec/fx/extract/grant/lot/boot. Every derived ID is <=72 characters; external component IDs retain the existing 128-character limit. Store constituents separately for debugging. txId=hid('tx',[economyId,planetId,roundId,tick,attemptSeq,economicSeq]); operation IDs are hid('pre',[txId]) and hid('dec',[txId]). An effectId uses hid('fx',[roundId,tick,attemptSeq,workerId,ordinal]); extraction and grant IDs use their documented tuples. Maximum-length-component tests must succeed without relaxing InventoryStore.id.

### B2. Exact semantic messages and exports

All objects reject unknown keys, apart from fixture metadata_json which must be an object <=4 KiB with no credentials. IDs follow B1. Hashes are lowercase 64 hex. Quantities/capacities/material values <=1,000,000,000; revisions, seq, tick, attempt and epochs <=1,000,000,000. List maximum128 effects/assets per request (wire fragmentation does not raise this semantic bound); manifests <=16 holds. Use integer arithmetic, no client-supplied prices or resulting balances.

`Txn = {v:1,economyId,planetId,partitionId,roundId,tick,attemptSeq,economicSeq,originEpoch,txId,effects}`. OriginEpoch is immutable provenance; it is NOT current authorization. Only one economic transaction per attempt; orbital commands are converted to effects in the same ordered transaction. `semanticHash = sha256(canonical(Txn))`. All effects carry `{effectId,kind,workerId}` plus exactly the fields in the table. Effect order is already canonical from conductor; cargo verifies increasing phasePriority and the stable within-phase tuple stored as `order:{commandSeq,shipUid,ordinal}` on every effect. Priorities: loss0, extract1, mine2, unload3, sell4. Validate effectId against its transaction tuple and workerId/order.ordinal; duplicate effect IDs are invalid. Server-origin orbital effects use workerId=journal and shipUid=the source shipUid (or assetId when absent). Bootstrap is not a gameplay effect.

| Kind | Additional fields and preconditions | Result per effect |
|---|---|---|
| mine | crystalId, holdId, requested, crystalRevision, holdRevision; requested>0, crystal live, hold SURFACE | effectId, granted, crystalQuantity, holdQuantity |
| loss | holdId, holdRevision, crystalId, locationId, materialValue, lossId; hold not ORBIT/LOST, crystalId unused or same loss | effectId, crystalQuantity, holdStatus LOST |
| extract | extractionId, carrierActorId, grantId, manifest:[{holdId,revision}]; all holds ABOARD/SURFACE/ASCENDING and not lost; manifest unique | effectId, extractionId, holds:[{holdId,status ORBIT,revision}] |
| unload | actorId, holdId, stationId, lotId, requested, holdRevision, stationRevision; both ORBIT, actor beneficiary and station owner, same item mineral | effectId, granted, holdQuantity, stationQuantity |
| sell | actorId, assetId, lotId, walletId, requested, assetRevision, walletRevision; ORBIT mineral lot, actor beneficiary and owns wallet | effectId, sold, creditsAdded, assetQuantity, walletBalance |

Mine partial grant=min(requested,crystal stock,hold free); unload partial grant=min(requested,lot quantity,station free); sell partial grant=min(requested,lot quantity). Zero grant is valid. Sell price fixed1 test credit per unit, held in server `TEST_PRICES_V1`; reject resulting wallet >1,000,000,000 with ARITHMETIC_LIMIT, no partial sale chosen to fit wallet. All mutations work on a staged copy of affected records. Expected revisions refer to the transaction's starting snapshot; multiple effects on one record use that same starting revision and consume the staged remaining quantity in order. Any non-reducible validation failure rejects the entire prepare without reservations. Successful commit increments each changed asset/lot revision once, not per effect. All result amounts include the final staged values for that effect; read returns final transaction revision separately.

`Grant = {v:1,grantId,economyId,roundId,policy:'default-extractor-v1',holdIds:[sorted unique IDs],version:1}`. `grantId=hid('grant',[economyId,roundId,holdIds])`. Hash all Grant fields; no amendments. `resolveDefaultGrant({economyId,roundId,holdIds})` returns Grant only for fixture-created test holds recorded as unencumbered. Otherwise returns GRANT_UNAVAILABLE, never manufactures a grant for imported cargo. Initial fixture bootstrap creates these rows; resolve reads them, no network call required at extraction.

Exact function contracts (all return common envelope; close releases handle):

- `openJournal(path)` -> object `{acceptIntent,prepareTick,decideTick,recover,close}`. `acceptIntent(intent,ctx)` stores identity-validated envelope from section1, with supported actions `mineIntent`, `extractIntent`, `unload`, `sell`, and their args equal to corresponding table fields excluding effectId/order; actor fields must match verified actor. Physical validation of mine/extract is deliberately a stub in B; never expose stub to production.
- `prepareTick({roundId,tick,attemptSeq,input,txn},ctx)` persists PREPARING plus exact commandSeq list and hashes; returns txId/attempt identity. `input={commandSeqs,dtMicros,weatherVersion,workerInputHashes}`; no opaque authority from client. `dtMicros` fixture75,000; production dt integration deferred.
- `decideTick({roundId,tick,attemptSeq,decision,preparedHash,result},ctx)` accepts only PREPARING -> COMMIT/ABORT, or exact duplicate; opposite decision returns DECISION_CONFLICT. Persists outbox and terminal command statuses atomically. `result` is the exact cargo prepared result or rejected envelope. `recover()` returns ordered undecided attempts and decisions lacking delivery ACK; it does not silently guess new outcomes.
- `openCargoStore(path)` -> `{bootstrap,activate,prepare,decide,read,eventsAfter,close}`. `prepare(Txn,ctx)` returns PREPARED with `{txId,semanticHash,preparedHash,economicSeq,effects:[per-effect results],changedAssets:[full staged asset records],changedLots:[full staged lot records]}`. `preparedHash` hashes this result excluding preparedHash itself and wrapper fields. REJECTED returns error, txId, economicSeq; no reservations.
- `decide({v:1,txId,economicSeq,semanticHash,decision,preparedHash},ctx)` -> COMMITTED/ABORTED receipt. COMMIT requires matching PREPARED and preparedHash; ABORT permits preparedHash=null for a failed/missing prepare. Decision payload semantic hash is immutable. Receipt contains txId, economicSeq, decision, partition revision, per-effect results and asset revision map. Opposite decision returns DECISION_CONFLICT.
- `read({actorId,assetIds},ctx)` -> current partition revision and authorized records only. Gateway identity context comes from journal session verification, not a user-supplied actor. Actor may read owned hull/hold capacity/status and only lots benefiting them; beneficiary may read own lots in others' holds without seeing their other contents. Owner cannot sell beneficiary's lot.
- `eventsAfter({consumerId,afterSeq,limit},ctx)` -> authorized event page, limit1..256. Registered service consumer identity must match ctx.senderId. Gateway users cannot use this endpoint. `ackEvents({consumerId,throughSeq},ctx)` persists monotonic cursor <=highest returned seq, using a new `cd_consumer_deliveries` table keyed consumer with highest returned sequence. This method is included in returned cargo store object. No event deletion in B.

### B3. Transaction wrapper and sequencing

InventoryStore.operation is the sole BEGIN IMMEDIATE/COMMIT owner for cargo prepare, decide, bootstrap, activate and event-cursor mutation. Do not surround it with another transaction. Its callback is synchronous; no bus calls or awaits inside. Call `store.operation(opId,kind,semanticPayload,()=>resultEnvelope)`. Auth/active-authority validation runs first and again inside the callback before writes, including before returning cached historical receipts through an explicit authenticated receipt lookup. Only semanticPayload enters the fingerprint: prepare=Txn, decide=the six-field decision object, never auth, current epoch, timestamps or credentials. Generic `events` remains private internal audit; only committed `cd_events` is externally replayable.

Expected business rejection is a returned REJECTED envelope, so its receipt commits. Infrastructure exception throws and rolls back, returning retryable UNAVAILABLE with no acceptance claim. Map the primitive's exact reused-request error to ID_REUSE. STALE_EPOCH/UNAUTHORIZED are checked before receipt access and do not write a rejection receipt. SEQ_GAP is also nonterminal and is checked before operation; it must not cache a permanent rejection for a transaction that becomes eligible later. A prepared asset revision conflict is terminal for that attempt; coordinator ABORTs its sequence and can issue a later fresh attempt.

Journal allocates economicSeq monotonically per `(economyId,planetId,partitionId)` when it persists an economic attempt; no-economy ticks allocate none. Cargo persists `last_final_seq`, initially0. Exactly one next transaction may be PREPARED. For new seq >last_final_seq+1 return retryable SEQ_GAP {expectedSeq}, no write. For seq<=last_final_seq return the matching historical transaction receipt after auth/hash validation; missing or conflicting tx gives SEQ_REUSE. New seq=last_final_seq+1 may prepare. Duplicate prepare returns its historical prepared result even if now finalized; caller retries its stored decide payload to learn final state. Never treat that result as current asset state.

COMMIT or ABORT advances last_final_seq exactly one, including ABORT after validation failure or before any prepare arrived. An ABORT without prior prepare records txId/economicSeq/semanticHash and consumes that slot; a late prepare for it returns ABORTED, never writes assets. A failed prepare does not advance sequence itself. All orbital mutations enter this same journal allocation; they cannot bypass an earlier surface transaction even on disjoint assets. Future higher throughput partitioning is a separate design.

Outbox delivery sends one pending decision at a time per partition in economicSeq order. Persist ACK only after matching receipt; replay a duplicate on lost ACK. Replay events uses `eventsAfter` with cursor; transient publications are hints, not the sole replay source.

### B4. Authority replacement and attempts

`activate({v:1,partitionId,senderId,previousEpoch,newEpoch},supervisorCtx)` validates supervisor and newEpoch=previousEpoch+1 against persisted cargo authority, then changes active_sender/authority_epoch atomically. Identical activation returns same receipt via hid('dec',['activate',partitionId,newEpoch]); conflicting assignment rejects. Initial authority epoch0 has no active sender. Old sender requests, including reads of old mutation receipts, return STALE_EPOCH; authorized current sender may complete any historical transaction with its unchanged originEpoch/hash. No auth epoch enters its semantic fingerprint. Supervisor must fence the old host before activation; B tests model this explicit supervisor event, C must implement actual deployment fencing.

Logical tick and attemptSeq are separate. Journal allocates attemptSeq monotonically per planet starting1; row key includes it. Tick starts0 and only successful COMMIT advances it by1 and advances logical time by dt. All phase cache keys include round,tick,attemptSeq,originEpoch,inputHash. After business/recovery ABORT, persist rejection for commands assigned to that attempt, send ROLLBACK(attemptSeq,previousCommittedTick), wait all worker stub acknowledgements of restored prior state/RNG before starting next attempt. Next attempt has same logical tick, new attemptSeq and new effect IDs; it excludes rejected inputs. New unrelated inputs may enter. No retry of rejected gameplay input without a new explicit command.

Recovery PREPARING -> ABORT consumes any allocated economicSeq but no simulation time. A persisted COMMIT is irrevocable, even after epoch increment; complete cargo and finalize workers/replay to that result. If rollback/finalize ACK is lost, repeat exact phase key and return cached ACK; never start next attempt while state is unknown. Add `circular.v1.tick.finalize.<worker>` and `.rollback.<worker>` to C's interface map; B stubs implement these messages. ABORT with no economicSeq needs no cargo decision. Keep all abort rows to prevent cache/receipt collisions.

### B5. Bootstrap, lots and grant failure

`bootstrap({v:1,fixtureId,economyId,assets,lots,grants},supervisorCtx)` is allowed only in an empty isolated test partition, with fixtureId='cd-fixture-v1'. operation=hid('boot',[economyId,fixtureId]); identical repeat returns original result, changed input ID_REUSE. No public provision or arbitrary balance API. asset record fields are exactly `{assetId,kind,actorId,locationId,capacity,quantity,status,revision:0,metadata}`; kinds as section3; status SURFACE/ABOARD/ASCENDING/ORBIT/LOST/LIVE/DEPLETED as appropriate (crystal LIVE/DEPLETED; wallet/station ORBIT). Hold metadata `{unencumbered:true,shipUid}`; crystal metadata `{spawnId}`; other metadata `{}`. lot fields `{lotId,assetId,beneficiaryId,grantId,itemType:'mineral',quantity,revision:0}`. Validate totals/capacities and referenced assets/grants, no negative or orphan records. Wallet/crystal quantities have no lot rows; hold/station mineral totals require lots. Bootstrap is atomic.

Extraction changes hold status to ORBIT, keeps actorId/hull owner, and changes each lot beneficiaryId to carrierActorId under the matching default grant. It does not relocate cargo. Mine creates/merges mineral lot in hold, initial beneficiary=hold.actorId, bound to the precreated default grant. On loss remove its lots and quantity; create stable wreck crystal with quantity=floor(material/2)+cargo. Unload splits requested quantity into destination lot `hid('lot',[sourceLotId,stationId])`, preserving grant/beneficiary; full source depletion deletes source lot. Sell debits/deletes selected lot and increments beneficiary wallet. No sale of crystal or non-orbital hold; no inherited local preview price table.

| Grant condition at prepare | Phase B result / tick / custody |
|---|---|
| Locally accepted valid immutable grant, contract service offline | PREPARED normally; COMMIT may proceed from cached grant |
| Absent grant / service unavailable with no cached grant | GRANT_UNAVAILABLE rejection; coordinator ABORTs attempt; no custody change/reservation |
| Wrong hash, round, hold membership, or imported asset | INVALID_GRANT rejection; ABORT, no custody change/reservation |
| Retry after COMMIT, service now offline | Return historical receipt under current authority; do not re-evaluate grant |

There is no new physical ORBIT_PENDING contract case in Phase B. Pending transport means awaiting the existing irrevocable decision, not changing entitlement or forgetting extraction. Later general contracts need their own durable post-extraction pending-custody design before admission.

Exact economic fixtures in `fixtures.js`: actors A/B, A station990/1000, A wallet0, B wallet0, H owned by A at SURFACE with capacity60 and mineral lot L60 beneficiaryA, default grantG for H. Own extraction by A -> H ORBIT/60, L beneficiaryA, station990, wallets0. Rescue extraction by B -> H still ownedA ORBIT/60, L beneficiaryB, station990, wallets0. B cannot unload to A's station (station ownership must match beneficiary); B station initially0/1000 permits it. Own Unload60 -> H50, L50, A station1000 with destination lot10 beneficiaryA. Sell remaining50 from H -> H0, L deleted, A wallet50. Same sale ID retry leaves50 credits; new stale-revision sale rejects. Fixtures are reset separately; rescue case does not precede own-unload case.

### B6. Concrete test-message matrix

`fixtures.js` exports a canonical Txn factory T(seq=1,attempt=1,originEpoch=1) and the records above. Hash values are derived by protocol.js, not handwritten. Every invalid test asserts no balance/custody mutation; returned terminal rejection may have a durable receipt.

| Message | Valid fixture | Invalid fixture / expected |
|---|---|---|
| bootstrap | empty partition + B5 records | quantity61/capacity60 -> INVALID_SCHEMA |
| activate | previous0/new1/senderC | new3 -> STALE_EPOCH |
| intent | verifiedA, requestR1, unload args from table | client actorB in verifiedA session -> UNAUTHORIZED |
| prepare mine | crystal1, H59/60, requested2 | negative requested -> INVALID_SCHEMA |
| prepare loss | H7, material101, fresh wreck ID | H already ORBIT -> INVALID_STATE |
| prepare extract | H60, grantG, manifest[H current revision] | duplicateH or wrong grant -> INVALID_SCHEMA/INVALID_GRANT |
| prepare unload | H ORBIT60, station990, request60 | H SURFACE -> INVALID_STATE |
| prepare sell | H ORBIT50, wallet0, request50 | callerB with beneficiaryA -> UNAUTHORIZED |
| decide | matching preparedHash COMMIT | changed hash -> ID_REUSE or PREPARE_MISMATCH before first decision |
| read | verified beneficiary reads L | unrelated actor -> UNAUTHORIZED |
| eventsAfter / ackEvents | registered consumer, after0/limit10, ACK returned maximum | other consumer ID or ACK beyond returned -> UNAUTHORIZED/INVALID_CURSOR |
| sequence | send seq2 first -> SEQ_GAP; seq1 commit then retry2 | seq1 reused with different tx -> SEQ_REUSE |
| recovery commit | prepareE1, journalCOMMIT, activateE2, same decide -> one credit | E1 sender after activation -> STALE_EPOCH |
| recovery abort | PREPARING attempt1 tick0 seq1 -> ABORT; attempt2 tick0 seq2 | attempt1 late COMMIT -> DECISION_CONFLICT |
| delayed worker duplicate | completed apply/calculate attempt1 then repeat pair | stub returns cached result, never second calculation |

Error enumeration additionally includes SEQ_GAP, SEQ_REUSE, DECISION_CONFLICT, PREPARE_MISMATCH, INVALID_STATE, INVALID_GRANT, INVALID_CURSOR, ARITHMETIC_LIMIT, UNAVAILABLE, RECOVERY_ABORT. Golden tests inspect table records, reservations, last_final_seq and operation receipts, not only response shape. Use node:test and temporary directories removed in finally; run `node --test prototypes/02-combat/circular/bus-protocol.test.js prototypes/02-combat/circular/cargo-store.test.js`. This is a future command, not a reported pass.


### B7. Final bounded repairs after the single re-audit

Status: these are parent-authored corrections to the remaining four Major findings; the last independent verdict still failed readiness on the preceding v2 snapshot. These edits have not received another independent pass. B7 replaces conflicting B2 allocation/status signatures, rather than offering alternative APIs.

**IR-R1 — wire completeness.** All fragmented prepare requests use `circular.v1.cargo.fragment.<partition>`, conductor-only. Payload `{v:1,txId,semanticHash,index,count,totalBytes,chunkHash,data}`; data is base64 of a contiguous UTF-8 byte segment of canonical Txn JSON, chunkHash=SHA256(decoded bytes). Segment maximum32 KiB, count1..256, totalBytes<=8 MiB; declared total must equal assembled byte count. Every fragment uses current authenticated wire envelope. Reassembly key=(partition,txId,semanticHash); retain in memory only, maximum one transaction/partition and 8 MiB. Reject conflicting hashes/count/bytes for same tx as ID_REUSE; invalid base64/hash/size -> INVALID_SCHEMA. Identical chunk returns `{status:PENDING,result:{txId,receivedIndexes,complete:false}}`; no economic acceptance. Last chunk verifies whole SHA256, parses strict Txn, calls the SAME prepare API and returns its receipt. Completed duplicate fragments return the stored prepared receipt after authentication. Recovery drops buffers; producer resends the same chunks. Incomplete buffer expires after30 seconds without a fragment; this frees transport memory, never a durable reservation. Single-frame prepare remains valid below64 KiB. B2's 128-effect maximum still applies.

`circular.v1.result.get` maps `journal.getResult({v:1,actorId,requestId},gatewayCtx)`; return only matching actor record or NOT_FOUND. Payload actor is filled by trusted gateway from session. Result `{commandSeq,status,targetTick,attemptSeq,decision,receipt}`; statuses ACCEPTED (not assigned), EXECUTING (PREPARING), PENDING (durable COMMIT awaiting cargo), APPLIED (cargo/no-economy commit acknowledged), REJECTED (business/recovery failure). Fields not yet assigned are null. This is a current read, no historical result cache.

Committed event schema: `{v:1,eventSeq,economyId,planetId,partitionId,txId,economicSeq,effectId,kind,originEpoch,tick,attemptSeq,revision,actorIds,assetIds,result,committedAtMs}`. result equals committed per-effect result, actorIds/assetIds sorted unique affected identifiers. No token/session/secret. All changed lot/asset revisions are in result.revisions; consumers can fetch authorized current records. Create events only for COMMIT (one per effect including zero grants); ABORT remains internal audit. Publish hints on events subject, replay through events.get. `circular.v1.events.ack.<partition>` maps ackEvents; `circular.v1.events.cursor.<partition>` maps current read `cursor({consumerId},ctx)` -> `{acknowledgedSeq,highestReturnedSeq}`; same registered-consumer authorization.

**IR-R2 — allocation and visibility.** Add `journal.allocateAttempt({v:1,allocationId,roundId,tick,commandSeqs,hasEconomy},conductorCtx)`. allocationId is a fresh UUID generated once per attempted allocation and retained for timeout retry. In one transaction validate next logical tick/no outstanding attempt, increment attemptSeq, allocate economicSeq iff hasEconomy, compute txId, and store an ALLOCATED attempt row containing immutable request hash and IDs. Duplicate allocationId/same hash returns same IDs, changed payload ID_REUSE. Add `cd_allocations(allocation_id PK,hash,request_json,result_json)` and ALLOCATED state to cd_ticks. No data sent to workers before prepareTick. An allocated attempt without prepared inputs is recovered as ABORT, consuming its economicSeq if any. Its commands become RECOVERY_ABORT; time does not advance.

Replace prepareTick argument with `{allocationId,input,txn}`. txn must exactly match allocated IDs and immutable command range; no-economy uses explicit `txn:null` and hasEconomy=false. It changes ALLOCATED->PREPARING; exact duplicate returns same result; mismatched hash rejects. Economic effect IDs are constructed AFTER allocation from returned attemptSeq. Input hash includes txn semanticHash (or null). This handshake makes journal the allocator and caller the constructor, with validation preventing substituted IDs. If initialization fails before prepareTick, durable ABORT is required; do not silently recycle IDs.

decideTick COMMIT persists command status PENDING for economic work; ABORT makes REJECTED. No-economy COMMIT can mark APPLIED in the same journal transaction because no economic commit is outstanding. Add `journal.ackDelivery({txId,economicSeq,receiptHash,receipt},conductorCtx)`, requiring a matching immutable COMMITTED/ABORTED cargo receipt and prior journal decision. In one journal transaction persist receipt, ACK the outbox, and transition PENDING->APPLIED for COMMIT. Duplicate same receipt returns original delivery acknowledgement; changed receipt rejects ID_REUSE. Until ACK, result.get reports PENDING even if cargo actually committed and reply was lost. Restart repeats delivery, obtains receipt, ACKs, then exposes APPLIED. No client claims spendable balance from PENDING. The partition cargo read may show committed balance independently; command completion remains pending until its durable acknowledgement.

Add fixture: journalCOMMIT -> result.get PENDING with receipt null -> kill/reopen journal -> still PENDING -> repeat cargo decide -> ackDelivery -> APPLIED once; repeated ACK keeps result stable. No-economy allocation returns economicSeq/txId null, requires txn:null, commits time once without cargo request. ABORT delivery does not change REJECTED command status, but remains a prerequisite for allocating next economic sequence.

**IR-R3 — deterministic mining lots.** Extend mine effect with grantId. Bootstrap enforces exactly one default grant per `(economyId,roundId,holdId)`, rejecting overlapping membership with INVALID_GRANT. Each hold metadata additionally records `{grantId,roundId}`; grant membership and metadata must agree. Mine requires effect grantId equals hold metadata grantId. Bootstrap/resolve never infer between multiple grants. New mined-lot ID is `hid('lot',[economyId,roundId,holdId,grantId,'mineral'])`; merge only that exact ID and beneficiary=hold.actorId, itemType=mineral, matching grant. Different provenance lots never merge merely because item type matches. Empty hold mine2 creates this lot2; subsequent mine3 makes same lot5. A preseeded fixture mineral lot uses the same formula when meant to merge with mined minerals. Existing arbitrary fixture lot L may coexist; it is not silently merged. Duplicate/ambiguous bootstrap grant tests reject atomically.

**CB9-R1 — cursor receipts.** Add prefix `page` and `ack` to hid whitelist. Replace eventsAfter request with `{consumerId,afterSeq,limit,pageId}`, where pageId is a required UUID. Page operation ID=hid('page',[partitionId,consumerId,afterSeq,limit,pageId]), kind='circular.events.page'; all four request fields are the immutable semantic payload. InventoryStore.operation synchronously chooses ordered available events, returns an immutable page, and updates cd_consumer_deliveries.highest_returned_seq=max(existing,last event in returned page) in that callback. Empty pages are also immutable receipts. Timeout retries reuse pageId; a new poll generates a new pageId so it can observe newly committed events. Authorization occurs before historical receipt retrieval. A historical page never lowers the delivery watermark.

ackEvents semantic request exactly `{consumerId,throughSeq}`; ID=hid('ack',[partitionId,consumerId,throughSeq]), kind='circular.events.ack'. Within InventoryStore.operation validate throughSeq<=highest_returned_seq, set acknowledged_seq=max(current,throughSeq), return `{consumerId,acknowledgedSeq}` as historical receipt. Old receipt can contain an older acknowledgedSeq, so consumers use cursor() for current maxima, never overwrite current cursor with an old ACK result. Invalid cursor returns durable rejection; to retry after newly obtaining pages use a new higher valid throughSeq, or a formerly rejected exact ACK remains rejected by design. Cursor/current read requires authorization and performs no mutation. Fixtures: page P1 returns1..3; ACK3; page P2 returns4..8; ACK8; replay P1 and ACK3; restart -> cursor still8/8. Empty page P3 stays empty on retry, new page P4 sees new events. Event-read receipt retention follows the test's no-pruning policy.
