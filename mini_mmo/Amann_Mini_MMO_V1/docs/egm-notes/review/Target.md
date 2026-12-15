> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Amann Assault review target — November 26

This is a review assembly of existing documents, not a new approved specification. The owner interview contains successive decisions and proposals. Newer explicit owner decisions supersede earlier entries on the same subject. The appended integration plan predates many interview additions and is a review target for drift. Original source documents are preserved.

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

## Owner rulings on radiation, November 25 follow-up

These rulings take precedence over earlier open questions on the same subjects. The reply numbers refer to the six questions in chat, whose order differs from the sixteen-question list above.

| Ambient radiation relative to the ship's selected core | Base weapon effectiveness | Energy efficiency |
|---|---:|---:|
| Same color | 100% | 100% |
| Either adjacent color | 67% | 67% |
| Opposite color | 34% | 34% |

Players can change their core radiation type in orbit. This establishes a radiation setting for the ship and leaves its permanent identity and the physical form of its core open. The symmetric table supersedes the historical asymmetric environmental matchup for these two statistics. Separate weapon, armor and weather reaction rules require their own evidence.

Players may land during storms and see live weather during descent. Storm reactions usually occur along the front touching a different radiation type. Whether an area is effectively isolated depends on the radiation involved. Dropship modules can protect or recharge their units. Coverage can extend 360 degrees or trade arc width for longer directional support.

Weapon definitions can specify in-flight weakening or strengthening in the local radiation and bonuses for changing radiation type. Some mining beams interact with radiation. The owner's sentence ended before specifying which effect. Energy accounting, beam effects, seam-crossing qualification and stacking remain open. No balance numbers for those effects were approved.

Proposed modular boundary: Weather publishes versioned fields. The ship worker applies core efficiency and dropship module coverage. The authority simulating a projectile or beam applies its weapon-specific rules. A projectile crossing a worker boundary carries its last confirmed radiation type and crossing count. Test a field crossing during worker handoff and verify one bonus for one physical crossing. This is a proposed test.

### Owner clarification on flight endurance, artificial protection and mining beams

At identical throttle and load, a battery that sustains 100 seconds of matched-color flight sustains 67 seconds in either adjacent color and 34 seconds in the opposite color. Artificial dropship protection preserves the underlying radiation type and halves the mismatch penalty. The resulting base weapon effectiveness and energy efficiency under one protective field are 100%, 83.5% and 67%, respectively. Recharge is a separate module effect and is excluded from these figures.

Mining-beam behavior depends on the beam model. Some deal more damage across radiation types and others deal less. The damage modifier applies to crystal health; no change in mineral yield per point of health was specified. The exact modifiers, overlap behavior of multiple protective fields and rules for repeated crossings remain open. These rulings supersede the open energy-accounting and beam-effect entries above.

### Owner clarification on overlapping radiation fields and emitter aiming

At a location, the native radiation remains in effect. Only the first artificial radiation field already covering that location can affect a unit there. Later overlapping fields add no protection and cannot displace the first field while it still covers that location. This settles the overlap question above. In opposite radiation, two overlapping protective cones therefore give the same 67% efficiency as one. Radiation emitters turn very slowly. Their exact turn rate and the handoff behavior when the first field leaves remain open.

### Owner ruling on field handoff

When the active artificial field stops covering a location, the next-oldest artificial field still covering it takes effect immediately. With no remaining artificial coverage, only native radiation applies. This settles the handoff question above. Exact emitter turn rate remains open.

## Owner answers to the twenty-question radiation batch, 1-17

Source is the owner's dictated reply in this conversation. Answers 18-20 remain pending.

1. Everyone within the dropship or its field receives the field effect, including enemies. Recharge recipient eligibility remains a separate open detail.
2. The first artificial field covering the location applies regardless of allegiance. The previously approved immediate handoff to the next-oldest remaining field still applies.
3. Emitter color can contradict the ship and produce a negative or positive effect. The earlier table treating every artificial field as beneficial is conditional and cannot serve as a universal formula. Exact composition of native and artificial effects remains unresolved.
4. Rotation behavior depends on the module. Hull-mounted and gimballed emitters are possible. The earlier very-slow aiming requirement needs reconciliation with hull rotation for fixed emitters.
5. Projection is horizontal, with no upward or downward aiming. The reply appears to allow support behind a ridge, but terrain obstruction needs confirmation because the dictated yes/no refers ambiguously to the question.
6. Recharge allocation depends on modules. Equal sharing, closest-first and farthest-first are proposed variants. Manual prioritization may be appropriate for larger multicrew vessels; dropships use their installed allocation behavior. The question used a total output of ten energy per second as an example, not an approved equipment rating.
7. Native radiation changes when a boundary passes the ship's center. Different radiation types create a mildly damaging discharge zone along their boundary. Lingering or repeatedly traversing that seam remains dangerous and discourages boundary exploits.
8. Core mismatch percentages remain fixed. Storm severity changes interference with surrounding types and the number of triggered effects.
9. Extraction depends on a passing orbital window. Missing it leaves players planetside until it returns after an unspecified interval. Repeated purchased supply deliveries can sustain survival. Radiation discourages arbitrary long-distance travel and concentration of differently outfitted fleets into one area. Window schedule, geographic footprint, delivery access and deadline trigger require definition.
10. The surface radiation occupies its own altitude layer. Ships may climb above it at high energy cost. This is compatible with the earlier ban on aborting descent back to orbit; exact altitude transition remains open.
11. Weather reactions can create small crystals. Owner asks to recover historical rules for consumption and crystal conversion. The inspected November 23 Radiation Affinities, Seams and EVA addendum sections 6 and 10 establish consuming/displacing weather and crystal formation intent, while leaving precise conversion and pair-event physics open. No verified conversion formula recovered in this targeted check.
12. The orbital map supports zooming into current live weather before committing. In-game forecasts are deferred. Third-party forecasting is a possible future outcome, with no API commitment.
13. One selected reactor/core radiation type applies across the ship for now, including weapons, shields, energy and thrusters. Mixed independently typed equipment is future scope.
14. Detailed mining-beam path behavior is deferred.
15. Special weapons primarily grow or weaken according to time spent in a radiation type. Crossing bonuses are rare and their details are delegated. Proposed review rule is a weapon-specific maximum with authoritative exposure duration and crossing records preserved on worker handoff; exact tuning remains unapproved.
16. The starter beam has a flat, predictable response. Its interaction with the universal ship-level weapon-efficiency penalty remains an explicit clarification point.
17. Selecting the generator/core radiation type in orbit is free. Equipment may respond differently to the chosen type. Selection across the whole ship remains the current model.

Architecture implications proposed for review: module data defines mounting, aiming, horizontal coverage, output and distribution policy. Weather provides native field and seam state; field arbitration identifies the oldest covering artificial emitter; the assigned simulation authority applies equipment effects. Orbital-window eligibility must be checked by the authority committing extraction, using a common schedule version and simulation time. These are design proposals pending R15 source validation.

## Owner answers to follow-up questions 18-29

Source is the owner's numbered and sequential reply on November 25. Following answer 18, statements map in order to questions 19-29 from the preceding assistant message.

| Question | Decision |
|---|---|
| 18 | Try the proposed additional half-strength penalty for contradictory artificial radiation. This is provisional playtest tuning. The previously approved beneficial-field example remains. The full composition table, bounds and positive cases require explicit definition. |
| 19 | Terrain blocks artificial projection. No terrain penetration. Supersedes the tentative interpretation that a cone could support units through a ridge. Horizontal projection still applies. |
| 20 | Rotation is fast. The question concerned rotating the hull with a fixed emitter versus slow projected-field movement. Record fast rotation as the latest direction; whether this also supersedes slow gimballed-emitter aiming requires clarification. |
| 21 | Recharge serves allies only. Artificial radiation effects still apply to everyone within the active field, regardless of allegiance. |
| 22 | The starter mining beam receives the universal ship-level 100% / 67% / 34% effectiveness. It has a flat response beyond that. |
| 23 | The planet rotates under the orbital window. Landing on its far side gives more time as planetary rotation carries the landing area toward the departure side. Delaying extraction creates a push-your-luck tradeoff with less time to call for help. Surface travel between windows and the precise map geometry remain unspecified. |
| 24 | The ship must reach orbit before its extraction window closes. Beginning ascent before closure is insufficient. |
| 25 | Supply ships can descend outside the extraction window, take substantial damage, and remain until the next window. Damage source, delivery ownership and control remain open. |
| 26 | Initial timing proposal is twenty minutes of window availability followed by twenty minutes until the next availability. Additional windows may be offered according to population. Exact geographic duration, population thresholds and changes to existing schedules require confirmation. |
| 27 | Circular Drop includes an orbital window. |
| 28 | Pause on Weather service failure. Supersedes the prior proposal to continue movement, mining and exposure against frozen weather. Scope of the pause and whether orbital-window time also pauses require clarification. |
| 29 | Approves the proposed bus diagnostic view, with historical timestamps showing how long a request spent at each stop. Include message traffic, queue age, failures and a ship trace with worker, latest command, native radiation and active emitter. |

### Consequences and proposed acceptance checks

At 34% native effectiveness, applying an additional opposite-color penalty of 33 percentage points yields 1%. This follows the literal additive interpretation of the provisional trial. Confirm that severe outcome and a lower bound before adopting a complete formula.

Proposed emitter checks cover terrain occlusion, fixed versus gimballed mounting, rapid hull rotation, oldest-field priority, immediate successor handoff, and allied-only recharge alongside universal radiation effects.

Proposed window checks cover arrival just before and just after closure, an ascent started in time but completed late, a damaged out-of-window delivery, and a weather outage during final ascent. The outage/window-clock interaction must be resolved before the last case can have an acceptance result.

Proposed bus trace contract carries one trace ID through accepted input, enqueue, receipt, processing start, processing finish, acknowledgement and retry. Record server simulation tick, wall-clock timestamps, service/worker identity and attempt number. Measure local processing durations with a monotonic clock. Queue and cross-service durations require known clock synchronization or broker-derived timing. Trace history retention and recording volume remain engineering decisions. These diagnostic fields are proposals implementing the approved historical timing requirement.

All tests in this section are planned. This entry records design decisions and review implications.


## Owner answers to follow-up questions 30-37, November 26

Source is the owner's latest dictated reply. Number 30 and number 36 are explicit. Remaining answers are mapped by meaning because the reply places the missed-window outcome before its timing confirmation.

| Question | Decision and interpretation |
|---|---|
| 30 | Halve remaining effectiveness for the specified harmful artificial-field case, replacing the earlier additive reduction to 1%. Owner described this as 16% and requested suggestions. Exactly half of the previously agreed 34% is 17%. Recommend retaining exact values internally and treating 17% as the calculated trial value; 16% remains an unresolved numerical preference, not silently approved. The complete native/artificial interaction table remains open. |
| 31 | Gimballed aiming is slower than hull rotation. Exact rates are delegated. Proposed module behavior is fast hull rotation, fixed emitters following the hull, and slower gimballed movement relative to the hull, with rates assigned per module and evaluated in playtests. |
| 32 | Start with the proposed twenty minutes available and twenty minutes unavailable at a location, repeating every forty minutes. This mapping interprets the owner's 'Yes to start' as timing confirmation. |
| 33 | A ship missing its extraction window must return to the surface. Exact control behavior on that return remains open. |
| 34 | Supply ships are flown by other players. The outer atmospheric layer is a merged radiation field once considered impassable. A gateway made from crystals found in orbit now orbits the planet and provides passage. The dangerous outer layer explains damage outside the window. Its exact damage rate is unspecified. |
| 35 | Pause the whole planet during the described Weather outage because it is an open world. In context this approves pausing movement, combat, mining, energy drain and the extraction countdown together. Engineering proposal is to use one planet simulation clock for rotation and extraction windows. |
| 36 | Additional windows are available to everyone. Accept advance announcement and honor announced closing times when population falls. |
| 37 | Start Circular Drop teams in the same native radiation type. |

### Terminology and architecture review implications

The orbital gateway is a physical part of the game fiction and passage through the dangerous outer layer. The previously proposed server gateway is a software connection and input-routing service. Use 'orbital gateway' and 'client connection service' in subsequent design prose to avoid ambiguous contracts.

Proposed orbital-window service outputs the gateway passage region, schedule revision and planet simulation time. Simulation authorities validate physical crossing and issue an extraction event. Inventory settles only a successful extraction. A planet-wide pause also stops rotation and window progression. Diagnostics and recovery must remain active to show failures and restore play. These are proposed service responsibilities for R15 interface review.

The new radiation ruling replaces additive subtraction only for the harmful case discussed. It does not establish every positive, neutral or contradictory combination. Full mixed-field balance remains a review item.

Pending design questions include the gateway's physical aperture versus regional corridor, which ships may reach orbit, whether gateways can be attacked or blocked, damaged descent rules outside the window, and manual versus automatic return when the deadline is missed. No answers to these were inferred.


## Owner revisions and answers 38-47, November 26

These rulings supersede earlier passages allowing damaged traversal of the outer shell.

- The merged outer radiation shell is impassable outside the gateway passage. Supply crews travel sideways inside the upper atmosphere in smaller atmospheric supply ships, then land or drop cargo at the destination. The trip takes longer. Entry into the atmosphere and recovery of these specialized ships require clarification.
- The orbital gateway consists of multiple crystal-built stations arranged in a circle. The exact passage geometry remains open.
- Answer 39 approves ascent guidance showing a reachable corridor and estimated arrival time.
- Answer 40 requires ships without dropship-capable ascent technology to be carried. Ships are designed for particular operating regions. Energy and thrust alone do not establish orbital capability.
- Answer 41 preserves manual control when the window is missed. The pilot returns to the surface.
- Answer 42 permits combat during ascent/descent. The actual gateway cannot be touched. All ships in the high-altitude transition share the same plane. Details of station collision and weapon behavior remain unspecified.
- Answer 43 explicitly prohibits traversing the outer shell, superseding previous outside-window damage/survival proposals.
- Answer 44 tentatively accepts mixed deliveries of replacement ships, ammunition, repair parts and energy, within cargo limits.
- Answer 45 requests field-selectable recharge access with example thresholds of under 25 for squad, under 50 for faction, under 75 for fleet and under 99 for allies. Which ship's percentage sets the tier, cumulative eligibility, affiliation relationships and exact cutoff behavior require clarification.
- Answer 46 confirms generation cannot keep up with planetary shield drain. Generation continues but stored energy is depleted. Net rates remain balance parameters.
- Answer 47 approves a short synchronized countdown before resuming the planet after recovery.

### Recharge recommendation for owner review

Interpret the thresholds as the supplying ship's remaining stored energy, pending owner confirmation. Use cumulative allowed groups: below 25% squad; 25% to below 50% squad plus faction; 50% to below 75% those groups plus fleet; 75% and above all approved allies. Stop charging an individual recipient at 99% as a separate proposed setting. This interpretation of 99% is a recommendation, not an established owner rule. Preserve custom groups because squad, faction and fleet relationships may overlap without forming one hierarchy.

The pilot selects an access policy in the field. Installed modules still determine equal, nearest-first or farthest-first distribution among eligible recipients. This reconciles selectable group access with the earlier decision to reserve manual individual-ship prioritization for larger multicrew vessels. Recommend an independently adjustable self-reserve cutoff and small hysteresis to prevent rapidly oscillating tiers. Values await approval.

### Review implications

Lateral atmospheric delivery requires the shared high-altitude simulation to represent travel, interception and cargo release. Validate operating-region and ascent capability in the ship blueprint. The extraction authority accepts successful passage through the gateway only. Atmospheric cargo delivery updates physical custody and contract progress; orbital inventory settlement still requires successful extraction. Test shell rejection, lateral interception, manual aborted extraction, mixed-cargo delivery and synchronized pause/resume. These are proposed checks pending implementation review.

## Owner answers 48-54, November 26

- 48. Recharge access thresholds use the supplying ship's remaining energy and are adjustable. Group accumulation was proposed but not explicitly resolved in this reply.
- 49. The 99% figure concerns supply access. It is not an approved recipient charge ceiling. Exact eligibility at or above the configured highest threshold remains unspecified.
- 50-51. Supply designs vary. Expensive ships can perform both atmospheric supply operations and independent orbital transit using appropriate technology. Cheaper atmospheric craft are released from carriers and rely on carriage for return. Both variants are supported in the design. The outer shell remains impassable outside the gateway passage.
- 52. Physical supply cargo is dropped into a predesignated area and may be intercepted or collected. Existing contracts continue to govern covered cargo. Exact delivery-completion criteria remain open.
- 53. Players may remain on the shared high-altitude plane to escort or ambush supply traffic while sustaining their energy requirements.
- 54. The station ring creates a huge opening, miles wide, supporting broad passage. Exact dimensions are unspecified.

Proposed modular contract: a supply mission references a designated drop area, cargo manifest, accepted agreement and delivery state. Module access rules use supplier energy, configurable thresholds and approved relationships. Cargo release, arrival in the area, pickup and orbital extraction are distinct authoritative events so contracts can specify which completes delivery. These are architectural proposals, not additional gameplay approvals.

## Owner answers 55-62, November 26

- 55. Delivery completion and method are contract-specific. Airdrops have quantity and item-type limits. Heavy items require landing and physical unloading or suffer damage/destruction. The agreement specifies multiple airdrops versus a large landed delivery, along with the completion condition. No universal default completion event was approved.
- 56. Owner answered yes to a question offering proportional payment or contract-defined partial acceptance. Partial-delivery handling belongs in the contract; a universal proportional-payment default remains unconfirmed.
- 57. For supply jobs, the requester makes a deposit and the delivering player purchases the supplies using that deposit. Deposit custody, spending restrictions, unused funds and loss allocation remain open.
- 58. The requester may propose a new drop area; the delivery pilot must accept the change.
- 59. Multiple cargo-drop designs exist, including jettison. The cheapest version uses a parachute and can be caught by a ship. If it hits the ground, it crystallizes. This specific ground-impact behavior does not establish the behavior of other pod types.
- 60. Recharge-access tiers are cumulative, retaining the groups eligible at lower tiers.
- 61. Support contracts may temporarily authorize recipients outside the supplier's normal allowed groups. Whether that authorization overrides energy-reserve cutoffs remains unspecified.
- 62. Fleet means a clan of players in the social/access system. Use 'personal ships' or 'personal ship roster' where earlier prose meant one player's collection of ships. Clan membership alone does not establish permission to control another player's ships.

### Proposed contract and cargo interfaces for review

Record the accepted cargo manifest, permitted delivery methods, drop or landing area, partial-delivery terms, requester deposit and pilot acceptance of amendments. Validate item mass/type and cargo-release limits against the chosen drop equipment. Physical arrival, interception, damage, unloading and crystallization are simulation events. Contracts evaluate those events against the accepted agreement. Inventory and wallet authority record purchases, custody and payment with stable operation IDs so replay cannot repeat a purchase or payout. These interfaces are proposals pending R15 source validation.

Recommended deposit design for owner review: reserve funds for the accepted supply manifest, allow the supplier to make eligible purchases against it, return unused funds when the job closes, and account for the delivery fee separately. Owner has not yet approved these restrictions or the loss policy. Default partial payment, diversion/theft, crash losses and recovery rights still require decisions.

## Owner answers 63-70, November 26

- 63. Approves server-held purchase funding restricted to the agreed supplies.
- 64. Partial delivery is acceptable only if it can be in one load. The exact meaning of this condition remains open. Owner raises reimbursement when a supplier is shot down.
- 65. Loss and reimbursement rules must be contract-dependent. Owner requests an initial contract design pass.
- 66. Delivery-fee reservation and release behavior is delegated for recommendation.
- 67. An agreed airdrop fulfills its delivery obligation when correctly dropped within the designated area. Recipient absence, death or failure to catch the cargo does not invalidate that completed delivery. Subsequent ground crystallization of an uncaught cheap container does not reverse fulfillment. This supersedes the earlier suggestion that crystallization automatically fails an airdrop contract. Other delivery types retain their own completion conditions.
- 68. Orders may specify primary, secondary and tertiary acceptable items. For power cells, lower-grade replacements may use a quantity sufficient to supply the equivalent ordered energy. If no acceptable item can be purchased, the applicable order is void. Whether one unavailable line voids a whole multi-line contract remains open. Unlisted substitutions still need an agreed amendment.
- 69. Contractually guaranteed energy takes priority over ordinary supply controls. Contracts can supersede access and reserve settings within the accepted obligation. Allocation among conflicting contracts remains open.
- 70. Permission to control another player's ships is a unique fleet-operation or mission permission, outside contracts. Clan membership does not grant it automatically.

## Contracts first pass for owner review

Status is a proposed modular design informed by the owner rulings above. Defaults and commercial terms in this section are recommendations unless explicitly marked as approved. This is an in-game rules design.

### Agreement and version

Each agreement records parties, operation type, cargo or energy quantity, location and deadline, permitted method, completion evidence, purchase budget, service fee, alternatives, partial-delivery terms, loss coverage, cancellation and amendment terms. Both parties accept the same version. Later changes require acceptance by affected parties and apply prospectively. Server-confirmed completed obligations retain their original terms. A plain-language preview explains payment triggers and each party's exposure before acceptance.

### Funding and procurement

Approved purchase funding is restricted to accepted supplies. Recommend reserving the delivery fee at acceptance as a separate amount so a successful delivery can be paid. Authorized purchases debit the reserved budget and create identified cargo lots. Each order line has an ordered fallback list, price cap, condition and quantity basis. The power-cell example uses total usable energy, with physical cargo capacity checked for the larger quantity of smaller cells. Only preapproved alternatives can be selected automatically. No acceptable purchasable option leads to a void outcome for the scope specified in the contract and return of unused reserved funds. Purchased cargo already in transit requires the contract's cancellation/recovery terms.

### Delivery and payment

Airdrop, landed unloading, transfer, extraction and energy supply each have their own completion event. For the approved airdrop rule, the server verifies agreed cargo, equipment, quantity and designated drop area at the agreed delivery event. Recipient pickup is unnecessary for that contract type. Landed delivery requires physical unloading if specified. Extraction requires successful entry into orbit. Energy supply counts energy actually transferred. A contract can contain several delivery lots, each with its own quantities and completion evidence. Partial-payment permission and allocation are explicit fields; the owner's one-load qualification requires clarification before a default is selected. Recommendation is to release the reserved fee against fulfilled lots and retain the remainder until the agreement ends.

### Loss and reimbursement

Recommend configurable clauses for cargo loss, carrier damage/destruction and delivery-fee guarantees. Each clause specifies qualifying events, beneficiary, payer, payout cap and funding source. Options include customer-carried cargo risk, supplier replacement obligation, and separately funded carrier-loss coverage. As an initial proposed template, the requester bears the cost of cargo bought from their deposit, the pilot bears their own ship risk, and fulfilled delivery earns its fee. Parties may negotiate funded compensation for a shot-down pilot or a guaranteed attempt fee. This template is unapproved.

Reimbursement moves funded credits according to accepted terms. It does not automatically recreate cargo or ships. Server destruction evidence triggers the loss clause once, and later salvage/recovery uses the agreement's recovery rights to avoid settling the same value twice. Intentional destruction and self-destruct eligibility must be explicit policy fields. A failed attempt can close a contract, leave replacement delivery due, or permit retry according to its terms.

### Guaranteed energy and permissions

Accepted guaranteed-energy obligations outrank ordinary access tiers and reserve preferences for the promised quantity and duration. Recommend reserving available energy capacity when accepting an obligation and rejecting incompatible overlapping guarantees. Physical depletion, destroyed emitters, lost range and outages produce recorded interruptions evaluated by contract terms. The system cannot transfer nonexistent energy. Fleet/mission permissions independently govern ship control and can reference operation participants without being granted by a commercial contract.

### Service boundaries and bus evidence

Contracts owns accepted terms, amendments, obligation progress and settlement instructions. Inventory/wallet owns funds, cargo identity and durable receipts. Simulation owners certify physical release, unloading, capture, destruction, extraction and energy transfer. Market/procurement checks available items and executes authorized purchases. Fleet/mission authority owns control permissions. These proposed boundaries must be reconciled with actual R15 interfaces before integration.

Each operation carries contract ID, version, lot/obligation ID, operation ID, authoritative simulation tick and trace ID. Stable operation IDs make retrying a purchase, drop or settlement produce one result. Reserve state stays pending until the owning ledger acknowledges it; recoverable failures resume from recorded state. Bus history links request, validation, reservation, purchase, physical event and settlement with queue and processing durations. Contract deadlines tied to play use planet simulation time during the approved planet-wide pause.

### Acceptance cases and rollback

Planned checks: a valid drop pays even when the recipient is absent and the cargo later crystallizes; a heavy item released contrary to terms fails the relevant obligation; an approved fallback supplies equivalent energy within budget and hold capacity; unavailable alternatives void the configured scope; shot-down cargo and carrier settle according to separate funded clauses; guaranteed recharge overrides ordinary cutoffs for the accepted quantity; fleet control remains permission-gated; replayed events pay once; a service restart resumes a pending purchase without a duplicate debit.

Proposed rollout is a selectable contract ruleset with version-pinned active agreements. Rollback disables new acceptance under the new ruleset while an existing compatible handler finishes or resolves already accepted obligations. Pending funds, cargo and obligations remain auditable. Source validation and runtime checks are pending.

## Owner answers 71-76 and live procurement revision, November 26

- 71. Owner requests the relevant thread context and a recommendation before deciding partial delivery, and asks whether contracts need a worker. No partial-delivery rule was approved by this question.
- 72. Loss reimbursement mainly concerns the pilot's ship. Owner proposes a requester-set maximum ship reimbursement amount. Recommend recording that cap explicitly for pilot acceptance and funding it separately from cargo and delivery fees.
- 73. Orders are live and display available supply. The requester buys and reserves supplies immediately, assigns Bob in the agreement, and authorizes Bob to collect those identified items under the requester's account and deliver them. This supersedes the earlier deposit-funded supplier purchasing workflow. Pickup authority should be limited to the accepted reserved cargo. It does not give Bob general account access. Accepted fallback preferences remain relevant if supply changes before purchase confirmation.
- 74. Ship-loss eligibility exclusions are delegated. Proposed initial coverage excludes self-destruct and deliberate destruction attributable to the covered pilot; qualifying combat loss is server-evidenced. Jettison and release are assessed against the chosen delivery or loss clause. Authorized airdrops are valid operations. Coverage edge cases remain explicit selectable terms.
- 75. Airdrop completion is judged by where cargo is released. The accepted method, cargo, quantity, area and deadline must be satisfied. Subsequent drift, missed catch and ground crystallization do not reverse completed release-based delivery.
- 76. Tentatively accepts proportional payment for actual guaranteed energy delivered and refund of the unearned reserved remainder after an unrecoverable interruption. Record as a proposed default subject to contract terms.

### Decision brief for question 71

Confirmed context: requesters may specify multiple airdrops or one large landed delivery; airdrops have item and capacity limits; heavy items need landing/unloading; recipient absence/death does not invalidate a valid release; cargo may be intercepted or destroyed before delivery; different items and approved substitute quantities may have different capacities and values; latest procurement gives the requester paid, reserved stock with delegated pickup; ship-loss reimbursement is a separate negotiable obligation; all completion and payment terms are agreement-specific. The one-load qualification from answer 64 remains unresolved.

Recommendation: make each planned load a delivery lot with a specified cargo manifest, method, destination and fee share. Choose 'divisible' or 'complete lot required' per lot. A divisible lot pays the fee assigned to successfully delivered items/quantities. A complete lot pays upon delivery of the full accepted set. Weight fee shares by agreed line-item value or explicit fee allocation; avoid assuming that eight heterogeneous containers equal 80% of the job. Multiple planned trips use separately agreed lots under the same live contract. The same cargo identity can fulfill its assigned obligation once. Replacement cargo is assigned explicitly after a loss.

Illustrative proposal: requester buys ten identical power cells and reserves a 100-credit delivery fee for one divisible airdrop. Bob releases eight correctly inside the area, then loses the last two when shot down. The completed portion earns 80 credits. The remaining 20 follows the retry/close terms. The requester's loss is the two undelivered cells already purchased. Bob's ship reimbursement is evaluated separately under the accepted coverage and cap. A complete-lot agreement has its own explicit consequence for delivering eight and losing two. No example amount is an approved game balance value.

### Live order behavior proposed for review

Display availability live, but confirm purchase only when authoritative stock allocation, debit and cargo reservation succeed consistently. An assigned pilot receives scoped pickup authorization for those cargo lots. Before acceptance the requester can revise the offer. After acceptance, live status keeps updating; changes to destination, quantity, payment, risk or cargo require the affected pilot's agreement. Completed work retains its accepted terms. Cancellation releases pickup authority and settles reserved/purchased items according to their actual location and the accepted cancellation terms. An item shown in stock can be sold before checkout; the server then offers only preauthorized alternatives or reports that purchase failed, without a duplicate debit.

### Contracts service recommendation

Use an independently deployable server-side Contracts service with explicit APIs, durable state and bus consumers. Begin with one active contract processor and recovery capability. R15's two combat simulation workers continue owning physical simulation. Contracts evaluates agreements and emits settlement instructions. Inventory/wallet owns purchases, reservations, custody and credits. Simulation owners emit accepted release, unloading, transfer, destruction and extraction evidence. Fleet/mission permissions own ship-control authorization.

Contract ownership is one active writer per agreement. Every request carries an operation ID; physical evidence carries event ID, authoritative tick and contract version. Record the consumer position and resulting obligation update durably so replay produces one transition. Settlement requests have stable IDs and ledger acknowledgements; an unacknowledged request stays pending and can be retried without a second payout. During recovery, prevent two processors from committing the same agreement. Later capacity can partition agreements by contract ID while preserving ordering within each agreement. These are proposed implementation constraints pending R15 source review.

Keep per-frame motion and aiming on simulation workers. Guaranteed energy is authorized through a versioned local grant and accounted for through authoritative transfer records, with bounded reporting and recovery behavior to be designed. Avoid one synchronous contract request for every ship each frame. Bus diagnostics expose contract/version, operation, lot, owner, arrival/departure timestamps, wait/processing duration, retry and settlement receipt. Preserve the existing owner-approved planet-wide Weather pause separately from the pending contract-only outage policy.

Proposed tests add a stock race at checkout, pickup restricted to reserved lots, contract amendment during transit, partial delivery followed by ship loss, repeated destruction evidence, and restart between a payout request and its ledger acknowledgement. Rollback keeps active agreements pinned to their accepted rule versions. This is documentation only; implementation and runtime verification remain pending.

## Owner correction to question 71, November 26

For a single-load contract, the delivery fee is all-or-nothing. A genuine tracked delivery attempt earns the full agreed fee even if delivery fails. It is not prorated by the fraction of cargo successfully delivered. This supersedes the proposed ten-cell/eight-delivered example and the proposed single-load partial-payment default above. A successful delivery is sufficient evidence of an attempt. The owner relies on recorded delivery activity to verify unsuccessful attempts. The exact qualifying criteria and payment timing require definition. This ruling does not approve a specific multi-load payment schedule or change the separate guaranteed-energy metering rule.

Ship-loss reimbursement remains a separate obligation with the requester-set maximum accepted by the pilot. Earning a delivery fee does not itself establish entitlement to ship reimbursement or refund purchased cargo. Owner reiterates modularity and scalability as requirements.

Proposed architecture: simulation authorities produce shipment and attempt evidence; a versioned attempt policy evaluates the agreed conditions; Contracts records one fee entitlement for the load; Inventory/wallet settles it once using a stable operation ID. Attempt policy is a replaceable module within the Contracts service initially. A module boundary does not require a separate process. Record authoritative pickup, departure, route progress, release, interception, destruction and cancellation as relevant evidence. Attempt evaluation is event-driven, with periodic bounded progress records where necessary. High-frequency movement remains in simulation.

Scale contract processing by assigning each contract to one active owner and partitioning by contract ID. Preserve event ordering within a contract, recover from persisted progress, and reject stale-owner commits. Bus diagnostics connect attempt evidence, policy version, entitlement and payment receipt. Planned checks include unsuccessful qualifying attempt paid in full, successful delivery paid in full, unqualified cancellation unpaid under its agreed terms, repeated evidence producing one fee, and ship coverage evaluated independently. Eligibility criteria and timing remain review items; tests are pending.


## Detailed Implementation Plan

# Circular Drop integration proposal for owner review

Latest owner rulings and proposed architecture are in Master-interview.md, indexed to answers 1–72. The real game is one continuous shared planet with live drop-in battles. Circular Drop is a team-configurable, closed-lobby vertical slice. The standalone carrier test cannot export assets. In the real game, successful extraction across the upper atmosphere transfers ships and materials to orbit. Opening orbital menus and settling extracted cargo are distinct events.

## World persistence, player economy and service outages

Owner decisions, November 25. A drop at a new location encounters new crystals. Returning to the same location restores the crystals left there, including wreck crystals. Live-world assets persist. Standalone modes without evacuation keep test assets isolated; only successful upper-atmosphere extraction transfers live units or materials into orbit. If Contracts or Inventory goes offline, surface combat continues and affected extraction payouts wait for the service to recover.

Proposed implementation and acceptance tests:
- Key battlefield state by persistent location. Release idle simulation workers and restore the location on demand. Mine out one crystal, leave a second intact, visit a new location, then return after a worker restart. Verify the first stays depleted and the second is still present.
- Track live holdings by UID and physical location. Test that a standalone asset cannot enter orbital inventory and that one live ship cannot be deployed twice.
- Record the authoritative extraction manifest durably before acknowledging it. Deliver the pending settlement through NATS on recovery. Contracts resolves recipients before Inventory posts the award. Retry the same extraction ID after a lost reply and verify exactly one payout while unrelated combat keeps ticking. A lookup failure must never trigger the default contract.

## November 25 owner rulings from the seven-question review

1. After dropship departure the player may abandon remaining ships and return to orbit. Another player can pick them up before abandonment. Choosing abandonment self-destructs the remaining ships and ends pickup eligibility. The player may self-destruct their ships at any time. Once the player leaves the surface, they cannot return to that sortie. Market access still opens at dropship departure.
2. An unpowered surface ship crashes into the planet and crystallizes. This is an energy-depletion outcome, distinct from an unattended powered ship drifting.
3. Initial mining yields minerals. The weapon-style mining cone drains crystal health most strongly at its center. Wrecks crystallize on impact. A depleted crystal despawns. The original component-per-threshold proposal is superseded for the initial mode. Mineral quantities, recovery percentage by beam type and simultaneous-miner accounting remain tuning questions. Preserve the earlier 50% wreck-material rule pending a decision on how beam-specific percentages interact with it.
4. The earlier universal salvage rule is superseded. The owner intends Circular Drop to feature Rooks, either every ship or at least every other ship. Exact roster and other salvage-capable classes remain open. Wreck eligibility is immediate and independent of faction for capable ships, including under fire.
5. Radiant Warfront is understood as an earlier name for Amann Assault. Directional Front is a separate game; the historical handoff describes a land RTS. The specific territory-game comparison is a recollection. Current Amann Assault control is one ship at a time. Retain multi-ship selection as an option for later server-side enablement. Requiring a command module is a proposal.
6. Ships and parts vary in size. Larger ships support larger parts. Each hull has its own outline and ships must physically fit their hangars. Candidate nesting: small craft in small hangars installed in larger hulls, medium craft in medium bays installed in large hulls. Specific part tiers, multi-launch behavior and the interpretation of the historical 10×7 cavity are unconfirmed.
7. On disconnect the ship flies to the edge of its sphere and turns around. AI takeover, a circling module and a possible one-per-fleet AI limit are proposals. Any AI assistance runs server-side. Autonomous shooting is parked.

On-planet fleet-building mode (owner decision, November 25): Each player starts with one miner, mines minerals on the surface and spends them there to build additional ships during the same match. The entire mode takes place on the planet and includes a shipbuilding carrier. The owner identified the carrier when asked what builds the second ship. DECISIONS.md section 17 also records that the carrier manufactures ships. The miner must physically dock inside the carrier to unload its mineral cargo. Only delivered minerals are available to the carrier for ship construction. Each player has their own carrier, including in team play. Destroying the enemy carrier wins a one-on-one match immediately, even if enemy ships survive. In a 2v2 match, both enemy carriers must be destroyed. After the first carrier loss, its owner can keep piloting their surviving ships while their teammate's carrier is active. Destruction of the second enemy carrier wins immediately, even if other enemy ships survive. The exact launch position remains open. Build costs and construction times remain open. Circular Drop has its own orbital trading, building and synchronized redeployment rules.

Circular Drop owner decision, November 25: After a player's dropship leaves, that player can buy, sell and build in orbit while others continue playing on the surface. The next Circular Drop launches all participating players together only when everyone is ready. Departure alone does not establish readiness. Proposed acceptance test: let one player extract and build while another keeps mining. Verify that the first player cannot drop early and that the next simultaneous insertion can proceed once everyone is ready.

Proposed mining configuration: set recovery efficiency per beam type on the server and tune it separately from the rate of crystal-health drain across the cone. No numerical values approved.

Fleet-builder evidence: DECISIONS.md §23 and historical prototypes/02-combat/sim.js:327 describe a budgeted roster of whole ships. The standalone Amann_Assault_Offline_Phone_Preview.html instead defines 20 named reusable block types with compatible sockets and supported mass, including a four-craft hangar. REVIEW_FLAGS.md CON-19 calls a separate build an 18-block builder and describes a 10×7 multi-cell bay. These descriptions do not establish an 18-ship cap, a universal grid, or simultaneous launch.


## Dropship departure and trading

Owner decision, November 25: Contracts run on the server. When a player's dropship departs, that player can immediately begin selling materials and buying items. Ships left on the surface remain in the match and eventually run out of energy. Only cargo actually extracted on the departing dropship enters contract settlement. Server-side contract terms determine who may receive that material.

Proposed acceptance test: leave one ship and its cargo on the surface, then depart with a separate load. Verify market access at departure while the worker continues simulating the surface ship's energy. Verify only the departed cargo is allocated by Contracts and a repeated departure message cannot credit it twice. At zero energy the surface ship crashes and crystallizes.

## Salvage ownership at extraction

November 25 owner clarification: On successful extraction, submit the salvage on the actual extraction manifest to Contracts first. Applicable accepted salvage terms determine the recipients and amounts. With no applicable salvage contract, the default contract awards all recovered material to the extracting player. The original salvager can differ from the extractor. The 50% component recovery rule sets the material quantity before distribution.

Proposed interface: Contracts returns the allocation and rule version. Inventory commits that allocation once per extraction receipt. Test A salvaging and B extracting, both without a special contract and with accepted delivery terms. An unavailable contract lookup is pending, never evidence of a default entitlement.

Decision basis: November 25 owner handoff, Current Gameplay Priority and Performance and Token Discipline. Implementation anchors: start-two-workers-experimental.bat, R15_README_FIRST.md §§ Module switches, Integration, Scope and Verify, architecture handoff §§ 2–4. This sequence is proposed. No module names below constitute registered NATS subjects.

| Rank and dependency | Authoritative state owner; input → output | Acceptance test | Rollback point |
|---|---|---|---|
| 0. Certify original | Original distribution owns code identity. Pin ZIP SHA-256, member hashes, Node, GPU driver, browser version, launcher, match settings and machine configuration. Capture original match and preview separately. | Launch original game with four human fleet controllers and exactly two workers. Capture input latency, worker ticks, frame times and bus volume. Run original suites in disposable data directory. Record identical settings for comparison. | Retain unmodified distribution, database backup and boot commands. Reject an unidentified baseline. |
| 1. Establish contracts on the existing bus, after 0 | Gateway accepts authenticated fleet intent. Conductor orders work. Existing authoritative worker owns each entity. Observe sender, subject, consumer, schema version, tick, entity owner and delivery semantics for an actual command and its frame. | Compare original vs observation enabled and disabled. Trace one cross-worker combat action. Demonstrate only one writer. Reject stale owner or repeated command. Disable observer midmatch; four clients retain control. | Disconnect observer. Restore launch configuration. No schema or database migration. |
| 2. Admit an optional Circular Drop match, after 1 | Proposed mode coordinator owns match configuration and insertion schedule. Existing combat authority creates and simulates entities. Input: lobby/mode selection, admitted fleet manifests, selected unload rule. Output: one insertion authorization per fleet at a common simulation boundary. | Original modes with flag off reproduce baseline. Exercise four simultaneous fleet entries across two workers including late, duplicate and disconnected participants. UI exposes rule before committing fleet. | Deny new Circular Drop matches, finish/drain admitted matches; revert flag. |
| 3. Physical unloading and touchdown, after 2 | Assigned combat worker owns carrier transform, passenger roster transition, landed ship and damage; cross-worker decisions ordered at the conductor boundary. Input: scheduled insertion, bay contents and unload action. Output: onboard → released state, wreck/loss events and authoritative snapshots. | In unrestricted mode observe ordered physical exit without forced minute delay. In timed mode release first at time zero, second no earlier than 60 simulation seconds. Shoot on touchdown. Destroy an occupied dropship on an unload boundary; reconcile every passenger exactly once. Verify both clients see the same outcome. | Drain mode, retain checkpoint with tick/roster. Restore prior mode and replay accepted commands only after fencing the old writer. |
| 4. Components and contested salvage, after 3 | Existing combat worker owns wreck position, eligible components and adjudicated salvage attempts. Proposed durable inventory authority alone credits material against a component identity and unique operation. Clients submit intent and render progress. | Two fleets claim one component at once under fire. Test capable and incapable ships, including the Rook. A capable ship may begin immediately on any wreck. Verify one consumption, one credit of 50% material value. Resolve odd values/rounding before committing schema. Restart during reservation/commit and replay request. | Stop new claims, reconcile in-flight operations against receipts, retain wrecks and balances, revert feature admission. Never undo a completed credit by restoring a stale DB. |
| 5. Individual extraction and orbit settlement, after 4 | Combat owner freezes an extracting player's eligible cargo/ship condition at the extraction boundary. Persistent settlement owner records reservation, transfer and receipt atomically. Input: authoritative extraction result; output: credited station inventory once. Remaining fleets continue simulation. | Extract one player while three continue; concurrent hit/claim, lost acknowledgement, reconnect and two submissions yield exactly one reproducible manifest and receipt. No local preview reward enters the live world. | Pause new settlements, keep frozen manifests and receipts, reconcile by operation ID before reopening. |
| 6. Visual and performance acceptance, after 2–5 | Original GPU renderer consumes authoritative snapshots; UI owns only presentation and intent. Include unload order/countdown, touchdown vulnerability, contested claim result and per-player extraction status. | Four-client paired comparison on identical hardware, also on the least capable supported client; enable/disable each new layer. Verify rendering remains on the original GPU path and no second physics loop runs. Owner approves tolerances and new descent artwork separately. | Disable mode or visual layer. Preserve original multiplayer launcher, render path and individual ledger receipts. |

## Open contract decisions

Specify ordering for simultaneous destruction/release and claim/destruction/extraction; no passenger may exist aboard and on the surface at the same tick. Determine the clock and pause behavior for the 60-second rule; simulation time above is a proposal. Define salvage rate, range, rounding, interruption semantics, and dual-purpose ship statistics. Owner approval of immediate eligibility does not determine any of those values. Simultaneous insertion does not require all ships to unload simultaneously. Normal descent remains behind its own visual review.

Weather, sensor contacts, relays, multicrew stations and altitude layers reserve future interfaces only. No changes to worker count, conductor replacement, or new independent game are proposed. Code adoption remains held until source identity, precise contracts, performance receipts and independent review findings are reconciled.

## Disposition after independent review

The decisions below refine the ranked rows above. The original Goldfish reports retain their findings against the first draft. Acceptance tests remain unexecuted.

| Findings | Decision for the reviewed proposal |
|---|---|
| GAME-01 | Corrected the game bible to the owner's exact scope: players may extract individually. Test dropship departure while the same player's remaining surface ships consume energy and other players continue. |
| GAME-02, GS-03 | Proposed custody: an accepted claim consumes the wreck component once and creates carried material aboard the claimant. The station balance changes only on successful extraction. Write the authoritative outcome and its pending transfer durably together. Deduplicate the ledger by component/disposition and stable operation ID. On a lost acknowledgment retry the same operation; after carrier loss prohibit station credit and reconcile field cargo by the approved loss rule. Test a 20-value part → 10 carried → 0 station before extraction → 10 station once on success. |
| GAME-03, GS-02 | Pin match version, participating workers, input cutoff, epoch, committed tick and ordering. Pause the affected encounter if an acknowledgment is missing. Test three actual hull exits in each setting; on the timed path verify immediate first release and the 60/120-second boundaries on the agreed clock. Destroy the carrier between and at releases. Count every ship still aboard as lost and preserve released ships. Verify rejoining clients agree. |
| GAME-04 | Derive recoverability and material from actual mounted instances. Use two same-class ships with different builds; reject absent parts and reconcile each recovered component with its own build record. The first test can use existing loadouts. |
| GAME-05, GAME-06, GS-01, GS-06 | Check broker readiness, exclusive worker subscriptions, four separately bound seats, real GPU selection and the original switch-ship/steer/fire loop. Compare matched dense and quiet scenes with overlays on, including an occupied touchdown and reconnect. Use Baseline.md for the exact procedure. Predeclare acceptable tails before viewing comparative results. |
| GS-04, GS-05 | Pin capabilities at admission, retain accepted work during drain, fence stale writers, and test restart during a pending receipt. Roll back to a matching binary, schema, checkpoint, input cursor and receipt watermark on isolated state. Reconcile committed live transfers before routing traffic. |
| GAME-07 | Give normal descent its own owner-reviewed design sequence: configured ship, approaching live destination, camera scale, horizon, transition to original surface combat and input continuity. Circular Drop approval does not approve this sequence. |

The two domain reviews produced 13 findings. Corrections are documentation proposals awaiting owner review and implementation evidence. The reviewed architecture has not qualified for integration or passed a second independent audit.
