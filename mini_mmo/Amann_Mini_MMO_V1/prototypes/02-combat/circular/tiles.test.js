'use strict';
// Corridors, doors, hatches and lockers placed in the ship builder: free tiles kept in the ship's own layout, checked on the server.
const test=require('node:test'),assert=require('node:assert/strict');
const {Sim}=require('../sim'),D=require('./deployment'),M=require('./mining'),S=require('./sortie'),I=require('./intake');
const F=require('../../shared/components'),CAT=F.loadCatalogue();
const settings={mode:'circular',seed:73,dropSeats:[0,1],radiation:'uniform-matched-v1',deployment:{version:1,rooksPerPilot:3,unload:'timed'},mining:{version:1},overrides:{tickRate:2}};
function docked(){
 const sim=new Sim(73,{},null,{mode:'circular',dropSeats:[]}),roundId='tiles-test';
 const owners=D.initialize(sim,settings,roundId);sim.enableShard(0,2,owners);M.initialize(sim,settings,roundId);D.beforeStep(sim);D.afterStep(sim);
 M.accept(sim,{roundId,assets:M.fixture(settings,roundId).assets});sim.units[0].state='extracted';sim.sortie.carriers[0].phase='orbit';return sim;
}
const free=(sim,id=0)=>{const L=S.layoutFor(sim,id),g=L.grid;for(let y=0;y<g.h;y++)for(let x=0;x<g.w;x++){const t={grid:g,size:L.size,items:[...L.items,{uid:'t',type:'corridor-straight',x,y,rotation:0,size:L.size}]};if(!F.Layout.occupancy(t,CAT).issues.some(i=>i.level==='error'))return [x,y];}return null;};
const tiles=sim=>S.layoutView(sim,0).items.filter(i=>/^tile:/.test(i.uid));

test('a corridor tile goes into the docked ship\'s layout and shows in the owner\'s view; it can be taken out again',()=>{
 const sim=docked(),[x,y]=free(sim);
 S.command(sim,{type:'placeTile',unit:0,ctl:0,tile:'corridor-straight',x,y,rotation:90});
 assert.deepEqual(tiles(sim).map(t=>[t.type,t.x,t.y,t.rotation]),[['corridor-straight',x,y,90]]);
 S.command(sim,{type:'removeTile',unit:0,ctl:0,uid:tiles(sim)[0].uid});assert.equal(tiles(sim).length,0);
});
test('tiles never overlap a part or each other, and only real tile types are accepted',()=>{
 const sim=docked(),part=S.layoutFor(sim,0).items[0],[x,y]=free(sim);
 S.command(sim,{type:'placeTile',unit:0,ctl:0,tile:'corridor-straight',x:part.x,y:part.y});assert.equal(tiles(sim).length,0,'not on a part');
 S.command(sim,{type:'placeTile',unit:0,ctl:0,tile:'reactor',x,y});assert.equal(tiles(sim).length,0,'parts are not free tiles');
 S.command(sim,{type:'placeTile',unit:0,ctl:0,tile:'corridor-cross',x,y});S.command(sim,{type:'placeTile',unit:0,ctl:0,tile:'corridor-cross',x,y});assert.equal(tiles(sim).length,1,'not on another tile');
});
test('only the owner, only while docked in orbit; parts cannot be removed as tiles',()=>{
 const sim=docked(),[x,y]=free(sim);
 S.command(sim,{type:'placeTile',unit:0,ctl:1,tile:'corridor-straight',x,y});assert.equal(tiles(sim).length,0,'not the owner');
 sim.units[0].state='alive';S.command(sim,{type:'placeTile',unit:0,ctl:0,tile:'corridor-straight',x,y});assert.equal(tiles(sim).length,0,'not in flight');
 sim.units[0].state='extracted';const n=S.layoutView(sim,0).items.length;const part=S.layoutView(sim,0).items.find(i=>!require('../../shared/components/index.js').loadCatalogue().structureTile(i.type));S.command(sim,{type:'removeTile',unit:0,ctl:0,uid:part.uid});assert.equal(S.layoutView(sim,0).items.length,n);
});
test('tile orders are durable (economic) commands with tight limits',()=>{assert.ok(I.isEconomic('placeTile')&&I.isEconomic('removeTile'));});
test('the owner can take up the starter\'s own corridors and lockers, but never a built-in part (build 45)', () => {
  const S = require('./sortie.js');
  const sim = { sortie: { layouts: { 3: { grid: { w: 10, h: 6 }, size: 0, items: [{ uid: 'cor1', type: 'corridor-straight', x: 2, y: 2, rotation: 0, rank: 0 }, { uid: 'bay1', type: 'recharge-bay', x: 5, y: 2, rotation: 0, rank: 0 }] } } },
    units: { 3: { id: 3, owner: 'kurt', state: 'extracted' } }, shardOwns: () => true };
  S.command(sim, { type: 'removeTile', unit: 3, uid: 'bay1', ctl: 'kurt' }); assert.equal(sim.sortie.layouts[3].items.length, 2, 'a part stays');
  S.command(sim, { type: 'removeTile', unit: 3, uid: 'cor1', ctl: 'kurt' }); assert.deepEqual(sim.sortie.layouts[3].items.map(i => i.uid), ['bay1'], 'the corridor comes up');
});
