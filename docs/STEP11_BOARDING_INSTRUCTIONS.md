# Step 11, boarding: instructions and test procedures

**For:** the AI agents who build step 11's boarding work, and the lead who tests it. **Written:** 2026-12-12 from the owner's D10 answers (register BRD-102 to BRD-109, SHP-106, PLY-106, ECO-104, CON-102, SRT-106). **This is a plan, not code.** Nothing here may be built before steps 5 to 10 are signed off (the order in `docs/WORK_REMAINING_2026-12-12.md`).

Repository `BeanslyJones/Classwork`, branch `claude/affectionate-mendel-j26fdb`, code under `mini_mmo/Amann_Mini_MMO_V1/`.

---

## 0. Rules every boarding build follows

1. **Read first:** `docs/CORE_RULES.md`, `docs/DECISIONS_REGISTER.md` (all BRD rows, PRC-017, CMB-106, ARC-094), `docs/INDEX.md`, then this document.
2. **MassDrift first (PRC-017).** Where MassDrift shows how, do it that way. Boarding is not in MassDrift, so everything here is `[OURS - gap-fill]` except where it reuses MassDrift parts (change packets to the worker, hits applied by the hit ship's own worker, durable queues in front of every service).
3. **Workers do combat only (CR-3, CR-10).** Boarding, interiors, doors, hacking, printers, exosuits and capture are services. They talk to a ship's worker only by **change packets** on `change.<slotId>` (one-time, applied at a stated tick). The only worker additions already approved are the attach rule (an attached ship follows its host's pose) and breach detection. **Any other worker change stops the build and goes to the owner.**
4. **Every number is a setting or data** (CR-14) in `prototypes/shared/setting-defaults.js` or the data libraries; names go in the expected list in `02-combat/setting-defaults.test.js`; `node tools/check-new-numbers.js` must not rise.
5. **Every lasting change waits for the last good tick** (ARC-010): attach, capture, ownership, printing, gift, sale, contract steps.
6. **Each build:** builder (Sonnet), independent reviewer (Sonnet), rules check `docs/compliance/BUILD_<n>.md`, register and INDEX rows, then the lead commits. Subagents never commit or push.
7. **Nothing over 5 minutes** without the owner.
8. **Old code stays** until step 12; new behaviour sits behind a setting.

## 1. The services and what each owns

| Service | Owns (single writer) | Reads | Sends |
| :--- | :--- | :--- | :--- |
| **Boarding** | ram/head attempts, attach links and chains, chain permissions | slices (positions, breaches), garage fit (head kind, condition), relations | change packets (attach, detach, head damage, ram damage), `boarding.events` |
| **Interior** | each ship's inside: rooms, doors, players inside, damage from inside, weapon stations, exosuit chambers | boarding links, garage fit (layout), crew/players | change packets (part damage from inside, system state), `interior.events` (BRD-004) |
| **Hack** (inside interior, its own queue) | door hacks and bridge hacks in progress, the capture reboot timer | interior state, relations | `interior.events`; on reboot end, a roster change request |
| **Printer** | bio printer state per ship: power, supplies, access list, use history, queue of players waiting | roster, relations, contracts, missions, squads/fleets | `printer.events`, admission request to place the player |
| **Player state** (crew service) | each player's body: healthy, downed, dead, being carried, respawn timer | interior, printer | `player.events` |
| **Roster** (accounts/roster) | who owns each ship | hack (capture), market (sale), gift requests | roster change events (hot log) |
| **Market** | ship listings and sales | roster, money | money events, roster change requests |
| **Contracts** | evacuation contracts (CON-102) | roster, sortie, money | contract steps, escrow and payout |
| **Relations** | who is friendly to whom | squads, fleets, contracts | answers "friendly?" for validators and services |

Every service has the build 79 skeleton: a durable queue in front of it, shared by its copies; health reports; queue depth used to start more copies.

## 2. Mechanic-by-mechanic instructions

### 2.1 Boarding heads (BRD-102, BRD-103)

- **Data:** a head kind table in the parts data with: `kind` (`breachOnly`, `door`, `breaching`, `multi`), `attachTargets` (breach, door, hatch, dock), `impactDamage` (breaching heads), `selfDamagePerRam`, `failDamage` (damage to the head or ship if a breaching head makes no breach), `power`, size/fit rules. The garage puts the head in the fit code (SHP-105).
- **Ram command:** the player's ram input follows the normal input path (gateway → `raw_inputs` → validator → worker). The validator rejects it if the target is friendly (BRD-104) or the head is damaged or unpowered.
- **Contact:** the worker already detects contact and breaches. On contact the boarding service decides, from the slices and the head kind:
  1. `breachOnly`: attach only if a breach exists within `board.attachRadius` of the contact point.
  2. `door`: attach only to a door, hatch or dock part within `board.attachRadius`.
  3. `breaching`: send the impact damage as a change packet to the target's worker (the target's worker applies it, PRC-017). If the next slice shows a breach at the contact point, attach; if not, send `failDamage` to the rammer's own worker.
  4. `multi`: any of the above, in the order breach, door, breaching.
- **Every ram** sends `selfDamagePerRam` to the rammer's worker, success or not.
- **Attach** is a change packet to the rammer's worker: "follow host X at offset Y" (the approved attach rule). Detach is the reverse.

### 2.2 Chains and permissions (BRD-104)

- A chain is a list host → attached → attached… The boarding service refuses an attach that would make the chain longer than `attach.maxChainDepth` (3).
- Each attached ship follows **its own direct host's** pose. The worker never walks the chain; the boarding service orders the attach packets so a host's pose is final before its attached ship reads it (apply step order).
- **Friendly ships:** no ram, no breach, no explosive head. Access only through bays and hatches, and only with permission.
- **Permission:** a dock or attach onto a ship asks the **owner of that ship**. The request is a one-off input to the owner's client; the answer goes back through the normal input path. No answer within `board.permitTimeoutSec` means no. Your own ships: you are always asked; there is no auto-yes unless you set one.
- **If a host is destroyed:** BRD-005 applies (explosion runs into docked ships, wreck crystallises with them).

### 2.3 Size and carrying (SHP-106)

- A carrier carries only classes **smaller** than itself. The garage and hangar refuse a load that breaks this. The Frigate boarder rides in a Cruiser-size dropship (X-05).

### 2.4 Inside a ship (BRD-106, BRD-107)

- The interior is a tile map built from the fit code's layout. Rooms, corridors, doors, blast doors, hatches, bays, weapon stations, suit chambers, the bridge.
- **No AI defenders.** Only players fight inside.
- **Weapon stations:** hold a set of guns (data). A player at a station picks one up; stock refills only from supplies (data).
- **Damage from inside:** a player's weapon hit on a part inside is turned by the interior service into a part-damage change packet for that ship's worker. Weapon-vs-part table (data) decides whether the part breaks; only large weapons or weak parts can open a path.
- **Doors:** blast doors are closed or open; a door hack takes `hack.doorSeconds` (data per door kind) while the hacker stays at the door; moving away or being downed cancels it.

### 2.5 Exosuits (BRD-108)

- An exosuit is an item stored in a **suit chamber** with a **charger** aboard a ship.
- A player at the chamber climbs in; the suit has its own armour, power and speed (data); it has built-in weapons or slots to carry weapons picked up (default `exosuit.weaponSlots` 2, owner option to test).
- Power drains while used; it recharges only in a chamber.
- The suit can leave its ship through a hatch or bay and dock back into a chamber.

### 2.6 Downed, revive, carry and respawn (PLY-106, BRD-105)

- **Downed:** a player whose health reaches zero from a non-lethal hit is downed for `player.downedSeconds`, can crawl only, and dies at the end unless revived.
- **Revive:** a player with a medic kit at the downed player for `medic.reviveSeconds`.
- **Carry/drag:** a player can pick up a downed player and move at `player.carrySpeedShare` of normal speed.
- **Dead:** the player chooses a printer they are allowed to use. The respawn delay is

  `delay = printer.baseSeconds × (1 + printer.deathFactor × deathsThisMission) × (1 + printer.useFactor × printerUsesInWindow)`

  where `printerUsesInWindow` counts prints from that printer in the last minute (`printer.useWindowSec`, default 60). The factors multiply (owner confirmed, BRD-110). All numbers are data.
- **Printer** needs power and `printer.suppliesPerPrint` of the printer supply item. No power or no supplies, no print.
- **Access list** set by the ship owner: everybody, squad, fleet, contract, mission, proximity (`printer.proximityRange`), or this ship's crew. Several may be combined.

### 2.7 Capture by bridge hack and reboot (BRD-109)

1. A player at the bridge console starts the hack; it takes `hack.bridgeSeconds`.
2. When it completes, the ship goes into **reboot** for `capture.rebootMinutes` (5): all its systems are off (engines, weapons, shields, doors stay as they are), sent to the ship's worker as a "systems off" change packet.
3. During reboot, any player of the old owner's side can hack the bridge back; it takes the full `hack.bridgeSeconds` (BRD-110). A completed counter-hack cancels the capture and restarts nothing: the ship comes back up for the old owner after the rest of the reboot.
4. At the end of an uncontested reboot, the roster changes the owner (lasting change, waits for the last good tick). The ship's slot moves at the next dock, land or extract (BRD-003).
5. Systems come back on with a "systems on" change packet.

### 2.8 Gifts, sales, evacuation and staying on the planet (ECO-104, CON-102, SRT-106)

- **Gift:** the owner gives a ship to another player anywhere, in the field too. The receiver must accept. One roster change, idempotent by gift id.
- **Sale:** through the market only: listing, escrow, buyer pays, roster changes, seller paid. Same value rules as everything else (hot log, ids from the item's life).
- **Evacuation contract:** a new contract type: the poster names the ship, the pickup area and the pay; the taker's carrier must be larger than the ship; payout when the ship is in orbit.
- **Left on the planet:** a ship not of a class allowed to stay (data; larger classes, Titans left out) loses battery at `planet.batteryDrainPerMin` and crystallises when empty, like any wreck.
- **Climbing on its own (SRT-107):** larger classes can climb to orbit and descend on their own power; it takes a very long time (`climb.minutes` and `descent.minutes`, data per class). The sortie service runs the climb; the ship is vulnerable the whole way.

## 3. Builds (in order, each behind a setting)

| Build | Contents |
| :--- | :--- |
| 11A | Relations "friendly?" answer; validator rules for ram and dock (friendly, head working) |
| 11B | Boarding service: head kinds, ram outcomes, attach/detach packets, chains, permissions |
| 11C | Interior service: tile map from fit code, doors, weapon stations, damage from inside |
| 11D | Player state: downed, revive, carry, death |
| 11E | Printer service: parts, supplies, access lists, respawn delay, admission placement |
| 11F | Exosuits |
| 11G | Hacks: doors, bridge, reboot, counter-hack, roster change |
| 11H | Gifts and market ship sales |
| 11I | Evacuation contract; batteries and staying on the planet |
| 11J | The defend-a-miner walkthrough (section 5) |

## 4. Test protocols (pass tests, per build)

Run on the step 4 harness with virtual players through the real gateway. Each "break" test must make its check FAIL with a message naming the broken thing.

**11A**
- A.1 Ram on a friendly ship: rejected by the validator, reason `friendly`, no packet sent.
- A.2 Ram with a damaged head / unpowered head: rejected, reason `head`.
- A.3 Break: validator rule removed → A.1 fails.

**11B**
- B.1 `breachOnly` into a breach within radius → attached; outside radius → not attached; head takes `selfDamagePerRam` both times.
- B.2 `door` onto a door, a hatch and a dock → attached; onto plain hull → not.
- B.3 `breaching` making a breach → attached; not making a breach → `failDamage` applied to the rammer, not attached.
- B.4 `multi` follows the order breach, door, breaching.
- B.5 Chain of 3 → allowed; 4th → refused, reason `chainDepth`.
- B.6 Each attached ship's position equals its direct host's pose plus offset every tick, for 200 ticks, including while the host turns.
- B.7 Permission: attaching onto the middle ship of a chain asks the middle ship's owner, not the first host's; timeout → no.
- B.8 Crash: kill the host's worker mid-chain; after takeover the chain is intact, no ship detached or doubled.
- B.9 Break: send the attach before the host's pose → B.6 fails.

**11C**
- C.1 Interior map built from a fit code equals the garage layout (round trip).
- C.2 Small weapon vs strong part: no path; large weapon or weak part: path opens; damage reaches the ship's worker as one change packet and is applied once.
- C.3 Door hack completes after `hack.doorSeconds`; moving away cancels.
- C.4 Weapon station hands out a gun and the stock goes down by one.
- C.5 No NPC entity exists in any interior.

**11D**
- D.1 Downed → revived by a medic in time → back up.
- D.2 Downed → not revived → dead at `player.downedSeconds`.
- D.3 Carried player moves with the carrier at the set speed share.

**11E**
- E.1 Delay grows with deaths and with recent printer use exactly as the formula, for a table of 12 cases.
- E.2 No power or no supplies → no print; supplies drop by `printer.suppliesPerPrint` per print.
- E.3 Each access scope (everybody, squad, fleet, contract, mission, proximity, ship) allows exactly the right players, in a 7×4 table.
- E.4 A printed player appears aboard through admission, once, even if the printer service copy is killed during the print.

**11F**
- F.1 Climb in, use built-in weapons, pick up two standard weapons, third refused.
- F.2 Power drains in use and recharges only in a chamber.
- F.3 Leave through a hatch and dock back into a chamber.

**11G**
- G.1 Bridge hack completes → reboot starts → systems off packet applied → ship owner unchanged during the reboot.
- G.2 No counter-hack → owner changes at the end, once, at a good tick.
- G.3 Counter-hack completes during the reboot → owner never changes.
- G.4 Crash the hack service copy mid-reboot → the timer continues on another copy, ends at the same tick.
- G.5 Break: change the owner at hack completion → G.1 fails.

**11H**
- H.1 Gift accepted → one roster change; gift sent twice → one change.
- H.2 Market sale: buyer money down, seller money up, owner changed; crash at each step → no double payment, no lost ship.

**11I**
- I.1 Evacuation contract: carrier smaller than the ship → refused; larger → pays when in orbit.
- I.2 A small ship left on the planet runs down and crystallises; a larger allowed class stays.
- I.3 A larger class climbs to orbit on its own in its set climb time and descends in its descent time; a small class is refused.

## 5. The defend-a-miner walkthrough (build 11J; the owner's scenario)

Run as a scripted harness scenario with 4 virtual players (you, the miner, the friend, one enemy pilot) plus the hired carrier, then played by the owner. Each beat names the service path and its pass condition.

| # | Beat | Path | Pass |
| :--- | :--- | :--- | :--- |
| 1 | Accept Defend contract | gateway → validator → contracts; escrow | contract active, escrow held |
| 2 | Garage: Frigate boarder with printer, AI in all stations, core matched | garage → fit code | fit code has printer, AI modules, core type |
| 3 | Dropship refit: 2 bays, more storage | garage | fit code valid; boarder fits (SHP-106) |
| 4 | Drop solo; 2 interceptors | sortie, normal combat | hits applied by each hit ship's worker |
| 5 | Two passes on the enemy engines, breach | normal combat; breach detection | breach in the slice |
| 6 | Ram into the breach | validator → boarding (B.1/B.3) | attached; head took ram damage |
| 7 | Open dropship to the miner; refused | printer/hangar access | access granted, not used |
| 8 | Miner docks at a hatch on your boarder; you grant | boarding chain (B.7) | chain depth 2; you were asked |
| 9 | Miner boards in an exosuit | interior, exosuit | suit inside the enemy ship |
| 10 | Cut a path to the corridor | interior damage from inside (C.2) | path opens only with a large weapon or weak part |
| 11 | Enemy fires; exosuit downs a defender | interior combat; player state | defender is a player (no AI) |
| 12 | You hack the blast door | hack (C.3) | door opens after the set time |
| 13 | The enemy pilot kills you | player state | you are dead, respawn timer runs |
| 14 | Bridge hack, reboot, capture | hack (G.1, G.2) | owner changes after the reboot |
| 15 | Miner gives the ship to you | gift (H.1) | one roster change |
| 16 | Miner leaves, loads into your dropship | boarding detach, hangar | detached; aboard the dropship |
| 17 | Friend prints into your printer | printer (E.3) | allowed by your access list, delay per formula |
| 18 | You give the ship to the friend | gift | one roster change |
| 19 | Friend posts an evacuation contract | contracts (I.1) | contract posted |
| 20 | You respawn, return to the boarder, detach, extract with the miner | printer, boarding, sortie | everyone in orbit, payout made |
| 21 | Miner tips you | money service (ECO-105) | one money move, applied once |
| 22 | Larger dropship carries the ship to orbit; friend sells it | contracts, market (H.2) | contract paid; sale completes once |

**Pass:** every beat passes, no check of the harness fails during the run, and nothing in it needed a worker change beyond the approved attach rule and breach detection.

## 6. Still open

Nothing. The owner answered the last four on 2026-12-12 (ECO-105, BRD-110, SRT-107). Which classes count as "larger" is data, set when the ship classes are tuned.
