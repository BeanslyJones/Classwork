> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

I read the persona file first, as the adapter required, and then the rundown. I used no other project knowledge.

# 1. My understanding of the game

**What this proposes.** Amann Assault is a browser game of fleet combat over one planet, 1,000 miles across, meant to grow into an MMO for thousands of players. Each player owns a few ships built from grid-fitted parts. You build them in an orbital hangar, which is a set of menus, not a place you can fly. You steer one ship at a time and the others keep their last order. The core skill is choosing which ship gets your attention.

A ship drops from orbit through an orbital gateway. The gateway only works while the surface area is underneath it, which is 20 minutes open and then 20 minutes closed. On the planet the fighting is 2.5D, on three stacked flat planes: Air, Transition and Ground. The surface is covered by four radiation types (cinder, bloom, brine, halo) on a colour wheel. A weather simulation moves them around. Each ship has one crystal core colour. In matching radiation it runs at 100%, in a neighbouring type at 67%, and in the opposite type at 34%. Zone edges and fronts have a damaging "danger margin".

Energy is one pool per ship. When it is empty the ship crashes and turns to crystal. Anything with no energy crystallises, and wrecks become minable crystal. Parts are frozen once a ship leaves orbit, and only damage changes them afterwards.

**How the existing system works, per this document.** Players mine, salvage and fight. They must then reach orbit before the window closes. Only a successful crossing into orbit ("extraction") takes ships and cargo out of the live world, and the document calls it the settlement point. Money is the Amann. Players post contracts to each other, and the money is escrowed.

The first loop to build is: a player posts a Defend contract, held in full up front, with one taker, a real-time deadline and automatic payout. Another player accepts, drops in, does the job and is paid. A contracts service judges completion afterwards by reading recorded history. Contracts never give command. Only voluntary missions do, and they use mission rings and tethers. Clans, fractal fleets, reputation, bounties and levies sit on top of that.

The server copies a design called MassDrift. A conductor drives a 75 ms tick. Workers do nothing but simulate ships in shards. A coordinator places shards and starts services. Everything else (weather, money, contracts, crew and so on) is a separate change-driven service that talks over a bus. Value changes go to a hot log. Weather-service failure pauses the whole planet.

# 2. Where I got stuck

Ranked most serious first. I left out anything already listed in section 16.

**Blockers for the first loop**

1. **Contradiction: when is pay settled?**
   - Glossary, Extraction: "the point where pay is settled."
   - §3 step 4: "Pay out: the money transfers to them."
   - §3: "judges completion... from the recorded history after the fact."
   - First-loop default: "automatic payout if the poster does not approve within a set time."
   - §2: "Pending payouts do not stop you playing."
   - There are three possible triggers: the service judging completion, poster approval or timeout, and extraction. The document never orders them.
   - If the taker dies, abandons, misses the window or never extracts, it does not say whether they are paid.
   - The stage table has no end state for failure. "Settled" is only reached after "Orbit safe".

2. **Enemies are never defined.**
   - §3 goals use "X enemy ships" and "Per kill... enemy destroyed in the COP".
   - The document never says who or what the enemies are: other players, AI, or something else.
   - It only mentions AI "stand-in players" for testing (§14).
   - A Defend contract with no defined attacker cannot be built or tested.

3. **Defend cannot be applied to a concrete case.**
   - §3 table: "The protected ship or point survives until the timer ends."
   - Whose ship is protected, when "Posting works from anywhere, in battle or in orbit"? A poster in orbit has no ship on the planet.
   - A "point" has no health, so it is unclear what "survives" means.
   - "Timer" is not tied to "deadline" (see item 4).

4. **Deadline, timer and window are not reconciled.**
   - §3 step 1: "a payment and a deadline."
   - First-loop default: "a real-time deadline."
   - §3 Arrival bonus: "within X seconds of acceptance."
   - It is unclear whether the deadline is for accepting or for finishing, and whether it equals the Defend timer.
   - Nothing says what happens if the timer is longer than the 20-minute window plus descent and climb time.
   - Nothing says whether a contract can be accepted for an area whose window is closed.

5. **The decided first loop rests on undecided text.**
   - §3 says "First-loop defaults (decided, all settings)".
   - Goal type, payment terms and milestones are only defined under "Contract building blocks (proposal)".
   - The intro says "Text with no label is decided".
   - Defend's completion rule and the failure and refund rules therefore have no decided definition.
   - No default values are given for deadline length, approval timeout or payment.
   - "Refund rules on failure" is offered as a menu of options with no first-loop default.
   - The escrow lifecycle is missing: what happens if nobody accepts, if the contract expires, or if the poster disapproves.

6. **Poster approval is unexplained.**
   - The contracts service judges completion automatically, yet there is "poster approval".
   - It does not say whether the poster can reject a completed job.
   - It does not say how a poster who may be in orbit approves anything.
   - It does not say what a dispute looks like. The only related mention is the "contract breach" levy in Appendix B.

7. **Two different flows for choosing and dropping.**
   - §2 goes "Find a contract" → globe focus → landing point → "Click Drop", and it has no accept step.
   - §3 has an explicit "Accept".
   - §13 puts the board in the Contracts menu and "destination... the drop" in the Descent menu.
   - It is unclear where acceptance and landing-point choice happen.
   - Nothing says whether the landing point must lie inside the COP.
   - Nothing says whether you may drop while the window is closed.

**Major**

8. **The window rules cannot be applied to an example.**
   - §2: "Landing on the far side of the window gives more time, because rotation carries the landing area toward the departure side."
   - §2: "Enter on one side of the window and leave near the other."
   - "Far side" and "one side" have no geometry or formula.
   - I cannot work out the ETA for a drop at minute 5 of the window.

9. **The stage rules contradict the movement rules.**
   - §2: "each change of stage happens exactly once."
   - §2 also allows aborting an ascent by landing, and returning to the surface after a missed window to wait for the next one. Both would repeat stages.
   - §2: "No descent abort... Once you drop, you land", versus "Air combat... (or staying there by choice)".
   - "Inbound" and "Air combat" overlap, and the boundary between "Extracting" and "Ascending" is unclear.
   - It does not say whether a sortie belongs to a player or a ship.
   - §2: "Extraction is player by player", yet a dropship can extract "while its pilot stays on the planet". Who is the "extractor" then?

10. **The climb and extraction path uses undefined planes.**
    - §4: "all ships high in the climb share one plane."
    - Other phrases are "upper atmosphere", "upper air", and the "high plane" (Appendix A).
    - §4 defines only Air, Transition and Ground.
    - "Orbit" is no longer a plane.
    - It is unclear which plane that is, and what physically counts as crossing into orbit.
    - "ascent technology" (§5) is undefined.

11. **Which ships can enter which plane is unspecified.**
    - The §4 plane table speaks of "dive bombers", "strike craft", "ground ships", "air ships" and "atmosphere-rated fighters".
    - None of these map onto the §5 size classes or roles.
    - "Plane rules are data", but no defaults are given.
    - I cannot say whether the starting Fighter or Rook may enter Ground or Transition.

12. **The radiation arithmetic is incomplete.**
    - Transition is "default 33% worse... a mix of everything". The document does not say how that combines with the 100/67/34 table, or which core type counts as native there.
    - Appendix C: "Harmful field (emitter colour contradicts the ship)". "Contradicts" is undefined. It could mean opposite, neighbour or something else.
    - It does not say what a harmful field does to a ship in its own native zone.
    - "34% to 17%" shows the halving, but not when it applies.

13. **The Appendix C recharge tiers are ambiguous.**
    - The text is "below 25% squad; below 50% also faction; below 75% also clan; up to 99% all allies".
    - Taken literally, a ship at 20% energy qualifies for every tier and one at 60% only for some, which looks inverted.
    - "Squad" appears nowhere else.
    - Factions are "(idea)" (§12), but this reads as a decided rule.

14. **Role names for contract parties are inconsistent.**
    - The document uses poster, buyer, employer, requester, hire, contractor, taker and pilot.
    - It also uses beneficiary and recipient, which are defined.
    - It is not stated which are the same person.
    - "Hire" is used for contracts, for mission hiring and for fractal-fleet pay ("Leaders pay the players under them").
    - This blurs the glossary rule that a contract "never gives the buyer command over the hire."

15. **Contract requirements are undefined.**
    - §3 filter: "whether your current hangar meets the requirements".
    - A contract is defined as goal, COP, deadline, payment terms and milestones. There is no requirements field.
    - The filter also offers "faction or nation of the poster", yet factions are an idea.

16. **Contradiction: "incoming storms" versus no forecasts.**
    - §4: "so nobody can forecast it."
    - §4: "An orbital feed shows players... incoming storms within their view range".
    - If storms are announced, that is a forecast.

17. **Contradiction: what a shield is.**
    - §5: "energy is the shields' health", but also "An empty shield alone does not crash the ship."
    - Shields have no capacity or regeneration defined, so "empty" and "down" mean nothing.
    - The §5 hit example cannot be worked with numbers.

18. **Persistence cannot be applied.**
    - §4: "Dropping at a new place finds new crystals. Returning to a place restores what was left."
    - "Place" is never defined (an area? a COP?).
    - §15 groups shards by player, so it is unclear who simulates abandoned ships while energy runs down.

**Minor**

19. **Undefined or unlinked terms.**
    - "service pay" (§3).
    - "radiation match" and "readiness" (§13 Descent).
    - "Level" and "worth" (§12 Hiring).
    - "admission service" (§14, §15).
    - "stored input stream", "recovery stream" and "anti-cheat stream" (§15).
    - What the "radiation service" does that the weather service does not (§15 service list).
    - "material value" and the unit of a mined "crystal" (§11 and §3).
    - "energy pack" (§5 Starting loadout).
    - "chance to be encased" (§4).
    - The roster names THE JACK, GRAYZER and others (§5).
    - "74% gas" and "pressure" (§4).
    - MassDrift, and the Sources, are named but not linked.

20. **Contradiction: "Zone is used only for radiation".**
    - The intro says this, but the goal type "Hold zone" and "Ship zones" (§5) also use it.
    - §3 and Appendix A also use "drop area" and "delivery area" for areas.

21. **Contradiction: orbital station, gateway and station.**
    - An orbital station is "a service in orbit", yet the gateway is "a ring of crystal-built stations" that "cannot be attacked or touched".

22. **Crew rules conflict.**
    - §5: Fighter "No crew; one pilot", but §8 says "A Fighter's crew stations are run by its pilot".
    - Corvettes have "No crew" and no stated pilot.
    - §8: "Every crew member is a player". The dropship is crewed, but the starting loadout (fighter, miner, energy pack) has no dropship.

23. **Reputation visibility is unclear.**
    - "REP... several hidden tracks" is stated, but Appendix B lists Command and Experience Rank among the "tracks".
    - Those ranks gate visible things.
    - It is not stated which tracks are hidden.

24. **"1-second hold" is unexplained.**
    - §12: "Every value change has a 1-second hold".
    - This sits next to "spent anywhere, any time" and "pending items cannot be used".
    - It is unclear whether it delays when money is spendable.

25. **Recorded history lacks positions.**
    - Glossary: "inputs, events and value changes".
    - §3: "Bonuses come only from records (combat, position, cargo and event history)".
    - Position is not listed as recorded.

26. **Server authority overlaps.**
    - The Conductor "hands a dead worker's ships to another worker", while the Coordinator "decides which worker simulates which shard".
    - The Conductor is said to do "Nothing else".

27. **Inconsistent energy and fleet wording.**
    - Energy is called a "pool", "battery", "tank" and "energy" interchangeably, and "recharge" has several senses.
    - §1 says "small fleet of ships", although the glossary reserves "fleet" for other meanings.

28. **Offer and counteroffer are unplaced.** §3 says every contract uses "Offer, counteroffer, accept", but the first loop lists only "Post" then "Accept".

29. **One taker and "Nearby players get priority".** It is unstated how simultaneous acceptance is resolved, or what "nearby" means for someone in orbit.