'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {mkdtempSync,rmSync}=require('node:fs'),{join}=require('node:path'),{tmpdir}=require('node:os');
const {randomUUID}=require('node:crypto');
const {createPersistentServer}=require('./persistent-server');
const {Mission}=require('./orbital-mission');

test('R13 HTTP: browser assets and full choose → align → launch route',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'aa-r13-http-'));
 const app=createPersistentServer(join(dir,'database.sqlite'));
 t.after(async()=>{await app.close();rmSync(dir,{recursive:true,force:true});});
 await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
 const root='http://127.0.0.1:'+app.server.address().port;
 for(const file of ['/','/orbit-navigation.js','/persistent-orbit-controls.js','/persistent-ui.js']){
  const response=await fetch(root+file);
  assert.equal(response.status,200,file);
  if(file==='/')assert.match(await response.text(),/map-drop-view\.js/); // R14 uses the new map instead of the old orbital control UI
 }
 const first=await fetch(root+'/api/state');
 const cookie=first.headers.get('set-cookie').split(';')[0];
 const data=await first.json();
 assert.equal(data.mission,null);
 const manifest=new Mission(33);
 const placements=data.hold.items.map(item=>{
  const packed=manifest.hold.firstFit(item.definition_id);
  assert.ok(packed);
  return {itemId:item.id,expectedRevision:item.revision,x:packed.x,y:packed.y,rotation:packed.rotation};
 });
 const post=async(path,body)=>{
  const response=await fetch(root+path,{method:'POST',headers:{'Content-Type':'application/json',Cookie:cookie},body:JSON.stringify({operationId:randomUUID(),...body})});
  const result=await response.json();assert.equal(response.status,200,JSON.stringify(result));return result;
 };
 let state=await post('/api/start',{missionId:randomUUID(),placements});
 assert.equal(state.mission.snapshot.phase,'orbit');
 const command=async(action,args={})=>{
  state=await post('/api/command',{missionId:state.mission.missionId,expectedRevision:state.mission.revision,action,args});
  return state;
 };
 state=await command('choose',{lat:.1,lon:2});assert.ok(Math.abs(state.mission.snapshot.target.lon-2)<.000001);
 state=await command('orbit.align');assert.ok(Math.abs(state.mission.snapshot.alignment)<=.26);
 state=await command('drop');assert.equal(state.mission.snapshot.phase,'descent');
 const again=await fetch(root+'/api/state',{headers:{Cookie:cookie}});
 const saved=await again.json();assert.equal(saved.mission.missionId,state.mission.missionId);
 assert.equal(saved.mission.snapshot.phase,'descent');
});
