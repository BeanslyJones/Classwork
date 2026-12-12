"use strict";
// Physical custody only. Economic effects are prepared by the conductor and
// committed by the separate cargo worker. All durations use simulation time.
const P=require('./protocol');
const {CLASSES}=require('../sim');
const {shipOf,teamOfSeat}=require('../ship-store'); // build 73: ships are looked up by id in the ship store, not by array position
const seatTeam=(sim,seat)=>teamOfSeat(seat,sim.teams||require('./scale').TEAMS); // build 73: team = seat mod roster.teams (2 = the old seat & 1)
// build 69: the sortie window lengths are the settings orbital.window.openMinutes / closedMinutes (live; x 60 here, read at use time)
const AMS=require('../../shared/setting-defaults.js');
const RULES=Object.freeze({version:1,ascentSeconds:12,get windowSeconds(){return AMS.get('orbital.window.openMinutes')*60;},get closedSeconds(){return AMS.get('orbital.window.closedMinutes')*60;},dockRadius:85,
 // Orbital garage prices in credits (flat for now; a price rule comes later). One service per ship at a time.
 garage:{recharge:5,repair:5,repairSeconds:12},
 // Docked-ship recharge. Energy is MOVED from the dropship battery (the carrier's own pool; it does not
 // regenerate in a drop) into the docked ship. The ship gains what was taken times efficiency; the rest is a
 // stated loss, so energy is never created. Orbit is faster and lossless; the surface is slower and lossy.
 service:{surface:{rate:12,efficiency:0.85},orbit:{rate:36,efficiency:1},
 // Defaults for a hull with no charging components. Components will set `chargeSlots` (how many ships can charge at once) and
 // `chargeRate` (a multiplier) on the carrier's sortie state; until components drive the simulation these defaults apply.
 slots:2,rateFactor:1}});
// What a carrier can do comes from the components in its layout (shared component framework). Charging: every recharge bay gives
// `chargeSlots` ships at a time at its own `chargeRate`, after adjacency pros and cons; no bay means no charging. No limits are set here:
// the layout, the catalogue packs and the world settings decide. Computed once at world start and saved in the checkpoint.
let framework=null;
function components(){return framework||(framework=require('../../shared/components'));}
function capabilities(layout,cat){
 const F=components(),catalogue=cat||(framework.catalogue||(framework.catalogue=F.loadCatalogue())),ev=F.Layout.evaluate(layout,catalogue);
 let slots=0,weighted=0,bays=0,chargeEff=0,repairRate=0,repairEff=0,repairBays=0;
 for(const o of Object.values(ev.items)){
  const n=Math.floor((o.stats.chargeSlots??0)+1e-9);
  if(n>0){bays++;slots+=n;weighted+=n*(o.stats.chargeRate??1);chargeEff+=n*(o.stats.efficiency??1);}
  if((o.stats.repairRate??0)>0){repairBays++;repairRate+=o.stats.repairRate;repairEff+=o.stats.efficiency??1;}
 }
 return {chargeSlots:slots,chargeRate:slots?weighted/slots:1,chargeEfficiency:slots?chargeEff/slots:1,bays,repairRate,repairEfficiency:repairBays?repairEff/repairBays:1,repairBays,issues:ev.issues};
}
function catalogueOf(){const F=components();return framework.catalogue||(framework.catalogue=F.loadCatalogue());}
// Every ship has a layout on its own hull (outline and grid from the hull data, which the old garage's ships were imported into). The base
// layout is what the ship is built with: a world setting (settings.loadouts[id], or .default for dropships), else the data starter for
// dropships, else empty. Starter items that carry no position are placed automatically on the hull, in order.
function baseLayoutFor(sim,settings,s){
 const F=components(),cat=catalogueOf(),own=settings?.loadouts?.[s.id]??(s.role==='dropship'?settings?.loadouts?.default:undefined);
 const hull=cat.hull(own?.hull)||cat.hullForClass(s.cls);
 const starter=!own&&s.role==='dropship'?cat.loadout('dropship-starter'):null,source=own?'settings':starter?starter.id:'empty';
 const spec=own||starter||{items:[]};
 const grid=spec.grid?{w:spec.grid.w,h:spec.grid.h,front:spec.grid.front||'E',...(Number.isFinite(spec.grid.cell)?{cell:spec.grid.cell}:{})}:hull?{w:hull.grid.w,h:hull.grid.h,front:hull.grid.front||'E',...(Number.isFinite(hull.grid.cell)?{cell:hull.grid.cell}:{})}:{w:8,h:5,front:'E'};
 const size=spec.size??(hull?hull.size.class:0),placed=[],unplaced=[];
 const gridFull=hull&&!spec.grid?cat.hullGrid(hull.id):{...grid};
 for(const it of spec.items||[]){
  const item={...it,size:it.size??size};
  if(Number.isInteger(item.x)&&Number.isInteger(item.y)){placed.push({uid:item.uid,type:item.type,rank:item.rank||0,size:item.size,x:item.x,y:item.y,rotation:item.rotation||0});continue;}
  const at=F.Layout.findPlacement({grid:gridFull,items:placed},cat,item);
  if(at)placed.push({uid:item.uid,type:item.type,rank:item.rank||0,size:item.size,...at});else unplaced.push(item.uid);
 }
 return {hull:hull?.id||null,grid,size,items:placed,unplaced,source};
}
function applyCaps(st,caps){st.chargeSlots=caps.chargeSlots;st.chargeRate=caps.chargeRate;st.chargeEfficiency=caps.chargeEfficiency;st.repairRate=caps.repairRate;st.repairEfficiency=caps.repairEfficiency;st.bays=caps.bays;st.repairBays=caps.repairBays;}
// A ship's full layout = its base layout plus the parts the pilot installed in its hold (committed in the cargo store, so the cargo store is
// the single record of what is installed and where). The worker re-derives a carrier's capabilities whenever the installed set changes.
function installedParts(sim,shipId){
 const m=sim.mining,hold=m?.cargo?.assets.find(a=>a.assetId===`${m.roundId}:hold:${shipId}`);
 return (hold?.metadata?.components||[]).filter(p=>p.state==='installed'&&p.type&&Number.isInteger(p.x)&&Number.isInteger(p.y));
}
function layoutFor(sim,shipId,extra=[]){
 const base=sim.sortie.layouts?.[shipId];if(!base)return null;
 const cat=catalogueOf(),parts=[...installedParts(sim,shipId),...extra].map(p=>({uid:'part:'+p.serial,type:p.type,rank:p.rank||0,size:base.size??0,x:p.x,y:p.y,rotation:p.rotation||0,serial:p.serial}));
 const grid=base.hull&&cat.hull(base.hull)?{...cat.hullGrid(base.hull),w:base.grid.w,h:base.grid.h}:base.grid;
 return {grid,size:base.size??0,items:[...base.items,...parts]};
}
function refreshCapabilities(sim){
 for(const [id,st] of Object.entries(sim.sortie.carriers)){
  if(!sim.sortie.layouts?.[id]||!sim.shardOwns(Number(id)))continue;
  const key=JSON.stringify(installedParts(sim,Number(id)).map(p=>[p.serial,p.type,p.rank,p.x,p.y,p.rotation||0]));
  if(st.partsKey===key)continue;
  st.partsKey=key;applyCaps(st,capabilities(layoutFor(sim,Number(id))));
 }
}
function initialize(sim,settings){
 sim.sortie={version:1,carriers:{},orders:[],layouts:{},crewPolicy:{},crewGrants:{},holds:{},skills:{},opsDirty:{}}; // crew claims (build 53): see crewTake
 const rad=Number(settings?.radiationLevel)||0;if(rad)sim.sortie.radiation=rad; // ops: one number for the whole battle until zones exist (0 when absent)
 for(const s of sim.deployment.ships){
  const base=baseLayoutFor(sim,settings,s);sim.sortie.layouts[s.id]=base;
  if(s.role!=='dropship')continue;
  const st={phase:'surface',started:null,arrived:null,docked:[],bayOpen:false,sortieNo:0,partsKey:'[]'};
  applyCaps(st,capabilities(layoutFor(sim,s.id)));st.loadout={source:base.source,items:base.items.length,hull:base.hull};
  sim.sortie.carriers[s.id]=st;
 }
}
// What the owner sees of a ship's interior (sent privately; see private-view.js).
function layoutView(sim,id){const b=sim.sortie?.layouts?.[id];if(!b)return null;const S=sim.sortie,m=S.crew?.[id],held={};
 for(const uid in m||{}){const v=m[uid];held[uid]=typeof v==='object'&&v!==null?v.seat:String(v);}
 let stations;if(S.ops?.[id]?.st>0){const F=components().Layout,cat=catalogueOf();stations=[];for(const it of b.items){const t=F.stationOfType(cat,it.type);if(t)stations.push({uid:it.uid,role:t.role,damaged:(it.damage||0)>0});}}
 return {hull:b.hull,grid:b.grid,size:b.size,items:b.items,crew:{policy:S.crewPolicy?.[id]||'grant',held,...(stations?{stations}:{})}};} // stations listed only for ships whose stations count (medium and large) // crew (build 53): the access policy and who holds each station
// Skill levels per seat (build 53), for the snapshot: {seat:{role:level}}. Levels only, not raw xp.
function skillsView(sim){const out={};for(const [seat,roles] of Object.entries(sim.sortie?.skills||{})){const r=out[seat]={};for(const [role,xp] of Object.entries(roles))r[role]=skillLevel(xp);}return out;}
function windowOpen(sim){return sim.tick*sim.dt%(RULES.windowSeconds+RULES.closedSeconds)<RULES.windowSeconds;}
function releaseControl(sim,u){
 for(let ctl=0;ctl<sim.held.length;ctl++)if(sim.held[ctl]===u.id)sim.held[ctl]=-1;
 u.held=false;u.ml=null;
}
function command(sim,c){
 // Corridors, doors, hatches and lockers (owner 2026-12-07: "tie into the ship builder; tiles edge to edge; crew walk corridors").
 // Structure tiles are free and come from the catalogue, not the hold; they are kept in the ship's own layout (sim.sortie.layouts),
 // checked here against the real layout so they never overlap a part. Only while docked in orbit, like installing parts.
 if(sim.sortie&&(c.type==='placeTile'||c.type==='removeTile')){
  const u=shipOf(sim,c.unit),base=sim.sortie.layouts?.[c.unit];
  if(!u||u.owner!==c.ctl||!sim.shardOwns(u.id)||u.state!=='extracted'||!base)return true;
  if(c.type==='removeTile'){const cat0=catalogueOf(),i=base.items.findIndex(it=>it.uid===c.uid&&!!cat0.structureTile(it.type));if(i>=0)base.items.splice(i,1);return true;} // any corridor, door, hatch or locker, the starter's too (build 45); never a part
  const cat=catalogueOf(),F=components();
  if(typeof c.tile!=='string'||!cat.structureTile(c.tile)||![c.x,c.y].every(Number.isInteger)||c.x<0||c.y<0||![0,90,180,270].includes(c.rotation??0))return true;
  if(base.items.filter(it=>/^tile:/.test(it.uid)).length>=base.grid.w*base.grid.h)return true;
  const item={uid:'tile:'+((sim.sortie.tileSeq=(sim.sortie.tileSeq||0)+1)),type:c.tile,rank:0,size:base.size??0,x:c.x,y:c.y,rotation:c.rotation||0};
  const L=layoutFor(sim,u.id);L.items.push(item);
  if(F.Layout.occupancy(L,cat).issues.some(i=>i.level==='error'))return true;
  base.items.push(item);return true;
 }
  // Crew a station (build 46, claims build 53): who sits at a station reaches battle through sim.sortie.crew (plain data, checkpointed).
 // crewStation is the owner's own take or release, only while the ship is docked (aboard a carrier) or extracted. The other crew commands
 // (crewTake, crewLeave, crewPolicy, crewGrant, and the system command crewRelease) follow the access policy; see crewTake below.
 if(sim.sortie&&c.type==='crewStation'){
  const u=shipOf(sim,c.unit),base=sim.sortie.layouts?.[c.unit];
  if(!u||u.owner!==c.ctl||!sim.shardOwns(u.id)||!base||!['aboard','extracted'].includes(u.state)||typeof c.uid!=='string'||typeof c.on!=='boolean')return true;
  if(c.on)crewTake(sim,u,c);else crewFree(sim,u.id,c.uid);
  return true;
 }
 if(sim.sortie&&c.type==='crewRelease'){ // the seat left its station (own seat only, whatever the message says): on disconnect, or
  // sent with except:ship ahead of a crewTake, so a player who takes a station on another section's ship leaves the old one (one person, one station).
  // The section that runs that ship skips it: its crewTake swaps stations itself.
  if(!(Number.isInteger(c.except)&&sim.shardOwns(c.except)))crewDrop(sim,'pilot:'+c.ctl);return true;}
 if(sim.sortie&&['crewTake','crewLeave','crewPolicy','crewGrant'].includes(c.type)){
  const u=shipOf(sim,c.unit);
  if(c.type==='crewLeave'){if(Number.isInteger(c.ctl)&&String(sim.sortie.holds?.['pilot:'+c.ctl]).startsWith(c.unit+':'))crewDrop(sim,'pilot:'+c.ctl);return true;}
  if(!u||!sim.shardOwns(u.id)||!sim.sortie.layouts?.[u.id])return true;
  if(c.type==='crewTake'&&['alive','aboard','extracted'].includes(u.state)&&typeof c.uid==='string')crewTake(sim,u,c);
  else if(c.type==='crewPolicy'&&u.owner===c.ctl&&CREW_MODES.includes(c.mode)){(sim.sortie.crewPolicy||(sim.sortie.crewPolicy={}))[u.id]=c.mode;crewRecheck(sim,u);}
  else if(c.type==='crewGrant'&&u.owner===c.ctl&&typeof c.on==='boolean')crewGrant(sim,u,c);
  return true;
 }
 if(!sim.sortie||!['uninstallPart','garageService','launch','serviceSet','dockOwn','bayOpen','bayClose','redeploy','ascend','abortAscent','orbitUnload','orbitSell','orbitSellStation','listPart','unlistPart','buyPart','installPart'].includes(c.type))return false;
 const u=shipOf(sim,c.unit),m=sim.deployment.ships[c.unit];
 if(!u||u.owner!==c.ctl||!sim.shardOwns(u.id))return true;
 if(['listPart','unlistPart','buyPart','installPart','uninstallPart'].includes(c.type)){
   if(u.state!=='extracted'||!Number.isSafeInteger(c.serial)||c.serial<=0)return true;
   const order={type:c.type,serial:c.serial,unit:u.id,actorId:`pilot:${c.ctl}`};
   if(c.type==='listPart'&&c.price!==undefined){if(!Number.isSafeInteger(c.price)||c.price<1)return true;order.price=c.price;}
   if(c.type==='installPart'&&c.x===undefined&&c.y===undefined){/* custody-only install from storage (the earlier behaviour) */}
   else if(c.type==='installPart'){
     // Placement is checked here, in the owning worker, against the real layout and the real part: it must fit the hull and overlap nothing.
     const part=(sim.mining?.cargo?.assets||[]).flatMap(a=>(a.metadata.components||[]).map(p=>({...p,holder:a}))).find(p=>p.serial===c.serial);
     const base=sim.sortie.layouts?.[u.id];
     if(!part||!part.type||part.holder.actorId!==order.actorId||!['orbit','storage'].includes(part.state)||!base)return true;
     if(![c.x,c.y].every(Number.isInteger)||c.x<0||c.y<0||![0,90,180,270].includes(c.rotation??0))return true;
     const F=components(),cat=catalogueOf(),L=layoutFor(sim,u.id,[{serial:c.serial,type:part.type,rank:part.rank||0,x:c.x,y:c.y,rotation:c.rotation||0}]);
     if(F.Layout.occupancy(L,cat).issues.some(i=>i.level==='error'))return true;
     Object.assign(order,{x:c.x,y:c.y,rotation:c.rotation||0});
   }
   sim.sortie.orders.push(order);
   return true;
 }
 if(c.type==='garageService'){
  // Order only; the cargo store takes the credits and the owning worker applies the service from the committed marker.
  if(u.state!=='extracted'||!['recharge','repair','both'].includes(c.kind))return true;
  const family=c.all===true&&m.role==='dropship'?sim.deployment.ships.filter(s=>(s.id===u.id||s.parentId===u.id)&&sim.shardOwns(s.id)&&shipOf(sim,s.id).state==='extracted'):[m];
  for(const t of family){
   const need=garageNeed(sim,shipOf(sim,t.id),c.kind);
   if(need.price>0)sim.sortie.orders.push({type:'garageService',kind:need.kind,price:need.price,unit:t.id,actorId:`pilot:${c.ctl}`});
  }
  return true;
 }
 if(c.type==='launch'){
  // Relaunch a docked ship while the carrier is on the surface: move it from the docked list to the release queue.
  // The ordinary release step then puts it out of the rear opening, and its hold goes ABOARD -> SURFACE by the deploy effect.
  const state=sim.sortie.carriers[m.parentId],d=sim.deployment.carriers[m.parentId],carrier=shipOf(sim,m.parentId);
  if(!state||!d||carrier?.state!=='alive'||state.phase!=='surface'||u.state!=='aboard'||!state.docked.includes(u.id))return true;
  if(!state.bayOpen)return true; // cargo doors must be open to launch (the HUD tells the pilot)
  if(carrier.fit&&carrier.fit.hangar===0)return true; // ops: nobody runs a large ship's hangar
  state.docked=state.docked.filter(id=>id!==u.id);
  d.queue=[...d.queue,u.id].sort((a,b)=>a-b);
  d.nextReleaseTick=Math.min(d.nextReleaseTick,sim.tick+1);
  return true;
 }
 if(c.type==='serviceSet'){
  // Pilot chooses which docked or orbiting ships take energy from the dropship. Order only; no energy moves here.
  const state=sim.sortie.carriers[m.parentId];
  if(!state||m.role!=='rook'||typeof c.enabled!=='boolean')return true;
  if(state.bayOpen)return true; // charging needs the cargo doors closed
  state.service=state.service||{};
  if(c.enabled)state.service[u.id]=true;else delete state.service[u.id];
  return true;
 }
 if(c.type.startsWith('orbit')){if(u.state==='extracted')sim.sortie.orders.push({type:c.type,unit:u.id,actorId:`pilot:${c.ctl}`});return true;}
 if(c.type==='redeploy'){
  const state=sim.sortie.carriers[u.id],d=sim.deployment.carriers[u.id];
  if(!state||m.role!=='dropship'||u.state!=='extracted'||state.phase!=='orbit'||!windowOpen(sim)||!sim.mining?.cargo)return true;
  // Only surviving ships already in this pilot's orbit manifest; no respawns, repairs or fresh inventory.
  const manifest=sim.deployment.ships.filter(s=>s.id===u.id||s.parentId===u.id).filter(s=>shipOf(sim,s.id).state==='extracted');
  const holds=new Map(sim.mining.cargo.assets.map(a=>[a.metadata?.shipUid,a]));
  if(manifest.some(s=>holds.get(s.uid)?.status!=='ORBIT'||holds.get(s.uid)?.metadata?.components?.some(p=>p.state==='market')))return true;
  // Do not leave any unresolved listing or orbital action in the same APPLY batch.
  if(sim.sortie.orders.some(o=>manifest.some(s=>s.id===o.unit)))return true;
  const pilot=sim.deployment.ships.filter(s=>s.role==='dropship').findIndex(s=>s.id===u.id);
  const count=sim.deployment.ships.filter(s=>s.role==='dropship').length,angle=2*Math.PI*pilot/count;
  u.x=sim.T.spawnDist*Math.cos(angle);u.y=sim.T.spawnDist*Math.sin(angle);u.heading=u.goal=u.gunAngle=angle+Math.PI;u.state='alive';u.vx=u.vy=0;u.momentum=1;u.stallTimer=0;
  d.queue=manifest.filter(s=>s.id!==u.id).map(s=>s.id).sort((a,b)=>a-b);d.previous=null;d.nextReleaseTick=sim.tick+1;
  for(const id of d.queue){const child=shipOf(sim,id);child.state='aboard';child.x=u.x;child.y=u.y;child.vx=child.vy=0;}
  state.phase='surface';state.started=null;state.arrived=null;state.docked=[];state.bayOpen=false;state.sortieNo=(state.sortieNo||0)+1;
  return true;
 }
 if(c.type==='dockOwn'){
  const carrier=shipOf(sim,m.parentId),state=sim.sortie.carriers[m.parentId];
  if(m.role!=='rook'||u.state!=='alive'||carrier?.state!=='alive'||state?.phase!=='surface')return true;
  // Same pilot authorizes both ends. Other pilots require an accepted contract.
  if(Math.hypot(u.x-carrier.x,u.y-carrier.y)>RULES.dockRadius)return true;
  releaseControl(sim,u);u.state='aboard';u.vx=u.vy=0;state.docked.push(u.id);state.docked.sort((a,b)=>a-b);
 }else{
  const state=sim.sortie.carriers[u.id];if(!state||u.state!=='alive')return true;
  if(c.type==='bayOpen'&&state.phase==='surface')state.bayOpen=true;
  if(c.type==='bayClose')state.bayOpen=false;
  if(c.type==='ascend'&&state.phase==='surface'&&windowOpen(sim)){state.bayOpen=false;state.phase='ascending';state.started=sim.tick;}
  if(c.type==='abortAscent'&&['ascending','arriving'].includes(state.phase)){state.phase='surface';state.started=null;}
 }
 return true;
}
// What a ship needs and what it costs. Recharge: energy below full, or (for a dropship) battery below full. Repair: any weak point hit or knocked out.
function garageNeed(sim,u,kind){
 const cls=CLASSES[u.cls],wants=kind==='both'?['recharge','repair']:[kind];
 const needs={recharge:u.energy<cls.energyMax-1e-6||!!cls.battery&&u.battery<cls.battery.max*sim.T.batteryScale-1e-6,repair:u.weak.some(w=>w.out||w.hp<sim.T.weakHp-1e-6)};
 // The carrier's bays decide whether a service is offered at all and what it costs: price = base / efficiency (a better bay is cheaper).
 const cid=sim.deployment.ships[u.id]?.role==='dropship'?u.id:sim.deployment.ships[u.id]?.parentId,st=sim.sortie.carriers[cid],has=!!sim.sortie.layouts?.[cid];
 const offered={recharge:!has||(st.chargeSlots>0),repair:!has||(st.repairRate>0)};
 const eff={recharge:st?.chargeEfficiency??1,repair:st?.repairEfficiency??1};
 const due=wants.filter(k=>needs[k]&&offered[k]);
 return {kind:due.length===2?'both':due[0]||null,price:due.reduce((n,k)=>n+Math.max(1,Math.round(RULES.garage[k]/Math.max(eff[k],1e-6))),0)};
}
function service(sim){
 for(const [id,s] of Object.entries(sim.sortie.carriers)){
  const carrier=shipOf(sim,Number(id));
  if(!s.service||!sim.shardOwns(carrier.id)||!['surface','orbit'].includes(s.phase)||!['alive','extracted'].includes(carrier.state))continue;
  // Doors open: every charge stops and is NOT restarted when the doors close again; the pilot switches charging on again.
  if(s.bayOpen){s.service={};continue;}
  const mode=s.phase==='orbit'?RULES.service.orbit:RULES.service.surface,want=s.phase==='orbit'?'extracted':'aboard';
  const slots=Number.isInteger(s.chargeSlots)?s.chargeSlots:RULES.service.slots,factor=Number.isFinite(s.chargeRate)?s.chargeRate:RULES.service.rateFactor;
  let used=0;
  for(const uid of Object.keys(s.service).map(Number).sort((a,b)=>a-b)){
   if(carrier.battery<=0||used>=slots)break;
   const m=sim.deployment.ships[uid],u=shipOf(sim,uid);
   if(!m||m.parentId!==carrier.id||u.state!==want)continue;
   const max=CLASSES[u.cls].energyMax,need=max-u.energy;if(need<=0)continue;
   used++;
   const take=Math.min(mode.rate*factor*sim.dt,carrier.battery,need/mode.efficiency);
   carrier.battery-=take;u.energy=Math.min(max,u.energy+take*mode.efficiency);
   s.serviceLoss=(s.serviceLoss||0)+take*(1-mode.efficiency);
  }
 }
}
// FIT (owner 2026-12-07, build 41): the ship builder now reaches battle. A ship's layout gives two multipliers, from the neighbour pros
// and cons of its parts: speed = engine thrust after neighbour effects / thrust before them, fire = weapon fire rate after / before.
// A ship with no engines or no weapons in its layout stays at 1. Kept between 0.5 and 1.6. Worked out only when the installed parts
// change (the same key as the capabilities), stored in sim.sortie.fit (checkpointed), and copied onto the unit each step: in the
// battle tick it is one multiplication per moving ship and per firing gun.
function fitOf(layout,cat){return components().Layout.fit(layout,cat||catalogueOf());}
// Cheap in the tick: each step checks only the ships whose turn it is (1 in FIT_SPREAD, by ship id and tick, so the same on every
// machine), finds each hold through one index instead of a search, and recomputes only when that ship's parts changed. A ship
// with no fit yet gets it at once. Pass all=true to check every ship (tests, restore).
const FIT_SPREAD=16,OPS_BUDGET=4;
// OPS (build 46, docs/STATIONS_IN_BATTLE_DESIGN_2026-12-07.md): who runs each station folds into the same fit (Layout.operations, Layout.battleFit).
// Tier = the hull size against the data thresholds (defaults.tiers: medium from 0.5, large from 1.4): 0 small, 1 medium, 2 large. Small ships and ships with no station keep the plain fit, exactly as before.
// A ship with stations gets sim.sortie.ops[id] and a key (layout, crew, radiation, damage level) in sim.sortie.opsKeys[id]; the unmodified fit is kept in
// sim.sortie.fitBase[id]. Automation (a graph walk) runs for at most OPS_BUDGET ships per tick, in id order; the rest wait for their next turn.
function tierOf(size){const n=Number(size)||0,t=catalogueOf().defaults?.tiers||{};return n<(t.medium??0.5)?0:n<(t.large??1.4)?1:2;} // thresholds are data (core-scales defaults.tiers), not rounding
function damageLevel(u){const max=CLASSES[u.cls]?.energyMax;return max>0&&Number.isFinite(u.energy)?Math.max(0,Math.min(4,Math.floor((1-u.energy/max)*4+1e-9))):0;}
const crewQ=v=>typeof v==='object'&&v!==null?(Number(v.q)||0):(v?1:0); // a crew value is {seat,q} (build 53), or any truthy value for q 1
function crewKey(c){let k='';if(c)for(const uid in c){const v=c[uid];k+=uid+'='+(typeof v==='object'&&v!==null?v.seat+'@'+v.q:v)+';';}return k;}
function refreshFit(sim,all){
 const S=sim.sortie,fit=S.fit||(S.fit={}),keys=S.fitKeys||(S.fitKeys={}),t=Number.isInteger(sim.tick)&&!all?sim.tick:null;
 let holds=null,budget=OPS_BUDGET;
 for(const id of Object.keys(S.layouts||{})){
  const u=shipOf(sim,Number(id));if(!u||!sim.shardOwns(u.id))continue;
  const dirty=!!S.opsDirty?.[id]; // a crew change: recompute on the next run, not on the ship's own turn (still within the automation budget)
  if(t!==null&&u.fit&&!dirty&&(t+Number(id))%FIT_SPREAD!==0)continue;
  if(!holds){holds=new Map();const m=sim.mining;for(const a of m?.cargo?.assets||[])holds.set(a.assetId,a);}
  const m=sim.mining,hold=m?holds.get(`${m.roundId}:hold:${id}`):null;
  let key=String((S.layouts[id].items||[]).length);
  for(const p of hold?.metadata?.components||[])if(p.state==='installed')key+='|'+p.serial+','+p.type+','+p.rank+','+p.x+','+p.y+','+(p.rotation||0);
  const o=S.ops?.[id];let base=null,L=null,okey=null;
  if(keys[id]!==key||!fit[id]){
   keys[id]=key;L=layoutFor(sim,Number(id));base=L?fitOf(L):{speed:1,fire:1,armor:1};
   const F=components().Layout,cat=catalogueOf(),tier=tierOf(S.layouts[id].size),st=L&&tier?L.items.filter(i=>F.stationOfType(cat,i.type)).length:0;
   if(!st){fit[id]=base;if(S.ops)delete S.ops[id];if(S.opsKeys)delete S.opsKeys[id];if(S.fitBase)delete S.fitBase[id];if(dirty)delete S.opsDirty[id];u.fit=fit[id];continue;}
   (S.ops||(S.ops={}))[id]={tier,st,roles:{}};(S.opsKeys||(S.opsKeys={}))[id]='';
   (S.fitBase||(S.fitBase={}))[id]=base;fit[id]=base; // until the first operations run: the plain fit
  }else if(o&&o.st>0){
   okey=crewKey(S.crew?.[id])+'|'+(S.radiation||0)+'|'+damageLevel(u);
   if(S.opsKeys[id]===okey){if(dirty)delete S.opsDirty[id];u.fit=fit[id];continue;}
  }else{if(dirty)delete S.opsDirty[id];u.fit=fit[id];continue;}
  // an operations run is due for this ship
  const ops=S.ops[id],crew=S.crew?.[id]||{};L=L||layoutFor(sim,Number(id));
  const stations=L.items.filter(i=>components().Layout.stationOfType(catalogueOf(),i.type)),needAuto=stations.some(i=>!(crewQ(crew[i.uid])>=1));
  if(needAuto&&!all&&budget<=0){u.fit=fit[id];continue;} // over budget: keep what it has, try again on its next turn
  if(needAuto)budget--;
  okey=okey??crewKey(S.crew?.[id])+'|'+(S.radiation||0)+'|'+damageLevel(u);
  const F=components().Layout,cat=catalogueOf(),res=F.operations(L,cat,{tier:ops.tier,crew,extra:{ship:{radiation:S.radiation||0,damage:damageLevel(u)}}});
  S.ops[id]=res;S.opsKeys[id]=okey;if(dirty)delete S.opsDirty[id];
  const b0=S.fitBase[id]||fit[id],f=F.battleFit(b0,res,cat,sim.T);
  fit[id]=f;if(f===b0)delete S.fitBase[id];else S.fitBase[id]=b0;
  u.fit=fit[id];
 }
}
// ---- crew claims, access policy and skills (build 53) ----
// sim.sortie.crew[ship][station]={seat,q}: who runs a station and how well (their skill's quality). holds[seat]='ship:station': one hold per seat.
// crewPolicy[ship]='grant'|'team'|'invite' (default grant), crewGrants[ship][seat]=true (invited, any free station) or [station...] (granted).
// skills[seat][role]=xp in ticks: +16 per held station every 16 ticks (crewStep), level and quality from the data (defaults.skills). Per battle only.
// Any change sets opsDirty[ship], so the next refreshFit recomputes it. Seat identity is 'pilot:'+ctl until the identity refactor.
const CREW_MODES=['grant','team','invite'],SEAT_RE=/^pilot:\d+$/,XP_EVERY=16;
function skillData(){const d=catalogueOf().defaults?.skills||{};return {start:d.start??1,xp:d.xpPerLevel||[0,600,1800,4200,9000],q:d.quality||[0,0.7,0.8,0.9,0.95,1]};}
function skillLevel(xp){const k=skillData();let n=0;for(const t of k.xp)if(xp>=t)n++;return Math.min(Math.max(k.start,n),k.q.length-1);}
function skillQuality(level){const q=skillData().q;return q[Math.min(level,q.length-1)]??0;}
function crewSkill(S,seat,role){return skillLevel(S.skills?.[seat]?.[role]||0);}
function stationItem(sim,id,uid){const F=components().Layout,cat=catalogueOf(),L=layoutFor(sim,Number(id));const it=L&&L.items.find(i=>i.uid===uid);return it&&F.stationOfType(cat,it.type)?{it,role:F.stationOfType(cat,it.type).role}:null;}
// A station is destroyed when its damage reaches its hp (the same hp the layout hit model uses). Crew health (enemy fire, boarders) comes with boarding.
function stationDestroyed(it){const r=catalogueOf().resolve(it.type,{rank:it.rank||0}),hp=it.overrides?.hp??r?.stats?.hp??10;return (it.damage||0)>=hp;}
function crewDirty(S,id){(S.opsDirty||(S.opsDirty={}))[id]=1;}
// Free one station (and its holder's hold). Used by leave, release, policy changes, ship death and the owner's own switch-off.
function crewFree(sim,id,uid){
 const S=sim.sortie,m=S.crew?.[id],v=m?.[uid];if(v===undefined)return;
 const seat=typeof v==='object'?v.seat:v;delete m[uid];if(S.holds&&S.holds[seat]===id+':'+uid)delete S.holds[seat];
 if(!Object.keys(m).length)delete S.crew[id];crewDirty(S,id);
}
function crewDrop(sim,seat){
 const S=sim.sortie,h=S.holds?.[seat];if(!h)return;
 const i=h.indexOf(':');delete S.holds[seat];crewFree(sim,Number(h.slice(0,i)),h.slice(i+1));
}
function crewMayTake(S,u,seat,ctl,team,uid){
 if(u.owner===ctl)return true;
 if(team!==u.team)return false;
 const mode=S.crewPolicy?.[u.id]||'grant',g=S.crewGrants?.[u.id]?.[seat];
 if(mode==='team')return true;
 if(mode==='invite')return g===true;
 return g===true||(Array.isArray(g)&&g.includes(uid));
}
function crewTake(sim,u,c){
 const S=sim.sortie,seat='pilot:'+c.ctl,id=u.id;
 if(!Number.isInteger(c.ctl))return;
 const st=stationItem(sim,id,c.uid);if(!st||(st.it.damage||0)>0)return; // a real station, undamaged
 const team=Number.isInteger(c.team)?c.team:Number.isInteger(c.ctl)?seatTeam(sim,c.ctl):u.team,cur=S.crew?.[id]?.[c.uid];
 if(!crewMayTake(S,u,seat,c.ctl,team,c.uid))return;
 if(cur!==undefined&&!(typeof cur==='object'&&cur.seat===seat))return; // taken by someone else
 const level=crewSkill(S,seat,st.role);if(level<1)return;
 crewDrop(sim,seat); // one hold per seat: taking a new station releases the old one
 const m=(S.crew||(S.crew={}))[id]||(S.crew[id]={});m[c.uid]={seat,q:skillQuality(level)};(S.holds||(S.holds={}))[seat]=id+':'+c.uid;crewDirty(S,id);
}
function crewGrant(sim,u,c){
 const S=sim.sortie,seat=Number.isInteger(c.seat)?'pilot:'+c.seat:c.seat;
 if(typeof seat!=='string'||!SEAT_RE.test(seat)||(c.uid!==undefined&&(typeof c.uid!=='string'||!stationItem(sim,u.id,c.uid))))return;
 const G=(S.crewGrants||(S.crewGrants={}))[u.id]||(S.crewGrants[u.id]={}),cur=G[seat];
 if(c.uid===undefined){if(c.on)G[seat]=true;else delete G[seat];}
 else if(c.on){if(cur!==true){const l=Array.isArray(cur)?cur:[];if(!l.includes(c.uid))l.push(c.uid);G[seat]=l;}}
 else if(Array.isArray(cur)){const l=cur.filter(x=>x!==c.uid);if(l.length)G[seat]=l;else delete G[seat];}
 if(!Object.keys(G).length)delete S.crewGrants[u.id];
 crewRecheck(sim,u);
}
// After a policy or grant change, a seat that may no longer take its station loses it (the owner never does).
function crewRecheck(sim,u){
 const S=sim.sortie,m=S.crew?.[u.id];if(!m)return;
 for(const uid of Object.keys(m)){const v=m[uid],seat=typeof v==='object'?v.seat:v,n=Number(String(seat).slice(6));
  if(typeof v==='object'&&u.owner!==n&&!crewMayTake(S,u,seat,n,seatTeam(sim,n),uid))crewFree(sim,u.id,uid);}
}
// Each step: a ship that is gone frees its seats; every 16 ticks every held station earns its holder 16 xp (batched, deterministic).
function crewStep(sim){
 const S=sim.sortie;if(!S.crew&&!S.holds)return;
 for(const id of Object.keys(S.crew||{})){
  const u=shipOf(sim,Number(id));if(u&&!sim.shardOwns(u.id))continue;
  if(!u||!['alive','aboard','extracted'].includes(u.state))for(const uid of Object.keys(S.crew[id]))crewFree(sim,Number(id),uid);
 }
 if(!Number.isInteger(sim.tick)||sim.tick%XP_EVERY!==0||!S.holds)return;
 for(const seat of Object.keys(S.holds)){
  const h=S.holds[seat],i=h.indexOf(':'),id=Number(h.slice(0,i)),uid=h.slice(i+1),v=S.crew?.[id]?.[uid],st=v&&stationItem(sim,id,uid);if(!st)continue;
  if(stationDestroyed(st.it)){crewFree(sim,id,uid);continue;} // a damaged station keeps its crew (repairs can happen with them in it); a destroyed one does not
  const sk=(S.skills||(S.skills={}))[seat]||(S.skills[seat]={}),before=skillLevel(sk[st.role]||0);sk[st.role]=(sk[st.role]||0)+XP_EVERY;
  const level=skillLevel(sk[st.role]);if(level!==before){v.q=skillQuality(level);crewDirty(S,id);}
 }
}
function afterStep(sim){
 if(!sim.sortie)return;
 crewStep(sim);refreshCapabilities(sim);refreshFit(sim);
 service(sim);
 for(const [id,s]of Object.entries(sim.sortie.carriers)){
  const carrier=shipOf(sim,Number(id));if(!sim.shardOwns(carrier.id))continue;
  if(carrier.state!=='alive'){if(carrier.state!=='extracted')s.phase='lost';continue;}
  if(s.phase==='surface'&&s.bayOpen){
   const deployment=sim.deployment.carriers[id];
   const rearX=carrier.x-Math.cos(carrier.heading)*sim.T.unitRadius*2.2;
   const rearY=carrier.y-Math.sin(carrier.heading)*sim.T.unitRadius*2.2;
   const bayRadius=sim.T.unitRadius*1.8;
   for(const m of sim.deployment.ships){
    if(m.parentId!==carrier.id||m.owner!==carrier.owner||!sim.shardOwns(m.id))continue;
    const u=shipOf(sim,m.id);if(u.state!=='alive'||deployment.previous===u.id&&Math.hypot(u.x-carrier.x,u.y-carrier.y)<sim.T.unitRadius*3.2)continue;
    const dx=u.x-rearX,dy=u.y-rearY;
    // Rear bay approach, closing relative velocity; prevents immediate recapture of outgoing craft.
    const inward=(u.vx-carrier.vx)*Math.cos(carrier.heading)+(u.vy-carrier.vy)*Math.sin(carrier.heading);
    if(dx*dx+dy*dy<=bayRadius*bayRadius&&inward>0){releaseControl(sim,u);u.state='aboard';u.vx=u.vy=0;s.docked.push(u.id);s.docked.sort((a,b)=>a-b);}
   }
  }
  if(s.phase!=='ascending')continue;
  if(!windowOpen(sim)){s.phase='surface';s.started=null;continue;}
  if((sim.tick-s.started)*sim.dt+1e-9<RULES.ascentSeconds)continue;
  s.phase='arriving';
 }
}
// Next APPLY has consumed every preceding-tick remote hit before arrival.
function beforeStep(sim){
 if(!sim.sortie)return;
 for(const [id,s]of Object.entries(sim.sortie.carriers)){
  const carrier=shipOf(sim,Number(id));if(!sim.shardOwns(carrier.id)||s.phase!=='arriving')continue;
  if(carrier.state!=='alive'){s.phase='lost';continue;}
  if(!windowOpen(sim)){s.phase='surface';s.started=null;continue;}
  const deployment=sim.deployment.carriers[id];
  const manifest=[carrier.id,...deployment.queue,...s.docked];
  for(const uid of manifest){const u=shipOf(sim,uid);if(u.state==='alive'||u.state==='aboard'){releaseControl(sim,u);u.state='extracted';u.vx=u.vy=0;}}
  deployment.queue=[];s.phase='orbit';s.arrived=sim.tick;
 }
}
function shipView(sim,id){const s=sim.sortie?.carriers[id];return s?{phase:s.phase,started:s.started,arrived:s.arrived,docked:[...s.docked],bayOpen:!!s.bayOpen,sortieNo:s.sortieNo||0,service:Object.keys(s.service||{}).map(Number).sort((a,b)=>a-b),chargeSlots:Number.isInteger(s.chargeSlots)?s.chargeSlots:RULES.service.slots,chargeRate:Number.isFinite(s.chargeRate)?s.chargeRate:RULES.service.rateFactor,battery:Math.round(shipOf(sim,id).battery*100)/100}:null;}
function validate(sim){
 if(!sim.sortie)return;P.assert(sim.sortie.version===1,'INVALID_SORTIE');
 for(const [id,s]of Object.entries(sim.sortie.carriers)){
  if(!sim.shardOwns(Number(id)))continue;
  P.assert(['surface','ascending','arriving','orbit','lost'].includes(s.phase)&&Array.isArray(s.docked)&&new Set(s.docked).size===s.docked.length,'INVALID_SORTIE');
  for(const uid of s.docked)P.assert(sim.deployment.ships[uid]?.parentId===Number(id)&&['aboard','extracted','crystallizing','crystallized'].includes(shipOf(sim,uid).state),'INVALID_SORTIE');
  P.assert((shipOf(sim,Number(id)).state==='extracted')===(s.phase==='orbit'),'INVALID_SORTIE');
  for(const k of Object.keys(s.service||{}))P.assert(sim.deployment.ships[Number(k)]?.parentId===Number(id),'INVALID_SORTIE');
 }
 const S=sim.sortie,isId=id=>!!S.layouts?.[id],okSeat=k=>typeof k==='string'&&SEAT_RE.test(k);
 for(const id of Object.keys(S.crew||{})){
  if(!sim.shardOwns(Number(id)))continue;
  P.assert(isId(id)&&shipOf(sim,id)&&S.crew[id]&&typeof S.crew[id]==='object','INVALID_SORTIE');
  for(const [uid,v] of Object.entries(S.crew[id])){
   P.assert(!!stationItem(sim,id,uid),'INVALID_SORTIE');
   if(typeof v==='object'){P.assert(v!==null&&okSeat(v.seat)&&Number.isFinite(v.q)&&v.q>=0&&v.q<=1&&S.holds?.[v.seat]===id+':'+uid,'INVALID_SORTIE');}
  }
 }
 for(const [seat,h] of Object.entries(S.holds||{})){
  const i=String(h).indexOf(':'),id=h.slice(0,i),uid=h.slice(i+1);
  P.assert(okSeat(seat)&&i>0&&isId(id)&&(!sim.shardOwns(Number(id))||S.crew?.[id]?.[uid]?.seat===seat),'INVALID_SORTIE');
 }
 for(const [id,mode] of Object.entries(S.crewPolicy||{}))P.assert(isId(id)&&CREW_MODES.includes(mode),'INVALID_SORTIE');
 for(const [id,G] of Object.entries(S.crewGrants||{})){P.assert(isId(id),'INVALID_SORTIE');for(const [seat,g] of Object.entries(G))P.assert(okSeat(seat)&&(g===true||Array.isArray(g)&&g.length>0&&g.every(x=>typeof x==='string')),'INVALID_SORTIE');}
 for(const [seat,roles] of Object.entries(S.skills||{})){P.assert(okSeat(seat),'INVALID_SORTIE');for(const [role,xp] of Object.entries(roles))P.assert(typeof role==='string'&&Number.isSafeInteger(xp)&&xp>=0,'INVALID_SORTIE');}
 for(const id of Object.keys(S.opsDirty||{}))P.assert(isId(id),'INVALID_SORTIE');
}
module.exports={fitOf,tierOf,skillLevel,skillQuality,skillsView,refreshFit,layoutFor,layoutView,installedParts,capabilities,RULES,initialize,windowOpen,command,beforeStep,afterStep,shipView,validate,garageNeed};
