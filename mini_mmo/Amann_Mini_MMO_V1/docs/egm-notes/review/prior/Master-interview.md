> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Master interview • November 25

Source: owner's numbered answers 1–72 in the EGM conversation. This record takes precedence over earlier review language wherever the scope matches. These are design decisions and recommendations; release source certification and runtime tests remain open.

## Shared world and foundation

| Answers | Owner direction and remaining scope |
|---|---|
| 1–3 | One shared planet initially. The real game has a continuous surface: groups can meet, compete for the same crystals and drop into a battle already in progress. Radiation is the primary limit on travel. |
| 4–5 | Circular Drop is the controlled vertical slice. Set teams in the lobby, land the participating players together, exclude outside entrants. The live world's drop-in rule applies outside this slice. |
| 6–8 | Consequences continue while a location is empty, including energy depletion, crashes and crystallization. Certain weather interactions create crystals or game events. Orbit is a menu-based abstraction for now. Locate and inspect the earlier orbital GUI before designing another. |
| 9–13 | Owner delegates service boundaries, conductor role, worker ownership and cross-worker arbitration. Use MassDrift as a reference and preserve R15. First come first served was suggested for contested outcomes; specify a reproducible server order. |
| 14–16 | Keep a warm replacement worker ready; workers report impending instability. On broker failure the owner's preference is pause with an error until recovery. Recovery detail delegated. |

## Economy, custody and mining

| Answers | Owner direction and remaining scope |
|---|---|
| 17–19 | Standalone carrier fleet mode supplies test assets. Label them and isolate their inventory. Real-game ships currently arrive by descent. If planetary manufacturing is later allowed, the suggested model gives a ship a UID and records ownership at its surface location; moving it to orbit still requires physical extraction. |
| 20–21 | Destruction puts hull, parts and cargo at risk. Owner recalls a per-component salvage chance with remaining material crystallized; odds and exact treatment remain open. Players can sell minerals for credits or keep them in finite, expandable orbital storage. |
| 22–24 | Direct trades are future work. Some parts may bind on installation to preserve custom builds. No second active mode or return after personally leaving the sortie. A dropship can extract a full load while its pilot stays planetside, fills another ship and requests contractual pickup. Choosing abandonment self-destructs the remaining ships. A player may instead stay until death or extraction. Crossing from upper atmosphere into orbit successfully is the sole live-world export boundary for ships and materials. Modes without evacuation export nothing. Circular Drop menu access at dropship departure is distinct from making a particular cargo spendable. |
| 25–29 | Natural and wreck crystals use the same beam. Construction value, surviving parts and cargo all contribute to wreck accounting; avoid counting an intact recovered item a second time as crystal. Starter-beam efficiency open to recommendation. Miners earn their own contributions per second, requests granted first come first served against remaining stock. A full hold stops mining. |
| 30–32 | Field transfers support docking, a transfer module and physical jettison/pickup. A contracted pickup by B for A binds covered cargo. Otherwise B acquires the cargo upon handoff and may give it back to A in orbit once trading is available. Conflict resolution delegated for proposal. |

## Ships, transitions, sensors

| Answers | Owner direction and remaining scope |
|---|---|
| 33–37 | Hull suggested as identity. The blueprint governs visuals, spatial fit, hits, power and salvage. Component condition affects performance by percentage. Hangars account for loaded mass and nested carriers may carry ships inside them. |
| 38–40 | Ship switching is instant. The previous ship continues along its last heading. Base commands identified: set heading, retarget, dock, self-destruct, select weapon. Additional commands invited. |
| 41–44 | Landing sites must be physically reachable. Descending ships are present in the live world. Surface detection needs range, altitude and suitably oriented sensors or shared contacts. Descending ships use downward sensors, weapons and allied links. Preserve physical state across transitions; sensor contacts last only within valid coverage. Orbit remains abstract. |
| 45–48 | Steer to avoid enemies or follow guidance rings, thrust to brake and rotate weapons toward threats. Multicrew can manage power, shields and guns. No descent abort for now. During ascent reduce throttle and land gently to abort. Low-altitude dropship hops burn substantial energy in high gravity; replacement energy must be delivered. Rescue requires dock request, acceptance and open doors. Number keys suggested for switching between a boosting dropship and other ships during flight. |
| 49–52 | Four radiation types create geographic separation and affect energy drain and weapon effectiveness. All ships experience the same local field with equipment-specific consequences. Player-made permanent environmental changes deferred; possible future construction. Weather service loss freezes its last state. |
| 53–56 | Direct visual detection works, with submerged units deferred. Include IFF. Relays extend allied sensor sharing. Owner favors primarily separate altitude layers and lower cross-layer data rates; final interface design delegated. |

## Recovery, operations and acceptance

| Answers | Owner direction and remaining scope |
|---|---|
| 57–61 | Server authority. Retain pending requests durably on the bus for recovery and catch-up. Pending payouts allow other play and use of settled funds, subject to one active session and confirmed departure. Pause affected play after authoritative server failure, restore fallback, and process outstanding accepted commands oldest first before resuming. Independent combat continues during a settlement-only outage. |
| 62–64 | Operator role needs explanation. Viewer priorities: bus congestion, command path, service failures and ownership lookup from the workers. Rollback preserves all committed player transactions. |
| 65–68 | Two reference sessions at original defaults: top battle mode with one human and AI, and the four-player local test. Protect frame rate, motion, input responsiveness, latency and ship rendering. Preserve existing ship designs and silhouettes. Circular Drop must demonstrate landing, mining, fighting, mining again and launching ships. |
| 69–72 | Failure-test order delegated. Adopt a candidate for demonstrable modularity, performance, capability or better behavior. Owner leads player experience/rules and wants direct bus visibility. First implementation milestone is Circular Drop. Architecture tests belong inside that milestone. |

## Architecture recommendations for approval

Use the November 23 MassDrift Architecture Reference Addendum as a secondary transcript reference. It describes ownership-based virtual shards, typed NATS subjects, gateway, worker roles and APPLY/CALCULATE ticks. The actual original R15 ZIP and its precise live contracts still require verification. Avoid broad restructuring to imitate a reference.

| Proposed authority | Owns | Proposed handling |
|---|---|---|
| Gateway | Client connection, authenticated session/seat routing | Accept input from the browser, validate session and forward intent to its current owner. Deliver authorized snapshots and recovery status to the client. |
| Conductor | Tick, shard assignments and ownership generations | Start with two active workers and a warm spare. Apply committed effects, then calculate the next step. Monitor heartbeat gaps, rising queue age, missed tick deadlines and checkpoint lag; failover also works after a sudden crash with no warning. |
| Assigned simulation worker | Motion, hits, damage, physical docking, crystal health | Preserve current R15 allocation pending source trace. Prefer logical player/fleet shards for ships and stable location ownership for crystals. Other workers submit claims; a single crystal owner assigns a server sequence, checks hold capacity and grants only the remaining quantity. Defender's worker applies accepted damage. |
| Weather | Versioned planet, region and tile fields | Cache the last common version during outage. Derive unattended outcomes from elapsed time and recorded field history; a sleeping region need not simulate every frame. |
| Contracts | Accepted obligations, cargo reservations, rules for allocating settlement | Persist parties, cargo lot/quantity, destination, expiry, acceptance, splits and rule version. Reserve only available quantity. Separate physical custodian, beneficiary and extracted recipient. Reject overlapping exclusive obligations before acceptance. Allow explicit splits and consented amendments. Default assigns unencumbered cargo to its extractor. Freeze only disputed quantities if conflict is detected. |
| Inventory | Ship and item identity, recorded custody/location, capacity, wallet and receipts | One ledger writer. The worker certifies physical events. Atomically commit transfer, allocation and receipt using a stable operation ID. Use a pending incoming manifest when attribution or storage placement is unresolved. Recommend hull UID for the ship; a core would be a replaceable internal module such as power or command. Replacing one preserves hull identity. |
| Operations | Human administration and read-only diagnostics | The operator is the person running the server. The conductor runs game ticks. Expose message rate, bytes, oldest pending age, redeliveries, per-service backlog, failures, tick timing and sampled end-to-end command traces. Attribute congestion to actual producer, consumer or link. |

Proposed transport: ordinary NATS for replaceable snapshots; JetStream for durable commands and business events. Store and acknowledge accepted critical input before relying on replay. During broker outage, pause dependent play and surface connection status locally. Reject or visibly mark unaccepted input; never silently promise that a disconnected command was saved. Restore checkpoint, revoke the failed worker's write rights, replay accepted work in sequence per owner through the committed boundary, then resume. Never fire a stale button press as a new live shot. Give retryable transactions durable IDs. Keep replay backlog from delaying fresh visual updates. See official NATS JetStream documentation and the MassDrift addendum's recovery and input-durability rows.

Proposed layers: primary simulation per altitude band, common planet coordinates and timestamps. Exchange lower-frequency visibility summaries across quiet layers. Send crossings, sensor acquisition/loss, docking and weapon impacts promptly with one writer per ship and a confirmed ownership handoff. Reserve interfaces now for field sampling, sensor contacts, extraction, ownership transfer, contract allocation, inventory receipts and health; defer submarines, multicrew interiors, construction, dynamic scaling and the full interactive topology viewer. Include a basic bus diagnostic view with Circular Drop.

Proposed mining math: derive a mineral pool from the crystallized remainder. As a starting test let the starter beam recover 50% of mineral value removed, once. Angular falloff controls how quickly it drains crystal health. Other beams can trade efficiency against throughput. Measure concurrent beams against server-ordered contributions with the final grant capped; no material loss on a full hold. Treat the percentage and intact-component odds as unapproved tuning.

Proposed first failure drill inside Circular Drop: stop Contracts after physical extraction, continue the other players' battle, restart Contracts and replay the same receipt twice; verify one credit. Next fail an active worker mid-claim, activate the warm spare and prove one writer, one grant and consistent resumed positions. Re-run original solo-AI and four-human sessions at defaults with GPU overlays and capture paired timing. These are planned tests only.

## Radiation owner interview

The November 23 Radiation Affinities, Seams and EVA addendum records Cinder beating Bloom, Bloom beating Brine, Brine beating Halo, and Halo beating Cinder. It attributes energy-drain multipliers of 0.25 / 0.6 / 1.0 / 1.6 to an R12 field test. These are historical test settings. The following decisions concern the desired experience before choosing numbers.

1. How long should a fully charged starter ship survive when parked in its worst field? What fraction of that time should a pilot spend reaching safety after the first warning?
2. Picture a rival fighting one valley away across a hostile band. Which trip should a fresh starter ship be able to make: a one-way dash, a round trip, or a trip requiring a delivered battery or specialist escort?
3. Should an opening through a dangerous band always exist, or may a storm isolate a battle until it moves?
4. May a pilot choose to descend into a field their ship cannot survive? What does the orbital menu tell them before commitment?
5. At an overlap, does the pilot experience both fields at once, the stronger field, or a distinct seam hazard? What happens at equal strength?
6. Can a ship shelter others in its own field? If so, which ships benefit and whose battery pays?
7. Is protection fixed by installed gear for the sortie? Can mixed gear cover two affinities, and what capability does the ship give up?
8. When radiation weakens a shot, which field matters: the field at the gun, the path traveled, the target's field, or a combination? Does that rule also affect the mining beam?
9. Which weapons remain reliable in a hostile field? Should ammunition, weapon energy draw, range, accuracy or damage carry the disadvantage?
10. Can a dropship fly above a dangerous band? If so, what altitude, energy cost or exposure makes the detour a meaningful choice?
11. Which storm pairs make crystals, which trigger other events, and what should players see before each occurs?
12. Can a long-lived seam create new crystals after a miner clears it? Is fresh weather movement or a new reaction required?
13. How much can a pilot learn by sight, with their own sensors, and from an ally? Which warnings must reach a new player even without a sensor module?
14. Does exposure build up across repeated crossings or stop immediately on exit? Which effects recover, and which require repair or resupply?
15. If weather freezes during a service outage, should ships keep paying exposure from the last confirmed field, or should exposure and rewards pause together?
16. Which single radiation encounter should Circular Drop reproduce first so you can judge whether the system feels like Amann Assault?

Engineering proposal for the review: Weather publishes versioned regional field updates; each ship's owner samples its local copy. Test two ships on different workers crossing the same seam at the same tick and compare their field revision and exposure inputs. Replay the weather event and verify that only one crystal exists. The tests are pending.
