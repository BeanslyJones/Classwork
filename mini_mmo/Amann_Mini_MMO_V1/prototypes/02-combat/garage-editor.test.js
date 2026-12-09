'use strict';
// The garage editor is a browser file, but its markup builder is a pure function of the catalogue and the layout, so it can be tested here.
const test=require('node:test'),assert=require('node:assert/strict');
const {loadCatalogue,Layout}=require('../shared/components/index.js');
require('./aa-garage-editor.js');
const G=globalThis.AAGarage,cat=loadCatalogue();
const grid=cat.hullGrid('fighter');
const base=(extra=[],ui={})=>({ship:{id:1,name:'Jack'},cat,F:{Layout},parts:[{id:'CP-9',serial:9,type:'capacitor',rank:0,name:'Capacitor'}],ui:{rot:0,...ui},hullId:'fighter',grid:cat.hullGrid('fighter'),size:0,items:extra});
// a mass driver with a capacitor beside it (the capacitor boosts the weapon's fire rate)
const find=()=>{for(let y=1;y<grid.h-1;y++)for(let x=1;x<grid.w-3;x++){const items=[{uid:'a',type:'mass-driver',x,y,rotation:0,rank:0,size:0,serial:1},{uid:'b',type:'capacitor',x:x+1,y,rotation:0,rank:0,size:0,serial:2}];
  const l={grid,size:0,items};if(!Layout.occupancy(l,cat).issues.some(i=>i.level==='error')&&Layout.evaluate(l,cat).items.a.applied.some(a=>a.from==='b'))return items;}return null;};
test('the editor offers every view, drag handles and a legend',()=>{
 const items=find();assert.ok(items,'a position with a neighbour effect exists on the fighter hull');
 const h=G.html(base(items));
 for(const l of ['Parts','Heat','Energy','Armour','Supply','Links'])assert.ok(h.includes('>'+l+'<'),'view button '+l);
 assert.ok(h.includes('data-dragpart'),'parts in storage can be dragged');assert.ok(h.includes('data-dragmove'),'installed parts can be dragged');
 assert.ok(/Drag a part/.test(h));assert.ok(h.includes('aa-garage-hover'));
});
test('each view paints the parts, and the links view draws an arrow from the cause to the part that gets the effect',()=>{
 const items=find();
 const heat=G.html(base(items,{lens:'heat'})),energy=G.html(base(items,{lens:'energy'})),supply=G.html(base(items,{lens:'supply'})),links=G.html(base(items,{lens:'links'})),parts=G.html(base(items,{lens:'parts'}));
 assert.ok(/class="glabel"/.test(heat)&&/Red makes heat/.test(heat));assert.ok(/Green parts make power/.test(energy));assert.ok(/no power|source|fed/.test(supply));
 assert.ok(/<line /.test(links)&&/marker-end="url\(#garrow-g\)"/.test(links),'a green boon arrow');assert.ok(/\+\d+% fire rate/.test(links),'with its size');
 assert.ok(!/class="glink"/.test(parts),'no arrows in the plain view');assert.ok(/class="glink"/.test(links));
});
test('sandbox mode sends draft actions and built-in parts cannot be dragged',()=>{
 const items=[{uid:'k',type:'reactor',x:2,y:3,rotation:0,rank:0,size:0,serial:'k',fixed:true}];
 const d=G.html({...base(items),draft:true,ui:{rot:0,part:'CP-9'}});assert.ok(d.includes('draft.place'));assert.ok(!d.includes('data-dragmove'));
});
test('corridor tiles show their shapes on the builder grid: joined arms green, open ends orange, and the walk view offers boarding',()=>{
 const t=(uid,type,x,y,rotation=0)=>({uid,type,x,y,rotation,rank:0,size:0,fixed:false,tile:true});
 let hx=0;while(!(Layout.cellInside(grid,hx,4)&&Layout.exposed(grid,hx,4)))hx++; // the hatch on the hull skin
 const items=[t('tile:1','eva-hatch',hx,4),t('tile:2','corridor-straight',hx+1,4),t('tile:3','corridor-tee',hx+2,4,180)];
 const h=G.html(base(items));assert.ok(h.includes('aa-tile-shapes'));assert.ok(/#73dcaa/.test(h),'a joined arm');assert.ok(/#ff9a4d/.test(h),'an open end');
 assert.ok(h.includes('data-dragtile'),'the tile palette');
 globalThis.AmannCrew=require('../shared/components/crew.js');const w=G.html(base(items,{lens:'walk'}));assert.ok(w.includes('aa-walk-panel')&&w.includes('data-walk="board"'));
});
test('the editor shows what reaches battle: speed and fire rate from neighbour pros and cons',()=>{
 const h=G.html(base([{uid:'w',type:'mass-driver',x:4,y:4,rotation:0,rank:0,size:0,serial:1},{uid:'c',type:'capacitor',x:3,y:4,rotation:0,rank:0,size:0,serial:2}]));
 assert.ok(h.includes('aa-garage-fit')&&/In battle: speed/.test(h)&&/fire <b class="green">\+\d+%/.test(h));
});
test('the walk view marks parts crew cannot reach for repairs (no corridor beside them that joins a hatch)',()=>{
 globalThis.AmannCrew=require('../shared/components/crew.js');
 const t=(uid,type,x,y,rotation=0)=>({uid,type,x,y,rotation,rank:0,size:0,fixed:false,tile:true});
 let hx=0;while(!(Layout.cellInside(grid,hx,4)&&Layout.exposed(grid,hx,4)))hx++;
 const corridor=[t('tile:1','eva-hatch',hx,4),t('tile:2','corridor-straight',hx+1,4),t('tile:3','corridor-end',hx+2,4)];
 const near={uid:'n',type:'capacitor',x:hx+1,y:5,rotation:0,rank:0,size:0,serial:1};
 let far=null;for(let y=0;y<grid.h&&!far;y++)for(let x=0;x<grid.w&&!far;x++){if(Math.abs(y-4)<2)continue;const it={uid:'f',type:'capacitor',x,y,rotation:0,rank:0,size:0,serial:2};if(!Layout.occupancy({grid,size:0,items:[...corridor,near,it]},cat).issues.some(i=>i.level==='error'))far=it;}
 assert.ok(far);
 assert.ok(/Crew can reach every part/.test(G.html(base([...corridor,near],{lens:'walk'}))));
 assert.ok(/1 part crew cannot reach/.test(G.html(base([...corridor,near,far],{lens:'walk'}))));
});
test('the editor shows automation: stations run by wired sub-AI modules, and why one does not run',()=>{
 const p=(uid,type,x,y,serial)=>({uid,type,x,y,rotation:0,rank:0,size:0,serial});
 const ok=G.html(base([p('m','master-ai-core',3,3,1),p('s','sub-ai-module',5,3,2),p('g','gunner-station',6,3,3)]));
 assert.ok(ok.includes('aa-garage-auto')&&/Automation: <b>1<\/b> of 1 stations run · gunner <b class="green">60%/.test(ok),ok.match(/Automation:[^\n]{0,200}/)?.[0]);
 const lone=G.html(base([p('s','sub-ai-module',5,3,2),p('g','gunner-station',6,3,3)]));
 assert.ok(/no master AI core/.test(lone)&&/not wired to a master AI core/.test(lone));
 assert.ok(!G.html(base([p('g','gunner-station',6,3,3)])).includes('aa-garage-auto'),'no AI parts, no automation line');
});
