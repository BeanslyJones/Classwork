// Ship layouts for the component framework: placement, interactions (adjacency pros and cons), interior access, directional damage.
// Pure functions over plain data. A layout is {grid:{w,h,mask?,front?}, items:[{uid,type,x,y,rotation,rank,size,damage?,overrides?}]}.
// Grid size and shape come from the hull, never from code. Component rotation 0 faces the hull's front (default east); clockwise.
(function(root,factory){const api=factory(root.AmannCatalogue||(typeof require==='function'?require('./catalogue.js'):null));if(typeof module==='object'&&module.exports)module.exports=api;else root.AmannLayout=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C){
'use strict';
const DIRS={E:[1,0],S:[0,1],W:[-1,0],N:[0,-1]},ANGLE={E:0,S:90,W:180,N:270};
const angleOf=([dx,dy])=>dx===1?0:dy===1?90:dx===-1?180:270;
const SIDES={front:0,right:90,back:180,left:270};
const mod=(a,n)=>((a%n)+n)%n;
// ---- hull outlines ----
// A grid can carry the ship's top-down outline (polygons in hull units, nose toward +x). A cell is buildable when its centre is inside any
// polygon. Without an outline every cell of w by h is buildable (the earlier behaviour).
const maskCache=new WeakMap();
function pointInPoly(px,py,poly){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,yi]=poly[i],[xj,yj]=poly[j];if((yi>py)!==(yj>py)&&px<(xj-xi)*(py-yi)/(yj-yi)+xi)inside=!inside;}return inside;}
function outlineBox(outline){const pts=outline.flat();return {minX:Math.min(...pts.map(p=>p[0])),maxX:Math.max(...pts.map(p=>p[0])),minY:Math.min(...pts.map(p=>p[1])),maxY:Math.max(...pts.map(p=>p[1]))};}
// Grid to hull units. With g.cell (hull units per cell) every cell is a square of the same size on every hull and the grid is centred on
// the outline; without it the grid is stretched over the outline's bounding box (older hulls).
function gridMap(g){
  let m=maskCache.get(g);if(!m){m={box:g.outline?outlineBox(g.outline):{minX:0,maxX:g.w,minY:0,maxY:g.h}};maskCache.set(g,m);}
  const {minX,maxX,minY,maxY}=m.box;
  if(Number.isFinite(g.cell)&&g.cell>0){const c=g.cell;return {sx:c,sy:c,ox:(minX+maxX)/2-g.w*c/2,oy:(minY+maxY)/2-g.h*c/2,square:true,box:m.box};}
  return {sx:(maxX-minX)/g.w,sy:(maxY-minY)/g.h,ox:minX,oy:minY,square:false,box:m.box};
}
function cellInside(g,x,y){
  if(!g.outline)return true;
  const m=gridMap(g),px=m.ox+(x+0.5)*m.sx,py=m.oy+(y+0.5)*m.sy;
  return g.outline.some(poly=>pointInPoly(px,py,poly));
}
// A cell touches open space when a neighbour (or the grid edge) is outside the hull. Exterior parts (radiators) only work through such cells.
function exposed(g,x,y){
  if(!g.outline)return x===0||y===0||x===g.w-1||y===g.h-1;
  return [[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>{const nx=x+dx,ny=y+dy;return nx<0||ny<0||nx>=g.w||ny>=g.h||!cellInside(g,nx,ny);});
}
// ---- placement ----
function itemCells(layout,cat,item){
  const r=cat.resolve(item.type,{rank:item.rank||0,size:item.size??0});if(!r)return null;
  const rotated=C.rotateCells(r.cells,item.rotation||0);
  return {resolved:r,cells:rotated.map(([x,y])=>[x+item.x,y+item.y])};
}
function occupancy(layout,cat){
  const occ=new Map(),issues=[],info=new Map(),g=layout.grid||{};
  for(const it of layout.items||[]){
    const ic=itemCells(layout,cat,it);
    if(!ic){issues.push({level:'error',uid:it.uid,message:'unknown type '+it.type});continue;}
    const minSize=ic.resolved.type?.minSize;if(Number.isFinite(minSize)&&(layout.size??0)<minSize)issues.push({level:'error',uid:it.uid,message:ic.resolved.name+' needs a hull of size '+minSize+' or larger'});
    info.set(it.uid,ic);
    for(const [x,y] of ic.cells){
      const out=x<0||y<0||(g.w!==undefined&&x>=g.w)||(g.h!==undefined&&y>=g.h)||(g.mask&&!g.mask(x,y))||!cellInside(g,x,y);
      if(out)issues.push({level:'error',uid:it.uid,message:'outside the hull at '+x+','+y});
      const k=x+','+y;if(occ.has(k)&&occ.get(k)!==it.uid)issues.push({level:'error',uid:it.uid,message:'overlaps '+occ.get(k)+' at '+k});else occ.set(k,it.uid);
    }
  }
  return {occ,info,issues};
}
// ---- selectors and interactions ----
function matches(sel,r){
  if(!sel)return true;
  const list=(v,x)=>v===undefined||(Array.isArray(v)?v.includes(x):v===x);
  return list(sel.id,r.id)&&list(sel.category,r.category)&&(sel.tag===undefined||(Array.isArray(sel.tag)?sel.tag:[sel.tag]).some(t=>r.tags.includes(t)));
}
const neighbours=[[1,0],[0,1],[-1,0],[0,-1]];
function contacts(aCells,bCells,within=0){
  const bset=new Set(bCells.map(c=>c[0]+','+c[1])),out=[];
  if(within<=1){for(const [x,y] of aCells)for(const [dx,dy] of neighbours)if(bset.has((x+dx)+','+(y+dy)))out.push({from:[x,y],dir:[dx,dy]});return out;}
  let best=Infinity,pair=null;for(const a of aCells)for(const b of bCells){const d=Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]);if(d<best){best=d;pair=[a,b];}}
  if(best<=within&&best>0){const dx=pair[1][0]-pair[0][0],dy=pair[1][1]-pair[0][1];out.push({from:pair[0],dir:Math.abs(dx)>=Math.abs(dy)?[Math.sign(dx),0]:[0,Math.sign(dy)]});}
  return out;
}
function sideRelative(facingRotation,dir){return mod(angleOf(dir)-facingRotation,360);}
function evaluate(layout,cat){
  const {info,issues}=occupancy(layout,cat),items=layout.items||[],out={};
  for(const it of items){const ic=info.get(it.uid);if(ic)out[it.uid]={resolved:ic.resolved,stats:{...ic.resolved.stats},add:{},mul:{},applied:[]};}
  // Exterior parts (tag 'exterior', e.g. radiators) only work through cells that touch open space: cooling scales with the exposed share.
  for(const it of items){const o=out[it.uid];if(!o||!(o.resolved.tags||[]).includes('exterior'))continue;
    const ic=info.get(it.uid),share=ic.cells.length?ic.cells.filter(([cx,cy])=>exposed(layout.grid||{},cx,cy)).length/ic.cells.length:0;
    o.exposure=share;if(o.stats.cooling!==undefined)o.stats.cooling*=share;o.applied.push({rule:'exterior',note:share>0?Math.round(share*100)+'% of the part touches open space':'buried inside the hull: does nothing'});}
  const rules=cat.data.interactions.filter(r=>r.enabled!==false);
  for(const rule of rules){
    const when=rule.when||{},within=when.within??1,perTarget=new Map();
    for(const a of items){
      const ia=info.get(a.uid);if(!ia||!matches(when.source,ia.resolved))continue;
      for(const b of items){
        if(a.uid===b.uid)continue;const ib=info.get(b.uid);if(!ib||!matches(when.target,ib.resolved))continue;
        let cs=contacts(ia.cells,ib.cells,within);
        if(when.side){
          const want=SIDES[when.side.is];
          cs=cs.filter(c=>when.side.of==='target'?sideRelative(b.rotation||0,[-c.dir[0],-c.dir[1]])===want:sideRelative(a.rotation||0,c.dir)===want);
        }
        if(!cs.length)continue;
        const n=rule.effect.perContact?cs.length:1;
        const sizeMul=rule.effect.sizeScale==='linear'?ia.resolved.area**.5:rule.effect.sizeScale==='area'?ia.resolved.area:1;
        const value=rule.effect.value*(1+(rule.effect.rankScale||0)*(a.rank||0))*sizeMul*n;
        for(const who of (rule.effect.to==='source'?[a]:rule.effect.to==='both'?[a,b]:[b])){
          const key=who.uid+'|'+rule.effect.stat,cur=perTarget.get(key)||[];cur.push({value,from:a.uid,who:who.uid});perTarget.set(key,cur);
        }
      }
    }
    for(const [key,list] of perTarget){
      const stack=rule.effect.stack||'sum',chosen=stack==='max'?[list.reduce((m,x)=>Math.abs(x.value)>Math.abs(m.value)?x:m)]:stack==='once'?[list[0]]:list;
      for(const c of chosen){const o=out[c.who];if(!o)continue;(rule.effect.op==='mul'?o.mul:o.add)[rule.effect.stat]=((rule.effect.op==='mul'?o.mul:o.add)[rule.effect.stat]||0)+c.value;o.applied.push({rule:rule.id,name:rule.name||rule.id,from:c.from,stat:rule.effect.stat,op:rule.effect.op||'add',value:c.value,kind:rule.kind||(c.value>=0?'boon':'nerf')});}
    }
  }
  for(const o of Object.values(out))for(const stat of new Set([...Object.keys(o.add),...Object.keys(o.mul)]))o.stats[stat]=((o.stats[stat]||0)+(o.add[stat]||0))*(1+(o.mul[stat]||0));
  return {items:out,issues};
}
// ---- battle fit (build 41): the part of the layout that reaches battle ----
// speed = engine thrust after neighbour pros and cons / before them; fire = weapon fire rate after / before; armor = damage taken
// (part hp before / after, 0.6 to 1.4). 1 when the layout has no
// engines (or no weapons). Kept between 0.5 and 1.6, rounded to thousandths so every machine agrees.
function fit(layout,cat){
  const ev=evaluate(layout,cat);let tb=0,te=0,fb=0,fe=0,hb=0,he=0;
  for(const o of Object.values(ev.items)){const b=o.resolved.stats||{},e=o.stats||{};if((b.thrust||0)>0){tb+=b.thrust;te+=e.thrust||0;}if((b.fireRate||0)>0){fb+=b.fireRate;fe+=e.fireRate||0;}if((b.hp||0)>0){hb+=b.hp;he+=e.hp||0;}}
  const c=(v,lo=0.5,hi=1.6)=>Math.round(Math.max(lo,Math.min(hi,v))*1000)/1000;
  // armour (build 44): damage taken from shots = part hit points before neighbour effects / after them (tougher layout, less damage)
  return {speed:tb>0?c(te/tb):1,fire:fb>0?c(fe/fb):1,armor:he>0?c(hb/he,0.6,1.4):1};
}
// ---- interior access (corridors, hatches, bulkheads) ----
const rot=(edge,r)=>['N','E','S','W'][(['N','E','S','W'].indexOf(edge)+mod(r,360)/90)%4];
const opposite=e=>rot(e,180),EDGE_DIR={N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]};
function tilePorts(tile,rotation){return (tile.ports||[]).map(p=>({...p,edge:rot(p.edge,rotation||0)}));}
function walkableTiles(layout,cat,actor){
  const act=typeof actor==='string'?cat.actor(actor):actor,need=act?.needs??0,tiles=new Map();
  for(const it of layout.items||[]){
    const t=cat.structureTile(it.type);if(!t||t.walkable===false||t.gate==='closed'||it.state==='closed')continue;
    const clear=cat.lengthAt(t.clear??1,it.size??0);if(clear+1e-9<need)continue;
    tiles.set(it.x+','+it.y,{it,ports:tilePorts(t,it.rotation)});
  }
  return tiles;
}
// Cells a given actor can walk to from a start cell, following matching ports between neighbouring tiles.
function reach(layout,cat,start,actor){
  const tiles=walkableTiles(layout,cat,actor),seen=new Set(),q=[];const k=(x,y)=>x+','+y;
  if(tiles.has(k(...start))){seen.add(k(...start));q.push(start);}
  while(q.length){
    const [x,y]=q.shift(),here=tiles.get(k(x,y));
    for(const p of here.ports){
      const [dx,dy]=EDGE_DIR[p.edge],nx=x+dx,ny=y+dy,there=tiles.get(k(nx,ny));if(!there||seen.has(k(nx,ny)))continue;
      if(there.ports.some(q2=>q2.edge===opposite(p.edge)&&q2.system===p.system)){seen.add(k(nx,ny));q.push([nx,ny]);}
    }
  }
  return seen;
}
// Can this actor get next to a component to service it, starting from `root`? (A reactor buried behind equipment with no corridor is unreachable.)
function serviceAccess(layout,cat,uid,actor,root){
  const {info}=occupancy(layout,cat),ic=info.get(uid);if(!ic)return {reachable:false,reason:'unknown component'};
  const seen=reach(layout,cat,root,actor);
  const own=new Set(ic.cells.map(c=>c[0]+','+c[1]));
  for(const [x,y] of ic.cells)for(const [dx,dy] of neighbours){const k=(x+dx)+','+(y+dy);if(!own.has(k)&&seen.has(k))return {reachable:true,via:k};}
  return {reachable:false,reason:seen.size?'no walkable tile next to it that this actor can reach':'the starting cell is not walkable for this actor'};
}
// ---- directional damage ----
// A hit arrives from an angle relative to the hull's front (0 front, 90 right, 180 rear, 270 left) and travels inward cell by cell.
// Every component on the path soaks some energy and takes damage; nothing outside the owner needs to know the interior.
function applyHit(layout,cat,hit){
  const {info,occ}=occupancy(layout,cat),g=layout.grid||{},front=ANGLE[g.front||'E'],W=g.w,H=g.h;
  const rel=mod((hit.angle||0)+front,360),entry=rel===0?'E':rel===90?'S':rel===180?'W':rel===270?'N':null;
  const rad=((rel)*Math.PI)/180,sx=Math.cos(rad),sy=Math.sin(rad); // direction FROM the centre TO where the hit arrives
  const cx=(W-1)/2,cy=(H-1)/2,lane=hit.lane??0.5,travel=[-sx,-sy];
  // start just outside the hull edge on the arrival side, offset across by lane
  const R=Math.hypot(W,H),px=cx+sx*R,py=cy+sy*R,perp=[-sy,sx],off=(lane-0.5)*(Math.abs(sx)>Math.abs(sy)?H:W);
  let x=px+perp[0]*off,y=py+perp[1]*off,remaining=hit.energy,path=[],seen=new Set(),hits=[];
  const step=0.25,empty=hit.emptyLoss??0;
  for(let i=0;i<Math.ceil(2*R/step)&&remaining>0;i++){
    x+=travel[0]*step;y+=travel[1]*step;const cxl=Math.round(x),cyl=Math.round(y),k=cxl+','+cyl;
    if(cxl<0||cyl<0||cxl>=W||cyl>=H){if(path.length)break;continue;}
    if(seen.has(k))continue;seen.add(k);path.push([cxl,cyl]);
    const uid=occ.get(k);
    if(!uid){remaining-=empty;continue;}
    const it=layout.items.find(i2=>i2.uid===uid),r=info.get(uid).resolved;
    const hp=(it.overrides?.hp??r.stats.hp??10),soak=(r.stats.soak??hp*0.5),taken=Math.min(remaining,Math.max(0,hp-(it.damage||0)));
    // damage is shared across the component's cells: a hit lands on one cell of a larger component
    const perCell=taken/Math.max(1,info.get(uid).cells.length)*(hit.cellFocus??Math.min(info.get(uid).cells.length,1));
    const prev=hits.find(h=>h.uid===uid);if(prev){prev.damage+=perCell;}else hits.push({uid,damage:perCell});
    remaining-=Math.max(soak/Math.max(1,info.get(uid).cells.length),perCell);
  }
  const damaged=Object.fromEntries(hits.map(h=>[h.uid,Math.round(h.damage*1000)/1000]));
  return {entry,hits,path,remaining:Math.max(0,remaining),layout:hit.apply?{...layout,items:layout.items.map(i2=>damaged[i2.uid]?{...i2,damage:(i2.damage||0)+damaged[i2.uid]}:i2)}:layout};
}
// First free place for an item (scanning rows, trying the given rotations); null when it does not fit anywhere.
function findPlacement(layout,cat,item,rotations=[0,90,180,270]){
  const g=layout.grid||{},W=g.w||0,H=g.h||0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(const rotation of rotations){
    const trial={...layout,items:[...(layout.items||[]),{...item,uid:item.uid||'__try',x,y,rotation}]};
    if(!occupancy(trial,cat).issues.some(i=>i.level==='error'))return {x,y,rotation};
  }
  return null;
}
// Total output of everything installed, after neighbour pros and cons. Each stat is summed unless the catalogue says to average it
// (`defaults.aggregate`), so rates such as charge speed average while capacities and power add up.
function totals(layout,cat){
  const ev=evaluate(layout,cat),agg=cat.data.defaults?.aggregate||{},acc={},byCategory={};
  for(const o of Object.values(ev.items)){
    byCategory[o.resolved.category]=(byCategory[o.resolved.category]||0)+1;
    for(const [k,v] of Object.entries(o.stats)){if(!Number.isFinite(v))continue;const a=acc[k]||(acc[k]={sum:0,n:0,min:Infinity,max:-Infinity});a.sum+=v;a.n++;a.min=Math.min(a.min,v);a.max=Math.max(a.max,v);}
  }
  const stats={};for(const [k,a] of Object.entries(acc)){const mode=agg[k]||agg.default||'sum';stats[k]={total:mode==='mean'?a.sum/a.n:mode==='max'?a.max:mode==='min'?a.min:a.sum,mode,parts:a.n};}
  return {stats,byCategory,parts:Object.keys(ev.items).length,issues:ev.issues,items:ev.items};
}
// Automation (owner 2026-12-07): a sub-AI module that touches a station runs it, but only if it is wired back to a
// master AI core through data cables laid edge to edge (sub-AI modules also pass the link on). Every AI part on the way
// loses efficiency per status level (heat, radiation, damage: shared/components/status.js, all data). A link is only as
// good as its weakest part: quality = automation.quality x the lowest efficiency on the best path to a master core.
// extra = live status levels from battle or weather ({ship:{radiation:2}, parts:{uid:{heat:1}}}).
const Status=()=>(typeof require==='function'?require('./status.js'):globalThis.AmannStatus);
function automation(layout,cat,extra={}){
  const St=Status(),api={itemCells,contacts};
  const items=(layout.items||[]).map(it=>({it,ic:itemCells(layout,cat,it)})).filter(x=>x.ic);
  const def=cat.data.defaults?.automation||{},base=def.quality??0.6,floor=def.minQuality??0.2;
  const lv=St.levels(layout,cat,api,extra),tags=x=>x.ic.resolved.tags||[];
  const eff=x=>St.efficiency(x.ic.resolved.type?.sensitivity,lv[x.it.uid]);
  const touch=(a,b)=>contacts(a.ic.cells,b.ic.cells).length>0;
  const net=items.filter(x=>tags(x).some(t=>t==='ai-master'||t==='ai-sub'||t==='ai-cable'));
  const parts={};for(const x of net)parts[x.it.uid]={type:x.it.type,levels:lv[x.it.uid],...eff(x)};
  // widest path: each part keeps the best "weakest link" efficiency it can reach a master core through
  const best=new Map(),masters=net.filter(x=>tags(x).includes('ai-master'));
  for(const m of masters)best.set(m.it.uid,parts[m.it.uid].value);
  for(let changed=true;changed;){changed=false;for(const a of net){if(!best.has(a.it.uid))continue;for(const b of net){if(tags(b).includes('ai-master')||!touch(a,b))continue;const v=Math.min(best.get(a.it.uid),parts[b.it.uid].value);if(v>(best.get(b.it.uid)??-1)){best.set(b.it.uid,v);changed=true;}}}}
  // each sub-AI plugs into ONE station: the first station (by uid) it touches; touching more is a warning
  const stationsList=items.filter(x=>x.ic.resolved.type?.station?.role).sort((a,b)=>a.it.uid<b.it.uid?-1:1),plug=new Map(),issues=[];
  for(const sub of net){if(!tags(sub).includes('ai-sub'))continue;const t=stationsList.filter(st=>touch(sub,st));if(t.length){plug.set(sub.it.uid,t[0].it.uid);if(t.length>1)issues.push({level:'warn',uid:sub.it.uid,message:'Sub-AI module touches '+t.length+' stations; it runs only '+t[0].it.uid});}}
  const stations={};
  for(const st of items){const role=st.ic.resolved.type?.station?.role;if(!role)continue;let pick=null;
    for(const sub of net){if(plug.get(sub.it.uid)!==st.it.uid)continue;const wired=best.has(sub.it.uid),quality=wired?Math.round(base*best.get(sub.it.uid)*1000)/1000:0;if(!pick||quality>pick.quality)pick={sub:sub.it.uid,wired,quality};}
    const automated=!!pick&&pick.wired&&pick.quality>=floor;
    stations[st.it.uid]={role,automated,quality:automated?pick.quality:0,sub:pick?.sub||null};
    if(pick&&!pick.wired)issues.push({level:'warn',uid:pick.sub,message:'Sub-AI module is not wired to a master AI core'});
    else if(pick&&!automated){const worst=Object.entries(parts[pick.sub].loss).sort((a,b)=>b[1]-a[1])[0];issues.push({level:'warn',uid:pick.sub,message:'Sub-AI module is too degraded to run its station'+(worst?' ('+worst[0]+')':'')});}}
  for(const sub of net)if(tags(sub).includes('ai-sub')&&!plug.has(sub.it.uid))issues.push({level:'warn',uid:sub.it.uid,message:'Sub-AI module is not plugged into a station'});
  return {masters:masters.map(m=>({uid:m.it.uid,quality:parts[m.it.uid].value})),stations,parts,issues};
}
// ---- operations in battle (build 46): who runs each station, and what that does ----
// Section 1 of docs/STATIONS_IN_BATTLE_DESIGN_2026-12-07.md. tier 0 (small): every role counts as 1, nothing changes. tier 1 (medium): every
// module always works; a station adds its own boost (from the station type's data) scaled by the quality q of whoever runs it. tier 2
// (large): a role also needs someone: crew (q 1), automation (q = Layout.automation, at most 0.6 x AI efficiency) or nobody (q 0).
// A role with no station on the ship is not touched. Pure functions over plain data, so the battle only reads the answer.
const ROLE_FIELDS={pilot:'thrust',gunner:'fireRate',command:'range',engineer:'throughput',hangar:'capacity'}; // role -> the boosted stat that reaches battle
const stationTypes=new WeakMap();
function stationOfType(cat,type){let m=stationTypes.get(cat);if(!m){m=new Map();for(const t of cat.data.types)if(t.station&&t.station.role)m.set(t.id,t.station);stationTypes.set(cat,m);}return m.get(type)||null;}
// operations(layout, cat, {tier, crew:{stationUid:who}, extra}) -> {tier, st:stations on the ship, roles:{role:{q, src:'crew'|'ai'|'none', uid, type}}}
function operations(layout,cat,{tier=0,crew={},extra={}}={}){
  const stations=(layout.items||[]).filter(it=>stationOfType(cat,it.type)),out={tier,st:stations.length,roles:{}};
  if(!tier||!stations.length)return out;
  const cq=v=>typeof v==='object'&&v!==null?(Number(v.q)||0):(v?1:0); // a crew value is {seat,q} (build 53) or any truthy value (q 1)
  const open=stations.some(it=>!(cq(crew[it.uid])>=1)),auto=open?automation(layout,cat,extra).stations:{};
  for(const it of stations){
    const role=stationOfType(cat,it.type).role,a=auto[it.uid],cqv=cq(crew[it.uid]),aq=a&&a.automated?a.quality:0,c=cqv>0&&cqv>=aq,q=Math.max(cqv,aq),src=c?'crew':q>0?'ai':'none',cur=out.roles[role];
    if(!cur||q>cur.q)out.roles[role]={q,src,uid:it.uid,type:it.type};
  }
  return out;
}
// battleFit(fit, ops, cat, rules) -> the fit with every role's effect folded in. Returns the same object when nothing changes. Fields that
// would be 1 are left out (a missing field means 1): speed, fire, armor, turn, lockCap, lockRate, traverse, battery, hangar. rules = the
// battle tunables (engineCripple, hangarCripple, bridgeLockCap, bridgeTurn), so "nobody there" means "as if that part were knocked out".
function battleFit(fit,ops,cat,rules={}){
  if(!ops||!ops.tier||!ops.roles||!Object.keys(ops.roles).length)return fit;
  const R={engineCripple:rules.engineCripple??0.5,hangarCripple:rules.hangarCripple??0.5,bridgeLockCap:rules.bridgeLockCap??0.3,bridgeTurn:rules.bridgeTurn??0.4};
  const big=ops.tier>=2,out={...fit},r3=v=>Math.round(v*1000)/1000,lerp=(lo,q)=>lo+(1-lo)*q;
  const set=(k,v)=>{v=r3(v);if(v!==1||k in fit)out[k]=v;};
  for(const [role,o] of Object.entries(ops.roles)){
    const q=o.q,st=stationOfType(cat,o.type),b=(st&&(st.boosts||[]).find(x=>x.stat===ROLE_FIELDS[role]))?.mul||0,plus=1+b*q;
    if(role==='pilot'){const f=big?lerp(R.engineCripple,q):1;set('speed',(fit.speed??1)*f*plus);if(big)set('turn',f);}
    else if(role==='gunner'){set('fire',(fit.fire??1)*(big?q:1)*plus);if(big){set('lockCap',lerp(R.bridgeLockCap,q));set('traverse',lerp(R.bridgeTurn,q));}}
    else if(role==='command')set('lockRate',(big?q:1)*plus);
    else if(role==='engineer'){set('battery',(big?q:1)*plus);if(big)set('armor',(fit.armor??1)*(1+0.25*(1-q)));}
    else if(role==='hangar')set('hangar',big&&q===0?0:(big?lerp(R.hangarCripple,q):1)*plus);
  }
  return Object.keys(out).length===Object.keys(fit).length&&Object.keys(out).every(k=>out[k]===fit[k])?fit:out;
}
return {gridMap,exposed,occupancy,evaluate,fit,automation,operations,battleFit,stationOfType,reach,serviceAccess,applyHit,itemCells,matches,contacts,findPlacement,totals,cellInside,SIDES};
});
