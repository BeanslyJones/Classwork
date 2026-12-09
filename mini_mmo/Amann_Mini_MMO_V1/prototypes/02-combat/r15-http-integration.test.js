'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {mkdtempSync,rmSync}=require('node:fs'),{join}=require('node:path'),{tmpdir}=require('node:os'),{randomUUID}=require('node:crypto');
const {createPersistentServer}=require('./persistent-server'),{Mission}=require('./orbital-mission');
function cookies(header){return header.split(';')[0];}
test('R15 HTTP local preview: modules, map drop, combat, cross-origin checks, restore',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'aa-r15-http-')),file=join(dir,'state.sqlite');let app=createPersistentServer(file);
 t.after(async()=>{if(app)await app.close();rmSync(dir,{recursive:true,force:true});});
 const listen=async a=>{await new Promise(ok=>a.server.listen(0,'127.0.0.1',ok));return 'http://127.0.0.1:'+a.server.address().port;};
 let root=await listen(app);
 const first=await fetch(root+'/api/state'),cookie=cookies(first.headers.get('set-cookie')),initial=await first.json();
 assert.ok(initial.modules.combat.enabled);assert.equal(initial.battle,null);
 for(const f of ['/','/battle-view.js','/map-drop-view.js','/persistent-ui.js']){
  const page=await fetch(root+f);assert.equal(page.status,200);if(f==='/'){const html=await page.text();assert.match(html,/moduleControls/);assert.match(html,/battle-view\.js/);}
 }
 const post=async(endpoint,body,extra={})=>{const res=await fetch(root+endpoint,{method:'POST',headers:{Cookie:cookie,'Content-Type':'application/json',...extra},body:JSON.stringify({operationId:randomUUID(),...body})});return {status:res.status,body:await res.json()};};
 const off=await post('/api/modules',{flag:'weather',enabled:false});assert.equal(off.status,200);assert.equal(off.body.modules.weather.enabled,false);
 const rejected=await post('/api/modules',{flag:'combat',enabled:false},{Origin:'http://untrusted.example'});assert.equal(rejected.status,403);
 const invalid=await post('/api/modules',{flag:'settlement',enabled:false});assert.equal(invalid.status,400);
 const on=await post('/api/modules',{flag:'weather',enabled:true});assert.equal(on.status,200);
 // Optional market is independently stoppable, without touching inventory ownership.
 const starterCrystalId=initial.playerId+':market-test';
 app.store.grant('grant-market-test',{itemId:starterCrystalId,definitionId:'crystal',ownerId:initial.playerId,containerId:initial.playerId+':station',unitMass:2});
 const marketOff=await post('/api/modules',{flag:'market',enabled:false});assert.equal(marketOff.status,200);
 const saleBlocked=await post('/api/sell',{itemId:starterCrystalId,expectedRevision:0});assert.equal(saleBlocked.status,400);assert.match(saleBlocked.body.error,/disabled/);
 assert.ok(app.store.inventory(initial.playerId,initial.playerId+':station').items.some(i=>i.id===starterCrystalId));
 const marketOn=await post('/api/modules',{flag:'market',enabled:true});assert.equal(marketOn.status,200);
 const draft=new Mission(33),placements=initial.hold.items.map(item=>{const x=draft.hold.firstFit(item.definition_id);return {itemId:item.id,x:x.x,y:x.y,rotation:x.rotation,expectedRevision:item.revision};});
 const drop=await post('/api/start-drop',{missionId:'sortie',placements,target:{lat:.2,lon:.1}});
 assert.equal(drop.status,200,JSON.stringify(drop.body));assert.equal(drop.body.mission.snapshot.phase,'descent');
 assert.equal((await post('/api/battle-command',{missionId:'sortie',action:'dodge',args:{unit:0}})).status,400);
 for(let n=0;n<10;n++){app.missions.advance('sortie',100);app.combat.advance('sortie',100);if(app.missions.state(initial.playerId,'sortie').snapshot.phase!=='descent')break;}
 const active=await (await fetch(root+'/api/state',{headers:{Cookie:cookie}})).json();assert.equal(active.mission.snapshot.phase,'surface');assert.ok(active.battle);
 const playerShip=active.battle.units.find(u=>u.team===0);assert.ok(playerShip);
 const cmd=await post('/api/battle-command',{missionId:'sortie',action:'order',args:{unit:playerShip.id,angle:.5}});assert.equal(cmd.status,200,JSON.stringify(cmd.body));
 const tick=cmd.body.result.tick;assert.ok(Number.isInteger(tick));
 const locked=await post('/api/battle-command',{missionId:'sortie',action:'order',args:{unit:999,angle:0}});assert.equal(locked.status,400);
 const oldPlayer=active.playerId;
 await app.close();app=null;
 app=createPersistentServer(file);root=await listen(app);
 const after=await (await fetch(root+'/api/state',{headers:{Cookie:cookie}})).json();assert.equal(after.playerId,oldPlayer);
 assert.ok(after.battle.tick>=tick);assert.equal(after.modules.weather.enabled,true);
});
