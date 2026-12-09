// Garage inside view: a big top-down picture of the ship's hull outline with a square grid over it, the parts placed on it, a rotate
// control, a live placement preview (green fits, red does not) and the total output of everything installed. Pure presentation: it asks
// the shared component framework (catalogue + layout rules, the same code the server runs) what fits and what the parts add up to,
// and every change is sent to the game as an order, which the server checks again.
(function(root){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const CS=30; // pixels per grid cell
const state={part:null,rot:0,cat:null,layout:null,ship:null,box:null,drag:null,ev:null,ctx:null,parts:[],lens:'parts'};
const LABEL={power:'Power (net)',thrust:'Thrust',damage:'Damage per shot',fireRate:'Fire rate',range:'Range',heat:'Heat',cooling:'Cooling',chargeSlots:'Charge slots',chargeRate:'Charge speed',repairRate:'Repair speed',efficiency:'Efficiency',capacity:'Storage',crewCapacity:'Crew capacity',yield:'Mining yield',hp:'Structure',mass:'Mass',soak:'Armour soak',arc:'Firing arc',energyPerCrystal:'Energy per crystal',throughput:'Throughput',powerFed:'Powered parts'};
const ORDER=['power','thrust','damage','fireRate','range','cooling','heat','chargeSlots','chargeRate','repairRate','efficiency','capacity','crewCapacity','yield','soak','hp','mass'];
const LENSES=[{id:'walk',name:'Walk aboard'},{id:'parts',name:'Parts'},{id:'heat',name:'Heat'},{id:'energy',name:'Energy'},{id:'armor',name:'Armour'},{id:'supply',name:'Supply'},{id:'links',name:'Links'}];
const LEGEND={parts:'Each part in its own colour. Pick a view to see how neighbouring parts change each other.',
 heat:'Red makes heat, cyan removes it (after neighbours and exterior exposure). Brighter is stronger.',
 energy:'Green parts make power, amber parts use it. Brighter is more.',
 armor:'Blue shows structure; a gold edge marks armour that soaks damage for the parts next to it.',
 supply:'Green = supplied by a reactor next to it. Red hatching = needs power and is not fed. Grey = does not need supply.',
 walk:'Walk on the corridors you built (tiles join edge to edge). Click a corridor tile or use the arrow keys / WASD; E uses the station or locker you touch. Gold = stations, cyan = lockers, green = hatches.',
 links:'Green arrows are boons, red arrows are nerfs: the arrow runs from the part that causes the effect to the part that gets it.'};
const TILES=['corridor-straight','corridor-elbow','corridor-tee','corridor-cross','corridor-end','corridor-wide-straight','corridor-service','maintenance-crawlspace','bulkhead-door-open','bulkhead-door-closed','bulkhead-airlock','eva-hatch','cargo-hatch','suit-locker','armory-locker','mech-bay'];
const isTileUid=uid=>/^tile:/.test(uid||'');
const pretty=k=>LABEL[k]||k.replace(/([A-Z])/g,' $1').replace(/^./,c=>c.toUpperCase());
const num=v=>Math.abs(v)>=100?Math.round(v):Math.round(v*100)/100;
// Hull units to pixels through the grid's own mapping: square cells of one size when the grid has `cell`, stretched over the outline otherwise.
function outlinePath(hull,grid,F){
  const m=F.Layout.gridMap({...grid,outline:hull.outline}),map=p=>[(p[0]-m.ox)/m.sx*CS,(p[1]-m.oy)/m.sy*CS];
  return {d:hull.outline.map(poly=>'M'+poly.map(p=>map(p).map(n=>Math.round(n*10)/10).join(' ')).join('L')+'Z').join(''),square:m.square};
}
// Small top-down picture of a hull outline for ship lists and the hull library.
function thumb(cat,hullId,px=44){
  const h=cat&&cat.hull(hullId);if(!h||!h.outline)return '';
  const pts=h.outline.flat(),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),k=Math.min((px-6)/(x1-x0),(px-6)/(y1-y0));
  const map=p=>[(p[0]-x0)*k+(px-(x1-x0)*k)/2,(p[1]-y0)*k+(px-(y1-y0)*k)/2];
  const d=h.outline.map(poly=>'M'+poly.map(p=>map(p).map(n=>Math.round(n*10)/10).join(' ')).join('L')+'Z').join('');
  return `<svg class="gthumb" width="${px}" height="${px}" viewBox="0 0 ${px} ${px}" aria-hidden="true"><path d="${d}" fill="#1c3a55" stroke="#5fd6ff" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
}
function cellsOf(F,cat,layout,item){const ic=F.Layout.itemCells(layout,cat,item);return ic?ic.cells:null;}
// ---- views (lenses): how neighbouring parts change each other, as colour on the parts ----
const sget=(o,k)=>o&&o.stats&&Number.isFinite(o.stats[k])?o.stats[k]:0;
function lensPaint(lens,o,max){
  const s=o?o.stats:{},tags=(o&&o.resolved.tags)||[];
  if(lens==='heat'){const v=sget(o,'heat')-sget(o,'cooling'),a=v===0?0.12:0.25+0.6*Math.min(1,Math.abs(v)/(max.heat||1));return {fill:v>0?'#ff6a4d':v<0?'#4fd0e8':'#6b7f90',op:a,label:v===0?'':(v>0?'+':'')+num(v)};}
  if(lens==='energy'){const p=sget(o,'power');return {fill:p>0?'#73dcaa':p<0?'#edbb58':'#6b7f90',op:p===0?0.12:0.25+0.6*Math.min(1,Math.abs(p)/(max.power||1)),label:p===0?'':(p>0?'+':'')+num(p)};}
  if(lens==='armor'){const hp=sget(o,'hp'),soak=sget(o,'soak');return {fill:'#5aa8ff',op:0.2+0.65*Math.min(1,hp/(max.hp||1)),label:hp?num(hp):'',stroke:soak>0?'#edbb58':null};}
  if(lens==='supply'){const need=sget(o,'power')<0||tags.includes('power-consumer'),fed=sget(o,'powerFed')>0,make=sget(o,'power')>0;
    return need?{fill:fed?'#73dcaa':'#ff6a4d',op:0.55,label:fed?'fed':'no power',hatch:!fed}:{fill:make?'#73dcaa':'#6b7f90',op:make?0.35:0.12,label:make?'source':''};}
  return {fill:'#6b7f90',op:0.12,label:''};
}
const centreOf=(F,cat,layout,it)=>{const c=cellsOf(F,cat,layout,it);if(!c||!c.length)return null;return [c.reduce((a,p)=>a+p[0],0)/c.length*CS+CS/2,c.reduce((a,p)=>a+p[1],0)/c.length*CS+CS/2];};
const fx=a=>(a.op==='mul'?(a.value>=0?'+':'')+Math.round(a.value*100)+'%':(a.value>=0?'+':'')+num(a.value))+' '+pretty(a.stat).toLowerCase();
function linkLines(F,cat,layout,ev,only){
  const out=[];
  for(const [uid,o] of Object.entries(ev.items))for(const a of o.applied||[]){
    if(!a.from||a.from===uid&&!a.stat)continue;if(only&&a.from!==only&&uid!==only)continue;
    const A=layout.items.find(i=>i.uid===a.from),B=layout.items.find(i=>i.uid===uid);if(!A||!B)continue;
    const p=centreOf(F,cat,layout,A),q=centreOf(F,cat,layout,B);if(!p||!q)continue;
    out.push({p,q,a,boon:(a.kind||(a.value>=0?'boon':'nerf'))==='boon'});
  }
  return out;
}
function linkSvg(lines,withLabels){
  return lines.map(l=>{const c=l.boon?'#73dcaa':'#ff8c7d',w=2+Math.min(3,Math.abs(l.a.value)*(l.a.op==='mul'?10:0.3)),mx=(l.p[0]+l.q[0])/2,my=(l.p[1]+l.q[1])/2;
    return `<g class="glink"><line x1="${l.p[0]}" y1="${l.p[1]}" x2="${l.q[0]}" y2="${l.q[1]}" stroke="${c}" stroke-width="${w}" stroke-dasharray="6 4" marker-end="url(#garrow-${l.boon?'g':'r'})" opacity=".9"/>${withLabels?`<text x="${mx}" y="${my-3}" fill="${c}" font-size="9" text-anchor="middle" paint-order="stroke" stroke="#050d14" stroke-width="3">${esc(fx(l.a))}</text>`:''}</g>`;}).join('');
}
const hatchDefs=`<pattern id="ghatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#2a0f0f"/><line x1="0" y1="0" x2="0" y2="6" stroke="#ff6a4d" stroke-width="3"/></pattern><marker id="garrow-g" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#73dcaa"/></marker><marker id="garrow-r" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#ff8c7d"/></marker>`;

// ctx: {ship,cat,F (framework),parts:[{id,serial,type,rank,name}],ui:{part,rot,cell,placed,lens},items:[{uid,type,rank,x,y,rotation,fixed,serial}],hullId,grid,size,draft}
function html(ctx){
  const {ship,cat,F,ui}=ctx,hull=cat.hull(ctx.hullId),grid=ctx.grid,W=grid.w,H=grid.h;
  const layout={grid:{...grid,outline:hull?.outline||null},size:ctx.size,items:ctx.items.map(i=>({...i,size:ctx.size}))};
  const lens=LENSES.some(l=>l.id===ui.lens)?ui.lens:'parts';
  const dragPart=state.drag&&state.drag.started?state.drag.part:null;
  Object.assign(state,{part:dragPart||ctx.parts.find(p=>p.id===ui.part)||null,rot:ui.rot||0,cat,layout,ship,F,box:null,placedId:ui.placed||null,parts:ctx.parts,ctx,lens});
  const o=hull?.outline?outlinePath(hull,grid,F):null;
  const A=ctx.draft?{place:'draft.place',remove:'draft.remove'}:{place:'layout.place',remove:'layout.remove'};
  const inside=(x,y)=>F.Layout.cellInside(layout.grid,x,y);
  const ev=F.Layout.evaluate(layout,cat);state.ev=ev;
  const max={heat:1,power:1,hp:1};for(const it of Object.values(ev.items)){max.heat=Math.max(max.heat,Math.abs(sget(it,'heat')-sget(it,'cooling')));max.power=Math.max(max.power,Math.abs(sget(it,'power')));max.hp=Math.max(max.hp,sget(it,'hp'));}
  const cellRects=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(inside(x,y)){const i=y*W+x;cellRects.push(`<rect class="gcell" data-cell="${i}" ${lens==='walk'?'data-walkcell="1"':`data-action="ui.cell" data-payload='${JSON.stringify({cell:i})}'`} x="${x*CS}" y="${y*CS}" width="${CS}" height="${CS}"/>`);}
  const placed=[];
  for(const it of layout.items){ // layout.items carry the hull's size, so placed parts are drawn as big as they really are
    const r=cat.resolve(it.type,{rank:it.rank||0,size:ctx.size}),cells=cellsOf(F,cat,layout,it);if(!r||!cells)continue;
    const xs=cells.map(c=>c[0]),ys=cells.map(c=>c[1]),x0=Math.min(...xs),y0=Math.min(...ys),w=Math.max(...xs)-x0+1,h=Math.max(...ys)-y0+1,sel=ctx.ui.placed&&ctx.ui.placed===('CP-'+it.serial);
    const art=root.AmannComponentArt?root.AmannComponentArt.urls(cat,r.art).icon[0]:null,e=ev.items[it.uid],paint=lens==='parts'||lens==='links'?null:lensPaint(lens,e,max);
    const fill=paint?paint.fill:r.color,op=paint?paint.op:0.34,stroke=paint&&paint.stroke?paint.stroke:r.color;
    const label=paint&&paint.label?`<text x="${x0*CS+w*CS/2}" y="${y0*CS+h*CS/2+4}" text-anchor="middle" class="glabel">${esc(paint.label)}</text>`:'';
    const tile=!!(cat.structureTile&&cat.structureTile(it.type)),liveTile=isTileUid(it.uid),pickId=liveTile?it.uid:'CP-'+it.serial;
    const drag=it.fixed?'':` data-dragmove='${JSON.stringify(liveTile?{id:it.uid,type:it.type,rank:0,uid:it.uid,tile:true}:{id:'CP-'+it.serial,type:it.type,rank:it.rank||0,uid:it.uid})}'`;
    placed.push(`<g class="gpart ${it.fixed?'fixed':''} ${sel||ctx.ui.placed===pickId?'sel':''} ${lens==='links'||(lens==='walk'&&!tile)?'dim':''}" data-uid="${esc(it.uid)}" ${it.fixed||lens==='walk'?'':`data-action="ui.pick" data-payload='${JSON.stringify({id:pickId})}'`}${lens==='walk'?'':drag}><title>${esc(r.name)} · ${esc(r.rankName)}${it.fixed?' (built in)':''}</title>${cells.map(([x,y])=>`<rect x="${x*CS+1}" y="${y*CS+1}" width="${CS-2}" height="${CS-2}" rx="3" fill="${paint&&paint.hatch?'url(#ghatch)':fill}" fill-opacity="${op}" stroke="${stroke}" stroke-width="${paint&&paint.stroke?2.6:1.4}"/>`).join('')}${art?`<image href="${art}" x="${x0*CS+(tile?0:3)}" y="${y0*CS+(tile?0:3)}" width="${w*CS-(tile?0:6)}" height="${h*CS-(tile?0:6)}" preserveAspectRatio="xMidYMid meet" opacity="${paint?0.28:0.92}"${tile&&it.rotation?` transform="rotate(${it.rotation} ${x0*CS+CS/2} ${y0*CS+CS/2})"`:''}/>`:''}${label}</g>`);
  }
  const links=lens==='links'?linkSvg(linkLines(F,cat,layout,ev,null),true):'';
  let detail='';
  if(o){const midY=H*CS/2,noseX=W*CS;detail=`<ellipse cx="${noseX*0.78}" cy="${midY}" rx="${CS*1.1}" ry="${CS*0.55}" fill="#2f8fb0" opacity=".38"/><rect x="0" y="${midY-CS*0.9}" width="${CS*0.5}" height="${CS*0.5}" fill="#5de9ff" opacity=".6"/><rect x="0" y="${midY+CS*0.4}" width="${CS*0.5}" height="${CS*0.5}" fill="#5de9ff" opacity=".6"/>`;}
  const totals=F.Layout.totals(layout,cat),keys=[...new Set([...ORDER.filter(k=>totals.stats[k]),...Object.keys(totals.stats).sort()])].filter(k=>totals.stats[k]);
  const rows=keys.map(k=>{const s=totals.stats[k];return `<tr><td>${esc(pretty(k))}</td><td class="gnum">${num(s.total)}</td><td class="muted">${s.mode==='mean'?'average':s.parts+' parts'}</td></tr>`;}).join('');
  const cats=Object.entries(totals.byCategory).map(([k,n])=>`<span class="gtag">${esc(k)} ${n}</span>`).join('');
  const sel=state.part,selPlaced=ctx.items.find(i=>!i.fixed&&('CP-'+i.serial)===ctx.ui.placed);
  const side=ctx.parts.map(p=>{const r=cat.resolve(p.type,{rank:p.rank||0,size:ctx.size});return `<button class="listrow gdrag ${p.id===ui.part?'selected':''}" data-dragpart='${JSON.stringify({id:p.id})}' data-action="ui.select" data-payload='${JSON.stringify({key:'part',id:p.id})}'><div class="grow"><strong>${esc(r?r.name:p.name)}</strong><small>${esc(r?r.rankName:'')} · ${r?r.cells.length:'?'} cells · ${r?Object.entries(r.stats).filter(([k])=>!['hp','mass'].includes(k)).slice(0,3).map(([k,v])=>esc(pretty(k))+' '+num(v)).join(', '):''}</small></div></button>`;}).join('')||'<p class="muted">No parts in storage. Buy some at the Market, or recover them from crystals.</p>';
  const placeBtn=sel?`<button class="gold" data-action="${A.place}" data-payload='${JSON.stringify({shipId:ship.id,partId:sel.id,cell:Number.isInteger(ui.cell)?ui.cell:-1,rotation:state.rot})}'>Place at selected cell</button>`:'';
  const removeBtn=selPlaced?`<button data-action="${A.remove}" data-payload='${JSON.stringify({shipId:ship.id,partId:'CP-'+selPlaced.serial})}'>Remove ${esc(cat.resolve(selPlaced.type,{rank:selPlaced.rank,size:ctx.size})?.name||'part')}</button>`:'';
  const walk=lens==='walk'?walkView(ctx,layout,cat,F):null;
  const tileRows=TILES.filter(t=>cat.structureTile&&cat.structureTile(t)).map(t=>{const d=cat.structureTile(t),a=root.AmannComponentArt?root.AmannComponentArt.urls(cat,d.art||t).icon[0]:null;
    return `<button class="listrow gdrag gtile" data-dragtile='${JSON.stringify({type:t})}' title="Drag onto the hull. R rotates."><div class="grow">${(d.ports||[]).length?tileIcon(d):''}${a&&!(d.ports||[]).length?`<img src="${a}" alt="" style="width:22px;height:22px;vertical-align:middle;margin-right:6px">`:''}<strong>${esc(d.name)}</strong><small>${esc(d.category)}${d.locker?' · '+esc([...(d.locker.suits||[]),...(d.locker.weapons||[])].join(', ')):d.walkable===false?' · not walkable':' · clearance '+num(cat.lengthAt(d.clear??1,ctx.size||0))}</small></div></button>`;}).join('');
  const lensBar=LENSES.map(l=>`<button class="glens ${l.id===lens?'on':''}" data-action="ui.select" data-payload='${JSON.stringify({key:'lens',id:l.id})}'>${l.name}</button>`).join('');
  return `<div class="gedit"><div class="gboard">
   <div class="grow-row"><b>${esc(hull?hull.name:ship.name)}</b> <span class="muted">${esc(hull?hull.role:'')} · ${W} × ${H} ${o&&o.square?'square-cell ':''}grid · ${esc(cat.sizeName(ctx.size))} hull${ctx.draft?' · free sandbox, nothing is bought or saved':''}</span>
    <span class="spacer"></span><button data-action="ui.rotate" data-payload='{}'>Rotate part (R) · ${state.rot}°</button>${placeBtn}${removeBtn}</div>
   <div class="grow-row glensbar"><span class="muted">View</span>${lensBar}</div>
   <svg id="aa-garage-svg" viewBox="-12 -12 ${W*CS+24} ${H*CS+24}" class="gsvg" role="img" aria-label="Top-down ship outline with a square grid">
    <defs><linearGradient id="gmetal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5d7a8c"/><stop offset=".5" stop-color="#2b4352"/><stop offset="1" stop-color="#1a2b37"/></linearGradient>${hatchDefs}</defs>
    ${o?`<path d="${o.d}" fill="url(#gmetal)" stroke="#9fb4c6" stroke-width="3" stroke-linejoin="round"/><path d="${o.d}" fill="none" stroke="#5fd6ff" stroke-opacity=".25" stroke-width="9"/>`:`<rect width="${W*CS}" height="${H*CS}" fill="#10283a"/>`}
    ${detail}<g class="ggrid">${cellRects.join('')}</g>${placed.join('')}<g id="aa-garage-links" pointer-events="none">${links}</g>${tileShapes(layout,cat)}${walk?walk.svg:''}<g id="aa-garage-preview" pointer-events="none"></g>
   </svg>
   <div class="gnote muted" id="aa-garage-note">Drag a part from the list onto the hull (R rotates while dragging), or pick it, click a cell and press Place. Drag an installed part to move it; drop it off the hull to take it out.</div>
   <div class="glegend muted">${esc(LEGEND[lens])}</div>
  </div>
  <div class="gside"><div class="gsection"><b>Total output</b> <span class="muted">after neighbour pros and cons</span>${(()=>{const f=F.Layout.fit?F.Layout.fit(layout,cat):null;if(!f)return '';const pc=v=>(v>=1?'+':'')+Math.round((v-1)*100)+'%';return `<div class="gfit" id="aa-garage-fit" style="display:block;margin:6px 0 4px;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="What reaches battle, from neighbour pros and cons">In battle: speed <b class="${f.speed>1?'green':f.speed<1?'red':''}">${pc(f.speed)}</b> · fire <b class="${f.fire>1?'green':f.fire<1?'red':''}">${pc(f.fire)}</b> · damage <b class="${(f.armor||1)<1?'green':(f.armor||1)>1?'red':''}">${pc(f.armor||1)}</b></div>`;})()}${(()=>{let a=null;try{a=F.Layout.automation?F.Layout.automation(layout,cat):null;}catch(e){return '';}if(!a)return '';const st=Object.values(a.stations),ai=Object.keys(a.parts||{}).length;if(!ai)return '';const run=st.filter(s=>s.automated);const pc=v=>Math.round(v*100)+'%';const warn=a.issues.slice(0,3).map(i=>`<div class="warn" style="font-size:11.5px">${esc(i.message)}</div>`).join('');return `<div class="gfit" id="aa-garage-auto" style="display:block;margin:2px 0 4px;font-size:12.5px" title="Stations run by sub-AI modules wired to a master AI core. Heat, radiation and damage cut AI efficiency per level.">Automation: <b>${run.length}</b> of ${st.length} stations run${run.length?' · '+run.map(s=>esc(s.role)+' <b class="'+(s.quality>=0.5?'green':'red')+'">'+pc(s.quality)+'</b>').join(' · '):''}${a.masters.length?'':' · <span class="red">no master AI core</span>'}</div>${warn}`;})()}<table class="gtab">${rows||'<tr><td class="muted">Nothing installed yet.</td></tr>'}</table><div>${cats}</div>${totals.issues.length?`<p class="warn">${totals.issues.map(i=>esc(i.message)).join('; ')}</p>`:''}</div>
   ${walk?walk.side:`<div class="gsection" id="aa-garage-hover"><b>Hover a part</b><p class="muted">See what affects it and what it affects.</p></div>`}
   <div class="gsection"><b>Parts in storage</b><div class="list gparts">${side}</div></div>
   <div class="gsection"><b>Corridors, doors and lockers</b> <span class="muted">free tiles; crew walk where they join edge to edge</span><div class="list gparts">${tileRows}</div></div></div></div>`;
}
// ---- live preview of the held part at a cell: fit, change to the totals, and which neighbours it affects ----
function preview(cell){
  const g=document.getElementById('aa-garage-preview'),note=document.getElementById('aa-garage-note');if(!g||!state.part||!state.layout)return;
  const {cat,layout,F}=state,W=layout.grid.w,x=cell%W,y=Math.floor(cell/W),part=state.part,uid='__preview',moving=state.drag&&state.drag.moving?state.drag.moving:null;
  const base={...layout,items:layout.items.filter(i=>i.uid!==moving)};
  const item={uid,type:part.type,rank:part.rank||0,size:layout.size,x,y,rotation:state.rot};
  const trial={...base,items:[...base.items,item]},issues=F.Layout.occupancy(trial,cat).issues.filter(i=>i.level==='error'&&i.uid===uid),ok=!issues.length;
  const cells=F.Layout.itemCells(layout,cat,item)?.cells||[];
  let lines='',msg=ok?'Fits here.':'Does not fit: '+(issues[0]?.message||'blocked');
  if(ok){
    const ev=F.Layout.evaluate(trial,cat),b0=F.Layout.totals(base,cat).stats,b1=F.Layout.totals(trial,cat).stats,d=[];
    for(const k of ORDER){const a=(b0[k]&&b0[k].total)||0,b=(b1[k]&&b1[k].total)||0;if(Math.abs(b-a)>1e-6)d.push(pretty(k)+' '+(b-a>0?'+':'')+num(b-a));}
    const ls=linkLines(F,cat,trial,ev,uid);lines=linkSvg(ls,false);
    msg='Fits here.'+(d.length?' Totals: '+d.join(', ')+'.':'')+(ls.length?' '+ls.length+' neighbour effect'+(ls.length>1?'s':'')+' (green helps, red hurts).':' No neighbour effects.');
    if(F.Layout.fit){const f0=F.Layout.fit(base,cat),f1=F.Layout.fit(trial,cat),pc=v=>(v>0?'+':'')+Math.round(v*100)+'%',bits=[];
      if(Math.abs(f1.speed-f0.speed)>1e-6)bits.push('speed '+pc(f1.speed-f0.speed));if(Math.abs(f1.fire-f0.fire)>1e-6)bits.push('fire rate '+pc(f1.fire-f0.fire));if(Math.abs((f1.armor||1)-(f0.armor||1))>1e-6)bits.push('damage taken '+pc((f1.armor||1)-(f0.armor||1)));
      if(bits.length)msg+=' In battle: '+bits.join(', ')+'.';}
  }
  const tdef=cat.structureTile&&cat.structureTile(part.type);
  if(tdef&&(tdef.ports||[]).length){ // a tile: show its turned shape and how it joins edge to edge
    const others=new Map();for(const it of base.items){const t=cat.structureTile(it.type);if(t)others.set(it.x+','+it.y,(t.ports||[]).map(p=>({...p,edge:turnEdge(p.edge,it.rotation)})));}
    const ports=tdef.ports.map(p=>({...p,edge:turnEdge(p.edge,state.rot)}));let joined=0,open=0;
    for(const p of ports){if(p.system==='bulkhead-wall')continue;const [dx,dy]=EDGE_V[p.edge],nb=others.get((x+dx)+','+(y+dy));p.joined=!!nb&&nb.some(q=>q.edge===EDGE_OPP[p.edge]&&q.system===p.system);p.joined?joined++:open++;}
    lines+=shapeArms(ports,x*CS+CS/2,y*CS+CS/2,CS/2);
    if(ok)msg='Fits here. Joins '+joined+' neighbour'+(joined===1?'':'s')+' edge to edge'+(open?', '+open+' open end'+(open>1?'s':'')+' (orange)':'')+'. R turns it.';
  }
  g.innerHTML=cells.map(([cx,cy])=>`<rect x="${cx*CS}" y="${cy*CS}" width="${CS}" height="${CS}" fill="${ok?'#73dcaa':'#ff8c7d'}" fill-opacity=".5" stroke="${ok?'#73dcaa':'#ff8c7d'}"/>`).join('')+lines;
  if(note)note.textContent=msg;
}
// ---- hover: what affects this part, and what it affects ----
function hover(uid){
  const box=document.getElementById('aa-garage-hover');if(!box||!state.ev||!state.layout)return;
  const {cat,layout,F}=state,it=layout.items.find(i=>i.uid===uid);
  document.querySelectorAll('#aa-garage-svg .gpart').forEach(n=>n.classList.remove('rel'));
  if(!it){box.innerHTML='<b>Hover a part</b><p class="muted">See what affects it and what it affects.</p>';const l=document.getElementById('aa-garage-links');if(l&&state.lens==='links')l.innerHTML=linkSvg(linkLines(F,cat,layout,state.ev,null),true);return;}
  const r=cat.resolve(it.type,{rank:it.rank||0,size:layout.size}),e=state.ev.items[uid],nameOf=u=>{const i=layout.items.find(x=>x.uid===u);return i?cat.resolve(i.type,{size:layout.size}).name:u;};
  const by=(e.applied||[]).filter(a=>a.from),on=[];for(const [u,o] of Object.entries(state.ev.items))for(const a of o.applied||[])if(a.from===uid&&u!==uid)on.push({u,a});
  for(const a of by)document.querySelector('#aa-garage-svg .gpart[data-uid="'+CSS.escape(a.from)+'"]')?.classList.add('rel');for(const x of on)document.querySelector('#aa-garage-svg .gpart[data-uid="'+CSS.escape(x.u)+'"]')?.classList.add('rel');
  const li=(a,who)=>`<li class="${(a.kind||(a.value>=0?'boon':'nerf'))==='boon'?'boon':'nerf'}">${esc(who)}: ${esc(fx(a))}<small> ${esc(a.name||a.rule)}</small></li>`;
  const note=(e.applied||[]).filter(a=>!a.from).map(a=>`<li>${esc(a.note||a.rule)}</li>`).join('');
  const stats=Object.entries(e.stats).filter(([k,v])=>Number.isFinite(v)&&v!==0&&!['mass'].includes(k)).slice(0,7).map(([k,v])=>`<tr><td>${esc(pretty(k))}</td><td class="gnum">${num(v)}</td></tr>`).join('');
  box.innerHTML=`<b>${esc(r.name)}</b> <span class="muted">${esc(r.rankName)}</span><table class="gtab">${stats}</table>
   <div class="gfx"><b>Affected by</b><ul>${by.map(a=>li(a,nameOf(a.from))).join('')||'<li class="muted">nothing nearby</li>'}${note}</ul></div>
   <div class="gfx"><b>Affects</b><ul>${on.map(x=>li(x.a,nameOf(x.u))).join('')||'<li class="muted">nothing nearby</li>'}</ul></div>`;
  const l=document.getElementById('aa-garage-links');if(l&&state.lens==='links')l.innerHTML=linkSvg(linkLines(F,cat,layout,state.ev,uid),true);
}
// ---- tile shapes (owner 2026-12-07: "the grid in the ship builder, and the shapes of them") ----
// Every corridor, door and hatch shows its shape on the builder grid: a floor arm to each edge it opens on. A green arm meets
// a matching arm on the next tile (edge to edge, so crew can step across); an orange arm opens onto nothing (a dead end to fix).
// Walls of a door frame show as bars. The same turned ports crew.js judges with, so what you see is what crew can walk.
const EDGE_V={N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]},EDGE_OPP={N:'S',S:'N',E:'W',W:'E'},EDGE_ORDER=['N','E','S','W'];
const turnEdge=(e,rot)=>EDGE_ORDER[(EDGE_ORDER.indexOf(e)+Math.round((((rot||0)%360)+360)%360/90))%4];
function shapeArms(ports,cx,cy,r,col){ // ports: [{edge,system,joined}] -> svg
  let o='';const fl=ports.filter(p=>p.system!=='bulkhead-wall'),w=r*0.62;
  if(fl.length)o+=`<rect x="${cx-w/2}" y="${cy-w/2}" width="${w}" height="${w}" rx="${w*0.2}" fill="${col||'#9fb6c8'}" fill-opacity=".55"/>`;
  for(const p of ports){const [dx,dy]=EDGE_V[p.edge]||[0,0];
    if(p.system==='bulkhead-wall'){const bx=cx+dx*r*0.92,by=cy+dy*r*0.92;o+=dx?`<rect x="${bx-2}" y="${cy-r*0.9}" width="4" height="${r*1.8}" fill="#c9d4de"/>`:`<rect x="${cx-r*0.9}" y="${by-2}" width="${r*1.8}" height="4" fill="#c9d4de"/>`;continue;}
    const c=col||(p.joined?'#73dcaa':p.hatch?'#5fd6ff':'#ff9a4d') /* a hatch's open side is the way out, not a dead end */,x2=cx+dx*r,y2=cy+dy*r;
    o+=`<line x1="${cx}" y1="${cy}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" stroke-opacity=".7" stroke-linecap="butt"/>`;}
  return o;
}
function tileShapes(layout,cat){
  const at=new Map();
  for(const it of layout.items||[]){const t=cat.structureTile&&cat.structureTile(it.type);if(!t||!(t.ports||[]).length)continue;at.set(it.x+','+it.y,(t.ports||[]).map(p=>({...p,edge:turnEdge(p.edge,it.rotation),hatch:['eva-hatch','cargo-hatch','bulkhead-airlock'].includes(it.type)})));}
  let o='<g id="aa-tile-shapes" pointer-events="none">';
  for(const [k,ports] of at){const [x,y]=k.split(',').map(Number);
    for(const p of ports){const [dx,dy]=EDGE_V[p.edge],nb=at.get((x+dx)+','+(y+dy));p.joined=!!nb&&nb.some(q=>q.edge===EDGE_OPP[p.edge]&&q.system===p.system);}
    o+=shapeArms(ports,x*CS+CS/2,y*CS+CS/2,CS/2);}
  return o+'</g>';
}
function tileIcon(t,size=22){const r=size/2;return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="vertical-align:middle;margin-right:6px;background:#0b1622;border-radius:3px">${shapeArms((t.ports||[]).map(p=>({...p,joined:true})),r,r,r,'#73dcaa')}</svg>`;}
// ---- walk aboard (owner 2026-12-07): crew walk the corridors built here, use stations and lockers, leave and board ships ----
// Uses shared/components/crew.js (the same rules the server will judge with). Walking is the player's own interior view: it is
// not part of the battle tick, so it costs the main game nothing. One crew member per player ("me"); one thing held at a time.
const crew={me:null,leases:null,timer:null};
const SUIT_COLOR={crew:'#5fd6ff',engineer:'#edbb58','heavy-suit':'#c98bff',mech:'#ff8c7d'};
function walkView(ctx,layout,cat,F){
  const C=root.AmannCrew;if(!C)return {svg:'',side:'<div class="gsection"><b>Walk aboard</b><p class="muted">Crew rules are not loaded.</p></div>'};
  if(!crew.me){crew.me=C.createCrewMember('me');crew.leases=C.createLeases({});}
  const m=crew.me,sid=String(ctx.ship.id);crew.leases.setOwner(sid,'me');
  const s=C.survey(layout,cat,F.Layout,m.suit),aboard=m.ship===sid;state.walk={layout,cat,F,sid,s};
  if(aboard&&!s.d.has(...m.at)){const e=s.exits[0];if(e)m.at=e.at.slice();}
  const box=(x,y,col,dash)=>`<rect x="${x*CS+2}" y="${y*CS+2}" width="${CS-4}" height="${CS-4}" rx="4" fill="none" stroke="${col}" stroke-width="2.2"${dash?' stroke-dasharray="4 3"':''}/>`;
  let svg='<g id="aa-walk" pointer-events="none">';
  for(const k of s.d.cells.keys()){const [x,y]=k.split(',').map(Number);
    svg+=`<circle cx="${x*CS+CS/2}" cy="${y*CS+CS/2}" r="3" fill="#73dcaa" fill-opacity=".8"/>`;}
  for(const st of s.stations)for(const [x,y] of st.cells)svg+=box(x,y,'#edbb58');
  for(const l of s.lockers){const it=layout.items.find(i=>i.uid===l.uid);if(it)svg+=box(it.x,it.y,'#5fd6ff');}
  for(const e of s.exits)svg+=box(e.at[0],e.at[1],'#73dcaa',true);
  // crew reach for repairs (build 45): parts with no corridor beside them that crew can walk to from a hatch get a red outline
  let cut=[];
  if(s.exits.length&&F.Layout.reach){const seen=new Set();for(const e of s.exits)for(const k of F.Layout.reach(layout,cat,e.at,'crew'))seen.add(k);
    const occ=F.Layout.occupancy(layout,cat).info;
    for(const it of layout.items){if(cat.structureTile&&cat.structureTile(it.type))continue;const ic=occ.get(it.uid);if(!ic)continue;const own=new Set(ic.cells.map(c=>c.join(',')));
      const ok=ic.cells.some(([x,y])=>[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>{const k=(x+dx)+','+(y+dy);return !own.has(k)&&seen.has(k);}));
      if(!ok){cut.push(ic.resolved?.name||it.type);for(const [x,y] of ic.cells)svg+=`<rect x="${x*CS+1}" y="${y*CS+1}" width="${CS-2}" height="${CS-2}" fill="#ff8c7d" fill-opacity=".12" stroke="#ff8c7d" stroke-dasharray="3 3"/>`;}}}
  state.walkCut=cut;
  if(aboard&&m.at){const col=SUIT_COLOR[m.suit]||'#5fd6ff',big=m.suit==='mech'?0.42:m.suit==='heavy-suit'?0.36:0.3;
    svg+=`<g id="aa-walk-me" transform="translate(${m.at[0]*CS+CS/2} ${m.at[1]*CS+CS/2})" style="transition:transform 110ms linear"><circle r="${CS*big}" fill="${col}" stroke="#ffffff" stroke-width="2"/><circle cy="${-CS*0.06}" r="${CS*0.11}" fill="#0b1622"/>${m.weapon?`<rect x="${CS*0.12}" y="${-CS*0.04}" width="${CS*0.34}" height="${CS*0.08}" fill="#ffffff"/>`:''}</g>`;}
  svg+='</g>';
  const held=crew.leases.held('me'),btn=(cmd,label,cls='')=>`<button class="${cls}" data-walk="${esc(cmd)}">${esc(label)}</button>`;
  let side=`<div class="gsection" id="aa-walk-panel"><b>Walk aboard</b> <span class="muted">${esc(C.SUITS[m.suit]?.name||m.suit)}${m.weapon?' · '+esc(C.WEAPONS[m.weapon]?.name||m.weapon):''}</span>`;
  // crew access (build 53): on a live ship the owner picks who may take stations; ctx.crew = {policy, owner, skills:{role:level}} when the server sends it
  const cc=ctx.crew||{},policy=cc.policy||'grant',lvl=r=>(cc.skills&&cc.skills[r])||1;
  if(!ctx.draft){side+=`<div class="grow-row" id="aa-crew-policy"><span class="muted">Station access</span> ${['grant','team','invite'].map(md=>cc.owner===false?(md===policy?`<b>${md}</b>`:''):`<button class="${md===policy?'sel':''}" data-action="crew.policy" data-payload='${JSON.stringify({shipId:ctx.ship.id,mode:md})}'>${md==='grant'?'Owner grants':md==='team'?'Any teammate':'Invited only'}</button>`).join(' ')}</div>`;}
  if(!s.d.cells.size&&!aboard)side+=`<p class="muted">No corridors yet. Drag corridor tiles (below) onto the hull so they join edge to edge, with a hatch to get in.</p>`;
  if(!aboard){
    side+=m.ship?`<p>You are aboard another ship. Walk to one of its hatches and leave first.</p>`:`<p class="muted">You are outside, in the hangar.</p>${s.exits.length?btn('board','Board through the '+s.exits[0].name.toLowerCase(),'gold'):`<p class="warn">${esc(!s.d.cells.size?'No corridors to board onto.':[...s.d.cells.values()].some(v=>C.EXIT_TILES.has(v.it.type))?'Your hatch is buried inside the hull: a hatch leads outside only from the hull skin (a cell that touches open space).':'No hatch your suit fits: add an EVA hatch, cargo hatch or airlock joined to the corridors.')}</p>`}`;
  } else {
    const here=C.around(s.d,s,...m.at),tile=s.d.cells.get(m.at.join(','));
    side+=`<p class="muted">Standing on: ${esc(tile?.t.name||'?')} (${m.at.join(', ')}). ${held?'Holding: '+esc(held.startsWith('ship:')?'the pilot seat (flying this ship)':'a station'):'Holding nothing: your ships follow standing orders.'}</p>`;
    for(const st of here.stations){const mine=m.station===st.uid&&held;side+=`<div class="grow-row"><b>${esc(st.label)}</b> <span class="muted">${esc(st.verb||'')} · skill level ${lvl(st.role)}</span><span class="spacer"></span>${mine?btn('leave-station','Leave (E)'):cc.held&&cc.held[st.uid]&&cc.held[st.uid]!==cc.seat?`<span class="muted">Taken by ${esc(cc.held[st.uid].replace('pilot:','pilot '))}</span>`:btn('take:'+st.uid,(st.role==='pilot'?'Take the helm':'Take station')+' (E)','gold')}</div>`;}
    for(const l of here.lockers){side+=`<div class="gfx"><b>${esc(l.name)}</b><div class="row wrap">${l.suits.map(x=>btn('suit:'+x,(m.suit===x?'✓ ':'')+(C.SUITS[x]?.name||x),m.suit===x?'':'gold')).join('')}${l.weapons.map(x=>btn('gun:'+x,(m.weapon===x?'✓ ':'')+(C.WEAPONS[x]?.name||x),m.weapon===x?'':'gold')).join('')}${l.weapons.length&&m.weapon?btn('gun:none','Put the gun back'):''}</div></div>`;}
    if(here.exit)side+=btn('exit','Leave the ship (E)');
    if(!here.stations.length&&!here.lockers.length&&!here.exit)side+=`<p class="muted">Walk to a gold station, a cyan locker or a green hatch.</p>`;
    const manned=new Set(m.station&&held?[m.station]:[]),lines=C.bonus(layout,cat,F.Layout,manned);
    if(lines.length)side+=`<table class="gtab">${lines.map(l=>`<tr><td>${esc(pretty(l.stat))} <small class="muted">${l.parts} ${esc(l.category.toLowerCase())}</small></td><td class="gnum">${num(l.base)} → ${num(l.boosted)}</td><td class="muted">+${Math.round(l.mul*100)}% ${esc(l.from)}</td></tr>`).join('')}</table>`;
  }
  if(state.walkCut&&state.walkCut.length)side+=`<p class="warn" id="aa-walk-reach">${state.walkCut.length} part${state.walkCut.length>1?'s':''} crew cannot reach for repairs (red outline: no corridor beside it that joins a hatch): ${esc(state.walkCut.slice(0,4).join(', '))}${state.walkCut.length>4?'…':''}</p>`;
  else if(s.exits.length)side+=`<p class="muted" id="aa-walk-reach">Crew can reach every part for repairs.</p>`;
  side+=`<p class="muted" id="aa-walk-note">${esc(state.walkNote||'')}</p></div>`;state.walkNote='';
  return {svg,side};
}
function rerender(){dispatch('ui.select',{key:'lens',id:'walk'});}
function walkNote(t){state.walkNote=t;const n=document.getElementById('aa-walk-note');if(n)n.textContent=t;}
function moveMe(){const g=document.getElementById('aa-walk-me'),m=crew.me;if(g&&m.at)g.setAttribute('transform',`translate(${m.at[0]*CS+CS/2} ${m.at[1]*CS+CS/2})`);}
function walkTo(x,y){
  const C=root.AmannCrew,w=state.walk,m=crew.me;if(!C||!w||m.ship!==w.sid||!m.at)return;
  const p=C.path(w.s.d,m.at,[x,y]);if(!p){walkNote(w.s.d.has(x,y)?'No corridor joins there from where you stand.':'Crew walk only on corridor tiles.');return;}
  clearInterval(crew.timer);if(m.station){crew.leases.release('me');m.station=null;crewLeaveLive();}
  crew.timer=setInterval(()=>{const n=p.shift();if(!n){clearInterval(crew.timer);rerender();return;}m.at=n;moveMe();},115);
}
function walkStep(edge){
  const w=state.walk,m=crew.me;if(!w||m.ship!==w.sid||!m.at)return;
  if(!w.s.d.joins(m.at[0],m.at[1],edge)){walkNote('Blocked: the tiles do not join on that side.');return;}
  const d={N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]}[edge];if(m.station){crew.leases.release('me');m.station=null;crewLeaveLive();}m.at=[m.at[0]+d[0],m.at[1]+d[1]];moveMe();clearTimeout(crew.re);crew.re=setTimeout(rerender,160);
}
function crewLeaveLive(){if(state.ctx&&!state.ctx.draft)dispatch('crew.leave',{shipId:state.ctx.ship.id});} // the server frees the seat's hold too
function walkAct(cmd){
  const C=root.AmannCrew,w=state.walk,m=crew.me;if(!C||!w)return;const {layout,cat,F}=w;let r={ok:true};
  if(cmd==='board')r=C.board(m,w.sid,layout,cat,F.Layout);
  else if(cmd==='exit')r=C.leave(m,layout,cat,F.Layout,crew.leases);
  else if(cmd==='leave-station'){crew.leases.release('me');m.station=null;crewLeaveLive();}
  else if(cmd.startsWith('take:')){const st=w.s.stations.find(x=>x.uid===cmd.slice(5));r=st?C.takeStation(m,st,crew.leases):{ok:false,reason:'no station'};if(r.ok&&state.ctx&&!state.ctx.draft)dispatch('crew.take',{shipId:state.ctx.ship.id,uid:st.uid});if(r.ok)r.note=st.role==='pilot'?'You took the helm: you are flying this ship. Your other ships follow standing orders.':'You took the '+st.label.toLowerCase()+' station.';}
  else if(cmd.startsWith('suit:'))r=C.wearSuit(m,layout,cat,F.Layout,cmd.slice(5));
  else if(cmd.startsWith('gun:'))r=C.takeWeapon(m,layout,cat,F.Layout,cmd.slice(4)==='none'?null:cmd.slice(4));
  state.walkNote=r.ok?(r.note||''):r.reason;rerender();
}
function walkUse(){ // E: leave a held station, else take the station you touch, else leave by the hatch you stand on
  const C=root.AmannCrew,w=state.walk,m=crew.me;if(!C||!w||m.ship!==w.sid||!m.at)return;
  if(m.station&&crew.leases.held('me'))return walkAct('leave-station');
  const here=C.around(w.s.d,w.s,...m.at);if(here.stations[0])return walkAct('take:'+here.stations[0].uid);if(here.exit)return walkAct('exit');
  walkNote(here.lockers.length?'Pick a suit or gun from the locker in the panel.':'Nothing to use here.');
}
// ---- drag and drop ----
function svgCell(e){
  const svg=document.getElementById('aa-garage-svg');if(!svg||!state.layout)return null;
  const m=svg.getScreenCTM();if(!m)return null;const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const p=pt.matrixTransform(m.inverse()),W=state.layout.grid.w,H=state.layout.grid.h,x=Math.floor(p.x/CS),y=Math.floor(p.y/CS);
  return x>=0&&y>=0&&x<W&&y<H?y*W+x:null;
}
function endDrag(){const d=state.drag;if(d&&d.ghost)d.ghost.remove();document.body.classList.remove('gdragging');state.drag=null;const g=document.getElementById('aa-garage-preview');if(g)g.innerHTML='';}
function dispatch(action,payload){if(typeof root.AAGarage.dispatch==='function')root.AAGarage.dispatch(action,payload);}
function init(){
  document.addEventListener('mouseover',e=>{
    const c=e.target.closest&&e.target.closest('.gcell');if(c&&!state.drag)preview(Number(c.dataset.cell));
    const p=e.target.closest&&e.target.closest('.gpart[data-uid]');if(p&&!state.drag)hover(p.dataset.uid);
  });
  document.addEventListener('mouseout',e=>{const p=e.target.closest&&e.target.closest('.gpart[data-uid]');if(p&&!state.drag&&!(e.relatedTarget&&e.relatedTarget.closest&&e.relatedTarget.closest('.gpart[data-uid]')))hover(null);});
  document.addEventListener('keydown',e=>{if((e.key==='r'||e.key==='R')&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||'')){const b=document.querySelector('[data-action="ui.rotate"]');if(b){b.click();if(state.drag&&state.drag.started&&state.drag.last!=null)setTimeout(()=>preview(state.drag.last),0);}}});
  document.addEventListener('click',e=>{
    const b=e.target.closest&&e.target.closest('[data-walk]');if(b){walkAct(b.dataset.walk);return;}
    const c=e.target.closest&&e.target.closest('[data-walkcell]');if(c&&state.lens==='walk'&&state.layout){const W=state.layout.grid.w,i=Number(c.dataset.cell);walkTo(i%W,Math.floor(i/W));}
  });
  document.addEventListener('keydown',e=>{
    if(state.lens!=='walk'||!document.getElementById('aa-walk')||/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||''))return;
    const k=e.key.toLowerCase(),edge={arrowup:'N',w:'N',arrowdown:'S',s:'S',arrowleft:'W',a:'W',arrowright:'E',d:'E'}[k];
    if(edge){e.preventDefault();walkStep(edge);}else if(k==='e'){e.preventDefault();walkUse();}
  });
  document.addEventListener('pointerdown',e=>{
    if(e.button!==0||!state.ctx)return;
    const row=e.target.closest&&e.target.closest('[data-dragpart]'),inst=e.target.closest&&e.target.closest('.gpart[data-dragmove]');
    let part=null,moving=null,partId=null;
    const trow=e.target.closest&&e.target.closest('[data-dragtile]');
    if(trow){const t=JSON.parse(trow.dataset.dragtile).type;part={id:'T-'+t,type:t,rank:0,tile:true};partId='T-'+t;}
    else if(row){const id=JSON.parse(row.dataset.dragpart).id;part=state.parts.find(p=>p.id===id);partId=id;}
    else if(inst){const d=JSON.parse(inst.dataset.dragmove);part={id:d.id,type:d.type,rank:d.rank,tile:!!d.tile};moving=d.uid;partId=d.id;}
    if(!part)return;
    state.drag={part,moving,partId,x:e.clientX,y:e.clientY,started:false,last:null};
  });
  document.addEventListener('pointermove',e=>{
    const d=state.drag;if(!d)return;
    if(!d.started){if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<6)return;d.started=true;document.body.classList.add('gdragging');
      const r=state.cat.resolve(d.part.type,{rank:d.part.rank||0,size:state.layout.size});
      d.ghost=document.createElement('div');d.ghost.className='gghost';d.ghost.textContent=(r?r.name:d.part.type)+'  ·  R rotates';document.body.appendChild(d.ghost);}
    d.ghost.style.left=(e.clientX+14)+'px';d.ghost.style.top=(e.clientY+10)+'px';
    state.part=d.part;const c=svgCell(e);d.last=c;
    if(c!==null)preview(c);else{const g=document.getElementById('aa-garage-preview');if(g)g.innerHTML='';const n=document.getElementById('aa-garage-note');if(n)n.textContent=d.moving?'Release here to take the part out of the ship.':'Drag onto the hull.';}
  });
  document.addEventListener('pointerup',e=>{
    const d=state.drag;if(!d)return;
    if(!d.started){state.drag=null;return;}
    const cell=svgCell(e),ctx=state.ctx,base=ctx.draft?'draft':'layout',rot=ctx.ui.rot||0;
    // a click that follows a drag must not also select
    const stop=ev=>{ev.stopPropagation();ev.preventDefault();};document.addEventListener('click',stop,{capture:true,once:true});setTimeout(()=>document.removeEventListener('click',stop,{capture:true}),50);
    endDrag();
    if(d.part.tile&&!ctx.draft){ // corridor, door, hatch or locker on a real ship: free tiles, ordered from the server
      if(d.moving)dispatch('layout.untile',{shipId:ctx.ship.id,uid:d.moving});
      if(cell!==null)setTimeout(()=>dispatch('layout.tile',{shipId:ctx.ship.id,tile:d.part.type,cell,rotation:rot}),d.moving?300:0);
      return;
    }
    if(cell!==null)dispatch(base+(d.moving?'.move':'.place'),{shipId:ctx.ship.id,partId:d.partId,cell,rotation:rot});
    else if(d.moving)dispatch(base+'.remove',{shipId:ctx.ship.id,partId:d.partId});
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&state.drag)endDrag();});
}
if(typeof document!=='undefined')init();
root.AAGarage={html,preview,hover,state,CS,thumb,LENSES,TILES,crew,walkTo,walkStep,walkAct,walkUse,dispatch:null};
})(typeof globalThis!=='undefined'?globalThis:this);
