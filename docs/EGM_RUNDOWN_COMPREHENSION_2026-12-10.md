> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Comprehension report

Files read: `.claude/egm-plugin/agents/comprehension.md` (the reviewer persona), `/home/user/Classwork/docs/GAME_DESIGN_RUNDOWN.md`, and the section 13e and 13f text at the end of `/home/user/Classwork/docs/WORK_ORDER_TARGET_ARCHITECTURE.md`. I used nothing else. I abbreviate the rundown as RD and the work order as WO.

## 1. My understanding of the game

**What it is.** Amann Assault is a browser fleet-combat game set on one planet, 1,000 miles across. It is meant to grow into an MMO for thousands of players. You own a small fleet of ships built from parts on a tile grid. You steer one ship at a time and the others follow standing orders. The skill is choosing which ship gets your attention, which the document calls the "juggle".

**The loop.** In orbit you buy parts, build or refit ships in the garage, check the weather radar, pick a drop point, and take or post contracts. You launch through the orbital gateway, and from then on your ship's parts are frozen except for damage. On the planet you fight, mine crystals, salvage wrecks and do objectives. You must manage energy and survive radiation zones and storms. You then climb back to an orbital station to sell, repair, recharge, get paid and gain level and reputation.

**The world.** Combat is 2.5D, meaning flat planes stacked by altitude: Air, Transition and Ground. Air has wind and no radiation. Ground has radiation zones, storms and crystals. Transition is where dive bombers and big ground ships operate. It has a mix of all radiation types and drains atmosphere ships' energy fast.

Weather comes from a server simulation of four gases (cinder, bloom, brine, halo) arranged on a colour wheel. The server publishes a "rad map" of which radiation holds where. Boundaries carry a danger margin so players cannot ride the edges.

A ship's crystal core sets how well it copes with each radiation. Your own colour is 100%, neighbouring colours are 33% worse, and the opposite colour is 66% worse. Storms rain crystals. Anything touching the surface, including every wreck, turns to crystal. Parts inside a wreck may be encased and recovered.

**Contracts and economy.** Money (credits) comes from contracts. A contract is a goal type, a zone, a time limit, payment terms, and any number of milestones and modifiers. The goal types are Defend, Hold zone, Destroy, Escort, Mine/haul, Salvage and Scout. A shared board shows every contract, filterable, with nearby players first. The first loop to build is as follows. A player posts a contract with a payment. Another player accepts it, and some money may be held in escrow. That player joins the battle and completes the goal. The rest of the money transfers. A contracts service and a money service record each step on a saved value log. Money can be spent anywhere, but buying and selling items happens at orbital stations. Reputation is hidden, and level comes from mission XP.

**Ships and combat.** Ships come in size tiers (Small, Medium, Large, Huge, Titan), each carrying about four of the tier below. The hull is a budget and the loadout is the role. Neighbouring parts give pros and cons, and heat and power limit designs. The hull is the ship's health. The shield is powered by energy, so energy is the shield's health. Some weapons bypass shields. Hits travel inward through the tile grid and damage parts on the way. Running out of energy means the ship crashes and becomes crystal. Friendly fire is a toggle, and the real game has it on. Collisions are on hold apart from a first test of fighters hitting the dropship. The dropship is currently treated as Large.

**Crew and boarding.** Every crew member is a player, and AI modules can man stations as a separate service. A station that is not manned does not work its part, unless an AI module or a backup fills it. Dead crew stay dead unless the ship has a respawn chamber. Interiors are real corridors and rooms. Repair is by crew or droids, up to about 90% in the field and 100% at a dock. Assault ships dock and send boarders, who start with no map. Several ships can dock to one target. Captured ships keep their parts.

**Sensors and view.** Radar shows distant ships, and distant groups appear as one cloud with a front edge. Detail depends on sensor, distance and radiation crossed. A mission ring is visible only to the players assigned to it, and a leash turns ships back at its edge. Players switch planes with Shift+scroll. The server sends only what you may see.

**Server.** The layout copies MassDrift. A conductor runs a 75 ms tick and does nothing else. A coordinator places ships on workers. Workers only simulate ships, grouped into shards by player. Inputs flow from player to gateway, then a stream, then validators, then a worker. Everything else is its own change-driven service: weather, crew, money, contracts and so on. Value is saved on a hot log with an archiver behind it. Every number is a setting.

## 2. Where I got stuck (most serious first)

### Blockers

1. **Who crews ships you are not steering.**
   - RD §1: "you steer one ship at a time while the rest follow standing orders".
   - RD §6: "Every crew member is a player" and "A player is one person holding one thing at a time: one crew station or one helm."
   - WO 13e: an empty crew station means "the part does **not work**".
   - Together these do not connect. If you hold one helm, who flies, aims and fires your other ships, and what are "standing orders"? AI modules could do it, but nothing says they are the answer. RD Q35 admits the juggle versus crewing is open.
   - A lone fighter pilot has no gunner. It is unclear whether its guns work.

2. **What a mission or battle is, and where it comes from.**
   - "Battle", "mission", "arena", "battle area", "drop point", "zone", "mission ring", "landing ring" and "leash area" are used interchangeably or never related.
   - RD §1 says to "complete objectives", RD §2 says "joins the battle", and RD §8 says the mission ring is "visible only to the players assigned to that mission".
   - Nothing says who creates a battle, how many exist, how a player is assigned to a mission, or whether a contract is a mission. WO 13f's "Hold zone" depends on "the mission ring". RD §3 says "A mission target drifts across the ring" and also "the planet turns beneath" the gateway. I cannot tell which ring is which.

3. **The health model contradicts itself.**
   - WO 13e: "Energy can be restored but hull damage stays." RD §6 says dock repair is "up to 100%, including broken parts", and field repair is up to 90%.
   - WO 13e: "**Out of energy: the ship crashes**" while energy is also "the shield's health". RD §4 says energy also pays for manoeuvres, radiation, storms and crew respawn.
   - Does a drained shield with full hull crash the ship?
   - RD §4: "Batteries store energy". WO 13e: "Energy and shield amounts depend on the build". Are the battery and the shield one pool or two?
   - "Power" and "reactors" (RD §4 Heat and power) are never connected to "energy". RD says only carriers, dropships and recharge bays refill energy. Do reactors recharge batteries?
   - I could not work a concrete example of one shot hitting a ship.

4. **"Anything touching the surface turns to crystal" contradicts landing and ground play.**
   - WO 13e: "anything touching the surface turns to crystal, including every wreck."
   - RD §3: dropships "land softly", the Ground plane has "landed dropships" and mining craft, and "ground ships" exist.
   - What exempts live ships? RD §3 also says wreck and natural crystals "stay untyped for now", while rain crystals are typed. RD Q8 and Q7 remain unresolved on this.

5. **What radiation does to a ship is undefined.**
   - RD §3: the crystal core "sets how it copes". WO 13e (after 13f): 100% / "33% worse" / "66% worse".
   - 33% worse at what: damage taken, energy drain, speed? RD Q5 says "What a worker does with 'radiation type X' is undesigned."
   - I cannot apply it to a bloom-core ship sitting in cinder.
   - "Radiation outside friendly zones" (RD §4) costs energy, but "friendly zone" is never defined.
   - The danger meter and its damage have no numbers or effect, and "front danger" is open (RD Q4).

6. **Contract completion has no data source.**
   - WO 13f: the "contracts service reads mission events from the bus (kills, damage, ring presence)". RD §11 says workers only simulate and anything inside the workers goes to the owner first.
   - "Bus" is never defined. RD names a "stored input stream", an "anti-cheat stream" and a "JetStream hot log".
   - It does not say who publishes kills, damage and ring presence, or how, without changing the workers. That could block the first loop.

7. **Contract details are missing.**
   - **Contract values.** WO 13f says "Every number is a setting on the contract" but gives no defaults or ranges, and the starter set is labelled "Claude's proposal". RD §13 calls it "proposed", so it is not confirmed.
   - **Money unit.** WO 13f uses "$Y" and "$Z". RD says "credits". These are not tied together.
   - **Delivery.** "Mine / haul: X crystal of a colour delivered": to where, and to whom?
   - **Failure and abandonment.** Failure, timeout and abandonment are not specified. RD Q49 lists them as open, and WO 13e only says refunds "depend on the contract's terms".
   - **Multiple contractors.** The contractor appears to be one party, but "Teams are loose". Payout splitting is not covered.
   - **"Time".** It is unclear whether it means a deadline, a duration or the mission window.
   - **Arrival bonus.** "Arrival: within X seconds of acceptance" ignores the descent time from orbit.
   - **The "helper".** WO 13e says "The helper drops in like any player." Who is the helper?
   - **Posting.** RD §2 says posting happens "in a battle". RD §1 and WO 13e say contracts are also taken or seen from orbit. It is unclear whether you can post from orbit.

8. **Collision and dropship size.**
   - RD §4 and §5 say the dropship is "Medium" and fighters hit "the dropship (medium)". WO 13e says treat it as Large, "so the 'fighters don't hit medium' rule stays".
   - RD §5 says "Same-size ships do not collide, except at large sizes (threshold to set)". Do Large dropships therefore collide with each other?
   - The tier names also disagree: RD §4 says Small/Medium/Large/Huge/Titan, while RD Q15 says the table uses Fighter/Small/Medium/Large/XL. I cannot map "fighter".
   - A Large dropship that "carries" small craft conflicts with "each tier carries roughly four ships of the tier below".
   - RD §3 and §5 text was not updated to match WO 13e. I cannot rely on "the collision table" because I was not given it.

### Major

9. **Stale text left beside overrides.** RD §13 says WO 13e overrides the text above, but the old statements remain in place. Examples are RD §3's Transition "Unclear (section 12)", RD §6's "unsettled" empty station, and RD §8's leash line. RD §13 says "Question 2 answered… (WO 13e)", but the radiation numbers sit as a loose bullet after 13f, not in 13e itself. Q5 is "partly" answered and Q10 and Q16 are not visibly closed.

10. **Leash.**
    - WO 13e: "turns the ship back at the edge, for now. Leash strictness is an option (a drop-down: from off to strict)."
    - The default level and what each setting does are unstated.
    - "15 leashed ships turn around at the edge on their own" does not say what does the turning.
    - WO 13f's "Penalty: Leaving the ring early" cannot happen if the ship is turned back. RD Q45 and Q46 are still open.

11. **Atmosphere ships and ratings.** WO 13e says transition is "Bad for atmosphere ships". RD §3 has "atmosphere-rated fighters" and "dive bombers". RD Q10 says ratings are undecided. Which ships are affected, and by how much?

12. **Friendly fire.**
    - WO 13e: "a toggle for now; the real game has it on. May be set per weapon."
    - RD §5: IFF "stops guns locking onto friends". RD Q24 says IFF and shields with it off are "unwritten".
    - Who sets the toggle, and where?
    - WO 13f's penalty for friendly fire only works when it is on.

13. **"Backup" crew.** WO 13e: "unless crew, an AI module or a backup fills the station". "Backup" is not defined. Nor is which parts need which station. RD §6 lists six roles, and RD Q32 says other docs list four.

14. **Wreck contents.**
    - RD §6 says "Destroyed parts are gone."
    - RD §9 says wrecks have "a chance of loot".
    - WO 13e says components have "a chance to be encased".
    - Are these one mechanism? Who owns the recovered items, and how does salvage interact with "Salvage rights" in WO 13f?
    - Does crystal from every wreck count toward the "caps to stop farming"?

15. **Crew respawn.** It "costs energy" (RD §4 and §6). Since energy is now the shield, respawning would drain shield. This is not addressed.

16. **Fleets versus contracts.** RD §9 says "Leaders pay the players under them". WO 13e says "Teams are loose". It is not stated whether fleet pay is a contract. How fractal fleets relate to loose teams is not explained.

17. **Player controls.** There are no flight, aiming or order controls beyond the camera and plane switching. The "commands actually given at the crew station" that grow skills are never listed. "Skills" themselves are not defined.

18. **Starting state.** Nothing says what a new player starts with: credits, ship, level, or how XP and level are computed.

### Undefined terms (project-specific)

- **MassDrift.** RD §11 says "a proven design" but never explains it. The server section depends on it.
- **Server terms.** Conductor, coordinator, "two-step tick, then swap results", "warm spare" and "service copies" are not explained beyond one line each. "Change-driven" is defined only by implication. "Admission service", "validators" and "archiver" are named only.
- **Gateway.** It means two things: the orbital gateway (game) and gateways serving "a few hundred players each" (network). RD defines "station" but not this.
- **Hive.** Used in RD Q15 and never described.
- **Rooks.** RD §9 says "Mining craft (Rooks)". Is Rook a ship type?
- **Seam / six seams.** "Seam slingshot", "storm breaks along a seam" and Q7's "six seams" are unexplained.
- **Radiation terms.** "Radiation leads", "fronts" and "sky second" are unclear. "Band Lab" is named but only gestured at.
- **Cores.** "Crystal core" versus the "core" overloaded when scuttling, and "crystal parts". These may be the same part or different ones.
- **Fleet terms.** "Wing", "tether" and "captain's wing" are used without a definition.
- **Ground terms.** "Ground ships that reach permanently into" Transition is unclear. "Ships hunkered inside a closed dropship" does not say how.
- **Combat terms.** "Arc-entry lock" has no build rate. "Landing circle" for artillery is undefined. "Pen test depth" is unexplained.
- **Hull points.** WO 13f uses "hull point". RD never gives a unit.
- **Document references.** RD §12 cites many documents by abbreviation (CR, WO, PW and so on) that I was not given. "Core rule 3" and "core rule 10" are cited without text.

### Nits

- RD §3 says "Ships above a set size are always visible", while §8 says the server "sends only what you may see". RD Q13 flags this, and the threshold is unset.
- RD §9 says each value change has a "1-second hold". It does not say how that interacts with escrow and staged milestone pay.
- WO 13e says "Exact balance to be decided", so no numbers exist to test combat.
- RD §4 says "about 5x" area per tier and "four ships of the tier below". Both are given as "approximately", and the relationship between them is unclear.

## Memory

I did not use the memory notes for this report. Nothing new is worth saving.