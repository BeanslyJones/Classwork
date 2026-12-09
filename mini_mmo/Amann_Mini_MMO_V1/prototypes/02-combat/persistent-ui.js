(()=>{'use strict';
const {Mission,Hold,PARTS,wrap}=window.AAOrbital;
const MapDrop=window.AAMapDrop,MapView=window.AAMapDropView,BattleView=window.AABattleView;
const $=id=>document.getElementById(id),canvas=$('view'),ctx=canvas.getContext('2d');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),nice=n=>Number.isFinite(n)?n.toFixed(1):'—';
let state=null,m=new Mission(33),draft=[],busy=false,polling=false,lastUI='',lastPhase='',lastSteer=0,sampleAt=performance.now(),selectedShip=0,lastModuleUI='';
function warn(s){$('warning').textContent=s;}
async function api(path,body){
 const response=await fetch(path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
 const data=await response.json();if(!response.ok)throw Error(data.error||'Request failed');return data;
}
async function refresh(){if(polling||busy)return;polling=true;try{state=await api('/api/state');sampleAt=performance.now();update();$('online').textContent='SAVED PROFILE · CONNECTED';}catch(e){$('online').textContent='DISCONNECTED';warn(e.message);}finally{polling=false;}}
async function mutate(path,body){if(busy)return;busy=true;const request={operationId:crypto.randomUUID(),...body};
 try{state=await api(path,request);sampleAt=performance.now();warn('');update();}
 catch(e){warn(e.message+' — refresh state before retrying.');}
 finally{busy=false;}
}
function button(parent,text,fn){const b=document.createElement('button');b.textContent=text;b.onclick=fn;parent.append(b);return b;}
function action(name,args={}){if(!state?.mission)return;return mutate('/api/command',{missionId:state.mission.missionId,expectedRevision:state.mission.revision,action:name,args});}
function battleAction(name,args={}){if(!state?.mission||!state.battle)return;return mutate('/api/battle-command',{missionId:state.mission.missionId,action:name,args});}

function makeDraft(){
 const sim=new Mission(33);draft=[];
 for(const item of state.hold.items){const packed=sim.hold.firstFit(item.definition_id);if(!packed){warn('Owned loadout does not fit. Unload an item.');continue;}draft.push({itemId:item.id,expectedRevision:item.revision,x:packed.x,y:packed.y,rotation:packed.rotation});}
 return sim;
}
function update(){if(!state)return;
 m=state.mission?{snapshot:()=>state.mission.snapshot}:makeDraft();const s=m.snapshot();
 $('phase').textContent=state.mission?s.phase.toUpperCase():'STATION';
 $('viewport').classList.toggle('ready',!busy&&(!state.mission||state.mission.snapshot.phase==='orbit'));
 $('deployHint').textContent=state.mission?'Drop in progress or complete.':'CLICK THE PLANET MAP to drop immediately · loadout is saved atomically';
 $('wallet').textContent='Station balance: '+(state.wallet?.testCredits||0)+' TEST CREDITS (preview commodity market)';
 const key=JSON.stringify([state.station.items,state.hold.items,!!state.mission,state.modules?.market?.enabled]);
 if(key!==lastUI){lastUI=key;$('inventory').replaceChildren();
 for(const [label,container,to] of [['Station',state.station,state.hold.container.id],['Loaded',state.hold,state.station.container.id]]){
 const h=document.createElement('h4');h.textContent=label;$('inventory').append(h);
 for(const item of container.items){const line=document.createElement('div');line.className='tile';const text=document.createElement('span');text.textContent=`${item.definition_id} · ${item.quantity} · condition ${item.condition}% `;line.append(text);
 const b=button(line,label==='Station'?'Load':'Unload',()=>mutate('/api/transfer',{transfer:{itemId:item.id,fromContainerId:container.container.id,toContainerId:to,expectedRevision:item.revision}}));b.disabled=!!state.mission;
 if(label==='Station'&&state.modules?.market?.enabled&&['crystal','salvage'].includes(item.definition_id))button(line,'Sell commodity',()=>mutate('/api/sell',{itemId:item.id,expectedRevision:item.revision}));
 $('inventory').append(line);}
 }
 }
 $('holdGrid').replaceChildren();const hold=new Hold(s.hold.w,s.hold.h,s.hold.maxMass);hold.items=s.hold.items;const occupied=hold.occupied();
 for(let y=0;y<hold.h;y++)for(let x=0;x<hold.w;x++){const cell=document.createElement('div'),item=hold.items.find(i=>i.id===occupied.get(x+','+y));cell.style.cssText='aspect-ratio:1;border:1px solid #335369;border-radius:3px;text-align:center';cell.style.background=item?PARTS[item.type].color:'#0b1a27';cell.style.color='#071725';cell.textContent=item?item.type[0].toUpperCase():'';cell.title=item?PARTS[item.type].label:'Empty';$('holdGrid').append(cell);}
 const moduleKey=JSON.stringify(state.modules);
 if(moduleKey!==lastModuleUI){lastModuleUI=moduleKey;$('moduleControls').replaceChildren();
  for(const [id,mod] of Object.entries(state.modules||{})){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.checked=mod.enabled;input.disabled=!!mod.forcedDisabled;input.title=mod.description+(mod.forcedDisabled?' (disabled at launch)':'');input.onchange=()=>mutate('/api/modules',{flag:id,enabled:input.checked});label.append(input,document.createTextNode(mod.label));label.title=mod.description;$('moduleControls').append(label);}
 }
 $('mass').textContent=`${s.hold.mass} / ${s.hold.maxMass} mass`;
 $('status').textContent=state.mission?`Radiation: ${state.mission.weather.name} (${state.mission.weather.zone}) · pressure ${nice(state.mission.weather.pressure)}\nRadiation drain: ${nice(state.mission.weather.radiationDrain)} energy/s · mining cost: ${nice(state.mission.weather.harvestEnergy)}\nDescent energy: ${nice(s.descent?.fuel ?? s.surfaceEnergy)}\nDropship hull: ${nice(s.descent?.hull ?? s.dropshipHull)}\nRecovered crystals: ${s.mined}`:'Load your fighter and mining craft, then click the large map to drop. No orbital minigame.';
 $('log').textContent=s.log.slice(-7).join('\n');
 const b=state.battle;const salvage=state.mission?.salvage;
 $('battleStatus').textContent=b?`Battle tick ${b.tick} · Friendly ${b.alive.friendly} · Hostile ${b.alive.hostile}\nSelected ship ${selectedShip} · pilot owns blue vessels`:(state.mission?.modules?.combat===false?'Disabled for this sortie':(state.modules?.combat?.enabled===false?'PAUSED by operator':'Begins after landing'));
 $('salvageStatus').textContent=salvage?`Moving ${salvage.mode} · ${Math.round(salvage.energy)} energy · ${salvage.mined} recovered · ${state.mission.salvageAvailable} ready to pack\n${salvage.events?.[0]||''}`:(state.mission?.modules?.salvage===false?'Disabled for this sortie':(state.modules?.salvage?.enabled===false?'PAUSED by operator':'Begins after landing'));$('steering').hidden=s.phase!=='descent';
 const phase=state.mission?s.phase:'pack';const phaseKey=JSON.stringify([phase,state.modules?.rescue?.enabled,state.modules?.salvage?.enabled]);if(phaseKey!==lastPhase){lastPhase=phaseKey;$('actions').replaceChildren();
 // Orbital navigation is handled by the independently maintained controls module.
 if(phase==='surface'){if(state.modules?.rescue?.enabled&&state.mission.modules?.rescue!==false)button($('actions'),'Draft rescue request',()=>action('rescue'));button($('actions'),'Pack recovered crystal',()=>action('harvest'));button($('actions'),'Launch salvage drone',()=>action('salvage.drone'));button($('actions'),'Launch extraction',()=>action('evacuate'));button($('actions'),'Abandon to salvage',()=>mutate('/api/abandon',{missionId:state.mission.missionId}));}
 if(phase==='stranded'){if(state.modules?.rescue?.enabled&&state.mission.modules?.rescue!==false&&!s.rescue)button($('actions'),'Draft rescue request',()=>action('rescue'));button($('actions'),'Abandon to salvage',()=>mutate('/api/abandon',{missionId:state.mission.missionId}));}
 if(phase==='safe')button($('actions'),'Dock & credit recovered cargo',()=>mutate('/api/settle',{missionId:state.mission.missionId}));
 }
 $('battleControls').replaceChildren();if(state.battle&&['surface','evac'].includes(phase)){button($('battleControls'),'Dodge selected',()=>battleAction('dodge',{unit:selectedShip}));button($('battleControls'),'Refocus target',()=>battleAction('refocus',{unit:selectedShip}));}
 $('wrecks').replaceChildren();for(const wreck of state.wrecks){const b=button($('wrecks'),`Recover ${wreck.id.slice(0,8)}…`,()=>action('recover',{wreckId:wreck.id}));b.disabled=phase!=='surface'||state.modules?.wreckRecovery?.enabled===false||state.mission?.modules?.wreckRecovery===false;b.title='Integration recovery: first successful settlement claims the contents. Spatial targeting pending.';}
}

$('steer').oninput=()=>{lastSteer=Number($('steer').value);};

canvas.addEventListener('pointerdown',e=>{
 if(busy||polling||!state)return;
 const phase=state.mission?.snapshot.phase;
 if(phase==='surface'&&state.battle){const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;const pick=BattleView.pick(rect.width,rect.height,state.battle,x,y);
 if(pick!==null){selectedShip=pick;update();return;}const own=state.battle.units.find(u=>u.id===selectedShip&&u.team===0&&u.state==='alive');
 if(own)battleAction('order',{unit:own.id,angle:BattleView.orderAngle(rect.width,rect.height,own,x,y)});return;}
 if(phase && phase!=='orbit')return;
 const rect=canvas.getBoundingClientRect();let target;
 try{target=MapDrop.mapClickToTarget(e.clientX-rect.left,e.clientY-rect.top,rect.width,rect.height);}
 catch(err){warn(err.message);return;}
 if(!state.mission){
   if(draft.length!==state.hold.items.length){warn('Loadout cannot fit or is stale; check cargo first.');return;}
   mutate('/api/start-drop',{missionId:crypto.randomUUID(),placements:draft,target});
 }else action('map.drop',target);
});
let keys=new Set();
window.addEventListener('keydown',e=>{
 if(!['a','d','arrowleft','arrowright'].includes(e.key.toLowerCase())||!state?.mission||state.mission.snapshot.phase!=='descent')return;
 if(e.target?.tagName==='INPUT')return;
 keys.add(e.key.toLowerCase());e.preventDefault();
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>keys.clear());
function size(){const r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);if(canvas.width!==Math.round(r.width*d)||canvas.height!==Math.round(r.height*d)){canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d)}ctx.setTransform(d,0,0,d,0,0);return[r.width,r.height];}
let lastFrame=0;
function frame(now){
 if(now-lastFrame>33){
   const [w,h]=size();
   const s=m.snapshot(),elapsed=(now-sampleAt)/1000;
   const mods=Object.fromEntries(Object.entries(state?.modules||{}).map(([k,v])=>[k,v.enabled&&(state?.mission?.modules?.[k]!==false)]));
   const showBattle=!!(state?.battle&&mods.combatVisuals);
   MapView.draw(ctx,w,h,s,{elapsed: s.phase==='descent'?Math.max(0,elapsed):0,now,skipTerrain:mods.mapVisuals===false,battleEnabled:showBattle});
   if(showBattle&&s.phase==='surface')BattleView.draw(ctx,w,h,state.battle,selectedShip);
   lastFrame=now;
 }
 requestAnimationFrame(frame);
}
// Keyboard steering participates in the same server-validated command path as the slider.
setInterval(()=>{
 if(state?.mission?.snapshot.phase!=='descent'||busy||polling)return;
 const keysValue=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);
 const steer=keys.size?keysValue:lastSteer;
 // Avoid duplicate scheduler when both input methods are idle, except to reset to zero.
 if(steer!==lastSentSteer||steer!==0)action('steer',{value:steer});
 lastSentSteer=steer;
},300);
let lastSentSteer=0;
requestAnimationFrame(frame);refresh();setInterval(refresh,400);
})();
