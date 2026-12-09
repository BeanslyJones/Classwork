// STATUS: per-part status levels (heat, radiation, damage, ...) and the efficiency a sensitive part keeps.
// Owner 2026-12-07: "it loses efficiency per status level ... make it scalable and modular". Everything is data:
//  - defaults.statuses.<name> defines a status: where its levels come from. Packs add new statuses without code.
//      sources: [{tag|id|category, level}]  each touching part that matches adds `level` (negative = relief, e.g. cooling)
//      damageStep: n                         one level per n of the part's own damage / hp (0.25 = a level per quarter lost)
//      max: n                                levels are clamped to 0..max (default 5)
//  - a part type's `sensitivity: {<status>: lossPerLevel}` says how much efficiency it loses per level of that status.
//  - live levels from outside the layout (battle heat, weather radiation, EMP) are added through `extra`:
//      extra.ship = {radiation: 2}            every part on the ship
//      extra.parts = {uid: {heat: 1}}         one part
// efficiency = clamp(1 - sum(level x lossPerLevel), 0, 1). Pure functions over plain data, same code in browser and server.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AmannStatus=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const sel=(s,r)=>(s.id===undefined||[].concat(s.id).includes(r.id))&&(s.category===undefined||[].concat(s.category).includes(r.category))&&(s.tag===undefined||[].concat(s.tag).some(t=>(r.tags||[]).includes(t)));
function definitions(cat){return cat.data.defaults?.statuses||{};}
// levels(layout, cat, Layout, extra) -> {uid: {status: level}} for every part in the layout.
function levels(layout,cat,Layout,extra={}){
  const defs=definitions(cat),items=(layout.items||[]),cells=new Map(),res=new Map();
  for(const it of items){const ic=Layout.itemCells(layout,cat,it);if(ic){cells.set(it.uid,ic.cells);res.set(it.uid,ic.resolved);}}
  const out={};
  for(const it of items){if(!cells.has(it.uid))continue;const lv={},r=res.get(it.uid);
    for(const [name,d] of Object.entries(defs)){let n=0;
      if(d.sources)for(const other of items){if(other.uid===it.uid||!cells.has(other.uid))continue;const o=res.get(other.uid);
        for(const s of d.sources)if(sel(s,o)&&Layout.contacts(cells.get(it.uid),cells.get(other.uid)).length)n+=s.level??1;}
      if(d.damageStep>0){const hp=it.overrides?.hp??r.stats.hp??10;n+=Math.floor((it.damage||0)/hp/d.damageStep+1e-9);}
      n+=(extra.ship?.[name]||0)+(extra.parts?.[it.uid]?.[name]||0);
      lv[name]=Math.max(0,Math.min(d.max??5,n));}
    out[it.uid]=lv;}
  return out;
}
// efficiency(sensitivity, levels) -> 0..1, and the loss per status for display.
function efficiency(sensitivity,lv){let loss=0;const by={};for(const [name,per] of Object.entries(sensitivity||{})){const l=(lv?.[name]||0)*per;if(l>0){by[name]=Math.round(l*1000)/1000;loss+=l;}}return {value:Math.round(Math.max(0,Math.min(1,1-loss))*1000)/1000,loss:by};}
return {definitions,levels,efficiency};
});
