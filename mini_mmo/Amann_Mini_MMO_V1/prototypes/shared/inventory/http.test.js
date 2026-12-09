'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {mkdtempSync,rmSync}=require('node:fs');
const {createPersistentServer}=require('../../02-combat/persistent-server');
test('HTTP profile, owned deployment, retry, resume, cross-origin rejection',async()=>{
 const dir=mkdtempSync('/tmp/aa-http-');let app;
 try{
 app=createPersistentServer(dir+'/db');await new Promise(r=>app.server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+app.server.address().port;
 const response=await fetch(url+'/api/state');const cookie=response.headers.get('set-cookie').split(';')[0];const state=await response.json();
 const placements=state.hold.items.map((i,n)=>({itemId:i.id,expectedRevision:i.revision,x:n*3,y:0,rotation:0}));
 const body={operationId:'http-start',missionId:'http-mission',placements};
 const call=()=>fetch(url+'/api/start',{method:'POST',headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(body)});
 let started=await call();assert.equal(started.status,200,JSON.stringify(await started.clone().json()));
 assert.equal((await started.json()).mission.snapshot.phase,'orbit');assert.equal((await call()).status,200);
 const denied=await fetch(url+'/api/start',{method:'POST',headers:{cookie,Origin:'http://evil.invalid'},body:JSON.stringify(body)});assert.equal(denied.status,403);
 await app.close();app=createPersistentServer(dir+'/db');await new Promise(r=>app.server.listen(0,'127.0.0.1',r));
 const resumed=await (await fetch('http://127.0.0.1:'+app.server.address().port+'/api/state',{headers:{cookie}})).json();assert.equal(resumed.mission.missionId,'http-mission');assert.equal(resumed.playerId,state.playerId);
 }finally{if(app)await app.close();rmSync(dir,{recursive:true,force:true});}
});
