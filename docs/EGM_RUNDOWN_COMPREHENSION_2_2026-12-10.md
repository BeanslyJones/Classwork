> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Comprehension report on GAME_DESIGN_RUNDOWN.md

## 1. My understanding of the game

Amann Assault is a browser game about fleet combat over one living planet. The planet is meant to grow into an MMO for thousands of players. Each player owns a small fleet of ships built from tile-grid parts in an orbital garage. Players spend most of their attention on one ship at a time and leave the rest on "standing orders". The document calls this the "juggle".

The money is the Amann. Players earn it mainly through contracts. A contract is a job one player posts for others. It has a goal type, a zone, a deadline, payment terms and optional extras. Goal types include defend, destroy, escort, mine, salvage and scout. Contracts are meant to be judged by a separate contracts service. That service reads what happened from recorded history after the fact, and a money service then pays out.

The play loop runs in four steps:
1. In orbit, the player builds or refits ships, checks weather, picks a drop point and takes or posts contracts.
2. The player drops through a fixed orbital gateway while the planet turns beneath it. From launch on, the ship's parts are frozen. Only damage changes them.
3. On the planet, the player fights across three stacked flat layers called planes (Air, Transition, Ground). They also mine crystals, salvage wrecks and manage energy.
4. The player climbs back to orbit before energy or the "drop window" runs out. There they sell, repair and get paid.

The planet's surface is covered in four radiation types (cinder, bloom, brine, halo) on a colour wheel. A ship's crystal core sets which type it tolerates. Other types cost it energy, weapon damage and shield strength. A weather simulation publishes a "rad map". The edges of zones and the strips between them (fronts) carry a danger margin. A ship with no energy crashes and turns to crystal. Wrecks also turn to crystal, and players mine that crystal.

Ships come in naval size classes from Fighter to Dreadnought. Frigates and larger have crew, and every crew member is a player. Crew sit at crew stations (pilot, gunner and so on). AI modules can fill stations. Interiors are real, walkable and repairable. Ships can be boarded and captured. Reputation is hidden, and clans, "fractal fleets" and missions exist but are barely designed.

On the server, the game copies a design called MassDrift. One conductor ticks every 75 ms. Workers only simulate ships, in shards grouped by player. Every other feature is its own change-driven service on a shared bus. Value changes go to a hot log. Nearly every number is a setting.

## 2. Where I got stuck

Items are ranked most serious first. I left out anything already listed in section 12.

**Blockers for the first full game loop**

1. **The contract has no lifecycle.**
   - Section 2 says "Whether money is held up front (escrow) depends on the contract's terms", and step 4 pays "the rest of the money".
   - The document never says what states a contract has. It does not say whether the poster can cancel, whether the acceptor can abandon, or what happens at the deadline.
   - It does not say how a second player is stopped from accepting an already-accepted contract. "A contract can allow several players… if it is set that way" gives no default.
   - "Failure" appears in "refund rules on failure", but only completion is ever defined.
   - It does not say what happens if the poster has too little money at posting or at payout, which matters when there is no escrow.
   - "Poster approval" has no timeout, so an offline poster could block payment forever.
   - The unit of "deadline" (real time, ticks, game time) is unstated.

2. **"Zone" is used for four different things, and the contract's zone has no location.**
   - The word is used for a radiation zone (section 3), a contract zone ("**zone** + **deadline**", section 2), a ship zone (section 4) and the "danger margin… every zone edge".
   - The contract zone is the thing every goal type depends on ("in the zone", "wrecks in the zone"). It is never defined: no shape, no size, no coordinates, and no link to an area of operations.
   - The planet turns under the gateway (section 3: "A target area drifts across the ring… open, then closing, then closed").
   - Nothing says how an acceptor gets from a contract to a drop point inside the window. Nothing says what happens if the zone drifts out of reach before the deadline.
   - Q26 only admits that the arrival bonus ignores descent time. It does not admit that the contract-to-drop link is missing.

3. **The completion data source is not shown to exist.**
   - The text says the contracts service judges completion "by reading kills, damage and ring presence from the recorded history".
   - The glossary defines recorded history as "inputs, events, value changes". It never says that positions, hull points, scans or wreck recoveries are recorded.
   - Several goals need exactly those. "Defend" needs the protected ship's survival, "Damage-based" needs hull points lost, "Scout" needs scans, and "Hold zone" needs ring presence.
   - It is also unstated what triggers the judgement and how soon payout follows ("it does not need to be instant").

4. **Where and when payment arrives is contradictory.**
   - Core loop step 5 says "Orbital station: sell, repair, recharge, **get paid**".
   - Section 2 step 4 pays out at completion, on the planet, by service.
   - Section 9 says money can be spent "anywhere, any time (contracts, payouts)".
   - The document does not say which is true. It also does not say how the 1-second hold ("Every value change has a **1-second hold**") relates to escrow, since "hold" is used loosely.

5. **There is no validation path for posting or accepting.**
   - The validator "checks each input for ownership and legality before it reaches a worker". Section 11 says "One-off commands (dock, buy, take a crew station) go to the owning service".
   - Posting, accepting and dropping in are never named. Nothing says who checks the poster's balance or the acceptor's eligibility.
   - "Pending items cannot be used" is stated, but "pending" is never defined.

6. **The first loop never says which goal type it uses.** The goal-type table is a "Proposal", and section 2 does not choose one. Nobody can build or test "the first complete loop" without picking a goal.

**Contradictions**

7. **Fighter and Corvette crew.**
   - The Fighter row says "No crew; one pilot", and small craft "have no crew".
   - Section 6 says "A Fighter's crew stations are run by its pilot and its AI modules", and "Every crew member is a player".
   - So a Fighter has a pilot, no crew and crew stations all at once.
   - A Corvette has no pilot and no crew, and the document never says who controls it.

8. **Ground ships are on two planes.**
   - The Transition row says big ground ships "sit permanently in this plane".
   - The Ground row also lists "ground ships".
   - Elsewhere, "A ship is on one plane at a time."
   - "Ground ship" is also not one of the size classes.

9. **Shield versus energy for crystallising.**
   - Section 3 says "A live ship is protected because its **shield** also covers its underside; a ship with energy does not crystallise".
   - Section 4 says an empty shield does not crash the ship, and only an empty energy pool does.
   - It is unclear whether a ship with energy but a downed shield, touching the ground, crystallises.

10. **The hot log is labelled decided but is still a proposal.** The document says "Text with no label is decided". Section 11 describes the hot log as settled fact. Q29 says "the hot-log design is still a proposal awaiting review". Many rules ("Value safety", captures, contracts) depend on it.

**Rules I cannot apply to a concrete example**

11. **Radiation penalties.**
    - The table gives own type (0), neighbour (33%) and opposite (66%). It gives nothing for the Transition plane ("No single radiation type"), the Air plane ("no radiation") or a front ("no radiation clearly leads").
    - Take a cinder-core ship in Transition. I cannot compute its penalty.
    - "33% worse" is unclear. It could mean energy drain × 1.33 with damage × 0.67, or something else.
    - Is the same percentage applied to all three effects?

12. **How a ship changes plane.**
    - "Plane switching: Shift + scroll" is described only as a camera or view action, and "switching views is client-side".
    - Nothing says how a ship moves between planes. A dive bomber must go Air to Transition and back, and "which planes a ship may move to" is data.
    - Q6 asks how long ships stay in Transition, not how they get there.

13. **"Nearby players get priority" on the contract board.** Nearby to what, for a player in orbit? "Priority" could mean sort order, notification or something else.

14. **Shards "grouped by player".** A crewed ship can hold several players, since "Every crew member is a player", and docked ships "stay linked". Which player's shard owns the ship is never stated. Q24 mentions shard moves only for boarding.

15. **Mining and hauling delivery.** "Delivered to the contract's delivery area" conflicts with "Rooks… unload only at a mining bay". The mining bay is never defined. It is unclear whether it sits in orbit or on the planet, and whether it is the same as the delivery area.

16. **Skills, XP and contracts.** "Skills last **one mission**" and "Level comes from mission XP". A contract is defined as separate from a mission (section 1 lists them as different ways to play). It is unclear whether a contractor earns skills or XP, or where a "mission" starts and ends for a lone contractor.

**Server rule conflicts and gaps**

17. **Conductor and coordinator overlap.** The conductor "hands a dead worker's shards to another worker", yet it does "Nothing else". The coordinator "decides which worker simulates which shard". Both place shards. Several coordinator copies also "decide", with no rule for how conflicts are avoided.

18. **Weather runs out.** "Gas is never re-supplied; mixing gas is used up and becomes crystal." The planet is called "living" and weather is meant to run indefinitely. What happens to weather when the gas is gone is never said. Q3 covers crystal supply but not this.

19. **"Created once only".** "Rain crystals are minable, created once only, with caps." This is ambiguous: once per storm, once per spot, or once ever.

**Undefined or unlinked terms**
- MassDrift and "core rules" have no link or location. "Slice", "shard size (dozens)" and the conductor and coordinator roles are explained only by reference to it.
- "Sortie" (section 4) and "drop window" as a duration. "Drop point" versus "landing ring" ("pick a drop point *on* the landing ring" versus "how far") leaves it unclear whether the ring is a circle or a radius.
- "Return on one tank". No fuel resource is defined, only energy, though a "fuel tank" part is mentioned in "Neighbour rules".
- "Hive" is defined only as "a carrier ship type", which is circular with the Carrier row. "Dreadnought (Titan)", "mobile base", "dive bombers", "strike craft" and "atmosphere-rated" are not explained.
- "Ship library", "data packs", "admission service", "stored input stream", "recovery stream", "anti-cheat stream", "interior world" and "boarding world" are used without definition.
- "Hangar", "Security" and "Command (sensors)" appear as station roles. The Boarding section says "holding the **command station**", which is not clearly the "Command (sensors)" role.
- "Uplink", "interdiction", "badges", "hold" (cargo) and "tick" (defined only in section 11 but used from section 1) are not explained at first use.
- "Money… with a unique id". Money is a quantity, so it is unclear what carries the id. Presumably transactions do.