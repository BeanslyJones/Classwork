#!/usr/bin/env python3
"""Writes the small-craft component pack: larger, awkwardly shaped engines, new manoeuvre modules, heat parts, heat-sensitive parts and the
interaction rules between them. Everything is placeholder data for playtests; edit the tables below and rerun.
Usage: python3 tools/build-small-craft-pack.py  (writes prototypes/shared/components/data/core-types3-small-craft.pack.json)"""
import json,os
OUT=os.path.join(os.path.dirname(__file__),'..','prototypes','shared','components','data','core-types3-small-craft.pack.json')
F,A,Lin='flat','area','linear'
def st(**k):
    d={}
    for n,v in k.items():
        val,per=(v if isinstance(v,tuple) else (v,F));d[n]={'value':val,'per':per}
    return d
def rect(w,h):return {'w':w,'h':h}
DESC={}
def T(id,name,cat,fp,tags,stats,desc,**extra):
    DESC[id]=desc
    return {'id':id,'name':name,'category':cat,'art':id,'tags':tags,'size':{'class':0},'footprint':fp,'stats':stats,'facing':True,**extra}
ENG=['engine','heat-source','power-consumer']
MAN=['engine','maneuver','heat-source','power-consumer']
types=[
 # ---- engines: bigger and awkward shapes, so placement is a puzzle ----
 T('heavy-drive','Heavy drive','Propulsion',rect(2,3),ENG,st(hp=(40,A),mass=(9,A),thrust=(26,A),power=(-5,A),heat=9),'A tall main engine. Twice the thrust of a drive engine, but six tiles and hot.'),
 T('twin-nozzle','Twin-nozzle drive','Propulsion',rect(3,2),ENG,st(hp=(35,A),mass=(7,A),thrust=(20,A),power=(-4,A),heat=7),'A wide engine with two nozzles. Needs a broad tail and spreads its heat.'),
 T('ring-drive','Ring drive','Propulsion',[[1,0],[0,1],[1,1],[2,1],[1,2]],ENG,st(hp=(45,A),mass=(10,A),thrust=(30,A),power=(-6,A),heat=10,efficiency=1.15),'A plus-shaped engine: the best thrust per tile, but it leaves four awkward corners.'),
 T('side-pod','Side-pod thruster','Propulsion',[[0,0],[0,1],[1,1]],ENG,st(hp=(30,A),mass=(4,A),thrust=(8,A),power=(-2,A),heat=3,lateral=0.5),'An L-shaped pod that hugs a wing root and gives sideways thrust.'),
 T('afterburner-stack','Afterburner stack','Propulsion',rect(1,3),ENG,st(hp=(30,A),mass=(5,A),thrust=(14,A),power=(-3,A),heat=12,boostSpeed=1.3,durationPerHeat=0.03),'A long thin burner for a short, hot push. Wants a heat sink beside it.'),
 # ---- manoeuvre modules ----
 T('bank-module','Bank module','Propulsion',rect(1,2),MAN,st(hp=(20,A),mass=(3,A),power=(-2,A),heat=3,boostSpeed=1.5,duration=1.2,energyCost=10,cooldown=4,turnOnly=1),'A boost that works only while turning: carries speed through a bank instead of a straight line.'),
 T('air-brake','Air brake','Propulsion',rect(2,1),MAN,st(hp=(20,A),mass=(3,A),power=(-1,A),heat=1,brake=2.5,duration=0.8,energyCost=6,cooldown=2,heatOnUse=-0.02),'Reverse thrust. Sheds speed fast to cut inside a pursuer, and vents a little heat as it works.'),
 T('loop-module','Loop module','Propulsion',rect(2,2),MAN,st(hp=(25,A),mass=(5,A),power=(-4,A),heat=12,flip=1,duration=1.4,energyCost=30,cooldown=10),'Flips the ship through half a loop to face the way it came from. Expensive and hot.'),
 T('strafe-jets','Strafe jets','Propulsion',rect(1,3),MAN,st(hp=(20,A),mass=(3,A),power=(-2,A),heat=2,lateral=1.4,duration=0.5,energyCost=8,cooldown=3),'Short sideways bursts to slip out of a line of fire without turning.'),
 T('flare-dispenser','Flare dispenser','Support',rect(1,1),['maneuver','power-consumer'],st(hp=(15,A),mass=(2,A),power=(-1,A),decoys=3,duration=2,energyCost=4,cooldown=8),'Throws decoys that guided missiles chase instead of the ship.'),
 # existing modules get real numbers
 {'id':'boost-module','$merge':True,'tags':MAN,'stats':st(boostSpeed=1.6,duration=2.0,energyCost=15,cooldown=6,turnLock=1,durationPerHeat=0.05)},
 {'id':'barrel-roll-module','$merge':True,'tags':MAN,'stats':st(rollDeflect=0.5,duration=0.6,energyCost=25,cooldown=8)},
 {'id':'dodge-module','$merge':True,'tags':MAN,'stats':st(dodgeDistance=60,duration=0.25,energyCost=10,cooldown=5)},
 # ---- heat: moving it, dumping it, burning it ----
 T('heat-pipe','Heat pipe','Thermal',rect(1,1),['thermal','conduit'],st(hp=(10,A),mass=(1,A),conduction=4),'Carries heat from one tile to the next along a line of pipes. Cheap, no power, no storage.'),
 T('heat-pump','Heat pump','Thermal',rect(2,1),['thermal','power-consumer'],st(hp=(20,A),mass=(3,A),power=(-4,A),pumpRate=8,heat=2),'Moves heat against the flow, from a hot part to a cold one or out to a radiator. Uses power.'),
 T('exterior-radiator','Exterior radiator','Thermal',rect(1,3),['cooling','exterior','thermal'],st(hp=(15,A),mass=(2,A),cooling=(16,A)),'A fin that sheds heat to space. Only the tiles touching the outer hull edge work.'),
 T('coolant-tank','Coolant tank','Thermal',rect(2,1),['thermal'],st(hp=(15,A),mass=(4,A),heatCapacity=40),'Absorbs a spike of heat and gives it back slowly. Good beside a hot-running part.'),
 T('vent-valve','Vent valve','Thermal',rect(1,1),['cooling','exterior','thermal','maneuver'],st(hp=(10,A),mass=(1,A),cooling=(8,A),ventRate=20,ventThrust=0.2,energyCost=0,cooldown=6),'Dumps stored heat to space on command for a puff of thrust. Must touch the hull edge.'),
 # ---- heat-sensitive and heat-hungry parts ----
 T('flight-computer','Flight computer','Sensors',rect(1,1),['cold-sensitive','power-consumer','computer'],st(hp=(15,A),mass=(1,A),power=(-1,A),control=1,heatLimit=60),'Sharpens the ship\'s manoeuvres. Overheats and shuts down parts if it gets too hot.'),
 T('cloning-station','Cloning station','Crew',rect(2,2),['cold-sensitive','power-consumer'],st(hp=(20,A),mass=(6,A),power=(-6,A),respawns=1,heatLimit=30),'Lets the pilot respawn on the ship. Very sensitive: keep it cold and away from engines. Not for small craft.',minSize=0.5),
 T('auto-rebooter','Auto-rebooter','Support',rect(1,1),['rebooter','power-consumer'],st(hp=(10,A),mass=(1,A),power=(-1,A),rebootDelay=5),'Restarts a heat-shut-down part beside it after a short delay, so you do not have to.'),
 T('droid-bay','Droid bay','Logistics',rect(2,1),['power-consumer','droid-dock'],st(hp=(20,A),mass=(3,A),power=(-2,A),droids=1,chargeRate=4),'Docks a repair droid and charges its battery between jobs.'),
 T('plasma-capacitor','Plasma capacitor','Power',rect(1,2),['hot-running','heat-source','capacitor-like'],st(hp=(15,A),mass=(3,A),heat=5,overcharge=1,overchargePerHeat=0.04),'Gets stronger the hotter the ship runs. Overcharges weapons beside it, then needs venting.'),
]
M=lambda stat,op,value,**k:{'stat':stat,'op':op,'value':value,**k}
rules=[
 {'id':'capacitor-extends-maneuver','name':'Capacitor extends a manoeuvre','when':{'source':{'id':['capacitor','plasma-capacitor']},'target':{'tag':'maneuver'}},'effect':M('duration','mul',0.10,rankScale=0.1)},
 {'id':'battery-cheapens-maneuver','name':'Battery makes a manoeuvre cheaper','when':{'source':{'id':'battery'},'target':{'tag':'maneuver'}},'effect':M('energyCost','mul',-0.08,rankScale=0.1)},
 {'id':'cooling-calms-maneuver','name':'Cooling beside a manoeuvre module','when':{'source':{'tag':'cooling'},'target':{'tag':'maneuver'}},'effect':M('heat','mul',-0.10)},
 {'id':'reactor-pushes-boost','name':'Reactor beside a boost raises its speed','when':{'source':{'id':'reactor'},'target':{'id':['boost-module','bank-module','afterburner-stack']}},'effect':M('boostSpeed','mul',0.06,rankScale=0.1)},
 {'id':'computer-quickens-maneuver','name':'Flight computer shortens cooldowns','when':{'source':{'id':'flight-computer'},'target':{'tag':'maneuver'}},'effect':M('cooldown','mul',-0.08,rankScale=0.1)},
 {'id':'hot-neighbour-cooks-cold-part','name':'A hot part beside a heat-sensitive one lowers its limit','when':{'source':{'tag':'heat-source'},'target':{'tag':'cold-sensitive'}},'effect':M('heatLimit','mul',-0.10)},
 {'id':'pipe-draws-heat','name':'Heat pipe draws heat from a neighbour','when':{'source':{'id':'heat-pipe'},'target':{'tag':'heat-source'}},'effect':M('heat','mul',-0.05,stack='once')},
 {'id':'pump-draws-heat','name':'Heat pump pulls heat from a neighbour','when':{'source':{'id':'heat-pump'},'target':{'tag':'heat-source'}},'effect':M('heat','mul',-0.12)},
 {'id':'tank-buffers-heat','name':'Coolant tank buffers a neighbour','when':{'source':{'id':'coolant-tank'},'target':{'tag':'heat-source'}},'effect':M('heat','mul',-0.06,stack='max')},
 {'id':'plasma-overcharges-weapon','name':'Plasma capacitor overcharges a weapon','when':{'source':{'id':'plasma-capacitor'},'target':{'tag':'weapon'}},'effect':M('fireRate','mul',0.20,rankScale=0.1)},
 {'id':'rebooter-restarts-neighbour','name':'Auto-rebooter beside a part that shuts down','when':{'source':{'id':'auto-rebooter'},'target':{'tag':['computer','cold-sensitive']}},'effect':M('autoReboot','add',1,stack='once')},
 {'id':'heat-sink-eases-afterburner','name':'Heat sink beside an afterburner','when':{'source':{'id':'heat-sink'},'target':{'id':'afterburner-stack'}},'effect':M('heat','mul',-0.15)},
]
pack={'id':'core-small-craft','version':'0.1','notes':'Small-craft test set: bigger, awkwardly shaped engines, manoeuvre modules with numbers (boost, bank, air brake, loop, strafe, flare, barrel roll, dodge), heat parts (pipe, pump, exterior radiator, tank, vent) and heat-sensitive parts. Module stats: duration and cooldown in seconds, energyCost per use, heatOnUse and durationPerHeat are fractions. The simulation does not run these abilities yet; the garage totals and neighbour rules do. File name sorts after core-types so its merges apply.','types':types,'interactions':rules,'descriptions':DESC}
json.dump(pack,open(OUT,'w'),indent=1);print(len(types),'types',len(rules),'rules')
