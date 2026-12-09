#!/usr/bin/env python3
"""Generates the starter component packs from the art manifest. The JSON it writes is the data; edit the JSON by hand afterwards
(or add a later pack that patches it). Usage: python3 tools/build-component-packs.py <art-manifest.json> <ext-manifest.json> <out-dir>"""
import json,sys,os
man=json.load(open(sys.argv[1])); ext=json.load(open(sys.argv[2])) if os.path.exists(sys.argv[2]) else {'components':[]}
out=sys.argv[3]; os.makedirs(out,exist_ok=True)
comps=man['components']+ext['components']

rarity={"extrapolate":{"darkenPerRank":0.12,"lightenPerRank":0.10},"anchors":[
 {"id":"common","rank":0,"name":"Common","color":man['rarityColors']['Common']},
 {"id":"uncommon","rank":1,"name":"Uncommon","color":man['rarityColors']['Uncommon']},
 {"id":"rare","rank":2,"name":"Rare","color":man['rarityColors']['Rare']},
 {"id":"epic","rank":3,"name":"Epic","color":man['rarityColors']['Epic']},
 {"id":"legendary","rank":4,"name":"Legendary","color":man['rarityColors']['Legendary']}]}
size={"step":{"default":5,"range":[4,6]},"anchors":[
 {"id":"small","rank":0,"name":"Small"},
 {"id":"medium","rank":1,"name":"Medium","factorFromPrev":5},
 {"id":"large","rank":2,"name":"Large","factorFromPrev":5}]}

scales_pack={"id":"core-scales","version":"0.1","notes":"Open-ended scales, defaults, actors and interaction rules. Every number is a placeholder to be changed by playtesting.",
 "scales":{"rarity":rarity,"size":size},
 "defaults":{"statScaling":{"default":"flat","hp":"area","mass":"area","capacity":"area","thrust":"area","power":"area","cargo":"area","range":"linear","soak":"area"},
             "aggregate":{"default":"sum","chargeRate":"mean","efficiency":"mean","arc":"mean","fireRate":"sum","heat":"sum","repairRate":"sum"},
             "rarityEffect":{"default":{"perRank":0.1},"mass":{"perRank":0},"heat":{"perRank":-0.05},"range":{"perRank":0.05}}},
 "actors":[
  {"id":"drone","name":"Repair drone","needs":0.3},
  {"id":"crew","name":"Crew member","needs":0.6},
  {"id":"engineer","name":"Engineer with tools","needs":0.8},
  {"id":"heavy-suit","name":"Heavy suit","needs":1.4},
  {"id":"mech","name":"Large mech","needs":2.5}],
 "interactions":[
  {"id":"capacitor-feeds-weapon","name":"Capacitor boosts weapon fire rate","when":{"source":{"id":"capacitor"},"target":{"tag":"weapon"}},"effect":{"stat":"fireRate","op":"mul","value":0.12,"rankScale":0.1}},
  {"id":"capacitor-behind-weapon","name":"Capacitor directly behind a weapon adds burst damage","when":{"source":{"id":"capacitor"},"target":{"tag":"weapon"},"side":{"of":"target","is":"back"}},"effect":{"stat":"damage","op":"mul","value":0.08,"rankScale":0.1}},
  {"id":"radiator-cools","name":"Radiator reduces neighbour heat","when":{"source":{"id":"radiator"},"target":{"tag":"heat-source"}},"effect":{"stat":"heat","op":"mul","value":-0.10,"rankScale":0.1}},
  {"id":"heat-sink-absorbs","name":"Heat sink absorbs neighbour heat (best one counts)","when":{"source":{"id":"heat-sink"},"target":{"tag":"heat-source"}},"effect":{"stat":"heat","op":"mul","value":-0.06,"stack":"max"}},
  {"id":"reactor-runs-hot","name":"Reactor heats its neighbours","when":{"source":{"id":"reactor"},"target":{"tag":"heat-source"}},"effect":{"stat":"heat","op":"mul","value":0.08}},
  {"id":"reactor-feeds-consumer","name":"Reactor powers adjacent consumers","when":{"source":{"id":"reactor"},"target":{"tag":"power-consumer"}},"effect":{"stat":"powerFed","op":"add","value":1,"stack":"once"}},
  {"id":"armor-shields-critical","name":"Armor next to critical equipment adds soak","when":{"source":{"id":["armor-plate","reinforced-hull"]},"target":{"tag":"critical"}},"effect":{"stat":"soak","op":"mul","value":0.15,"rankScale":0.1}},
  {"id":"wall-in-weapon-arc","name":"A solid block in front of a weapon narrows its arc","when":{"source":{"tag":"weapon"},"target":{"tag":["armor","structure"]},"side":{"of":"source","is":"front"}},"effect":{"stat":"arc","op":"mul","value":-0.4,"to":"source"}},
  {"id":"cooling-eases-engine","name":"Cooling next to an engine lowers its heat","when":{"source":{"tag":"cooling"},"target":{"tag":"engine"}},"effect":{"stat":"heat","op":"mul","value":-0.10}},
  {"id":"scanner-sharpens-cutter","name":"Scanner improves an adjacent mining cutter","when":{"source":{"tag":"sensor"},"target":{"tag":"mining"}},"effect":{"stat":"yield","op":"mul","value":0.10,"rankScale":0.1}},
  {"id":"core-tunes-thruster","name":"Radiation core improves thruster efficiency","when":{"source":{"id":"radiation-core"},"target":{"tag":"engine"}},"effect":{"stat":"efficiency","op":"mul","value":0.10,"rankScale":0.1}},
  {"id":"capacitor-speeds-charger","name":"Capacitor beside a recharge bay raises its charge rate","when":{"source":{"id":"capacitor"},"target":{"id":"recharge-bay"}},"effect":{"stat":"chargeRate","op":"mul","value":0.15,"rankScale":0.1}},
  {"id":"cooling-keeps-charger-efficient","name":"Radiator beside a recharge bay raises its charge rate a little","when":{"source":{"id":"radiator"},"target":{"id":"recharge-bay"}},"effect":{"stat":"chargeRate","op":"mul","value":0.05}},
  {"id":"repair-bay-likes-power","name":"Battery beside a repair bay makes it more efficient","when":{"source":{"id":"battery"},"target":{"id":"repair-bay"}},"effect":{"stat":"efficiency","op":"mul","value":0.1,"rankScale":0.1}},
  {"id":"life-support-crews-station","name":"Life support next to a station adds crew capacity","when":{"source":{"id":"life-support"},"target":{"tag":"crew-hub"}},"effect":{"stat":"crewCapacity","op":"add","value":1,"stack":"once"}}
 ]}
json.dump(scales_pack,open(out+'/core-scales.pack.json','w'),indent=1)

FOOT={'keel-core':(2,2),'hull-section':(2,1),'structural-beam':(3,1),'armor-plate':(2,1),'wing-slab':(3,2),'offset-strut':(1,2),'reinforced-hull':(2,2),'modular-expansion':(2,2),
'reactor':(2,2),'power-cell':(1,2),'battery':(1,2),'fuel-tank':(2,1),'drive-engine':(2,1),'cruise-drive':(2,1),'sealed-drive':(2,1),'sprint-drive':(2,1),
'mass-driver':(2,1),'rail-cannon':(3,1),'ion-scattergun':(2,1),'cross-seam-lance':(3,1),'turret-mount':(2,2),'missile-launcher':(2,1),'rocket-launcher':(2,1),'torpedo-launcher':(3,1),
'mine-layer':(2,1),'artillery':(3,2),'anti-air-battery':(2,2),'bomb-launcher':(2,1),'capital-beam':(4,2),'capital-missile-system':(4,2),'interior-security-turret':(1,1),
'radiator':(1,2),'heat-sink':(1,1),'coolant-network':(2,1),'crystal-cutter':(2,1),'heavy-grab-clamp':(2,2),'fragment-scoop':(2,1),'mining-drone-bay':(2,2),'survey-scanner':(2,1),
'cargo-pod':(2,2),'cargo-bay':(2,2),'cargo-extension':(2,1),'radiation-vault':(2,2),'four-craft-hangar':(4,3),'large-hangar':(4,3),'manufacturing-system':(3,3),'repair-facility':(2,2),
'medical-bay':(2,1),'crew-accommodations':(2,2),'field-projector':(2,2),'shield-generator':(2,2),'nose-wedge':[[0,0],[0,1],[1,0]]}
CAT_STATS={ # placeholders for playtesting; per = area|linear|flat
 'Structure':{'hp':(40,'area'),'mass':(5,'area'),'soak':(20,'area')},
 'Power':{'hp':(25,'area'),'mass':(4,'area'),'power':(6,'area')},
 'Propulsion':{'hp':(30,'area'),'mass':(5,'area'),'thrust':(10,'area'),'power':(-2,'area'),'heat':(4,'flat')},
 'Weapons':{'hp':(25,'area'),'mass':(5,'area'),'damage':(10,'flat'),'fireRate':(1,'flat'),'range':(200,'linear'),'power':(-3,'area'),'heat':(5,'flat'),'arc':(1,'flat')},
 'Thermal':{'hp':(20,'area'),'mass':(3,'area'),'cooling':(5,'area')},
 'Mining':{'hp':(25,'area'),'mass':(4,'area'),'yield':(1,'flat'),'power':(-2,'area'),'heat':(2,'flat')},
 'Sensors':{'hp':(15,'area'),'mass':(2,'area'),'range':(300,'linear'),'power':(-1,'area')},
 'Logistics':{'hp':(35,'area'),'mass':(6,'area'),'capacity':(60,'area')},
 'Crew':{'hp':(20,'area'),'mass':(3,'area'),'crewCapacity':(1,'flat'),'power':(-1,'area')},
 'Support':{'hp':(25,'area'),'mass':(4,'area'),'power':(-3,'area')},
 'Materials':{'mass':(1,'flat')},'Pipes':{'hp':(10,'area'),'mass':(1,'area')},'Conveyors':{'hp':(10,'area'),'mass':(1,'area')},
 'Corridors':{'hp':(15,'area'),'mass':(1,'area')},'Bulkheads':{'hp':(60,'area'),'mass':(3,'area'),'soak':(30,'area')}}
def tags(c):
    t=[];i=c['id'];cat=c['category']
    if cat=='Weapons':t+=['weapon','heat-source','power-consumer']
    if cat=='Propulsion':t+=['engine','heat-source','power-consumer']
    if cat=='Thermal':t+=['cooling']
    if cat=='Sensors':t+=['sensor','power-consumer']
    if cat=='Mining':t+=['mining','power-consumer']
    if cat=='Structure':t+=['structure']
    if i in('armor-plate','reinforced-hull'):t+=['armor']
    if i in('reactor','radiation-core','battery','power-cell','field-projector','shield-generator'):t+=['critical']
    if i in('reactor',):t+=['heat-source']
    if i in('command-station','gunner-station','engineering-station','pilot-cockpit'):t+=['crew-hub']
    if cat=='Logistics':t+=['logistics']
    return sorted(set(t))
types=[]
for c in comps:
    if 'tile' in c and c['category'] in ('Pipes','Conveyors','Corridors','Bulkheads'):continue
    if c['id'].startswith('hangar-'):continue
    i=c['id'];f=FOOT.get(i,(1,1))
    fp=f if isinstance(f,list) else {'w':f[0],'h':f[1]}
    st={k:{'value':v[0],'per':v[1]} for k,v in CAT_STATS.get(c['category'],{}).items()}
    types.append({'id':i,'name':c['name'],'category':c['category'],'art':i,'tags':tags(c),'size':{'class':0},'footprint':fp,'stats':st,'facing':True})
structure=[]
for c in comps:
    if c['category'] in ('Pipes','Conveyors','Corridors','Bulkheads') and 'tile' in c:
        ports=[{'edge':p['edge'],'system':p['system'],'direction':p['direction']} for p in c['tile']['ports']]
        walk=any(p['system']=='corridor' for p in ports)
        clear={'corridor-service':0.5,'corridor-wide-straight':2.0}.get(c['id'],1.0)
        e={'id':c['id'],'name':c['name'],'category':c['category'],'art':c['id'],'ports':ports,'walkable':walk,'clear':clear if walk else 0}
        if 'closed' in c['id']:e['gate']='closed'
        if c['id']=='bulkhead-blast-door':e['gate']='closed'
        structure.append(e)
# structure-like components that are single objects, not tiles
structure+=[{'id':'cargo-hatch','name':'Cargo hatch','category':'Logistics','art':'cargo-hatch','ports':[{'edge':'W','system':'corridor','direction':'bidirectional'},{'edge':'E','system':'corridor','direction':'bidirectional'}],'walkable':True,'clear':1.6},
 {'id':'eva-hatch','name':'EVA hatch','category':'Crew','art':'eva-hatch','ports':[{'edge':'W','system':'corridor','direction':'bidirectional'},{'edge':'E','system':'corridor','direction':'bidirectional'}],'walkable':True,'clear':0.8},
 {'id':'maintenance-crawlspace','name':'Maintenance crawlspace','category':'Crew','art':'maintenance-crawlspace','ports':[{'edge':'W','system':'corridor','direction':'bidirectional'},{'edge':'E','system':'corridor','direction':'bidirectional'}],'walkable':True,'clear':0.45}]
types=[t for t in types if t['id'] not in ('cargo-hatch','eva-hatch','maintenance-crawlspace','corridor')]
hangars=[
 {'id':'hangar-small','name':'Small hangar','art':'hangar-small','size':{'class':0},'footprint':[[0,0],[1,0]],'door':{'width':1},'docks':{'class':0,'note':'small fighters (Rook class)'}},
 {'id':'hangar-medium','name':'Medium hangar','art':'hangar-medium','size':{'class':1},'area':{'from':'hangar-small','multiplier':1},'footprint':[[0,0],[1,0],[2,0],[0,1],[1,1]],'door':{'width':1},'docks':{'class':1}},
 {'id':'hangar-large','name':'Large hangar','art':'hangar-large','size':{'class':2},'area':{'from':'hangar-medium','multiplier':1},'footprint':[[0,0],[1,0],[2,0],[3,0],[0,1],[1,1],[2,1],[3,1],[1,2],[2,2]],'door':{'width':1},'docks':{'class':2}},
 {'id':'hangar-miner-small','name':'Small miner hangar','art':'hangar-miner-small','size':{'class':0},'area':{'from':'hangar-small','multiplier':1.5},'footprint':[[0,0],[1,0],[2,0],[1,1]],'door':{'width':1},'docks':{'class':0,'role':'miner'}},
 {'id':'hangar-miner-medium','name':'Medium miner hangar','art':'hangar-miner-medium','size':{'class':1},'area':{'from':'hangar-medium','multiplier':1.5},'footprint':[[1,0],[0,1],[1,1],[2,1],[1,2]],'door':{'width':1},'docks':{'class':1,'role':'miner'}},
 {'id':'hangar-miner-large','name':'Large miner hangar','art':'hangar-miner-large','size':{'class':2},'area':{'from':'hangar-large','multiplier':1.5},'footprint':[[0,0],[0,1],[0,2],[1,2],[2,2],[3,2],[3,1],[3,0]],'door':{'width':1},'docks':{'class':2,'role':'miner'}}]
hulls=[{'id':'hull-light','name':'Light hull','size':{'class':0},'grid':{'w':8,'h':5,'front':'E'},'note':'grid at its own size class; bigger classes scale the grid with the size scale'}]
# extra types for the new graphics (converter, separator, bays)
extra=[('repair-bay','Repair bay','Logistics',(2,2),['logistics'],{'repairRate':(1,'flat'),'efficiency':(1,'flat'),'power':(-2,'area')}),
 ('recharge-bay','Recharge bay','Logistics',(2,1),['logistics','power-consumer'],{'chargeRate':(1,'flat'),'chargeSlots':(2,'flat'),'efficiency':(1,'flat'),'power':(-2,'area')}),
 ('crystal-converter','Crystal converter','Power',(2,1),['power-consumer','heat-source'],{'energyPerCrystal':(10,'flat'),'throughput':(1,'flat'),'power':(-1,'area')}),
 ('crystal-separator','Crystal separator','Mining',(2,1),['mining','power-consumer'],{'throughput':(1,'flat'),'power':(-1,'area')})]
extra_ids={e[0] for e in extra}
types=[t for t in types if t['id'] not in extra_ids]
for i,n,cat,f,tg,st in extra:
    ent={'id':i,'name':n,'category':cat,'art':i,'tags':sorted(set(tg)),'size':{'class':0},'footprint':{'w':f[0],'h':f[1]},'stats':{'hp':{'value':25,'per':'area'},'mass':{'value':4,'per':'area'},**{k:{'value':v[0],'per':v[1]} for k,v in st.items()}},'facing':True}
    types.append(ent)
types_pack={'id':'core-types','version':'0.1','notes':'Starter types for every art asset. Footprints, stats and tags are a rough first pass at the smallest size class; larger classes scale by the size scale.','types':types,'structure':structure,'hangars':hangars,'hulls':hulls}
json.dump(types_pack,open(out+'/core-types.pack.json','w'),indent=1)
print(len(types),'types',len(structure),'structure',len(hangars),'hangars')
