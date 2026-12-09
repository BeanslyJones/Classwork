'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {mkdtempSync,rmSync}=require('node:fs'),{join}=require('node:path'),{tmpdir}=require('node:os');
const {randomUUID}=require('node:crypto'),{createPersistentServer}=require('./persistent-server'),{Mission}=require('./orbital-mission');
test('R14 HTTP: serve map and atomic click -> persisted descent, deny invalid coordinates',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'aa-r14-http-')),app=createPersistentServer(join(dir,'saved.sqlite'));
 t.after(async()=>{await app.close();rmSync(dir,{recursive:true,force:true});});
 await new Promise(r=>app.server.listen(0,'127.0.0.1',r));const root='http://127.0.0.1:'+app.server.address().port;
 for(const f of ['/','/map-drop.js','/map-drop-view.js','/persistent-ui.js']){
  const res=await fetch(root+f);assert.equal(res.status,200,f);const code=await res.text();
  if(f==='/'){assert.match(code,/map-drop-view\.js/);assert.doesNotMatch(code,/persistent-orbit-controls\.js/);}
 }
 const first=await fetch(root+'/api/state'),cookie=first.headers.get('set-cookie').split(';')[0],data=await first.json();
 const draft=new Mission(33),placements=data.hold.items.map(item=>{
  const packed=draft.hold.firstFit(item.definition_id);assert.ok(packed);
  return {itemId:item.id,expectedRevision:item.revision,x:packed.x,y:packed.y,rotation:packed.rotation};
 });
 const post=async(path,body)=>{
  const res=await fetch(root+path,{method:'POST',headers:{'Content-Type':'application/json',Cookie:cookie},body:JSON.stringify({operationId:randomUUID(),...body})});return {status:res.status,data:await res.json()};
 };
 let wrong=await post('/api/start-drop',{missionId:randomUUID(),placements,target:{lat:5,lon:0}});
 assert.equal(wrong.status,400);assert.match(wrong.data.error,/Invalid map target/);
 let result=await post('/api/start-drop',{missionId:randomUUID(),placements,target:{lat:.4,lon:1.3}});
 assert.equal(result.status,200,JSON.stringify(result));assert.equal(result.data.mission.snapshot.phase,'descent');
 assert.ok(Math.abs(result.data.mission.snapshot.target.lon-1.3)<1e-9);
 assert.equal(result.data.mission.snapshot.orbitalEnergy,92);
 const persisted=await (await fetch(root+'/api/state',{headers:{Cookie:cookie}})).json();
 assert.equal(persisted.mission.missionId,result.data.mission.missionId);
 assert.equal(persisted.mission.snapshot.phase,'descent');
 const second=await post('/api/start-drop',{missionId:randomUUID(),placements,target:{lat:0,lon:0}});
 assert.equal(second.status,400);assert.match(second.data.error,/reserved|available|active|already/i);
});
