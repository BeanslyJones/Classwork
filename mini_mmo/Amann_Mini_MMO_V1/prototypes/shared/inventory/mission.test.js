'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mkdtempSync,rmSync}=require('node:fs');
const {join}=require('node:path');
const {tmpdir}=require('node:os');
const {InventoryStore}=require('./store');
const {PersistentMissions,decode}=require('./mission');
function setup(t){
 const dir=mkdtempSync(join(tmpdir(),'aa-mission-')),path=join(dir,'db.sqlite');
 let store=new InventoryStore(path),missions=new PersistentMissions(store);
 t.after(()=>{store.close();rmSync(dir,{recursive:true,force:true});});
 store.provision('p',{playerId:'pilot',name:'Pilot',containerId:'station'});
 store.provision('h',{playerId:'pilot',name:'Pilot',containerId:'hold',kind:'hold',capacity:72});
 for(const [itemId,definitionId,mass] of [['fighter-1','fighter',8],['miner-1','harvester',11]])store.grant('g-'+itemId,{itemId,definitionId,ownerId:'pilot',containerId:'hold',unitMass:mass});
 const request={missionId:'mission1',sourceId:'hold',returnId:'station',seed:33,placements:[{itemId:'fighter-1',x:0,y:0,expectedRevision:0},{itemId:'miner-1',x:4,y:0,expectedRevision:0}]};
 const api={get s(){return store;},get m(){return missions;},request,reopen(){store.close();store=new InventoryStore(path);missions=new PersistentMissions(store);}};
 return api;
}
function command(a,action,args){const r=a.m.state('pilot','mission1');return a.m.command('cmd-'+r.revision,'pilot','mission1',r.revision,action,args);}
function descend(a){
 for(let i=0;i<1000&&Math.abs(a.m.state('pilot','mission1').snapshot.alignment)>.26;i++)a.m.advance('mission1',8);
 command(a,'drop');let n=0;
 while(a.m.state('pilot','mission1').snapshot.phase==='descent'&&n++<1000){
   const raw=a.s.db.prepare('SELECT state FROM deployments WHERE id=?').get('mission1').state;
   const d=decode(raw).descent;
   const steer=Math.max(-1,Math.min(1,(d.guideAt(d.t+.5)-d.x)*.08-d.vx*.2));
   command(a,'steer',{value:steer});a.m.advance('mission1',8);
   if(n===10)a.reopen();
 }
 assert.equal(a.m.state('pilot','mission1').snapshot.phase,'surface');
}
test('real orbital descent, harvest, extraction and repeated settlement persist',t=>{
 const a=setup(t);a.m.start('start','pilot',a.request);
 assert.throws(()=>a.s.transfer('steal','pilot',{itemId:'fighter-1',fromContainerId:'hold',toContainerId:'station',expectedRevision:0}),/reserved/);
 assert.throws(()=>a.m.settle('early','pilot','mission1'),/Successful extraction/);
 descend(a);command(a,'harvest');command(a,'evacuate');
 for(let i=0;i<200&&a.m.state('pilot','mission1').snapshot.phase==='evac';i++)a.m.advance('mission1',8);
 assert.equal(a.m.state('pilot','mission1').snapshot.phase,'safe');
 a.reopen();a.m.settle('settle','pilot','mission1');a.reopen();
 a.m.settle('settle','pilot','mission1');a.m.settle('settle-again','pilot','mission1');
 const items=a.s.inventory('pilot','station').items;
 assert.equal(items.length,3);assert.equal(items.filter(x=>x.definition_id==='crystal').length,1);
 assert.equal(a.s.inventory('pilot','hold').items.length,0);
 assert.equal(a.s.db.prepare('SELECT COUNT(*) AS n FROM reserved_items').get().n,0);
});
test('duplicate deployment retry is harmless; second deployment and foreign actor denied',t=>{
 const a=setup(t);const first=a.m.start('start','pilot',a.request);
 assert.deepEqual(a.m.start('start','pilot',a.request),first);
 assert.throws(()=>a.m.start('other','pilot',{...a.request,missionId:'mission2'}),/reserved/);
 assert.throws(()=>a.m.state('stranger','mission1'),/unauthorized/);
 assert.throws(()=>a.m.command('bad','pilot','mission1',0,'advance',{steps:10000}),/Unknown/);
});
test('saved descent restores RNG exactly',t=>{
 const a=setup(t);a.m.start('start','pilot',a.request);
 for(let i=0;i<1000&&Math.abs(a.m.state('pilot','mission1').snapshot.alignment)>.26;i++)a.m.advance('mission1',8);
 command(a,'drop');a.m.advance('mission1',8);
 const state=a.s.db.prepare('SELECT state FROM deployments').get().state;
 const continuous=decode(state),restored=decode(JSON.stringify(decode(state)));
 for(let i=0;i<120;i++){continuous.advance(1/30);restored.advance(1/30);}
 assert.deepEqual(continuous.snapshot(),restored.snapshot());
});
test('simulation ticks do not invalidate player command revision',t=>{
 const a=setup(t);a.m.start('start','pilot',a.request);
 const before=a.m.state('pilot','mission1');a.m.advance('mission1',8);
 a.m.command('choose-once','pilot','mission1',before.revision,'choose',{lat:0,lon:0});
 assert.throws(()=>a.m.command('stale','pilot','mission1',before.revision,'choose',{lat:0,lon:1}),/Stale/);
});
test('first extraction claims a wreck once and owner cannot transfer wreck items',t=>{
 const a=setup(t);a.m.start('start','pilot',a.request);descend(a);
 const lost=a.m.abandon('abandon','pilot','mission1');
 assert.throws(()=>a.s.transfer('steal','pilot',{itemId:'fighter-1',fromContainerId:'mission1:wreck-hold',toContainerId:'station',expectedRevision:1}),/wreck/);
 // Two independent recovery missions, positioned at extraction by a server-side fixture.
 for(const who of ['b','c']){
  a.s.provision('p'+who,{playerId:who,name:who,containerId:who+'station'});
  a.s.provision('h'+who,{playerId:who,name:who,containerId:who+'hold',kind:'hold',capacity:72});
  for(const [type,mass] of [['fighter',8],['harvester',11]])a.s.grant('g'+who+type,{itemId:who+type,definitionId:type,ownerId:who,containerId:who+'hold',unitMass:mass});
  a.m.start('start'+who,who,{...a.request,missionId:who,sourceId:who+'hold',returnId:who+'station',placements:[{itemId:who+'fighter',x:0,y:0,expectedRevision:0},{itemId:who+'harvester',x:4,y:0,expectedRevision:0}]});
  const row=a.m.row(who,who),m=decode(row.state);m.phase='surface';a.m.save(row,m);
  a.m.command('recover'+who,who,who,0,'recover',{wreckId:lost.wreckId});
  const next=a.m.row(who,who),safe=decode(next.state);safe.phase='safe';a.m.save(next,safe);
 }
 a.m.settle('settle-b','b','b');a.m.settle('settle-c','c','c');a.reopen();
 assert.equal(a.s.inventory('b','bstation').items.length,4);
 assert.equal(a.s.inventory('c','cstation').items.length,2);
 assert.equal(a.s.db.prepare('SELECT claimed_by FROM wrecks').get().claimed_by,'b');
});
