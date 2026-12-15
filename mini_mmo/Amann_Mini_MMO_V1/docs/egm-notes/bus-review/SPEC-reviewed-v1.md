> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Circular Drop: durable bus, cargo and recovery specification

November 26, 2026. Status: proposed engineering design for independent review. No implementation or runtime acceptance is claimed.

The initial deployment keeps two combat workers and adds a separate cargo worker. Contracts remain a separate module with event-driven APIs. Worker count is not player count. More cargo workers initially serve different planet/economy partitions; splitting one planet's economy is a later, gated migration, not starting concurrent writers on its SQLite file.

## Requirements and evidence

Latest gameplay authority: [owner resolutions](CIRCULAR_DROP_OWNER_RESOLUTIONS.md). Baseline and source coverage: [handoff](HANDOFF.md). Outstanding review: [prior consolidated findings](egm-notes/current-review/consolidated_review_report.md). Those documents distinguish original-source evidence from owner observations and proposals.

Current code reference is commit `adca3fc`, original-labelled import `c274222`. The two supplied original/integrated archives were byte-identical; filenames do not establish an independent pre-integration baseline. Baseline tests compare this imported source, not an imagined earlier build.

Verified source anchors:

- `prototypes/02-combat/play-shard-conductor.js`: RAM `queue`, `awaitPhase`, APPLY/CALCULATE barriers, two hardcoded workers, core-NATS publication. No durable acceptance or replacement fence.
- `prototypes/02-combat/play-shard-worker.js`: `reset`, `applied`, `phase`; duplicate phase messages currently fault. Its weather hooks receive asynchronous state.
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

## Detailed Implementation Plan

### 1. Identity, versions and command envelope

New schemas use `v:1`, IDs of 1–128 ASCII letters/digits/underscore/dot/colon/hyphen, and safe nonnegative integer sequences. Use Node built-ins and the existing `nats` dependency; no new package. Reject unknown action names, extra authority fields from clients, nonfinite values and unsafe integers before journal acceptance.

Identity mapping: gateway-created random session token -> durable actor UUID; lobby seat is a temporary control slot, never an inventory owner. Store only token SHA-256. Reconnection reuses token/actor, never creates a second account. `shipUid` is a UUID stable across sorties; `simUnitId` is a round-local numeric projection. `holdId = shipUid + ':hold'`. `planetId`, `locationId`, `roundId`, `economyId` identify separate namespaces. All slice IDs and balances belong to `economyId='circular-test-v1'`; reject different economy IDs. No export to live accounts.

Gateway action envelope: `{v, requestId, actorId, sessionRevision, planetId, roundId, action, args}`. Gateway fills actor/session fields. Service-authentication credentials are transport metadata, excluded from retry fingerprints. Journal adds `commandSeq`, `acceptedAtMs`, `targetTick`, `conductorEpoch` and canonical payload SHA-256. All retry semantic fields remain immutable. Canonical JSON sorts object keys recursively, preserves array order, rejects undefined/non-JSON values.

A repeated `(actorId,requestId)` with identical semantic hash returns the stored acceptance/result. Changed payload returns `ID_REUSE`. Retransmission after timeout queries or repeats that same ID; clients must not manufacture another ID for the same click. Gateway allows at most one unresolved non-movement action per selected ship. Movement is sampled at tick cadence; accepted samples retain original tick order and never replay as fresh current-time input.

### 2. Bus contracts and backpressure

All subjects below are relative to existing `NATS_PREFIX`, default `amann.assault`. Browser access to NATS is prohibited. Internal handlers require a 32-byte-or-longer deployment secret plus expected role; deploy broker credentials/ACLs separately for gateway, conductor, combat, cargo, contract and diagnostics. Payload role strings alone do not confer authority. Secrets never appear in logs or browser responses.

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

Each request carries `traceId`, operation ID, producer ID and epoch; tick proposals additionally contain round/tick/worker/phase/input hash and ordered effects. Effect ID is `roundId:tick:workerId:ordinal`, not a fresh random ID on retry. Conductor rejects duplicate effect IDs with different hashes. Stable source order is `(tick, phasePriority, commandSeq, shipUid, ordinal)`; system effects use commandSeq 0. Independent mining ties use shipUid lexical order.

Timeout 2 seconds; retries reuse IDs at 250ms, 500ms, 1s, then 2s capped. Retry persists until receipt or explicit terminal rejection, not a fixed attempt count. A schema/hash/authorization error is terminal and visible; unavailable owner is retryable. Persist terminal failures with request ID and reason. Do not repeatedly requeue poison payloads.

Maximum 128 effects or 64 KiB per wire batch, split in order with batch index/count and a full-set hash. Prepare occurs only after the full set is received and validated. Missing fragments are retried; abandoned uncommitted fragment buffers are cleared during recovery. Bound accepted pending intents at 4096 per planet and 64 per actor; reject further requests as BUSY before acceptance. Accepted work is never evicted. At 75% backlog or >2s oldest pending age, stop new round admission; at 100% pause the planet until recovery. Ship motion is never published to cargo; cargo receives only changed economic outcomes.

### 3. Durable schema and atomic boundaries

Use two new database files under configurable `CIRCULAR_DATA_DIR`, default `data/circular-test-v1`. Conductor: `journal.sqlite`; cargo: `cargo.sqlite`. Both WAL, synchronous FULL, foreign_keys ON; one local writer each, no network-shared SQLite. Cargo opens InventoryStore and adds prefixed tables without changing its schema-4 `user_version`; `cd_meta.schema=1` versions the extension independently. Do not run `PersistentMissions` against this database.

Proposed tables (PK is primary key; JSON fields validated by v1 schema before insert):

| Database / table | Key and required fields |
|---|---|
| journal `cd_meta` | PK key, value; schema, economy, planet |
| journal `cd_commands` | PK seq; UNIQUE(actor,request_id); hash, payload_json, target_tick, status, result_json, accepted_ms |
| journal `cd_ticks` | PK(round_id,tick); epoch, input_json, input_hash, proposal_hashes_json, effects_json, cargo_tx_id, decision PREPARING/COMMIT/ABORT, result_json |
| journal `cd_checkpoints` | PK(round_id,tick); schema, build_hash, rules_hash, owners_json, worker_blobs_json, mode_json, weather_json, cargo_revision, command_cursor, sha256 |
| journal `cd_owners` | PK partition_id; role, worker_id, epoch, status ACTIVE/FENCED/RESTORING, checkpoint_tick |
| journal `cd_sessions` | PK token_hash; actor_id, revision, expires_ms; expire only after sortie resolution, then 30 days |
| journal `cd_outbox` | PK seq; subject, payload_json, created_ms, acknowledged_ms nullable |
| cargo `cd_meta` | PK key, value; schema, economy, partition, epoch, revision |
| cargo `cd_assets` | PK asset_id; kind crystal/hold/station/wallet, actor_id nullable, location_id nullable, capacity, quantity, status, revision, metadata_json |
| cargo `cd_lots` | PK lot_id; asset_id, beneficiary_id, grant_id, item_type, quantity, revision |
| cargo `cd_transactions` | PK tx_id; hash, epoch, tick, state PREPARED/COMMITTED/ABORTED, effects_json, result_json |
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
4. Journal stores immutable worker result digests, cargo prepared-result hash, all granted quantities and COMMIT decision in one transaction. A failed prepare that cannot be reduced results in ABORT and explicit command failure; no partial tick is published. Transport outage remains PREPARING while planet paused.
5. Durable outbox sends cargo COMMIT, never before step 4. Cargo validates exact prepared hash and applies all effects/releases reservations/increments revision/stores receipt/events atomically. Outbox retries until committed receipt. On reply loss, query/retry same transaction ID.
6. Workers accept granted quantities and finalize; conductor publishes frame and advances committed tick. A historical receipt updates UI only if its aggregate revision is newer. Every command receives terminal applied/rejected result tied to tick.

Recovery: start paused; obtain exclusive deployment lock on journal volume before incrementing conductor epoch. Another process cannot take leadership while the old one holds the local OS lock. Remote failover requires fencing the old host/volume attachment before starting the replacement; if unavailable, stay paused. Do not claim that SQLite by itself implements cross-host election.

Use checkpoint every 64 committed ticks and at pause/migration. Store packed worker state, RNGs, projectiles, pending cross-worker hits, ownership map, lifecycle/manifest, beam remainders, crystal revision, accepted-input cursor, rules/build hashes and frozen weather input. The distributed wrapper strips live weather hooks before serializing and reattaches them only after replay. Store exact sampled weather used by each replayed tick; asynchronous live reads are disabled during replay. Keep journal since oldest usable checkpoint plus all unresolved commands/transactions. Retain economic receipts/events for entire test; no automatic pruning.

Restore newest compatible complete checkpoint, replay exact inputs to last journal COMMIT without emitting new economic effects, compare each worker proposal digest, then apply stored grant result. A mismatch pauses for diagnostics; do not approximate or grant again. PREPARING without COMMIT is ABORTed durably after recovery, cargo released, and commands rejected as RECOVERY_ABORT (player may issue a new intent). COMMIT without cargo receipt must complete cargo first. Persisted accepted-but-unassigned commands keep their original relative sequence and receive the next uncommitted tick. No clock jumps for downtime.

Maintain one warm spare process with matching build/schema, subscribed to checkpoints but without ACTIVE ownership. Missing heartbeat for 3s or phase timeout 5s pauses the whole planet. At a committed boundary fence old owner, increment partition epoch durably, send latest checkpoint+replay to spare, verify digest/cursor, then activate and resume. All work/results from previous epoch are rejected, even if they arrive late. Fencing requires physical process termination or credential/assignment revocation validated at every commit, not merely a heartbeat timeout.

Combat worker count starts at two; replace `id % 2` routing with explicit ship/projectile ownership maps before adding more. Retain IDs through migration, transfer no half-tick state, and only activate a changed map at a committed boundary. Cargo scales by assigning complete planet/economy partitions, each one writer/database. Cross-partition cargo movement is rejected `UNSUPPORTED_PARTITION` initially; a future reservation coordinator is required before splitting one world's stock/holds. This limits current capacity but preserves the API/ownership boundary for independent scaling.

### 5. Quantities, reservations and extraction

One mineral unit is one integer ledger item and one capacity unit. Beam accumulator uses millionths of a unit as a safe integer. Per logical tick add `floor(rateMicrounitsPerSecond * dtMicros / 1_000_000 * strengthBasisPoints / 10_000)`; rate and strength calculations must stay within safe-integer intermediate bounds or reject configuration. Submit whole units only; retain fractional remainder. If cargo grants fewer than requested, discard ungranted whole units (no stored burst), retain fraction <1 unit; full holds stop the beam. Initial fixture rate16 units/s, center strength10000, edge2500, linear with absolute cone angle; range220, half-angle PI/4. These are test tuning defaults, not permanent weapon balance.

Crystal stock and hold capacity have the same cargo partition in this slice. The entire debit+credit is atomic. Contacts are proven by combat; cargo controls remaining quantity. At stock1 and two simultaneous requests1, the first canonical ordering receives1, second0. At hold59/60 with requests2 from distinct crystals, total grant1. Reservations serialize orbital sales/unloads against extraction and other mutations. No outgoing reserved quantity is spendable elsewhere.

Crash conversion: `floor(destroyedMaterialValue/2)` plus existing mineral cargo, once per stable loss ID. Exclude intact surviving components from destroyedMaterialValue. Initial slice has no intact-component salvage grant; its test material manifests supply values. A material101 hull yields50, not25; carried7 yields crystal57. Only crash completion creates the crystal. Depleted natural crystals remain as zero-stock tombstones keyed location+spawn ID and are omitted from render view; changing rounds never replenishes them. New locations initialize once with seed/version.

Successful extraction moves each physical ship/hold to orbit custody; it does not empty the hold into station storage. Explicit Unload action transfers `min(requested, hold available, station free)` atomically and reports remainder. Station990/1000 plus hold60 becomes station1000/hold50 after Unload60. Full station leaves hold60. Eligible Sell debits only the selected orbital lot and credits its beneficiary's wallet in one operation; never sell pending/unextracted/encumbered cargo. Default extractor is the carrier's actor for unencumbered cargo, even when the rescued hull belongs to someone else; hull ownership and cargo entitlement are distinct.

`extractionId = roundId + ':' + carrierShipUid + ':orbit'`. A manifest hash fixes every carried hull/hold at crossing. Settlement does not alter remaining surface ships. Cargo grant failure leaves extracted holds pending and nonspendable, preserving physical extraction; the initial slice's prevalidated default grants avoid a live contract lookup at crossing. General contract outage treatment remains a later feature, not an implicit default grant.

### 6. Lifecycle and event ordering

Store separate fields: `shipLocation` (ABOARD, UNLOADING, SURFACE, ASCENDING, ORBIT_PENDING, ORBIT, CRASHING, LOST), `carrierUid`, `pilotExited`, `menuEnabled`, `connection`, `settlementStatus`, `nextReady`. Never put unknown lifecycle strings into existing Sim `state`; keep original alive/crystallizing/crystallized physics states and an explicit mode eligibility filter. Docked/orbit ships do not think, move, collide, target, shoot or render as surface hulls. Serializer sends separate v1 mode metadata and preserves original codec indices.

Test manifest is one existing carrier silhouette plus three fighter-silhouette Rooks per admitted actor. Rook is a mining loadout, not a replacement global class. Carrier hull material400, Rook100, carrier mineral hold240, Rook60. Each of three Rook slots is a fixed test bay; admit only this known fit. Do not infer general fleet-builder hangar geometry from it. All manifest IDs unique; reserve all hulls before common insertion, reject overdraft rather than partial spawn.

Same-tick priority after original R15 combat: (1) fatal combat/energy/self-destruct -> CRASHING, propagating loss to every still-contained passenger including UNLOADING; (2) survive and complete geometric unload clearance; (3) docking handshake/capture; (4) orbit-crossing validation; (5) mining grants. A dead ship cannot mine, clear or extract that tick. Both workers report before conductor resolves cross-owner carrier/passenger events. Passenger loss uses explicit mode loss transition, not `Sim._kill` on unsupported 'docked'.

Unloading: first ship eligible immediately at touchdown; timed subsequent slots at touchdown+60s,+120s, subject to previous ship clearing. Sequential mode has no time gate after prior clearance. A passenger remains contained until its full collision disk is outside carrier disk (distance > carrierRadius+passengerRadius) for that tick. Start at carrier rear bay mouth, move along rear heading until clear using normal movement; collisions remain active against outsiders, carrier-passenger self collision suppressed only during exit. Carrier remains vulnerable; inability to clear delays next release. Timer alone never establishes release. Pause freezes all timers.

Docking: requester physically reaches within radius sum plus5 world units, relative speed<=10, carrier is SURFACE, free bay exists, request is accepted by carrier controller (own carrier auto-accept). Accept expires after10 logical seconds. Cross-actor acceptance grants carriage only, not control. Capture cancels mining and sets ABOARD; cargo remains in that ship's hold. Docking does not automatically transfer minerals. Requests/accepts are journalled actor actions.

Window clock starts at common insertion t=0; open `[0,1200)`, closed `[1200,2400)`, repeat in simulation seconds. Initial fixture uses uniform radiation type index0 and ship core0 ->100%. Reserve cyclic indices0..3: adjacent distance1/3 ->67%, opposite2 ->34%; do not assign historical color names without source mapping. Artificial emitters excluded. Test the entire efficiency matrix separately without claiming live weather integration. No normal descent visual redesign in this slice.

Ascent is an explicit test transition overlay on existing physics, duration12 logical seconds, requires ascent-capable carrier and held throttle. Surface Rooks cannot self-extract. Carrier remains damageable until validated crossing. Releasing throttle aborts to controlled return-to-surface transition; closure at arrival also returns toward surface, never teleports to orbit. At t1199.999 arrival succeeds; at1200 fails. Menu opens on carrier departure but spending requires orbital committed custody. The final visual/altitude path remains a separately reviewed integration step, not a completed design in this document.

Disconnection preserves ships/last heading and reconnect control unless pilotExited. Departing carrier alone does not exit pilot while controlled owned surface ships remain. Explicit abandonment destroys all remaining owned non-orbital ships and sets pilotExited. Final owned-ship extraction/loss ends participation. Disconnected terminal participants are removed from readiness barrier without next-round enrollment; connected terminal participants must ready. Pending receipts survive readiness retirement and new round. New round may not mutate old round's pending assets.

### 7. Implementation sequence and exact file boundaries

These are proposed changes, not modifications made in this review. Phase B is the next executable candidate; phases C–F require the additional visual/physics details noted below before being advertised as zero-decision implementation plans. No existing file deletion is planned. Keep new mode disabled until its phase gates pass.

| Phase | Create / Modify exact paths | Work and exit gate |
|---|---|---|
| A evidence | Create `docs/CIRCULAR_DROP_BASELINE.md` | Pin baseline commands, hardware/config, source hashes and observed results. Separate solo AI from four real players. |
| B durable protocol | Create `prototypes/02-combat/circular/protocol.js`, `journal.js`, `cargo-store.js`, `contracts.js`, `bus-protocol.test.js`, `cargo-store.test.js`; Modify `prototypes/02-combat/circular/cargo-service.js` | Implement sections1–5 and schemas. Export validators/canonical hash; `openJournal(path)`, `acceptIntent`, `prepareTick`, `decideTick`, `recover`; `openCargoStore(path)`, `prepare`, `decide`, `read`, `eventsAfter`; `resolveDefaultGrant`. Cargo service uses these only, durable file required outside tests. Keep standalone v1 subject handlers unconnected to game. Exit: conservation/replay/crash tests below. |
| C recovery integration | Create `prototypes/02-combat/circular/checkpoint.js`, `recovery.test.js`; Modify `prototypes/02-combat/play-shard-conductor.js`, `play-shard-worker.js`, `sim.js`, `geographic-weather.js` | Add v1 protocol behind `CIRCULAR_DROP=1`; preserve legacy handler path when off. Explicit ownership map, weather recording/replay, mode-aware worker snapshot and warm-spare handoff. Exit: real NATS crash matrix, two-worker replay identity and additional-owner handoff. |
| D physical round | Modify `prototypes/02-combat/circular/round.js`, `circular-lobby.js`, `server.js`, `sim.js`, `circular-drop.test.js`; Create `prototypes/02-combat/circular/round.test.js` | Replace unsafe candidate transitions; integrate manifest, mining and separate lifecycle; persistent roster/session adapter; gate new rounds. Requires exact ship exit/ascent collision/display mapping before implementation. |
| E orbit/UI | Create `prototypes/02-combat/circular/orbit-adapter.js`, `orbit.test.js`, `ui.js`; Modify `prototypes/02-combat/combat.html`, `circular-lobby.html`, `server.js` | Authenticated read/action routes using v1 bus. Reuse original inventory presentation concepts, not local mission advancement. Select one ship, pending/confirmed cargo, Unload/Sell, readiness and explicit effective percentages. Requires concrete component extraction map from orbital UI before coding. |
| F release | Modify `START_CIRCULAR_DROP.bat`, `CIRCULAR_DROP.md`, `docs/HANDOFF.md`, `CHANGELOG.md`; Create `prototypes/02-combat/circular/launch.js`, `distributed.test.js`, `docs/CIRCULAR_DROP_ACCEPTANCE.md` | Launcher starts/checks NATS, existing conductor with2 combat owners, one cargo process, warm spare and gateway, shared data dir. Check Node22 runtime and broker/dependencies explicitly. Record actual Windows/LAN/GPU acceptance before offering ZIP. |

Phase B API results use `{v:1,ok,status,operationId,revision,result,error}`; `status` is ACCEPTED/PREPARED/COMMITTED/ABORTED/REJECTED/PENDING. Errors include ID_REUSE, STALE_EPOCH, STALE_REVISION, UNAUTHORIZED, BUSY, UNSUPPORTED_PARTITION, INVALID_SCHEMA, INSUFFICIENT_STOCK, CAPACITY, GRANT_UNAVAILABLE. Retried terminal results retain original operation/revision. Read returns current revision, never an old mutation response as current truth.

Phase B uses test-only in-memory bus for deterministic fault injection plus on-disk temporary databases; no change to current launcher. Tests inject crash before transaction commit, after commit/before reply, and after durable decision/before cargo apply. Restart services against same files and compare quantities/receipts/reservations. No production data directory in tests.

### 8. Acceptance and rollback

Required protocol tests: identical retry=>one result; changed payload=>ID_REUSE; old epoch=>no write; old projection=>ignored; reversed economic sequence=>buffer/reject, never apply out of order; duplicate chunks=>same prepare; missing chunk=>no prepare; lost commit reply=>one debit/credit; crash before journal decision=>abort locks; crash after decision=>complete once; two grants to59/60=>total1; stock1=>one winner; loss101+7=>57; destroyed-before-crossing=>no extraction; storage990+hold60=>1000/50; full storage=>unchanged60; duplicate extraction=>one orbit custody event; unknown contract=>pending, not default; next round does not refill crystals; no cross-economy import/export.

Physical tests: one/three/four/eight pilots, both teams, both unload schedules, carrier death at clearance boundary, destroyed docked passengers, damage/mining same tick, consented rescue, individual extraction with continued surface control, disconnect/reconnect and retirement, pause across window edge, arrival before/at/after closure. Candidate code has not passed these.

Performance fixture must compare imported reference and candidate on the same machine/browser, four real clients, identical original ships/settings, two combat workers, five-minute capture after60s warmup. Record frame p50/p95/p99, input-to-authoritative-result p95, tick/barrier p95/p99, bus bytes/s, oldest backlog and active ship count. Proposed gate: no >10% deterioration in frame or input p95, p99 completed tick within configured interval, no sustained growing accepted backlog. Threshold is engineering proposal, not measured result or owner-observed baseline. Synthetic distributed tests supplement but do not replace four-human evidence.

Rollback closes new admission, pauses planet, reconciles every prepared transaction against journal decision, then checkpoints all roles at one committed tick. Retain both database files, WAL-safe backups, receipt/event watermarks, input cursor, build/schema/rules hashes. Do not restore an earlier database over newer receipts. Old R15 binary may run separate baseline only; it cannot resume a v1 economic world. Keep paused and roll forward with compatible repair if previous binary cannot read checkpoint/schema. Disabling mode does not discard accepted work.

### 9. Diagnostics and outstanding scope

Expose role, worker ID, epoch, last committed tick, queue count, oldest age, retry/reject counts, tx/effect IDs, bytes by subject family, checkpoint/replay duration and pause reason. Per-operation timeline retains gateway receipt, journal acceptance, worker proposal, cargo prepare, decision, cargo commit and client delivery timestamps; durations use monotonic local clocks, cross-host wall times are informational. Do not expose tokens, secrets or other actors' cargo.

The full slice is not yet implementation-ready: final descent/ascent presentation and collision mapping, extraction of reusable orbit UI components, full distributed checkpoint compatibility, production multi-host failover, arbitrary hangar geometry and same-planet cargo partition splitting need bounded follow-up designs. These do not authorize a replacement game or bypass the bus. Phase B can be assessed independently; fresh reviewers must report any remaining choices there instead of passing the whole project by implication.
