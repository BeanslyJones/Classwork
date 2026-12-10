# Sweep part E

## INTERIOR_DAMAGE_REPAIR_AND_VISIBILITY_2026-11-30.md

| Item | Status | Where in TODO/work order | Note |
|---|---|---|---|
| Interior sleeps until a hit, crew, repair or heat wakes it | SUPERSEDED | Work order s4, s9: interior as its own service | Earlier plan kept interior in the combat worker |
| Outside state always tracked: shield, hull sectors, heat per sector | MISSING | Not in TODO or work order | Only the interior is covered by the work order |
| Damage traced as a line through the tile grid | MISSING | Not in TODO or work order | Interior hit model absent from both |
| Outcome must not depend on who is watching | PLANNED | TODO s10 "Server-side hiding"; work order s9a | Principle stated only here; views covered by visibility |
| Start in combat worker with clean hit-event interface | SUPERSEDED | Work order s13: workers keep only MassDrift job | Owner moved interiors off workers |
| Everything is a percentage with per-part rules | MISSING | Not in TODO or work order | Condition percentages not in any plan |
| Intake part pulling radiation into a vault | MISSING | Not in TODO or work order | Recorded as later, large ships only |
| Canisters holding a colour and amount as cargo items | MISSING | Not in TODO or work order | Related to TODO s10 colour on crystal cores only |
| Pumps moving radiation between vault and canister | MISSING | Not in TODO or work order | Board idea, not scheduled |
| Field drain of radiation regrows slowly (open question) | NEEDS INFO | Not in TODO or work order | Open in source doc only |
| Per-part switch-off thresholds in data | DONE | Section 11 of source (condition rules pack) | Data built and tested; sim does not read it yet |
| Overheat modes: auto restart, manual restart, or damage | DONE | Section 11 of source (condition rules pack) | Data only |
| Auto-rebooter part restarts a neighbour after a delay | DONE | Section 11 of source | Part built with art |
| Neighbour rule giving a target auto-reboot | DONE | Section 11 of source | Rule is in the pack |
| Reactor chain risk with neighbours | MISSING | Not in TODO or work order | Not planned |
| Flight computer shutdown disables dependent parts | MISSING | Not in TODO or work order | Not planned |
| Cloning station only on medium hulls and up (minSize 0.5) | DONE | Section 11 of source | Tested |
| Radiation core breakable, dock-only repair | MISSING | Not in TODO or work order | Repair rules not planned |
| Plasma capacitor loses condition when overheated | MISSING | Not in TODO or work order | Not planned |
| Field repair up to 90 percent, dock repair to 100 percent | MISSING | Not in TODO or work order | Repair tiers have no plan item |
| Repair costs materials from hold per percent | MISSING | Not in TODO or work order | Economy repair not in plan |
| Crystal repair needs matching crystal type | PLANNED | TODO s10 "surface repair from crystals" | Same idea, under ships and economy |
| Parts carry composition (metal and crystal shares) | MISSING | Not in TODO or work order | Related TODO s10 crystal cores only |
| Fully crystalline hull class | MISSING | Not in TODO or work order | Not planned |
| Sleeping interior: stored numbers, no per-tick cost | SUPERSEDED | Work order s4 (change-driven services) | Sleep model replaced by change-driven services |
| Wake and sleep rules for the interior | SUPERSEDED | Work order s4, s6 | Replaced by interior service at its own rate |
| Interior state kept out of per-tick checkpoint | PLANNED | Work order s9a (boarding recovery helper) | Helper saves every N sub-steps; checkpoint split not stated |
| No spreading fires | DROPPED | Work order s9a: no fires modelled | Owner decision |
| Damage applied where dealt, plus explosion radius | PLANNED | Work order s9a (explosion through interior) | Explosion rules partly covered |
| Impact point and direction in ship frame | MISSING | Not in TODO or work order | Hit geometry not planned |
| Shield damage classes with pierce matrix | MISSING | Not in TODO or work order | Shield model not planned |
| Sector armour absorbs most hits | MISSING | Not in TODO or work order | Armour sectors not planned |
| Penetration rule for when hits go inside | MISSING | Not in TODO or work order | Depends on undecided hit model |
| Interior grid-line trace with soak per part | MISSING | Not in TODO or work order | Trace model not planned |
| Zone table for low-energy hits | MISSING | Not in TODO or work order | Cheapest hit model, not planned |
| Trace choice by hit energy and ship size, never by observer | NEEDS INFO | Source s9 item 2 open | Recommended, not decided |
| Heading versus real shot direction | MISSING | Not in TODO or work order | Hit direction not planned |
| Seeded deterministic roll from tick and shot id | MISSING | Not in TODO or work order | Replay rule not in plan |
| Repair droids as small actors with battery | MISSING | Not in TODO or work order | Droids not in plan |
| Droid state machine (dock, charge, travel, repair, return) | MISSING | Not in TODO or work order | Not planned |
| Repair orders from click on droid and part | MISSING | Not in TODO or work order | Not planned |
| Droid repair policy for autonomy | MISSING | Not in TODO or work order | Not planned |
| Droid pathing by breadth-first search on grid | MISSING | Not in TODO or work order | Not planned |
| Scuttle ways only droids can use | MISSING | Not in TODO or work order | Optional, not planned |
| Micromanagement levels 0 to 2 by hull size | NEEDS INFO | Source s9 item 5 open | Owner decision pending |
| Droids damaged and destroyed inside; boarders shoot them | MISSING | Not in TODO or work order | Not planned |
| Droid bay part built with art | DONE | Section 11 of source | Part exists; no droid logic |
| Who pays for droids; refund on destruction | NEEDS INFO | Source s10 open | Open question |
| Crew repair as well as droids | NEEDS INFO | Source s10 open | Suggested, not decided |
| Captured ship keeps its droids | NEEDS INFO | Source s10 open | Open question |
| Aboard crew open inside view and toggle it | SHELVED | TODO s10 "Interior view in battle" (build 67) | Shelved |
| Boarders see interior around them only | SUPERSEDED | Work order s9a: boarders docked see inside | Extended to players on boarded ship |
| Others never see any interior | SUPERSEDED | Work order s9a: who sees inside | Scanner and boarded-ship players added |
| Scanner: one target, range, depth, server computed | PLANNED | Work order s9a (scanner service, depth formula) | Scanner service planned in main world |
| Scanner grades: thermal, structural, life, full layout | NEEDS INFO | Source s9 item 6 open | Owner decision pending |
| Scanner returns schematics, not live view | NEEDS INFO | Source s6 and s9 item 6 | Tied to scanner grades decision |
| Sightline cone: view angle, range, turn speed per actor | MISSING | Not in TODO or work order | Facing and turn rules not planned |
| Boarders start with no map; remembered tiles per seat | MISSING | Not in TODO or work order | Fog-of-map not planned |
| Defenders use internal sensors; sabotage of sensors | MISSING | Not in TODO or work order | Sensor network not planned |
| Per-seat line walk sent at about 2 to 4 Hz | PLANNED | Work order s9a (line profile helper) | Helper planned; rate not stated |
| Private channel extended by recipient set | MISSING | Not in TODO or work order | Delivery change not planned |
| Interior in combat worker, phase 1 | SUPERSEDED | Work order s13: workers keep only MassDrift job | Replaced by owner answer |
| Event interface: hit, orders, crew in; capability summary out | SUPERSEDED | Work order s9 (interior world, report-back) | Event rules now in work order |
| Capability summary: thrust, weapons, power, shield % | PLANNED | TODO s10 "Heat, power and manoeuvre abilities" | Data only today per TODO |
| Persistence: rolling frames plus durable value effects | PLANNED | TODO s2 recovery stream; TODO s6 hot log | Covered by two-persistence model |
| Phase 2 interior workers only if measured | SUPERSEDED | Work order s4, s13 | Interior service planned instead |
| Views kept out of the tick | PLANNED | TODO s5 visibility services (M7) | Visibility covers the view side |
| Worst case test: boarding fight with several droids | MISSING | Not in TODO or work order | No load test planned for this |
| Barrel roll and similar, unchanged from earlier doc | NEEDS INFO | Earlier doc, not in TODO | Depends on previous document |
| Penetration: zone table below energy threshold (decision) | NEEDS INFO | Source s9 item 2 | Owner decision pending |
| Shield pierce matrix vs simple shield-down rule | NEEDS INFO | Source s9 item 3 | Owner decision pending |
| Repair tiers: field 90 percent, dock 100 percent | NEEDS INFO | Source s9 item 4 | Owner decision pending |
| Sector count for hull skin: 8 or 16 | NEEDS INFO | Source s10 open | Open question |
| Thermal scan reach compared with structural | NEEDS INFO | Source s10 open | Open question |
| Sightline cone width and turn speed per role; sound | NEEDS INFO | Source s10 open | Open question |
| Defenders' sensors: one network part or several | NEEDS INFO | Source s10 open | Open question |
| Simulation reads the condition rules | MISSING | Not in TODO or work order | Section 11 says sim does not read them yet |
