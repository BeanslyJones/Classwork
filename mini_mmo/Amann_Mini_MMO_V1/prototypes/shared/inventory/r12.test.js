'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {mkdtempSync,rmSync}=require('node:fs'),{join}=require('node:path'),{tmpdir}=require('node:os');
const {InventoryStore}=require('./store');
const {PersistentMissions,decode}=require('./mission');
const {sampleWeather}=require('./weather-preview');
const {Mission}=require('../../02-combat/orbital-mission');
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'aa-r12-')),path=join(dir,'db.sqlite');let s=new InventoryStore(path);
 t.after(()=>{s.close();rmSync(dir,{recursive:true,force:true});});
 s.provision('p',{playerId:'pilot',name:'Pilot',containerId:'station'});
 s.provision('h',{playerId:'pilot',name:'Pilot',containerId:'hold',kind:'hold',capacity:72});
 for(const [type,mass] of [['fighter',8],['harvester',11],['energy',3]])s.grant('grant-'+type,{itemId:type,definitionId:type,ownerId:'pilot',containerId:'hold',unitMass:mass});
 return {get s(){return s;},get m(){return new PersistentMissions(s);},reopen(){s.close();s=new InventoryStore(path);},path};
}
function deployed(a){const placement=[['fighter',0],['harvester',4],['energy',7]].map(([itemId,x])=>({itemId,x,y:0,expectedRevision:0}));a.m.start('start','pilot',{missionId:'test',seed:33,sourceId:'hold',returnId:'station',placements:placement});}
test('R12 geographic forecast varies by location; gear mitigates hazards and mission weather persists',t=>{
 const a=fixture(t);deployed(a);const west=a.m.state('pilot','test').weather;
 const row=a.m.row('pilot','test'),m=decode(row.state);m.choose(0,2);a.m.save(row,m);
 const east=a.m.state('pilot','test').weather;
 assert.notEqual(west.zone,east.zone,'different hemispheres can have different radiation types');
 assert.equal(east.source,'deterministic-preview');
 const gear=sampleWeather(33,0,{lon:2,lat:0},{support:true,equipment:true});
 assert.ok(gear.radiationDrain<east.radiationDrain);
 assert.ok(gear.harvestEnergy<=east.harvestEnergy);
 a.reopen();assert.deepEqual(a.m.state('pilot','test').weather,east);
});
test('R12 radiation affects authoritative surface energy and harvest cost, including across restart',t=>{
 const a=fixture(t);deployed(a);
 let row=a.m.row('pilot','test'),m=decode(row.state);m.phase='surface';m.surfaceEnergy=80;a.m.save(row,m);
 const w=a.m.state('pilot','test').weather;
 a.m.advance('test',30);
 let energy=a.m.state('pilot','test').snapshot.surfaceEnergy;
 assert.ok(Math.abs(energy-(80-1*(0.055+w.radiationDrain)))<.00001);
 a.reopen();const rev=a.m.state('pilot','test').revision;
 a.m.command('harvest1','pilot','test',rev,'harvest');
 assert.ok(Math.abs(a.m.state('pilot','test').snapshot.surfaceEnergy-(energy-w.harvestEnergy))<.001);
 const repeat=a.m.command('harvest1','pilot','test',rev,'harvest');
 assert.equal(repeat.snapshot.mined,1,'duplicate must not mine twice');
});
test('R12 station commodity sale is idempotent, owner verified and durable after restart',t=>{
 const a=fixture(t);
 a.s.grant('gcr',{itemId:'crystal0',definitionId:'crystal',ownerId:'pilot',containerId:'station',unitMass:5,quantity:2});
 assert.throws(()=>a.s.sell('no-gear','pilot',{itemId:'fighter',expectedRevision:0}),/station/);
 assert.throws(()=>a.s.sell('no-other','foreign',{itemId:'crystal0',expectedRevision:0}),/Unowned/);
 const sold=a.s.sell('sale1','pilot',{itemId:'crystal0',expectedRevision:0});
 assert.equal(sold.awardedTestCredits,48);assert.equal(sold.testCredits,48);
 assert.deepEqual(a.s.sell('sale1','pilot',{itemId:'crystal0',expectedRevision:0}),sold);
 assert.throws(()=>a.s.sell('sale-again','pilot',{itemId:'crystal0',expectedRevision:0}),/stale/);
 a.reopen();assert.equal(a.s.wallet('pilot').testCredits,48);
 assert.deepEqual(a.s.sell('sale1','pilot',{itemId:'crystal0',expectedRevision:0}),sold);
 assert.equal(a.s.db.prepare('SELECT COUNT(*) AS n FROM items WHERE id=?').get('crystal0').n,0);
});
test('R11 schema 3 upgrades to R12 4 without losing inventory or credit balances',t=>{
 const a=fixture(t);
 a.s.db.exec('PRAGMA user_version=3;');a.reopen();
 assert.equal(a.s.health().schemaVersion,4);
 assert.equal(a.s.inventory('pilot','hold').items.length,3);
 assert.equal(a.s.wallet('pilot').testCredits,0);
});
test('R12 HTTP serves forecast model and never accepts browser-supplied sale price',async t=>{
 const {createPersistentServer}=require('../../02-combat/persistent-server');
 const dir=mkdtempSync(join(tmpdir(),'aa-r12-http-'));let app;
 t.after(async()=>{if(app)await app.close();rmSync(dir,{recursive:true,force:true});});
 app=createPersistentServer(join(dir,'db.sqlite'));
 await new Promise(done=>app.server.listen(0,'127.0.0.1',done));
 const address=()=>`http://127.0.0.1:${app.server.address().port}`;
 const response=await fetch(address()+'/api/state');const cookie=response.headers.get('set-cookie').split(';')[0];
 const state=await response.json();assert.equal(state.wallet.testCredits,0);
 assert.deepEqual(state.station.items.map(i=>i.definition_id).sort(),['equipment','support']);
 const script=await fetch(address()+'/wx-geo-model.js');assert.equal(script.status,200);
 assert.match(await script.text(),/planetAt/);
 app.store.grant('grant-commodity',{itemId:'sellable',definitionId:'crystal',ownerId:state.playerId,containerId:state.playerId+':station',unitMass:5});
 const request={operationId:'sell-unique',itemId:'sellable',expectedRevision:0,unitPrice:999999};
 const post=()=>fetch(address()+'/api/sell',{method:'POST',headers:{Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify(request)});
 const sold=await post();assert.equal(sold.status,200);assert.equal((await sold.json()).wallet.testCredits,24);
 assert.equal((await (await post()).json()).wallet.testCredits,24);
 assert.equal((await fetch(address()+'/api/sell',{method:'POST',headers:{Cookie:cookie,Origin:'http://evil.invalid','Content-Type':'application/json'},body:JSON.stringify(request)})).status,403);
 await app.close();app=createPersistentServer(join(dir,'db.sqlite'));
 await new Promise(done=>app.server.listen(0,'127.0.0.1',done));
 const restored=await (await fetch(address()+'/api/state',{headers:{Cookie:cookie}})).json();
 assert.equal(restored.wallet.testCredits,24);
});
