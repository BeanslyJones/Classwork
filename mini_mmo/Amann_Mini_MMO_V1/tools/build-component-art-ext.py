#!/usr/bin/env python3
"""Creates the extra component graphics (six hangars, repair bay, recharge bay, crystal converter, crystal separator) in the same
four-layer style as the V2 art pack: base (neutral metal), rarity-alpha (white mask that gets tinted), detail (fixed accents), icons (composite).
Usage: python3 tools/build-component-art-ext.py <v2-pack-dir> <out-dir>"""
import json,os,re,sys
v2,out=sys.argv[1],sys.argv[2]
for d in ('base','rarity-alpha','detail','icons'):os.makedirs(os.path.join(out,d),exist_ok=True)
DEFS=re.search(r'<defs>.*?</defs>',open(os.path.join(v2,'base/four-craft-hangar.svg')).read(),re.S).group(0)
def wrap(title,body,defs=True):return f'<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128" role="img" aria-label="{title}"><title>{title}</title>{DEFS if defs else ""}{body}</svg>'
M='fill="url(#metal)" stroke="#9fb4c6" stroke-width="1.4"';D='fill="url(#dark)" stroke="#0a141c" stroke-width="1"'
CYAN='#5fd6ff';AMBER='#edbb58'
def hangar(cells,door,miner,cs=24,ox=30,oy=24):
    acc=AMBER if miner else CYAN;base=mask=det=''
    maxx=max(c[0] for c in cells);maxy=max(c[1] for c in cells)
    cs=min(cs,int(76/ (maxx+1)),int(80/(maxy+1)));ox=34;oy=int(64-(maxy+1)*cs/2)
    for (x,y) in cells:
        X=ox+x*cs;Y=oy+y*cs
        base+=f'<rect x="{X}" y="{Y}" width="{cs-1.5}" height="{cs-1.5}" rx="3" {M}/><rect x="{X+4}" y="{Y+4}" width="{cs-9.5}" height="{cs-9.5}" rx="2" {D}/>'
        mask+=f'<rect x="{X+1}" y="{Y+1}" width="{cs-4}" height="{cs-4}" rx="3" fill="white" opacity="0.55"/>'
        det+=f'<path d="M{X+7} {Y+cs/2}h{cs-16}M{X+cs/2} {Y+7}v{cs-16}" stroke="{acc}" stroke-width="1.2" opacity="0.5" fill="none"/>'
    dh=min(104,door*cs*0.95);dy=64-dh/2
    det+=f'<rect x="{ox-15}" y="{dy}" width="9" height="{dh}" rx="2" fill="{acc}"/><rect x="{ox-20}" y="{dy-3}" width="3" height="{dh+6}" fill="#9fb4c6"/>'
    if miner:det+=f'<path d="M{ox+(maxx+1)*cs} {oy+6}h10l6 -7M{ox+(maxx+1)*cs} {oy+(maxy+1)*cs-8}h10l6 7" stroke="{AMBER}" stroke-width="3" stroke-linecap="round" fill="none"/>'
    return base,mask,det
def bolt(cx,cy,s,col):return f'<path d="M{cx+2*s} {cy-9*s}L{cx-6*s} {cy+2*s}H{cx-1*s}L{cx-3*s} {cy+10*s}L{cx+6*s} {cy-2*s}H{cx+1*s}Z" fill="{col}"/>'
def crystal(cx,cy,s,fill):return f'<path d="M{cx} {cy-14*s}L{cx+9*s} {cy-3*s}L{cx+5*s} {cy+12*s}H{cx-5*s}L{cx-9*s} {cy-3*s}Z" fill="{fill}" stroke="#d8c8ff" stroke-width="1"/>'
A={}
A['hangar-small']=('Small hangar',)+hangar([(0,0),(1,0)],1,False)
A['hangar-medium']=('Medium hangar',)+hangar([(0,0),(1,0),(2,0),(0,1),(1,1)],2,False)
A['hangar-large']=('Large hangar',)+hangar([(0,0),(1,0),(2,0),(3,0),(0,1),(1,1),(2,1),(3,1),(1,2),(2,2)],3,False)
A['hangar-miner-small']=('Small miner hangar',)+hangar([(0,0),(1,0),(2,0),(1,1)],1.5,True)
A['hangar-miner-medium']=('Medium miner hangar',)+hangar([(1,0),(0,1),(1,1),(2,1),(1,2)],3,True)
A['hangar-miner-large']=('Large miner hangar',)+hangar([(0,0),(0,1),(0,2),(1,2),(2,2),(3,2),(3,1),(3,0)],4.5,True)
# repair bay: bay with two arms and a wrench
rb=f'<rect x="18" y="26" width="92" height="76" rx="8" {M}/><rect x="30" y="38" width="68" height="52" rx="5" {D}/><path d="M22 40h14M22 88h14M92 40h14M92 88h14" stroke="#9fb4c6" stroke-width="5" stroke-linecap="round"/>'
rm='<rect x="20" y="28" width="88" height="72" rx="7" fill="white" opacity="0.5"/>'
rd=f'<path d="M50 78L74 54M70 50a9 9 0 1 1 12 12" stroke="{CYAN}" stroke-width="5" stroke-linecap="round" fill="none"/><circle cx="48" cy="80" r="5" fill="{CYAN}"/><path d="M36 30h56" stroke="{CYAN}" stroke-width="2" opacity=".6"/>'
A['repair-bay']=('Repair bay',rb,rm,rd)
cb=f'<rect x="18" y="30" width="92" height="68" rx="8" {M}/><rect x="30" y="42" width="68" height="44" rx="5" {D}/><path d="M24 64h-6M110 64h-6" stroke="#9fb4c6" stroke-width="5" stroke-linecap="round"/>'
cm='<rect x="20" y="32" width="88" height="64" rx="7" fill="white" opacity="0.5"/>'
cd=bolt(64,64,2.2,AMBER)+f'<path d="M36 36h56" stroke="{AMBER}" stroke-width="2" opacity=".6"/><circle cx="40" cy="90" r="3" fill="{AMBER}"/><circle cx="88" cy="90" r="3" fill="{AMBER}"/>'
A['recharge-bay']=('Recharge bay',cb,cm,cd)
cvb=f'<rect x="14" y="36" width="100" height="56" rx="8" {M}/><rect x="22" y="44" width="30" height="40" rx="4" {D}/><rect x="76" y="44" width="30" height="40" rx="4" {D}/><path d="M52 64h24" stroke="#9fb4c6" stroke-width="6"/>'
cvm='<rect x="16" y="38" width="96" height="52" rx="7" fill="white" opacity="0.5"/>'
cvd=crystal(37,62,0.9,'#8f7bd0')+bolt(91,64,1.5,AMBER)+f'<path d="M56 64h16l-5 -5M72 64l-5 5" stroke="{AMBER}" stroke-width="2.5" fill="none" stroke-linecap="round"/>'
A['crystal-converter']=('Crystal converter',cvb,cvm,cvd)
spb=f'<rect x="14" y="30" width="100" height="68" rx="8" {M}/><rect x="22" y="40" width="30" height="48" rx="4" {D}/><rect x="76" y="40" width="30" height="22" rx="4" {D}/><rect x="76" y="66" width="30" height="22" rx="4" {D}/><path d="M52 64h10l14 -14M62 64l14 14" stroke="#9fb4c6" stroke-width="5" stroke-linecap="round" fill="none"/>'
spm='<rect x="16" y="32" width="96" height="64" rx="7" fill="white" opacity="0.5"/>'
spd=crystal(37,64,1.0,'#8f7bd0')+crystal(91,51,0.55,'#a99be0')+crystal(91,77,0.55,'#7ad3a8')
A['crystal-separator']=('Crystal separator',spb,spm,spd)
# ---- small-craft parts (bigger engines, manoeuvre modules, heat parts) ----
def W(x,y,w,h,r=4,st=M):return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" {st}/>'
def MK(x,y,w,h,r=4):return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="white" opacity="0.55"/>'
def LN(d,col=CYAN,w=3):return f'<path d="{d}" stroke="{col}" stroke-width="{w}" stroke-linecap="round" fill="none"/>'
def arrow(x,y,dx,col=CYAN):return LN(f'M{x} {y}h{dx}m{-8 if dx>0 else 8} -7l{8 if dx>0 else -8} 7l{-8 if dx>0 else 8} 7',col,3)
G={}
G['heavy-drive']=('Heavy drive',W(40,10,48,108,8)+W(48,22,32,58,5,D)+f'<path d="M44 118h40l8-18H36z" {M}/>',MK(42,12,44,60),LN('M52 90v20M64 90v26M76 90v20')+f'<circle cx="64" cy="50" r="9" fill="{AMBER}"/>')
G['twin-nozzle']=('Twin-nozzle drive',W(22,30,98,68,8)+f'<circle cx="26" cy="50" r="16" {D}/><circle cx="26" cy="78" r="16" {D}/>',MK(40,34,76,58),f'<circle cx="26" cy="50" r="8" fill="{CYAN}"/><circle cx="26" cy="78" r="8" fill="{CYAN}"/>'+LN('M60 50h40M60 78h40',AMBER,2))
G['ring-drive']=('Ring drive',W(48,12,32,104,6)+W(12,48,104,32,6)+f'<circle cx="64" cy="64" r="22" {D}/>',MK(50,14,28,100)+MK(14,50,100,28),f'<circle cx="64" cy="64" r="12" fill="none" stroke="{AMBER}" stroke-width="4"/>'+LN('M64 18v14M64 96v14M18 64h14M96 64h14'))
G['side-pod']=('Side-pod thruster',f'<path d="M30 20h40v44h40v44H30z" {M}/><path d="M42 32h16v44h40v20H42z" {D}/>',f'<path d="M32 22h36v44h40v40H32z" fill="white" opacity="0.5"/>',LN('M112 78h10M112 94h10')+arrow(60,60,-24))
G['afterburner-stack']=('Afterburner stack',W(46,8,36,112,8)+W(54,18,20,52,4,D),MK(48,10,32,108,6),f'<path d="M54 84q10 26 20 0q-10 10 -20 0z" fill="{AMBER}"/>'+LN('M54 76h20',AMBER,2))
G['bank-module']=('Bank module',W(26,20,76,88,10)+W(36,30,56,68,6,D),MK(28,22,72,84,8),LN('M44 84q0-40 40-40',CYAN,5)+LN('M76 36l10 8-10 8',CYAN,4))
G['air-brake']=('Air brake',W(10,36,108,56,8)+W(22,46,84,36,5,D),MK(12,38,104,52,6),arrow(80,64,-34)+LN('M92 46v36M100 46v36',AMBER,3))
G['loop-module']=('Loop module',W(14,14,100,100,14)+f'<circle cx="64" cy="64" r="34" {D}/>',MK(16,16,96,96,12),f'<path d="M64 36a28 28 0 1 1 -26 18" stroke="{CYAN}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M34 48l4 14 12-8" stroke="{CYAN}" stroke-width="4" fill="none" stroke-linecap="round"/>')
G['strafe-jets']=('Strafe jets',W(40,8,48,112,8)+W(48,18,32,92,5,D),MK(42,10,44,108,6),arrow(64,36,-30)+arrow(64,92,30)+LN('M64 44v40',AMBER,3))
G['flare-dispenser']=('Flare dispenser',W(26,26,76,76,10)+W(38,38,52,52,6,D),MK(28,28,72,72,8),f'<circle cx="52" cy="52" r="6" fill="{AMBER}"/><circle cx="76" cy="52" r="6" fill="{AMBER}"/><circle cx="64" cy="76" r="6" fill="{AMBER}"/>'+LN('M64 40v-14M40 40l-10-8M88 40l10-8',AMBER,2))
G['heat-pipe']=('Heat pipe',W(8,50,112,28,12)+f'<circle cx="26" cy="64" r="14" {D}/><circle cx="102" cy="64" r="14" {D}/>',MK(10,52,108,24,10),LN('M30 64h68',CYAN,4)+f'<circle cx="26" cy="64" r="6" fill="{CYAN}"/><circle cx="102" cy="64" r="6" fill="{CYAN}"/>')
G['heat-pump']=('Heat pump',W(10,26,108,76,10)+f'<circle cx="64" cy="64" r="28" {D}/>',MK(12,28,104,72,8),f'<path d="M50 64a14 14 0 0 1 26 -6M78 64a14 14 0 0 1 -26 6" stroke="{CYAN}" stroke-width="4" fill="none" stroke-linecap="round"/>'+LN('M16 64h14M98 64h14',AMBER,4))
G['exterior-radiator']=('Exterior radiator',''.join(W(18+i*20,10,12,108,4) for i in range(5))+W(10,56,108,16,4,D),''.join(MK(19+i*20,12,10,104,3) for i in range(5)),LN('M24 20v88M44 20v88M64 20v88M84 20v88M104 20v88','#ff9d6a',2))
G['coolant-tank']=('Coolant tank',W(10,28,108,72,22)+W(22,40,84,48,14,D),MK(12,30,104,68,20),f'<path d="M30 66q12-12 24 0t24 0t20 0" stroke="{CYAN}" stroke-width="5" fill="none" stroke-linecap="round"/>')
G['vent-valve']=('Vent valve',W(30,30,68,68,10)+f'<circle cx="64" cy="64" r="22" {D}/>',MK(32,32,64,64,8),LN('M64 42v44M42 64h44',CYAN,5)+f'<path d="M98 50h16M98 64h20M98 78h16" stroke="{AMBER}" stroke-width="3" stroke-linecap="round"/>')
G['flight-computer']=('Flight computer',W(30,30,68,68,6)+W(44,44,40,40,4,D)+''.join(f'<path d="M{x} 20v10M{x} 98v10M20 {x}h10M98 {x}h10" stroke="#9fb4c6" stroke-width="4"/>' for x in (46,64,82)),MK(32,32,64,64,4),f'<circle cx="64" cy="64" r="8" fill="{CYAN}"/>'+LN('M52 52h24M52 76h24',CYAN,2))
G['cloning-station']=('Cloning station',W(14,14,100,100,16)+f'<rect x="38" y="24" width="52" height="80" rx="26" {D}/>',MK(16,16,96,96,14),f'<circle cx="64" cy="50" r="9" fill="{CYAN}"/><path d="M50 96q0-28 14-28t14 28z" fill="{CYAN}" opacity=".8"/>'+LN('M30 64h-10M98 64h10',AMBER,3))
G['plasma-capacitor']=('Plasma capacitor',W(40,8,48,112,22)+W(48,18,32,92,16,D),MK(42,10,44,108,20),bolt(64,64,3.2,AMBER)+LN('M52 28h24M52 100h24',CYAN,2))
G['auto-rebooter']=('Auto-rebooter',W(28,28,72,72,10)+W(40,40,48,48,6,D),MK(30,30,68,68,8),f'<path d="M64 46a18 18 0 1 1 -16 10" stroke="{CYAN}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M44 46l4 12 12-5" stroke="{CYAN}" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="64" cy="64" r="4" fill="{AMBER}"/>')
G['droid-bay']=('Droid bay',W(10,34,108,60,10)+W(22,44,40,40,6,D)+f'<circle cx="92" cy="64" r="16" {D}/>',MK(12,36,104,56,8),f'<circle cx="42" cy="64" r="12" fill="{CYAN}"/><path d="M34 56l-8-8M50 56l8-8M34 72l-8 8M50 72l8 8" stroke="{CYAN}" stroke-width="3" stroke-linecap="round"/>'+bolt(92,64,1.3,AMBER))
for k,(title,base,mask,det) in G.items():A[k]=(title,base,mask,det)
manifest=[]
for k,(title,base,mask,det) in A.items():
    open(f'{out}/base/{k}.svg','w').write(wrap(title,base))
    open(f'{out}/rarity-alpha/{k}.svg','w').write(wrap(title,mask,False))
    open(f'{out}/detail/{k}.svg','w').write(wrap(title,det))
    tint=mask.replace('fill="white"','fill="#aebbc9"')
    open(f'{out}/icons/{k}.svg','w').write(wrap(title,base+tint+det))
    cat='Logistics'
    manifest.append({'id':k,'name':title,'category':cat,'categoryColor':'#e2aa74','source':'created for the component framework','status':'new placeholder art','paths':{'base':f'base/{k}.svg','rarity-alpha':f'rarity-alpha/{k}.svg','detail':f'detail/{k}.svg','icons':f'icons/{k}.svg'},'logicalFootprint':None,'view':'orthographic-top-down','rotationStep':90})
cat_of={'crystal-converter':('Power','#f5bd57'),'crystal-separator':('Mining','#76d8a5'),'flare-dispenser':('Support','#8dafff'),'flight-computer':('Sensors','#b4a2ff'),'cloning-station':('Crew','#73daca'),'auto-rebooter':('Support','#8dafff'),'droid-bay':('Logistics','#e2aa74'),'plasma-capacitor':('Power','#f5bd57')}
for k in ('heavy-drive','twin-nozzle','ring-drive','side-pod','afterburner-stack','bank-module','air-brake','loop-module','strafe-jets'):cat_of[k]=('Propulsion','#56b9ff')
for k in ('heat-pipe','heat-pump','exterior-radiator','coolant-tank','vent-valve'):cat_of[k]=('Thermal','#65d6e4')
for m in manifest:
    if m['id'] in cat_of:m['category'],m['categoryColor']=cat_of[m['id']]
json.dump({'schemaVersion':2,'note':'Extension to the V2 art pack. Same layers, same 128 square view box.','components':manifest},open(os.path.join(out,'ext-manifest.json'),'w'),indent=1)
# the browser's art loader needs the list of ids that live in the ext folder; write it as a pack so it stays in step with the art
pk=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','prototypes','shared','components','data','core-art2-ext.pack.json')
json.dump({'id':'core-art-ext','version':'0.1','notes':'Ids whose art is in assets/components/ext (written by tools/build-component-art-ext.py). Replaces the earlier list, so it must name every ext id.','art':{'extIds':[m['id'] for m in manifest]}},open(pk,'w'),indent=1)
print(len(manifest),'assets written')
