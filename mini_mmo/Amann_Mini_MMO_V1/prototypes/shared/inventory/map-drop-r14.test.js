'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {mkdtempSync,rmSync}=require('node:fs'),{join}=require('node:path'),{tmpdir}=require('node:os');
const {InventoryStore}=require('./store'),{PersistentMissions}=require('./mission');
function setup(t){
 const dir=mkdtempSync(join(tmpdir(),'aa-r14-')),dbPath=join(dir,'game.sqlite');let store=new InventoryStore(dbPath),missions=new PersistentMissions(store);
 t.after(()=>{store.close();rmSync(dir,{recursive:true,force:true});});
 store.provision('station',{playerId:'pilot',name:'Pilot',containerId:'station'});
 store.provision('hold',{playerId:'pilot',name:'Pilot',containerId:'hold',kind:'hold',capacity:72});
 store.grant('fighter',{itemId:'fighter',definitionId:'fighter',ownerId:'pilot',containerId:'hold',unitMass:8});
 store.grant('harvester',{itemId:'harvester',definitionId:'harvester',ownerId:'pilot',containerId:'hold',unitMass:11});
 const request={missionId:'r14-map',sourceId:'hold',returnId:'station',placements:[{itemId:'fighter',x:0,y:0,expectedRevision:0},{itemId:'harvester',x:4,y:0,expectedRevision:0}],seed:33,dropTarget:{lat:.25,lon:-2.1}};
 const reopen=()=>{store.close();store=new InventoryStore(dbPath);missions=new PersistentMissions(store);};
 return {request,reopen,start:(op='start')=>missions.start(op,'pilot',request),state:()=>missions.state('pilot','r14-map'),command:(a,args,op)=>missions.command(op,'pilot','r14-map',missions.state('pilot','r14-map').revision,a,args),get store(){return store;},get missions(){return missions;}};
}
test('R14 one operation creates owned mission, targets map, and begins descent (persistent)',t=>{
 const a=setup(t);let r=a.start();assert.equal(r.snapshot.phase,'descent');assert.equal(r.snapshot.target.lat,.25);assert.ok(Math.abs(r.snapshot.target.lon+2.1)<1e-9);assert.equal(r.snapshot.orbitalEnergy,92);
 assert.equal(a.store.db.prepare('SELECT COUNT(*) as n FROM reserved_items').get().n,2);
 const repeat=a.start();assert.deepEqual(repeat,r,'same idempotency operation returns identical result');
 a.reopen();r=a.state();assert.equal(r.snapshot.phase,'descent');assert.ok(r.snapshot.descent.duration>0);
 assert.throws(()=>a.command('map.drop',{lat:0,lon:0},'duplicate'),/ready ship/);
 a.missions.advance('r14-map',8);assert.ok(a.state().snapshot.descent.t>0);
 assert.throws(()=>a.store.transfer('illicit','pilot',{itemId:'fighter',fromContainerId:'hold',toContainerId:'station',expectedRevision:0}),/reserved/);
});
test('R14 invalid target does not commit a deployment or reserve inventory',t=>{
 const a=setup(t);for(const target of [null,{lat:100,lon:0},{lat:0,lon:Infinity},{lat:0,lon:4}]){
  a.request.dropTarget=target;assert.throws(()=>a.start('bad-'+String(target?.lat)),/Invalid map target/);
 }
 assert.equal(a.store.db.prepare('SELECT COUNT(*) n FROM deployments').get().n,0);
 assert.equal(a.store.db.prepare('SELECT COUNT(*) n FROM reserved_items').get().n,0);
});
test('R14 legacy orbit mission may enter descent with map click, without alignment',t=>{
 const a=setup(t);delete a.request.dropTarget;a.start();assert.equal(a.state().snapshot.phase,'orbit');
 const s=a.command('map.drop',{lat:-.9,lon:2.4},'drop');assert.equal(s.snapshot.phase,'descent');assert.equal(s.snapshot.target.lat,-.9);
 assert.equal(s.snapshot.orbitalEnergy,92);
 assert.throws(()=>a.command('map.drop',{lat:0,lon:0},'redrop'),/ready ship/);
});
