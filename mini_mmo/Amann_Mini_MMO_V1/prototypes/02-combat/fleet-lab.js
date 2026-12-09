/* AMANN ASSAULT — phone-friendly fleet lab with optional live weather. */
(()=>{
'use strict';
const B=window.AAFleetBlocks,S=window.AAFleetSalvage,V=window.AAFleetVector,E=window.AAFleetEquipment;
if(!B||!S||!V||!E)throw Error('Fleet Lab missing its shared modules');
const $=id=>document.getElementById(id), canvas=$('stage'),ctx=canvas.getContext('2d',{alpha:false});
let page='salvage',craft='cutter',assembly=B.makeAssembly(craft),selectedBlock='engine',run=new S.SalvageRun('cutter');
let paused=false,last=0,lastPaint=0,displayScale=1;const text=(id,t)=>$(id).textContent=t;
const presets={fighter:'Escort fighter · armed protection; salvaging requires a cutter, hauler or drone',cutter:'Cutter · circles the vein, shaves crystal fragments and scoops while flying.',hauler:'Hauler · slower, bulky, grabs large fragments using reinforced clamps.',dropship:'Dropship · big enough for four smaller craft; handles drop and orbital extraction.',carrier:'Fleet tender · support and repair platform.'};
let editNode='core',equipmentMessage='',live=null,livePending=0,liveQueue=Promise.resolve();
const liveButton=$('liveSalvage');
if(liveButton)liveButton.hidden=location.protocol==='file:';
const displayRun=()=>live?.snapshot||run.snapshot();
function selections(){return {zoneId:$('localZone').value||'A',scannerId:$('scannerChoice').value||'survey',
 cutterId:$('cutterChoice').value||'precision',engineId:$('engineChoice').value||'cruise',weaponId:$('weaponChoice').value||'kinetic'};}
function liveConfig(){return {...selections(),craft,mode:run.mode,blueprint:assembly};}
async function requestLive(action, details={}){
 const session=live;
 if(!session)return;
 livePending++;
 const result=liveQueue.then(async()=>{
  const response=await fetch('/fleet-lab-live',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({action,slot:session.slot,token:session.token,...details})});
  if(!response.headers.get('content-type')?.includes('application/json'))throw Error('Use the game gateway for live weather');
  const data=await response.json();
  if(!response.ok)throw Error(data.error);
  if(data.token){session.token=data.token;session.slot=data.slot;}
  if(data.snapshot)session.snapshot=data.snapshot;
  return data.result;
 });
 liveQueue=result.catch(()=>{});
 try{return await result;}
 catch(error){if(live===session)equipmentMessage=error.message;}
 finally{livePending--;}
}
if(liveButton)liveButton.onclick=async()=>{
 if(live){
  const closing=requestLive('close');live=null;
  configure();liveButton.textContent='Use live weather';liveButton.setAttribute('aria-pressed','false');
  await closing;return;
 }
 live={};liveButton.disabled=true;
 await requestLive('open',liveConfig());
 liveButton.disabled=false;
 if(!live?.token){live=null;return;}
 liveButton.textContent='Return to local lab';liveButton.setAttribute('aria-pressed','true');
 equipmentMessage='';
};
setInterval(()=>{
 if(live?.token&&!livePending)requestLive('state',{paused:paused||page!=='salvage'});
},250);
async function command(action){return live?.token?requestLive('command',{command:action}):run.command(action);}

function resetRun(mode){run=new S.SalvageRun(mode);configure();last=performance.now();}
function fill(id,table,format){for(const [key,value] of Object.entries(table)){const option=document.createElement('option');option.value=key;option.textContent=format?format(key,value):value.name;$(id).append(option);}}
function configure(){
 run.configureEquipment({...selections(),hasScanner:fitted('scanner'),hasCutter:fitted('cutter'),hasClamp:fitted('clamp'),hasTurret:fitted('turret'),hasDrone:fitted('drone')});
 if(live?.token)requestLive('configure',liveConfig());
}
function fitted(type){return assembly.nodes.some(node=>node.type===type);}
function environmentStatus(message=''){
 if(message)equipmentMessage=message;const run=displayRun(),eq=run.equipment;if(!eq)return;
 const weather=run.environment,localZone=weather?.zone||eq.zoneId;
 const liveWeather=weather?.source==='geo'||weather?.source==='compatibility';
 const range=liveWeather?E.scannerRange(eq.scannerId,localZone):E.SCANNERS[eq.scannerId].range;
 const weatherText=live?.token?`Live ship worker · ${E.ZONES[localZone].name} · ${liveWeather?'weather cache':'selected zone · live sample unavailable'}.
`:'';
 const r=E.weaponImpact(eq.weaponId,{launchZone:localZone,targetZone:$('targetZone').value,energy:1e5});
 const scanner=E.SCANNERS[eq.scannerId],cutter=E.CUTTERS[eq.cutterId];
 text('equipmentReadout',`${weatherText}${equipmentMessage?equipmentMessage+'\n':''}Sensor: ${Math.round(range)}m / ${scanner.resolution.toFixed(2)} resolution · ${Math.round(run.scannerBattery)} battery remaining. Cutter: ${cutter.hardnessLimit} hardness rating · ${(E.efficiency(cutter,localZone)*100).toFixed(0)}% efficiency. ${E.WEAPONS[eq.weaponId].name}: ${r.damage} test damage (${r.multiplier}×), crossing: ${r.transition||'none'}. ${run.scanResult?'Identified: '+run.scanResult:'Small inclusions unidentified.'}`);
 $('cutMeter').style.width= Math.min(100,(run.cutProgress/run.cutWork)*100).toFixed(1)+'%';
 $('scanBtn').disabled=!fitted('scanner')||run.phase!=='salvage';$('fireBtn').disabled=!fitted('turret')||run.phase!=='salvage';
}

function setCraft(key){equipmentMessage='';craft=key;assembly=B.makeAssembly(key);editNode='core';resetRun(key==='hauler'?'hauler':key==='cutter'?'cutter':'drone');text('craftInfo',presets[key]||key);
 document.querySelectorAll('[data-preset]').forEach(b=>b.classList.toggle('active',b.dataset.preset===key));
 text('hold',assembly.hangarSlots?`HANGAR: ${assembly.hangarSlots}/4 craft bays · assembly scale ${assembly.scale.toFixed(1)}× · no extra geometry layers.`:'Small craft can be placed in a capital ship hangar. Cargo space is tracked separately.');updateBuilder();environmentStatus();}
function setPage(name){page=name;['Salvage','Builder','Hangar'].forEach(n=>$('tab'+n).classList.toggle('active',name===n.toLowerCase()));$('salvageControls').classList.toggle('hidden',name!=='salvage');$('buildControls').classList.toggle('hidden',name!=='builder');text('sceneLabel',name==='salvage'?'MOVING SALVAGE ORBIT':name==='builder'?'ASSEMBLY / CONNECTION SOCKETS':'FRACTAL FOUR-CRAFT BAY');}
function shapeSVG(b){const w=b.size[0],h=b.size[1],col=b.color;let inner;
 if(['wedge','wing'].includes(b.draw))inner=`<polygon points="10,8 32,18 10,28" fill="${col}" stroke="#263748" stroke-width="2"/>`;
 else if(['circle','turret'].includes(b.draw))inner=`<circle cx="21" cy="19" r="12" fill="${col}" stroke="#263748" stroke-width="2"/>`;
 else if(b.draw==='clamp')inner=`<path d="M8 6H34L25 13V25L34 32H8Z" fill="${col}" stroke="#263748" stroke-width="2"/>`;
 else inner=`<rect x="6" y="8" width="30" height="22" rx="2" fill="${col}" stroke="#263748" stroke-width="2"/>`;
 return `<svg viewBox="0 0 42 38" aria-hidden="true">${inner}<circle cx="21" cy="19" r="2.4" fill="#eaf9ff"/></svg>`;
}
function buildCatalog(){const c=$('catalog');for(const [k,v] of Object.entries(B.BLOCKS)){let d=document.createElement('button');d.type='button';d.className='block';d.dataset.block=k;d.title=`${v.category}, ${v.mass}t, ${v.hp} integrity. ${v.ports.length} attachment sockets.`;d.innerHTML=shapeSVG(v)+`<span><strong>${v.name}</strong><small>${v.category} · ${v.mass}t</small></span>`;d.addEventListener('click',()=>{selectedBlock=k;updateBuilder()});c.appendChild(d);}text('blockCount',`(${Object.keys(B.BLOCKS).length})`);}
function openSockets(){const a=[];for(const n of assembly.nodes){const b=B.BLOCKS[n.type];for(const s of b.ports){if(assembly.nodes.some(x=>x.parent===n.id&&x.port===s.id))continue;a.push({id:n.id,port:s.id,cap:s.capacity,allow:s.types,compatible:B.compatible(n.type,s.id,selectedBlock)})}}return a;}
function updateBuilder(){document.querySelectorAll('[data-block]').forEach(e=>e.classList.toggle('active',e.dataset.block===selectedBlock));const sel=$('socket'),old=sel.value;sel.replaceChildren();let sockets=openSockets();for(const s of sockets){const o=document.createElement('option');o.value=s.id+'|'+s.port;o.textContent=`${s.compatible?'✓':'×'} ${s.id}/${s.port} (${s.cap}t)`;o.disabled=!s.compatible;sel.append(o);}if(sockets.some(s=>(s.id+'|'+s.port)===old&&s.compatible))sel.value=old;else sel.selectedIndex=[...sel.options].findIndex(o=>!o.disabled);
 let b=B.BLOCKS[selectedBlock],ports=b.ports.length?b.ports.map(s=>s.id+': '+s.capacity+'t').join(', '):'None';text('connection',`${b.name} · ${b.mass}t / ${b.hp} hp\nCategory: ${b.category} · ports: ${ports}\nAllowed: socket type + weight + subtree limit. Geometry level 0, 1, or 2 only.`);
 configure();const st=B.validate(assembly);text('parts',`${assembly.name} · ${st.parts} reusable blocks · ${st.mass}t structural mass · depth ${st.maxDepth} · maximum drawn level ${st.maxStack} · ${st.hangarSlots} craft slots\n${assembly.nodes.map(n=>`${n.id}: ${n.type}${n.parent?' ← '+n.parent+'/'+n.port:''} [z${n.z}]`).join('\n')}`);text('buildStatus',st.ok?'✓ STRUCTURE VALID':st.issues.join('; '));
}
function attach(){const choice=$('socket').value;if(!choice){text('buildStatus','No compatible free socket. Try another block or craft.');return;}const [parent,port]=choice.split('|');const src=assembly.nodes.find(n=>n.id===parent);const socket=B.BLOCKS[src.type].ports.find(p=>p.id===port);let z=Math.min(2,src.z+1);try{B.attach(assembly,selectedBlock,parent,port,{x:src.x+socket.x*1.8,y:src.y+socket.y*1.8,z});text('buildStatus','✓ Block attached. Socket is now occupied.');}catch(e){text('buildStatus','× '+e.message);}updateBuilder();}
function detach(){const n=[...assembly.nodes].reverse().find(n=>n.parent!=null);if(!n){text('buildStatus','Only the core remains.');return;}const parts=B.detach(assembly,n.id);updateBuilder();text('buildStatus',`Detached ${parts.length} connected part${parts.length>1?'s':''}. Child connections were removed with it.`);}
function exportShip(){const json=JSON.stringify({schema:'amann-modular-v1',ship:assembly},null,2);const blob=new Blob([json],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='amann-'+craft+'-blueprint.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);text('buildStatus','Design exported as JSON.');}
function resize(){const rect=canvas.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);const w=Math.max(300,Math.round(rect.width*dpr)),h=Math.max(240,Math.round(rect.height*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}ctx.setTransform(dpr,0,0,dpr,0,0);displayScale=dpr;return{w:rect.width,h:rect.height};}
function stars(w,h,t){ctx.fillStyle='#081726';ctx.fillRect(0,0,w,h);ctx.strokeStyle='rgba(68,128,157,.12)';ctx.lineWidth=1;for(let x=0;x<w;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke()}for(let y=0;y<h;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}for(let i=0;i<54;i++){const a=(i*123.453)%w,b=(i*349.821)%h;ctx.globalAlpha=.18+.28*(.5+.5*Math.sin(t*.0004+i));ctx.fillStyle='#b4deed';ctx.fillRect(a,b,1.3,1.3);}ctx.globalAlpha=1;}
function crystal(x,y,r,t){ctx.save();ctx.translate(x,y);const pulse=.91+.09*Math.sin(t*.001);ctx.scale(pulse,pulse);for(let k=0;k<9;k++){let ang=k*Math.PI*2/9;let dx=Math.cos(ang)*r*.5,dy=Math.sin(ang)*r*.5;ctx.fillStyle=k%2?'#3babc7':'#67b3d7';ctx.strokeStyle='#14374e';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(dx-r*.2,dy);ctx.lineTo(dx,dy-r*.44);ctx.lineTo(dx+r*.29,dy-r*.03);ctx.lineTo(dx+r*.12,dy+r*.34);ctx.closePath();ctx.fill();ctx.stroke();}ctx.restore();}
function strokeCircle(x,y,r,dashed,color){ctx.save();ctx.strokeStyle=color;ctx.lineWidth=1.1;ctx.setLineDash(dashed?[6,8]:[]);ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();ctx.restore();}
function drawSalvage(w,h,now){const run=displayRun();const cx=w*.5,cy=h*.55,field=Math.min(w,h)*.235,s=field/92;const radius=run.radius*s;strokeCircle(cx,cy,radius,true,'rgba(125,212,230,.55)');strokeCircle(cx,cy,field*1.12,false,'rgba(240,165,97,.3)');crystal(cx,cy,field*.68,now);ctx.fillStyle='#f5bd6b';ctx.font='11px system-ui';ctx.fillText('CRYSTAL VEIN · NO TOUCH ZONE',Math.max(5,cx-110),cy-field*.85);
 const shipX=cx+run.x*s,shipY=cy+run.y*s;const angle=run.theta+Math.PI/2;let size=craft==='dropship'?.72:craft==='hauler'?.56:.6;
 V.drawShip(ctx,assembly,shipX,shipY,angle,size,now);
 ctx.strokeStyle='#7fe5f7';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(shipX,shipY);ctx.lineTo(shipX-Math.cos(run.theta)*20,shipY-Math.sin(run.theta)*20);ctx.stroke();
 if(run.droneActive){const p=run.theta+.75;ctx.fillStyle='#efc075';ctx.beginPath();ctx.arc(cx+Math.cos(p)*(radius-23),cy+Math.sin(p)*(radius-23),5,0,2*Math.PI);ctx.fill();}
 if(run.cargo>0){ctx.fillStyle='#f1bd71';ctx.font='11px system-ui';ctx.fillText(`CARGO ${run.cargo}t`,shipX+15,shipY-18);}
 // The dropship loiters on the larger extraction ring, outside the harvest radius.
 const ship=B.makeAssembly('dropship');const dx=cx+Math.cos(now*.00017-.3)*Math.min(w,h)*.44,dy=cy+Math.sin(now*.00017-.3)*Math.min(w,h)*.34;
 V.drawShip(ctx,ship,dx,dy,now*.00017+1.1,.28,now);
 ctx.strokeStyle='rgba(245,185,102,.6)';ctx.setLineDash([4,5]);ctx.beginPath();ctx.moveTo(shipX,shipY);ctx.lineTo(dx,dy);ctx.stroke();ctx.setLineDash([]);
 ctx.fillStyle='#9dbac8';ctx.font='10px system-ui';ctx.fillText('CONTINUOUS FLIGHT · HOVER ONLY',8,h-13);
 if(run.phase==='crystallized'||run.phase==='stranded'||run.phase==='extracted'){ctx.fillStyle='rgba(5,13,22,.8)';ctx.fillRect(0,h*.35,w,66);ctx.textAlign='center';ctx.fillStyle=run.phase==='extracted'?'#7ee8c1':'#ffc080';ctx.font='bold 19px system-ui';ctx.fillText(run.phase.toUpperCase(),cx,h*.35+38);ctx.textAlign='left';}
}
function drawBuilder(w,h,now,hangar){const c=w*.5,cy=h*.51;const ship=hangar?B.makeAssembly('dropship'):assembly;
 const max=hangar?Math.min(w/230,h/230):Math.min(w/175,h/205);
 V.drawShip(ctx,ship,c,cy,0,max,now,{sockets:!hangar});
 if(hangar){for(let i=0;i<4;i++){let x=c+((i%2)-.5)*53*max,y=cy+(Math.floor(i/2)-.5)*28*max;V.drawMini(ctx,B.makeAssembly('fighter'),x,y,.18*max,now);ctx.strokeStyle='#78d7eb';ctx.strokeRect(x-15*max,y-11*max,30*max,22*max);}ctx.textAlign='center';ctx.fillStyle='#eff5fb';ctx.font='12px system-ui';ctx.fillText('4 FULLY REUSABLE CRAFT BAYS · 3 DRAW LAYERS',c,h-29);ctx.textAlign='left';}
 else{ctx.fillStyle='#e7c78a';ctx.font='11px system-ui';ctx.fillText('OPEN SOCKETS',10,h-16);}
}
function updateStats(){const s=displayRun();text('energy',Math.round(s.energy)+'%');text('cargo',`${s.cargo} / ${s.cargoMax} t`);text('speed',Math.round(s.speed));$('energyMeter').style.width=s.energy.toFixed(1)+'%';text('events',s.events[0]||'No stationary mining: fly a collection orbit and scoop crystals.');text('frameLabel',`LAYERS 0–${B.MAX_STACK_LEVELS-1} · ${Math.round(s.t)}s`);$('deploy').disabled=!fitted('drone')||s.droneActive||s.phase!=='salvage'||s.energy<8;environmentStatus();}
function frame(now){if(!last)last=now;let delta=Math.min(.07,(now-last)/1000);last=now;if(!live?.token&&!paused&&page==='salvage')run.step(delta);if(now-lastPaint>=30){const {w,h}=resize();stars(w,h,now);if(page==='salvage')drawSalvage(w,h,now);else drawBuilder(w,h,now,page==='hangar');updateStats();lastPaint=now;}requestAnimationFrame(frame);}
$('tabSalvage').onclick=()=>setPage('salvage');$('tabBuilder').onclick=()=>setPage('builder');$('tabHangar').onclick=()=>setPage('hangar');
document.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>setCraft(b.dataset.preset));$('slow').onclick=()=>command('slow');$('fast').onclick=()=>command('fast');$('extract').onclick=()=>command('extract');$('again').onclick=()=>command('restart');
$('deploy').onclick=async()=>{if(await command('drone'))text('events','Mining drone deployed; harvest returns after an orbit segment.');};
$('attachBtn').onclick=attach;$('detachBtn').onclick=detach;$('saveBtn').onclick=exportShip;$('resetShip').onclick=()=>setCraft(craft);$('socket').onchange=updateBuilder;
fill('localZone',E.ZONES,(id,z)=>`${id} · ${z.name}`);
fill('targetZone',E.ZONES,(id,z)=>`${id} · ${z.name}`);
fill('scannerChoice',E.SCANNERS);fill('cutterChoice',E.CUTTERS);fill('engineChoice',E.ENGINES);fill('weaponChoice',E.WEAPONS);
$('localZone').value='A';$('targetZone').value='B';$('scannerChoice').value='seam';$('cutterChoice').value='resonant';$('engineChoice').value='sealed';$('weaponChoice').value='seam';
for(const id of ['localZone','scannerChoice','cutterChoice','engineChoice','weaponChoice'])$(id).onchange=()=>{configure();environmentStatus('Equipment updated.');};
$('targetZone').onchange=()=>environmentStatus('Target environment changed.');
$('scanBtn').onclick=async()=>{const r=live?.token?await requestLive('scan'):run.scan({hasScanner:fitted('scanner'),target:{size:'small',distance:82,signature:.72,contents:'dense mineral core and intact salvage'}});if(!r)return;environmentStatus(r.ok?(r.identified?'SCAN SUCCESS':'Small crystal unreadable: move closer or switch scanners'):r.reason);};
$('fireBtn').onclick=async()=>{const r=live?.token?await requestLive('fire',{targetZone:$('targetZone').value}):run.fireTest({hasWeapon:fitted('turret'),targetZone:$('targetZone').value});if(!r)return;environmentStatus(r.ok?`Training projectile: ${r.damage} damage, zone transition ${r.transition||'none'} · ${r.cost} energy` : r.reason);};
buildCatalog();setCraft('cutter');setPage('salvage');requestAnimationFrame(frame);
})();
