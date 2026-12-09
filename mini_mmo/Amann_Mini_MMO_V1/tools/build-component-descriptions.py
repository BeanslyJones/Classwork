#!/usr/bin/env python3
"""Writes the descriptions pack: one short plain-language line for every component, tile and hangar. Edit the JSON freely; a later pack can replace any line."""
import json,sys
out=sys.argv[1]
D={
# structure
'keel-core':'The structural root of a hull. Every other part is carried by it, so it is strong and hard to replace.',
'hull-section':'A plain hull block that gives the ship body, interior space and physical protection.',
'structural-beam':'A long load-bearing strut that carries other parts further from the keel.',
'armor-plate':'A directional armour slab. Absorbs hits before they reach the parts behind it.',
'nose-wedge':'A tapered forward block that shapes the hull and gives a forward mounting point.',
'wing-slab':'A broad external surface for mounting equipment away from the hull core.',
'offset-strut':'A short strut that moves an attachment point sideways.',
'bulkhead':'A wall that splits the interior into compartments and limits where crew and fire can travel.',
'reinforced-hull':'A thickened hull section: heavier, but soaks much more damage.',
'modular-expansion':'Adds buildable area to the ship so larger layouts become possible.',
# power
'reactor':'Generates power for the parts around it. Runs hot and is best buried behind armour, but crew must still be able to reach it.',
'radiation-core':'A crystal core that sets the ship\'s radiation type and so how well it matches the local weather.',
'power-cell':'A small energy store that fits in tight corners.',
'battery':'Stores usable energy. Capacity and field strength can be upgraded separately.',
'capacitor':'Releases stored energy in bursts. Neighbouring weapons fire faster.',
'power-conduit':'Carries power along a chain of connected sections.',
'fuel-tank':'Carries consumable fuel for flight and descent.',
'flux-stabilizer':'Smooths power spikes for neighbouring equipment.',
'recharge-emitter':'Sends energy to other eligible ships in range.',
'energy-allocation-module':'Decides how recharge output is shared: equally, nearest first or farthest first.',
# propulsion
'drive-engine':'The main propulsion unit. More thrust than a thruster, but heavy and hot.',
'vector-thruster':'A small steering thruster that turns and nudges the ship.',
'cruise-drive':'A steady, efficient engine for general flight.',
'sealed-drive':'An engine built for hostile air and radiation. Less raw speed, better in bad weather.',
'sprint-drive':'A fast engine that trades efficiency for burst speed.',
'boost-module':'Gives a short burst of extra speed.',
'dodge-module':'Lets the ship choose an evasive manoeuvre. Dodging is equipment, not a built-in ability.',
'barrel-roll-module':'Performs a rolling evasive manoeuvre.',
'descent-thruster':'Gives steering authority while descending through an atmosphere.',
# weapons
'mass-driver':'A kinetic gun with predictable damage and range.',
'rail-cannon':'A long electromagnetic cannon. Hard-hitting, slow to cycle, and sensitive to the parts beside it.',
'ion-scattergun':'Sprays ions. Its strength depends on the radiation around it.',
'cross-seam-lance':'A lance that works best across a boundary between radiation types.',
'fixed-gun':'A gun that fires only straight ahead, inside a narrow cone.',
'turret-mount':'A rotating mount that can aim independently of the hull.',
'missile-launcher':'Fires guided missiles that need a lock.',
'rocket-launcher':'Fires unguided rockets.',
'torpedo-launcher':'Fires heavy torpedoes meant for large targets.',
'mine-layer':'Drops mines behind the ship.',
'artillery':'Long-range indirect fire for ground targets.',
'anti-air-battery':'Defends against craft flying at higher altitude.',
'bomb-launcher':'Drops bombs on surface targets.',
'capital-beam':'A large beam weapon for capital ships.',
'capital-missile-system':'A heavy launcher for long-range ordnance.',
'interior-security-turret':'A small turret that defends the inside of the ship from boarders.',
# thermal
'radiator':'Dissipates heat to space through the hull exterior. Place it next to hot parts.',
'heat-sink':'Soaks up heat from the part next to it.',
'coolant-network':'Carries coolant between thermal parts.',
'thermal-protection':'Shields sensitive equipment from heat.',
# mining
'crystal-cutter':'Cuts or drains crystal deposits with a beam.',
'precision-beam':'A narrow controlled mining beam: efficient and slow.',
'thermal-shear':'Cuts faster and uses more energy.',
'resonance-wedge':'Cuts harder deposits by matching their frequency.',
'heavy-grab-clamp':'Grabs and recovers large objects.',
'fragment-scoop':'Gathers small fragments into the hold.',
'mining-drone-bay':'Launches drones that help mine.',
'salvage-winch':'Hauls wreckage and cargo back to the ship.',
'cargo-transfer-module':'Moves resources between nearby ships.',
'crystal-converter':'Turns certain crystals into energy for the ship.',
'crystal-separator':'Splits mixed crystals into their separate kinds.',
# sensors
'survey-scanner':'Detects things across a wide area at low detail.',
'core-tomograph':'Finds small crystal inclusions inside a deposit.',
'seam-interferometer':'Detects boundaries between radiation zones.',
'mineral-scanner':'Identifies mineral resources.',
'wreck-scanner':'Finds salvage and wreckage.',
'component-condition-scanner':'Reads the condition of parts in a wreck before recovery.',
'radar':'Detects ships and aircraft.',
'iff-module':'Identifies friendly ships and stops automatic locking on them. It does not stop friendly fire.',
'communications-relay':'Shares sensor information over a longer distance.',
'directional-sensor':'Looks above, below or to one side.',
'sensor':'A basic sensor.',
# logistics
'cargo-pod':'External cargo space.','cargo-bay':'Internal cargo space protected by the hull.',
'cargo-extension':'Adds cargo capacity to an existing bay.','radiation-vault':'Protects sensitive cargo from radiation.',
'four-craft-hangar':'Carries four small craft.','large-hangar':'Carries larger vessels.',
'docking-collar':'A physical connection to another ship.','hangar-doors':'Open and close to let craft launch and dock. Charging needs them closed; launching needs them open.',
'cargo-hatch':'A wide hatch for loading and unloading cargo.','manufacturing-system':'Lets a carrier build ships.',
'repair-facility':'Services docked ships.','repair-bay':'A bay that repairs a docked ship using crystals. Better bays work faster and waste less.',
'recharge-bay':'A bay that charges docked ships from the ship\'s batteries. It sets how many ships charge at once and how fast.',
# crew
'pilot-cockpit':'Where the pilot sits and controls the ship.','command-station':'Command authority and shared orders.',
'gunner-station':'Lets a crew member work a weapon independently.','engineering-station':'Manages power and equipment.',
'crew-accommodations':'Beds and space for the crew.','life-support':'Keeps the crew alive. Next to a station it supports more crew.',
'medical-bay':'Crew recovery.','corridor':'Interior passage.','maintenance-crawlspace':'A tight passage for repairs. Large crew and machines cannot use it.',
'eva-hatch':'Exterior access for repairs.','internal-security-system':'Doors, locks and sensors against boarding.',
# support
'field-projector':'Projects a protective field around the ship. Its crowding rules decide what happens when too many ships share it.',
'shield-generator':'Generates a shield for the ship.',
# materials
'crystal':'A raw crystal, the basic resource.','encased-component':'A component sealed in crystal that must be processed before use.',
'raw-material':'Unrefined material.','wreckage-fragment':'A piece of a destroyed ship.','supply-crate':'A sealed supply container.',
# hangars
'hangar-small':'Docks small fighters. The glowing door shows where craft can enter: a small glow when closed, a large steady glow when open.',
'hangar-medium':'Docks medium craft. Roughly five times the area of a small hangar.',
'hangar-large':'Docks large craft. Roughly five times the area of a medium hangar.',
'hangar-miner-small':'Docks small miners. One and a half times the size of a small hangar, with room for storage.',
'hangar-miner-medium':'Docks medium miners. One and a half times the size of a medium hangar.',
'hangar-miner-large':'Docks large miners. One and a half times the size of a large hangar.'}
FAM={'pipe':'A pipe piece. Connects only to other pipe pieces and carries liquids or gas inside the ship.',
 'conveyor':'A conveyor piece. Carries items along its arrow inside the ship and connects only to other conveyors.',
 'corridor':'A walkway piece. Crew and machines can pass if they fit the clearance.',
 'bulkhead':'A wall piece that divides the interior.'}
SPECIAL={'pipe-pump':'A pump that pushes flow along a pipe.','pipe-valve':'A valve that can shut a pipe.','pipe-filter':'A filter that cleans the flow.',
 'conveyor-loader':'Puts items from a store onto a conveyor.','conveyor-unloader':'Takes items off a conveyor into a store.',
 'corridor-wide-straight':'A wide walkway that large crew, suits and machines can use.','corridor-service':'A narrow service passage for drones and engineers only.',
 'bulkhead-door-open':'A bulkhead door that is open: people can pass.','bulkhead-door-closed':'A bulkhead door that is shut: people cannot pass until it opens.',
 'bulkhead-blast-door':'A heavy door that holds back blast and fire when closed.','bulkhead-airlock':'A two-door lock between pressurised and open space.'}
man=json.load(open(sys.argv[2]))
d={}
for c in man['components']:
    i=c['id']
    if i in D:d[i]=D[i]
    elif i in SPECIAL:d[i]=SPECIAL[i]
    else:
        fam=i.split('-')[0]
        d[i]=FAM.get(fam,'A ship component.')+(' Shape: '+i.replace(fam+'-','').replace('-',' ')+'.' if fam in FAM and i!=fam else '')
for i,t in D.items():d.setdefault(i,t)
json.dump({'id':'core-descriptions','version':'0.1','notes':'One plain line per component. Replace any line in a later pack.','descriptions':d},open(out+'/core-descriptions.pack.json','w'),indent=1)
print(len(d),'descriptions')
