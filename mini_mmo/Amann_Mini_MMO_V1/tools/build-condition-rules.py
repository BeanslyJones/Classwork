#!/usr/bin/env python3
"""Writes the condition-rules pack: what each kind of part does as its condition (a percentage) falls, what happens when it overheats, and
whether and how it can be repaired. Rules merge from general to specific: all parts, then category, then tag, then the part's own id.
Everything is a placeholder for playtests. Usage: python3 tools/build-condition-rules.py"""
import json,os
OUT=os.path.join(os.path.dirname(__file__),'..','prototypes','shared','components','data','core-types4-condition.pack.json')
R=lambda id,match,**k:{'id':id,'match':match,**k}
rules=[
 R('default',{},
   behaviour='degrade',          # performance follows condition; below disableBelow the part is offline
   disableBelow=25,              # percent condition below which the part stops working
   breakBelow=10,                # percent condition below which it is Broken: only a dock or workbench can restore it
   heat={'onOverheat':'offline-auto','restartBelowFraction':0.8},   # offline-auto: restarts by itself once cooled; offline-manual: needs a restart order; damage: loses condition instead
   repair={'field':True,'fieldMax':90,'material':'metal','costPerPercent':1,'dock':True}),   # field = a droid or crew can do it away from a dock
 R('structure',{'category':'Structure'},behaviour='none',disableBelow=0,breakBelow=0,repair={'material':'metal','costPerPercent':0.6}),
 R('weapons',{'category':'Weapons'},disableBelow=20,breakBelow=8),
 R('power',{'category':'Power'},disableBelow=30,breakBelow=12,heat={'onOverheat':'offline-auto','restartBelowFraction':0.6}),
 R('propulsion',{'category':'Propulsion'},disableBelow=15),
 R('sensors',{'category':'Sensors'},disableBelow=40,breakBelow=20,repair={'material':'metal','costPerPercent':1.5}),
 R('computers',{'tag':'computer'},disableBelow=35,breakBelow=15,heat={'onOverheat':'offline-auto','restartBelowFraction':0.7,'autoRebootable':True}),
 R('cold-sensitive',{'tag':'cold-sensitive'},breakBelow=20,heat={'onOverheat':'offline-auto','restartBelowFraction':0.7,'autoRebootable':True}),
 R('cloning',{'id':'cloning-station'},disableBelow=50,breakBelow=30,heat={'onOverheat':'offline-manual','restartBelowFraction':0.6,'autoRebootable':True}),
 R('radiation-core',{'id':'radiation-core'},breakBelow=25,repair={'field':False,'material':'crystal-matched','costPerPercent':4,'dock':True}),
 R('plasma',{'id':'plasma-capacitor'},heat={'onOverheat':'damage','restartBelowFraction':0.8}),
]
pack={'id':'core-condition','version':'0.1','notes':'Condition rules (placeholders). Condition is a percentage on every part. behaviour: degrade = performance follows condition, none = never switches off. heat.onOverheat: offline-auto restarts when cool, offline-manual needs a restart order, damage costs condition. repair.field: can a droid or crew repair it away from a dock; material crystal-matched means the same crystal type as the part. Name sorts after core-types.','conditionRules':rules}
json.dump(pack,open(OUT,'w'),indent=1);print(len(rules),'rules')
