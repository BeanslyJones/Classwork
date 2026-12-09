#!/usr/bin/env node
'use strict';
// Imports every ship of the old garage into the component framework as hull data (a pack): the nine game ships (names, roles, blurbs,
// stats and top-down outlines from the combat view) and the five fleet-lab craft (outlines built from their blocks).
// Usage: node tools/import-old-garage.cjs <out-dir>
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),combat=fs.readFileSync(path.join(root,'prototypes/02-combat/combat.html'),'utf8');
const {CLASSES}=require(path.join(root,'prototypes/02-combat/sim.js'));
const B=require(path.join(root,'prototypes/02-combat/modules/fleet-blocks.js'));
const grab=(name)=>{const i=combat.indexOf('const '+name);const j=combat.indexOf('=',i)+1;let depth=0,k=j;for(;k<combat.length;k++){const c=combat[k];if(c==='{'||c==='[')depth++;else if(c==='}'||c===']'){depth--;if(depth===0)break;}}return new Function('return '+combat.slice(j,k+1))();};
const HULLS=grab('HULLS'),INFO=grab('SHIP_INFO'),ORDER=grab('GARAGE_ORDER');
const round=n=>Math.round(n*1000)/1000;
const GRID_PER_UNIT=3.5; // cells per hull-length unit for a size-1 ship; a hull's grid scales by the ship's size
const hulls=[];
for(const key of ORDER){
 const half=HULLS[key],full=half.concat(half.slice().reverse().filter((a,i)=>i>0&&a[1]!==0).map(v=>[v[0],-v[1]]));
 const xs=full.map(p=>p[0]),ys=full.map(p=>p[1]),L=Math.max(...xs)-Math.min(...xs),W=Math.max(...ys)-Math.min(...ys),c=CLASSES[key];
 const size=c.size||1,areaRatio=size*size,sizeRank=round(Math.log(areaRatio)/Math.log(5));
 hulls.push({id:key,name:INFO[key].name,role:INFO[key].role,blurb:INFO[key].blurb,family:'game-ship',class:key,default:true,
  size:{class:Math.max(0,sizeRank)},sizeScale:size,
  outline:[full.map(p=>[round(p[0]),round(p[1])])],length:round(L),width:round(W),
  grid:{w:Math.max(4,Math.round(L*GRID_PER_UNIT*size)),h:Math.max(3,Math.round(W*GRID_PER_UNIT*size)),front:'E'},
  stats:{energyMax:c.energyMax,speed:c.speed,turnRadius:c.turnRadius,cost:c.cost??null,weakPoints:(c.weakPoints||[]).length,battery:c.battery?c.battery.max:0},
  detail:{wings:key!=='missileBoat',canopy:true,engines:(key==='capital'||key==='carrier')?2:2,capital:key==='capital'||key==='carrier'}});
}
// fleet-lab craft: the outline is the union of their blocks' shapes (wedge, wing, engine, circle, rectangle...)
function blockPoly(b,n){const [w,h]=b.size,x=n.x,y=n.y,S=B.PRESETS?1:1;let pts;
 switch(b.draw){case 'wedge':pts=[[-w/2,-h/2],[w/2,0],[-w/2,h/2]];break;
  case 'wing':pts=[[-w/2,-h/2],[w/2,-h*.43],[w*.34,h/2],[-w/2,h*.24]];break;
  case 'engine':pts=[[-w/2,-h*.42],[w*.25,-h/2],[w/2,-h*.27],[w/2,h*.27],[w*.25,h/2],[-w/2,h*.42]];break;
  case 'turret':case 'circle':{const r=Math.min(w,h)*.45;pts=Array.from({length:12},(_,i)=>[Math.cos(i/12*6.2832)*r,Math.sin(i/12*6.2832)*r]);break;}
  case 'clamp':pts=[[-w/2,-h/2],[w/2,-h*.35],[w*.27,-h*.12],[w*.27,h*.12],[w/2,h*.35],[-w/2,h/2]];break;
  default:pts=[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]];}
 return pts.map(p=>[p[0]+x,p[1]+y]);}
for(const [key,preset] of Object.entries(B.PRESETS)){
 const asm=B.makeAssembly(key),polys=asm.nodes.map(n=>blockPoly(B.BLOCKS[n.type],n)),all=polys.flat(),scale=asm.scale||1;
 const xs=all.map(p=>p[0]),ys=all.map(p=>p[1]),L=(Math.max(...xs)-Math.min(...xs))/40,W=(Math.max(...ys)-Math.min(...ys))/40; // 40 block units = 1 hull unit
 const norm=polys.map(poly=>poly.map(p=>[round(p[0]/40),round(p[1]/40)]));
 const sizeScale=preset.hullClass==='capital'?2.2:preset.hullClass==='medium'?1.8:1;
 hulls.push({id:'fleet-'+key,name:preset.name,role:preset.role,blurb:'Fleet lab craft imported from the old garage ('+(preset.hullClass||'small')+' hull).',family:'fleet-lab',class:null,default:false,
  size:{class:Math.max(0,round(Math.log(sizeScale*sizeScale)/Math.log(5)))},sizeScale,outline:norm,length:round(L),width:round(W),
  grid:{w:Math.max(4,Math.round(L*GRID_PER_UNIT*sizeScale)),h:Math.max(3,Math.round(W*GRID_PER_UNIT*sizeScale)),front:'E'},
  detail:{plain:true},hangarSlots:preset.hangarSlots??null});
}
const out=process.argv[2]||'.';fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'core-hulls.pack.json'),JSON.stringify({id:'core-hulls',version:'0.1',notes:'Every ship of the old garage as hull data: top-down outlines (polygons, nose toward +x), names, roles, blurbs, stats and a build grid. Grid size = outline length x cells per unit x the ship size, so bigger ships get proportionally more cells (a capital is about 4.8 times the area of a fighter). Edit or add hulls in a later pack.',defaults:{gridPerUnit:GRID_PER_UNIT},hulls},null,1));
console.log(hulls.map(h=>h.id+' '+h.grid.w+'x'+h.grid.h+' size '+h.size.class).join(', '));
