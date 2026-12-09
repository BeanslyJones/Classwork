'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {mkdtempSync,rmSync}=require('node:fs'),{join}=require('node:path'),{tmpdir}=require('node:os');
const {InventoryStore}=require('./store'),{PersistentMissions}=require('./mission');
function setup(t){
 const dir=mkdtempSync(join(tmpdir(),'aa-r13-orbit-')),file=join(dir,'database.sqlite');
 let db=new InventoryStore(file),missions=new PersistentMissions(db);
 t.after(()=>{db.close();rmSync(dir,{recursive:true,force:true});});
 db.provision('station',{playerId:'pilot',name:'Pilot',containerId:'station'});
 db.provision('hold',{playerId:'pilot',name:'Pilot',containerId:'hold',kind:'hold',capacity:72});
 db.grant('fighter',{itemId:'fighter',definitionId:'fighter',ownerId:'pilot',containerId:'hold',unitMass:8});
 db.grant('harvester',{itemId:'harvester',definitionId:'harvester',ownerId:'pilot',containerId:'hold',unitMass:11});
 const start=()=>missions.start('start','pilot',{missionId:'orbit1',sourceId:'hold',returnId:'station',placements:[{itemId:'fighter',x:0,y:0,expectedRevision:0},{itemId:'harvester',x:4,y:0,expectedRevision:0}],seed:33});
 const state=()=>missions.state('pilot','orbit1');
 const command=(name,args={},id)=>missions.command(id||('c-'+state().revision),'pilot','orbit1',state().revision,name,args);
 const reopen=()=>{db.close();db=new InventoryStore(file);missions=new PersistentMissions(db);};
 return {start,state,command,reopen,get db(){return db;},get missions(){return missions;}};
}
test('R13: saved target, advance, auto-align and entry survive DB restart',t=>{
 const a=setup(t);a.start();a.command('choose',{lat:0.1,lon:2.2});
 assert.ok(Math.abs(a.state().snapshot.target.lon-2.2)<1e-10);
 a.command('orbit.advance');assert.equal(a.state().snapshot.tick,300);
 a.reopen();const before=a.state().snapshot.tick;
 a.command('orbit.align');assert.ok(a.state().snapshot.tick>=before);
 assert.ok(Math.abs(a.state().snapshot.alignment)<=0.26);
 const rev=a.state().revision;
 a.reopen();assert.equal(a.state().revision,rev);
 a.command('drop');assert.equal(a.state().snapshot.phase,'descent');
 assert.throws(()=>a.command('orbit.advance'),/only in orbit/);
});
test('R13: commands enforce idempotency, revision and phase; old raw tick still forbidden',t=>{
 const a=setup(t);a.start();
 const before=a.state();assert.throws(()=>a.command('advance',{steps:4500}),/Unknown mission command/);
 assert.equal(a.state().revision,before.revision);
 const revision=a.state().revision;
 const after=a.command('orbit.advance',{},'once');
 const retry=a.missions.command('once','pilot','orbit1',revision,'orbit.advance',{});assert.deepEqual(retry,after);
 assert.equal(a.state().snapshot.tick,300);
 assert.throws(()=>a.db.transfer('steal','pilot',{itemId:'fighter',fromContainerId:'hold',toContainerId:'station',expectedRevision:0}),/reserved/);
 assert.throws(()=>a.command('drop'),/Outside launch window/);
 assert.equal(a.state().snapshot.phase,'orbit');
});

test('R13: atomic auto-align and launch cannot miss the closing orbital window',t=>{
 const a=setup(t);a.start();a.command('choose',{lat:.2,lon:-2.6});
 a.command('orbit.launch');assert.equal(a.state().snapshot.phase,'descent');
 assert.equal(a.state().snapshot.orbitalEnergy,92);
 assert.throws(()=>a.command('orbit.launch'),/only in orbit/);
});
