// Component catalogue framework: layered, additive "packs" merged in order into one catalogue.
// Nothing here fixes a number of rarity levels, size classes, grid sizes, stats or rules: they are all data. A later pack can add
// entries above, below or between existing ones, patch any value (pros, cons, interactions) or remove an entry.
(function(root,factory){const api=factory(root.AmannScale||(typeof require==='function'?require('./scale.js'):null));if(typeof module==='object'&&module.exports)module.exports=api;else root.AmannCatalogue=api;})(typeof globalThis!=='undefined'?globalThis:this,function(S){
'use strict';
const clone=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x));
const isObj=x=>x&&typeof x==='object'&&!Array.isArray(x);
function deepMerge(a,b){if(!isObj(a)||!isObj(b))return clone(b);const out={...clone(a)};for(const k of Object.keys(b))out[k]=isObj(b[k])&&isObj(out[k])?deepMerge(out[k],b[k]):clone(b[k]);return out;}
// Lists of records keyed by id. Entry forms in a later pack:  {id,...} replaces;  {id,$merge:true,...} deep-merges into the existing one;
// {id,$remove:true} removes it.
function mergeList(list,incoming){
  const out=new Map((list||[]).map(x=>[x.id,x]));
  for(const e of incoming||[]){
    if(e.$remove){out.delete(e.id);continue;}
    const {$merge,...rest}=e;
    out.set(e.id,$merge&&out.has(e.id)?deepMerge(out.get(e.id),rest):rest);
  }
  return [...out.values()];
}
function mergeScale(base,add){
  if(!add)return base;
  const out={...(base||{}),...Object.fromEntries(Object.entries(add).filter(([k])=>k!=='anchors'))};
  out.anchors=S.sortedAnchors({anchors:mergeList(base?.anchors,add.anchors)});
  return out;
}
const LISTS=['types','interactions','structure','hangars','actors','hulls','loadouts','lootTables','conditionRules'];
function mergePacks(packs){
  const cat={scales:{},defaults:{},descriptions:{},art:{},packs:[]};for(const l of LISTS)cat[l]=[];
  for(const p of packs){
    cat.packs.push({id:p.id,version:p.version});
    for(const [name,sc] of Object.entries(p.scales||{}))cat.scales[name]=mergeScale(cat.scales[name],sc);
    for(const l of LISTS)cat[l]=mergeList(cat[l],p[l]);
    cat.defaults=deepMerge(cat.defaults,p.defaults||{});
    Object.assign(cat.descriptions,p.descriptions||{});
    cat.art=deepMerge(cat.art,p.art||{});
  }
  return cat;
}
// Validation reports problems; it never rejects a value for being "too big" or "too small".
function validate(cat,manifestIds){
  const issues=[],seen=new Set(),add=(level,path,message)=>issues.push({level,path,message});
  for(const l of LISTS)for(const e of cat[l]){const k=l+':'+e.id;if(typeof e.id!=='string'||!e.id)add('error',l,'entry without an id');else if(seen.has(k))add('error',l+'.'+e.id,'duplicate id');seen.add(k);}
  for(const [n,sc] of Object.entries(cat.scales)){
    const ids=new Set(),ranks=new Set();
    for(const a of sc.anchors||[]){if(!Number.isFinite(a.rank))add('error','scales.'+n+'.'+a.id,'rank must be a number');if(ids.has(a.id))add('error','scales.'+n,'duplicate anchor '+a.id);ids.add(a.id);if(ranks.has(a.rank))add('warn','scales.'+n,'two anchors share rank '+a.rank);ranks.add(a.rank);}
  }
  for(const w of S.stepWarnings(cat.scales.size||{}))add('warn','scales.size.'+w.anchor,'size step x'+w.factor+' '+w.note);
  for(const t of cat.types){
    if(manifestIds&&t.art&&!manifestIds.has(t.art))add('warn','types.'+t.id,'art id "'+t.art+'" is not in the art manifest');
    for(const [k,v] of Object.entries(t.stats||{}))if(!Number.isFinite(v.value))add('error','types.'+t.id+'.stats.'+k,'value must be a number');
    if(t.footprint&&!Array.isArray(t.footprint)&&!(t.footprint.w>0&&t.footprint.h>0))add('error','types.'+t.id,'footprint needs cells or w and h');
  }
  for(const r of cat.interactions){if(!r.effect||!r.effect.stat||!Number.isFinite(r.effect.value))add('error','interactions.'+r.id,'effect needs stat and a numeric value');}
  return issues;
}
// ---- footprints ----
function cellsOfFootprint(fp){if(Array.isArray(fp))return fp.map(c=>[c[0],c[1]]);if(fp&&fp.w>0&&fp.h>0){const out=[];for(let y=0;y<fp.h;y++)for(let x=0;x<fp.w;x++)out.push([x,y]);return out;}return [[0,0]];}
function normalize(cells){const mx=Math.min(...cells.map(c=>c[0])),my=Math.min(...cells.map(c=>c[1]));return cells.map(c=>[c[0]-mx,c[1]-my]);}
// Rotation is in 90 degree steps, clockwise, grid y pointing down.
function rotateCells(cells,rotation){let out=cells.map(c=>[c[0],c[1]]);for(let i=0;i<((rotation/90)%4+4)%4;i++)out=out.map(([x,y])=>[-y,x]);return normalize(out);}
// Scale a footprint so its AREA is about `factor` times larger: every cell becomes a block of about sqrt(factor) cells a side.
function scaleCells(cells,factor){
  if(Math.abs(factor-1)<1e-9)return cells.map(c=>[c[0],c[1]]);
  const s=Math.sqrt(factor),set=new Set(cells.map(c=>c[0]+','+c[1])),W=Math.max(...cells.map(c=>c[0]))+1,H=Math.max(...cells.map(c=>c[1]))+1;
  // Owner 2026-12-05: shapes come from the art. Every shape keeps its proportions at every ship size: each side times sqrt(area factor).
  // Every shape (a rectangle, an L, a cross) is stretched the same way, so an L stays an L.
  {const tw=Math.max(1,Math.round(W*s)),th=Math.max(1,Math.round(H*s)),out=[];for(let y=0;y<th;y++)for(let x=0;x<tw;x++)if(set.has(Math.min(W-1,Math.floor(x*W/tw))+','+Math.min(H-1,Math.floor(y*H/th))))out.push([x,y]);if(out.length)return out;}
  const target=cells.length*factor,build=(tw,th)=>{const out=[];for(let y=0;y<th;y++)for(let x=0;x<tw;x++)if(set.has(Math.min(W-1,Math.floor(x*W/tw))+','+Math.min(H-1,Math.floor(y*H/th))))out.push([x,y]);return out;};
  // try the neighbouring whole sizes and keep the one whose cell count is closest to the wanted area
  let best=null;
  for(const tw of new Set([Math.max(1,Math.floor(W*s)),Math.max(1,Math.ceil(W*s))]))for(const th of new Set([Math.max(1,Math.floor(H*s)),Math.max(1,Math.ceil(H*s))])){
    const cand=build(tw,th),err=Math.abs(cand.length-target);
    if(!best||err<best.err)best={cand,err};
  }
  return best.cand;
}
const cellsOfFootprintLocal=cellsOfFootprint;
function S_matches(sel,t){if(!sel)return true;const list=(v,x)=>v===undefined||(Array.isArray(v)?v.includes(x):v===x);return list(sel.id,t.id)&&list(sel.category,t.category)&&(sel.tag===undefined||(Array.isArray(sel.tag)?sel.tag:[sel.tag]).some(g=>(t.tags||[]).includes(g)));}
function createCatalogue(packs,options={}){
  const cat=mergePacks(packs),byId=(l)=>new Map(cat[l].map(e=>[e.id,e]));
  const idx={types:byId('types'),hangars:byId('hangars'),structure:byId('structure'),interactions:byId('interactions'),actors:byId('actors'),hulls:byId('hulls'),loadouts:byId('loadouts'),lootTables:byId('lootTables')};
  const rarity=cat.scales.rarity||{anchors:[]},size=cat.scales.size||{anchors:[]};
  const def=cat.defaults||{},statDefault=def.statScaling||{};
  const api={
    data:cat,index:idx,
    validate:()=>validate(cat,options.manifestIds),
    rarity:{colorAt:r=>S.colorAt(rarity,r),nameAt:r=>S.nameAt(rarity,r)},
    sizeFactor:r=>S.areaFactor(size,r),sizeLinear:r=>S.linearFactor(size,r),
    sizeName:r=>S.nameAt(size,r),
    scaleOf:name=>cat.scales[name],
    description:id=>cat.descriptions[id]||idx.types.get(id)?.description||'',
    // A type resolved for a given rarity rank and size rank (both can be any number, including in-between ones).
    resolve(typeId,{rank=0,size:sizeRank=0}={}){
      const t=idx.types.get(typeId);
      if(!t){
        // Interior tiles (corridors, hatches, bulkheads, pipes, conveyors) are placeable one-cell items too.
        const s=idx.structure.get(typeId);if(!s)return null;
        const area=api.sizeFactor(sizeRank)/api.sizeFactor(0),stats={hp:(def.structureStats?.hp??15)*area,mass:(def.structureStats?.mass??1)*area,soak:(s.category==='Bulkheads'?30:0)*area};
        return {id:s.id,name:s.name,category:s.category,tags:['interior',s.category.toLowerCase()],art:s.art||s.id,rank,sizeRank,color:api.rarity.colorAt(rank),rankName:api.rarity.nameAt(rank),sizeName:api.sizeName(sizeRank),stats,cells:[[0,0]],area,description:api.description(s.id),type:s};
      }
      // Owner 2026-12-07 (build 41): parts grow more slowly than the hulls they sit in, so a bigger ship holds MORE parts, not fewer.
      // A part's cells and its per-area stats grow with (hull size factor) ^ partGrowth (data: defaults.partGrowth, 0.5 by default;
      // 1 = the old rule). Total output per ship stays about the same; big ships just get it from more, finer parts.
      const g=def.partGrowth??0.5,area=Math.pow(api.sizeFactor(sizeRank)/api.sizeFactor(t.size?.class??0),g),lin=Math.sqrt(area);
      const stats={};
      for(const [k,v] of Object.entries(t.stats||{})){
        const per=v.per||statDefault[k]||statDefault.default||'flat',sizeMul=per==='area'?area:per==='linear'?lin:1;
        const r=v.rarity||def.rarityEffect?.[k]||def.rarityEffect?.default,rarityMul=r?(r.mode==='add'?1:1+(r.perRank??0)*rank):1;
        stats[k]=r&&r.mode==='add'?v.value*sizeMul+(r.perRank??0)*rank:v.value*sizeMul*rarityMul;
      }
      const cells=scaleCells(cellsOfFootprint(t.footprint),area);
      return {id:t.id,name:t.name,category:t.category,tags:t.tags||[],art:t.art||t.id,rank,sizeRank,color:api.rarity.colorAt(rank),rankName:api.rarity.nameAt(rank),sizeName:api.sizeName(sizeRank),stats,cells,area,description:api.description(t.id),type:t};
    },
    // Hangars. Each has its own authored shape (so small, medium, large and the miner variants look different) but its AREA follows the
    // size scale: a hangar says which other hangar its area derives from and a multiplier (miners: 1.5 x the fighter hangar of the same class).
    hangarAreaAtOwnClass(id,seen=new Set()){
      const h=idx.hangars.get(id);if(!h||seen.has(id))return 0;seen.add(id);
      const own=cellsOfFootprintLocal(h.footprint).length;
      if(!h.area)return own;
      const from=idx.hangars.get(h.area.from);if(!from)return own;
      return api.hangarAreaAtOwnClass(from.id,seen)*(api.sizeFactor(h.size?.class??0)/api.sizeFactor(from.size?.class??0))*(h.area.multiplier??1);
    },
    hangarRootArea(id,seen=new Set()){const h=idx.hangars.get(id);if(!h||seen.has(id))return 1;seen.add(id);return h.area&&idx.hangars.get(h.area.from)?api.hangarRootArea(h.area.from,seen):cellsOfFootprintLocal(h.footprint).length;},
    // A hangar's class is the class of ship it docks, and its size is absolute (cells); pass a size rank only to build it at another class.
    hangar(id,sizeRank){
      const h=idx.hangars.get(id);if(!h)return null;
      if(sizeRank===undefined)sizeRank=h.size?.class??0;
      const authored=cellsOfFootprintLocal(h.footprint),own=api.hangarAreaAtOwnClass(id),atRank=api.sizeFactor(sizeRank)/api.sizeFactor(h.size?.class??0);
      const factor=own/authored.length*atRank,cells=scaleCells(authored,factor),area=own*atRank;
      return {id:h.id,name:h.name,area,cells,doorWidth:(h.door?.width??1)*Math.sqrt(area/api.hangarRootArea(id)),docks:h.docks,sizeName:api.sizeName(sizeRank),
        canDock:shipSizeRank=>shipSizeRank<=sizeRank+(h.docks?.slack??0)};
    },
    loadout:id=>idx.loadouts.get(id)||null,
    // What a part does as its condition (a percentage) falls and when it overheats: the matching rules merged from general to specific
    // (all parts, then category, then tag, then the part's own id). Data only; the simulation reads it.
    conditionFor(t){
      const type=typeof t==='string'?idx.types.get(t):(t&&t.type)||t;if(!type)return null;
      const has=(v,x)=>Array.isArray(v)?v.includes(x):v===x,rank=m=>m.id!==undefined?3:m.tag!==undefined?2:m.category!==undefined?1:0;
      const hit=r=>{const m=r.match||{};return m.id!==undefined?has(m.id,type.id):m.tag!==undefined?(type.tags||[]).some(x=>has(m.tag,x)):m.category!==undefined?has(m.category,type.category):true;};
      return (cat.conditionRules||[]).filter(hit).sort((a,b)=>rank(a.match||{})-rank(b.match||{})).reduce((acc,r)=>{const {match,id,name,notes,...rest}=r;return deepMerge(acc,rest);},{});
    },
    // Hulls: outlines and grids from the old garage. A ship class maps to its default hull; a later pack can add hulls or change the default.
    hull:id=>idx.hulls.get(id)||null,
    hullForClass(cls){return cat.hulls.find(h=>h.class===cls&&h.default!==false)||cat.hulls.find(h=>h.class===cls)||null;},
    hullGrid(id){const h=idx.hulls.get(id);if(!h||!h.grid)return null;return {w:h.grid.w,h:h.grid.h,front:h.grid.front||'E',outline:h.outline||null,...(Number.isFinite(h.grid.cell)?{cell:h.grid.cell}:{})};},
    // Deterministic loot: the same table and seed always give the same part and rank. `seedHex` is any hex digest. Ranks are real
    // numbers (in-between levels included), types are picked by weight among everything matching the entry selectors.
    rollLoot(tableId,seedHex){
      const t=idx.lootTables.get(tableId);if(!t)return null;
      const u=(i)=>parseInt(seedHex.slice(i*8,i*8+8).padEnd(8,'0'),16)/4294967296;
      const pool=[];
      for(const e of t.entries||[])for(const ty of cat.types)if(S_matches(e.match,ty))pool.push({id:ty.id,w:e.weight??1});
      if(!pool.length)return null;
      const total=pool.reduce((n,p)=>n+p.w,0);let pick=u(0)*total,chosen=pool[pool.length-1].id;
      for(const p of pool){if(pick<p.w){chosen=p.id;break;}pick-=p.w;}
      const r=t.rank||{min:0,max:0,bias:1},rank=r.min+(r.max-r.min)*Math.pow(u(1),r.bias??1);
      return {type:chosen,rank:Math.round(rank*1000)/1000};
    },
    structureTile:id=>idx.structure.get(id)||null,
    actor:id=>idx.actors.get(id)||null,
    // Corridor width and other lengths scale linearly with size.
    lengthAt:(base,sizeRank,fromClass=0)=>base*Math.sqrt(api.sizeFactor(sizeRank)/api.sizeFactor(fromClass))
  };
  return api;
}
return {createCatalogue,mergePacks,validate,deepMerge,mergeList,cellsOfFootprint,rotateCells,scaleCells,normalize};
});
